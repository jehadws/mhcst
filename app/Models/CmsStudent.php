<?php

namespace App\Models;

use App\Traits\HasAuditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\DB;

class CmsStudent extends Model
{
    use HasAuditable, SoftDeletes;

    protected $fillable = [
        'user_id',
        'student_no',
        'name',
        'email',
        'phone',
        'level_id',
        'program_id',
        'admission_term_id',
        'advisor_id',
        'admission_type',
        'is_international',
        'nationality',
        'national_id',
        'passport_no',
        'previous_qualification',
        'previous_institution',
        'qualification_year',
        'graduated_at',
        'graduation_term_id',
        'graduation_gpa',
        'enrollment_date',
        'status',
        'gender',
        'birth_date',
        'address',
        'photo',
    ];

    protected function casts(): array
    {
        return [
            'enrollment_date' => 'date',
            'birth_date' => 'date',
            'is_international' => 'boolean',
            'graduated_at' => 'date',
            'graduation_gpa' => 'decimal:2',
            'deleted_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function level(): BelongsTo
    {
        return $this->belongsTo(CmsLevel::class, 'level_id');
    }

    public function program(): BelongsTo
    {
        return $this->belongsTo(CmsProgram::class, 'program_id');
    }

    public function advisor(): BelongsTo
    {
        return $this->belongsTo(CmsTeacher::class, 'advisor_id');
    }

    public function enrollments(): HasMany
    {
        return $this->hasMany(CmsEnrollment::class, 'student_id');
    }

    public function admissionTerm(): BelongsTo
    {
        return $this->belongsTo(CmsTerm::class, 'admission_term_id');
    }

    public function graduationTerm(): BelongsTo
    {
        return $this->belongsTo(CmsTerm::class, 'graduation_term_id');
    }

    public function applicationDocuments(): HasMany
    {
        return $this->hasMany(CmsApplicationDocument::class, 'student_id');
    }

    public function transferCredits(): HasMany
    {
        return $this->hasMany(CmsTransferCredit::class, 'student_id');
    }

    public function statusChanges(): HasMany
    {
        return $this->hasMany(CmsStudentStatusChange::class, 'student_id');
    }

    public function gradeAppeals(): HasMany
    {
        return $this->hasMany(CmsGradeAppeal::class, 'student_id');
    }

    public function conductCases(): HasMany
    {
        return $this->hasMany(CmsConductCase::class, 'student_id');
    }

    public function supportRecords(): HasMany
    {
        return $this->hasMany(CmsStudentSupportRecord::class, 'student_id');
    }

    public function graduationProjectMembers(): HasMany
    {
        return $this->hasMany(CmsGraduationProjectMember::class, 'student_id');
    }

    public function graduateOutcomes(): HasMany
    {
        return $this->hasMany(CmsGraduateOutcome::class, 'student_id');
    }

    /**
     * Generate the next unique student number in the form `{year}{seq:04d}`.
     * Must be called inside a transaction that also creates the student row
     * so the lock prevents duplicate numbers under concurrent requests.
     */
    public static function generateStudentNo(): string
    {
        $year = now()->year;

        /** @var int $max */
        $max = DB::table('cms_students')
            ->where('student_no', 'like', $year.'%')
            ->lockForUpdate()
            ->max('student_no');

        $seq = $max ? (int) substr((string) $max, 4) + 1 : 1;

        return $year.str_pad((string) $seq, 4, '0', STR_PAD_LEFT);
    }
}
