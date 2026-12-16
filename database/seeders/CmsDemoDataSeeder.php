<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\CmsAttendance;
use App\Models\CmsDepartment;
use App\Models\CmsEnrollment;
use App\Models\CmsGrade;
use App\Models\CmsLevel;
use App\Models\CmsProgram;
use App\Models\CmsSchedule;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use App\Models\CmsTeacher;
use App\Models\CmsTerm;
use App\Models\NotificationTemplate;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\Models\Role;

class CmsDemoDataSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Ensure roles & brochure baseline exist
        Role::firstOrCreate(['name' => UserRole::Admin->value, 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => UserRole::Teacher->value, 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => UserRole::Student->value, 'guard_name' => 'web']);

        $this->call(CollegeBrochureSeeder::class);

        $adminUser = User::firstOrCreate(
            ['email' => 'admin@cms.local'],
            [
                'name' => 'مدير النظام الأكاديمي',
                'password' => Hash::make('password'),
            ]
        );
        $adminUser->syncRoles([UserRole::Admin->value]);

        // 2. Official Departments & Programs
        $deptCt = CmsDepartment::where('slug', 'computer-technologies')->firstOrFail();
        $deptOsh = CmsDepartment::where('slug', 'occupational-safety-health')->firstOrFail();

        $progIt = CmsProgram::where('slug', 'it')->firstOrFail();
        $progCyber = CmsProgram::where('slug', 'cybersecurity')->firstOrFail();
        $progAi = CmsProgram::where('slug', 'ai')->firstOrFail();
        $progSafety = CmsProgram::where('slug', 'safety')->firstOrFail();

        $programs = [$progIt, $progCyber, $progAi, $progSafety];

        // 3. Teachers (assign login accounts to brochure heads + additional demo faculty)
        $teacherData = [
            ['name' => 'أ. حسن أحمد مادي', 'email' => 'h.madi@mhcst.edu.ly', 'dept' => $deptCt->id, 'rank' => 'أ.', 'specialization' => 'تقنيات الحاسوب', 'qualification' => 'ماجستير'],
            ['name' => 'أ.د. أبوبكر علي أبوشيته', 'email' => 'a.abusheita@mhcst.edu.ly', 'dept' => $deptOsh->id, 'rank' => 'أ.د.', 'specialization' => 'السلامة والصحة المهنية', 'qualification' => 'دكتوراه'],
            ['name' => 'د. أحمد محمود الشريف', 'email' => 'a.sharif@cms.local', 'dept' => $deptCt->id, 'rank' => 'د.', 'specialization' => 'الذكاء الاصطناعي', 'qualification' => 'دكتوراه'],
            ['name' => 'د. فاطمة علي الورفلي', 'email' => 'f.werfali@cms.local', 'dept' => $deptCt->id, 'rank' => 'د.', 'specialization' => 'الأمن السيبراني وهندسة البرمجيات', 'qualification' => 'دكتوراه'],
            ['name' => 'أ. سالم محمد الحداد', 'email' => 's.haddad@cms.local', 'dept' => $deptCt->id, 'rank' => 'أ.', 'specialization' => 'شبكات الحاسوب والحوسبة السحابية', 'qualification' => 'ماجستير'],
            ['name' => 'د. خالد إبراهيم السويسي', 'email' => 'k.sweisi@cms.local', 'dept' => $deptOsh->id, 'rank' => 'د.', 'specialization' => 'الوقاية ومكافحة الحرائق وتحليل المخاطر', 'qualification' => 'دكتوراه'],
        ];

        $teachers = [];
        foreach ($teacherData as $t) {
            $user = User::firstOrCreate(
                ['email' => $t['email']],
                [
                    'name' => $t['name'],
                    'password' => Hash::make('password'),
                    'is_active' => true,
                ]
            );
            $user->syncRoles([UserRole::Teacher->value]);

            $teacher = CmsTeacher::updateOrCreate(
                ['email' => $t['email']],
                [
                    'user_id' => $user->id,
                    'name' => $t['name'],
                    'department_id' => $t['dept'],
                    'academic_rank' => $t['rank'],
                    'specialization' => $t['specialization'],
                    'qualification' => $t['qualification'],
                    'status' => 'active',
                    'join_date' => now()->subYears(rand(1, 5))->format('Y-m-d'),
                ]
            );
            $teachers[] = $teacher;
        }

        // Ensure official heads are linked
        $deptCt->update(['head_id' => $teachers[0]->id]);
        $deptOsh->update(['head_id' => $teachers[1]->id]);

        // 4. Levels (4 years per program, section A, capacity = 25 per brochure lab capacity)
        $levelsByProgram = [];
        foreach ($programs as $program) {
            for ($year = 1; $year <= 4; $year++) {
                $level = CmsLevel::firstOrCreate(
                    [
                        'program_id' => $program->id,
                        'year' => $year,
                        'section' => 'A',
                    ],
                    [
                        'department_id' => $program->department_id,
                        'capacity' => 25,
                    ]
                );
                $levelsByProgram[$program->slug][] = $level;
            }
        }
        $allLevels = collect($levelsByProgram)->flatten()->values();

        // 5. Subjects & Program Study Plans
        $subjectsData = [
            // Shared general / humanities / foundation subjects (department_id = null)
            ['dept' => null, 'code' => 'GEN101', 'name' => 'اللغة العربية ومهارات الاتصال', 'name_en' => 'Arabic & Communication Skills', 'credits' => 2, 'theory' => 2, 'practical' => 0, 'has_lab' => false, 'semester' => 'first', 'lang' => 'ar', 'plans' => [
                [$progIt, 'required', 'humanities', 1], [$progCyber, 'required', 'humanities', 1], [$progAi, 'required', 'humanities', 1], [$progSafety, 'required', 'humanities', 1],
            ]],
            ['dept' => null, 'code' => 'ENG101', 'name' => 'اللغة الإنجليزية والمصطلحات التقنية', 'name_en' => 'English & Technical Terminology', 'credits' => 3, 'theory' => 3, 'practical' => 0, 'has_lab' => false, 'semester' => 'first', 'lang' => 'en', 'plans' => [
                [$progIt, 'required', 'humanities', 1], [$progCyber, 'required', 'humanities', 1], [$progAi, 'required', 'humanities', 1], [$progSafety, 'required', 'humanities', 1],
            ]],
            ['dept' => null, 'code' => 'MAT101', 'name' => 'الرياضيات المتقطعة والجبر الخطي', 'name_en' => 'Discrete Math & Linear Algebra', 'credits' => 3, 'theory' => 3, 'practical' => 0, 'has_lab' => false, 'semester' => 'first', 'lang' => 'both', 'plans' => [
                [$progIt, 'required', 'foundation', 1], [$progCyber, 'required', 'foundation', 1], [$progAi, 'required', 'foundation', 1],
            ]],
            // Computer Technologies subjects
            ['dept' => $deptCt->id, 'code' => 'CT101', 'name' => 'مقدمة في البرمجة وهياكل البيانات', 'name_en' => 'Intro to Programming & Data Structures', 'credits' => 3, 'theory' => 2, 'practical' => 2, 'has_lab' => true, 'semester' => 'first', 'lang' => 'both', 'plans' => [
                [$progIt, 'required', 'foundation', 1], [$progCyber, 'required', 'foundation', 1], [$progAi, 'required', 'foundation', 1],
            ]],
            ['dept' => $deptCt->id, 'code' => 'IT201', 'name' => 'قواعد البيانات والنظم المؤسسية', 'name_en' => 'Databases & Enterprise Systems', 'credits' => 3, 'theory' => 2, 'practical' => 2, 'has_lab' => true, 'semester' => 'first', 'lang' => 'both', 'plans' => [
                [$progIt, 'required', 'specialized', 2], [$progCyber, 'required', 'foundation', 2], [$progAi, 'required', 'foundation', 2],
            ]],
            ['dept' => $deptCt->id, 'code' => 'IT301', 'name' => 'تطوير تطبيقات الويب والهواتف الذكية', 'name_en' => 'Web & Mobile App Development', 'credits' => 3, 'theory' => 2, 'practical' => 2, 'has_lab' => true, 'semester' => 'second', 'lang' => 'both', 'plans' => [
                [$progIt, 'required', 'specialized', 3],
            ]],
            ['dept' => $deptCt->id, 'code' => 'CYB201', 'name' => 'أمن الشبكات والاختراق الأخلاقي', 'name_en' => 'Network Security & Ethical Hacking', 'credits' => 3, 'theory' => 2, 'practical' => 2, 'has_lab' => true, 'semester' => 'first', 'lang' => 'both', 'plans' => [
                [$progCyber, 'required', 'specialized', 2], [$progIt, 'elective', 'specialized', 3],
            ]],
            ['dept' => $deptCt->id, 'code' => 'CYB301', 'name' => 'مراكز العمليات الأمنية والاستجابة للحوادث', 'name_en' => 'SOC Operations & Incident Response', 'credits' => 3, 'theory' => 2, 'practical' => 2, 'has_lab' => true, 'semester' => 'second', 'lang' => 'both', 'plans' => [
                [$progCyber, 'required', 'specialized', 3],
            ]],
            ['dept' => $deptCt->id, 'code' => 'AI201', 'name' => 'تعلم الآلة والتعلم العميق', 'name_en' => 'Machine Learning & Deep Learning', 'credits' => 3, 'theory' => 2, 'practical' => 2, 'has_lab' => true, 'semester' => 'first', 'lang' => 'both', 'plans' => [
                [$progAi, 'required', 'specialized', 2],
            ]],
            ['dept' => $deptCt->id, 'code' => 'AI301', 'name' => 'الذكاء التوليدي ومعالجة اللغات الطبيعية', 'name_en' => 'Generative AI & NLP', 'credits' => 3, 'theory' => 2, 'practical' => 2, 'has_lab' => true, 'semester' => 'second', 'lang' => 'both', 'plans' => [
                [$progAi, 'required', 'specialized', 3], [$progIt, 'elective', 'specialized', 4],
            ]],
            ['dept' => $deptCt->id, 'code' => 'CT490', 'name' => 'التدريب الميداني (تقنيات الحاسوب)', 'name_en' => 'Field Training (Computer Technologies)', 'credits' => 5, 'theory' => 0, 'practical' => 10, 'has_lab' => true, 'semester' => 'first', 'lang' => 'both', 'plans' => [
                [$progIt, 'required', 'field_training', 4], [$progCyber, 'required', 'field_training', 4], [$progAi, 'required', 'field_training', 4],
            ]],
            ['dept' => $deptCt->id, 'code' => 'CT499', 'name' => 'مشروع التخرج التطبيقي', 'name_en' => 'Applied Graduation Project', 'credits' => 6, 'theory' => 2, 'practical' => 8, 'has_lab' => true, 'semester' => 'second', 'lang' => 'both', 'plans' => [
                [$progIt, 'required', 'graduation_project', 4], [$progCyber, 'required', 'graduation_project', 4], [$progAi, 'required', 'graduation_project', 4],
            ]],
            // Occupational Safety & Health subjects
            ['dept' => $deptOsh->id, 'code' => 'OSH101', 'name' => 'مبادئ السلامة والصحة المهنية', 'name_en' => 'Principles of Occupational Safety & Health', 'credits' => 3, 'theory' => 3, 'practical' => 0, 'has_lab' => false, 'semester' => 'first', 'lang' => 'both', 'plans' => [
                [$progSafety, 'required', 'general_tech', 1],
            ]],
            ['dept' => $deptOsh->id, 'code' => 'OSH201', 'name' => 'تحديد المخاطر وتقييمها في بيئة العمل', 'name_en' => 'Hazard Identification & Risk Assessment', 'credits' => 3, 'theory' => 2, 'practical' => 2, 'has_lab' => true, 'semester' => 'first', 'lang' => 'both', 'plans' => [
                [$progSafety, 'required', 'specialized', 2],
            ]],
            ['dept' => $deptOsh->id, 'code' => 'OSH202', 'name' => 'الوقاية ومكافحة الحرائق', 'name_en' => 'Fire Prevention & Firefighting Operations', 'credits' => 3, 'theory' => 1, 'practical' => 4, 'has_lab' => true, 'semester' => 'second', 'lang' => 'both', 'plans' => [
                [$progSafety, 'required', 'specialized', 2],
            ]],
            ['dept' => $deptOsh->id, 'code' => 'OSH301', 'name' => 'سلامة قطاع النفط والطاقة والصناعة', 'name_en' => 'Oil, Energy & Industrial Safety', 'credits' => 3, 'theory' => 2, 'practical' => 2, 'has_lab' => true, 'semester' => 'first', 'lang' => 'both', 'plans' => [
                [$progSafety, 'required', 'specialized', 3],
            ]],
        ];

        $subjects = [];
        foreach ($subjectsData as $s) {
            $subject = CmsSubject::updateOrCreate(
                ['code' => $s['code']],
                [
                    'department_id' => $s['dept'],
                    'name' => $s['name'],
                    'name_en' => $s['name_en'],
                    'credits' => $s['credits'],
                    'theory_hours' => $s['theory'],
                    'practical_hours' => $s['practical'],
                    'has_lab' => $s['has_lab'],
                    'semester' => $s['semester'],
                    'instruction_language' => $s['lang'],
                    'is_active' => true,
                ]
            );
            $subjects[] = $subject;

            foreach ($s['plans'] as [$program, $type, $category, $studyYear]) {
                DB::table('cms_program_subject')->updateOrInsert(
                    ['program_id' => $program->id, 'subject_id' => $subject->id],
                    [
                        'type' => $type,
                        'category' => $category,
                        'study_year' => $studyYear,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]
                );
            }
        }

        // 6. Active Term (2026-2027 / first)
        $activeTerm = CmsTerm::updateOrCreate(
            ['academic_year' => '2026-2027', 'semester' => 'first'],
            [
                'is_active' => true,
                'classes_start_at' => '2026-10-01',
                'midterm_starts_at' => '2026-11-15',
                'final_exams_start_at' => '2027-01-15',
                'classes_end_at' => '2027-01-25',
            ]
        );
        CmsTerm::whereKeyNot($activeTerm->id)->update(['is_active' => false]);

        // 7. Students (24 students across the 4 programs, max 25/section)
        $studentNames = [
            'عبدالرحمن طارق', 'سارة خالد', 'يوسف محمود', 'خديجة سالم', 'حمزة علي',
            'ريم مصطفى', 'إبراهيم حسن', 'نور هاني', 'بلال رجب', 'زينب مسعود',
            'مالك عادل', 'أسماء بشير', 'مصطفى كمال', 'آية فرج', 'عمر فتحي',
        ];

        $students = [];
        for ($i = 1; $i <= 24; $i++) {
            $name = $studentNames[$i % count($studentNames)].' ('.$i.')';
            $stuNo = '2026'.str_pad((string) $i, 4, '0', STR_PAD_LEFT);
            $level = $allLevels[$i % $allLevels->count()];
            $advisor = collect($teachers)->firstWhere('department_id', $level->department_id) ?? $teachers[0];

            $students[] = CmsStudent::updateOrCreate(
                ['student_no' => $stuNo],
                [
                    'name' => $name,
                    'email' => "student{$i}@cms.local",
                    'phone' => '091'.rand(1000000, 9999999),
                    'level_id' => $level->id,
                    'program_id' => $level->program_id,
                    'admission_term_id' => $activeTerm->id,
                    'advisor_id' => $advisor->id,
                    'admission_type' => $i % 10 === 0 ? 'transfer' : 'new',
                    'is_international' => $i % 8 === 0,
                    'nationality' => $i % 8 === 0 ? 'Tunisian' : 'Libyan',
                    'previous_qualification' => $i % 3 === 0 ? 'technical_diploma' : 'secondary_science',
                    'enrollment_date' => '2026-09-15',
                    'status' => 'active',
                    'gender' => $i % 2 === 0 ? 'female' : 'male',
                ]
            );
        }

        // Link first two students to login accounts for dashboard / transcript testing
        foreach ([1, 2] as $index) {
            $student = $students[$index - 1];
            $studentUser = User::firstOrCreate(
                ['email' => "student{$index}@cms.local"],
                [
                    'name' => $student->name,
                    'password' => Hash::make('password'),
                    'is_active' => true,
                ]
            );
            $studentUser->syncRoles([UserRole::Student->value]);
            $student->update(['user_id' => $studentUser->id]);
        }

        // 8. Enrollments, Grades (30% / 20% / 50%) & Attendance
        foreach ($students as $student) {
            $planSubjectIds = DB::table('cms_program_subject')
                ->where('program_id', $student->program_id)
                ->pluck('subject_id');

            $matchingSubjects = CmsSubject::whereIn('id', $planSubjectIds)
                ->where('semester', 'first')
                ->take(3)
                ->get();

            foreach ($matchingSubjects as $subject) {
                $enrollment = CmsEnrollment::firstOrCreate(
                    [
                        'student_id' => $student->id,
                        'subject_id' => $subject->id,
                        'academic_year' => '2026-2027',
                        'semester' => 'first',
                    ],
                    [
                        'term_id' => $activeTerm->id,
                        'enrollment_date' => '2026-09-20',
                        'status' => 'active',
                        'source' => 'admin',
                    ]
                );

                CmsGrade::firstOrCreate(
                    ['enrollment_id' => $enrollment->id],
                    [
                        'midterm' => rand(65, 95),
                        'final' => rand(65, 98),
                        'assignments' => rand(70, 100),
                        'projects' => rand(70, 100),
                        'participation' => rand(80, 100),
                        'entered_by' => $teachers[0]->user_id,
                        'entered_at' => now(),
                    ]
                );

                if ($enrollment->attendance()->count() === 0) {
                    for ($d = 1; $d <= 5; $d++) {
                        CmsAttendance::create([
                            'enrollment_id' => $enrollment->id,
                            'date' => now()->subDays($d)->format('Y-m-d'),
                            'status' => rand(1, 10) > 2 ? 'present' : 'absent',
                            'recorded_by' => $teachers[0]->user_id,
                        ]);
                    }
                }
            }
        }

        // 9. Timetable Schedules (linked to facilities)
        $ctLabId = DB::table('cms_facilities')->where('code', 'LAB-CT-01')->value('id');
        $oshGroundId = DB::table('cms_facilities')->where('code', 'GROUND-OSH-01')->value('id');
        $days = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday'];

        foreach (array_slice($subjects, 0, 8) as $idx => $subj) {
            $deptTeachers = collect($teachers)->where('department_id', $subj->department_id)->values();
            $teacher = $deptTeachers->isNotEmpty()
                ? $deptTeachers[$idx % $deptTeachers->count()]
                : $teachers[$idx % count($teachers)];

            $level = $allLevels->firstWhere('department_id', $subj->department_id) ?? $allLevels->first();
            $facilityId = $subj->has_lab
                ? ($subj->department_id === $deptOsh->id ? $oshGroundId : $ctLabId)
                : null;

            CmsSchedule::firstOrCreate(
                [
                    'subject_id' => $subj->id,
                    'level_id' => $level->id,
                    'day' => $days[$idx % count($days)],
                    'start_time' => '09:00',
                    'academic_year' => '2026-2027',
                    'semester' => 'first',
                ],
                [
                    'teacher_id' => $teacher->id,
                    'term_id' => $activeTerm->id,
                    'facility_id' => $facilityId,
                    'end_time' => '11:00',
                    'room' => $subj->department_id === $deptOsh->id ? 'ساحة التدريب / قاعة 102' : 'معمل الحاسوب 01',
                    'type' => $subj->has_lab ? 'lab' : 'lecture',
                ]
            );
        }

        // 10. Operational sample records (office hours, activities, resources)
        if (Schema::hasTable('cms_office_hours')) {
            foreach (array_slice($teachers, 0, 4) as $idx => $teacher) {
                DB::table('cms_office_hours')->updateOrInsert(
                    [
                        'teacher_id' => $teacher->id,
                        'term_id' => $activeTerm->id,
                        'day' => $days[$idx % count($days)],
                    ],
                    [
                        'start_time' => '11:00:00',
                        'end_time' => '13:00:00',
                        'location' => 'مكتب الإرشاد الأكاديمي — الدور الأول',
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]
                );
            }
        }

        if (Schema::hasTable('cms_activities')) {
            DB::table('cms_activities')->updateOrInsert(
                ['title' => 'مسابقة البرمجة والأمن السيبراني الطلابية 2026'],
                [
                    'department_id' => $deptCt->id,
                    'type' => 'competition',
                    'description' => 'مسابقة برمجية وأمنية لطلبة قسم تقنيات الحاسوب ضمن خطة الأنشطة العلمية ورعاية المتفوقين.',
                    'location' => 'معمل الحاسوب المتخصص — السدرة، طرابلس',
                    'starts_at' => now()->addWeeks(3),
                    'ends_at' => now()->addWeeks(3)->addHours(4),
                    'is_public' => true,
                    'created_by' => $adminUser->id,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );
            DB::table('cms_activities')->updateOrInsert(
                ['title' => 'ورشة تطبيقية: الوقاية ومكافحة الحرائق في مواقع العمل'],
                [
                    'department_id' => $deptOsh->id,
                    'type' => 'workshop',
                    'description' => 'تدريب ميداني مشترك مع شركة السلامة الدولية في ساحة التدريب على مكافحة الحرائق.',
                    'location' => 'ساحة التدريب — السدرة، طرابلس',
                    'starts_at' => now()->addWeeks(4),
                    'ends_at' => now()->addWeeks(4)->addHours(5),
                    'is_public' => true,
                    'created_by' => $adminUser->id,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );
        }

        if (Schema::hasTable('cms_resources')) {
            DB::table('cms_resources')->updateOrInsert(
                ['title' => 'قواعد البيانات الرقمية والمراجع العلمية لقسم تقنيات الحاسوب'],
                [
                    'department_id' => $deptCt->id,
                    'type' => 'database',
                    'author' => 'المكتبة الورقية والإلكترونية — MHCST',
                    'is_digital' => true,
                    'is_required' => false,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );
            DB::table('cms_resources')->updateOrInsert(
                ['title' => 'الدليل المرجعي لمعايير السلامة والصحة المهنية (OSHA & ISO 45001)'],
                [
                    'department_id' => $deptOsh->id,
                    'type' => 'reference',
                    'author' => 'قسم السلامة والصحة المهنية',
                    'is_digital' => true,
                    'is_required' => true,
                    'copies_available' => 15,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );
        }

        NotificationTemplate::firstOrCreate(
            ['trigger_event' => 'attendance.alert', 'channel' => 'email'],
            [
                'name' => 'Attendance Alert',
                'subject' => 'تنبيه غياب — {student_name} — {subject_name}',
                'body' => "عزيزي/عزيزتي {student_name},\n\nنود إبلاغكم بوجود تنبيه غياب في مادة {subject_name}:\n{reasons}\n\nيرجى مراجعة شؤون الطلاب.",
            ]
        );

        NotificationTemplate::firstOrCreate(
            ['trigger_event' => 'registration.approved', 'channel' => 'email'],
            [
                'name' => 'Registration Approved',
                'subject' => 'تمت الموافقة على تسجيلك — {subject_name}',
                'body' => "عزيزي/عزيزتي {student_name},\n\nتمت الموافقة على تسجيلكم في مادة {subject_name} للفصل {semester} من العام الدراسي {academic_year}.\n\nمع خالص التقدير,\nشؤون الطلاب",
            ]
        );

        NotificationTemplate::firstOrCreate(
            ['trigger_event' => 'registration.rejected', 'channel' => 'email'],
            [
                'name' => 'Registration Rejected',
                'subject' => 'لم يتم قبول طلب التسجيل — {subject_name}',
                'body' => "عزيزي/عزيزتي {student_name},\n\nنعتذر منكم، لم يتم قبول طلب تسجيلكم في مادة {subject_name} للفصل {semester} من العام الدراسي {academic_year}. يمكنكم إعادة التسجيل عبر بوابة الطالب أو مراجعة شؤون الطلاب لمعرفة الأسباب.",
            ]
        );
    }
}
