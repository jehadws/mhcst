<?php

namespace App\Services;

use App\Models\CmsApplication;
use App\Models\CmsApplicationDocument;
use App\Models\CmsDepartment;
use App\Models\CmsDocumentType;
use App\Models\CmsLevel;
use App\Models\CmsProgram;
use App\Models\CmsStudent;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * The admission lifecycle (phase 2): public form drafts, application
 * submission, and the dedicated admin accept / reject / review actions.
 *
 * Invariants:
 * - Applicant ≠ student. cms_students rows (and student numbers) are only
 *   created at acceptance; registration only creates the User + application.
 * - Acceptance is transactional: level row lock → seat check → student
 *   creation/activation → application status flip, all inside one commit,
 *   mirroring the CmsStudent::generateStudentNo() lock contract.
 * - Every status change is audited through HasAuditable on CmsApplication.
 */
class CmsAdmissionService
{
    public function __construct(
        private CmsAcademicSettingsService $settings,
        private CmsApplicationNotifier $notifier,
    ) {}

    /**
     * Departments (with their selectable programs) on the public form,
     * filtered by the admission settings' allowed department/level lists.
     * Applicants choose a program; the year/section level is assigned later
     * by the admission team.
     */
    public function departmentOptions(): array
    {
        $departmentIds = $this->settings->allowedDepartmentIds();
        $levelIds = $this->settings->allowedLevelIds();

        $programFilter = function ($query) use ($levelIds) {
            return $query->whereNull('deleted_at')
                ->where('is_active', true)
                ->where('accepts_applications', true)
                ->when($levelIds !== null, fn ($q) => $q->whereHas(
                    'levels',
                    fn ($lq) => $lq->whereIn('id', $levelIds),
                ));
        };

        return CmsDepartment::query()
            ->whereNull('deleted_at')
            ->when($departmentIds !== null, fn ($query) => $query->whereIn('id', $departmentIds))
            ->whereHas('programs', $programFilter)
            ->orderBy('name')
            ->with(['programs' => fn ($query) => $programFilter($query)->orderBy('sort_order')->orderBy('name')])
            ->get()
            ->map(fn (CmsDepartment $department) => [
                'id' => $department->id,
                'name' => $department->name,
                'name_en' => $department->name_en,
                'programs' => $department->programs->map(fn (CmsProgram $program) => [
                    'id' => $program->id,
                    'name' => $program->name,
                    'name_en' => $program->name_en,
                    'degree_title' => $program->degree_title,
                    'degree_title_en' => $program->degree_title_en,
                ])->values()->all(),
            ])
            ->values()
            ->all();
    }

    /**
     * Admission document checklist definitions from the brochure.
     *
     * @return list<array<string, mixed>>
     */
    public function documentChecklist(): array
    {
        if (! Schema::hasTable('cms_document_types')) {
            return [];
        }

        return CmsDocumentType::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get()
            ->map(fn (CmsDocumentType $doc) => [
                'id' => $doc->id,
                'code' => $doc->code,
                'name' => $doc->name,
                'applies_to' => $doc->applies_to,
                'is_required' => (bool) $doc->is_required,
                'must_be_original' => (bool) $doc->must_be_original,
                'copies_required' => (int) $doc->copies_required,
                'requires_expiry' => (bool) $doc->requires_expiry,
                'notes' => $doc->notes,
            ])
            ->all();
    }

    /**
     * The current browser's draft, if any — used to resume the form after a
     * dropped connection. Drafts are keyed by a cookie token, so the resume
     * survives the server session (e.g. the visitor comes back the next day).
     */
    public function draftForToken(string $draftToken): ?CmsApplication
    {
        return CmsApplication::query()
            ->where('status', CmsApplication::STATUS_DRAFT)
            ->where('draft_token', $draftToken)
            ->first();
    }

