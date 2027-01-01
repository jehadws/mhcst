@php
    $isEn = app()->getLocale() === 'en';
    $deptName = $isEn
        ? ($student->level?->department?->name_en ?: $student->level?->department?->name)
        : $student->level?->department?->name;
    $programName = $isEn
        ? ($student->program?->name_en ?: $student->program?->name)
        : $student->program?->name;
    $degreeTitle = $isEn
        ? ($student->program?->degree_title_en ?: $student->program?->degree_title)
        : $student->program?->degree_title;
    $year = $student->level?->year;
    $section = $student->level?->section;
    $levelLabel = $year && $section
        ? ($isEn ? "Year {$year} · Group {$section}" : "السنة {$year} · مجموعة {$section}")
        : '—';

    $studentStatusMap = [
        'active' => $isEn ? 'Active' : 'نشط',
        'pending' => $isEn ? 'Pending' : 'قيد الاعتماد',
        'suspended' => $isEn ? 'Suspended' : 'موقوف',
        'graduated' => $isEn ? 'Graduated' : 'خريج',
        'withdrawn' => $isEn ? 'Withdrawn' : 'منسحب',
    ];
    $semesterMap = [
        'first' => $isEn ? 'First' : 'الأول',
        'second' => $isEn ? 'Second' : 'الثاني',
        'summer' => $isEn ? 'Summer' : 'الصيفي',
    ];
    $enrollmentStatusMap = [
        'completed' => $isEn ? 'Completed' : 'مكتملة',
        'active' => $isEn ? 'In Progress' : 'قيد الدراسة',
        'pending' => $isEn ? 'Pending' : 'قيد الانتظار',
        'dropped' => $isEn ? 'Dropped' : 'مسقطة',
        'withdrawn' => $isEn ? 'Withdrawn' : 'منسحب',
    ];

    $backUrl = auth()->check() && auth()->user()->hasRole(\App\Enums\UserRole::Student->value)
        ? route('dashboard')
        : route('cms.students.show', $student->id);
