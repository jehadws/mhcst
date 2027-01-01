import ConfirmationDialog from '@/components/confirmation-dialog';
import { Button } from '@/components/ui/button';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs, dayLabel } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsLevel, CmsSchedule, CmsTeacher } from '@/types/cms';
import { Head, Link, router } from '@inertiajs/react';
import { Calendar, Edit, Eye, Plus, Printer, Trash2, X } from 'lucide-react';
import { useState } from 'react';

const DAY_KEYS = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday'] as const;

interface ScheduleFilters {
  level_id?: string;
  teacher_id?: string;
  day?: string;
}

export default function SchedulesIndex({
  schedules,
  levels = [],
  teachers = [],
  filters = {},
}: {
  schedules: CmsSchedule[];
  levels?: CmsLevel[];
  teachers?: CmsTeacher[];
  filters?: ScheduleFilters;
}) {
  const { c, canManage, locale } = useCms();
  const ar = locale === 'ar';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.schedules, href: '/cms/schedules' }]);

  const [deleteItem, setDeleteItem] = useState<CmsSchedule | null>(null);

  const applyFilter = (key: keyof ScheduleFilters, value: string) => {
    router.get('/cms/schedules', { ...filters, [key]: value || undefined }, { preserveState: true, preserveScroll: true });
  };

  const hasFilters = !!(filters.level_id || filters.teacher_id || filters.day);
  const visibleDays = filters.day ? DAY_KEYS.filter((d) => d === filters.day) : DAY_KEYS;

  const formatTime = (time?: string | null) => (time ? time.slice(0, 5) : '—');

  const handleDelete = () => {
    if (!deleteItem) return;
    router.delete(`/cms/schedules/${deleteItem.id}`, {
      onSuccess: () => setDeleteItem(null),
    });
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.schedules.title} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl">{c.schedules.title}</h1>
            <p className="text-muted-foreground text-sm">{c.schedules.subtitle}</p>
          </div>
          {canManage && (
            <Button asChild className="gap-2">
              <Link href="/cms/schedules/create">
                <Plus className="h-4 w-4" /> {c.schedules.add}
              </Link>
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className="bg-background rounded-lg border px-3 py-2 text-sm"
            value={filters.level_id ?? ''}
            onChange={(e) => applyFilter('level_id', e.target.value)}
          >
            <option value="">{c.students.allLevels}</option>
            {levels.map((lvl) => (
              <option key={lvl.id} value={lvl.id}>
                {c.students.levelOption
                  .replace('{department}', lvl.department?.name ?? '—')
                  .replace('{year}', String(lvl.year))
                  .replace('{section}', lvl.section)}
              </option>
            ))}
          </select>

          <select
            className="bg-background rounded-lg border px-3 py-2 text-sm"
            value={filters.teacher_id ?? ''}
            onChange={(e) => applyFilter('teacher_id', e.target.value)}
          >
            <option value="">{ar ? 'كل الأساتذة' : 'All teachers'}</option>
            {teachers.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>
                {teacher.name}
              </option>
            ))}
          </select>

          <select
            className="bg-background rounded-lg border px-3 py-2 text-sm"
            value={filters.day ?? ''}
            onChange={(e) => applyFilter('day', e.target.value)}
          >
            <option value="">{ar ? 'كل الأيام' : 'All days'}</option>
            {DAY_KEYS.map((dayKey) => (
              <option key={dayKey} value={dayKey}>
                {dayLabel(c, dayKey)}
              </option>
            ))}
          </select>

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={() => router.get('/cms/schedules', {}, { preserveState: true })} className="gap-1">
              <X className="h-3.5 w-3.5" /> {ar ? 'مسح' : 'Clear'}
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleDays.map((dayKey) => {
            const daySchedules = schedules.filter((s) => s.day === dayKey);
            const dayName = dayLabel(c, dayKey);

            return (
              <div key={dayKey} className="bg-card flex flex-col gap-3 rounded-xl border p-4 shadow-sm">
                <div className="flex items-center justify-between border-b pb-2 text-base font-bold">
                  <span className="flex items-center gap-2">
                    <Calendar className="text-primary h-4 w-4" /> {dayName}
                  </span>
                  <span className="text-muted-foreground text-xs font-normal">
                    {c.schedules.lecturesCount.replace('{count}', String(daySchedules.length))}
                  </span>
                </div>

                {daySchedules.length === 0 ? (
                  <p className="text-muted-foreground py-6 text-center text-xs">{c.schedules.noLectures}</p>
                ) : (
                  daySchedules.map((s) => (
                    <div key={s.id} className="bg-muted/40 hover:border-primary/40 flex flex-col rounded-xl border p-3 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`/cms/schedules/${s.id}`} className="text-primary text-sm leading-snug font-bold hover:underline">
                          {s.subject?.name}
                        </Link>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <Link
                            href={`/cms/schedules/${s.id}`}
                            title={ar ? 'عرض التفاصيل' : 'Details'}
                            className="text-muted-foreground hover:text-primary rounded p-1"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Link>
                          <a
                            href={`/cms/schedules/${s.id}/roster`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={ar ? 'طباعة كشف الطلاب' : 'Print class roster'}
                            className="text-muted-foreground hover:text-primary rounded p-1"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </a>
                          {canManage && (
                            <>
                              <Link
                                href={`/cms/schedules/${s.id}/edit`}
                                title={c.common.edit}
                                className="text-muted-foreground hover:text-primary rounded p-1"
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => setDeleteItem(s)}
                                title={c.common.delete}
                                className="text-muted-foreground hover:text-destructive rounded p-1"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="text-muted-foreground mt-1.5 text-xs">
                        {c.schedules.teacherLabel.replace('{name}', s.teacher?.name ?? c.schedules.teacherTba)}
                      </div>
                      <div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                        <span>
                          {c.schedules.sectionLabel
                            .replace('{department}', s.level?.department?.name ?? '')
                            .replace('{year}', String(s.level?.year ?? ''))
                            .replace('{section}', String(s.level?.section ?? ''))}
                        </span>
                        {s.levels && s.levels.length > 0 && (
                          <span className="bg-primary/10 text-primary rounded-full px-2 py-0.5 text-[11px] font-semibold">
                            +{s.levels.length} {ar ? 'مشتركة' : 'shared'}
                          </span>
                        )}
                      </div>
                      <div className="mt-2.5 flex items-center justify-between border-t pt-2 text-xs">
                        <span className="text-foreground font-semibold tabular-nums" dir="ltr">
                          {formatTime(s.start_time)} – {formatTime(s.end_time)}
                        </span>
                        <span className="bg-background text-muted-foreground rounded-full border px-2 py-0.5 font-medium">
                          {c.schedules.roomLabel.replace('{room}', s.facility?.name || s.room || '—')}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>

        <ConfirmationDialog
          isOpen={!!deleteItem}
          onClose={() => setDeleteItem(null)}
          onConfirm={handleDelete}
          title={c.schedules.deleteTitle}
          description={c.schedules.deleteDescription}
        />
      </div>
    </AppLayout>
  );
}
