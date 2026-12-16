<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/*
 * Brochure 2026/2027 data. Idempotent: keyed on slug / code.
 * Run AFTER the three cms migrations:  php artisan db:seed --class=CollegeBrochureSeeder
 *
 * REVIEW BEFORE RUNNING: the "legacy-N" programs created by migration 1 are
 * your old departments. Rename or merge them by hand — this seeder will not
 * touch them, so you may end up with both old and new rows until you do.
 *
 * Gaps in the source brochures (left NULL on purpose, ask the college):
 *   - Safety program: total units, field-training units, project units, minimum units.
 *   - Safety brochure page 2 still carries the Computer Technologies header (copy-paste error).
 *   - Fee figures do not reconcile (150-170 d.l./unit vs a flat 2,000 per term). Fees are not modeled.
 */
class CollegeBrochureSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();
        $address = 'كلية المعايير الحديثة للعلوم والتقنية – السدرة، طرابلس، ليبيا';

        // ---------- departments ----------
        $departments = [
            'computer-technologies' => [
                'name' => 'قسم تقنيات الحاسوب',
                'name_en' => 'Department of Computer Technologies',
                'vision' => 'الريادة الإقليمية والتميز التطبيقي في تقنيات الحاسوب والأمن السيبراني وتقنية المعلومات والذكاء الاصطناعي، بما يخدم التحول الرقمي وحماية المنظومات الرقمية الوطنية.',
                'mission' => 'إعداد كوادر تقنية وهندسية مؤهلة تمتلك المعارف النظرية والمهارات العملية والمعملية المتقدمة، عبر خطط دراسية حديثة وفق معايير الجودة الوطنية والدولية، وبالتزام أخلاقي ومهني يلبي احتياجات سوق العمل.',
                'objectives' => [
                    'إعداد خريجين متخصصين في تقنية المعلومات والأمن السيبراني والذكاء الاصطناعي بمهارات تطبيقية تلبي متطلبات سوق العمل المحلي والدولي.',
                    'تزويد الطلبة بمهارات البرمجة المتقدمة والتحليل وحل المشكلات وتنمية التفكير النقدي والعمل الجماعي.',
                    'تطوير البيئة المعملية والتجهيزات التقنية الحديثة لدعم التطبيق العملي والمشاريع الابتكارية.',
                    'بناء شراكات فاعلة مع المؤسسات والشركات لتوفير فرص التدريب الميداني والتوظيف المباشر.',
                    'تشجيع البحث العلمي والابتكار وترسيخ القيم الأخلاقية والمهنية في استخدام التقنية وحماية المعلومات.',
                ],
                'sort_order' => 1,
            ],
            'occupational-safety-health' => [
                'name' => 'قسم السلامة والصحة المهنية',
                'name_en' => 'Department of Occupational Safety and Health',
                'vision' => 'الريادة والتميز في التعليم التقني والتطبيقي في مجال السلامة والصحة المهنية، وإعداد كوادر قادرة على الإسهام في إيجاد بيئات عمل آمنة ومستدامة وفق الممارسات المهنية والمعايير المعتمدة.',
                'mission' => 'تقديم تعليم أكاديمي وتطبيقي عالي الجودة في السلامة والصحة المهنية، وتنمية مهارات الطلبة في تحديد المخاطر وتقييمها والسيطرة عليها، ودعم البحث العلمي وخدمة المجتمع والشراكات المهنية.',
                'objectives' => [
                    'إعداد خريجين متخصصين في مجال السلامة والصحة المهنية بمهارات تطبيقية تلبي متطلبات سوق العمل المحلي والدولي.',
                    'تزويد الطلبة بالمهارات والمعارف التي تمكنهم من تحليل المخاطر وحل المشكلات في بيئة العمل.',
                    'تطوير البيئة المعملية والتجهيزات التقنية الحديثة لدعم التطبيق العملي والمشاريع الابتكارية.',
                    'بناء شراكات فاعلة مع المؤسسات والشركات لتوفير فرص التدريب الميداني والتوظيف المباشر.',
                    'تشجيع البحث العلمي والابتكار وترسيخ القيم الأخلاقية والمهنية في مجال السلامة وحماية بيئة العمل.',
                ],
                'sort_order' => 2,
            ],
        ];

        $deptIds = [];
        foreach ($departments as $slug => $d) {
            $row = $d + ['address' => $address, 'is_active' => true, 'slug' => $slug];
            $row['objectives'] = json_encode($d['objectives'], JSON_UNESCAPED_UNICODE);

            $existing = DB::table('cms_departments')->where('slug', $slug)->first();
            if ($existing) {
                DB::table('cms_departments')->where('id', $existing->id)->update($row + ['updated_at' => $now]);
                $deptIds[$slug] = $existing->id;
            } else {
                $deptIds[$slug] = DB::table('cms_departments')->insertGetId($row + ['created_at' => $now, 'updated_at' => $now]);
            }
        }

        // ---------- programs ----------
        $training = ['field_training_units' => 5, 'graduation_project_units' => 6, 'project_min_units' => 100];

        $programs = [
            ['it', 'computer-technologies', 'شعبة تقنية المعلومات', 'Information Technology', 'بكالوريوس في تقنية المعلومات', 'B.Sc. in Information Technology', 144, $training, 1, [
                'مطور تطبيقات الويب والهواتف الذكية', 'مدير قواعد البيانات والنظم المؤسسية',
                'مهندس شبكات وخوادم وحوسبة سحابية', 'محلل نظم ومدير مشاريع تقنية المعلومات',
            ]],
            ['cybersecurity', 'computer-technologies', 'شعبة تقنية الأمن السيبراني', 'Cybersecurity Technology', 'بكالوريوس في تقنية الأمن السيبراني', 'B.Sc. in Cybersecurity Technology', 151, $training, 2, [
                'محلل أمن المعلومات ومراكز العمليات (SOC)', 'مختبر اختراق أخلاقي وتقييم ثغرات',
                'أخصائي استجابة للحوادث وأدلة رقمية', 'مهندس أمن الشبكات والبرمجيات ومدقق أمني',
            ]],
            ['ai', 'computer-technologies', 'شعبة تقنية الذكاء الاصطناعي', 'Artificial Intelligence Technology', 'بكالوريوس في تقنية الذكاء الاصطناعي', 'B.Sc. in Artificial Intelligence Technology', 143, $training, 3, [
                'مهندس تعلم آلة وتعلم عميق (ML/DL)', 'مطور تطبيقات الذكاء التوليدي وNLP',
                'مهندس رؤية حاسوبية ومعالجة صور', 'عالم بيانات ومهندس عمليات (MLOps)',
            ]],
            ['safety', 'occupational-safety-health', 'السلامة والصحة المهنية', 'Occupational Safety and Health', 'بكالوريوس تقني في السلامة والصحة المهنية', 'B.Sc. in Occupational Safety and Health', null, [], 4, [
                'وظائف فنية في السلامة المهنية — قطاع النفط والطاقة', 'وظائف فنية في السلامة المهنية — الصناعة بمختلف نشاطاتها',
                'القطاعات الخدمية: المستشفيات', 'القطاعات الخدمية: المطارات', 'القطاعات الخدمية: الموانئ',
            ]],
        ];

        foreach ($programs as [$slug, $deptSlug, $name, $nameEn, $degree, $degreeEn, $units, $extra, $sort, $careers]) {
            $row = [
                'department_id' => $deptIds[$deptSlug],
                'name' => $name, 'name_en' => $nameEn,
                'degree_title' => $degree, 'degree_title_en' => $degreeEn,
                'duration_years' => 4, 'semesters_count' => 8,
                'total_units' => $units,
                'instruction_languages' => 'ar,en',
                'careers' => json_encode($careers, JSON_UNESCAPED_UNICODE),
                'accepts_applications' => true, 'is_active' => true, 'sort_order' => $sort,
            ] + $extra;

            DB::table('cms_programs')->updateOrInsert(['slug' => $slug], $row + ['created_at' => $now, 'updated_at' => $now]);
        }

        // ---------- facilities ----------
        $facilities = [
            ['LAB-CT-01', 'computer-technologies', 'lab', 'معمل حاسوب متخصص', 25, 'معمل مجهز بـ 25 جهاز حاسوب حديث لتنفيذ التجارب العملية في البرمجة والشبكات وأمن المعلومات (25 طالباً لكل شعبة عملية).'],
            ['CLOUD-CT-GPU', 'computer-technologies', 'cloud_environment', 'بيئة حوسبة سحابية بمعالجات رسومية (GPU)', null, 'لتدريبات الذكاء الاصطناعي والتعلم العميق.'],
            ['GROUND-OSH-01', 'occupational-safety-health', 'training_ground', 'ساحة التدريب على الوقاية ومكافحة الحرائق', null, 'التطبيق العملي بالتعاون مع شركة السلامة الدولية.'],
            ['LIB-MAIN', null, 'library', 'المكتبة الورقية والإلكترونية', null, 'مراجع علمية وكتب مقررة ودوريات متخصصة وقواعد بيانات رقمية.'],
        ];
        foreach ($facilities as [$code, $deptSlug, $type, $name, $capacity, $desc]) {
            DB::table('cms_facilities')->updateOrInsert(['code' => $code], [
                'department_id' => $deptSlug ? $deptIds[$deptSlug] : null,
                'type' => $type, 'name' => $name, 'capacity' => $capacity, 'description' => $desc,
                'is_active' => true, 'created_at' => $now, 'updated_at' => $now,
            ]);
        }

        // Partners live in migration 3 (college operations); skipped until it is installed.
        if (Schema::hasTable('cms_partners') && Schema::hasTable('cms_department_partner')) {
            // ---------- partner: practical side of the Safety department ----------
            DB::table('cms_partners')->updateOrInsert(['name' => 'شركة السلامة الدولية'], [
                'name_en' => 'International Safety Company', 'type' => 'training_provider',
                'description' => 'اتفاقية لتطبيق الجانب العملي للتدريب على عمليات الوقاية ومكافحة الحرائق.',
                'is_active' => true, 'created_at' => $now, 'updated_at' => $now,
            ]);
            $partnerId = DB::table('cms_partners')->where('name', 'شركة السلامة الدولية')->value('id');
            DB::table('cms_department_partner')->updateOrInsert(
                ['department_id' => $deptIds['occupational-safety-health'], 'partner_id' => $partnerId],
                ['scope' => 'الجانب العملي للتدريب على الوقاية ومكافحة الحرائق', 'created_at' => $now, 'updated_at' => $now],
            );
        }

        // ---------- admission document checklist ----------
        $docs = [
            // code, name, applies_to, original, copies, expiry, notes
            ['secondary_certificate', 'أصل الشهادة الثانوية أو شهادة الدبلوم المتوسط أو ما يعادلهما', 'all', true, 1, false, 'معتمدة أصولاً'],
            ['photos', 'صور شخصية حديثة ملونة', 'all', false, 4, false, 'مقاس 4 × 6 سم'],
            ['national_id', 'صورة من إثبات الهوية (البطاقة الشخصية / الرقم الوطني)', 'local', false, 1, false, 'للطلاب الليبيين'],
            ['birth_certificate', 'شهادة ميلاد إلكترونية حديثة', 'all', false, 1, false, null],
            ['health_certificate', 'شهادة خلو من الأمراض السارية', 'all', false, 1, false, null],
            ['conduct_certificate', 'شهادة حسن سيرة وسلوك', 'all', false, 1, false, null],
            ['passport', 'جواز سفر ساري المفعول', 'international', false, 1, true, 'بدلاً من البطاقة الشخصية للطلاب الدوليين'],
            ['qualification_equivalence', 'معادلة المؤهل العلمي السابق ومصادقتها من الجهات المختصة في ليبيا', 'international', false, 1, false, null],
            ['study_residence', 'إقامة دراسية سارية', 'international', false, 1, true, 'تُصدر الكلية إفادات القيد الرسمية لتسهيل الإجراءات'],
            ['transcript', 'كشف درجات رسمي', 'transfer', false, 1, false, null],
            ['course_content', 'محتوى علمي معتمد للمقررات المطلوب معادلتها', 'transfer', false, 1, false, null],
        ];
        foreach ($docs as $i => [$code, $name, $appliesTo, $original, $copies, $expiry, $notes]) {
            DB::table('cms_document_types')->updateOrInsert(['code' => $code], [
                'name' => $name, 'applies_to' => $appliesTo, 'is_required' => true,
                'must_be_original' => $original, 'copies_required' => $copies,
                'requires_expiry' => $expiry, 'notes' => $notes, 'sort_order' => $i,
                'is_active' => true, 'created_at' => $now, 'updated_at' => $now,
            ]);
        }

        // Assessment weights live in migration 3; skipped until it is installed.
        if (Schema::hasTable('cms_assessment_components')) {
            // ---------- assessment weights (30 / 20 / 50) ----------
            $components = [
                ['midterm', 'الامتحانات التحريرية النصفية', 30, 1],
                ['coursework', 'الأعمال الفصلية والأنشطة والتطبيقات المعملية', 20, 2],
                ['final', 'الامتحان النهائي التحريري الموحد', 50, 3],
            ];
            foreach ($components as [$code, $name, $weight, $sort]) {
                DB::table('cms_assessment_components')->updateOrInsert(['code' => $code], [
                    'name' => $name, 'weight_percent' => $weight, 'max_score' => 100,
                    'sort_order' => $sort, 'created_at' => $now, 'updated_at' => $now,
                ]);
            }
        }

        // Grade scales, brochures & department heads
        if (Schema::hasTable('cms_grade_scales')) {
            $scales = [
                ['A', 90, 100, 4.00, true, 1],
                ['B+', 85, 89.99, 3.50, true, 2],
                ['B', 80, 84.99, 3.00, true, 3],
                ['C+', 75, 79.99, 2.50, true, 4],
                ['C', 70, 74.99, 2.00, true, 5],
                ['D', 65, 69.99, 1.00, true, 6],
                ['F', 0, 64.99, 0.00, false, 7],
            ];
            foreach ($scales as [$letter, $min, $max, $gpa, $passing, $sort]) {
                DB::table('cms_grade_scales')->updateOrInsert(['letter' => $letter], [
                    'min_score' => $min, 'max_score' => $max, 'gpa_points' => $gpa,
                    'is_passing' => $passing, 'sort_order' => $sort,
                    'created_at' => $now, 'updated_at' => $now,
                ]);
            }
        }

        $heads = [
            'computer-technologies' => [
                'name' => 'أ. حسن أحمد مادي',
                'email' => 'h.madi@mhcst.edu.ly',
                'academic_rank' => 'أ.',
                'specialization' => 'تقنيات الحاسوب',
                'qualification' => 'ماجستير',
            ],
            'occupational-safety-health' => [
                'name' => 'أ.د. أبوبكر علي أبوشيته',
                'email' => 'a.abusheita@mhcst.edu.ly',
                'academic_rank' => 'أ.د.',
                'specialization' => 'السلامة والصحة المهنية',
                'qualification' => 'دكتوراه',
            ],
        ];

        $headIds = [];
        foreach ($heads as $deptSlug => $head) {
            DB::table('cms_teachers')->updateOrInsert(['email' => $head['email']], [
                'name' => $head['name'],
                'department_id' => $deptIds[$deptSlug],
                'academic_rank' => $head['academic_rank'],
                'specialization' => $head['specialization'],
                'qualification' => $head['qualification'],
                'status' => 'active',
                'created_at' => $now,
                'updated_at' => $now,
            ]);
            $headId = DB::table('cms_teachers')->where('email', $head['email'])->value('id');
            $headIds[$deptSlug] = $headId;

            DB::table('cms_departments')->where('id', $deptIds[$deptSlug])->whereNull('head_id')->update([
                'head_id' => $headId,
                'updated_at' => $now,
            ]);
        }

        if (Schema::hasTable('cms_brochures')) {
            foreach (['computer-technologies', 'occupational-safety-health'] as $deptSlug) {
                DB::table('cms_brochures')->updateOrInsert(
                    [
                        'department_id' => $deptIds[$deptSlug],
                        'academic_year' => '2026/2027',
                        'edition' => '1',
                    ],
                    [
                        'approved_by_teacher_id' => $headIds[$deptSlug],
                        'approved_at' => $now->toDateString(),
                        'published_at' => $now,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]
                );
            }
        }

        if (Schema::hasTable('cms_terms') && ! DB::table('cms_terms')->where('is_active', true)->exists()) {
            DB::table('cms_terms')->updateOrInsert(
                ['academic_year' => '2026-2027', 'semester' => 'first'],
                [
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );
        }
    }
}
