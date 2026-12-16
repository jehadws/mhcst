<?php

namespace App\Support;

class AboutPageContent
{
    /**
     * Default About page content used to seed the `about_page` site setting.
     *
     * Mirrors the content originally hardcoded in
     * resources/js/pages/site/about.tsx so the seeded site renders
     * identically once the page becomes CMS-driven.
     *
     * @return array<string, mixed>
     */
    public static function default(): array
    {
        return [
            'hero' => [
                'title' => "Al-Ma'ayeer Al-Hadeetha College of Science and Technology",
                'title_ar' => 'كلية المعايير الحديثة للعلوم والتقنية',
                'description' => 'A leading technical higher-education institution affiliated with the Ministry of Technical and Vocational Education in Tripoli, offering accredited Bachelor of Science (B.Sc.) programs.',
                'description_ar' => 'مؤسسة تعليم عالٍ تقني رائدة تابعة لوزارة التعليم التقني والفني في طرابلس (السدرة)، تمنح درجة البكالوريوس التقني (B.Sc.) وفق معايير الجودة الوطنية.',
                'image' => '/images/campus-life.webp',
            ],
            'pillars' => [
                [
                    'icon' => 'eye',
                    'title' => 'Our Vision (2031)',
                    'title_ar' => 'الرؤية (2031)',
                    'body' => 'To be a leading technical educational institution in Tripoli by 2031 in Cybersecurity Technology, Information Technology, Digital Marketing, Oil & Gas, and Occupational Safety, serving the labor market and aligning with national quality standards.',
                    'body_ar' => 'أن تكون كلية المعايير الحديثة للعلوم والتقنية مؤسسة تعليمية تقنية رائدة على مستوى طرابلس بحلول عام 2031، في مجالات تقنية الأمن السيبراني وتقنية المعلومات والتسويق الرقمي والنفط والغاز والسلامة المهنية، بما يخدم سوق العمل ويواكب معايير الجودة الوطنية.',
                ],
                [
                    'icon' => 'target',
                    'title' => 'Our Mission',
                    'title_ar' => 'الرسالة',
                    'body' => "Preparing qualified technical professionals capable of competing in the labor market through modern scientific and technical bachelor's programs, a motivating learning environment, and active public-private partnerships.",
                    'body_ar' => 'إعداد كوادر تقنية مؤهلة وقادرة على المنافسة في سوق العمل من خلال برامج بكالوريوس علمية وتقنية حديثة تواكب التطورات التكنولوجية، وبيئة تعليمية محفزة، وشراكات فاعلة مع القطاعين العام والخاص.',
                ],
                [
                    'icon' => 'compass',
                    'title' => 'Strategic Goals',
                    'title_ar' => 'الأهداف الاستراتيجية',
                    'body' => 'Achieving institutional and program accreditation, growing student enrollment with gender balance, graduating our first cohort by 2029/2030, advancing applied research, and continuously developing faculty capabilities.',
                    'body_ar' => 'بناء الأساس المؤسسي وتحقيق الاعتماد المؤسسي والبرامجي وفق معايير الجودة، وتنمية القيد الطلابي، وتأهيل خريجين قادرين على المنافسة وتخريج أول دفعة بحلول 2029/2030، ودعم البحث العلمي وخدمة المجتمع.',
                ],
            ],
            'values' => [
                [
                    'icon' => 'shield-check',
                    'title' => 'Quality & Excellence',
                    'title_ar' => 'الجودة والتميز',
                    'body' => 'Commitment to national quality standards across all educational and administrative processes.',
                    'body_ar' => 'التزام بمعايير الجودة في كل عناصر العملية التعليمية والإدارية.',
                ],
                [
                    'icon' => 'sparkles',
                    'title' => 'Innovation & Modern Tech',
                    'title_ar' => 'الابتكار ومواكبة التقنيات الحديثة',
                    'body' => 'Adopting modern technologies, especially in cybersecurity, information technology, and digital marketing.',
                    'body_ar' => 'خاصة في مجالات الأمن السيبراني وتقنية المعلومات والتسويق الرقمي.',
                ],
                [
                    'icon' => 'users',
                    'title' => 'Teamwork',
                    'title_ar' => 'العمل الجماعي',
                    'body' => 'Integrated roles and collaboration across all academic departments and administrative directorates.',
                    'body_ar' => 'تكامل الأدوار بين الأقسام والإدارات الثلاث.',
                ],
                [
                    'icon' => 'check-circle',
                    'title' => 'Transparency & Consultation',
                    'title_ar' => 'الشفافية والشورى',
                    'body' => 'Institutional decision-making through the College Scientific Council.',
                    'body_ar' => 'في اتخاذ القرار المؤسسي عبر المجلس العلمي للكلية.',
                ],
                [
                    'icon' => 'flag',
                    'title' => 'Responsibility & Accountability',
                    'title_ar' => 'المسؤولية والمحاسبة',
                    'body' => 'Clear roles, ownership, and performance accountability across the college.',
                    'body_ar' => 'وضوح الأدوار والمساءلة عن الأداء.',
                ],
                [
                    'icon' => 'globe',
                    'title' => 'Community Partnership',
                    'title_ar' => 'الشراكة المجتمعية',
                    'body' => 'Openness to the local community, industry partners, and employers.',
                    'body_ar' => 'الانفتاح على المجتمع المحلي وقطاع الأعمال.',
                ],
                [
                    'icon' => 'book-open',
                    'title' => 'Academic & Intellectual Freedom',
                    'title_ar' => 'الحرية الأكاديمية والفكرية',
                    'body' => 'Fostering free academic inquiry and research in accordance with applicable legislation.',
                    'body_ar' => 'الحرية الأكاديمية والفكرية بما لا يخالف التشريعات النافذة.',
                ],
            ],
            'milestones' => [
                ['year' => '2026', 'label' => 'Academic Launch (2026/2027)', 'label_ar' => 'انطلاق العام الجامعي 2026/2027'],
                ['year' => '25', 'label' => 'Students / Practical Section', 'label_ar' => 'طالباً / الشعبة العملية'],
                ['year' => '8', 'label' => 'Semesters (4-Year B.Sc.)', 'label_ar' => 'فصول دراسية (4 سنوات)'],
                ['year' => '2029', 'label' => 'First Cohort Graduation (2029/2030)', 'label_ar' => 'تخريج أول دفعة 2029/2030'],
                ['year' => '2031', 'label' => 'Tripoli Leadership Vision', 'label_ar' => 'رؤية الريادة على مستوى طرابلس'],
            ],
        ];
    }
}
