<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/*
 * Department of Administrative and Financial Sciences, brochure 2026/2027 (edition 1).
 * Insert-only: re-running never overwrites rows the college has since edited.
 *
 *   php artisan db:seed --class=AdminFinancialDepartmentSeeder
 *
 * NOT seeded on purpose:
 *   - Subjects / study plan: the brochure gives only counts (47 / 46 / 46), no course list.
 *   - Fees and refunds: the system keeps the brochure fee table in cms_pages content,
 *     and the existing refund-policy page holds different figures (left untouched).
 *   - Assessment weights: brochure p.5 says 30/10/60, the global table holds 30/20/50.
 *   - Labs / cloud environments: unclear whether the "two computer labs" and cloud
 *     platforms are shared with Computer Technologies; CollegeBrochureSeeder already
 *     seeds the college lab and library.
 *
 * Source ambiguities / errors to confirm with the college:
 *   - Page 3 headings say «شعبة التسويق الإلكتروني», while the numbered list and
 *     careers column say «شعبة التسويق الرقمي»; seeded as «التسويق الرقمي».
 *   - The accounting careers column is headed «شعبة الذكاء الاصطناعي» instead of
 *     Accounting.
 *   - «إدارة القسم: رئاسة قسم تقنيات الحاسوب» appears under contact data.
 *   - Head teacher email/phone/qualification/specialization are not in the source,
 *     so none is invented.
 *   - Brochure left unpublished until the college confirms the above.
 */
