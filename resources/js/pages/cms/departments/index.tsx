import AcademicFlowBar from '@/components/cms/academic-flow-bar';
import CmsErrorBanner from '@/components/cms/cms-error-banner';
import CmsPagination from '@/components/cms/cms-pagination';
import ConfirmationDialog from '@/components/confirmation-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem, PaginatedData } from '@/types';
import { CmsDepartment } from '@/types/cms';
import { Head, Link, router } from '@inertiajs/react';
import { BookOpen, Building2, Edit, GraduationCap, Layers, Plus, Search, Trash2, X } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

interface DepartmentStats {
  total: number;
  active: number;
  programs: number;
  subjects: number;
}

export default function DepartmentsIndex({
  departments,
  filters,
  stats,
}: {
  departments: PaginatedData<CmsDepartment>;
  filters: { search?: string; status?: string };
  stats?: DepartmentStats;
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';
  const d = c.departments;

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.departments, href: '/cms/departments' }]);

  const [deleteItem, setDeleteItem] = useState<CmsDepartment | null>(null);

  const applyFilters = (next: { search?: string; status?: string }) => {
    const search = next.search ?? filters.search ?? '';
    const status = next.status ?? filters.status ?? '';
    router.get(
      '/cms/departments',
      {
        ...(search ? { search } : {}),
        ...(status ? { status } : {}),
      },
      { preserveState: true, preserveScroll: true },
    );
  };

  const search: FormEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    applyFilters({ search: (e.target as HTMLFormElement).search.value });
  };

  const handleDelete = () => {
    if (!deleteItem) return;
    router.delete(`/cms/departments/${deleteItem.id}`, {
      onFinish: () => setDeleteItem(null),
    });
  };

  const hasFilters = !!filters.search || !!filters.status;

  const statCards = [
    { label: d.totalDepartments, value: stats?.total ?? departments.total, icon: Building2 },
    { label: d.activeDepartments, value: stats?.active ?? 0, icon: GraduationCap },
    { label: d.totalPrograms, value: stats?.programs ?? 0, icon: BookOpen },
    { label: d.totalSubjects, value: stats?.subjects ?? 0, icon: Layers },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={d.title} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <CmsErrorBanner />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl">{d.title}</h1>
            <p className="text-muted-foreground text-sm">{d.subtitle}</p>
          </div>
          <Button asChild className="gap-2">
            <Link href="/cms/departments/create">
              <Plus className="h-4 w-4" /> {d.add}
            </Link>
          </Button>
        </div>

        <AcademicFlowBar current="departments" />

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {statCards.map((card) => (
            <div key={card.label} className="bg-card flex items-center gap-4 rounded-xl border p-4 shadow-sm">
              <div className="bg-primary/10 text-primary grid h-11 w-11 shrink-0 place-items-center rounded-lg">
                <card.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-muted-foreground truncate text-xs font-medium">{card.label}</p>
                <p className="font-display text-2xl leading-tight font-extrabold">{card.value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <form onSubmit={search} className="relative w-full sm:w-80">
            <Search className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2" />
            <Input name="search" defaultValue={filters.search} placeholder={d.search} className="ps-9 pe-9" />
            {filters.search ? (
              <button
                type="button"
                onClick={() => applyFilters({ search: '' })}
                aria-label={d.clearSearch}
                className="text-muted-foreground hover:text-foreground absolute end-2 top-1/2 -translate-y-1/2 rounded p-1"
              >
                <X className="size-4" />
              </button>
            ) : null}
          </form>

          <Select value={filters.status || 'all'} onValueChange={(value) => applyFilters({ status: value === 'all' ? '' : value })}>
            <SelectTrigger className="w-full sm:w-48" aria-label={d.status}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{d.allStatuses}</SelectItem>
              <SelectItem value="active">{d.activeOnly}</SelectItem>
              <SelectItem value="inactive">{d.inactiveOnly}</SelectItem>
            </SelectContent>
          </Select>

          <span className="text-muted-foreground ms-auto text-xs font-medium">
            {departments.total} {ar ? 'قسم' : departments.total === 1 ? 'department' : 'departments'}
          </span>
        </div>

        {departments.data.length === 0 ? (
          <div className="bg-card flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-14 text-center">
            <div className="bg-muted text-muted-foreground mb-4 grid h-14 w-14 place-items-center rounded-full">
              <Building2 className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold">{hasFilters ? d.noFilteredTitle : d.noResultsTitle}</h2>
            <p className="text-muted-foreground mt-1 max-w-sm text-sm">{hasFilters ? d.emptyFiltered : d.noResultsBody}</p>
            {hasFilters ? (
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => router.get('/cms/departments', {}, { preserveState: true, preserveScroll: true })}
              >
                {d.clearSearch}
              </Button>
            ) : (
              <Button asChild className="mt-4 gap-2">
                <Link href="/cms/departments/create">
                  <Plus className="h-4 w-4" /> {d.add}
                </Link>
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {departments.data.map((dept) => (
              <article
                key={dept.id}
                className="bg-card group flex flex-col overflow-hidden rounded-xl border shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="from-primary/15 via-primary/5 to-muted relative h-28 overflow-hidden bg-gradient-to-br">
                  {dept.image ? (
                    <img
                      src={dept.image.startsWith('http') ? dept.image : `/storage/${dept.image}`}
                      alt={dept.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="text-primary/60 grid h-full w-full place-items-center">
                      <Building2 className="h-10 w-10" />
                    </div>
                  )}
                  <Badge variant={dept.is_active === false ? 'secondary' : 'default'} className="absolute end-3 top-3 shadow-sm">
                    {dept.is_active === false ? d.inactiveOnly : d.activeOnly}
                  </Badge>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div>
                    <h3 className="font-display text-lg leading-snug font-extrabold">{dept.name}</h3>
                    {dept.name_en ? (
                      <p className="text-muted-foreground mt-0.5 text-xs" dir="ltr">
                        {dept.name_en}
                      </p>
                    ) : null}
                  </div>

                  <div className="text-muted-foreground mt-3 flex items-center gap-2 text-xs">
                    <span className="bg-primary/10 text-primary grid h-7 w-7 shrink-0 place-items-center rounded-full font-bold">
                      {(dept.head?.name || '?').charAt(0)}
                    </span>
                    <span className="truncate">
                      {d.head}: <span className="text-foreground font-medium">{dept.head?.name || d.unassigned}</span>
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    <Link
                      href={`/cms/programs?department_id=${dept.id}`}
                      className="bg-muted/60 hover:bg-primary/10 hover:text-primary flex items-center justify-between rounded-lg px-2.5 py-2 font-medium transition-colors"
                    >
                      <span>{d.viewPrograms}</span>
                      <span className="font-bold tabular-nums">{dept.programs_count ?? 0}</span>
                    </Link>
                    <Link
                      href={`/cms/levels?department_id=${dept.id}`}
                      className="bg-muted/60 hover:bg-primary/10 hover:text-primary flex items-center justify-between rounded-lg px-2.5 py-2 font-medium transition-colors"
                    >
                      <span>{d.viewLevels}</span>
                      <span className="font-bold tabular-nums">{dept.levels_count ?? 0}</span>
                    </Link>
                    <Link
                      href={`/cms/subjects?department_id=${dept.id}`}
                      className="bg-muted/60 hover:bg-primary/10 hover:text-primary flex items-center justify-between rounded-lg px-2.5 py-2 font-medium transition-colors"
                    >
                      <span>{d.viewSubjects}</span>
                      <span className="font-bold tabular-nums">{dept.subjects_count ?? 0}</span>
                    </Link>
                    <Link
                      href={`/cms/teachers?department_id=${dept.id}`}
                      className="bg-muted/60 hover:bg-primary/10 hover:text-primary flex items-center justify-between rounded-lg px-2.5 py-2 font-medium transition-colors"
                    >
                      <span>{d.viewTeachers}</span>
                      <span className="font-bold tabular-nums">{dept.teachers_count ?? 0}</span>
                    </Link>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t px-4 py-3">
                  <Button size="sm" asChild className="gap-1.5">
                    <Link href={`/cms/programs?department_id=${dept.id}`}>
                      <Layers className="h-3.5 w-3.5" /> {d.viewPrograms}
                    </Link>
                  </Button>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" asChild title={c.common.edit}>
                      <Link href={`/cms/departments/${dept.id}/edit`}>
                        <Edit className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive h-8 w-8"
                      onClick={() => setDeleteItem(dept)}
                      title={c.common.delete}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <CmsPagination paginator={departments} />

        <ConfirmationDialog
          isOpen={!!deleteItem}
          onClose={() => setDeleteItem(null)}
          onConfirm={handleDelete}
          title={d.deleteTitle}
          description={`${d.deleteDescription.replace('{name}', deleteItem?.name ?? '')} ${d.cascadeNote}`}
        />
      </div>
    </AppLayout>
  );
}
