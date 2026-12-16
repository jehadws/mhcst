import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsStudent } from '@/types/cms';
import { Head } from '@inertiajs/react';
import { Trophy } from 'lucide-react';

interface TopStudentRow extends CmsStudent {
  gpa_average?: number | null;
}

export default function TopStudentsReport({ topStudents }: { topStudents: TopStudentRow[] }) {
  const { c } = useCms();

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [
    { label: c.nav.reports, href: '/cms/reports' },
    { label: c.reports.topStudents.pageTitle, href: '/cms/reports/top-students' },
  ]);

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.reports.topStudents.pageTitle} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-2">
            <h1 className="font-display flex items-center gap-2 text-2xl leading-snug font-extrabold sm:text-3xl">
              <Trophy className="text-warning h-6 w-6" /> {c.reports.topStudents.pageTitle}
            </h1>
            <p className="text-muted-foreground text-sm">{c.reports.topStudents.pageSubtitle}</p>
          </div>
        </div>

        <div className="bg-card overflow-x-auto rounded-xl border shadow-sm">
          <table className="w-full text-start text-sm">
            <thead className="bg-muted text-muted-foreground border-b">
              <tr>
                <th className="w-16 p-4 text-center font-semibold">{c.reports.topStudents.rank}</th>
                <th className="p-4 text-start font-semibold">{c.reports.topStudents.studentName}</th>
                <th className="p-4 text-start font-semibold">{c.reports.topStudents.studentNo}</th>
                <th className="p-4 text-start font-semibold">{c.reports.topStudents.departmentSection}</th>
                <th className="p-4 text-center font-semibold">{c.reports.topStudents.gpa}</th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {topStudents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-muted-foreground px-6 py-10 text-center">
                    {c.reports.topStudents.empty}
                  </td>
                </tr>
              ) : (
                topStudents.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-muted/50">
                    <td className="p-4 text-center font-bold">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                          idx === 0 ? 'bg-warning text-warning-foreground' : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    </td>
                    <td className="p-4 text-base font-bold">{s.name}</td>
                    <td className="text-muted-foreground p-4 text-xs tabular-nums">{s.student_no}</td>
                    <td className="p-4">
                      {s.level?.department?.name} (
                      {c.students.yearSection.replace('{year}', String(s.level?.year ?? '')).replace('{section}', String(s.level?.section ?? ''))})
                    </td>
                    <td className="p-4 text-center text-base font-bold tabular-nums">{s.gpa_average}%</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