    /**
     * Create or refresh the browser's draft. Deliberately lenient: partial
     * payloads are fine, only the stored field types are validated.
     */
    public function saveDraft(string $draftToken, array $data): CmsApplication
    {
        $form = array_filter([
            'name' => Str::limit(trim((string) ($data['name'] ?? '')), 255, ''),
            'email' => Str::limit(trim((string) ($data['email'] ?? '')), 255, ''),
            'phone' => Str::limit(trim((string) ($data['phone'] ?? '')), 50, ''),
            'gender' => in_array($data['gender'] ?? null, ['male', 'female'], true) ? $data['gender'] : null,
            'birth_date' => $data['birth_date'] ?? null,
            'city' => Str::limit(trim((string) ($data['city'] ?? '')), 100, ''),
            'address' => Str::limit(trim((string) ($data['address'] ?? '')), 500, ''),
            'nationality' => Str::limit(trim((string) ($data['nationality'] ?? '')), 60, ''),
            'national_id' => Str::limit(trim((string) ($data['national_id'] ?? '')), 30, ''),
            'passport_no' => Str::limit(trim((string) ($data['passport_no'] ?? '')), 30, ''),
            'previous_qualification' => in_array($data['previous_qualification'] ?? null, ['secondary_science', 'technical_diploma', 'other'], true)
                ? $data['previous_qualification']
                : null,
            'previous_institution' => Str::limit(trim((string) ($data['previous_institution'] ?? '')), 255, ''),
            'qualification_year' => is_numeric($data['qualification_year'] ?? null) ? (int) $data['qualification_year'] : null,
        ], fn ($value) => $value !== null && (string) $value !== '');

        return DB::transaction(function () use ($draftToken, $data, $form) {
            $draft = $this->draftForToken($draftToken);

            if (! $draft) {
                $draft = new CmsApplication([
                    'draft_token' => $draftToken,
                    'status' => CmsApplication::STATUS_DRAFT,
                ]);
                // Quiet: autosave churn is not a lifecycle event worth auditing.
                $draft->saveQuietly();
            }

            $draft->forceFill([
                'department_id' => is_numeric($data['department_id'] ?? null) ? (int) $data['department_id'] : null,
                'program_id' => is_numeric($data['program_id'] ?? null) ? (int) $data['program_id'] : null,
                'level_id' => null,
                'applicant_type' => in_array($data['applicant_type'] ?? null, ['new', 'transfer'], true) ? $data['applicant_type'] : 'new',
                'is_international' => filter_var($data['is_international'] ?? false, FILTER_VALIDATE_BOOLEAN),
                'form_data' => $form,
            ])->saveQuietly();

            return $draft;
        });
    }

    /**
     * Convert the browser's draft (if any) into a real submitted application
     * for the freshly-created user. Must be called inside the registration
     * transaction that created the user.
     */
    public function submitFromDraft(string $draftToken, User $user, array $validated, string $departmentId, string $programId): CmsApplication
    {
        $draft = $this->draftForToken($draftToken);

        $activeTermId = $this->settings->activeTerm()?->id;

        $attributes = [
            'user_id' => $user->id,
            'department_id' => (int) $departmentId,
            'program_id' => (int) $programId,
            'level_id' => null,
            'term_id' => $activeTermId,
            'applicant_type' => in_array($validated['applicant_type'] ?? null, ['new', 'transfer'], true) ? $validated['applicant_type'] : 'new',
            'is_international' => (bool) ($validated['is_international'] ?? false),
            'form_data' => $this->submissionFormData($validated),
            'status' => CmsApplication::STATUS_SUBMITTED,
            'submitted_at' => now(),
        ];

        if ($draft) {
            $draft->update([...$attributes, 'draft_token' => null]);
            $this->syncApplicationDocuments($draft);

            return $draft;
        }

        $application = CmsApplication::create($attributes);
        $this->syncApplicationDocuments($application);

        return $application;
    }

