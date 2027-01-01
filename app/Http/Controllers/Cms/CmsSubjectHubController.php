<?php

namespace App\Http\Controllers\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsSubject;
use App\Models\CmsSubjectAnnouncement;
use App\Models\CmsSubjectMaterial;
use App\Services\CmsAcademicSettingsService;
use App\Services\CmsAuthorizationService;
use App\Services\InAppNotifier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CmsSubjectHubController extends Controller
{
    /** @var list<string> */
    private const ALLOWED_EXTENSIONS = [
        'pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx',
        'txt', 'csv', 'zip', 'png', 'jpg', 'jpeg', 'webp',
    ];

    public function __construct(
        private CmsAuthorizationService $cmsAuth,
        private CmsAcademicSettingsService $academicSettings,
        private InAppNotifier $notifier,
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $isTeacher = $this->cmsAuth->isTeacher($user);
        $teacherSubjectIds = $isTeacher ? $this->cmsAuth->teacherSubjectIds($user) : null;

        $subjects = CmsSubject::query()
            ->when($isTeacher, fn ($q) => $q->whereIn('id', $teacherSubjectIds ?: [-1]))
            ->orderBy('code')
            ->get(['id', 'code', 'name', 'name_en']);

        $subjectId = $request->integer('subject_id') ?: null;
        if ($subjectId && $isTeacher) {
            $this->cmsAuth->ensureTeacherCanAccessSubject($user, $subjectId);
        }

        $materialsQuery = CmsSubjectMaterial::query()
            ->with(['subject:id,code,name,name_en', 'uploader:id,name'])
            ->when($isTeacher, fn ($q) => $q->whereIn('subject_id', $teacherSubjectIds ?: [-1]))
            ->when($subjectId, fn ($q) => $q->where('subject_id', $subjectId))
            ->latest();

        $announcementsQuery = CmsSubjectAnnouncement::query()
            ->with(['subject:id,code,name,name_en', 'author:id,name'])
            ->when($isTeacher, fn ($q) => $q->whereIn('subject_id', $teacherSubjectIds ?: [-1]))
            ->when($subjectId, fn ($q) => $q->where('subject_id', $subjectId))
            ->orderByDesc('pinned')
            ->latest();

        return Inertia::render('cms/materials/index', [
            'subjects' => $subjects,
            'materials' => $materialsQuery->get(),
            'announcements' => $announcementsQuery->get(),
            'filters' => [
                'subject_id' => $subjectId,
            ],
            'isTeacher' => $isTeacher,
        ]);
    }

    public function storeMaterial(Request $request): RedirectResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'subject_id' => ['required', 'integer', 'exists:cms_subjects,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'type' => ['required', Rule::in(['file', 'link'])],
            'file' => [
                Rule::requiredIf(fn () => $request->input('type') === 'file'),
                'nullable',
                'file',
                'max:20480',
                'mimes:'.implode(',', self::ALLOWED_EXTENSIONS),
            ],
            'external_url' => [
                Rule::requiredIf(fn () => $request->input('type') === 'link'),
                'nullable',
                'url:http,https',
                'max:2048',
            ],
            'is_published' => ['boolean'],
        ]);

        $this->cmsAuth->ensureTeacherCanAccessSubject($user, (int) $data['subject_id']);

        $activeTerm = $this->academicSettings->activeTerm();

        $payload = [
            'subject_id' => (int) $data['subject_id'],
            'term_id' => $activeTerm?->id,
            'uploaded_by' => $user->id,
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'type' => $data['type'],
            'is_published' => $request->boolean('is_published', true),
        ];

        if ($data['type'] === 'file' && $request->hasFile('file')) {
            $file = $request->file('file');
            $ext = strtolower((string) $file->getClientOriginalExtension());
            abort_unless(in_array($ext, self::ALLOWED_EXTENSIONS, true), 422, 'Unsupported file type.');

            $storedName = Str::random(16).'_'.time().'.'.$ext;
            $path = $file->storeAs("subject-materials/{$payload['subject_id']}", $storedName, 'local');

            $payload['file_path'] = $path;
            $payload['file_name'] = $file->getClientOriginalName();
            $payload['file_size'] = $file->getSize();
            $payload['mime_type'] = $file->getClientMimeType();
        } else {
            $payload['external_url'] = $data['external_url'] ?? null;
        }

        $material = CmsSubjectMaterial::create($payload);

        if ($material->is_published) {
            $material->loadMissing('subject:id,code,name');
            $subjectLabel = $material->subject ? "{$material->subject->code} — {$material->subject->name}" : '';
            $this->notifier->notifySubjectStudents(
                $material->subject_id,
                'material',
                "مادة علمية جديدة: {$material->title}",
                $subjectLabel ?: null,
                '/dashboard/my-courses'
            );
        }

        return redirect()->back()->with('success', 'تمت إضافة المادة العلمية بنجاح. — Lecture material added.');
    }

    public function toggleMaterial(Request $request, CmsSubjectMaterial $material): RedirectResponse
    {
        $this->cmsAuth->ensureTeacherCanAccessSubject($request->user(), (int) $material->subject_id);

        $material->update(['is_published' => ! $material->is_published]);

        return redirect()->back()->with('success', 'تم تحديث حالة النشر. — Publication status updated.');
    }

    public function destroyMaterial(Request $request, CmsSubjectMaterial $material): RedirectResponse
    {
        $this->cmsAuth->ensureTeacherCanAccessSubject($request->user(), (int) $material->subject_id);

        if ($material->file_path && Storage::disk('local')->exists($material->file_path)) {
            Storage::disk('local')->delete($material->file_path);
        }

        $material->delete();

        return redirect()->back()->with('success', 'تم حذف المادة العلمية. — Material deleted.');
    }

    public function downloadMaterial(Request $request, CmsSubjectMaterial $material): StreamedResponse
    {
        $this->cmsAuth->ensureTeacherCanAccessSubject($request->user(), (int) $material->subject_id);

        abort_unless($material->type === 'file' && $material->file_path, 404);
        abort_unless(Storage::disk('local')->exists($material->file_path), 404);

        return Storage::disk('local')->download(
            $material->file_path,
            $material->file_name ?: basename($material->file_path)
        );
    }

    public function storeAnnouncement(Request $request): RedirectResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'subject_id' => ['required', 'integer', 'exists:cms_subjects,id'],
            'title' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string', 'max:4000'],
            'priority' => ['required', Rule::in(['normal', 'important'])],
            'pinned' => ['boolean'],
        ]);

        $this->cmsAuth->ensureTeacherCanAccessSubject($user, (int) $data['subject_id']);

        $activeTerm = $this->academicSettings->activeTerm();

        $announcement = CmsSubjectAnnouncement::create([
            'subject_id' => (int) $data['subject_id'],
            'term_id' => $activeTerm?->id,
            'created_by' => $user->id,
            'title' => $data['title'],
            'body' => $data['body'],
            'priority' => $data['priority'],
            'pinned' => $request->boolean('pinned'),
        ]);

        $announcement->loadMissing('subject:id,code,name');
        $this->notifier->notifySubjectStudents(
            $announcement->subject_id,
            'announcement',
            "إعلان جديد: {$announcement->title}",
            $announcement->subject ? "{$announcement->subject->code} — {$announcement->subject->name}" : null,
            '/dashboard/my-term'
        );

        return redirect()->back()->with('success', 'تم نشر الإعلان للطلاب بنجاح. — Announcement posted.');
    }

    public function togglePinAnnouncement(Request $request, CmsSubjectAnnouncement $announcement): RedirectResponse
    {
        $this->cmsAuth->ensureTeacherCanAccessSubject($request->user(), (int) $announcement->subject_id);

        $announcement->update(['pinned' => ! $announcement->pinned]);

        return redirect()->back()->with('success', 'تم تحديث التثبيت. — Pin status updated.');
    }

    public function destroyAnnouncement(Request $request, CmsSubjectAnnouncement $announcement): RedirectResponse
    {
        $this->cmsAuth->ensureTeacherCanAccessSubject($request->user(), (int) $announcement->subject_id);

        $announcement->delete();

        return redirect()->back()->with('success', 'تم حذف الإعلان. — Announcement deleted.');
    }
}
