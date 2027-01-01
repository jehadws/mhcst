<?php

namespace App\Http\Controllers;

use App\Models\CmsActivity;
use App\Models\CmsEnrollment;
use App\Models\CmsOfficeHour;
use App\Models\CmsSchedule;
use App\Models\CmsStudent;
use App\Models\CmsSubjectAnnouncement;
use App\Models\CmsSubjectMaterial;
use App\Services\CmsAcademicSettingsService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

/**
 * One "My Term" view: this term's schedule, enrolled subjects with status,
 * grades, attendance, and pending approval requests on a single page.
 */
class MyTermController extends Controller
{
    public function __invoke(
        Request $request,
        CmsAcademicSettingsService $academicSettings,
    ): Response {
        $student = CmsStudent::with(['level.department', 'program', 'advisor'])
            ->where('user_id', $request->user()->id)
            ->first();

        $term = $academicSettings->currentTerm();
        $activeTerm = $academicSettings->activeTerm();

        $enrollments = collect();
        $sessions = [];

        if ($student !== null && $term['academic_year'] !== null && $term['semester'] !== null) {
            $enrollments = CmsEnrollment::query()
                ->with([
                    'subject:id,code,name,credits,has_lab',
                    'grade:id,enrollment_id,midterm,final,assignments,projects,participation,total,grade_letter',
                    'attendance:id,enrollment_id,status',
                ])
                ->where('student_id', $student->id)
                ->where('academic_year', $term['academic_year'])
                ->where('semester', $term['semester'])
                ->orderBy('id')
                ->get()
                ->map(fn (CmsEnrollment $enrollment): array => $this->enrollmentPayload($enrollment))
                ->values();

            if ($student->level_id !== null) {
                $sessions = CmsSchedule::query()
                    ->with(['subject:id,code,name', 'teacher:id,name'])
                    ->where('level_id', $student->level_id)
                    ->where('academic_year', $term['academic_year'])
                    ->where('semester', $term['semester'])
                    ->orderByRaw("CASE day WHEN 'saturday' THEN 1 WHEN 'sunday' THEN 2 WHEN 'monday' THEN 3 WHEN 'tuesday' THEN 4 WHEN 'wednesday' THEN 5 WHEN 'thursday' THEN 6 ELSE 7 END")
                    ->orderBy('start_time')
                    ->get()
                    ->map(fn (CmsSchedule $schedule): array => [
                        'id' => $schedule->id,
                        'day' => $schedule->day,
                        'start_time' => $schedule->start_time,
                        'end_time' => $schedule->end_time,
                        'room' => $schedule->room,
                        'type' => $schedule->type,
                        'subject' => $schedule->subject === null ? null : [
                            'id' => $schedule->subject->id,
                            'code' => $schedule->subject->code,
                            'name' => $schedule->subject->name,
                        ],
                        'teacher' => $schedule->teacher === null ? null : [
                            'id' => $schedule->teacher->id,
                            'name' => $schedule->teacher->name,
                        ],
                    ])
                    ->all();
            }
        }

        $advisorOfficeHours = ($student?->advisor_id && Schema::hasTable('cms_office_hours'))
            ? CmsOfficeHour::query()
                ->where('teacher_id', $student->advisor_id)
                ->when($activeTerm !== null, fn ($q) => $q->where(fn ($sub) => $sub->where('term_id', $activeTerm->id)->orWhereNull('term_id')))
                ->get(['id', 'day', 'start_time', 'end_time', 'location'])
                ->all()
            : [];

        $activities = Schema::hasTable('cms_activities')
            ? CmsActivity::query()
                ->where('is_public', true)
                ->where('starts_at', '>=', now()->subDay())
                ->orderBy('starts_at')
                ->limit(5)
                ->get(['id', 'title', 'type', 'location', 'starts_at'])
                ->all()
            : [];

        $subjectIds = $enrollments->pluck('subject.id')->filter()->unique()->values()->all();

        $subjectAnnouncements = ($subjectIds !== [] && Schema::hasTable('cms_subject_announcements'))
            ? CmsSubjectAnnouncement::query()
                ->with(['subject:id,code,name', 'author:id,name'])
                ->whereIn('subject_id', $subjectIds)
                ->orderByDesc('pinned')
                ->latest()
                ->limit(8)
                ->get(['id', 'subject_id', 'created_by', 'title', 'body', 'priority', 'pinned', 'created_at'])
                ->all()
            : [];

        $materialCounts = ($subjectIds !== [] && Schema::hasTable('cms_subject_materials'))
            ? CmsSubjectMaterial::query()
                ->whereIn('subject_id', $subjectIds)
                ->where('is_published', true)
                ->selectRaw('subject_id, COUNT(*) as aggregate')
                ->groupBy('subject_id')
                ->pluck('aggregate', 'subject_id')
                ->all()
            : [];

        return Inertia::render('dashboard/student/my-term', [
            'student' => $this->studentPayload($student),
            'term' => [
                ...$term,
                'classes_start_at' => $activeTerm?->classes_start_at?->toDateString(),
                'classes_end_at' => $activeTerm?->classes_end_at?->toDateString(),
                'midterm_starts_at' => $activeTerm?->midterm_starts_at?->toDateString(),
                'final_exams_start_at' => $activeTerm?->final_exams_start_at?->toDateString(),
                'grades_due_at' => $activeTerm?->grades_due_at?->toDateString(),
            ],
            'registration_window' => $student === null
                ? ['open' => false, 'student_active' => false]
                : $academicSettings->registrationWindowFor($student),
            'enrollments' => $enrollments,
            'sessions' => $sessions,
            'advisor' => $student?->advisor === null ? null : [
                'name' => $student->advisor->name,
                'academic_rank' => $student->advisor->academic_rank,
                'email' => $student->advisor->email,
                'office_hours' => $advisorOfficeHours,
            ],
            'activities' => $activities,
            'subjectAnnouncements' => $subjectAnnouncements,
            'materialCounts' => $materialCounts,
        ]);
    }

