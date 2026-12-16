<?php

namespace App\Http\Controllers\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsDepartment;
use App\Models\CmsProgram;
use App\Models\CmsSubject;
use App\Services\CmsAuthorizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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
            ->with([
                'department:id,name,name_en',
                'subjects' => fn ($q) => $q->orderByPivot('study_year')->orderBy('code'),
            ])
            ->withCount(['levels', 'students', 'subjects'])
            ->when($request->filled('department_id'), fn ($q) => $q->where('department_id', $request->department_id))
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return Inertia::render('cms/programs/index', [
            'programs' => $programs,
            'departments' => CmsDepartment::orderBy('sort_order')->get(['id', 'name', 'name_en']),
            'subjects' => CmsSubject::orderBy('code')->get(['id', 'code', 'name', 'credits', 'semester', 'department_id']),
            'filters' => $request->only('department_id'),
        ]);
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

        return redirect()->route('cms.programs.index')->with('success', 'تم تحديث البرنامج الأكاديمي بنجاح. — Program updated.');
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
