<?php

use App\Models\CmsGrade;
use App\Services\GradeCalculatorService;

test('it accurately calculates weighted totals and grade letters', function () {
    $calculator = new GradeCalculatorService;

    $grade = new CmsGrade([
        'midterm' => 90,        // 90 * 0.30 = 27
        'final' => 92,          // 92 * 0.50 = 46
        'assignments' => 100,   // 100 * 0.10 = 10
        'projects' => 95,       // 95 * 0.05 = 4.75
        'participation' => 100, // 100 * 0.05 = 5
    ]);
    // Total = 27 + 46 + 10 + 4.75 + 5 = 92.75 => A

    $total = $calculator->calculateTotal($grade);
    $letter = $calculator->gradeLetter($total);

    expect($total)->toBe(92.75);
    expect($letter)->toBe('A');
});

test('it balances coursework at 20 percent and final at 50 percent', function () {
    $calculator = new GradeCalculatorService;

    $grade = new CmsGrade([
        'midterm' => 80,        // 80 * 0.30 = 24
        'final' => 90,          // 90 * 0.50 = 45
        'assignments' => 100,   // 100 * 0.10 = 10
        'projects' => 100,      // 100 * 0.05 = 5
        'participation' => 100, // 100 * 0.05 = 5
    ]);
    // Total = 24 + 45 + 20 = 89.0 => B+

    $total = $calculator->calculateTotal($grade);
    $letter = $calculator->gradeLetter($total);

    expect($total)->toBe(89.0);
    expect($letter)->toBe('B+');
});

test('it assigns F letter for total score below 65', function () {
    $calculator = new GradeCalculatorService;

    $grade = new CmsGrade([
        'midterm' => 50,
        'final' => 50,
        'assignments' => 50,
        'projects' => 50,
        'participation' => 50,
    ]);

    $total = $calculator->calculateTotal($grade);
    $letter = $calculator->gradeLetter($total);

    expect($total)->toBe(50.0);
    expect($letter)->toBe('F');
});
