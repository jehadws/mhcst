<?php

use App\Models\CmsBrochure;
use App\Models\CmsDepartment;
use App\Models\CmsProgram;
use App\Models\CmsTeacher;
use Database\Seeders\AdminFinancialDepartmentSeeder;

test('admin and financial seeder is idempotent and keeps college edits', function () {
    $this->seed(AdminFinancialDepartmentSeeder::class);
    CmsProgram::where('slug', 'accounting')->update(['total_units' => 140]);
    CmsDepartment::where('slug', 'administrative-and-financial-sciences')->update(['sort_order' => 99]);
    $this->seed(AdminFinancialDepartmentSeeder::class);

    $department = CmsDepartment::sole();
    $head = CmsTeacher::sole();

    expect($department->slug)->toBe('administrative-and-financial-sciences')
        ->and($department->head_id)->toBe($head->id)
        ->and($department->sort_order)->toBe(99)
        ->and(CmsProgram::count())->toBe(3)
        ->and(CmsProgram::where('slug', 'digital-marketing')->value('total_units'))->toBe(141)
        ->and(CmsProgram::where('slug', 'business-administration')->value('total_units'))->toBe(139)
        ->and(CmsProgram::where('slug', 'accounting')->value('total_units'))->toBe(140)
        ->and(CmsBrochure::sole()->published_at)->toBeNull();
});
