<?php

namespace App\Http\Controllers\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsExam;
use App\Models\CmsFacility;
use App\Models\CmsLevel;
use App\Models\CmsProgram;
use App\Models\CmsSubject;
use App\Models\CmsTeacher;
use App\Models\CmsTerm;
use App\Services\CmsAcademicSettingsService;
use App\Services\CmsAuthorizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class CmsExamController extends Controller
{
    public function __construct(
        private CmsAuthorizationService $cmsAuth,
        private CmsAcademicSettingsService $academicSettings,
    ) {}

    public function index(Request $request): Response
    {
        $this->cmsAuth->ensureCanManage($request->user());

        $activeTerm = $this->academicSettings->currentTerm();

        $exams = CmsExam::query()
            ->with([
                'program:id,name,name_en',
                'level:id,program_id,year,semester_number,section',
                'subject:id,code,name,name_en',
                'teacher:id,name',
                'facility:id,code,name',
            ])
            ->when($request->filled('program_id'), fn ($q) => $q->where('program_id', (int) $request->input('program_id')))
            ->when($request->filled('level_id'), fn ($q) => $q->where('level_id', (int) $request->input('level_id')))
            ->when($request->filled('academic_year'), fn ($q) => $q->where('academic_year', (string) $request->input('academic_year')))
            ->when($request->filled('semester'), fn ($q) => $q->where('semester', (string) $request->input('semester')))
            ->orderBy('exam_date')
            ->orderBy('start_time')
            ->get()
            ->map(fn (CmsExam $exam): array => [
                'id' => $exam->id,
                'academic_year' => $exam->academic_year,
                'semester' => $exam->semester,
                'exam_date' => $exam->exam_date?->toDateString(),
                'start_time' => substr((string) $exam->start_time, 0, 5),
                'end_time' => substr((string) $exam->end_time, 0, 5),
                'room' => $exam->facility?->name ?: $exam->room,
                'notes' => $exam->notes,
                'program' => $exam->program ? [
                    'id' => $exam->program->id,
                    'name' => $exam->program->name,
                    'name_en' => $exam->program->name_en,
                ] : null,
                'level' => $exam->level ? [
                    'id' => $exam->level->id,
                    'program_id' => $exam->level->program_id,
                    'year' => (int) $exam->level->year,
                    'semester_number' => $exam->level->semester_number !== null ? (int) $exam->level->semester_number : null,
                    'section' => $exam->level->section,
                ] : null,
                'subject' => $exam->subject ? [
                    'id' => $exam->subject->id,
                    'code' => $exam->subject->code,
                    'name' => $exam->subject->name,
                    'name_en' => $exam->subject->name_en,
                ] : null,
                'teacher' => $exam->teacher ? [
                    'id' => $exam->teacher->id,
                    'name' => $exam->teacher->name,
                ] : null,
                'facility' => $exam->facility ? [
                    'id' => $exam->facility->id,
                    'code' => $exam->facility->code,
                    'name' => $exam->facility->name,
                ] : null,
            ])
            ->values()
            ->all();

        return Inertia::render('cms/exams/index', [
            'exams' => $exams,
            'activeTerm' => $activeTerm,
            'programs' => CmsProgram::orderBy('name')->get(['id', 'name', 'name_en']),
            'levels' => CmsLevel::with('program:id,name')->orderBy('semester_number')->orderBy('year')->orderBy('section')->get(['id', 'program_id', 'year', 'semester_number', 'section']),
            'subjects' => CmsSubject::where('is_active', true)->orderBy('code')->get(['id', 'code', 'name', 'name_en']),
            'teachers' => CmsTeacher::where('status', 'active')->orderBy('name')->get(['id', 'name']),
            'facilities' => CmsFacility::where('is_active', true)->orderBy('name')->get(['id', 'code', 'name']),
            'filters' => [
                'program_id' => $request->input('program_id', ''),
                'level_id' => $request->input('level_id', ''),
                'academic_year' => $request->input('academic_year', ''),
                'semester' => $request->input('semester', ''),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage($request->user());

        $data = $request->validate([
            'program_id' => ['nullable', Rule::exists('cms_programs', 'id')],
            'level_id' => ['nullable', Rule::exists('cms_levels', 'id')],
            'subject_id' => ['required', Rule::exists('cms_subjects', 'id')->whereNull('deleted_at')],
            'teacher_id' => ['nullable', Rule::exists('cms_teachers', 'id')->whereNull('deleted_at')],
            'facility_id' => ['nullable', Rule::exists('cms_facilities', 'id')],
            'academic_year' => ['required', 'string', 'max:20'],
            'semester' => ['required', Rule::in(['first', 'second', 'summer'])],
            'exam_date' => ['required', 'date'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'room' => ['nullable', 'string', 'max:80'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        if (! empty($data['level_id'])) {
            $level = CmsLevel::find($data['level_id']);
            if ($level && ! empty($data['program_id']) && $level->program_id !== (int) $data['program_id']) {
                throw ValidationException::withMessages([
                    'level_id' => 'الدفعة المختارة لا تنتمي إلى هذا البرنامج. — Selected cohort does not belong to this program.',
                ]);
            }
            if ($level && empty($data['program_id']) && $level->program_id !== null) {
                $data['program_id'] = $level->program_id;
            }
        }

        $term = CmsTerm::query()
            ->where('academic_year', $data['academic_year'])
            ->where('semester', $data['semester'])
            ->first();

        $data['term_id'] = $term?->id;

        CmsExam::create($data);

        return redirect()->back()->with('success', 'تمت إضافة موعد الامتحان بنجاح. — Exam scheduled.');
    }

    public function destroy(Request $request, CmsExam $exam): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage($request->user());

        $exam->delete();

        return redirect()->back()->with('success', 'تم حذف موعد الامتحان. — Exam deleted.');
    }
}
