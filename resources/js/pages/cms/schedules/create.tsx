import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs, dayLabel, semesterLabel, sessionTypeLabel } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsFacility, CmsLevel, CmsSubject, CmsTeacher } from '@/types/cms';
import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';

const DAY_KEYS = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday'] as const;

export default function ScheduleCreate({
  subjects,
  teachers,
  levels,
  facilities = [],
  activeTerm,
}: {
  subjects: CmsSubject[];
  teachers: CmsTeacher[];
  levels: CmsLevel[];
  facilities?: CmsFacility[];
  activeTerm?: { academic_year?: string | null; semester?: string | null };
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';
  const [overrideTerm, setOverrideTerm] = useState(false);

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [
    { label: c.nav.schedules, href: '/cms/schedules' },
    { label: c.schedules.addTitle, href: '/cms/schedules/create' },
  ]);

  const { data, setData, post, processing, errors } = useForm({
    subject_id: subjects[0]?.id ? String(subjects[0].id) : '',
    teacher_id: '',
    level_id: levels[0]?.id ? String(levels[0].id) : '',
    shared_level_ids: [] as number[],
    facility_id: '',
    day: 'saturday',
    start_time: '09:00',
    end_time: '10:30',
    room: '',
    type: 'lecture',
    academic_year: activeTerm?.academic_year || '2026-2027',
    semester: activeTerm?.semester || 'first',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post('/cms/schedules');
  };

  const levelOptionLabel = (lvl: CmsLevel) =>
    c.students.levelOption
      .replace('{department}', lvl.department?.name ?? '')
      .replace('{year}', String(lvl.year))
      .replace('{section}', lvl.section);

  const toggleSharedLevel = (id: number) => {
    setData(
      'shared_level_ids',
      data.shared_level_ids.includes(id) ? data.shared_level_ids.filter((item) => item !== id) : [...data.shared_level_ids, id],
    );
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.schedules.addTitle} />
      <div className="p-4 sm:p-6">
        <h1 className="font-display mb-6 text-3xl leading-snug font-extrabold">{c.schedules.addHeading}</h1>

        {errors.conflict && (
          <div className="bg-destructive/10 border-destructive/20 text-destructive mb-6 rounded-xl border p-4 text-sm font-semibold">
            {c.schedules.conflictWarning.replace('{message}', errors.conflict)}
          </div>
        )}

        <form onSubmit={submit} className="bg-card space-y-5 rounded-xl border p-4 sm:p-6">
          <div>
            <Label htmlFor="subject_id">{c.schedules.subject}</Label>
            <select
              id="subject_id"
              className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
              value={data.subject_id}
              onChange={(e) => setData('subject_id', e.target.value)}
            >
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name} ({sub.code})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="teacher_id">{c.schedules.teacher}</Label>
              <select
                id="teacher_id"
                className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
                value={data.teacher_id}
                onChange={(e) => setData('teacher_id', e.target.value)}
              >
                <option value="">— {c.common.unassigned} —</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="level_id">{c.schedules.targetSection}</Label>
              <select
                id="level_id"
                className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
                value={data.level_id}
                onChange={(e) => {
                  const nextPrimary = e.target.value;
                  setData((prev) => ({
                    ...prev,
                    level_id: nextPrimary,
                    shared_level_ids: prev.shared_level_ids.filter((id) => String(id) !== nextPrimary),
                  }));
                }}
              >
                {levels.map((lvl) => (
                  <option key={lvl.id} value={lvl.id}>
                    {levelOptionLabel(lvl)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border p-4">
            <div>
              <Label className="text-sm font-bold">{ar ? 'دفعات مشتركة إضافية (محاضرة موحدة)' : 'Additional shared cohorts (optional)'}</Label>
              <p className="text-muted-foreground text-xs">
                {ar
                  ? 'اختر الدفعات الأخرى التي تحضر نفس المحاضرة (مثل المواد العامة المشتركة: لغة إنجليزية، عربية، إحصاء، رياضة).'
                  : 'Select extra cohorts attending this same lecture (e.g., shared general courses).'}
              </p>
            </div>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {levels
                .filter((lvl) => String(lvl.id) !== data.level_id)
                .map((lvl) => (
                  <label key={lvl.id} className="hover:bg-muted/60 flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm">
                    <Checkbox checked={data.shared_level_ids.includes(lvl.id)} onCheckedChange={() => toggleSharedLevel(lvl.id)} />
                    <span className="truncate">
                      {lvl.program?.name ? `${lvl.program.name} — ` : ''}
                      {levelOptionLabel(lvl)}
                    </span>
                  </label>
                ))}
            </div>
            {errors.shared_level_ids && <p className="text-destructive text-xs font-medium">{errors.shared_level_ids}</p>}
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="day">{c.common.day}</Label>
              <select
                id="day"
                className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
                value={data.day}
                onChange={(e) => setData('day', e.target.value as typeof data.day)}
              >
                {DAY_KEYS.map((dayKey) => (
                  <option key={dayKey} value={dayKey}>
                    {dayLabel(c, dayKey)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="start_time">{c.schedules.startTime}</Label>
              <Input id="start_time" type="time" value={data.start_time} onChange={(e) => setData('start_time', e.target.value)} />
            </div>

            <div>
              <Label htmlFor="end_time">{c.schedules.endTime}</Label>
              <Input id="end_time" type="time" value={data.end_time} onChange={(e) => setData('end_time', e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="facility_id">{ar ? 'القاعة / المعمل' : 'Facility / Lab'}</Label>
              <select
                id="facility_id"
                className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
                value={data.facility_id}
                onChange={(e) => setData('facility_id', e.target.value)}
              >
                <option value="">{ar ? '— غير محدد بعد —' : '— TBA / Not listed —'}</option>
                {facilities.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="room">{ar ? 'ملاحظة مكان (اختياري)' : 'Room note (fallback)'}</Label>
              <Input
                id="room"
                value={data.room}
                onChange={(e) => setData('room', e.target.value)}
                placeholder={ar ? 'تُحدد لاحقاً' : 'Only if facility is not listed'}
              />
            </div>

            <div>
              <Label htmlFor="type">{c.schedules.sessionType}</Label>
              <select
                id="type"
                className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
                value={data.type}
                onChange={(e) => setData('type', e.target.value as typeof data.type)}
              >
                <option value="lecture">{sessionTypeLabel(c, 'lecture')}</option>
                <option value="lab">{sessionTypeLabel(c, 'lab')}</option>
                <option value="seminar">{sessionTypeLabel(c, 'seminar')}</option>
              </select>
            </div>
          </div>

          <div className="bg-muted/40 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-sm">
            <span>
              {ar ? 'الفصل الدراسي النشط: ' : 'Active term: '}
              <strong dir="ltr">{data.academic_year}</strong> · <strong>{semesterLabel(c, data.semester)}</strong>
            </span>
            <button type="button" onClick={() => setOverrideTerm((prev) => !prev)} className="text-primary text-xs font-semibold hover:underline">
              {overrideTerm ? (ar ? 'إخفاء تعديل الفصل' : 'Hide term override') : ar ? 'تغيير الفصل يدوياً' : 'Override term'}
            </button>
          </div>

          {overrideTerm && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="academic_year">{c.enrollments.academicYear}</Label>
                <Input id="academic_year" dir="ltr" value={data.academic_year} onChange={(e) => setData('academic_year', e.target.value)} />
              </div>
              <div>
                <Label htmlFor="semester">{c.enrollments.semester}</Label>
                <select
                  id="semester"
                  className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
                  value={data.semester}
                  onChange={(e) => setData('semester', e.target.value as typeof data.semester)}
                >
                  <option value="first">{semesterLabel(c, 'first')}</option>
                  <option value="second">{semesterLabel(c, 'second')}</option>
                  <option value="summer">{semesterLabel(c, 'summer')}</option>
                </select>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 pt-4">
            <Button type="submit" disabled={processing}>
              {c.schedules.saveSession}
            </Button>
            <Button variant="outline" asChild>
              <Link href="/cms/schedules">{c.common.cancel}</Link>
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