class AdminFinancialDepartmentSeeder extends Seeder
{
    public function run(): void
    {
        $deptId = $this->insertIfMissing('cms_departments', ['slug' => 'administrative-and-financial-sciences'], [
            'name' => 'قسم تقنيات العلوم الإدارية والمالية',
            'name_en' => 'Department of Applied Administrative and Financial Sciences',
            'description' => 'قسم يمثل ركيزة علمية محورية بالكلية لمواكبة التحول الرقمي وتقنيات المستقبل، ويضم ثلاث شعب تخصصية (التسويق الرقمي، إدارة الأعمال، المحاسبة) تمنح درجة البكالوريوس التقني (B.Tech) في تقنيات العلوم الإدارية والمالية.',
            'vision' => 'الريادة والتميز في تقديم تعليم تقني وأكاديمي مبتكر في مجالات العلوم الإدارية والمالية، وإعداد كوادر متخصصة قادرة على قيادة التحول الرقمي وتطبيق أفضل المعايير المعاصرة في بيئات الأعمال المحلية والإقليمية.',
            'mission' => 'التزام قسم تقنيات العلوم الإدارية والمالية بتقديم برامج أكاديمية وتطبيقية عالية الجودة، تعتمد على دمج التكنولوجيا بالمعارف الإدارية والمالية، وتنمية مهارات التفكير التحليلي والابتكار لدى الطلاب، من خلال بيئة تعليمية محفزة وكوادر مؤهلة، تسهم في رفد سوق العمل بكفاءات مهنية وتدعم متطلبات التنمية المستدامة والبحث العلمي.',
            'objectives' => $this->json([
                'تزويد الطلاب بالمعارف العلمية والمهارات التطبيقية الحديثة في مجالات الإدارة والمالية، مع التميز في استخدام الأنظمة والبرامج التقنية المعاصرة.',
                'تدريب الطلاب على تحليل البيانات المالية والإدارية ومعالجتها تكنولوجياً لاتخاذ قرارات استراتيجية رشيدة تدعم كفاءة المؤسسات.',
                'تطوير البيئة المعملية والتجهيزات التقنية الحديثة لدعم التطبيق العملي والمشاريع الابتكارية.',
                'غرس أخلاقيات العمل الإداري والمالي، ومبادئ الشفافية والمسؤولية المجتمعية والرقابة الذاتية لدى الخريجين.',
                'تطوير آليات التعاون والتطوير الميداني مع المؤسسات الهندسية والصناعية والمالية لضمان الربط الفعال بين الجانب الأكاديمي والواقع العملي.',
            ]),
            'address' => 'كلية المعايير الحديثة للعلوم والتقنية – السدرة، طرابلس، ليبيا',
            'is_active' => true,
            'sort_order' => 4,
        ]);

        // slug, name, name_en, units, courses, sort_order, careers
        $programs = [
            ['digital-marketing', 'التسويق الرقمي', 'Digital Marketing', 141, 47, 6, [
                'أخصائي تسويق رقمي وإدارة حملات إعلانية',
                'محلل بيانات التسويق وسلوك المستهلك',
                'مدير محتوى ومنصات تواصل وتجارة إلكترونية',
                'أخصائي تحسين محركات البحث (SEO) والظهور الرقمي',
            ]],
            ['business-administration', 'إدارة الأعمال', 'Business Administration', 139, 46, 7, [
                'إخصائي تطوير أعمال وإدارة مشاريع',
                'منسق عمليات إدارية وموارد بشرية',
                'محلل أداء تشغيلي وتخطيط استراتيجي',
                'رائد أعمال أو مدير منشآت صغيرة ومتوسطة',
            ]],
            ['accounting', 'المحاسبة', 'Accounting', 139, 46, 8, [
                'محاسب مالي وإداري وتكاليف',
                'مراجع ومحلل بيانات مالية',
                'أخصائي أنظمة محاسبية وموازنات',
                'مسؤول شؤون مالية وخزينة',
            ]],
        ];

        foreach ($programs as [$slug, $name, $nameEn, $units, $courses, $sort, $careers]) {
            $this->insertIfMissing('cms_programs', ['slug' => $slug], [
                'department_id' => $deptId,
                'name' => "شعبة {$name}",
                'name_en' => $nameEn,
                'degree_title' => 'بكالوريوس تقني في تقنيات العلوم الإدارية والمالية',
                'degree_title_en' => "B.Tech. in Administrative and Financial Sciences ({$nameEn})",
                'description' => "برنامج البكالوريوس التقني: {$units} وحدة معتمدة / {$courses} مقرراً على 8 فصول دراسية (أربع سنوات). تُحتسب الوحدة المعتمدة بواقع ساعة نظرية أسبوعية أو ساعتين عمليتين أسبوعياً، ويشمل التدريب الميداني ومشروع التخرج في الفصل الثامن (4 وحدات لكل منهما) بعد اجتياز 120 وحدة دراسية وجميع مقررات التخصص الأساسية.",
                'duration_years' => 4,
                'semesters_count' => 8,
                'total_units' => $units,
                'field_training_units' => 4,
                'graduation_project_units' => 4,
                'project_min_units' => 120,
                'instruction_languages' => 'ar,en',
                'careers' => $this->json($careers),
                'accepts_applications' => true,
                'is_active' => true,
                'sort_order' => $sort,
            ]);
        }

        // Head of department. No email or qualification in the source, so none is invented.
        $headId = $this->insertIfMissing('cms_teachers', ['name' => 'أ. أحمد العجيلي', 'department_id' => $deptId], [
            'academic_rank' => 'أ.',
            'status' => 'active',
        ]);

        DB::table('cms_departments')->where('id', $deptId)->whereNull('head_id')->update(['head_id' => $headId]);

        // Left unpublished until the college fixes the source errors listed above.
        $this->insertIfMissing('cms_brochures', [
            'department_id' => $deptId,
            'academic_year' => '2026/2027',
            'edition' => '1',
        ], [
            'approved_by_teacher_id' => $headId,
        ]);
    }

    private function insertIfMissing(string $table, array $match, array $values): int
    {
        $id = DB::table($table)->where($match)->value('id');

        return $id ?? DB::table($table)->insertGetId(
            $match + $values + ['created_at' => now(), 'updated_at' => now()]
        );
    }

    private function json(array $items): string
    {
        return json_encode($items, JSON_UNESCAPED_UNICODE);
    }
}
