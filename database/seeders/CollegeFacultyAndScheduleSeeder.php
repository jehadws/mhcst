<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/*
 * Official Fall 2026/2027 faculty roster, rooms/labs, and unified academic
 * schedule extracted from docs/collage/:
 *   - أسماء أعضاء هيئة التدريس-1.docx
 *   - أحصائيات أعضاء هيئة التدريسوالكوادر المساندة.docx
 *   - الجدول الدراسي الموحد كلية المعايير خريف 2026_2027.pdf (MHCST-ACC-13-12)
 *
 * Idempotent: never invents emails or fake records, and never overwrites
 * existing Oil & Gas subject records from OilAndGasDepartmentSeeder.
 *
 * Known source notes (left as documented in the official files):
 *   - Oil & Gas brochure names "أ. عبدالله محمد قاسم" as head; Fall 2026
 *     faculty list names "أ. عبدالله الشوبكي" — both are kept as real rows
 *     for college review.
 *   - CIS282 (Sun 12-14) and CIS284 (Sun 13-16) carry an official audit note
 *     in the PDF about an overlap; preserved faithfully.
 *   - Teachers without emails in the source files have email = null.
 */
class CollegeFacultyAndScheduleSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        $deptIds = DB::table('cms_departments')->pluck('id', 'slug');
        $progIds = DB::table('cms_programs')->pluck('id', 'slug');

        $ctDeptId = $deptIds['computer-technologies'] ?? null;
        $oshDeptId = $deptIds['occupational-safety-health'] ?? null;
        $oilDeptId = $deptIds['oil-and-gas-technologies'] ?? null;
        $admDeptId = $deptIds['administrative-and-financial-sciences'] ?? null;

        // ---------- 1. Real Classrooms & Labs ----------
        $facilities = [
            ['ROOM-03', null, 'classroom', 'قاعة (3)', 30],
            ['ROOM-05', null, 'classroom', 'قاعة (5)', 30],
            ['ROOM-07', null, 'classroom', 'قاعة (7)', 30],
            ['ROOM-09', null, 'classroom', 'قاعة (9)', 30],
            ['ROOM-11', null, 'classroom', 'قاعة (11)', 30],
            ['ROOM-12', null, 'classroom', 'قاعة (12)', 30],
            ['ROOM-15', null, 'classroom', 'قاعة (15)', 35],
            ['ROOM-17', null, 'classroom', 'قاعة (17)', 35],
            ['ROOM-19', null, 'classroom', 'قاعة (19)', 35],
            ['ROOM-21', null, 'classroom', 'قاعة (21)', 30],
            ['LAB-03', $ctDeptId, 'lab', 'معمل (3)', 25],
            ['LAB-07', $ctDeptId, 'lab', 'معمل (7)', 25],
        ];

        $facilityIds = [];
        foreach ($facilities as [$code, $deptId, $type, $name, $capacity]) {
            DB::table('cms_facilities')->updateOrInsert(['code' => $code], [
                'department_id' => $deptId,
                'type' => $type,
                'name' => $name,
                'capacity' => $capacity,
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
            $facilityIds[$code] = DB::table('cms_facilities')->where('code', $code)->value('id');
        }

        // ---------- 2. Official Fall 2026 Faculty Roster ----------
        $faculty = [
            // [matchKey, name, email, phone, deptId, rank, specialization, qualification]
            ['h.madi@mhcst.edu.ly', 'أ. حسن أحمد مادي', 'h.madi@mhcst.edu.ly', '0925581365', $ctDeptId, 'أ.', 'تقنيات الحاسوب', 'ماجستير — جامعة سالفورد، بريطانيا (2005)'],
            ['a.abusheita@mhcst.edu.ly', 'أ.د. أبوبكر علي أبوشيته', 'a.abusheita@mhcst.edu.ly', '0913725047', $oshDeptId, 'أستاذ', 'السلامة والصحة المهنية', 'دكتوراه — جامعة بادربورن، ألمانيا (1995)'],
            ['أ. أحمد العجيلي', 'أ. أحمد العجيلي', null, '0913400241', $admDeptId, 'أ.', 'التسويق الرقمي والعلوم الإدارية', 'ماجستير — جامعة بردج بورت، أمريكا (2011)'],
            ['أ. عبدالله الشوبكي', 'أ. عبدالله الشوبكي', null, '0913726925', $oilDeptId, 'أ.', 'تقنيات النفط والغاز', 'ماجستير'],
            ['د. منى المرغني', 'د. منى المرغني', null, null, $oilDeptId, 'د.', 'تقنيات النفط والغاز', 'دكتوراه'],
            ['أ. أحمد محمد الزواوي', 'أ. أحمد محمد الزواوي', null, '0926671566', $ctDeptId, 'محاضر', 'الفيزياء والدوائر الكهربائية', 'ماجستير — الأكاديمية الليبية طرابلس (2009)'],
            ['د. عبدالعزيز المريمي', 'د. عبدالعزيز المريمي', null, '0911312040', null, 'أستاذ مشارك', 'اللغة العربية والدراسات الإسلامية', 'دكتوراه — جامعة المنصورة، مصر (2014)'],
            ['أ. المبروك أبولقاسم سعيد', 'أ. المبروك أبولقاسم سعيد', null, '0925013424', null, 'أ.', 'اللغة الإنجليزية', 'ماجستير — الأكاديمية الليبية (2009)'],
            ['د. رواء إبراهيم مهدي درويش', 'د. رواء إبراهيم مهدي درويش', null, '0917955571', null, 'د.', 'الرياضيات والإحصاء', 'دكتوراه — جامعة أم درمان، السودان (2010)'],
            ['د. حميدة عبدالسلام العباسي', 'د. حميدة عبدالسلام العباسي', null, '0910557006', $admDeptId, 'د.', 'إدارة الأعمال والسلوك التنظيمي', 'دكتوراه'],
            ['أ. محمد علي الرابطي', 'أ. محمد علي الرابطي', null, '0944996250', $admDeptId, 'أ.', 'المالية والمحاسبة (مدير مكتب الجودة)', 'ماجستير — جامعة نيوهيفين، أمريكا (2011)'],
            ['د. عبدالفتاح سالم الساعدي', 'د. عبدالفتاح سالم الساعدي', null, '0910953715', $admDeptId, 'د.', 'نظم المعلومات والتصميم الرقمي', 'دكتوراه'],
            ['أ. عبدالقادر علي اشتيوي', 'أ. عبدالقادر علي اشتيوي', null, '0915175944', $oshDeptId, 'محاضر', 'الوقاية من الحرائق والأمن الصناعي (رئيس شؤون هيئة التدريس)', 'ماجستير — جامعة بوترا، ماليزيا (2004)'],
            ['د. ماهر عبدالعزيز', 'د. ماهر عبدالعزيز', null, '0924369783', $oshDeptId, 'أستاذ مشارك', 'الكيمياء والسلامة الكيميائية وعلم السموم', 'دكتوراه — جامعة عين شمس، مصر (2003)'],
            ['أ. محمد محمد الريشي', 'أ. محمد محمد الريشي', null, '0914128358', $oshDeptId, 'أ.', 'الإسعافات الأولية والأحياء', 'ماجستير — الأكاديمية الليبية طرابلس (2007)'],
            ['د. محمد بن سعود', 'د. محمد بن سعود', null, null, $admDeptId, 'د.', 'إنتاج الوسائط الرقمية', 'دكتوراه'],
            ['أ. هارون مفتاح الفرجاني', 'أ. هارون مفتاح الفرجاني', null, '0913775105', $oshDeptId, 'أستاذ مساعد', 'علم النفس الصناعي', 'ماجستير — جامعة طرابلس (2009)'],
            ['أ. أنيس عبدالحفيظ بوحميدة', 'أ. أنيس عبدالحفيظ بوحميدة', null, null, $ctDeptId, 'أستاذ مساعد', 'نظم التشغيل وقواعد البيانات', 'ماجستير — جامعة طرابلس (2010)'],
        ];

        $teacherIds = [];
        foreach ($faculty as [$matchKey, $name, $email, $phone, $deptId, $rank, $spec, $qual]) {
            $match = $email ? ['email' => $email] : ['name' => $name];
            $existing = DB::table('cms_teachers')->where($match)->first();

            $values = [
                'name' => $name,
                'phone' => $phone,
                'department_id' => $deptId,
                'academic_rank' => $rank,
                'specialization' => $spec,
                'qualification' => $qual,
                'status' => 'active',
                'updated_at' => $now,
            ];

            if ($existing) {
                DB::table('cms_teachers')->where('id', $existing->id)->update($values);
                $teacherIds[$matchKey] = $existing->id;
            } else {
                $teacherIds[$matchKey] = DB::table('cms_teachers')->insertGetId(
                    $match + $values + ['email' => $email, 'created_at' => $now]
                );
            }
        }

        // Short aliases for schedule lookup
        $t = [
            'madi' => $teacherIds['h.madi@mhcst.edu.ly'],
            'abusheita' => $teacherIds['a.abusheita@mhcst.edu.ly'],
            'ajili' => $teacherIds['أ. أحمد العجيلي'],
            'shoubaki' => $teacherIds['أ. عبدالله الشوبكي'],
            'merghani' => $teacherIds['د. منى المرغني'],
            'zawawi' => $teacherIds['أ. أحمد محمد الزواوي'],
            'mraimi' => $teacherIds['د. عبدالعزيز المريمي'],
            'mabrouk' => $teacherIds['أ. المبروك أبولقاسم سعيد'],
            'rawaa' => $teacherIds['د. رواء إبراهيم مهدي درويش'],
            'hamida' => $teacherIds['د. حميدة عبدالسلام العباسي'],
            'rabti' => $teacherIds['أ. محمد علي الرابطي'],
            'saadi' => $teacherIds['د. عبدالفتاح سالم الساعدي'],
            'shtiwi' => $teacherIds['أ. عبدالقادر علي اشتيوي'],
            'maher' => $teacherIds['د. ماهر عبدالعزيز'],
            'raishi' => $teacherIds['أ. محمد محمد الريشي'],
            'bensaud' => $teacherIds['د. محمد بن سعود'],
            'bouhmida' => $teacherIds['أ. أنيس عبدالحفيظ بوحميدة'],
        ];

        // ---------- 3. Real Fall 2026 Subjects (from MHCST-ACC-13-12) ----------
        // Note: has_lab / practical_hours always stay consistent per StoreSubjectRequest rules.
        $subjectsData = [
            // Shared general / foundation courses (department_id = null)
            ['PHY105', 'فيزياء (1)', null, 3, 3, 0, false, 'first', 'both'],
            ['PHY106', 'فيزياء (2)', null, 3, 3, 0, false, 'first', 'both'],
            ['CSC103', 'مهارات الحاسب الآلي', null, 3, 2, 2, true, 'first', 'both'],
            ['ENG111', 'اللغة الإنجليزية (1)', null, 3, 3, 0, false, 'first', 'en'],
            ['ENG114', 'اللغة الإنجليزية (2)', null, 3, 3, 0, false, 'first', 'en'],
            ['ARB101', 'لغة عربية (1)', null, 2, 2, 0, false, 'first', 'ar'],
            ['STA109', 'إحصاء (1)', null, 3, 3, 0, false, 'first', 'both'],
            ['MTH103', 'رياضة (1)', null, 3, 3, 0, false, 'first', 'both'],
            ['MTH104', 'رياضة (2)', null, 3, 3, 0, false, 'first', 'both'],
            ['TED116', 'رسم هندسي', null, 3, 2, 2, true, 'first', 'both'],

            // Computer Technologies / Cybersecurity
            ['CS113', 'أساسيات البرمجة', $ctDeptId, 3, 2, 2, true, 'first', 'both'],
            ['CS117', 'دوائر كهربائية', $ctDeptId, 3, 2, 2, true, 'first', 'both'],
            ['CS311', 'إلكترونيات الحاسوب', $ctDeptId, 3, 3, 0, false, 'first', 'both'],
            ['CS312', 'رياضة (3)', $ctDeptId, 3, 3, 0, false, 'first', 'both'],
            ['CS313', 'أنظمة وقواعد البيانات', $ctDeptId, 3, 2, 2, true, 'first', 'both'],
            ['CS314', 'اللغة الإنجليزية (3)', $ctDeptId, 3, 3, 0, false, 'first', 'en'],
            ['CS315', 'نظم التشغيل', $ctDeptId, 3, 3, 0, false, 'first', 'both'],
            ['CS317', 'برمجة Python للأمن السيبراني', $ctDeptId, 3, 2, 2, true, 'first', 'both'],
            ['CSC214', 'تطبيقات الحاسب الآلي', null, 3, 2, 2, true, 'first', 'both'],

            // Administrative & Financial Sciences
            ['MGT141', 'مبادئ إدارة الأعمال', $admDeptId, 3, 3, 0, false, 'first', 'ar'],
            ['MGT102', 'سلوك تنظيمي', $admDeptId, 3, 3, 0, false, 'first', 'ar'],
            ['ACC130', 'مبادئ محاسبة (1)', $admDeptId, 3, 3, 0, false, 'first', 'ar'],
            ['CSC182', 'تطبيقات الحاسب للأعمال', $admDeptId, 3, 2, 2, true, 'first', 'both'],
            ['CIS281', 'قواعد البيانات للتسويق', $admDeptId, 3, 2, 2, true, 'first', 'both'],
            ['CIS282', 'تصميم مواقع الويب WordPress', $admDeptId, 3, 2, 2, true, 'first', 'both'],
            ['CIS283', 'التصميم الجرافيكي', $admDeptId, 3, 2, 2, true, 'first', 'both'],
            ['CIS284', 'إنتاج الوسائط الرقمية', $admDeptId, 3, 2, 2, true, 'first', 'both'],
            ['MKT122', 'مدخل إلى التسويق الرقمي', $admDeptId, 3, 3, 0, false, 'first', 'ar'],

            // Occupational Safety & Health
            ['ENV113', 'مبادئ البيئة', $oshDeptId, 3, 3, 0, false, 'first', 'both'],
            ['CHE107', 'كيمياء (1)', $oshDeptId, 3, 3, 0, false, 'first', 'both'],
            ['CHE110', 'كيمياء (2)', $oshDeptId, 3, 3, 0, false, 'first', 'both'],
            ['GS115', 'إسعافات أولية', $oshDeptId, 2, 2, 0, false, 'first', 'ar'],
            ['BIO112', 'أحياء', $oshDeptId, 3, 3, 0, false, 'first', 'both'],
            ['OSH102', 'مبادئ الوقاية من الحرائق', $oshDeptId, 3, 3, 0, false, 'first', 'ar'],
            ['OSH108', 'مبادئ السلامة والصحة المهنية', $oshDeptId, 3, 3, 0, false, 'first', 'ar'],
            ['OSH201', 'كيمياء حرارية', $oshDeptId, 3, 3, 0, false, 'first', 'both'],
            ['OSH205', 'المخاطر المهنية', $oshDeptId, 3, 3, 0, false, 'first', 'ar'],
            ['OSH207', 'مخاطر كيميائية', $oshDeptId, 3, 3, 0, false, 'first', 'both'],
            ['ENV214', 'مراقبة وتقييم الأثر البيئي', $oshDeptId, 3, 3, 0, false, 'first', 'both'],
            ['OSH302', 'علم السموم البيئية', $oshDeptId, 3, 3, 0, false, 'first', 'both'],
            ['OSH303', 'السلامة والصحة المهنية في النفط والغاز', $oshDeptId, 3, 3, 0, false, 'first', 'both'],
            ['OSH308', 'الأمن الصناعي وحماية المنشآت', $oshDeptId, 3, 3, 0, false, 'first', 'ar'],
        ];

        $subjectIds = DB::table('cms_subjects')->pluck('id', 'code')->all();
        foreach ($subjectsData as [$code, $name, $deptId, $credits, $theory, $practical, $hasLab, $semester, $lang]) {
            if (! isset($subjectIds[$code])) {
                $subjectIds[$code] = DB::table('cms_subjects')->insertGetId([
                    'department_id' => $deptId,
                    'code' => $code,
                    'name' => $name,
                    'credits' => $credits,
                    'theory_hours' => $theory,
                    'practical_hours' => $practical,
                    'has_lab' => $hasLab,
                    'semester' => $semester,
                    'instruction_language' => $lang,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        // ---------- 4. Real Active Cohorts (Semester 1–8 Groups) ----------
        $ensureLevel = function (?int $deptId, ?int $progId, int $semesterNumber) use ($now): ?int {
            if (! $deptId) {
                return null;
            }
            $year = (int) ceil($semesterNumber / 2);
            $existing = DB::table('cms_levels')
                ->where('department_id', $deptId)
                ->where('program_id', $progId)
                ->where('semester_number', $semesterNumber)
                ->where('section', 'A')
                ->value('id');

            return $existing ?? DB::table('cms_levels')->insertGetId([
                'department_id' => $deptId,
                'program_id' => $progId,
                'year' => $year,
                'semester_number' => $semesterNumber,
                'section' => 'A',
                'capacity' => 25,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        };

        $lvlCyberY1 = $ensureLevel($ctDeptId, $progIds['cybersecurity'] ?? null, 1);
        $lvlCyberY2 = $ensureLevel($ctDeptId, $progIds['cybersecurity'] ?? null, 3);
        $lvlBusY1 = $ensureLevel($admDeptId, $progIds['business-administration'] ?? null, 1);
        $lvlBusS2 = $ensureLevel($admDeptId, $progIds['business-administration'] ?? null, 2);
        $lvlMktY2 = $ensureLevel($admDeptId, $progIds['digital-marketing'] ?? null, 3);
        $lvlOshY1 = $ensureLevel($oshDeptId, $progIds['safety'] ?? null, 1);
        $lvlOshY3 = $ensureLevel($oshDeptId, $progIds['safety'] ?? null, 6);
        $lvlOilY1 = $ensureLevel($oilDeptId, $progIds['oil-and-gas'] ?? null, 1);

        // ---------- 4b. Per-Department Grading Weights (from official brochures) ----------
        // Computer Technologies & OSH inherit college-wide default (30/20/50, pass 65%).
        // Admin & Financial Sciences brochure p.5: 30% midterm / 10% coursework / 60% final.
        // Oil & Gas guide: 40% coursework / 0% midterm / 60% final, pass 50%.
        if ($admDeptId) {
            foreach ([
                ['midterm', 'الامتحانات التحريرية النصفية', 30, 1],
                ['coursework', 'الأعمال الفصلية والتطبيقات', 10, 2],
                ['final', 'الامتحان النهائي التحريري', 60, 3],
            ] as [$code, $name, $weight, $sort]) {
                DB::table('cms_assessment_components')->updateOrInsert(
                    ['department_id' => $admDeptId, 'code' => $code],
                    ['name' => $name, 'weight_percent' => $weight, 'max_score' => 100, 'sort_order' => $sort, 'updated_at' => $now, 'created_at' => $now]
                );
            }
        }

        if ($oilDeptId) {
            foreach ([
                ['midterm', 'اختبارات منتصف الفصل', 0, 1],
                ['coursework', 'أعمال الفصل والأنشطة والمعامل', 40, 2],
                ['final', 'الامتحان النهائي', 60, 3],
            ] as [$code, $name, $weight, $sort]) {
                DB::table('cms_assessment_components')->updateOrInsert(
                    ['department_id' => $oilDeptId, 'code' => $code],
                    ['name' => $name, 'weight_percent' => $weight, 'max_score' => 100, 'sort_order' => $sort, 'updated_at' => $now, 'created_at' => $now]
                );
            }

            foreach ([
                ['A', 85, 100, 4.00, true, 1],
                ['B', 75, 84.99, 3.00, true, 2],
                ['C', 65, 74.99, 2.00, true, 3],
                ['D', 50, 64.99, 1.00, true, 4],
                ['F', 0, 49.99, 0.00, false, 5],
            ] as [$letter, $min, $max, $gpa, $passing, $sort]) {
                DB::table('cms_grade_scales')->updateOrInsert(
                    ['department_id' => $oilDeptId, 'letter' => $letter],
                    ['min_score' => $min, 'max_score' => $max, 'gpa_points' => $gpa, 'is_passing' => $passing, 'sort_order' => $sort, 'updated_at' => $now, 'created_at' => $now]
                );
            }
        }

        // ---------- 5. Active Term + Official Fall 2026/2027 Timetable ----------
        $termId = DB::table('cms_terms')
            ->where('academic_year', '2026-2027')
            ->where('semester', 'first')
            ->value('id');

        if (! $termId) {
            $termId = DB::table('cms_terms')->insertGetId([
                'academic_year' => '2026-2027',
                'semester' => 'first',
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        // [levelId, subjectCode, teacherKey, facilityCode, roomLabel, day, start, end, type]
        $scheduleRows = [
            // Cybersecurity — Year 1 (Semester 1)
            [$lvlCyberY1, 'PHY105', 'zawawi', 'ROOM-19', 'قاعة (19)', 'saturday', '09:00', '11:00', 'lecture'],
            [$lvlCyberY1, 'CS117', 'zawawi', 'ROOM-09', 'قاعة (9)', 'sunday', '09:00', '11:00', 'lecture'],
            [$lvlCyberY1, 'CS113', 'madi', 'ROOM-07', 'قاعة (7)', 'sunday', '12:00', '14:00', 'lecture'],
            [$lvlCyberY1, 'CS117', 'zawawi', 'LAB-07', 'معمل (7)', 'monday', '09:00', '11:00', 'lab'],
            [$lvlCyberY1, 'ENG111', 'mabrouk', 'ROOM-15', 'قاعة (15)', 'monday', '12:00', '14:00', 'lecture'],
            [$lvlCyberY1, 'CS113', 'madi', 'LAB-07', 'معمل (7)', 'tuesday', '09:00', '11:00', 'lab'],
            [$lvlCyberY1, 'ARB101', 'mraimi', 'ROOM-19', 'قاعة (19)', 'tuesday', '12:00', '14:00', 'lecture'],
            [$lvlCyberY1, 'STA109', 'rawaa', 'ROOM-15', 'قاعة (15)', 'thursday', '09:00', '11:00', 'lecture'],
            [$lvlCyberY1, 'MTH103', 'rawaa', 'ROOM-15', 'قاعة (15)', 'thursday', '12:00', '14:00', 'lecture'],

            // Cybersecurity — Year 2 (Semester 3)
            [$lvlCyberY2, 'CS317', 'madi', 'ROOM-21', 'قاعة (21)', 'saturday', '09:00', '12:00', 'lecture'],
            [$lvlCyberY2, 'PHY106', 'zawawi', 'ROOM-17', 'قاعة (17)', 'saturday', '12:00', '15:00', 'lecture'],
            [$lvlCyberY2, 'CS312', 'rawaa', 'ROOM-21', 'قاعة (21)', 'sunday', '09:00', '12:00', 'lecture'],
            [$lvlCyberY2, 'CS314', 'mabrouk', 'ROOM-21', 'قاعة (21)', 'monday', '09:00', '12:00', 'lecture'],
            [$lvlCyberY2, 'CS313', 'bouhmida', 'LAB-03', 'معمل (3)', 'monday', '12:00', '15:00', 'lab'],
            [$lvlCyberY2, 'CS317', 'madi', 'LAB-03', 'معمل (3)', 'tuesday', '09:00', '12:00', 'lab'],
            [$lvlCyberY2, 'CS311', 'zawawi', 'ROOM-21', 'قاعة (21)', 'tuesday', '12:00', '15:00', 'lecture'],
            [$lvlCyberY2, 'CS313', 'bouhmida', 'LAB-03', 'معمل (3)', 'thursday', '09:00', '12:00', 'lecture'],
            [$lvlCyberY2, 'CS315', 'bouhmida', 'ROOM-21', 'قاعة (21)', 'thursday', '12:00', '15:00', 'lecture'],

            // Business Administration — Year 1 (Semester 1)
            [$lvlBusY1, 'MGT141', 'hamida', null, 'تُحدد لاحقاً', 'saturday', '09:00', '12:00', 'lecture'],
            [$lvlBusY1, 'CSC182', 'madi', 'ROOM-07', 'قاعة (7)', 'sunday', '09:00', '12:00', 'lecture'],
            [$lvlBusY1, 'ACC130', 'rabti', 'ROOM-19', 'قاعة (19)', 'monday', '09:00', '12:00', 'lecture'],
            [$lvlBusY1, 'ENG111', 'mabrouk', 'ROOM-15', 'قاعة (15)', 'monday', '12:00', '14:00', 'lecture'],
            [$lvlBusY1, 'CSC103', 'madi', 'LAB-07', 'معمل (7)', 'tuesday', '09:00', '12:00', 'lab'],
            [$lvlBusY1, 'ARB101', 'mraimi', 'ROOM-19', 'قاعة (19)', 'tuesday', '12:00', '14:00', 'lecture'],
            [$lvlBusY1, 'STA109', 'rawaa', 'ROOM-15', 'قاعة (15)', 'thursday', '09:00', '12:00', 'lecture'],
            [$lvlBusY1, 'MTH103', 'rawaa', 'ROOM-15', 'قاعة (15)', 'thursday', '12:00', '14:00', 'lecture'],

            // Business Administration — Semester 2 (Page 6 of MHCST-ACC-13-12)
            [$lvlBusS2, 'MGT141', 'hamida', null, 'تُحدد لاحقاً', 'saturday', '09:00', '12:00', 'lecture'],
            [$lvlBusS2, 'MGT102', 'hamida', null, 'تُحدد لاحقاً', 'saturday', '12:00', '14:00', 'lecture'],
            [$lvlBusS2, 'ACC130', 'rabti', 'ROOM-19', 'قاعة (19)', 'monday', '09:00', '12:00', 'lecture'],
            [$lvlBusS2, 'CSC182', 'madi', 'ROOM-07', 'قاعة (7)', 'monday', '12:00', '14:00', 'lecture'],
            [$lvlBusS2, 'STA109', 'rawaa', 'ROOM-15', 'قاعة (15)', 'thursday', '09:00', '12:00', 'lecture'],
            [$lvlBusS2, 'MTH103', 'rawaa', 'ROOM-15', 'قاعة (15)', 'thursday', '12:00', '14:00', 'lecture'],

            // Digital Marketing — Year 2 (Semester 3)
            [$lvlMktY2, 'CIS281', 'saadi', 'ROOM-05', 'قاعة (5)', 'saturday', '09:00', '13:00', 'lecture'],
            [$lvlMktY2, 'CIS282', 'saadi', 'ROOM-07', 'قاعة (7)', 'sunday', '12:00', '14:00', 'lecture'],
            [$lvlMktY2, 'CIS284', 'bensaud', null, 'تُحدد لاحقاً', 'sunday', '13:00', '16:00', 'lecture'],
            [$lvlMktY2, 'CIS283', 'saadi', 'ROOM-05', 'قاعة (5)', 'sunday', '16:00', '19:00', 'lecture'],
            [$lvlMktY2, 'CSC182', 'madi', 'ROOM-09', 'قاعة (9)', 'monday', '12:00', '14:00', 'lecture'],
            [$lvlMktY2, 'MKT122', 'ajili', 'ROOM-09', 'قاعة (9)', 'tuesday', '15:00', '17:00', 'lecture'],

            // Occupational Safety & Health — Year 1
            [$lvlOshY1, 'ENV113', 'abusheita', 'ROOM-15', 'قاعة (15)', 'saturday', '09:00', '12:00', 'lecture'],
            [$lvlOshY1, 'PHY105', 'zawawi', 'ROOM-15', 'قاعة (15)', 'saturday', '12:00', '14:00', 'lecture'],
            [$lvlOshY1, 'CHE107', 'maher', 'ROOM-15', 'قاعة (15)', 'wednesday', '09:00', '12:00', 'lecture'],
            [$lvlOshY1, 'GS115', 'raishi', 'ROOM-15', 'قاعة (15)', 'wednesday', '12:00', '14:00', 'lecture'],

            // Occupational Safety & Health — Year 3 (Semester 6)
            [$lvlOshY3, 'OSH302', 'maher', 'ROOM-12', 'قاعة (12)', 'saturday', '09:00', '12:00', 'lecture'],
            [$lvlOshY3, 'OSH205', 'abusheita', 'ROOM-12', 'قاعة (12)', 'saturday', '12:00', '15:00', 'lecture'],
            [$lvlOshY3, 'OSH207', 'maher', 'ROOM-12', 'قاعة (12)', 'sunday', '09:00', '12:00', 'lecture'],
            [$lvlOshY3, 'OSH201', 'maher', 'ROOM-12', 'قاعة (12)', 'sunday', '12:00', '15:00', 'lecture'],
            [$lvlOshY3, 'CSC214', 'madi', 'ROOM-03', 'قاعة (3)', 'monday', '12:00', '15:00', 'lecture'],
            [$lvlOshY3, 'ENV214', 'abusheita', 'ROOM-11', 'قاعة (11)', 'monday', '15:00', '18:00', 'lecture'],
            [$lvlOshY3, 'OSH308', 'shtiwi', 'ROOM-12', 'قاعة (12)', 'wednesday', '09:00', '12:00', 'lecture'],
            [$lvlOshY3, 'OSH303', 'abusheita', 'ROOM-12', 'قاعة (12)', 'wednesday', '12:00', '15:00', 'lecture'],

            // Oil & Gas Technologies — Fall 2026
            [$lvlOilY1, 'PET210', 'shoubaki', 'ROOM-11', 'قاعة (11)', 'monday', '09:00', '12:00', 'lecture'],
            [$lvlOilY1, 'PET118', 'shoubaki', 'ROOM-11', 'قاعة (11)', 'monday', '12:00', '15:00', 'lecture'],
            [$lvlOilY1, 'PET206', 'merghani', 'ROOM-11', 'قاعة (11)', 'wednesday', '12:00', '15:00', 'lecture'],
            [$lvlOilY1, 'PET222', 'merghani', 'ROOM-11', 'قاعة (11)', 'wednesday', '15:00', '17:00', 'lecture'],
        ];

        // Link every scheduled Fall 2026 subject to its program study plan with
        // real semester_number (1–8) and derived study_year (1–4).
        $levelMeta = DB::table('cms_levels')
            ->whereNotNull('program_id')
            ->get(['id', 'program_id', 'semester_number', 'year'])
            ->keyBy('id');

        foreach ($scheduleRows as [$levelId, $subjectCode, $teacherKey, $facilityCode, $room, $day, $start, $end, $type]) {
            $subjectId = $subjectIds[$subjectCode] ?? null;
            if (! $levelId || ! $subjectId) {
                continue;
            }

            $meta = $levelMeta->get($levelId);
            if ($meta && $meta->program_id) {
                $semNum = (int) ($meta->semester_number ?? ((int) $meta->year - 1) * 2 + 1);
                $existsInPlan = DB::table('cms_program_subject')
                    ->where('program_id', $meta->program_id)
                    ->where('subject_id', $subjectId)
                    ->exists();
                if (! $existsInPlan) {
                    DB::table('cms_program_subject')->insert([
                        'program_id' => $meta->program_id,
                        'subject_id' => $subjectId,
                        'type' => 'required',
                        'study_year' => (int) ceil($semNum / 2),
                        'semester_number' => $semNum,
                        'updated_at' => $now,
                        'created_at' => $now,
                    ]);
                }
            }

            DB::table('cms_schedules')->updateOrInsert(
                [
                    'level_id' => $levelId,
                    'subject_id' => $subjectId,
                    'day' => $day,
                    'start_time' => $start,
                    'academic_year' => '2026-2027',
                    'semester' => 'first',
                ],
                [
                    'teacher_id' => $t[$teacherKey] ?? null,
                    'facility_id' => $facilityCode ? ($facilityIds[$facilityCode] ?? null) : null,
                    'term_id' => $termId,
                    'end_time' => $end,
                    'room' => $room,
                    'type' => $type,
                    'updated_at' => $now,
                    'created_at' => $now,
                ]
            );
        }

        // ---------- 6. Official Fall 2026 Admin & Financial Final Exam Schedule ----------
        // Source: جدول الامتحانات النهائية لفصل الخريف 2026 قسم تقنيات العلوم الادارية.docx
        // Note: Exact dates from the source document (23/01/2026 – 30/01/2026, 09:00–11:00).
        // Four exam-only titles lack course codes in the source docx, so clearly-tagged
        // provisional codes (ADM-Q101, ADM-R102, ACC-131, MKT-CB201) are used until the
        // college supplies official catalog codes.
        if (Schema::hasTable('cms_exams') && $admDeptId) {
            $examOnlySubjects = [
                ['ADM-Q101', 'مبادئ الجودة', $admDeptId, 3, 3, 0, false, 'second', 'ar'],
                ['ADM-R102', 'منهجية البحث العلمي', $admDeptId, 3, 3, 0, false, 'second', 'ar'],
                ['ACC-131', 'مبادئ محاسبة (2)', $admDeptId, 3, 3, 0, false, 'second', 'ar'],
                ['MKT-CB201', 'سلوك المستهلك الرقمي', $admDeptId, 3, 3, 0, false, 'first', 'ar'],
            ];

            foreach ($examOnlySubjects as [$code, $name, $deptId, $credits, $theory, $practical, $hasLab, $semester, $lang]) {
                if (! isset($subjectIds[$code])) {
                    $subjectIds[$code] = DB::table('cms_subjects')->insertGetId([
                        'department_id' => $deptId,
                        'code' => $code,
                        'name' => $name,
                        'credits' => $credits,
                        'theory_hours' => $theory,
                        'practical_hours' => $practical,
                        'has_lab' => $hasLab,
                        'semester' => $semester,
                        'instruction_language' => $lang,
                        'is_active' => true,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
            }

            $busProgId = $progIds['business-administration'] ?? null;
            $mktProgId = $progIds['digital-marketing'] ?? null;

            // [programId, levelId, subjectCode, examDate, start, end, notes]
            $examRows = [
                // Saturday 23/01/2026
                [$busProgId, $lvlBusY1, 'STA109', '2026-01-23', '09:00', '11:00', null],
                [$mktProgId, $lvlMktY2, 'CIS281', '2026-01-23', '09:00', '11:00', null],
                // Sunday 24/01/2026
                [$busProgId, $lvlBusY1, 'CSC103', '2026-01-24', '09:00', '11:00', null],
                [$busProgId, $lvlBusS2, 'CSC182', '2026-01-24', '09:00', '11:00', null],
                [$mktProgId, $lvlMktY2, 'CSC182', '2026-01-24', '09:00', '11:00', null],
                // Monday 25/01/2026
                [$busProgId, $lvlBusY1, 'MTH103', '2026-01-25', '09:00', '11:00', null],
                [$busProgId, $lvlBusS2, 'ADM-Q101', '2026-01-25', '09:00', '11:00', null],
                [$mktProgId, $lvlMktY2, 'CIS283', '2026-01-25', '09:00', '11:00', null],
                // Tuesday 26/01/2026
                [$busProgId, $lvlBusY1, 'ENG111', '2026-01-26', '09:00', '11:00', null],
                [$busProgId, $lvlBusS2, 'MGT102', '2026-01-26', '09:00', '11:00', null],
                [$mktProgId, $lvlMktY2, 'MKT122', '2026-01-26', '09:00', '11:00', null],
                // Wednesday 27/01/2026
                [$busProgId, $lvlBusY1, 'MGT141', '2026-01-27', '09:00', '11:00', null],
                [$busProgId, $lvlBusS2, 'ADM-R102', '2026-01-27', '09:00', '11:00', null],
                [$mktProgId, $lvlMktY2, 'CIS282', '2026-01-27', '09:00', '11:00', null],
                // Thursday 28/01/2026
                [$busProgId, $lvlBusY1, 'ARB101', '2026-01-28', '09:00', '11:00', null],
                [$mktProgId, $lvlMktY2, 'MKT-CB201', '2026-01-28', '09:00', '11:00', null],
                // Saturday 30/01/2026
                [$busProgId, $lvlBusY1, 'ACC130', '2026-01-30', '09:00', '11:00', null],
                [$busProgId, $lvlBusS2, 'ACC-131', '2026-01-30', '09:00', '11:00', null],
                [$mktProgId, $lvlMktY2, 'CIS284', '2026-01-30', '09:00', '11:00', null],
            ];

            foreach ($examRows as [$progId, $lvlId, $subjectCode, $examDate, $start, $end, $notes]) {
                $subjectId = $subjectIds[$subjectCode] ?? null;
                if (! $lvlId || ! $subjectId) {
                    continue;
                }

                DB::table('cms_exams')->updateOrInsert(
                    [
                        'level_id' => $lvlId,
                        'subject_id' => $subjectId,
                        'academic_year' => '2026-2027',
                        'semester' => 'first',
                    ],
                    [
                        'term_id' => $termId,
                        'program_id' => $progId,
                        'teacher_id' => null,
                        'facility_id' => null,
                        'exam_date' => $examDate,
                        'start_time' => $start,
                        'end_time' => $end,
                        'room' => null,
                        'notes' => $notes,
                        'updated_at' => $now,
                        'created_at' => $now,
                    ]
                );
            }
        }
    }
}
