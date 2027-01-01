import CmsPagination from '@/components/cms/cms-pagination';
import ConfirmationDialog from '@/components/confirmation-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem, PaginatedData } from '@/types';
import { CmsDepartment, CmsTeacher } from '@/types/cms';
import { Head, Link, router } from '@inertiajs/react';
import { Edit, Plus, Search, Trash2 } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

interface Filters {
  search?: string;
  status?: string;
  department_id?: string;
}

export default function TeachersIndex({
  teachers,
  departments = [],
  filters,
}: {
  teachers: PaginatedData<CmsTeacher>;
  departments?: CmsDepartment[];
  filters: Filters;
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.teachers, href: '/cms/teachers' }]);

  const [deleteItem, setDeleteItem] = useState<CmsTeacher | null>(null);

  const applyFilter = (key: string, value: string) => {
    router.get('/cms/teachers', { ...filters, [key]: value || undefined }, { preserveState: true });
  };

  const search: FormEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    router.get('/cms/teachers', { ...filters, search: (e.target as HTMLFormElement).search.value });
  };

  const handleDelete = () => {
    if (!deleteItem) return;
    router.delete(`/cms/teachers/${deleteItem.id}`, {
      onSuccess: () => setDeleteItem(null),
    });
  };

  const statusBadge = (status: string) => {
    const label = c.labels.teacherStatus[status as keyof typeof c.labels.teacherStatus] ?? status;
    switch (status) {
      case 'active':
        return <span className="bg-success/10 text-success rounded-full px-2.5 py-0.5 text-xs font-semibold">{label}</span>;
      case 'suspended':
        return <span className="bg-warning/10 text-warning rounded-full px-2.5 py-0.5 text-xs font-semibold">{label}</span>;
      default:
        return <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-xs font-semibold">{label}</span>;
    }
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.nav.teachers} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl">{c.teachers.title}</h1>
            <p className="text-muted-foreground text-sm">{c.teachers.subtitle}</p>
          </div>
          <Button asChild className="gap-2">
            <Link href="/cms/teachers/create">
              <Plus className="h-4 w-4" /> {c.teachers.add}
            </Link>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={search} className="relative w-full sm:w-72">
            <Search className="text-muted-foreground absolute start-3 top-1/2 size-4 -translate-y-1/2" />
            <Input name="search" defaultValue={filters.search} placeholder={c.teachers.search} className="ps-9" />
          </form>
          <select
            className="bg-background rounded-lg border px-3 py-2 text-sm"
            value={filters.department_id ?? ''}
            onChange={(e) => applyFilter('department_id', e.target.value)}
          >
            <option value="">{c.levels.allDepartments}</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
          <select
            className="bg-background rounded-lg border px-3 py-2 text-sm"
            value={filters.status ?? ''}
            onChange={(e) => applyFilter('status', e.target.value)}
          >
            <option value="">{c.teachers.allStatuses}</option>
            {Object.entries(c.labels.teacherStatus).map(([status, label]) => (
              <option key={status} value={status}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="bg-card overflow-x-auto rounded-xl border shadow-sm">
          <table className="w-full text-start text-sm">
            <thead className="bg-muted text-muted-foreground border-b">
              <tr>
                <th className="p-4 text-start font-semibold">{c.common.teacher}</th>
                <th className="p-4 text-start font-semibold">{c.common.department}</th>
                <th className="p-4 text-start font-semibold">{c.teachers.specialization}</th>
                <th className="p-4 text-start font-semibold">{c.teachers.qualification}</th>
                <th className="p-4 text-start font-semibold">{c.common.status}</th>
                <th className="p-4 text-start font-semibold">{c.teachers.systemAccount}</th>
                <th className="p-4 text-end font-semibold">{c.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {teachers.data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-muted-foreground px-6 py-10 text-center">
                    {c.teachers.empty}
                  </td>
                </tr>
              ) : (
                teachers.data.map((teacher) => (
                  <tr key={teacher.id} className="hover:bg-muted/50">
                    <td className="p-4 font-semibold">
                      <div>{teacher.name}</div>
                      <div className="text-muted-foreground text-xs font-normal">{teacher.email}</div>
                    </td>
                    <td className="p-4 text-xs font-medium">
                      {teacher.department ? (
                        <Link href={`/cms/programs?department_id=${teacher.department.id}`} className="text-primary hover:underline">
                          {ar ? teacher.department.name : teacher.department.name_en || teacher.department.name}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="p-4">{teacher.specialization || c.common.notSpecified}</td>
                    <td className="p-4">{teacher.qualification || c.common.notSpecified}</td>
                    <td className="p-4">{statusBadge(teacher.status)}</td>
                    <td className="p-4">
                      {teacher.user ? (
                        <span className="text-primary text-xs font-semibold">{c.teachers.linkedAccount}</span>
                      ) : (
                        <span className="text-muted-foreground text-xs">{c.teachers.notLinked}</span>
                      )}
                    </td>
                    <td className="p-4 text-end">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/cms/teachers/${teacher.id}/edit`}>
                            <Edit className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteItem(teacher)}
                          className="text-destructive hover:text-destructive/80"
                        >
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

        <CmsPagination paginator={teachers} />

        <ConfirmationDialog
          isOpen={!!deleteItem}
          onClose={() => setDeleteItem(null)}
          onConfirm={handleDelete}
          title={c.teachers.deleteTitle}
          description={c.teachers.deleteDescription.replace('{name}', deleteItem?.name ?? '')}
        />
      </div>
    </AppLayout>
  );
}
