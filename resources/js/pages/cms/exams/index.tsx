import CmsErrorBanner from '@/components/cms/cms-error-banner';
import ConfirmationDialog from '@/components/confirmation-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs, semesterLabel } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { CalendarCheck2, CalendarDays, Clock, MapPin, Plus, Trash2, X } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

interface ExamOption {
  id: number;
  name: string;
  name_en?: string | null;
}

interface ExamLevelOption {
  id: number;
  program_id: number | null;
  year: number;
  semester_number: number | null;
  section: string;
  program?: { id: number; name: string } | null;
}

interface ExamSubjectOption {
  id: number;
  code: string;
  name: string;
  name_en?: string | null;
}

interface ExamFacilityOption {
  id: number;
  code: string | null;
  name: string;
}

interface ExamRow {
  id: number;
  academic_year: string;
  semester: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  room: string | null;
  notes: string | null;
  program: ExamOption | null;
  level: {
    id: number;
    program_id: number | null;
    year: number;
    semester_number: number | null;
    section: string;
  } | null;
  subject: ExamSubjectOption | null;
  teacher: { id: number; name: string } | null;
  facility: ExamFacilityOption | null;
}

interface CmsExamsIndexProps {
  exams: ExamRow[];
  activeTerm: { academic_year?: string; semester?: string } | null;
  programs: ExamOption[];
  levels: ExamLevelOption[];
  subjects: ExamSubjectOption[];
  teachers: { id: number; name: string }[];
  facilities: ExamFacilityOption[];
  filters: {
    program_id: string;
    level_id: string;
    academic_year: string;
    semester: string;
  };
}

