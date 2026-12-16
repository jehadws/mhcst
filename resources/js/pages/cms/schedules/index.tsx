import ConfirmationDialog from '@/components/confirmation-dialog';
import { Button } from '@/components/ui/button';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs, dayLabel } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsSchedule } from '@/types/cms';
import { Head, Link, router } from '@inertiajs/react';
import { Calendar, Edit, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

const DAY_KEYS = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday'] as const;

export default function SchedulesIndex({ schedules }: { schedules: CmsSchedule[] }) {
  const { c, canManage } = useCms();

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.schedules, href: '/cms/schedules' }]);

  const [deleteItem, setDeleteItem] = useState<CmsSchedule | null>(null);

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

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {DAY_KEYS.map((dayKey) => {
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
                    <div key={s.id} className="bg-muted/50 group relative rounded-xl border p-3">
                      {canManage && (
                        <div className="absolute end-2 top-2 flex gap-1 opacity-0 transition group-hover:opacity-100">
                          <Link href={`/cms/schedules/${s.id}/edit`} className="text-muted-foreground hover:text-primary p-1">
                            <Edit className="h-3.5 w-3.5" />
                          </Link>
                          <button onClick={() => setDeleteItem(s)} className="text-muted-foreground hover:text-destructive p-1">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                      <div className="text-primary text-sm font-bold">{s.subject?.name}</div>
                      <div className="text-muted-foreground mt-1 text-xs">
                        {c.schedules.teacherLabel.replace('{name}', s.teacher?.name ?? c.schedules.teacherTba)}
                      </div>
                      <div className="text-muted-foreground mt-1 text-xs">
                        {c.schedules.sectionLabel
                          .replace('{department}', s.level?.department?.name ?? '')
                          .replace('{year}', String(s.level?.year ?? ''))
                          .replace('{section}', String(s.level?.section ?? ''))}
                      </div>
                      <div className="mt-2 flex items-center justify-between border-t pt-2 text-xs">
                        <span className="text-foreground font-semibold">
                          {s.start_time} - {s.end_time}
                        </span>
                        <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 font-medium">
                          {c.schedules.roomLabel.replace('{room}', s.room || '—')}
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