@endphp
<!DOCTYPE html>
<html lang="{{ $isEn ? 'en' : 'ar' }}" dir="{{ $isEn ? 'ltr' : 'rtl' }}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>كشف درجات رسمي - {{ $student->student_no }}</title>
    <style>
        @font-face {
            font-family: 'Readex Pro';
            src: url('/fonts/readex-pro-v1-arabic.woff2') format('woff2');
            font-weight: 400 700;
            font-display: swap;
            unicode-range: U+0600-06FF, U+0750-077F, U+0870-088E, U+0890-0891, U+0898-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC;
        }
        @font-face {
            font-family: 'Readex Pro';
            src: url('/fonts/readex-pro-v1-latin.woff2') format('woff2');
            font-weight: 400 700;
            font-display: swap;
            unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
        }
        @page { size: A4; margin: 12mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: 'Readex Pro', 'Segoe UI', Tahoma, Arial, sans-serif;
            background: #eef2f7;
            color: #0b1a33;
            padding: 24px 16px 40px;
        }
        .toolbar {
            max-width: 210mm;
            margin: 0 auto 16px;
            display: flex;
            align-items: center;
            justify-content: flex-end;
            gap: 10px;
            flex-wrap: wrap;
        }
        .btn {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            background: #1d5bd6;
            color: #fff;
            padding: 9px 18px;
            border-radius: 10px;
            text-decoration: none;
            font-size: 13px;
            font-weight: 600;
            border: 1px solid transparent;
            cursor: pointer;
            font-family: inherit;
        }
        .btn:hover { background: #1648b3; }
        .btn.secondary {
            background: #fff;
            color: #0b1a33;
            border-color: #cbd5e1;
        }
        .btn.secondary:hover { background: #f8fafc; }
        .page {
            max-width: 210mm;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 14px;
            overflow: hidden;
            box-shadow: 0 20px 50px -20px rgba(11, 26, 51, 0.22);
        }
        .letterhead {
            background: linear-gradient(120deg, #0b1a33 0%, #142a4d 100%);
            color: #ffffff;
            padding: 22px 28px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
            border-bottom: 3px solid #c8962e;
        }
        .brand {
            display: flex;
            align-items: center;
            gap: 14px;
        }
        .brand img {
            width: 54px;
            height: 54px;
            object-fit: contain;
            background: #ffffff;
            border-radius: 10px;
            padding: 4px;
        }
        .inst-ar { font-size: 16px; font-weight: 700; line-height: 1.3; }
        .inst-en { font-size: 10.5px; opacity: 0.8; margin-top: 2px; direction: ltr; }
        .doc-badge {
            text-align: {{ $isEn ? 'right' : 'left' }};
        }
        .doc-title-ar { font-size: 18px; font-weight: 700; color: #f6e0a5; line-height: 1.25; }
        .doc-title-en { font-size: 10px; opacity: 0.85; letter-spacing: 0.4px; margin-top: 2px; direction: ltr; }
        .content { padding: 24px 28px 28px; }
        .meta-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px 28px;
            font-size: 12px;
            margin-bottom: 20px;
            padding: 16px 18px;
            background: #f6f8fb;
            border-radius: 12px;
            border: 1px solid #dde3ec;
        }
        .meta-row {
            display: flex;
            justify-content: space-between;
            align-items: baseline;
            gap: 12px;
            padding-bottom: 6px;
            border-bottom: 1px dashed #dde3ec;
        }
        .meta-row:nth-last-child(-n+2) {
            border-bottom: none;
            padding-bottom: 0;
        }
        .meta-row .label { color: #64748b; font-weight: 500; flex-shrink: 0; }
        .meta-row .value { font-weight: 700; color: #0b1a33; }
        .ltr { direction: ltr; unicode-bidi: isolate; }
        table {
            width: 100%;
            border-collapse: collapse;
            font-size: 11.5px;
            margin-bottom: 20px;
            border: 1px solid #dde3ec;
            border-radius: 10px;
            overflow: hidden;
        }
        th, td {
            padding: 10px 10px;
            border-bottom: 1px solid #e5eaf1;
            text-align: center;
        }
        td.name-col, th.name-col {
            text-align: {{ $isEn ? 'left' : 'right' }};
        }
        th {
            background: #0b1a33;
            color: #ffffff;
            font-weight: 600;
            font-size: 11px;
        }
        tbody tr:nth-child(even) { background: #f8fafc; }
        tbody tr:last-child td { border-bottom: none; }
        .status-pill {
            display: inline-block;
            padding: 2px 9px;
            border-radius: 999px;
            font-size: 10px;
            font-weight: 600;
            white-space: nowrap;
        }
        .status-completed { background: #dcfce7; color: #166534; }
        .status-active { background: #dbeafe; color: #1e40af; }
        .grade-badge {
            display: inline-block;
            min-width: 30px;
            padding: 2px 7px;
            border-radius: 6px;
            background: #edf1f7;
            font-weight: 700;
            direction: ltr;
        }
        .summary-grid {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 12px;
            margin-bottom: 28px;
        }
        .stat-box {
            background: #f6f8fb;
            border: 1px solid #dde3ec;
            border-radius: 10px;
            padding: 12px 14px;
            text-align: center;
        }
        .stat-box.highlight {
            background: #0b1a33;
            border-color: #0b1a33;
            color: #ffffff;
        }
        .stat-box .stat-label { font-size: 10px; color: #64748b; font-weight: 500; }
        .stat-box.highlight .stat-label { color: #cbd5e1; }
        .stat-box .stat-value { font-size: 18px; font-weight: 700; margin-top: 4px; }
        .stat-box.highlight .stat-value { color: #f6e0a5; }
        .signatures {
            display: flex;
            justify-content: space-between;
            gap: 24px;
            padding-top: 12px;
            font-size: 11px;
            color: #475569;
        }
        .sig-block {
            width: 190px;
            text-align: center;
        }
        .sig-line {
            border-top: 1px solid #334155;
            margin-top: 42px;
            padding-top: 6px;
            font-weight: 600;
        }
        .doc-note {
            margin-top: 22px;
            padding-top: 12px;
            border-top: 1px solid #e5eaf1;
            font-size: 10px;
            color: #64748b;
            display: flex;
            justify-content: space-between;
            gap: 12px;
        }
        @media (max-width: 640px) {
            .letterhead { flex-direction: column; align-items: flex-start; }
            .doc-badge { text-align: inherit; }
            .meta-grid { grid-template-columns: 1fr; }
            .summary-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media print {
            body {
                background: #fff !important;
                padding: 0;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
            .no-print { display: none !important; }
            .page { box-shadow: none !important; border-radius: 0; max-width: none; }
        }
    </style>
</head>
<body>
    <div class="toolbar no-print">
        <button onclick="window.print()" class="btn">{{ $isEn ? 'Print / Save PDF' : 'طباعة / حفظ PDF' }}</button>
        <a href="{{ $backUrl }}" class="btn secondary">{{ $isEn ? 'Back to Dashboard' : 'رجوع للوحة التحكم' }}</a>
    </div>

    <div class="page">
        <div class="letterhead">
            <div class="brand">
                @if($logoUrl)
                    <img src="{{ $logoUrl }}" alt="MHCST logo">
                @endif
                <div>
                    <div class="inst-ar">{{ $isEn ? $instituteNameEn : $instituteNameAr }}</div>
                    <div class="inst-en">{{ $isEn ? $instituteNameAr : $instituteNameEn }}</div>
                </div>
            </div>
            <div class="doc-badge">
                <div class="doc-title-ar">كشف درجات رسمي</div>
                <div class="doc-title-en">Official Academic Transcript</div>
            </div>
        </div>

        <div class="content">
            <div class="meta-grid">
                <div class="meta-row">
                    <span class="label">{{ $isEn ? 'Student Name' : 'اسم الطالب' }}</span>
                    <span class="value">{{ $student->name }}</span>
                </div>
                <div class="meta-row">
                    <span class="label">{{ $isEn ? 'Student No.' : 'رقم القيد' }}</span>
                    <span class="value ltr">{{ $student->student_no }}</span>
                </div>
                <div class="meta-row">
                    <span class="label">{{ $isEn ? 'Department' : 'القسم' }}</span>
                    <span class="value">{{ $deptName ?? '—' }}</span>
                </div>
                <div class="meta-row">
                    <span class="label">{{ $isEn ? 'Program' : 'البرنامج' }}</span>
                    <span class="value">{{ $programName ?? '—' }}</span>
                </div>
                <div class="meta-row">
                    <span class="label">{{ $isEn ? 'Year / Group' : 'السنة / المجموعة' }}</span>
                    <span class="value">{{ $levelLabel }}</span>
                </div>
                <div class="meta-row">
                    <span class="label">{{ $isEn ? 'Status' : 'الحالة' }}</span>
                    <span class="value">{{ $studentStatusMap[$student->status] ?? $student->status }}</span>
                </div>
                <div class="meta-row">
                    <span class="label">{{ $isEn ? 'Degree' : 'الدرجة العلمية' }}</span>
                    <span class="value">{{ $degreeTitle ?? '—' }}</span>
                </div>
                <div class="meta-row">
                    <span class="label">{{ $isEn ? 'Issued On' : 'تاريخ الإصدار' }}</span>
                    <span class="value ltr">{{ $issuedAt->format('d/m/Y') }}</span>
                </div>
            </div>

            <table>
                <thead>
                    <tr>
                        <th>{{ $isEn ? 'Code' : 'رمز المادة' }}</th>
                        <th class="name-col">{{ $isEn ? 'Course Title' : 'اسم المادة' }}</th>
                        <th>{{ $isEn ? 'Year' : 'العام' }}</th>
                        <th>{{ $isEn ? 'Semester' : 'الفصل' }}</th>
                        <th>{{ $isEn ? 'Units' : 'الوحدات' }}</th>
                        <th>{{ $isEn ? 'Total' : 'المجموع' }}</th>
                        <th>{{ $isEn ? 'Grade' : 'التقدير' }}</th>
                        <th>{{ $isEn ? 'Status' : 'الحالة' }}</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse($enrollments as $enrollment)
                        @php
                            $subjectTitle = $isEn
                                ? ($enrollment->subject?->name_en ?: $enrollment->subject?->name)
                                : $enrollment->subject?->name;
                            $enrStatus = $enrollment->status;
                        @endphp
                        <tr>
                            <td class="ltr"><strong>{{ $enrollment->subject?->code ?? '—' }}</strong></td>
                            <td class="name-col">{{ $subjectTitle ?? '—' }}</td>
                            <td class="ltr">{{ $enrollment->academic_year }}</td>
                            <td>{{ $semesterMap[$enrollment->semester] ?? $enrollment->semester }}</td>
                            <td class="ltr">{{ $enrollment->subject?->credits ?? '—' }}</td>
                            <td class="ltr">{{ $enrollment->grade?->total !== null ? number_format((float) $enrollment->grade->total, 2) : '—' }}</td>
                            <td>
                                @if($enrollment->grade?->grade_letter)
                                    <span class="grade-badge">{{ $enrollment->grade->grade_letter }}</span>
                                @else
                                    —
                                @endif
                            </td>
                            <td>
                                <span class="status-pill {{ $enrStatus === 'completed' ? 'status-completed' : 'status-active' }}">
                                    {{ $enrollmentStatusMap[$enrStatus] ?? $enrStatus }}
                                </span>
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="8" style="padding: 28px; color: #64748b;">
                                {{ $isEn ? 'No registered courses yet.' : 'لا توجد مواد مسجّلة حالياً.' }}
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>

            <div class="summary-grid">
                <div class="stat-box">
                    <div class="stat-label">{{ $isEn ? 'Completed Units' : 'الوحدات المنجزة' }}</div>
                    <div class="stat-value ltr">{{ $completedCredits ?? 0 }}</div>
                </div>
                <div class="stat-box">
                    <div class="stat-label">{{ $isEn ? 'In Progress Units' : 'الوحدات قيد الدراسة' }}</div>
                    <div class="stat-value ltr">{{ $inProgressCredits ?? 0 }}</div>
                </div>
                <div class="stat-box">
                    <div class="stat-label">{{ $isEn ? 'Total Listed Units' : 'إجمالي الوحدات' }}</div>
                    <div class="stat-value ltr">{{ $totalCredits ?? 0 }}</div>
                </div>
                <div class="stat-box highlight">
                    <div class="stat-label">{{ $isEn ? 'Cumulative Average' : 'المعدل العام' }}</div>
                    <div class="stat-value ltr">{{ $gpa !== null ? number_format($gpa, 2) : '—' }}</div>
                </div>
            </div>

            <div class="signatures">
                <div class="sig-block">
                    <div class="sig-line">{{ $isEn ? 'Academic Affairs Officer' : 'توقيع مسؤول الشؤون الأكاديمية' }}</div>
                </div>
                <div class="sig-block">
                    <div class="sig-line">{{ $isEn ? 'College Official Seal' : 'ختم الكلية' }}</div>
                </div>
            </div>

            <div class="doc-note">
                <span>{{ $isEn ? 'Note: Grades for in-progress courses are provisional until finalized.' : 'ملاحظة: درجات المواد قيد الدراسة مبدئية لحين اعتمادها النهائي.' }}</span>
                <span class="ltr">{{ $student->student_no }} · {{ $issuedAt->format('Y-m-d') }}</span>
            </div>
        </div>
    </div>
</body>
</html>
