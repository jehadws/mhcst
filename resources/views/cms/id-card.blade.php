@php
    $isEn = app()->getLocale() === 'en';
    $deptName = $isEn
        ? ($student->level?->department?->name_en ?: $student->level?->department?->name)
        : $student->level?->department?->name;
    $programName = $isEn
        ? ($student->program?->name_en ?: $student->program?->name)
        : $student->program?->name;
    $year = $student->level?->year;
    $section = $student->level?->section;
    $levelLabel = $year && $section
        ? ($isEn ? "Year {$year} · Group {$section}" : "السنة {$year} · مجموعة {$section}")
        : '—';
    $statusMap = [
        'active' => $isEn ? 'Active' : 'نشط',
        'pending' => $isEn ? 'Pending' : 'قيد الاعتماد',
        'suspended' => $isEn ? 'Suspended' : 'موقوف',
        'graduated' => $isEn ? 'Graduated' : 'خريج',
        'withdrawn' => $isEn ? 'Withdrawn' : 'منسحب',
    ];
    $statusLabel = $statusMap[$student->status] ?? $student->status;
    $backUrl = auth()->check() && auth()->user()->hasRole(\App\Enums\UserRole::Student->value)
        ? route('dashboard')
        : route('cms.students.show', $student->id);
@endphp
<!DOCTYPE html>
<html lang="{{ $isEn ? 'en' : 'ar' }}" dir="{{ $isEn ? 'ltr' : 'rtl' }}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $isEn ? 'Student ID Card' : 'البطاقة الجامعية' }} - {{ $student->student_no }}</title>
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
        @page {
            size: 85.6mm 54mm;
            margin: 0;
        }
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        body {
            font-family: 'Readex Pro', 'Segoe UI', Tahoma, Arial, sans-serif;
            background: radial-gradient(circle at top, #f8fafc 0%, #e5ebf3 100%);
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 28px;
            padding: 28px 16px;
            color: #0b1a33;
        }
        .toolbar {
            display: flex;
            align-items: center;
            gap: 10px;
            flex-wrap: wrap;
            justify-content: center;
        }
        .btn {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            background: #1d5bd6;
            color: #ffffff;
            padding: 10px 20px;
            border-radius: 10px;
            text-decoration: none;
            font-size: 13px;
            font-weight: 600;
            border: 1px solid transparent;
            cursor: pointer;
            font-family: inherit;
            box-shadow: 0 8px 20px -6px rgba(29, 91, 214, 0.4);
            transition: background 0.15s ease, transform 0.15s ease;
        }
        .btn:hover {
            background: #1648b3;
        }
        .btn.secondary {
            background: #ffffff;
            color: #0b1a33;
            border-color: #cbd5e1;
            box-shadow: 0 2px 6px rgba(11, 26, 51, 0.06);
        }
        .btn.secondary:hover {
            background: #f1f5f9;
        }
        .stage {
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 16px;
        }
        .card {
            width: 85.6mm;
            height: 54mm;
            background: linear-gradient(145deg, #ffffff 0%, #f4f7fb 68%, #eaf0f8 100%);
            border-radius: 3.2mm;
            overflow: hidden;
            box-shadow: 0 24px 55px -16px rgba(11, 26, 51, 0.34), 0 0 0 0.45mm rgba(11, 26, 51, 0.16);
            display: flex;
            flex-direction: column;
            position: relative;
            transform: scale(1.45);
            transform-origin: center;
        }
        @media (max-width: 560px) {
            .card {
                transform: scale(1.02);
            }
        }
        .card-header {
            display: flex;
            align-items: center;
            gap: 2.2mm;
            background: linear-gradient(110deg, #0b1a33 0%, #142a4d 100%);
            color: #ffffff;
            padding: 2mm 3mm;
            border-bottom: 0.7mm solid #c8962e;
            flex-shrink: 0;
        }
        .logo {
            flex-shrink: 0;
        }
        .logo img {
            height: 7.6mm;
            width: 7.6mm;
            object-fit: contain;
            background: #ffffff;
            border-radius: 1.6mm;
            padding: 0.5mm;
            display: block;
        }
        .logo-fallback {
            width: 7.6mm;
            height: 7.6mm;
            background: #ffffff;
            color: #0b1a33;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 800;
            font-size: 7px;
            border-radius: 1.6mm;
        }
        .titles {
            flex: 1;
            min-width: 0;
            line-height: 1.25;
        }
        .inst-ar {
            font-size: 7.2px;
            font-weight: 700;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .inst-en {
            font-size: 5px;
            opacity: 0.8;
            direction: ltr;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .id-pill {
            background: #c8962e;
            color: #0b1a33;
            font-size: 5.4px;
            font-weight: 700;
            padding: 0.8mm 1.8mm;
            border-radius: 999px;
            white-space: nowrap;
            flex-shrink: 0;
        }
        .card-body {
            display: flex;
            flex: 1;
            min-height: 0;
            padding: 2.2mm 3mm 1.4mm;
            gap: 2.8mm;
            align-items: stretch;
        }
        .photo-col {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 1.2mm;
            flex-shrink: 0;
            width: 18mm;
        }
        .photo {
            width: 18mm;
            height: 22mm;
            border-radius: 2mm;
            background: linear-gradient(135deg, #dce6f5 0%, #edf2f8 100%);
            overflow: hidden;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 0.35mm solid rgba(11, 26, 51, 0.25);
        }
        .photo img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }
        .initials {
            font-size: 18px;
            font-weight: 700;
            color: #1d5bd6;
        }
        .status-chip {
            width: 100%;
            text-align: center;
            font-size: 5.2px;
            font-weight: 700;
            padding: 0.55mm 1mm;
            border-radius: 999px;
            background: rgba(22, 163, 74, 0.12);
            color: #15803d;
        }
        .status-chip.inactive {
            background: rgba(217, 119, 6, 0.15);
            color: #b45309;
        }
        .details {
            flex: 1;
            min-width: 0;
            display: flex;
            flex-direction: column;
            justify-content: center;
            gap: 0.9mm;
        }
        .student-name {
            font-size: 10px;
            font-weight: 700;
            color: #0b1a33;
            line-height: 1.25;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            margin-bottom: 0.4mm;
        }
        .detail-row {
            display: flex;
            justify-content: space-between;
            align-items: baseline;
            gap: 2mm;
            font-size: 6px;
            border-top: 0.22mm solid #dde3ec;
            padding-top: 0.7mm;
            line-height: 1.25;
        }
        .detail-row .label {
            color: #64748b;
            font-weight: 500;
            flex-shrink: 0;
        }
        .detail-row .value {
            color: #0b1a33;
            font-weight: 600;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .ltr {
            direction: ltr;
            unicode-bidi: isolate;
        }
        .barcode-area {
            background: #ffffff;
            border-top: 0.22mm solid #dde3ec;
            padding: 1mm 3.5mm 1.2mm;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }
        .barcode-area svg {
            width: 78%;
            height: 6.2mm;
            display: block;
        }
        .barcode-number {
            font-size: 5.8px;
            font-weight: 700;
            letter-spacing: 1.6px;
            color: #334155;
            margin-top: 0.35mm;
            direction: ltr;
        }
        .hint {
            font-size: 12px;
            color: #64748b;
            text-align: center;
        }
        @media print {
            body {
                background: #ffffff !important;
                min-height: auto;
                padding: 0;
                display: block;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
            .no-print {
                display: none !important;
            }
            .stage {
                padding: 0;
                display: block;
            }
            .card {
                transform: none !important;
                box-shadow: none !important;
                border-radius: 0;
            }
        }
    </style>
</head>
<body>
    <div class="toolbar no-print">
        <button onclick="window.print()" class="btn">
            {{ $isEn ? 'Print / Save PDF' : 'طباعة / حفظ PDF' }}
        </button>
        <a href="{{ $backUrl }}" class="btn secondary">
            {{ $isEn ? 'Back to Dashboard' : 'رجوع للوحة التحكم' }}
        </a>
    </div>

    <div class="stage">
        <div class="card">
            <div class="card-header">
                <div class="logo">
                    @if($logoUrl)
                        <img src="{{ $logoUrl }}" alt="logo">
                    @else
                        <div class="logo-fallback">MHCST</div>
                    @endif
                </div>
                <div class="titles">
                    <div class="inst-ar">{{ $isEn ? $instituteNameEn : $instituteNameAr }}</div>
                    <div class="inst-en">{{ $isEn ? $instituteNameAr : $instituteNameEn }}</div>
                </div>
                <div class="id-pill">{{ $isEn ? 'STUDENT ID' : 'البطاقة الجامعية' }}</div>
            </div>

            <div class="card-body">
                <div class="photo-col">
                    <div class="photo">
                        @if($student->photo)
                            <img src="{{ asset('storage/'.$student->photo) }}" alt="{{ $student->name }}">
                        @else
                            <div class="initials">{{ mb_substr($student->name, 0, 1) }}</div>
                        @endif
                    </div>
                    <div class="status-chip {{ $student->status !== 'active' ? 'inactive' : '' }}">{{ $statusLabel }}</div>
                </div>

                <div class="details">
                    <div class="student-name">{{ $student->name }}</div>
                    <div class="detail-row">
                        <span class="label">{{ $isEn ? 'Student No.' : 'رقم القيد' }}</span>
                        <span class="value ltr">{{ $student->student_no }}</span>
                    </div>
                    <div class="detail-row">
                        <span class="label">{{ $isEn ? 'Department' : 'القسم' }}</span>
                        <span class="value">{{ $deptName ?? '—' }}</span>
                    </div>
                    @if($programName)
                        <div class="detail-row">
                            <span class="label">{{ $isEn ? 'Program' : 'البرنامج' }}</span>
                            <span class="value">{{ $programName }}</span>
                        </div>
                    @endif
                    <div class="detail-row">
                        <span class="label">{{ $isEn ? 'Year / Group' : 'السنة / المجموعة' }}</span>
                        <span class="value">{{ $levelLabel }}</span>
                    </div>
                    <div class="detail-row">
                        <span class="label">{{ $isEn ? 'Enrolled' : 'تاريخ القيد' }}</span>
                        <span class="value ltr">{{ optional($student->enrollment_date)->format('d/m/Y') ?? '—' }}</span>
                    </div>
                </div>
            </div>

            <div class="barcode-area">
                {!! App\Services\IdCardBarcodeService::code39Svg($student->student_no) !!}
                <div class="barcode-number">{{ $student->student_no }}</div>
            </div>
        </div>
    </div>

    <p class="hint no-print">
        {{ $isEn ? 'Standard CR80 ID card dimensions (85.6 × 54 mm) when printed.' : 'تُطبع بمقاس البطاقة القياسي (85.6 × 54 مم).' }}
    </p>
</body>
</html>
