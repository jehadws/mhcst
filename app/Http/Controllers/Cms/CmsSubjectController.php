<?php

namespace App\Http\Controllers\Cms;

use App\Http\Controllers\Controller;
use App\Http\Requests\Cms\StoreSubjectRequest;
use App\Models\CmsAttendance;
use App\Models\CmsDepartment;
use App\Models\CmsEnrollment;
use App\Models\CmsGrade;
use App\Models\CmsGradeRevision;
use App\Models\CmsSchedule;
use App\Models\CmsSubject;
use App\Services\CmsAuthorizationService;
use App\Services\CmsDeletionGuard;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class CmsSubjectController extends Controller
{
    public function __construct(
        private CmsAuthorizationService $cmsAuth,
        private CmsDeletionGuard $deletionGuard,
    ) {}

    public function index(Request $request): Response
    {
        $query = CmsSubject::with([
            'department:id,name,name_en',
            'programs:id,name,name_en',
            'prerequisites:id,code,name,name_en',
        ])->withCount('enrollments');

        if ($request->filled('department_id')) {
            if ($request->department_id === 'shared') {
                $query->whereNull('department_id');
            } else {
                $query->where('department_id', $request->department_id);
            }
        }

        if ($request->filled('semester')) {
            $query->where('semester', $request->semester);
        }

        if ($request->filled('search')) {
            $query->where(function ($q) use ($request) {
                $q->where('name', 'like', '%'.$request->search.'%')
                    ->orWhere('code', 'like', '%'.$request->search.'%');
            });
        }

        return Inertia::render('cms/subjects/index', [
            'subjects' => $query->latest()->paginate(15)->withQueryString(),
            'departments' => CmsDepartment::get(['id', 'name']),
            'filters' => $request->only('search', 'department_id', 'semester'),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('cms/subjects/create', [
            'departments' => CmsDepartment::get(['id', 'name']),
            'availableSubjects' => CmsSubject::orderBy('code')->get(['id', 'code', 'name', 'name_en']),
        ]);
    }

    public function store(StoreSubjectRequest $request)
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validated();
        $prerequisiteIds = $data['prerequisite_ids'] ?? [];
        unset($data['prerequisite_ids']);

        $subject = CmsSubject::create($data);
        $subject->prerequisites()->sync($prerequisiteIds);

        return redirect()->route('cms.subjects.index')->with('success', 'Subject created successfully.');
    }

    public function edit(CmsSubject $subject): Response
    {
        $subject->load(['department', 'prerequisites:id,code,name,name_en']);

        return Inertia::render('cms/subjects/edit', [
            'subject' => $subject,
            'departments' => CmsDepartment::get(['id', 'name']),
            'availableSubjects' => CmsSubject::where('id', '!=', $subject->id)
                ->orderBy('code')
                ->get(['id', 'code', 'name', 'name_en']),
        ]);
    }

    public function update(StoreSubjectRequest $request, CmsSubject $subject)
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validated();
        $hasPrerequisites = $request->has('prerequisite_ids');
        $prerequisiteIds = $data['prerequisite_ids'] ?? [];
        unset($data['prerequisite_ids']);

        $subject->update($data);
        if ($hasPrerequisites) {
            $subject->prerequisites()->sync($prerequisiteIds);
        }

        return redirect()->route('cms.subjects.index')->with('success', 'Subject updated successfully.');
    }

    public function destroy(CmsSubject $subject)
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        DB::transaction(function () use ($subject) {
            CmsSchedule::where('subject_id', $subject->id)
                ->chunkById(500, fn ($rows) => $rows->each->delete());

            $enrollmentIds = CmsEnrollment::where('subject_id', $subject->id)->toBase()->pluck('id');

            // The cascade hard-deletes grades and attendance — refuse while
            // the subject still carries recorded data.
            $this->deletionGuard->assertNoGradeData($enrollmentIds, 'هذه المادة', 'this subject');

            CmsGradeRevision::whereIn('enrollment_id', $enrollmentIds)->delete();
            CmsGrade::whereIn('enrollment_id', $enrollmentIds)->delete();
            CmsAttendance::whereIn('enrollment_id', $enrollmentIds)->delete();
            CmsEnrollment::whereIn('id', $enrollmentIds)->delete();

            $subject->delete();
        });

        return redirect()->route('cms.subjects.index')
            ->with('success', 'Subject and all related enrollments and schedules soft-deleted.');
    }
}
