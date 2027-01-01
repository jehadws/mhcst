<?php

namespace Database\Seeders;

use App\Models\SiteSetting;
use App\Support\AboutPageContent;
use Illuminate\Database\Seeder;

class SiteSettingSeeder extends Seeder
{
    public function run(): void
    {
        $settings = [
            ['key' => 'site_name', 'value' => "Al-Ma'ayeer Al-Hadeetha College of Science and Technology (MHCST)", 'type' => 'text'],
            ['key' => 'site_name_ar', 'value' => 'كلية المعايير الحديثة للعلوم والتقنية', 'type' => 'text'],
            ['key' => 'site_tagline', 'value' => 'Ministry of Technical & Vocational Education · Al-Sidra, Tripoli', 'type' => 'text'],
            ['key' => 'site_tagline_ar', 'value' => 'وزارة التعليم التقني والفني · السدرة – طرابلس', 'type' => 'text'],
            ['key' => 'site_logo', 'value' => '', 'type' => 'image'],
            ['key' => 'contact_email', 'value' => 'info@mhcst.edu.ly', 'type' => 'text'],
            ['key' => 'contact_phone', 'value' => '+218 91 234 5678', 'type' => 'text'],
            ['key' => 'whatsapp_number', 'value' => '+218912345678', 'type' => 'text'],
            ['key' => 'address', 'value' => 'السدرة، بجانب محطة وقود الراحلة، طرابلس، ليبيا', 'type' => 'text'],
            ['key' => 'social_links', 'value' => json_encode([
                'facebook' => 'https://facebook.com/mhcst',
                'instagram' => 'https://instagram.com/mhcst',
                'linkedin' => 'https://linkedin.com/company/mhcst',
                'twitter' => 'https://twitter.com/mhcst',
            ]), 'type' => 'json'],
            ['key' => 'footer_text', 'value' => '© 2026 كلية المعايير الحديثة للعلوم والتقنية (MHCST) — السدرة، طرابلس، ليبيا.', 'type' => 'text'],
            ['key' => 'meta_description', 'value' => "كلية المعايير الحديثة للعلوم والتقنية — Al-Ma'ayeer Al-Hadeetha College of Science and Technology (MHCST)", 'type' => 'text'],
            ['key' => 'hide_instructor_names', 'value' => '0', 'type' => 'boolean'],
            ['key' => 'show_teachers_page', 'value' => '0', 'type' => 'boolean'],
            ['key' => 'cms.academic_year', 'value' => '2026-2027', 'type' => 'text'],
            ['key' => 'cms.current_semester', 'value' => 'first', 'type' => 'text'],
            ['key' => 'cms.consecutive_absence_threshold', 'value' => '3', 'type' => 'text'],
            ['key' => 'cms.absence_rate_threshold', 'value' => '20', 'type' => 'text'],
            ['key' => 'cms.subject_registration_open', 'value' => '1', 'type' => 'text'],
            ['key' => 'cms.admission_open', 'value' => '1', 'type' => 'boolean'],
            ['key' => 'about_page', 'value' => json_encode(AboutPageContent::default(), JSON_UNESCAPED_UNICODE), 'type' => 'json'],
        ];

        foreach ($settings as $s) {
            SiteSetting::updateOrCreate(
                ['key' => $s['key']],
                ['value' => $s['value'], 'type' => $s['type']]
            );
        }
    }
}
