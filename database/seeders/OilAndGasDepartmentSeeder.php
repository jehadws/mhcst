<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/*
 * Oil and Gas Technologies Department (2026/2027) from new_data/ brochures & guide.
 * Idempotent: keyed on slug / code / department+name.
 *
 * Run AFTER the three cms migrations:
 *   php artisan db:seed --class=OilAndGasDepartmentSeeder
 *
 * Deliberately NOT modified here (awaiting college confirmation):
 *   - Global cms_assessment_components (30/20/50 vs 30/10/60 vs 40/60).
 *   - Global cms_grade_scales (pass at 65% vs 50%).
 *   - Fee page content (cms_pages refund-policy).
 *   - Absenteeism threshold (default 20% vs 25% in department guide).
 *   - Elective courses beyond PET416 (guide states "1 of 4", only PET416 is listed).
 *   - max_credits_per_term (spec says 18 / 21 if >75%, but Sem 1 = 20 and Sem 3 = 21).
 *   - Unconfirmed partner MOUs (Libyan Petroleum Institute, Janzour Tech, Univ. of Tripoli).
 *   - ENG111 description (source guide p.30 has copy-paste text from Digital Marketing).
 *   - Teacher emails/phones (not present in source files — left NULL, never fabricated).
 */
class OilAndGasDepartmentSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();
        $address = 'كلية المعايير الحديثة للعلوم والتقنية – السدرة، طرابلس، ليبيا';

        // ---------- department ----------
        $deptSlug = 'oil-and-gas-technologies';
        $deptData = [
            'slug' => $deptSlug,
            'name' => 'قسم تقنيات النفط والغاز',
            'name_en' => 'Oil and Gas Technologies Department',
            'description' => 'قسم هندسي تقني يمنح درجة البكالوريوس التقني في تقنيات النفط والغاز خلال 8 فصول دراسية (142 وحدة / 42 مقرراً)، ويغطي مجالات الجيولوجيا والحفر والإنتاج والمكامن.',
            'vision' => 'الإبداع والريادة والتميز في علوم التقنيات النفطية والغاز وفق أحدث المناهج الدراسية والمعايير الأكاديمية المعترف بها محلياً ودولياً وتوظيف نتائج البحث العلمي في خدمة المجتمع.',
            'mission' => 'تخريج تقنيين نفط وغاز متخصصين في ممارستهم للمهنة وذلك لتلبية احتياجات سوق العمل استناداً على قيم المجتمع وأخلاقياته من خلال تنفيذ مناهج تعليمية وبرامج دراسية علمية وتدريبية وتوظيف التكنولوجيا لخدمة ذلك وفقاً لأحدث المعايير الأكاديمية.',
            'objectives' => json_encode([
                'تزويد الطالب بما ينمي مهاراته العلمية والعملية والذهنية وتهيئته لحل المشاكل بشكل علمي واقتصادي من خلال تعليمه تعليماً كافياً لأساسيات العلوم الهندسية باستخدام التقنية المتقدمة والبرامج الداعمة.',
                'إعداد الكوادر العلمية في مختلف مجالات تقنيات النفط والغاز بحيث تكون قادرة على المساهمة في التنمية الصناعية والاقتصادية للمجتمع وتعزيز ثقة المجتمع والمؤسسات المحلية بمخرجات القسم.',
                'تجويد العملية التعليمية بما يتناسب ومعايير الجودة لتحقيق رؤية ورسالة القسم وذلك بإرساء بيئة علمية صحيحة للعمل الأكاديمي تدفع نحو التطور الدائم والنمو المستمر.',
                'المساهمة الفعالة في تنمية وتطوير المجتمع من خلال تقديم الاستشارات الهندسية وتنظيم دورات تطويرية وتأهيلية للمهندسين والخريجين بالتفاعل مع المؤسسات الحكومية والشركات النفطية المحلية.',
                'تنمية ودعم التعاون مع أقسام الهندسة النفطية والمراكز البحثية المناظرة المحلية.',
            ], JSON_UNESCAPED_UNICODE),
            'address' => $address,
            'is_active' => true,
            'sort_order' => 3,
        ];

        $existingDept = DB::table('cms_departments')->where('slug', $deptSlug)->first();
        if ($existingDept) {
            DB::table('cms_departments')->where('id', $existingDept->id)->update($deptData + ['updated_at' => $now]);
            $deptId = $existingDept->id;
        } else {
            $deptId = DB::table('cms_departments')->insertGetId($deptData + ['created_at' => $now, 'updated_at' => $now]);
        }

        // ---------- program ----------
        $programData = [
            'department_id' => $deptId,
            'name' => 'تقنيات النفط والغاز',
            'name_en' => 'Oil and Gas Technologies',
            'degree_title' => 'بكالوريوس تقني في تقنيات النفط والغاز',
            'degree_title_en' => 'B.Tech. / B.Sc. in Oil and Gas Technologies',
            'description' => 'برنامج البكالوريوس التقني (142 وحدة دراسية / 42 مقرراً على 8 فصول دراسية نظامية)، معتمد باللغتين العربية والإنجليزية مع اعتماد الإنجليزية في المصطلحات ومقررات التخصص.',
            'duration_years' => 4,
            'semesters_count' => 8,
            'total_units' => 142,
            'field_training_units' => 4,
            'graduation_project_units' => 4,
            'min_credits_per_term' => 12,
            'instruction_languages' => 'ar,en',
            'careers' => json_encode([
                'أقسام تقنيات النفط والغاز والإنتاج بالحقول النفطية',
                'مهندسو حفر وصيانة آبار النفط',
                'مهندسو مكامن نفطية في مجال تقييم المكامن وإدارة المعلومات',
                'مهندسو معامل بحثية وتطويرية وفنية بمركز أبحاث النفط والغاز',
                'مهندسو سوائل حفر وكيماويات وأمن الحفر بالحقول النفطية',
                'أقسام التخطيط وهندسة المشاريع النفطية والتعليم (المعاهد المتوسطة والعليا)',
            ], JSON_UNESCAPED_UNICODE),
            'accepts_applications' => true,
            'is_active' => true,
            'sort_order' => 5,
        ];

        DB::table('cms_programs')->updateOrInsert(
            ['slug' => 'oil-and-gas'],
            $programData + ['created_at' => $now, 'updated_at' => $now]
        );
        $programId = DB::table('cms_programs')->where('slug', 'oil-and-gas')->value('id');

        // ---------- teachers (no emails/phones provided in source files) ----------
        $teachers = [
            [
                'name' => 'أ. عبدالله محمد قاسم',
                'academic_rank' => 'أ.',
                'specialization' => 'هندسة نفط وغاز',
                'qualification' => 'ماجستير',
                'is_head' => true,
            ],
            [
                'name' => 'د. منى المرغني',
                'academic_rank' => 'د.',
                'specialization' => 'جيولوجيا',
                'qualification' => 'دكتوراه',
                'is_head' => false,
            ],
        ];

        $headId = null;
        foreach ($teachers as $teacher) {
            $match = ['name' => $teacher['name'], 'department_id' => $deptId];
            $values = [
                'academic_rank' => $teacher['academic_rank'],
                'specialization' => $teacher['specialization'],
                'qualification' => $teacher['qualification'],
                'status' => 'active',
                'updated_at' => $now,
            ];

            $existingTeacher = DB::table('cms_teachers')->where($match)->first();
            if ($existingTeacher) {
                DB::table('cms_teachers')->where('id', $existingTeacher->id)->update($values);
                $teacherId = $existingTeacher->id;
            } else {
                $teacherId = DB::table('cms_teachers')->insertGetId($match + $values + ['created_at' => $now]);
            }

            if ($teacher['is_head']) {
                $headId = $teacherId;
            }
        }

        if ($headId !== null) {
            DB::table('cms_departments')
                ->where('id', $deptId)
                ->whereNull('head_id')
                ->update(['head_id' => $headId, 'updated_at' => $now]);
        }

        // ---------- specialized labs mentioned in brochure/guide ----------
        if (Schema::hasTable('cms_facilities')) {
            $facilities = [
                [
                    'code' => 'LAB-PET-01',
                    'name' => 'معمل خواص صخور وموائع المكمن',
                    'description' => 'معمل تخصصي لقسم تقنيات النفط والغاز (مذكور في النشرة التعريفية ضمن خطة التجهيز أو التعاون المشترك مع معهد النفط الليبي / كلية الهندسة التقنية جنزور / جامعة طرابلس).',
                ],
                [
                    'code' => 'LAB-PET-02',
                    'name' => 'معمل الحرارة والحجم والضغط (PVT)',
                    'description' => 'معمل تخصصي لدراسة خواص موائع المكمن وسلوك الأطوار (مذكور في النشرة التعريفية ضمن خطة التجهيز أو التعاون المشترك).',
                ],
            ];

            foreach ($facilities as $facility) {
                DB::table('cms_facilities')->updateOrInsert(
                    ['code' => $facility['code']],
                    [
                        'department_id' => $deptId,
                        'type' => 'lab',
                        'name' => $facility['name'],
                        'description' => $facility['description'],
                        'is_active' => true,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]
                );
            }
        }

        // ---------- study plan: 42 subjects / 142 credits (from دليل قسم تقنيات النفط والغاز الأخير 2026-2027) ----------
        // Tuple: [code, name, credits, theory, tutorial, practical, year, semester, category, type, lang, prereq, shared]
        $subjects = [
            // Semester 1 (Year 1, first) — 7 courses, 20 credits
            ['MTH103', 'رياضة 1', 3, 3, 1, 0, 1, 'first', 'general_science', 'required', 'both', null, true],
            ['CHE107', 'كيمياء عامة 1', 3, 2, 0, 2, 1, 'first', 'general_science', 'required', 'both', null, true],
            ['ENG111', 'لغة إنجليزية 1', 3, 3, 1, 0, 1, 'first', 'humanities', 'required', 'en', null, true],
            ['OSH108', 'السلامة والصحة المهنية', 3, 2, 0, 2, 1, 'first', 'general_science', 'required', 'both', null, true],
            ['TED114', 'الرسم الهندسي', 2, 1, 0, 2, 1, 'first', 'general_tech', 'required', 'both', null, true],
            ['PET101', 'جيولوجيا عامة', 3, 2, 0, 3, 1, 'first', 'specialized', 'required', 'en', null, false],
            ['PHY105', 'فيزياء 1', 3, 2, 0, 2, 1, 'first', 'general_science', 'required', 'both', null, true],

            // Semester 2 (Year 1, second) — 6 courses, 18 credits
            ['MTH104', 'رياضة 2', 3, 3, 1, 0, 1, 'second', 'general_science', 'required', 'both', 'MTH103', true],
            ['PET110', 'اللغة الإنجليزية للنفط والغاز', 3, 3, 1, 0, 1, 'second', 'specialized', 'required', 'en', 'ENG111', false],
            ['PET112', 'مقدمة هندسة النفط', 3, 3, 0, 0, 1, 'second', 'specialized', 'required', 'en', 'PET101', false],
            ['PET114', 'كيمياء عضوية', 3, 3, 0, 3, 1, 'second', 'specialized', 'required', 'en', 'CHE107', false],
            ['STA109', 'إحصاء', 3, 3, 1, 0, 1, 'second', 'general_science', 'required', 'both', null, true],
            ['CSC103', 'مهارات الحاسوب', 3, 3, 0, 3, 1, 'second', 'humanities', 'required', 'both', null, true],

            // Semester 3 (Year 2, first) — 7 courses, 21 credits
            ['PET201', 'كيمياء فيزيائية', 3, 3, 0, 3, 2, 'first', 'specialized', 'required', 'en', 'PET114', false],
            ['MTH201', 'رياضة 3', 3, 3, 1, 0, 2, 'first', 'general_science', 'required', 'both', 'MTH104', true],
            ['PET203', 'جيولوجيا البترول', 3, 2, 0, 3, 2, 'first', 'specialized', 'required', 'en', null, false],
            ['PET205', 'معدات حقول النفط', 3, 3, 1, 0, 2, 'first', 'specialized', 'required', 'en', null, false],
            ['PET207', 'هندسة الحفر', 3, 3, 1, 0, 2, 'first', 'specialized', 'required', 'en', null, false],
            ['PET209', 'خواص موائع المكمن', 3, 3, 0, 3, 2, 'first', 'specialized', 'required', 'en', 'PET112', false],
            ['PET211', 'خواص صخور المكمن', 3, 3, 1, 0, 2, 'first', 'specialized', 'required', 'en', 'PET112', false],

            // Semester 4 (Year 2, second) — 5 courses, 19 credits
            ['PET220', 'ميكانيكا الموائع', 4, 3, 0, 3, 2, 'second', 'specialized', 'required', 'en', null, false],
            ['PET222', 'تسجيل قياسات الآبار', 4, 3, 0, 3, 2, 'second', 'specialized', 'required', 'en', null, false],
            ['PET224', 'إنجاز واستكمال الآبار', 4, 4, 1, 0, 2, 'second', 'specialized', 'required', 'en', 'PET207', false],
            ['PET226', 'معمل سوائل الحفر', 3, 2, 0, 3, 2, 'second', 'specialized', 'required', 'en', null, false],
            ['PET228', 'هندسة إنتاج 1', 4, 3, 0, 3, 2, 'second', 'specialized', 'required', 'en', 'PET211', false],

            // Semester 5 (Year 3, first) — 5 courses, 19 credits
            ['PET301', 'هندسة المكامن التطبيقية', 4, 4, 0, 0, 3, 'first', 'specialized', 'required', 'en', null, false],
            ['PET303', 'مشاكل الآبار', 4, 3, 0, 3, 3, 'first', 'specialized', 'required', 'en', 'PET224', false],
            ['PET305', 'سريان الموائع خلال الأوساط المسامية', 4, 4, 1, 0, 3, 'first', 'specialized', 'required', 'en', 'PET228', false],
            ['PET307', 'معمل صخور المكمن', 3, 2, 0, 4, 3, 'first', 'specialized', 'required', 'en', 'PET211', false],
            ['PET309', 'هندسة إنتاج 2', 4, 3, 0, 3, 3, 'first', 'specialized', 'required', 'en', 'PET228', false],

            // Semester 6 (Year 3, second) — 5 courses, 19 credits
            ['PET320', 'تحسين الآبار النفطية', 4, 3, 0, 2, 3, 'second', 'specialized', 'required', 'en', 'PET309', false],
            ['PET322', 'تقييم المكامن النفطية', 4, 4, 1, 0, 3, 'second', 'specialized', 'required', 'en', 'PET301', false],
            ['PET324', 'نقل وتخزين النفط والغاز', 3, 3, 1, 0, 3, 'second', 'specialized', 'required', 'en', null, false],
            ['PET326', 'اختبارات الآبار', 4, 3, 0, 3, 3, 'second', 'specialized', 'required', 'en', 'PET301', false],
            ['PET328', 'هندسة الغاز الطبيعي', 4, 3, 0, 2, 3, 'second', 'specialized', 'required', 'en', null, false],

            // Semester 7 (Year 4, first) — 5 courses, 18 credits
            ['PET410', 'حلقات دراسية في هندسة النفط', 4, 2, 0, 4, 4, 'first', 'specialized', 'required', 'en', null, false],
            ['PET412', 'محاكاة المكامن', 4, 2, 0, 4, 4, 'first', 'specialized', 'required', 'en', 'PET326', false],
            ['PET414', 'الاسترداد الإضافي', 4, 2, 0, 4, 4, 'first', 'specialized', 'required', 'en', 'PET322', false],
            ['PET416', 'مواضيع خاصة في هندسة النفط', 3, 3, 1, 0, 4, 'first', 'specialized', 'elective', 'en', null, false],
            ['SRM418', 'مناهج البحث العلمي', 3, 3, 1, 0, 4, 'first', 'humanities', 'required', 'both', null, true],

            // Semester 8 (Year 4, second) — 2 courses, 8 credits
            ['PET460', 'تدريب ميداني', 4, 0, 0, 12, 4, 'second', 'field_training', 'required', 'both', null, false],
            ['PET486', 'مشروع التخرج', 4, 1, 0, 9, 4, 'second', 'graduation_project', 'required', 'both', null, false],
        ];

        foreach ($subjects as [$code, $name, $credits, $theory, $tutorial, $practical, $year, $semester, $category, $type, $lang, $prereq, $shared]) {
            $notes = [];
            if ($prereq !== null) {
                $notes[] = "المتطلب السابق: {$prereq}";
            }
            if ($tutorial > 0) {
                $notes[] = "ساعات تمارين أسبوعية: {$tutorial}";
            }

            $existingSubject = DB::table('cms_subjects')->where('code', $code)->first();
            if ($existingSubject) {
                $subjectId = $existingSubject->id;
            } else {
                $subjectId = DB::table('cms_subjects')->insertGetId([
                    'department_id' => $shared ? null : $deptId,
                    'code' => $code,
                    'name' => $name,
                    'credits' => $credits,
                    'theory_hours' => $theory,
                    'practical_hours' => $practical,
                    'has_lab' => $practical > 0,
                    'semester' => $semester,
                    'instruction_language' => $lang,
                    'is_active' => true,
                    'description' => $notes !== [] ? implode(' | ', $notes) : null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            DB::table('cms_program_subject')->updateOrInsert(
                ['program_id' => $programId, 'subject_id' => $subjectId],
                [
                    'type' => $type,
                    'category' => $category,
                    'study_year' => $year,
                    'semester_number' => max(1, min(8, ($year - 1) * 2 + ($semester === 'second' ? 2 : 1))),
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );
        }

        // ---------- relational prerequisites (from guide codes) ----------
        if (Schema::hasTable('cms_subject_prerequisites')) {
            $subjectIdByCode = DB::table('cms_subjects')->pluck('id', 'code');
            foreach ($subjects as [$code, , , , , , , , , , , $prereq]) {
                if ($prereq === null) {
                    continue;
                }
                $subjectId = $subjectIdByCode[$code] ?? null;
                $prereqId = $subjectIdByCode[$prereq] ?? null;
                if ($subjectId && $prereqId) {
                    DB::table('cms_subject_prerequisites')->updateOrInsert(
                        ['subject_id' => $subjectId, 'prerequisite_subject_id' => $prereqId],
                        ['created_at' => $now, 'updated_at' => $now]
                    );
                }
            }
        }

        // ---------- published brochure edition 2026/2027 ----------
        if (Schema::hasTable('cms_brochures')) {
            DB::table('cms_brochures')->updateOrInsert(
                [
                    'department_id' => $deptId,
                    'academic_year' => '2026/2027',
                    'edition' => '1',
                ],
                [
                    'approved_by_teacher_id' => $headId,
                    'approved_at' => $now->toDateString(),
                    'published_at' => $now,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );
        }
    }
}
