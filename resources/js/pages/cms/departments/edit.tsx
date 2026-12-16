import ImageUploader from '@/components/image-uploader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsDepartment, CmsTeacher } from '@/types/cms';
import { Head, Link, useForm } from '@inertiajs/react';

export default function DepartmentEdit({ department, teachers }: { department: CmsDepartment; teachers: CmsTeacher[] }) {
  const { c } = useCms();

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [
    { label: c.nav.departments, href: '/cms/departments' },
    { label: c.departments.editTitle, href: `/cms/departments/${department.id}/edit` },
  ]);

  const { data, setData, put, processing, errors } = useForm({
    name: department.name,
    head_id: department.head_id ? String(department.head_id) : '',
    description: department.description || '',
    image: department.image || null,
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    put(`/cms/departments/${department.id}`);
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={`${c.departments.editTitle} ${department.name}`} />
      <div className="mx-auto max-w-2xl p-4 sm:p-6">
        <h1 className="font-display mb-6 text-2xl leading-snug font-extrabold sm:text-3xl">{c.departments.editHeading}</h1>
        <form onSubmit={submit} className="bg-card space-y-5 rounded-xl border p-4 sm:p-6">
          <div>
            <Label htmlFor="name">{c.departments.name}</Label>
            <Input id="name" value={data.name} onChange={(e) => setData('name', e.target.value)} />
            {errors.name && <p className="text-destructive mt-1 text-xs">{errors.name}</p>}
          </div>

          <div>
            <Label htmlFor="head_id">{c.departments.headLabel}</Label>
            <select
              id="head_id"
              className="bg-background w-full rounded-lg border p-2.5 text-sm"
              value={data.head_id}
              onChange={(e) => setData('head_id', e.target.value)}
            >
              <option value="">{c.departments.selectHead}</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="description">{c.departments.description}</Label>
            <Textarea id="description" value={data.description} onChange={(e) => setData('description', e.target.value)} rows={4} />
          </div>

          <div>
            <ImageUploader value={data.image} onChange={(path) => setData('image', path)} folder="departments" label={c.departments.image} />
            {errors.image && <p className="text-destructive mt-1 text-xs">{errors.image}</p>}
          </div>

          <div className="flex items-center gap-3 pt-4">
            <Button type="submit" disabled={processing}>
              {c.common.saveChanges}
            </Button>
            <Button variant="outline" asChild>
              <Link href="/cms/departments">{c.common.cancel}</Link>
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
