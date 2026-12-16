import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsEnrollment, CmsSubject } from '@/types/cms';
import { Head, router } from '@inertiajs/react';

export default function AttendanceReport({
  enrollments,
  subjects,
  filters,
}: {
  enrollments: CmsEnrollment[];
  subjects: CmsSubject[];
  filters: Partial<{ subject_id: string | null }>;
}) {
  const { c } = useCms();

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [
    { label: c.nav.reports, href: '/cms/reports' },
    { label: c.reports.attendance.pageTitle, href: '/cms/reports/attendance' },
  ]);

  const filterChange = (val: string) => {
    router.get('/cms/reports/attendance', { subject_id: val }, { preserveState: true });
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.reports.attendance.pageTitle} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl">{c.reports.attendance.pageTitle}</h1>
            <p className="text-muted-foreground text-sm">{c.reports.attendance.pageSubtitle}</p>
          </div>
        </div>

        <div className="bg-card flex items-center gap-4 rounded-xl border p-4">
          <label className="text-muted-foreground text-xs font-semibold">{c.reports.attendance.selectSubject}</label>
          <select
            className="bg-background min-w-[250px] rounded-lg border p-2.5 text-sm"
            value={filters.subject_id || ''}
            onChange={(e) => filterChange(e.target.value)}
          >
            <option value="">{c.common.allSubjects}</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>

        <div className="bg-card overflow-x-auto rounded-xl border shadow-sm">
          <table className="w-full text-start text-sm">
            <thead className="bg-muted text-muted-foreground border-b">
              <tr>
                <th className="p-4 text-start font-semibold">{c.attendance.studentName}</th>
                <th className="p-4 text-start font-semibold">{c.common.subject}</th>
                <th className="p-4 text-center font-semibold">{c.reports.attendance.presentDays}</th>
                <th className="p-4 text-center font-semibold">{c.reports.attendance.absentDays}</th>
                <th className="p-4 text-center font-semibold">{c.reports.attendance.attendanceRate}</th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {enrollments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-muted-foreground px-6 py-10 text-center">
                    {c.reports.attendance.empty}
                  </td>
                </tr>
              ) : (
                enrollments.map((enr) => {
                  const records = enr.attendance || [];
                  const total = records.length;
                  const present = records.filter((r) => r.status === 'present').length;
                  const absent = records.filter((r) => r.status === 'absent').length;
                  const rate = total > 0 ? Math.round((present / total) * 100) : 100;

                  return (
                    <tr key={enr.id} className="hover:bg-muted/50">
                      <td className="p-4 font-semibold">{enr.student?.name}</td>
                      <td className="p-4">{enr.subject?.name}</td>
                      <td className="text-success p-4 text-center font-semibold tabular-nums">
                        {present} {c.reports.attendance.daysUnit}
                      </td>
                      <td className="text-destructive p-4 text-center font-semibold tabular-nums">
                        {absent} {c.reports.attendance.daysUnit}
                      </td>
                      <td className="p-4 text-center font-bold tabular-nums">{rate}%</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
