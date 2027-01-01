import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsLevel, CmsStudent, CmsSubject } from '@/types/cms';
import { Head, Link, useForm } from '@inertiajs/react';
import { AlertTriangle } from 'lucide-react';
import { useMemo } from 'react';

type SubjectWithPlan = CmsSubject & {
  programs?: Array<{ id: number; name: string; pivot?: { study_year?: number | null } }>;
};

export default function EnrollmentCreate({
  students,
  subjects,
  levels,
  initialStudentId = null,
}: {
  students: CmsStudent[];
  subjects: SubjectWithPlan[];
  levels: CmsLevel[];
  initialStudentId?: number | null;
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [
    { label: c.nav.enrollments, href: '/cms/enrollments' },
    { label: c.enrollments.addTitle, href: '/cms/enrollments/create' },
  ]);

  const activeStudents = useMemo(() => students.filter((s) => s.status === 'active'), [students]);
  const defaultStudentId = initialStudentId
    ? String(initialStudentId)
    : activeStudents[0]?.id
      ? String(activeStudents[0].id)
      : students[0]?.id
        ? String(students[0].id)
        : '';

  const singleForm = useForm({
    student_id: defaultStudentId,
    subject_id: '',
    academic_year: '2026-2027',
    semester: 'first',
    status: 'active',
    allow_exception: false,
    exception_reason: '',
  });

  const bulkForm = useForm({
    level_id: levels[0]?.id ? String(levels[0].id) : '',
    subject_id: '',
    academic_year: '2026-2027',
    semester: 'first',
  });

  const selectedStudent = useMemo(
    () => students.find((s) => String(s.id) === String(singleForm.data.student_id)) ?? null,
    [students, singleForm.data.student_id],
  );

  const selectedLevel = useMemo(() => levels.find((l) => String(l.id) === String(bulkForm.data.level_id)) ?? null, [levels, bulkForm.data.level_id]);

  const planStudyYearFor = (sub: SubjectWithPlan, programId?: number | null): number | null => {
    if (!programId || !sub.programs) return null;
    const match = sub.programs.find((p) => p.id === programId);
    return match?.pivot?.study_year ?? null;
  };

  const singleSubjectOptions = useMemo(() => {
    if (!selectedStudent) return subjects;
    const deptId = selectedStudent.level?.department_id ?? null;
    const progId = selectedStudent.program_id ?? selectedStudent.level?.program_id ?? null;
    const programHasPlan = progId != null && subjects.some((s) => s.programs?.some((p) => p.id === progId));

    return subjects.filter((sub) => {
      if (sub.department_id !== null && deptId !== null && sub.department_id !== deptId) return false;
      if (programHasPlan) {
        return !!sub.programs?.some((p) => p.id === progId);
      }
      return true;
    });
  }, [subjects, selectedStudent]);

  const bulkSubjectOptions = useMemo(() => {
    if (!selectedLevel) return subjects;
    const deptId = selectedLevel.department_id;
    const progId = selectedLevel.program_id ?? null;
    const programHasPlan = progId != null && subjects.some((s) => s.programs?.some((p) => p.id === progId));

    return subjects.filter((sub) => {
      if (sub.department_id !== null && sub.department_id !== deptId) return false;
      if (programHasPlan) {
        const entry = sub.programs?.find((p) => p.id === progId);
        if (!entry) return false;
        if (entry.pivot?.study_year != null && entry.pivot.study_year !== selectedLevel.year) return false;
      }
      return true;
    });
  }, [subjects, selectedLevel]);

  const effectiveSingleSubjectId = singleSubjectOptions.some((s) => String(s.id) === String(singleForm.data.subject_id))
    ? singleForm.data.subject_id
    : singleSubjectOptions[0]
      ? String(singleSubjectOptions[0].id)
      : '';

  const effectiveBulkSubjectId = bulkSubjectOptions.some((s) => String(s.id) === String(bulkForm.data.subject_id))
    ? bulkForm.data.subject_id
    : bulkSubjectOptions[0]
      ? String(bulkSubjectOptions[0].id)
      : '';

  const selectedSingleSubject = singleSubjectOptions.find((s) => String(s.id) === effectiveSingleSubjectId) ?? null;
  const studentProgId = selectedStudent?.program_id ?? selectedStudent?.level?.program_id ?? null;
  const selectedSubjectYear = selectedSingleSubject ? planStudyYearFor(selectedSingleSubject, studentProgId) : null;
  const hasYearMismatch = selectedStudent?.level?.year != null && selectedSubjectYear != null && selectedSubjectYear !== selectedStudent.level.year;

  const submitSingle = (e: React.FormEvent) => {
    e.preventDefault();
    singleForm.transform((data) => ({
      ...data,
      subject_id: effectiveSingleSubjectId,
    }));
    singleForm.post('/cms/enrollments');
  };

  const submitBulk = (e: React.FormEvent) => {
    e.preventDefault();
    bulkForm.transform((data) => ({
      ...data,
      subject_id: effectiveBulkSubjectId,
    }));
    bulkForm.post('/cms/enrollments/bulk');
  };

  const levelOptionLabel = (lvl: CmsLevel) =>
    `${lvl.department?.name ?? '—'}${lvl.program?.name ? ` · ${lvl.program.name}` : ''} — ${c.levels.yearLabel.replace('{year}', String(lvl.year))} (${c.levels.sectionLabel.replace('{section}', lvl.section)})`;

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.enrollments.addTitle} />
      <div className="mx-auto max-w-3xl p-4 sm:p-6">
        <h1 className="font-display mb-6 text-2xl leading-snug font-extrabold sm:text-3xl ltr:tracking-tight rtl:tracking-normal">
          {c.enrollments.addHeading}
        </h1>

        <Tabs defaultValue="single">
          <TabsList className="mb-6 grid w-full grid-cols-2">
            <TabsTrigger value="single">{c.enrollments.tabSingle}</TabsTrigger>
            <TabsTrigger value="bulk">{c.enrollments.tabBulk}</TabsTrigger>
          </TabsList>

          <TabsContent value="single">
            <form onSubmit={submitSingle} className="bg-card space-y-5 rounded-2xl border p-6 shadow-xs">
              <div>
                <Label htmlFor="student_id">{c.enrollments.selectStudent}</Label>
                <select
                  id="student_id"
                  className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
                  value={singleForm.data.student_id}
                  onChange={(e) =>
                    singleForm.setData({
                      ...singleForm.data,
                      student_id: e.target.value,
                      subject_id: '',
                      allow_exception: false,
                      exception_reason: '',
                    })
                  }
                >
                  {activeStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.student_no}){s.level ? ` — ${ar ? `س${s.level.year}` : `Y${s.level.year}`}` : ''}
                    </option>
                  ))}
                </select>
                {singleForm.errors.student_id && <p className="text-destructive mt-1 text-xs font-medium">{singleForm.errors.student_id}</p>}
              </div>

              <div>
                <Label htmlFor="subject_id">{c.enrollments.selectSubject}</Label>
                <select
                  id="subject_id"
                  className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
                  value={effectiveSingleSubjectId}
                  onChange={(e) => singleForm.setData('subject_id', e.target.value)}
                >
                  {singleSubjectOptions.length === 0 ? (
                    <option value="">{ar ? 'لا توجد مواد متاحة لبرنامج هذا الطالب' : 'No eligible subjects for this student'}</option>
                  ) : (
                    singleSubjectOptions.map((sub) => {
                      const studyYear = planStudyYearFor(sub, studentProgId);
                      return (
                        <option key={sub.id} value={sub.id}>
                          {sub.name} ({sub.code}){studyYear ? ` — ${ar ? `السنة ${studyYear}` : `Year ${studyYear}`}` : ''}
                        </option>
                      );
                    })
                  )}
                </select>
                {singleForm.errors.subject_id && <p className="text-destructive mt-1 text-xs font-medium">{singleForm.errors.subject_id}</p>}
              </div>

              {hasYearMismatch && (
                <div className="border-warning/30 bg-warning/10 space-y-3 rounded-xl border p-4 text-sm">
                  <div className="text-warning flex items-start gap-2 font-semibold">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      {ar
                        ? `تعارض في السنة الدراسية: هذه المادة مقررة للسنة ${selectedSubjectYear} بينما الطالب في السنة ${selectedStudent?.level?.year}.`
                        : `Year mismatch: this course is for Year ${selectedSubjectYear}, while the student is in Year ${selectedStudent?.level?.year}.`}
                    </span>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                    <Checkbox checked={singleForm.data.allow_exception} onCheckedChange={(v) => singleForm.setData('allow_exception', !!v)} />
                    {ar ? 'السماح كاستثناء أكاديمي / مادة إعادة' : 'Allow as academic exception / retake'}
                  </label>
                  {singleForm.data.allow_exception && (
                    <Input
                      required
                      placeholder={ar ? 'اكتب سبب الاستثناء أو الإعادة (مطلوب)...' : 'Enter reason for exception or retake (required)...'}
                      value={singleForm.data.exception_reason}
                      onChange={(e) => singleForm.setData('exception_reason', e.target.value)}
                      className="bg-background"
                    />
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="academic_year">{c.enrollments.academicYear}</Label>
                  <input
                    id="academic_year"
                    className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
                    value={singleForm.data.academic_year}
                    onChange={(e) => singleForm.setData('academic_year', e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="semester">{c.enrollments.semester}</Label>
                  <select
                    id="semester"
                    className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
                    value={singleForm.data.semester}
                    onChange={(e) => singleForm.setData('semester', e.target.value as typeof singleForm.data.semester)}
                  >
                    <option value="first">{c.labels.semesters.first}</option>
                    <option value="second">{c.labels.semesters.second}</option>
                    <option value="summer">{c.labels.semesters.summer}</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-4">
                <Button type="submit" disabled={singleForm.processing || !effectiveSingleSubjectId}>
                  {c.enrollments.saveEnrollment}
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/cms/enrollments">{c.common.cancel}</Link>
                </Button>
              </div>
            </form>
          </TabsContent>

          <TabsContent value="bulk">
            <form onSubmit={submitBulk} className="bg-card space-y-5 rounded-2xl border p-6 shadow-xs">
              <div>
                <Label htmlFor="level_id">{c.enrollments.selectLevel}</Label>
                <select
                  id="level_id"
                  className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
                  value={bulkForm.data.level_id}
                  onChange={(e) => bulkForm.setData({ ...bulkForm.data, level_id: e.target.value, subject_id: '' })}
                >
                  {levels.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {levelOptionLabel(lvl)}
                    </option>
                  ))}
                </select>
                {bulkForm.errors.level_id && <p className="text-destructive mt-1 text-xs font-medium">{bulkForm.errors.level_id}</p>}
              </div>

              <div>
                <Label htmlFor="bulk_subject_id">{c.enrollments.bulkSubject}</Label>
                <select
                  id="bulk_subject_id"
                  className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
                  value={effectiveBulkSubjectId}
                  onChange={(e) => bulkForm.setData('subject_id', e.target.value)}
                >
                  {bulkSubjectOptions.length === 0 ? (
                    <option value="">{ar ? 'لا توجد مواد مطابقة لهذه السنة في الخطة الدراسية' : 'No plan subjects match this group year'}</option>
                  ) : (
                    bulkSubjectOptions.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name} ({sub.code})
                      </option>
                    ))
                  )}
                </select>
                {bulkForm.errors.subject_id && <p className="text-destructive mt-1 text-xs font-medium">{bulkForm.errors.subject_id}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="bulk_academic_year">{c.enrollments.academicYear}</Label>
                  <input
                    id="bulk_academic_year"
                    className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
                    value={bulkForm.data.academic_year}
                    onChange={(e) => bulkForm.setData('academic_year', e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="bulk_semester">{c.enrollments.semester}</Label>
                  <select
                    id="bulk_semester"
                    className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
                    value={bulkForm.data.semester}
                    onChange={(e) => bulkForm.setData('semester', e.target.value as typeof bulkForm.data.semester)}
                  >
                    <option value="first">{c.labels.semesters.first}</option>
                    <option value="second">{c.labels.semesters.second}</option>
                    <option value="summer">{c.labels.semesters.summer}</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-4">
                <Button type="submit" disabled={bulkForm.processing || !effectiveBulkSubjectId}>
                  {c.enrollments.enrollAll}
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/cms/enrollments">{c.common.cancel}</Link>
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