    /**
     * Accept an application: lock the assigned level, assert a seat is left,
     * create (or activate — pre-phase-2 transition) the student, set a fresh
     * temporary password, and flip the status. The applicant chooses only a
     * program at registration, so the year/section level is either supplied
     * now by the admission team or already stamped on legacy applications.
     * Returns the accepted application and the generated temporary password,
     * which is emailed to the student so they can sign in (and is shown once
     * to the admin).
     *
     * @return array{application: CmsApplication, temp_password: string}
     */
    public function accept(CmsApplication $application, bool $forcePasswordChange = false, ?int $levelId = null): array
    {
        [$application, $tempPassword] = DB::transaction(function () use ($application, $forcePasswordChange, $levelId) {
            $application = CmsApplication::query()
                ->whereKey($application->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $this->assertActionable($application, 'قبول');

            $targetLevelId = $levelId ?? $application->level_id;

            if ($targetLevelId === null) {
                throw ValidationException::withMessages([
                    'level_id' => 'يرجى تحديد السنة والشعبة لمقدم الطلب قبل قبول الطلب. — Please assign a year/section before accepting the application.',
                ]);
            }

            $level = CmsLevel::query()
                ->whereKey($targetLevelId)
                ->lockForUpdate()
                ->first();

            if ($level === null) {
                throw ValidationException::withMessages([
                    'level_id' => 'السنة والشعبة المختارة غير موجودة. — The selected year/section does not exist.',
                ]);
            }

            if ($application->program_id !== null && $level->program_id !== null && (int) $level->program_id !== (int) $application->program_id) {
                throw ValidationException::withMessages([
                    'level_id' => 'السنة والشعبة المختارة لا تنتمي إلى برنامج مقدم الطلب. — The selected year/section does not belong to the applicant\'s program.',
                ]);
            }

            if ($application->department_id !== null && (int) $level->department_id !== (int) $application->department_id) {
                throw ValidationException::withMessages([
                    'level_id' => 'السنة والشعبة المختارة لا تنتمي إلى قسم مقدم الطلب. — The selected year/section does not belong to the applicant\'s department.',
                ]);
            }

            $this->assertLevelSeatAvailable($level);

            $programId = $level->program_id ?? $application->program_id;
            $formData = $application->form_data ?? [];
            $student = $application->user ? CmsStudent::where('user_id', $application->user->id)->first() : null;

            if ($student) {
                // Pre-phase-2 transition: pending students already carry a
                // profile and student number — activate instead of duplicating.
                $student->update([
                    'status' => 'active',
                    'level_id' => $level->id,
                    'program_id' => $programId ?? $student->program_id,
                    'admission_term_id' => $application->term_id ?? $student->admission_term_id,
                    'admission_type' => $application->applicant_type ?? $student->admission_type ?? 'new',
                    'is_international' => (bool) $application->is_international,
                ]);
            } else {
                $student = CmsStudent::create([
                    'user_id' => $application->user_id,
                    'student_no' => CmsStudent::generateStudentNo(),
                    'name' => $formData['name'] ?? $application->user?->name,
                    'email' => $formData['email'] ?? $application->user?->email,
                    'phone' => $formData['phone'] ?? null,
                    'gender' => $formData['gender'] ?? null,
                    'birth_date' => $formData['birth_date'] ?? null,
                    'address' => $formData['address'] ?? null,
                    'level_id' => $level->id,
                    'program_id' => $programId,
                    'admission_term_id' => $application->term_id ?? $this->settings->activeTerm()?->id,
                    'admission_type' => $application->applicant_type ?? 'new',
                    'is_international' => (bool) $application->is_international,
                    'nationality' => $formData['nationality'] ?? null,
                    'national_id' => $formData['national_id'] ?? null,
                    'passport_no' => $formData['passport_no'] ?? null,
                    'previous_qualification' => $formData['previous_qualification'] ?? null,
                    'previous_institution' => $formData['previous_institution'] ?? null,
                    'qualification_year' => $formData['qualification_year'] ?? null,
                    'enrollment_date' => now()->toDateString(),
                    'status' => 'active',
                ]);
            }

            if (Schema::hasTable('cms_application_documents')) {
                CmsApplicationDocument::query()
                    ->where('application_id', $application->id)
                    ->whereNull('student_id')
                    ->update(['student_id' => $student->id]);
            }

            // The account is usable only after acceptance: mint a fresh
            // password and email it. When the admin opts in, the student is
            // also forced to replace it on first login.
            $tempPassword = Str::password(12, symbols: false);

            if ($application->user) {
                $application->user->update([
                    'password' => $tempPassword,
                    'must_change_password' => $forcePasswordChange,
                    'is_active' => true,
                ]);
            }

            $application->update([
                'status' => CmsApplication::STATUS_ACCEPTED,
                'level_id' => $level->id,
                'program_id' => $programId,
                'reviewed_by' => auth()->id(),
                'reviewed_at' => now(),
            ]);

            return [$application, $tempPassword];
        });

        $this->notifier->notifyAccepted($application, $tempPassword);

        return ['application' => $application, 'temp_password' => $tempPassword];
    }

    /**
     * Reject an application with a mandatory, admin-authored reason shown to
     * the applicant on the طلبي page.
     */
    public function reject(CmsApplication $application, string $reason): CmsApplication
    {
        $application = DB::transaction(function () use ($application, $reason) {
            $application = CmsApplication::query()
                ->whereKey($application->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $this->assertActionable($application, 'رفض');

            $application->update([
                'status' => CmsApplication::STATUS_REJECTED,
                'rejected_reason' => $reason,
                'reviewed_by' => auth()->id(),
                'reviewed_at' => now(),
            ]);

            return $application;
        });

        $this->notifier->notifyRejected($application);

        return $application;
    }

    /**
     * Move a submitted application into review.
     */
    public function markUnderReview(CmsApplication $application): CmsApplication
    {
        $application = DB::transaction(function () use ($application) {
            $application = CmsApplication::query()
                ->whereKey($application->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            if ($application->status !== CmsApplication::STATUS_SUBMITTED) {
                throw ValidationException::withMessages([
                    'application' => 'يمكن تحويل الطلبات المرسلة فقط إلى حالة المراجعة. — Only submitted applications can be moved to review.',
                ]);
            }

            $application->update([
                'status' => CmsApplication::STATUS_UNDER_REVIEW,
                'reviewed_by' => auth()->id(),
                'reviewed_at' => now(),
            ]);

            return $application;
        });

        $this->notifier->notifyUnderReview($application);

        return $application;
    }

    /**
     * The live application of a logged-in applicant (draft rows excluded).
     */
    public function applicationForUser(User $user): ?CmsApplication
    {
        return CmsApplication::query()
            ->notDraft()
            ->where('user_id', $user->id)
            ->latest()
            ->first();
    }

    private function syncApplicationDocuments(CmsApplication $application): void
    {
        if (! Schema::hasTable('cms_document_types') || ! Schema::hasTable('cms_application_documents')) {
            return;
        }

        $scopes = [
            'all',
            $application->is_international ? 'international' : 'local',
        ];
        if ($application->applicant_type === 'transfer') {
            $scopes[] = 'transfer';
        }

        $docTypeIds = CmsDocumentType::query()
            ->where('is_active', true)
            ->whereIn('applies_to', $scopes)
            ->pluck('id');

        foreach ($docTypeIds as $docTypeId) {
            CmsApplicationDocument::firstOrCreate(
                [
                    'application_id' => $application->id,
                    'document_type_id' => $docTypeId,
                ],
                ['status' => 'pending']
            );
        }
    }

    private function submissionFormData(array $validated): array
    {
        return array_filter([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'gender' => $validated['gender'],
            'birth_date' => $validated['birth_date'],
            'city' => $validated['city'] ?? null,
            'address' => $validated['address'] ?? null,
            'nationality' => $validated['nationality'] ?? null,
            'national_id' => $validated['national_id'] ?? null,
            'passport_no' => $validated['passport_no'] ?? null,
            'previous_qualification' => $validated['previous_qualification'] ?? null,
            'previous_institution' => $validated['previous_institution'] ?? null,
            'qualification_year' => $validated['qualification_year'] ?? null,
        ], fn ($value) => $value !== null && $value !== '');
    }

    /**
     * Only submitted / under-review applications can be decided.
     */
    private function assertActionable(CmsApplication $application, string $actionLabel): void
    {
        if (! in_array($application->status, [CmsApplication::STATUS_SUBMITTED, CmsApplication::STATUS_UNDER_REVIEW], true)) {
            throw ValidationException::withMessages([
                'application' => "لا يمكن {$actionLabel} هذا الطلب لأن حالته الحالية «{$application->status}». — This application cannot be {$actionLabel} from its current status.",
            ]);
        }
    }

    /**
     * Level capacity limits ACTIVE students in the section. capacity = 0
     * means unlimited. Must run inside the caller's transaction (the level
     * row is locked there) so concurrent acceptances serialize.
     */
    private function assertLevelSeatAvailable(CmsLevel $level): void
    {
        $capacity = max(0, (int) ($level->capacity ?? 0));

        if ($capacity === 0) {
            return;
        }

        $activeStudents = CmsStudent::query()
            ->where('level_id', $level->getKey())
            ->where('status', 'active')
            ->count();

        if ($activeStudents >= $capacity) {
            throw ValidationException::withMessages([
                'application' => 'هذه الشعبة مكتملة العدد من الطلاب، ولا يمكن قبول طلاب آخرين فيها. — This section has reached its student capacity.',
            ]);
        }
    }
}
