<?php

namespace App\Console\Commands;

use App\Models\CmsEnrollment;
use App\Models\CmsLevel;
use App\Models\CmsSchedule;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class CmsAuditDataCommand extends Command
{
    protected $signature = 'cms:audit-data';

    protected $description = 'Scan CMS records for cross-entity data integrity mismatches';

    public function handle(): int
    {
        $issues = [];

        // 1. Students whose program doesn't match their group's program
        $studentProgramMismatch = CmsStudent::query()
            ->with(['level:id,department_id,program_id,year,section', 'program:id,name,department_id'])
            ->whereHas('level')
            ->get()
            ->filter(function (CmsStudent $student) {
                $level = $student->level;
                if (! $level) {
                    return false;
                }
                if ($student->program_id !== null && $level->program_id !== null && (int) $student->program_id !== (int) $level->program_id) {
                    return true;
                }
                if ($student->program && (int) $student->program->department_id !== (int) $level->department_id) {
                    return true;
                }

                return false;
            });

        foreach ($studentProgramMismatch as $s) {
            $issues[] = ['Student↔Program', "Student {$s->student_no} ({$s->name}): program_id={$s->program_id} vs level.program_id={$s->level?->program_id}"];
        }

        // 2. Enrollments mismatched by department, study plan, or study year
        $enrollments = CmsEnrollment::query()
            ->with(['student.level', 'student.program', 'subject'])
            ->whereIn('status', ['pending', 'active'])
            ->get();

        $planRows = DB::table('cms_program_subject')
            ->get(['program_id', 'subject_id', 'study_year'])
            ->keyBy(fn ($r) => "{$r->program_id}:{$r->subject_id}");

        $programsWithPlans = $planRows->map(fn ($r) => (int) $r->program_id)->unique()->flip();

        foreach ($enrollments as $enr) {
            $student = $enr->student;
            $subject = $enr->subject;
            if (! $student || ! $subject) {
                continue;
            }

            if (! $subject->is_active) {
                $issues[] = ['Enrollment↔InactiveSubject', "Enrollment #{$enr->id}: {$student->student_no} in inactive {$subject->code}"];
            }

            if ($subject->department_id !== null && $student->level && (int) $subject->department_id !== (int) $student->level->department_id) {
                $issues[] = ['Enrollment↔Department', "Enrollment #{$enr->id}: {$student->student_no} (dept {$student->level->department_id}) in {$subject->code} (dept {$subject->department_id})"];
            }

            if ($student->program_id !== null && $programsWithPlans->has((int) $student->program_id)) {
                $key = "{$student->program_id}:{$subject->id}";
                $planEntry = $planRows->get($key);
                if (! $planEntry) {
                    $issues[] = ['Enrollment↔StudyPlan', "Enrollment #{$enr->id}: {$student->student_no} in {$subject->code} (not in program {$student->program_id} plan)"];
                } elseif ($planEntry->study_year !== null && $student->level && (int) $planEntry->study_year !== (int) $student->level->year) {
                    $issues[] = ['Enrollment↔Year', "Enrollment #{$enr->id}: {$student->student_no} (Year {$student->level->year}) in {$subject->code} (Year {$planEntry->study_year})"];
                }
            }
        }

        // 3. Levels exceeding capacity or program duration
        $levels = CmsLevel::with('program:id,duration_years')->withCount('students')->get();
        foreach ($levels as $lvl) {
            if ($lvl->students_count > $lvl->capacity) {
                $issues[] = ['Level↔Capacity', "Level #{$lvl->id} (Y{$lvl->year}-{$lvl->section}): {$lvl->students_count} students > capacity {$lvl->capacity}"];
            }
            if ($lvl->program && $lvl->program->duration_years > 0 && $lvl->year > $lvl->program->duration_years) {
                $issues[] = ['Level↔Duration', "Level #{$lvl->id}: Year {$lvl->year} exceeds program duration {$lvl->program->duration_years}"];
            }
        }

        // 4. Subjects with inconsistent lab flag vs practical hours
        $badSubjects = CmsSubject::query()
            ->where(function ($q) {
                $q->where(fn ($w) => $w->where('has_lab', true)->where('practical_hours', 0))
                    ->orWhere(fn ($w) => $w->where('has_lab', false)->where('practical_hours', '>', 0));
            })
            ->get(['id', 'code', 'has_lab', 'practical_hours']);

        foreach ($badSubjects as $subj) {
            $issues[] = ['Subject↔LabHours', "{$subj->code}: has_lab=".($subj->has_lab ? 'true' : 'false').", practical_hours={$subj->practical_hours}"];
        }

        // 5. Schedules mismatched by department or lab/classroom
        $schedules = CmsSchedule::with(['subject', 'level', 'facility'])->get();
        foreach ($schedules as $sch) {
            if ($sch->subject && $sch->level && $sch->subject->department_id !== null && (int) $sch->subject->department_id !== (int) $sch->level->department_id) {
                $issues[] = ['Schedule↔Department', "Schedule #{$sch->id}: {$sch->subject->code} (dept {$sch->subject->department_id}) scheduled for level #{$sch->level->id} (dept {$sch->level->department_id})"];
            }
            if ($sch->type === 'lab' && $sch->facility && $sch->facility->type === 'classroom') {
                $issues[] = ['Schedule↔Facility', "Schedule #{$sch->id}: lab session assigned to classroom {$sch->facility->name}"];
            }
        }

        if (empty($issues)) {
            $this->info('CMS data audit passed — zero integrity mismatches found.');

            return self::SUCCESS;
        }

        $this->table(['Check', 'Detail'], $issues);
        $this->warn('Found '.count($issues).' integrity issue(s).');

        return self::FAILURE;
    }
}
