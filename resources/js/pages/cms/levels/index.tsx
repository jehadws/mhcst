import CmsErrorBanner from '@/components/cms/cms-error-banner';
import CmsPageGuide from '@/components/cms/cms-page-guide';
import CmsPagination from '@/components/cms/cms-pagination';
import ConfirmationDialog from '@/components/confirmation-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem, PaginatedData } from '@/types';
import { CmsDepartment, CmsLevel } from '@/types/cms';
import { Head, Link, router } from '@inertiajs/react';
import { Edit, Plus, Printer, Search, Trash2 } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

interface Filters {
  search?: string;
  department_id?: string;
}

export default function LevelsIndex({
  levels,
  departments,
  filters,
}: {
  levels: PaginatedData<CmsLevel>;
  departments: CmsDepartment[];
  filters: Filters;
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.levels, href: '/cms/levels' }]);

  const [deleteItem, setDeleteItem] = useState<CmsLevel | null>(null);

  const applyFilter = (key: string, value: string) => {
    router.get('/cms/levels', { ...filters, [key]: value || undefined }, { preserveState: true });
  };

  const search: FormEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    router.get('/cms/levels', { ...filters, search: (e.target as HTMLFormElement).search.value });
  };

  const handleDelete = () => {
    if (!deleteItem) return;
    router.delete(`/cms/levels/${deleteItem.id}`, {
      onFinish: () => setDeleteItem(null),
    });
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.nav.levels} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <CmsErrorBanner />
        <CmsPageGuide
          where={ar ? 'التقديم + الجداول' : 'Admissions + Schedules'}
          description={
            ar
              ? 'المستوى يحدّد السنة الدراسية والشعبة (مثل: السنة 1 — شعبة A بسعة 25 طالباً). يُستخدم لتوزيع الطلاب، الجداول، والتحكم بالمقاعد في الإعدادات.'
              : 'Each level represents a study year and section group (e.g. Year 1 – Section A, 25 seats). Used for student placement, timetables, and admission capacity.'
          }
          links={[
            { label: c.nav.schedules, href: '/cms/schedules' },
            { label: c.nav.academicSettings, href: '/cms/settings' },
          ]}
        />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl">{c.levels.title}</h1>
            <p className="text-muted-foreground text-sm">{c.levels.subtitle}</p>
          </div>
          <Button asChild className="gap-2">
            <Link href="/cms/levels/create">
              <Plus className="h-4 w-4" /> {c.levels.add}
            </Link>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={search} className="relative w-full sm:w-72">
            <Search className="text-muted-foreground absolute start-3 top-1/2 size-4 -translate-y-1/2" />
            <Input name="search" defaultValue={filters.search} placeholder={c.levels.search} className="ps-9" />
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
        </div>

        <div className="bg-card overflow-x-auto rounded-xl border shadow-sm">
          <table className="w-full text-start text-sm">
            <thead className="bg-muted text-muted-foreground border-b">
              <tr>
                <th className="p-4 text-start font-semibold">{c.levels.department}</th>
                <th className="p-4 text-start font-semibold">{c.levels.academicYear}</th>
                <th className="p-4 text-start font-semibold">{c.levels.section}</th>
                <th className="p-4 text-start font-semibold">{c.levels.capacity}</th>
                <th className="p-4 text-start font-semibold">{c.levels.studentsCount}</th>
                <th className="p-4 text-end font-semibold">{c.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {levels.data.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-muted-foreground px-6 py-10 text-center">
                    {c.levels.empty}
                  </td>
                </tr>
              ) : (
                levels.data.map((lvl) => (
                  <tr key={lvl.id} className="hover:bg-muted/50">
                    <td className="p-4 font-semibold">{lvl.department?.name || '—'}</td>
                    <td className="p-4">{c.levels.yearLabel.replace('{year}', String(lvl.year))}</td>
                    <td className="p-4">
                      <span className="bg-primary/10 text-primary rounded-full px-2.5 py-1 text-xs font-bold">
                        {c.levels.sectionLabel.replace('{section}', lvl.section)}
                      </span>
                    </td>
                    <td className="p-4">
                      {lvl.capacity} {c.levels.studentsUnit}
                    </td>
                    <td className="text-success p-4 font-semibold">{lvl.students_count ?? 0}</td>
                    <td className="p-4 text-end">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" asChild title={c.levels.printList}>
                          <a href={`/cms/levels/${lvl.id}/students-print`} target="_blank" rel="noopener noreferrer">
                            <Printer className="h-4 w-4" />
                          </a>
                        </Button>
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/cms/levels/${lvl.id}/edit`}>
                            <Edit className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteItem(lvl)} className="text-destructive hover:text-destructive/80">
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

        <CmsPagination paginator={levels} />

        <ConfirmationDialog
          isOpen={!!deleteItem}
          onClose={() => setDeleteItem(null)}
          onConfirm={handleDelete}
          title={c.levels.deleteTitle}
          description={c.levels.deleteDescription}
        />
      </div>
    </AppLayout>
  );
}
