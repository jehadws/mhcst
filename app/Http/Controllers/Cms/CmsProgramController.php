<?php

namespace App\Http\Controllers\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsDepartment;
use App\Models\CmsLevel;
use App\Models\CmsProgram;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use App\Services\CmsAuthorizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CmsProgramController extends Controller
{
    public function __construct(private CmsAuthorizationService $cmsAuth) {}

    public function index(Request $request): Response
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $programs = CmsProgram::query()
            ->with('department:id,name,name_en')
            ->withCount(['levels', 'students', 'subjects'])
            ->when($request->filled('department_id'), fn ($q) => $q->where('department_id', $request->department_id))
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return Inertia::render('cms/programs/index', [
            'programs' => $programs,
            'departments' => CmsDepartment::orderBy('sort_order')->get(['id', 'name', 'name_en']),
            'filters' => $request->only('department_id'),
        ]);
    }

    public function show(Request $request, CmsProgram $program): Response
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $program->load([
            'department:id,name,name_en',
            'subjects' => fn ($q) => $q->orderBy('code'),
            'levels' => fn ($q) => $q->withCount('students')->orderBy('year')->orderBy('section'),
        ]);
        $program->loadCount(['levels', 'students', 'subjects']);

        $studentSearch = trim((string) $request->query('student_search', ''));

        $students = CmsStudent::query()
            ->where('program_id', $program->id)
            ->with('level:id,year,section')
            ->when($studentSearch !== '', function ($query) use ($studentSearch) {
                $query->where(function ($inner) use ($studentSearch) {
                    $inner->where('name', 'like', '%'.$studentSearch.'%')
                        ->orWhere('student_no', 'like', '%'.$studentSearch.'%')
                        ->orWhere('email', 'like', '%'.$studentSearch.'%')
                        ->orWhere('phone', 'like', '%'.$studentSearch.'%');
                });
            })
            ->orderBy('student_no')
            ->paginate(15)
            ->withQueryString();

        $tab = (string) $request->query('tab', 'overview');
        if (! in_array($tab, ['overview', 'plan', 'sections', 'students'], true)) {
            $tab = 'overview';
        }

        return Inertia::render('cms/programs/show', [
            'program' => $program,
            'students' => $students,
            'student_filters' => ['search' => $studentSearch],
            'tab' => $tab,
            'departments' => CmsDepartment::orderBy('sort_order')->get(['id', 'name', 'name_en']),
            'subjects' => CmsSubject::orderBy('code')->get(['id', 'code', 'name', 'credits', 'semester', 'department_id']),
        ]);
    }

    public function storeSection(Request $request, CmsProgram $program): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $validated = $request->validate([
            'year' => ['required', 'integer', 'min:1', 'max:10'],
            'section' => ['required', 'string', 'max:10'],
            'capacity' => ['required', 'integer', 'min:1', 'max:500'],
        ]);

        $duplicate = CmsLevel::query()
            ->where('program_id', $program->id)
            ->where('year', $validated['year'])
            ->where('section', $validated['section'])
            ->exists();

        if ($duplicate) {
            return redirect()->back()->withErrors([
                'section' => 'توجد شعبة بهذا الاسم لنفس السنة في هذا البرنامج. — A section with this year and name already exists in this program.',
            ]);
        }

        CmsLevel::create([
            'department_id' => $program->department_id,
            'program_id' => $program->id,
            'year' => $validated['year'],
            'section' => $validated['section'],
            'capacity' => $validated['capacity'],
        ]);

        return redirect()->back()->with('success', 'تمت إضافة الشعبة بنجاح. — Section added.');
    }

    public function storeSubject(Request $request, CmsProgram $program): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50', Rule::unique('cms_subjects', 'code')],
            'name' => ['required', 'string', 'max:255'],
            'name_en' => ['nullable', 'string', 'max:255'],
            'credits' => ['required', 'integer', 'min:1', 'max:10'],
            'semester' => ['required', 'in:first,second,summer'],
            'has_lab' => ['nullable', 'boolean'],
            'type' => ['required', 'in:required,elective'],
            'category' => ['nullable', 'in:humanities,general_science,general_tech,foundation,specialized,field_training,graduation_project'],
            'study_year' => ['nullable', 'integer', 'min:1', 'max:6'],
        ]);

        DB::transaction(function () use ($program, $validated) {
            $subject = CmsSubject::create([
                'department_id' => $program->department_id,
                'code' => $validated['code'],
                'name' => $validated['name'],
                'name_en' => $validated['name_en'] ?? null,
                'credits' => $validated['credits'],
                'semester' => $validated['semester'],
                'has_lab' => (bool) ($validated['has_lab'] ?? false),
                'is_active' => true,
            ]);

            $program->subjects()->syncWithoutDetaching([
                $subject->id => [
                    'type' => $validated['type'],
                    'category' => $validated['category'] ?? null,
                    'study_year' => $validated['study_year'] ?? null,
                ],
            ]);
        });

        return redirect()->back()->with('success', 'تم إنشاء المقرر وإضافته للخطة الدراسية. — Subject created and added to the study plan.');
    }

    public function store(Request $request): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $this->validatedProgram($request);
        $data['slug'] = ! empty($data['slug'])
            ? $data['slug']
            : Str::slug(($data['name_en'] ?? null) ?: $data['name']).'-'.Str::lower(Str::random(4));

        CmsProgram::create($data);

        return redirect()->route('cms.programs.index')->with('success', 'تم إنشاء البرنامج الأكاديمي بنجاح. — Program created.');
    }

    public function update(Request $request, CmsProgram $program): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $this->validatedProgram($request, $program->id);
        $program->update($data);

        return redirect()->back()->with('success', 'تم تحديث البرنامج الأكاديمي بنجاح. — Program updated.');
    }

    public function destroy(CmsProgram $program): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        if ($program->students()->exists() || $program->levels()->exists()) {
            return redirect()->back()->withErrors([
                'program' => 'لا يمكن حذف برنامج مرتبط بطلاب أو مستويات دراسية. — Cannot delete a program with linked students or levels.',
            ]);
        }

        $program->delete();

        return redirect()->route('cms.programs.index')->with('success', 'تم حذف البرنامج بنجاح. — Program deleted.');
    }

    public function syncSubject(Request $request, CmsProgram $program): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $validated = $request->validate([
            'subject_id' => ['required', 'integer', 'exists:cms_subjects,id'],
            'type' => ['required', 'in:required,elective'],
            'category' => ['nullable', 'in:humanities,general_science,general_tech,foundation,specialized,field_training,graduation_project'],
            'study_year' => ['nullable', 'integer', 'min:1', 'max:6'],
        ]);

        $program->subjects()->syncWithoutDetaching([
            $validated['subject_id'] => [
                'type' => $validated['type'],
                'category' => $validated['category'] ?? null,
                'study_year' => $validated['study_year'] ?? null,
            ],
        ]);

        return redirect()->back()->with('success', 'تمت إضافة/تحديث المقرر في الخطة الدراسية. — Study plan updated.');
    }

    public function detachSubject(CmsProgram $program, CmsSubject $subject): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $program->subjects()->detach($subject->id);

        return redirect()->back()->with('success', 'تمت إزالة المقرر من الخطة الدراسية. — Subject removed from study plan.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validatedProgram(Request $request, ?int $ignoreId = null): array
    {
        return $request->validate([
            'department_id' => ['required', Rule::exists('cms_departments', 'id')->whereNull('deleted_at')],
            'slug' => ['nullable', 'string', 'max:255', Rule::unique('cms_programs', 'slug')->ignore($ignoreId)],
            'name' => ['required', 'string', 'max:255'],
            'name_en' => ['nullable', 'string', 'max:255'],
            'degree_title' => ['required', 'string', 'max:255'],
            'degree_title_en' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'duration_years' => ['required', 'integer', 'min:1', 'max:8'],
            'semesters_count' => ['required', 'integer', 'min:1', 'max:16'],
            'total_units' => ['nullable', 'integer', 'min:1', 'max:300'],
            'field_training_units' => ['nullable', 'integer', 'min:0', 'max:30'],
            'graduation_project_units' => ['nullable', 'integer', 'min:0', 'max:30'],
            'project_min_units' => ['nullable', 'integer', 'min:0', 'max:300'],
            'min_credits_per_term' => ['nullable', 'integer', 'min:1', 'max:30'],
            'max_credits_per_term' => ['nullable', 'integer', 'min:1', 'max:30'],
            'instruction_languages' => ['nullable', 'string', 'max:20'],
            'careers' => ['nullable', 'array'],
            'careers.*' => ['string', 'max:255'],
            'accreditation_status' => ['required', 'in:none,pending,accredited'],
            'accredited_at' => ['nullable', 'date'],
            'accreditation_ref' => ['nullable', 'string', 'max:255'],
            'accepts_applications' => ['boolean'],
            'is_active' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:1000'],
        ]);
    }
}
