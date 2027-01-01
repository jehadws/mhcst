import AcademicFlowBar from '@/components/cms/academic-flow-bar';
import CmsErrorBanner from '@/components/cms/cms-error-banner';
import CmsImportExport from '@/components/cms/cms-import-export';
import CmsPagination from '@/components/cms/cms-pagination';
import ConfirmationDialog from '@/components/confirmation-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs, studentStatusLabel } from '@/lib/cms-helpers';
import { BreadcrumbItem, PaginatedData } from '@/types';
import { CmsLevel, CmsProgram, CmsStudent } from '@/types/cms';
import { Head, Link, router } from '@inertiajs/react';
import { Edit, Eye, Plus, Search, Trash2, Users } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

interface Filters {
  search?: string;
  level_id?: string;
  program_id?: string;
  status?: string;
}

export default function StudentsIndex({
  students,
  levels,
  programs = [],
  filters,
}: {
  students: PaginatedData<CmsStudent>;
  levels: CmsLevel[];
  programs?: CmsProgram[];
  filters: Filters;
}) {
  const { c, locale, canManage } = useCms();
  const ar = locale === 'ar';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.students, href: '/cms/students' }]);

  const [deleteItem, setDeleteItem] = useState<CmsStudent | null>(null);

  const setFilter = (patch: Filters) => {
    const next: Filters = { ...filters, ...patch };
    if ('program_id' in patch && patch.program_id !== filters.program_id) {
      next.level_id = undefined;
    }
    router.get('/cms/students', next, { preserveState: true });
  };

  const visibleLevels = filters.program_id
    ? levels.filter((level) => !level.program_id || String(level.program_id) === String(filters.program_id))
    : levels;

  const search: FormEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    router.get('/cms/students', { ...filters, search: (e.target as HTMLFormElement).search.value });
  };

  const statusTabs = [
    { status: undefined, label: c.students.all },
    ...Object.entries(c.labels.studentStatus).map(([status, label]) => ({ status, label })),
  ];

  const handleDelete = () => {
    if (!deleteItem) return;
    router.delete(`/cms/students/${deleteItem.id}`, {
      onFinish: () => setDeleteItem(null),
    });
  };

  const statusBadge = (status: string) => {
    const label = studentStatusLabel(c, status);
    switch (status) {
      case 'active':
        return <span className="bg-success/10 text-success rounded-full px-2.5 py-0.5 text-xs font-semibold">{label}</span>;
      case 'pending':
      case 'suspended':
        return <span className="bg-warning/10 text-warning rounded-full px-2.5 py-0.5 text-xs font-semibold">{label}</span>;
      case 'graduated':
        return <span className="bg-primary/10 text-primary rounded-full px-2.5 py-0.5 text-xs font-semibold">{label}</span>;
      default:
        return <span className="bg-destructive/10 text-destructive rounded-full px-2.5 py-0.5 text-xs font-semibold">{label}</span>;
    }
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.nav.students} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <CmsErrorBanner />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl">{c.students.title}</h1>
            <p className="text-muted-foreground text-sm">{c.students.subtitle}</p>
          </div>
          {canManage && (
            <Button asChild className="gap-2">
              <Link href="/cms/students/create">
                <Plus className="h-4 w-4" /> {c.students.add}
              </Link>
            </Button>
          )}
        </div>

        <AcademicFlowBar current="students" />

        {canManage && (
          <div className="bg-card rounded-xl border p-4 shadow-sm">
            <div className="mb-1 flex items-center gap-2">
              <Users className="text-primary h-4 w-4" />
              <span className="text-sm font-semibold">{c.students.importExport}</span>
            </div>
            <CmsImportExport
              importEndpoint="/cms/students/import"
              templateUrl="/cms/students/import/template"
              exportUrl="/cms/students/export?format=xlsx"
              exportPdfUrl="/cms/students/export?format=pdf"
            />
          </div>
        )}

        {/* Status filter tabs + search + level filter */}
        <div className="flex flex-wrap items-center gap-2">
          {statusTabs.map((tab) => (
            <button
              key={tab.status ?? 'all'}
              type="button"
              onClick={() => setFilter({ status: tab.status })}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                (filters.status ?? undefined) === tab.status
                  ? 'bg-primary text-primary-foreground shadow-md'
                  : 'bg-card text-muted-foreground hover:border-primary/40 border'
              }`}
            >
              {tab.label}
            </button>
          ))}

          <form onSubmit={search} className="relative ms-auto w-full sm:w-72">
            <Search className="text-muted-foreground absolute start-3 top-1/2 size-4 -translate-y-1/2" />
            <Input name="search" defaultValue={filters.search} placeholder={c.students.search} className="ps-9" />
          </form>

          <select
            className="bg-background rounded-lg border p-2.5 text-sm"
            value={filters.program_id ?? ''}
            onChange={(e) => setFilter({ program_id: e.target.value || undefined })}
          >
            <option value="">{c.students.allPrograms}</option>
            {programs.map((program) => (
              <option key={program.id} value={program.id}>
                {ar ? program.name : program.name_en || program.name}
              </option>
            ))}
          </select>

          <select
            className="bg-background rounded-lg border p-2.5 text-sm"
            value={filters.level_id ?? ''}
            onChange={(e) => setFilter({ level_id: e.target.value || undefined })}
          >
            <option value="">{c.students.allLevels}</option>
            {visibleLevels.map((level) => (
              <option key={level.id} value={level.id}>
                {c.students.levelOption
                  .replace('{department}', level.department?.name ?? '—')
                  .replace('{year}', String(level.year))
                  .replace('{section}', level.section)}
              </option>
            ))}
          </select>
        </div>

        <div className="bg-card overflow-x-auto rounded-xl border shadow-sm">
          <table className="w-full text-start text-sm">
            <thead className="bg-muted text-muted-foreground border-b">
              <tr>
                <th className="p-4 text-start font-semibold">{c.students.studentNo}</th>
                <th className="p-4 text-start font-semibold">{c.common.name}</th>
                <th className="p-4 text-start font-semibold">{c.students.departmentSection}</th>
                <th className="p-4 text-start font-semibold">{c.nav.enrollments}</th>
                <th className="p-4 text-start font-semibold">{c.students.enrollmentDate}</th>
                <th className="p-4 text-start font-semibold">{c.common.status}</th>
                <th className="p-4 text-end font-semibold">{c.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {students.data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-muted-foreground px-6 py-10 text-center">
                    {filters.search || filters.status || filters.level_id || filters.program_id ? c.students.emptyFiltered : c.students.empty}
                  </td>
                </tr>
              ) : (
                students.data.map((student) => (
                  <tr key={student.id} className="hover:bg-muted/50">
                    <td className="p-4 font-bold tabular-nums">
                      <Link href={`/cms/students/${student.id}`} className="text-primary hover:underline">
                        {student.student_no}
                      </Link>
                    </td>
                    <td className="p-4 font-semibold">
                      <Link href={`/cms/students/${student.id}`} className="hover:text-primary transition-colors">
                        {student.name}
                      </Link>
                      {student.email && (
                        <div className="text-muted-foreground text-xs font-normal" dir="ltr">
                          {student.email}
                        </div>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="font-medium">{student.level?.department?.name || '—'}</div>
                      <div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                        {student.program && (
                          <Link href={`/cms/programs/${student.program.id}`} className="text-primary font-medium hover:underline">
                            {ar ? student.program.name : student.program.name_en || student.program.name}
                          </Link>
                        )}
                        {student.program && <span aria-hidden="true">·</span>}
                        <span>
                          {c.students.yearSection
                            .replace('{year}', String(student.level?.year ?? ''))
                            .replace('{section}', String(student.level?.section ?? ''))}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <Link
                        href={`/cms/students/${student.id}`}
                        className="bg-muted hover:bg-primary/10 hover:text-primary inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums transition-colors"
                      >
                        {student.enrollments_count ?? 0}
                      </Link>
                    </td>
                    <td className="p-4 text-xs tabular-nums">
                      {student.enrollment_date ? new Date(student.enrollment_date).toLocaleDateString(ar ? 'ar-LY' : 'en-GB') : '—'}
                    </td>
                    <td className="p-4">{statusBadge(student.status)}</td>
                    <td className="p-4 text-end">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/cms/students/${student.id}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        {canManage && (
                          <>
                            <Button variant="ghost" size="sm" asChild>
                              <Link href={`/cms/students/${student.id}/edit`}>
                                <Edit className="h-4 w-4" />
                              </Link>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteItem(student)}
                              className="text-destructive hover:text-destructive/80"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {students.last_page > 1 && <CmsPagination paginator={students} />}

        <ConfirmationDialog
          isOpen={!!deleteItem}
          onClose={() => setDeleteItem(null)}
          onConfirm={handleDelete}
          title={c.students.deleteTitle}
          description={c.students.deleteDescription.replace('{studentNo}', deleteItem?.student_no ?? '')}
        />
      </div>
    </AppLayout>
  );
}
