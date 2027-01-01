<?php

namespace App\Services;

use App\Models\CmsStudent;
use App\Models\SiteSetting;
use App\Support\SiteLogo;
use Illuminate\Contracts\View\View;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

class CmsTranscriptService
{
    public function __construct(private StudentPortalDataService $studentPortal) {}

    /**
     * @return array{
     *   student: CmsStudent,
     *   enrollments: Collection,
     *   gpa: float|null,
     *   completedCredits: int,
     *   inProgressCredits: int,
     *   totalCredits: int,
     *   issuedAt: Carbon,
     *   logoUrl: string|null,
     *   instituteNameAr: mixed,
     *   instituteNameEn: mixed
     * }
     */
    public function dataForStudent(CmsStudent $student): array
    {
        $student->load(['level.department', 'program:id,name,name_en,degree_title,degree_title_en,total_units']);

        $enrollments = $student->enrollments()
            ->with(['subject', 'grade'])
            ->whereIn('status', ['active', 'completed'])
            ->orderBy('academic_year')
            ->orderBy('semester')
            ->get();

        $gpa = $this->studentPortal->averageFromEnrollments($enrollments);

        $completedCredits = (int) $enrollments
            ->where('status', 'completed')
            ->sum(fn ($e) => (int) ($e->subject?->credits ?? 0));

        $inProgressCredits = (int) $enrollments
            ->where('status', 'active')
            ->sum(fn ($e) => (int) ($e->subject?->credits ?? 0));

        return [
            'student' => $student,
            'enrollments' => $enrollments,
            'gpa' => $gpa,
            'completedCredits' => $completedCredits,
            'inProgressCredits' => $inProgressCredits,
            'totalCredits' => $completedCredits + $inProgressCredits,
            'issuedAt' => now(),
            'logoUrl' => SiteLogo::url(SiteSetting::get('site_logo')),
            'instituteNameAr' => SiteSetting::get('site_name_ar', 'كلية المعايير الحديثة للعلوم والتقنية'),
            'instituteNameEn' => SiteSetting::get('site_name', 'Almaayir Alhaditha College for Science and Technology'),
        ];
    }

    public function render(CmsStudent $student): View
    {
        return view('cms.transcript', $this->dataForStudent($student));
    }
}
