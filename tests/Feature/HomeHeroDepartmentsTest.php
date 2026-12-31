<?php

use App\Models\CmsDepartment;
use Inertia\Testing\AssertableInertia;

test('home page sends only active departments in sort order', function () {
    $this->withoutVite();

    CmsDepartment::forceCreate(['name' => 'B', 'sort_order' => 2, 'is_active' => true]);
    CmsDepartment::forceCreate(['name' => 'A', 'sort_order' => 1, 'is_active' => true]);
    CmsDepartment::forceCreate(['name' => 'Hidden', 'sort_order' => 0, 'is_active' => false]);

    $this->get('/')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
        ->component('welcome')
        ->has('departments', 2)
        ->where('departments.0.name', 'A'));
});
