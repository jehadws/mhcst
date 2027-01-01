import { Button } from '@/components/ui/button';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs, dayLabel, semesterLabel } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsSchedule } from '@/types/cms';
import { Head, Link } from '@inertiajs/react';
import { Edit, Printer } from 'lucide-react';

export default function ScheduleShow({ schedule }: { schedule: CmsSchedule }) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [
    { label: c.nav.schedules, href: '/cms/schedules' },
    { label: schedule.subject?.name ?? c.schedules.showDetails, href: `/cms/schedules/${schedule.id}` },
  ]);

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.schedules.showTitle.replace('{subject}', schedule.subject?.name ?? '')} />
      <div className="space-y-6 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl">{schedule.subject?.name}</h1>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" className="gap-2">
              <a href={`/cms/schedules/${schedule.id}/roster`} target="_blank" rel="noopener noreferrer">
                <Printer className="h-4 w-4" /> {c.schedules.printRoster}
              </a>
            </Button>
            <Button asChild variant="outline" className="gap-2">
              <Link href={`/cms/schedules/${schedule.id}/edit`}>
                <Edit className="h-4 w-4" /> {c.common.edit}
              </Link>
            </Button>
          </div>
        </div>

        <dl className="bg-card divide-y rounded-xl border text-sm">
          <div className="flex justify-between p-4">
            <dt className="text-muted-foreground">{c.common.subject}</dt>
            <dd className="font-semibold">
              {schedule.subject?.name} ({schedule.subject?.code})
            </dd>
          </div>
          <div className="flex justify-between p-4">
            <dt className="text-muted-foreground">{c.common.teacher}</dt>
            <dd className="font-semibold">{schedule.teacher?.name ?? c.schedules.teacherTba}</dd>
          </div>
          <div className="flex justify-between p-4">
            <dt className="text-muted-foreground">{c.common.section}</dt>
            <dd className="font-semibold">
              {schedule.level?.department?.name} — {c.levels.yearLabel.replace('{year}', String(schedule.level?.year ?? ''))} /{' '}
              {schedule.level?.section}
            </dd>
          </div>
          {schedule.levels && schedule.levels.length > 0 && (
            <div className="flex justify-between gap-4 p-4">
              <dt className="text-muted-foreground">{ar ? 'دفعات مشتركة إضافية' : 'Shared cohorts'}</dt>
              <dd className="flex flex-wrap justify-end gap-1.5 font-semibold">
                {schedule.levels.map((lvl) => (
                  <span key={lvl.id} className="bg-primary/10 text-primary rounded-full px-2.5 py-0.5 text-xs">
                    {lvl.department?.name} — {c.levels.yearLabel.replace('{year}', String(lvl.year))} / {lvl.section}
                  </span>
                ))}
              </dd>
            </div>
          )}
          <div className="flex justify-between p-4">
            <dt className="text-muted-foreground">{c.common.day}</dt>
            <dd className="font-semibold">{dayLabel(c, schedule.day)}</dd>
          </div>
          <div className="flex justify-between p-4">
            <dt className="text-muted-foreground">{c.common.time}</dt>
            <dd className="font-semibold">
              {schedule.start_time} — {schedule.end_time}
            </dd>
          </div>
          <div className="flex justify-between p-4">
            <dt className="text-muted-foreground">{c.common.room}</dt>
            <dd className="font-semibold">{schedule.room || '—'}</dd>
          </div>
          <div className="flex justify-between p-4">
            <dt className="text-muted-foreground">{c.schedules.yearSemester}</dt>
            <dd className="font-semibold">
              {schedule.academic_year} — {semesterLabel(c, schedule.semester)}
            </dd>
          </div>
        </dl>
      </div>
    </AppLayout>
  );
}