    /**
     * One enrolled subject with its grade and attendance summary for the term.
     *
     * @return array<string, mixed>
     */
    private function enrollmentPayload(CmsEnrollment $enrollment): array
    {
        $attendanceRecords = $enrollment->attendance;
        $totalSessions = $attendanceRecords->count();

        return [
            'id' => $enrollment->id,
            'status' => $enrollment->status,
            'source' => $enrollment->source,
            'withdrawn_reason' => $enrollment->withdrawn_reason,
            'subject' => $enrollment->subject === null ? null : [
                'id' => $enrollment->subject->id,
                'code' => $enrollment->subject->code,
                'name' => $enrollment->subject->name,
                'credits' => (int) $enrollment->subject->credits,
                'has_lab' => (bool) $enrollment->subject->has_lab,
            ],
            'grade' => $enrollment->grade === null ? null : [
                'total' => $enrollment->grade->total,
                'grade_letter' => $enrollment->grade->grade_letter,
            ],
            'attendance' => [
                'total' => $totalSessions,
                'absent' => $attendanceRecords->where('status', 'absent')->count(),
                'rate' => $totalSessions === 0
                    ? null
                    : round($attendanceRecords->whereIn('status', ['present', 'late'])->count() / $totalSessions * 100, 1),
            ],
        ];
    }

    /**
     * Shared student profile shape for the "my studies" pages.
     */
    private function studentPayload(?CmsStudent $student): ?array
    {
        if ($student === null) {
            return null;
        }

        return [
            'id' => $student->id,
            'name' => $student->name,
            'student_no' => $student->student_no,
            'status' => $student->status,
            'department' => $student->level?->department?->name,
            'level' => $student->level === null ? null : [
                'year' => (int) $student->level->year,
                'section' => $student->level->section,
            ],
        ];
    }
}
