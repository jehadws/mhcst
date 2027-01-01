import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { cn } from '@/lib/utils';
import { BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { Award, BarChart3, Building2, Calendar, ChevronLeft, FileSpreadsheet, Trophy, UserCheck } from 'lucide-react';

export default function ReportsIndex() {
  const { c, isRTL } = useCms();

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.reports, href: '/cms/reports' }]);

  const reports = [
    {
      title: c.reports.grades.title,
      desc: c.reports.grades.desc,
      href: '/cms/reports/grades',
      icon: Award,
      tone: 'text-primary bg-primary/10',
    },
    {
      title: c.reports.attendance.title,
      desc: c.reports.attendance.desc,
      href: '/cms/reports/attendance',
      icon: Calendar,
      tone: 'text-success bg-success/10',
    },
    {
      title: c.reports.topStudents.title,
      desc: c.reports.topStudents.desc,
      href: '/cms/reports/top-students',
      icon: Trophy,
      tone: 'text-warning bg-warning/15',
    },
    {
      title: c.reports.departments.title,
      desc: c.reports.departments.subtitle,
      href: '/cms/reports/departments',
      icon: Building2,
      tone: 'text-info bg-info/10',
    },
    {
      title: c.reports.teacherPerformance.title,
      desc: c.reports.teacherPerformance.desc,
      href: '/cms/reports/teacher-performance',
      icon: UserCheck,
      tone: 'text-info bg-info/10',
    },
    {
      title: c.reports.enrollmentStats.title,
      desc: c.reports.enrollmentStats.desc,
      href: '/cms/reports/enrollment-stats',
      icon: BarChart3,
      tone: 'text-primary bg-primary/10',
    },
    {
      title: c.reports.schedule.title,
      desc: c.reports.schedule.desc,
      href: '/cms/reports/schedule',
      icon: Calendar,
      tone: 'text-success bg-success/10',
    },
    {
      title: c.reports.transcripts.title,
      desc: c.reports.transcripts.desc,
      href: '/cms/students',
      icon: FileSpreadsheet,
      tone: 'text-warning bg-warning/15',
    },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.reports.title} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl ltr:tracking-tight rtl:tracking-normal">{c.reports.title}</h1>
          <p className="text-muted-foreground text-sm">{c.reports.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {reports.map((r) => {
            const Icon = r.icon;
            return (
              <Link
                key={r.href + r.title}
                href={r.href}
                className="bg-card hover:border-primary/40 group flex flex-col justify-between gap-4 rounded-2xl border p-5 shadow-xs transition-all hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-xl', r.tone)}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <ChevronLeft
                    className={cn(
                      'text-muted-foreground group-hover:text-primary h-4 w-4 transition-transform',
                      isRTL ? 'group-hover:-translate-x-0.5' : 'rotate-180 group-hover:translate-x-0.5',
                    )}
                  />
                </div>
                <div>
                  <h2 className="text-sm leading-snug font-bold">{r.title}</h2>
                  <p className="text-muted-foreground mt-1.5 text-xs leading-relaxed">{r.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
