<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database with real, official MHCST data only.
     * Every seeder below is idempotent and safe to run multiple times.
     */
    public function run(): void
    {
        $this->call([
            RoleSeeder::class,
            UserSeeder::class,
            SiteSettingSeeder::class,
            CmsPageSeeder::class,
            BannerSeeder::class,
            FaqSeeder::class,
            NotificationTemplateSeeder::class,
            CollegeBrochureSeeder::class,
            OilAndGasDepartmentSeeder::class,
            AdminFinancialDepartmentSeeder::class,
            CollegeFacultyAndScheduleSeeder::class,
        ]);
    }
}
