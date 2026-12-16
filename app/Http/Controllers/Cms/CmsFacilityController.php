<?php

namespace App\Http\Controllers\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsDepartment;
use App\Models\CmsFacility;
use App\Services\CmsAuthorizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CmsFacilityController extends Controller
{
    public function __construct(private CmsAuthorizationService $cmsAuth) {}

    public function index(): Response
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        return Inertia::render('cms/facilities/index', [
            'facilities' => CmsFacility::with('department:id,name')->withCount('schedules')->orderBy('id')->get(),
            'departments' => CmsDepartment::orderBy('sort_order')->get(['id', 'name']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        CmsFacility::create($this->validated($request));

        return redirect()->back()->with('success', 'تمت إضافة المرفق بنجاح. — Facility created.');
    }

    public function update(Request $request, CmsFacility $facility): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $facility->update($this->validated($request, $facility->id));

        return redirect()->back()->with('success', 'تم تحديث المرفق بنجاح. — Facility updated.');
    }

    public function destroy(CmsFacility $facility): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $facility->delete();

        return redirect()->back()->with('success', 'تم حذف المرفق. — Facility deleted.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?int $ignoreId = null): array
    {
        return $request->validate([
            'department_id' => ['nullable', Rule::exists('cms_departments', 'id')->whereNull('deleted_at')],
            'type' => ['required', 'in:lab,classroom,training_ground,library,cloud_environment,other'],
            'name' => ['required', 'string', 'max:255'],
            'code' => ['nullable', 'string', 'max:30', Rule::unique('cms_facilities', 'code')->ignore($ignoreId)],
            'capacity' => ['nullable', 'integer', 'min:1', 'max:1000'],
            'description' => ['nullable', 'string'],
            'is_active' => ['boolean'],
        ]);
    }
}
