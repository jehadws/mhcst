<?php

namespace App\Http\Controllers\Cms;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Cms\StoreTeacherRequest;
use App\Models\CmsDepartment;
use App\Models\CmsSchedule;
use App\Models\CmsTeacher;
use App\Models\User;
use App\Services\CmsAuthorizationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

class CmsTeacherController extends Controller
{
    public function __construct(private CmsAuthorizationService $cmsAuth) {}

    public function index(Request $request): Response
    {
        $query = CmsTeacher::with(['user', 'department:id,name,name_en'])->withCount('schedules');

        if ($request->filled('search')) {
            $query->where(function ($q) use ($request) {
                $q->where('name', 'like', '%'.$request->search.'%')
                    ->orWhere('email', 'like', '%'.$request->search.'%')
                    ->orWhere('specialization', 'like', '%'.$request->search.'%');
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('department_id')) {
            $query->where('department_id', $request->department_id);
        }

        return Inertia::render('cms/teachers/index', [
            'teachers' => $query->latest()->paginate(15)->withQueryString(),
            'departments' => CmsDepartment::get(['id', 'name']),
            'filters' => $request->only('search', 'status', 'department_id'),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('cms/teachers/create', [
            'departments' => CmsDepartment::get(['id', 'name']),
        ]);
    }

    public function store(StoreTeacherRequest $request)
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validated();
        $createUser = $data['create_user_account'] ?? false;
        unset($data['create_user_account'], $data['password']);

        if ($createUser && ! empty($request->email) && ! empty($request->password)) {
            DB::transaction(function () use (&$data, $request) {
                $user = User::create([
                    'name' => $data['name'],
                    'email' => $request->email,
                    'password' => Hash::make($request->password),
                ]);
                $user->assignRole(UserRole::Teacher->value);
                $data['user_id'] = $user->id;
                CmsTeacher::create($data);
            });
        } else {
            DB::transaction(fn () => CmsTeacher::create($data));
        }

        return redirect()->route('cms.teachers.index')->with('success', 'Teacher created successfully.');
    }

    public function edit(CmsTeacher $teacher): Response
    {
        return Inertia::render('cms/teachers/edit', [
            'teacher' => $teacher->load(['user', 'department:id,name']),
            'departments' => CmsDepartment::get(['id', 'name']),
        ]);
    }

    public function update(StoreTeacherRequest $request, CmsTeacher $teacher)
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validated();
        unset($data['create_user_account'], $data['password']);

        $teacher->update($data);

        return redirect()->route('cms.teachers.index')->with('success', 'Teacher updated successfully.');
    }

    public function destroy(CmsTeacher $teacher)
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        DB::transaction(function () use ($teacher) {
            CmsSchedule::where('teacher_id', $teacher->id)
                ->chunkById(500, fn ($rows) => $rows->each->delete());

            CmsDepartment::where('head_id', $teacher->id)->update(['head_id' => null]);

            $teacher->delete();
        });

        return redirect()->route('cms.teachers.index')
            ->with('success', 'Teacher soft-deleted successfully.');
    }
}
