import AcademicFlowBar from '@/components/cms/academic-flow-bar';
import CmsErrorBanner from '@/components/cms/cms-error-banner';
import CmsPagination from '@/components/cms/cms-pagination';
import ConfirmationDialog from '@/components/confirmation-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs, semesterLabel } from '@/lib/cms-helpers';
import { BreadcrumbItem, PaginatedData } from '@/types';
import { CmsDepartment, CmsSubject } from '@/types/cms';
import { Head, Link, router } from '@inertiajs/react';
import { Edit, Plus, Search, Trash2 } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

interface Filters {
  search?: string;
  department_id?: string;
  semester?: string;
}

export default function SubjectsIndex({
  subjects,
  departments,
  filters,
}: {
  subjects: PaginatedData<CmsSubject>;
  departments: CmsDepartment[];
  filters: Filters;
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.subjects, href: '/cms/subjects' }]);

  const [deleteItem, setDeleteItem] = useState<CmsSubject | null>(null);

  const applyFilter = (key: string, value: string) => {
    router.get('/cms/subjects', { ...filters, [key]: value || undefined }, { preserveState: true });
  };

  const search: FormEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    router.get('/cms/subjects', { ...filters, search: (e.target as HTMLFormElement).search.value });
  };

  const handleDelete = () => {
    if (!deleteItem) return;
    router.delete(`/cms/subjects/${deleteItem.id}`, {
      onFinish: () => setDeleteItem(null),
    });
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.nav.subjects} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <CmsErrorBanner />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl">{c.subjects.title}</h1>
            <p className="text-muted-foreground text-sm">{c.subjects.subtitle}</p>
          </div>
          <Button asChild className="gap-2">
            <Link href="/cms/subjects/create">
              <Plus className="h-4 w-4" /> {c.subjects.add}
            </Link>
          </Button>
        </div>

        <AcademicFlowBar current="subjects" />

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={search} className="relative w-full sm:w-72">
            <Search className="text-muted-foreground absolute start-3 top-1/2 size-4 -translate-y-1/2" />
            <Input name="search" defaultValue={filters.search} placeholder={c.subjects.search} className="ps-9" />
          </form>
          <select
            className="bg-background rounded-lg border px-3 py-2 text-sm"
            value={filters.department_id ?? ''}
            onChange={(e) => applyFilter('department_id', e.target.value)}
          >
            <option value="">{c.subjects.allDepartments}</option>
            <option value="shared">{ar ? 'مواد عامة / مشتركة' : 'Shared (all departments)'}</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
          <select
            className="bg-background rounded-lg border px-3 py-2 text-sm"
            value={filters.semester ?? ''}
            onChange={(e) => applyFilter('semester', e.target.value)}
          >
            <option value="">{c.subjects.allSemesters}</option>
            {Object.entries(c.labels.semesters).map(([semester, label]) => (
              <option key={semester} value={semester}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="bg-card overflow-x-auto rounded-xl border shadow-sm">
          <table className="w-full text-start text-sm">
            <thead className="bg-muted text-muted-foreground border-b">
              <tr>
                <th className="p-4 text-start font-semibold">{c.subjects.code}</th>
                <th className="p-4 text-start font-semibold">{c.subjects.name}</th>
                <th className="p-4 text-start font-semibold">{c.common.department}</th>
                <th className="p-4 text-start font-semibold">{c.nav.programs}</th>
                <th className="p-4 text-start font-semibold">{c.subjects.credits}</th>
                <th className="p-4 text-start font-semibold">{c.subjects.semester}</th>
                <th className="p-4 text-start font-semibold">{c.nav.enrollments}</th>
                <th className="p-4 text-start font-semibold">{c.subjects.hasLab}</th>
                <th className="p-4 text-end font-semibold">{c.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {subjects.data.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-muted-foreground px-6 py-10 text-center">
                    {c.subjects.empty}
                  </td>
                </tr>
              ) : (
                subjects.data.map((subj) => (
                  <tr key={subj.id} className="hover:bg-muted/50">
                    <td className="p-4 font-bold tabular-nums" dir="ltr">
                      {subj.code}
                    </td>
                    <td className="p-4 font-semibold">
                      <div>{subj.name}</div>
                      {subj.name_en && (
                        <div className="text-muted-foreground text-xs font-normal" dir="ltr">
                          {subj.name_en}
                        </div>
                      )}
                      {subj.prerequisites && subj.prerequisites.length > 0 && (
                        <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px] font-normal">
                          <span className="text-muted-foreground">{ar ? 'متطلب:' : 'Prereq:'}</span>
                          {subj.prerequisites.map((pre) => (
                            <span key={pre.id} dir="ltr" className="bg-warning/15 text-warning rounded px-1.5 py-0.5 font-mono font-semibold">
                              {pre.code}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-xs font-medium">
                      {subj.department ? (
                        <Link href={`/cms/programs?department_id=${subj.department.id}`} className="text-primary hover:underline">
                          {ar ? subj.department.name : subj.department.name_en || subj.department.name}
                        </Link>
                      ) : (
                        <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5">{ar ? 'عامة' : 'Shared'}</span>
                      )}
                    </td>
                    <td className="p-4">
                      {subj.programs && subj.programs.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {subj.programs.map((program) => (
                            <Link
                              key={program.id}
                              href={`/cms/programs/${program.id}?tab=plan`}
                              className="bg-primary/10 text-primary hover:bg-primary/20 rounded-full px-2 py-0.5 text-xs font-medium transition-colors"
                            >
                              {ar ? program.name : program.name_en || program.name}
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-xs">{ar ? 'غير مضافة لخطة' : 'Not in plan'}</span>
                      )}
                    </td>
                    <td className="p-4 tabular-nums">
                      {subj.credits} {c.subjects.creditsUnit}
                    </td>
                    <td className="p-4">{semesterLabel(c, subj.semester)}</td>
                    <td className="p-4">
                      <Link
                        href={`/cms/enrollments?subject_id=${subj.id}`}
                        className="bg-muted hover:bg-primary/10 hover:text-primary inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums transition-colors"
                      >
                        {subj.enrollments_count ?? 0}
                      </Link>
                    </td>
                    <td className="p-4">
                      {subj.has_lab ? (
                        <span className="bg-info/10 text-info rounded-full px-2 py-0.5 text-xs font-semibold">{c.subjects.lab}</span>
                      ) : (
                        <span className="text-muted-foreground text-xs">{c.subjects.theoretical}</span>
                      )}
                    </td>
                    <td className="p-4 text-end">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/cms/subjects/${subj.id}/edit`}>
                            <Edit className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteItem(subj)} className="text-destructive hover:text-destructive/80">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <CmsPagination paginator={subjects} />

        <ConfirmationDialog
          isOpen={!!deleteItem}
          onClose={() => setDeleteItem(null)}
          onConfirm={handleDelete}
          title={c.subjects.deleteTitle}
          description={c.subjects.deleteDescription.replace('{name}', deleteItem?.name ?? '')}
        />
      </div>
    </AppLayout>
  );
}
