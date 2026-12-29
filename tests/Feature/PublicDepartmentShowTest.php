<?php

use App\Models\CmsDepartment;

test('public department show page renders an active department by slug and id', function () {
    $department = CmsDepartment::create([
        'name' => 'Computer Technologies',
        'name_en' => 'Computer Technologies',
        'slug' => 'computer-technologies',
        'description' => 'Computing department',
        'is_active' => true,
    ]);

    CmsDepartment::create(['name' => 'Other Department', 'is_active' => true]);

    $this->get('/departments/computer-technologies')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('site/departments/show')
            ->where('department.id', $department->id)
            ->has('otherDepartments', 1)
        );

    $this->get('/departments/'.$department->id)
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('site/departments/show')->where('department.id', $department->id));
});

test('inactive public departments return not found', function () {
    $department = CmsDepartment::create([
        'name' => 'Hidden Department',
        'slug' => 'hidden-department',
        'is_active' => false,
    ]);

    $this->get('/departments/hidden-department')->assertNotFound();
    $this->get('/departments/'.$department->id)->assertNotFound();
});
