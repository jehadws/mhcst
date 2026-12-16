import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsEnrollment, CmsStudent, CmsSubject } from '@/types/cms';
import { Head, router } from '@inertiajs/react';

export default function GradeReport({
  enrollments,
  students,
  subjects,
  filters,
}: {
  enrollments: CmsEnrollment[];
  students: CmsStudent[];
  subjects: CmsSubject[];
  filters: Partial<{ student_id: string | null; subject_id: string | null }>;
}) {
  const { c } = useCms();

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [
    { label: c.nav.reports, href: '/cms/reports' },
    { label: c.reports.grades.pageTitle, href: '/cms/reports/grades' },
  ]);

  const filterChange = (key: string, val: string) => {
    router.get('/cms/reports/grades', { ...filters, [key]: val }, { preserveState: true });
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.reports.grades.pageTitle} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl">{c.reports.grades.pageTitle}</h1>
            <p className="text-muted-foreground text-sm">{c.reports.grades.pageSubtitle}</p>
          </div>
        </div>

        <div className="bg-card flex flex-wrap gap-4 rounded-xl border p-4">
          <div>
            <label className="text-muted-foreground mb-1 block text-xs font-semibold">{c.reports.grades.filterBySubject}</label>
            <select
              className="bg-background min-w-[200px] rounded-lg border p-2.5 text-sm"
              value={filters.subject_id || ''}
              onChange={(e) => filterChange('subject_id', e.target.value)}
            >
              <option value="">{c.common.allSubjects}</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-muted-foreground mb-1 block text-xs font-semibold">{c.reports.grades.filterByStudent}</label>
            <select
              className="bg-background min-w-[200px] rounded-lg border p-2.5 text-sm"
              value={filters.student_id || ''}
              onChange={(e) => filterChange('student_id', e.target.value)}
            >
              <option value="">{c.common.allStudents}</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.student_no})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="bg-card overflow-x-auto rounded-xl border shadow-sm">
          <table className="w-full text-start text-sm">
            <thead className="bg-muted text-muted-foreground border-b">
              <tr>
                <th className="p-4 text-start font-semibold">{c.gradesPage.studentName}</th>
                <th className="p-4 text-start font-semibold">{c.gradesPage.studentNo}</th>
                <th className="p-4 text-start font-semibold">{c.enrollments.subject}</th>
                <th className="p-4 text-center font-semibold">{c.reports.grades.midterm}</th>
                <th className="p-4 text-center font-semibold">{c.reports.grades.final}</th>
                <th className="p-4 text-center font-semibold">{c.reports.grades.total}</th>
                <th className="p-4 text-center font-semibold">{c.reports.grades.letterGrade}</th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {enrollments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-muted-foreground px-6 py-10 text-center">
                    {c.reports.grades.empty}
                  </td>
                </tr>
              ) : (
                enrollments.map((enr) => (
                  <tr key={enr.id} className="hover:bg-muted/50">
                    <td className="p-4 font-semibold">{enr.student?.name}</td>
                    <td className="p-4 text-xs tabular-nums">{enr.student?.student_no}</td>
                    <td className="p-4">{enr.subject?.name}</td>
                    <td className="p-4 text-center">{enr.grade?.midterm ?? '—'}</td>
                    <td className="p-4 text-center">{enr.grade?.final ?? '—'}</td>
                    <td className="p-4 text-center font-bold tabular-nums">{enr.grade?.total ?? '—'}</td>
                    <td className="p-4 text-center font-bold">{enr.grade?.grade_letter ?? '—'}</td>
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
