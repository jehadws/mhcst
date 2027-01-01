<?php

namespace App\Http\Controllers;

use App\Models\CmsExam;
use App\Models\CmsStudent;
use App\Services\CmsAcademicSettingsService;
use App\Services\StudentPortalDataService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MyExamsController extends Controller
{
    public function __construct(
        private StudentPortalDataService $studentPortal,
        private CmsAcademicSettingsService $academicSettings,
    ) {}

    /**
     * Student-facing final exam timetable for their cohort/program in the active term.
     */
    public function __invoke(Request $request): Response
    {
        $student = CmsStudent::query()
            ->where('user_id', $request->user()->id)
            ->first();

        $term = $this->academicSettings->currentTerm();

        $exams = collect();
        if ($student !== null && ($student->level_id !== null || $student->program_id !== null)) {
            $exams = CmsExam::query()
                ->with([
                    'subject:id,code,name,name_en',
                    'teacher:id,name',
                    'facility:id,code,name',
                    'level:id,year,semester_number,section',
                ])
                ->where(function ($query) use ($student) {
                    if ($student->level_id !== null) {
                        $query->where('level_id', $student->level_id);
                    }
                    if ($student->program_id !== null) {
                        $query->orWhere(function ($pq) use ($student) {
                            $pq->whereNull('level_id')->where('program_id', $student->program_id);
                        });
                    }
                })
                ->when(
                    ! empty($term['academic_year']) && ! empty($term['semester']),
                    fn ($query) => $query
                        ->where('academic_year', $term['academic_year'])
                        ->where('semester', $term['semester'])
                )
                ->orderBy('exam_date')
                ->orderBy('start_time')
                ->get()
                ->map(fn (CmsExam $exam): array => [
                    'id' => $exam->id,
                    'exam_date' => $exam->exam_date?->toDateString(),
                    'start_time' => substr((string) $exam->start_time, 0, 5),
                    'end_time' => substr((string) $exam->end_time, 0, 5),
                    'room' => $exam->facility?->name ?: $exam->room,
                    'notes' => $exam->notes,
                    'subject' => $exam->subject === null ? null : [
                        'id' => $exam->subject->id,
                        'code' => $exam->subject->code,
                        'name' => $exam->subject->name,
                        'name_en' => $exam->subject->name_en,
                    ],
                    'teacher' => $exam->teacher === null ? null : [
                        'id' => $exam->teacher->id,
                        'name' => $exam->teacher->name,
                    ],
                ])
                ->values();
        }

        return Inertia::render('dashboard/student/my-exams', [
            'student' => $this->studentPortal->studentPayload($student),
            'activeTerm' => $term,
            'exams' => $exams->all(),
        ]);
    }
}
