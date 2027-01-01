<?php

namespace App\Http\Controllers;

use App\Models\CmsEnrollment;
use App\Models\CmsStudent;
use App\Models\CmsSubjectAnnouncement;
use App\Models\CmsSubjectMaterial;
use App\Services\CmsAcademicSettingsService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class MyCoursesController extends Controller
{
    public function __construct(private CmsAcademicSettingsService $academicSettings) {}

    /**
     * All of the student's course enrollments, newest term first.
     */
    public function __invoke(Request $request): Response
    {
        $student = CmsStudent::with('level.department')
            ->where('user_id', $request->user()->id)
            ->first();

        $enrollments = $student === null
            ? []
            : CmsEnrollment::query()
                ->with('subject:id,code,name,credits,has_lab')
                ->where('student_id', $student->id)
                ->orderByDesc('academic_year')
                ->orderBy('semester')
                ->orderBy('id')
                ->get()
                ->map(fn (CmsEnrollment $enrollment): array => [
                    'id' => $enrollment->id,
                    'status' => $enrollment->status,
                    'academic_year' => $enrollment->academic_year,
                    'semester' => $enrollment->semester,
                    'subject' => $enrollment->subject === null ? null : [
                        'id' => $enrollment->subject->id,
                        'code' => $enrollment->subject->code,
                        'name' => $enrollment->subject->name,
                        'credits' => (int) $enrollment->subject->credits,
                        'has_lab' => (bool) $enrollment->subject->has_lab,
                    ],
                ])
                ->all();

        $enrolledSubjectIds = collect($enrollments)
            ->whereIn('status', ['active', 'completed'])
            ->pluck('subject.id')
            ->filter()
            ->unique()
            ->values()
            ->all();

        $materialsBySubject = [];
        $announcementsBySubject = [];

        if ($enrolledSubjectIds !== []) {
            if (Schema::hasTable('cms_subject_materials')) {
                $materialsBySubject = CmsSubjectMaterial::query()
                    ->whereIn('subject_id', $enrolledSubjectIds)
                    ->where('is_published', true)
                    ->latest()
                    ->get(['id', 'subject_id', 'title', 'description', 'type', 'file_name', 'file_size', 'external_url', 'created_at'])
                    ->groupBy('subject_id')
                    ->map(fn ($items) => $items->values()->all())
                    ->all();
            }

            if (Schema::hasTable('cms_subject_announcements')) {
                $announcementsBySubject = CmsSubjectAnnouncement::query()
                    ->with('author:id,name')
                    ->whereIn('subject_id', $enrolledSubjectIds)
                    ->orderByDesc('pinned')
                    ->latest()
                    ->get(['id', 'subject_id', 'created_by', 'title', 'body', 'priority', 'pinned', 'created_at'])
                    ->groupBy('subject_id')
                    ->map(fn ($items) => $items->values()->all())
                    ->all();
            }
        }

        return Inertia::render('dashboard/student/my-courses', [
            'student' => $this->studentPayload($student),
            'enrollments' => $enrollments,
            'materialsBySubject' => $materialsBySubject,
            'announcementsBySubject' => $announcementsBySubject,
            'term' => $this->academicSettings->currentTerm(),
            'registration_window' => $student === null
                ? ['open' => false, 'student_active' => false]
                : $this->academicSettings->registrationWindowFor($student),
        ]);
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
