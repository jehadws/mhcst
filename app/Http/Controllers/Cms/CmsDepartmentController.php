<?php

namespace App\Http\Controllers\Cms;

use App\Http\Controllers\Controller;
use App\Http\Requests\Cms\StoreDepartmentRequest;
use App\Models\CmsAttendance;
use App\Models\CmsDepartment;
use App\Models\CmsEnrollment;
use App\Models\CmsGrade;
use App\Models\CmsGradeRevision;
use App\Models\CmsLevel;
use App\Models\CmsProgram;
use App\Models\CmsSchedule;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use App\Models\CmsTeacher;
use App\Services\CmsAuthorizationService;
use App\Services\CmsDeletionGuard;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CmsDepartmentController extends Controller
{
    public function __construct(
        private CmsAuthorizationService $cmsAuth,
        private CmsDeletionGuard $deletionGuard,
    ) {}

    public function index(Request $request): Response
    {
        $query = CmsDepartment::with(['head'])
            ->withCount(['levels', 'subjects', 'programs', 'teachers']);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($builder) use ($search) {
                $builder->where('name', 'like', '%'.$search.'%')
                    ->orWhere('name_en', 'like', '%'.$search.'%');
            });
        }

        if ($request->filled('status') && in_array($request->status, ['active', 'inactive'], true)) {
            $query->where('is_active', $request->status === 'active');
        }

        return Inertia::render('cms/departments/index', [
            'departments' => $query->orderBy('sort_order')->orderBy('name')->paginate(15)->withQueryString(),
            'filters' => $request->only('search', 'status'),
            'stats' => [
                'total' => CmsDepartment::count(),
                'active' => CmsDepartment::where('is_active', true)->count(),
                'programs' => CmsProgram::count(),
                'subjects' => CmsSubject::count(),
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('cms/departments/create', [
            'teachers' => CmsTeacher::where('status', 'active')->get(['id', 'name']),
        ]);
    }

    public function store(StoreDepartmentRequest $request)
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validated();

        if (empty($data['slug']) && ! empty($data['name_en'])) {
            $data['slug'] = Str::slug($data['name_en']);
        } elseif (empty($data['slug'])) {
            $data['slug'] = 'dept-'.uniqid();
        }

        if ($request->hasFile('image')) {
            $data['image'] = $request->file('image')->store('departments', 'public');
        }

        CmsDepartment::create($data);

        return redirect()->route('cms.departments.index')->with('success', 'Department created successfully.');
    }

    public function edit(CmsDepartment $department): Response
    {
        return Inertia::render('cms/departments/edit', [
            'department' => $department->load('head'),
            'teachers' => CmsTeacher::where('status', 'active')->get(['id', 'name']),
        ]);
    }

    public function update(StoreDepartmentRequest $request, CmsDepartment $department)
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validated();

        if (empty($data['slug']) && ! empty($data['name_en'])) {
            $data['slug'] = Str::slug($data['name_en']);
        } elseif (empty($data['slug'])) {
            $data['slug'] = 'dept-'.uniqid();
        }

        if ($request->hasFile('image')) {
            $data['image'] = $request->file('image')->store('departments', 'public');
        } else {
            $department->updateImage($data['image'] ?? null, 'image');
            $data['image'] = $department->image;
        }

        $department->update($data);

        return redirect()->route('cms.departments.index')->with('success', 'Department updated successfully.');
    }

    public function destroy(CmsDepartment $department)
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        DB::transaction(function () use ($department) {
            $levelIds = CmsLevel::where('department_id', $department->id)->toBase()->pluck('id');
            $subjectIds = CmsSubject::where('department_id', $department->id)->toBase()->pluck('id');
            $studentIds = CmsStudent::whereIn('level_id', $levelIds)->toBase()->pluck('id');
            $enrollmentIds = CmsEnrollment::where(function ($query) use ($studentIds, $subjectIds) {
                $query->whereIn('student_id', $studentIds)
                    ->orWhereIn('subject_id', $subjectIds);
            })->toBase()->pluck('id')->unique();

            // The cascade hard-deletes grades and attendance — refuse while
            // any enrollment in the department's orbit still has recorded data.
            $this->deletionGuard->assertNoGradeData($enrollmentIds, 'هذا القسم', 'this department');

            CmsSchedule::whereIn('level_id', $levelIds)
                ->orWhereIn('subject_id', $subjectIds)
                ->chunkById(500, fn ($rows) => $rows->each->delete());

            CmsGradeRevision::whereIn('enrollment_id', $enrollmentIds)->delete();
            CmsGrade::whereIn('enrollment_id', $enrollmentIds)->delete();
            CmsAttendance::whereIn('enrollment_id', $enrollmentIds)->delete();
            CmsEnrollment::whereIn('id', $enrollmentIds)->delete();
            CmsStudent::whereIn('id', $studentIds)->delete();
            CmsLevel::whereIn('id', $levelIds)->delete();
            CmsSubject::whereIn('id', $subjectIds)->delete();

            $department->delete();
        });

        return redirect()->route('cms.departments.index')
            ->with('success', 'Department (and its levels, students, enrollments, schedules) soft-deleted successfully.');
    }
}
