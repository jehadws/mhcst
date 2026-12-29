import DepartmentForm from '@/components/cms/department-form';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsDepartment, CmsTeacher } from '@/types/cms';
import { Head } from '@inertiajs/react';

export default function DepartmentEdit({ department, teachers }: { department: CmsDepartment; teachers: CmsTeacher[] }) {
  const { c } = useCms();

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [
    { label: c.nav.departments, href: '/cms/departments' },
    { label: department.name, href: `/cms/departments/${department.id}/edit` },
  ]);

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={`${c.departments.editTitle} ${department.name}`} />
      <div className="mx-auto w-full max-w-4xl space-y-6 p-4 sm:p-6">
        <div>
          <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl">{c.departments.editHeading}</h1>
          <p className="text-muted-foreground mt-1 text-sm">{department.name}</p>
        </div>
        <DepartmentForm department={department} teachers={teachers} />
      </div>
    </AppLayout>
  );
}
