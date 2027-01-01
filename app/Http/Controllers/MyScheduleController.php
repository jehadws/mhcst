<?php

namespace App\Http\Controllers;

use App\Models\CmsSchedule;
use App\Models\CmsStudent;
use App\Services\StudentPortalDataService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MyScheduleController extends Controller
{
    public function __construct(private StudentPortalDataService $studentPortal) {}

    /**
     * The student's weekly schedule for the active term (ordered Saturday first).
     */
    public function __invoke(Request $request): Response
    {
        $student = CmsStudent::query()
            ->where('user_id', $request->user()->id)
            ->first();

        $sessions = $this->studentPortal->activeTermSchedules($student)
            ->map(fn (CmsSchedule $schedule): array => [
                'id' => $schedule->id,
                'day' => $schedule->day,
                'start_time' => $schedule->start_time,
                'end_time' => $schedule->end_time,
                'room' => $schedule->facility?->name ?: $schedule->room,
                'type' => $schedule->type,
                'subject' => $schedule->subject === null ? null : [
                    'id' => $schedule->subject->id,
                    'code' => $schedule->subject->code,
                    'name' => $schedule->subject->name,
                    'name_en' => $schedule->subject->name_en,
                ],
                'teacher' => $schedule->teacher === null ? null : [
                    'id' => $schedule->teacher->id,
                    'name' => $schedule->teacher->name,
                ],
            ])
            ->values()
            ->all();

        return Inertia::render('dashboard/student/my-schedule', [
            'student' => $this->studentPortal->studentPayload($student),
            'sessions' => $sessions,
        ]);
    }
}
