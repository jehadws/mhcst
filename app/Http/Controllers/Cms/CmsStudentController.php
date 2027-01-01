<?php

namespace App\Http\Controllers\Cms;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Cms\StoreStudentRequest;
use App\Models\CmsAttendance;
use App\Models\CmsEnrollment;
use App\Models\CmsGrade;
use App\Models\CmsGradeRevision;
use App\Models\CmsLevel;
use App\Models\CmsProgram;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use App\Models\CmsTeacher;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\CmsAcademicSettingsService;
use App\Services\CmsAuthorizationService;
use App\Services\CmsDeletionGuard;
use App\Services\CmsSpreadsheetService;
use App\Services\CmsStudentImportService;
use App\Services\CmsTranscriptService;
use App\Support\SiteLogo;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;

class CmsStudentController extends Controller
{
    public function __construct(
        private CmsAuthorizationService $cmsAuth,
        private CmsDeletionGuard $deletionGuard,
    ) {}

    public function index(Request $request): Response
    {
        $query = CmsStudent::with(['level.department', 'program:id,name,name_en', 'advisor:id,name', 'user'])->withCount('enrollments');
        $this->cmsAuth->scopeStudentsForUser($query, auth()->user());

        if ($request->filled('level_id')) {
            $query->where('level_id', $request->level_id);
        }

        if ($request->filled('program_id')) {
            $query->where('program_id', $request->program_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('search')) {
            $query->where(function ($q) use ($request) {
                $q->where('name', 'like', '%'.$request->search.'%')
                    ->orWhere('student_no', 'like', '%'.$request->search.'%')
                    ->orWhere('email', 'like', '%'.$request->search.'%')
                    ->orWhere('phone', 'like', '%'.$request->search.'%');
            });
        }

        return Inertia::render('cms/students/index', [
            'students' => $query->latest()->paginate(15)->withQueryString(),
            'levels' => CmsLevel::with('department')->get(),
            'programs' => CmsProgram::orderBy('sort_order')->get(['id', 'department_id', 'name', 'name_en']),
            'filters' => $request->only('search', 'level_id', 'program_id', 'status'),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('cms/students/create', [
            'levels' => CmsLevel::with(['department', 'program:id,name'])->get(),
            'programs' => CmsProgram::orderBy('sort_order')->get(['id', 'department_id', 'name']),
            'teachers' => CmsTeacher::where('status', 'active')->orderBy('name')->get(['id', 'name', 'department_id']),
        ]);
    }

    public function store(StoreStudentRequest $request)
    {
        $this->authorize('manage', CmsStudent::class);

        $data = $request->validated();
        $createUser = (bool) ($data['create_user_account'] ?? false);
        $password = $data['password'] ?? null;
        unset($data['create_user_account'], $data['password']);

        if ($createUser) {
            DB::transaction(function () use ($data, $password) {
                $user = User::create([
                    'name' => $data['name'],
                    'email' => $data['email'],
                    'password' => Hash::make($password),
                ]);
                Role::firstOrCreate(['name' => UserRole::Student->value, 'guard_name' => 'web']);
                $user->assignRole(UserRole::Student->value);
                $data['user_id'] = $user->id;

                CmsStudent::create($data);
            });
        } else {
            CmsStudent::create($data);
        }

        return redirect()->route('cms.students.index')->with('success', 'Student created successfully.');
    }

    public function show(CmsStudent $student): Response
    {
        $this->authorize('view', $student);

        return Inertia::render('cms/students/show', [
            'student' => $student->load([
                'level.department',
                'program',
                'advisor:id,name,academic_rank',
                'user',
                'enrollments.subject',
                'enrollments.grade',
                'enrollments.attendance',
                'transferCredits.subject:id,code,name',
                'statusChanges.term',
                'gradeAppeals.enrollment.subject:id,code,name',
                'conductCases',
                'supportRecords',
                'applicationDocuments.documentType',
            ]),
            'subjects' => CmsSubject::orderBy('code')->get(['id', 'code', 'name', 'credits']),
        ]);
    }

    public function edit(CmsStudent $student): Response
    {
        $this->authorize('manage', CmsStudent::class);

        return Inertia::render('cms/students/edit', [
            'student' => $student->load(['level', 'program', 'advisor:id,name', 'user']),
            'levels' => CmsLevel::with(['department', 'program:id,name'])->get(),
            'programs' => CmsProgram::orderBy('sort_order')->get(['id', 'department_id', 'name']),
            'teachers' => CmsTeacher::where('status', 'active')->orderBy('name')->get(['id', 'name', 'department_id']),
        ]);
    }

    public function update(StoreStudentRequest $request, CmsStudent $student)
    {
        $this->authorize('manage', CmsStudent::class);

        $data = $request->validated();
        unset($data['create_user_account'], $data['password']);

        $student->update($data);

        return redirect()->route('cms.students.index')->with('success', 'Student updated successfully.');
    }

    public function destroy(CmsStudent $student)
    {
        $this->authorize('manage', CmsStudent::class);

        DB::transaction(function () use ($student) {
            $enrollmentIds = CmsEnrollment::where('student_id', $student->id)->toBase()->pluck('id');

            // The cascade hard-deletes grades and attendance — refuse while
            // the student still has recorded data.
            $this->deletionGuard->assertNoGradeData($enrollmentIds, 'هذا الطالب', 'this student');

            CmsGradeRevision::whereIn('enrollment_id', $enrollmentIds)->delete();
            CmsGrade::whereIn('enrollment_id', $enrollmentIds)->delete();
            CmsAttendance::whereIn('enrollment_id', $enrollmentIds)->delete();
            CmsEnrollment::whereIn('id', $enrollmentIds)->delete();

            $student->delete();
        });

        return redirect()->route('cms.students.index')
            ->with('success', 'Student and related enrollments soft-deleted successfully.');
    }

    public function idCard(CmsStudent $student)
    {
        $student->load(['level.department', 'program:id,name,name_en,degree_title,degree_title_en']);

        $logoUrl = SiteLogo::url(SiteSetting::get('site_logo'));

        return view('cms.id-card', [
            'student' => $student,
            'logoUrl' => $logoUrl,
            'instituteNameAr' => SiteSetting::get('site_name_ar', 'كلية المعايير الحديثة للعلوم والتقنية'),
            'instituteNameEn' => SiteSetting::get('site_name', 'Almaayir Alhaditha College for Science and Technology'),
        ]);
    }

    /**
     * The printable enrollment receipt / registration confirmation: the
     * student's subject picks for one term with their statuses. Defaults to
     * the current term pair; `academic_year` / `semester` query params
     * override it.
     */
    public function enrollmentReceipt(Request $request, CmsStudent $student, CmsAcademicSettingsService $academicSettings)
    {
        $this->authorize('manage', CmsStudent::class);

        $term = $academicSettings->currentTerm();
        $academicYear = (string) ($request->query('academic_year', $term['academic_year'] ?? ''));
        $semester = (string) ($request->query('semester', $term['semester'] ?? ''));

        $enrollments = CmsEnrollment::query()
            ->with('subject')
            ->where('student_id', $student->id)
            ->whereIn('status', ['pending', 'active', 'completed'])
            ->when($academicYear !== '', fn ($q) => $q->where('academic_year', $academicYear))
            ->when($semester !== '', fn ($q) => $q->where('semester', $semester))
            ->orderBy('subject_id')
            ->get();

        $student->load('level.department');

        return view('cms.exports.enrollment-receipt', [
            'student' => $student,
            'enrollments' => $enrollments,
            'academicYear' => $academicYear,
            'semester' => $semester,
            'instituteNameAr' => SiteSetting::get('site_name_ar', 'كلية المعايير الحديثة للعلوم والتقنية'),
            'exportedAt' => now(),
        ]);
    }

    public function transcript(CmsStudent $student, CmsTranscriptService $transcriptService)
    {
        return $transcriptService->render($student);
    }

    public function import(Request $request)
    {
        $this->authorize('manage', CmsStudent::class);

        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,xls,csv'],
        ]);

        $result = app(CmsStudentImportService::class)->import($request->file('file'));

        return redirect()->route('cms.students.index')
            ->with('success', "تم استيراد {$result['created']} طالباً من الملف.")
            ->with('import_errors', $result['errors']);
    }

    public function importTemplate()
    {
        return CmsSpreadsheetService::downloadXlsx(
            'student-import-template.xlsx',
            'قالب استيراد الطلاب',
            CmsStudentImportService::HEADERS,
            [[
                '2026-0001',
                'علي أحمد سالم',
                'ali@example.com',
                '0912345678',
                'male',
                'قسم علوم الحاسوب',
                1,
                'A',
                now()->format('Y-m-d'),
                'active',
                '',
                'طرابلس، ليبيا',
            ]]
        );
    }

    public function export(Request $request)
    {
        $this->authorize('manage', CmsStudent::class);

        $format = $request->input('format', 'xlsx');
        $title = $request->input('title', 'كشف الطلاب الأكاديميين');

        $query = CmsStudent::with(['level.department', 'user']);
        $this->cmsAuth->scopeStudentsForUser($query, auth()->user());

        if ($request->filled('level_id')) {
            $query->where('level_id', $request->level_id);
        }

        if ($request->filled('program_id')) {
            $query->where('program_id', $request->program_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('search')) {
            $query->where(function ($q) use ($request) {
                $q->where('name', 'like', '%'.$request->search.'%')
                    ->orWhere('student_no', 'like', '%'.$request->search.'%')
                    ->orWhere('email', 'like', '%'.$request->search.'%')
                    ->orWhere('phone', 'like', '%'.$request->search.'%');
            });
        }

        $students = $query->latest()->get();

        if ($format === 'pdf') {
            return view('cms.exports.students', [
                'students' => $students,
                'title' => $title,
                'exportedAt' => now(),
            ]);
        }

        return CmsSpreadsheetService::downloadXlsx(
            'students-export-'.now()->format('Ymd-His').'.xlsx',
            $title,
            ['رقم القيد', 'اسم الطالب', 'البريد الإلكتروني', 'الهاتف', 'القسم', 'السنة', 'الشعبة', 'تاريخ التسجيل', 'الحالة', 'الجنس'],
            $students->map(fn (CmsStudent $student) => [
                $student->student_no,
                $student->name,
                $student->email ?? '',
                $student->phone ?? '',
                $student->level?->department?->name ?? '',
                $student->level?->year ?? '',
                $student->level?->section ?? '',
                optional($student->enrollment_date)->format('d/m/Y') ?? '',
                $student->status,
                $student->gender ?? '',
            ])->all()
        );
    }
}
