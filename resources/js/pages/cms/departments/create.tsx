import DepartmentForm from '@/components/cms/department-form';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsTeacher } from '@/types/cms';
import { Head } from '@inertiajs/react';

export default function DepartmentCreate({ teachers }: { teachers: CmsTeacher[] }) {
  const { c } = useCms();

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [
    { label: c.nav.departments, href: '/cms/departments' },
    { label: c.departments.addTitle, href: '/cms/departments/create' },
  ]);

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.departments.addTitle} />
      <div className="mx-auto w-full max-w-4xl space-y-6 p-4 sm:p-6">
        <div>
          <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl">{c.departments.addHeading}</h1>
          <p className="text-muted-foreground mt-1 text-sm">{c.departments.subtitle}</p>
        </div>
        <DepartmentForm teachers={teachers} />
      </div>
    </AppLayout>
  );
}
