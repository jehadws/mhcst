import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import { BarChart3 } from 'lucide-react';

interface DepartmentStat {
  id: number;
  name: string;
  active_students: number;
  active_enrollments: number;
  dropped_enrollments: number;
  completed_enrollments: number;
}

export default function EnrollmentStatsReport({
  departments,
  monthly,
}: {
  departments: DepartmentStat[];
  monthly: Array<{ month: string; total: number }>;
}) {
  const { c } = useCms();
  const r = c.reports.enrollmentStats;

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [
    { label: c.nav.reports, href: '/cms/reports' },
    { label: r.pageTitle, href: '/cms/reports/enrollment-stats' },
  ]);

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={r.pageTitle} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <div className="flex flex-col gap-2">
          <h1 className="font-display flex items-center gap-2 text-2xl leading-snug font-extrabold sm:text-3xl">
            <BarChart3 className="text-primary h-6 w-6" /> {r.pageTitle}
          </h1>
          <p className="text-muted-foreground text-sm">{r.pageSubtitle}</p>
        </div>

        <div className="bg-card overflow-x-auto rounded-xl border shadow-sm">
          <table className="w-full text-start text-sm">
            <thead className="bg-muted text-muted-foreground border-b">
              <tr>
                <th className="p-4 text-start font-semibold">{c.common.department}</th>
                <th className="p-4 text-center font-semibold">{r.activeStudents}</th>
                <th className="p-4 text-center font-semibold">{r.activeEnrollments}</th>
                <th className="p-4 text-center font-semibold">{r.dropped}</th>
                <th className="p-4 text-center font-semibold">{r.completed}</th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {departments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-muted-foreground px-6 py-10 text-center">
                    {r.empty}
                  </td>
                </tr>
              ) : (
                departments.map((dept) => (
                  <tr key={dept.id} className="hover:bg-muted/50">
                    <td className="p-4 font-semibold">{dept.name}</td>
                    <td className="p-4 text-center">{dept.active_students}</td>
                    <td className="p-4 text-center">{dept.active_enrollments}</td>
                    <td className="p-4 text-center">{dept.dropped_enrollments}</td>
                    <td className="p-4 text-center">{dept.completed_enrollments}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {monthly.length > 0 && (
          <div className="bg-card rounded-xl border p-6 shadow-sm">
            <h2 className="font-display mb-4 text-2xl leading-snug font-extrabold">{r.monthlyTrend}</h2>
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-4">
              {monthly.map((row) => (
                <div key={row.month} className="rounded-xl border p-3 text-center">
                  <div className="text-muted-foreground text-xs">{row.month}</div>
                  <div className="font-display text-lg leading-tight font-extrabold tabular-nums">{row.total}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