export default function CmsExamsIndex({ exams, activeTerm, programs, levels, subjects, teachers, facilities, filters }: CmsExamsIndexProps) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';

  const pageTitle = ar ? 'جدول الامتحانات النهائية' : 'Final Exams Schedule';
  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: pageTitle, href: '/cms/exams' }]);

  const [createOpen, setCreateOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState<ExamRow | null>(null);
  const [programFilter, setProgramFilter] = useState(filters.program_id || '');
  const [levelFilter, setLevelFilter] = useState(filters.level_id || '');

  const form = useForm({
    program_id: '',
    level_id: '',
    subject_id: '',
    teacher_id: '',
    facility_id: '',
    academic_year: activeTerm?.academic_year || '2026-2027',
    semester: activeTerm?.semester || 'first',
    exam_date: '',
    start_time: '09:00',
    end_time: '11:00',
    room: '',
    notes: '',
  });

  const filteredModalLevels = useMemo(() => {
    if (!form.data.program_id) return levels;
    return levels.filter((lvl) => String(lvl.program_id ?? '') === form.data.program_id);
  }, [levels, form.data.program_id]);

  const visibleExams = useMemo(() => {
    return exams.filter((exam) => {
      if (programFilter && String(exam.program?.id ?? '') !== programFilter) return false;
      if (levelFilter && String(exam.level?.id ?? '') !== levelFilter) return false;
      return true;
    });
  }, [exams, programFilter, levelFilter]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, ExamRow[]>();
    for (const exam of visibleExams) {
      const key = exam.exam_date;
      const bucket = map.get(key) ?? [];
      bucket.push(exam);
      map.set(key, bucket);
    }
    return Array.from(map.entries()).map(([date, rows]) => ({ date, rows }));
  }, [visibleExams]);

  const formatDateHeading = (isoDate: string) => {
    const parsed = new Date(`${isoDate}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return isoDate;
    return parsed.toLocaleDateString(ar ? 'ar-LY' : 'en-GB', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const cohortLabel = (level: ExamRow['level'] | ExamLevelOption | null) => {
    if (!level) return ar ? 'جميع الدفعات' : 'All cohorts';
    if (level.semester_number) {
      return ar ? `الفصل ${level.semester_number} · شعبة ${level.section}` : `Sem ${level.semester_number} · Sec ${level.section}`;
    }
    return ar ? `السنة ${level.year} · شعبة ${level.section}` : `Year ${level.year} · Sec ${level.section}`;
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    form.post('/cms/exams', {
      preserveScroll: true,
      onSuccess: () => {
        form.reset('subject_id', 'teacher_id', 'facility_id', 'exam_date', 'room', 'notes');
        setCreateOpen(false);
      },
    });
  };

  const confirmDelete = () => {
    if (!deleteItem) return;
    router.delete(`/cms/exams/${deleteItem.id}`, {
      preserveScroll: true,
      onFinish: () => setDeleteItem(null),
    });
  };

  const uniquePrograms = new Set(exams.map((e) => e.program?.id).filter(Boolean)).size;
  const hasFilters = !!(programFilter || levelFilter);

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={pageTitle} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <CmsErrorBanner />

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl ltr:tracking-tight rtl:tracking-normal">{pageTitle}</h1>
            <p className="text-muted-foreground text-sm">
              {ar
                ? 'إدارة مواعيد الامتحانات النهائية للدفعات والبرامج وعرضها تلقائياً في بوابة الطلبة'
                : 'Manage final exam dates across programs and cohorts; published directly to the student portal'}
            </p>
          </div>
          <Button onClick={() => setCreateOpen(true)} className="gap-2 rounded-lg shadow-sm">
            <Plus className="h-4 w-4" />
            {ar ? 'إضافة امتحان' : 'Add exam'}
          </Button>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <div className="bg-card flex items-center gap-3.5 rounded-xl border px-4 py-3.5">
            <div className="bg-primary/10 text-primary grid h-10 w-10 shrink-0 place-items-center rounded-lg">
              <CalendarCheck2 className="h-4 w-4" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs font-medium">{ar ? 'إجمالي الامتحانات' : 'Total exams'}</p>
              <p className="font-display text-xl leading-tight font-extrabold tabular-nums">{visibleExams.length}</p>
            </div>
          </div>
          <div className="bg-card flex items-center gap-3.5 rounded-xl border px-4 py-3.5">
            <div className="bg-info/10 text-info grid h-10 w-10 shrink-0 place-items-center rounded-lg">
              <CalendarDays className="h-4 w-4" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs font-medium">{ar ? 'أيام الامتحانات' : 'Exam days'}</p>
              <p className="font-display text-xl leading-tight font-extrabold tabular-nums">{groupedByDate.length}</p>
            </div>
          </div>
          <div className="bg-card col-span-2 flex items-center gap-3.5 rounded-xl border px-4 py-3.5 lg:col-span-1">
            <div className="bg-success/10 text-success grid h-10 w-10 shrink-0 place-items-center rounded-lg">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs font-medium">{ar ? 'البرامج المشمولة' : 'Programs covered'}</p>
              <p className="font-display text-xl leading-tight font-extrabold tabular-nums">{uniquePrograms}</p>
            </div>
          </div>
        </div>

        {/* Soft Filter Bar */}
        <div className="bg-card flex flex-wrap items-center gap-2.5 rounded-xl border p-2.5">
          <select
            className="bg-muted/50 hover:bg-muted focus:ring-primary h-9 rounded-lg border-0 px-3 text-sm font-medium transition-colors outline-none focus:ring-1"
            value={programFilter}
            onChange={(e) => {
              setProgramFilter(e.target.value);
              setLevelFilter('');
            }}
          >
            <option value="">{ar ? 'كل البرامج' : 'All programs'}</option>
            {programs.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {ar ? p.name : p.name_en || p.name}
              </option>
            ))}
          </select>
          <select
            className="bg-muted/50 hover:bg-muted focus:ring-primary h-9 rounded-lg border-0 px-3 text-sm font-medium transition-colors outline-none focus:ring-1"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
          >
            <option value="">{ar ? 'كل الدفعات / الفصول' : 'All cohorts'}</option>
            {levels
              .filter((lvl) => !programFilter || String(lvl.program_id ?? '') === programFilter)
              .map((lvl) => (
                <option key={lvl.id} value={String(lvl.id)}>
                  {lvl.program?.name ? `${lvl.program.name} — ` : ''}
                  {cohortLabel(lvl)}
                </option>
              ))}
          </select>
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              className="h-9 gap-1 px-2.5 text-xs"
              onClick={() => {
                setProgramFilter('');
                setLevelFilter('');
              }}
            >
              <X className="h-3.5 w-3.5" /> {ar ? 'مسح' : 'Clear'}
            </Button>
          )}
        </div>

        {/* Grouped Exam Timeline */}
        {groupedByDate.length === 0 ? (
          <div className="bg-card flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-16 text-center">
            <div className="bg-primary/10 text-primary mb-4 grid h-12 w-12 place-items-center rounded-full">
              <CalendarCheck2 className="h-5 w-5" />
            </div>
            <p className="text-sm font-bold">{ar ? 'لا توجد امتحانات مجدولة بعد' : 'No exams scheduled yet'}</p>
            {!hasFilters && (
              <Button size="sm" className="mt-4 gap-1.5" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" /> {ar ? 'إضافة امتحان' : 'Add exam'}
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {groupedByDate.map(({ date, rows }) => (
              <section key={date} className="bg-card overflow-hidden rounded-2xl border">
                <div className="bg-muted/35 flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
                  <div className="flex items-center gap-2.5">
                    <CalendarDays className="text-primary h-4 w-4" />
                    <h2 className="font-display text-base font-bold">{formatDateHeading(date)}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <span dir="ltr" className="text-muted-foreground font-mono text-xs tabular-nums">
                      {date}
                    </span>
                    <Badge variant="outline" className="text-xs tabular-nums">
                      {rows.length}
                    </Badge>
                  </div>
                </div>
                <div className="divide-y">
                  {rows.map((exam) => (
                    <div key={exam.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {exam.subject?.code && (
                            <span dir="ltr" className="bg-primary/10 text-primary rounded-md px-2 py-0.5 font-mono text-xs font-semibold">
                              {exam.subject.code}
                            </span>
                          )}
                          <span className="font-bold">{ar ? exam.subject?.name : exam.subject?.name_en || exam.subject?.name}</span>
                          <Badge variant="secondary" className="text-[11px]">
                            {cohortLabel(exam.level)}
                          </Badge>
                        </div>
                        <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                          {exam.program && <span>{ar ? exam.program.name : exam.program.name_en || exam.program.name}</span>}
                          <span>
                            · {semesterLabel(c, exam.semester)} {exam.academic_year}
                          </span>
                          {exam.room && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3" /> {exam.room}
                            </span>
                          )}
                          {exam.teacher && <span>· {exam.teacher.name}</span>}
                          {exam.notes && <span className="italic">· {exam.notes}</span>}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span
                          dir="ltr"
                          className="bg-muted text-foreground inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-xs font-semibold tabular-nums"
                        >
                          <Clock className="h-3.5 w-3.5 opacity-70" />
                          {exam.start_time}–{exam.end_time}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive h-8 w-8 rounded-lg"
                          onClick={() => setDeleteItem(exam)}
                          title={c.common.delete}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* Add Exam Dialog */}
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display">{ar ? 'إضافة موعد امتحان نهائي' : 'Schedule Final Exam'}</DialogTitle>
              <DialogDescription>
                {ar
                  ? 'حدد المادة والدفعة والتاريخ والتوقيت ليظهر الامتحان لطلاب الدفعة.'
                  : 'Select subject, cohort, date, and time to publish the exam to students.'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={submit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="ex_prog">{ar ? 'البرنامج' : 'Program'}</Label>
                  <select
                    id="ex_prog"
                    className="bg-background mt-1 h-9 w-full rounded-lg border px-3 text-sm"
                    value={form.data.program_id}
                    onChange={(e) => {
                      form.setData((prev) => ({ ...prev, program_id: e.target.value, level_id: '' }));
                    }}
                  >
                    <option value="">{ar ? 'اختر البرنامج (اختياري)' : 'Select program (optional)'}</option>
                    {programs.map((p) => (
                      <option key={p.id} value={String(p.id)}>
                        {ar ? p.name : p.name_en || p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="ex_lvl">{ar ? 'الدفعة / الفصل' : 'Cohort / Semester'}</Label>
                  <select
                    id="ex_lvl"
                    className="bg-background mt-1 h-9 w-full rounded-lg border px-3 text-sm"
                    value={form.data.level_id}
                    onChange={(e) => form.setData('level_id', e.target.value)}
                  >
                    <option value="">{ar ? 'كل دفعات البرنامج' : 'All cohorts in program'}</option>
                    {filteredModalLevels.map((lvl) => (
                      <option key={lvl.id} value={String(lvl.id)}>
                        {lvl.program?.name ? `${lvl.program.name} — ` : ''}
                        {cohortLabel(lvl)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="ex_subject">{ar ? 'المادة' : 'Subject'}</Label>
                  <select
                    id="ex_subject"
                    required
                    className="bg-background mt-1 h-9 w-full rounded-lg border px-3 text-sm"
                    value={form.data.subject_id}
                    onChange={(e) => form.setData('subject_id', e.target.value)}
                  >
                    <option value="">{ar ? 'اختر المادة' : 'Select subject'}</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={String(s.id)}>
                        {s.code} — {ar ? s.name : s.name_en || s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="ex_date">{ar ? 'تاريخ الامتحان' : 'Exam date'}</Label>
                  <Input
                    id="ex_date"
                    type="date"
                    required
                    dir="ltr"
                    className="mt-1"
                    value={form.data.exam_date}
                    onChange={(e) => form.setData('exam_date', e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="ex_start">{ar ? 'من' : 'Start'}</Label>
                  <Input
                    id="ex_start"
                    type="time"
                    required
                    dir="ltr"
                    className="mt-1"
                    value={form.data.start_time}
                    onChange={(e) => form.setData('start_time', e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="ex_end">{ar ? 'إلى' : 'End'}</Label>
                  <Input
                    id="ex_end"
                    type="time"
                    required
                    dir="ltr"
                    className="mt-1"
                    value={form.data.end_time}
                    onChange={(e) => form.setData('end_time', e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="ex_year">{ar ? 'العام الدراسي' : 'Academic year'}</Label>
                  <Input
                    id="ex_year"
                    required
                    dir="ltr"
                    className="mt-1"
                    value={form.data.academic_year}
                    onChange={(e) => form.setData('academic_year', e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="ex_sem">{ar ? 'الفصل' : 'Semester'}</Label>
                  <select
                    id="ex_sem"
                    className="bg-background mt-1 h-9 w-full rounded-lg border px-3 text-sm"
                    value={form.data.semester}
                    onChange={(e) => form.setData('semester', e.target.value)}
                  >
                    <option value="first">{semesterLabel(c, 'first')}</option>
                    <option value="second">{semesterLabel(c, 'second')}</option>
                    <option value="summer">{semesterLabel(c, 'summer')}</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="ex_fac">{ar ? 'القاعة / المعمل' : 'Facility'}</Label>
                  <select
                    id="ex_fac"
                    className="bg-background mt-1 h-9 w-full rounded-lg border px-3 text-sm"
                    value={form.data.facility_id}
                    onChange={(e) => form.setData('facility_id', e.target.value)}
                  >
                    <option value="">{ar ? '— اختياري —' : '— Optional —'}</option>
                    {facilities.map((f) => (
                      <option key={f.id} value={String(f.id)}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="ex_teacher">{ar ? 'المراقب / الأستاذ' : 'Invigilator'}</Label>
                  <select
                    id="ex_teacher"
                    className="bg-background mt-1 h-9 w-full rounded-lg border px-3 text-sm"
                    value={form.data.teacher_id}
                    onChange={(e) => form.setData('teacher_id', e.target.value)}
                  >
                    <option value="">{ar ? '— اختياري —' : '— Optional —'}</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={String(t.id)}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <Label htmlFor="ex_notes">{ar ? 'ملاحظات (اختياري)' : 'Notes (optional)'}</Label>
                <Input id="ex_notes" className="mt-1" value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                  {c.common.cancel}
                </Button>
                <Button type="submit" disabled={form.processing} className="gap-1.5">
                  <Plus className="h-4 w-4" /> {c.common.add}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <ConfirmationDialog
          isOpen={!!deleteItem}
          onClose={() => setDeleteItem(null)}
          onConfirm={confirmDelete}
          title={ar ? 'حذف موعد الامتحان' : 'Delete exam'}
          description={
            ar
              ? `هل أنت متأكد من حذف امتحان "${deleteItem?.subject?.name ?? ''}"؟`
              : `Are you sure you want to delete the exam for "${deleteItem?.subject?.name_en || deleteItem?.subject?.name || ''}"?`
          }
        />
      </div>
    </AppLayout>
  );
}
