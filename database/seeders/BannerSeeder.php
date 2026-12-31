<?php

namespace Database\Seeders;

use App\Models\Banner;
use Illuminate\Database\Seeder;

class BannerSeeder extends Seeder
{
    public function run(): void
    {
        // One identity slide. Add more from the dashboard, each with its own photo.
        Banner::firstOrCreate(['title_ar' => 'ادرس البكالوريوس التقني في 4 سنوات'], [
            'image' => '/banner.webp',
            'title' => 'Earn a technical bachelor’s degree in 4 years',
            'subtitle' => 'Al-Ma\'ayeer Al-Hadeetha College of Science and Technology, Al-Sidra, Tripoli',
            'subtitle_ar' => 'كلية المعايير الحديثة للعلوم والتقنية، السدرة – طرابلس',
            'cta_text' => 'Explore programs',
            'cta_text_ar' => 'استكشف التخصصات',
            'cta_link' => '/departments',
            'sort_order' => 1,
            'is_active' => true,
        ]);
    }
}
