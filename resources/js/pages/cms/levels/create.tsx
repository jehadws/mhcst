import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsDepartment, CmsProgram } from '@/types/cms';
import { Head, Link, useForm } from '@inertiajs/react';

export default function LevelCreate({
  departments,
  programs = [],
  initialProgramId = null,
}: {
  departments: CmsDepartment[];
  programs?: CmsProgram[];
  initialProgramId?: number | null;
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [
    { label: c.nav.levels, href: '/cms/levels' },
    { label: c.levels.addTitle, href: '/cms/levels/create' },
  ]);

  const initialProgram = programs.find((p) => p.id === initialProgramId);
  const initialDepartmentId = initialProgram ? String(initialProgram.department_id) : departments[0]?.id ? String(departments[0].id) : '';

  const { data, setData, post, processing, errors } = useForm({
    department_id: initialDepartmentId,
    program_id: initialProgram ? String(initialProgram.id) : '',
    year: '1',
    section: 'A',
    capacity: '25',
  });

  const deptPrograms = programs.filter((p) => String(p.department_id) === data.department_id);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post('/cms/levels');
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.levels.addTitle} />
      <div className="p-4 sm:p-6">
        <h1 className="font-display mb-6 text-3xl leading-snug font-extrabold">{c.levels.addHeading}</h1>
        <form onSubmit={submit} className="bg-card space-y-5 rounded-xl border p-4 sm:p-6">
          <div>
            <Label htmlFor="department_id">{c.levels.department}</Label>
            <select
              id="department_id"
              className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
              value={data.department_id}
              onChange={(e) => setData({ ...data, department_id: e.target.value, program_id: '' })}
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            {errors.department_id && <p className="text-destructive mt-1 text-xs">{errors.department_id}</p>}
          </div>

          {deptPrograms.length > 0 && (
            <div>
              <Label htmlFor="program_id">{ar ? 'البرنامج الأكاديمي (اختياري)' : 'Program (optional)'}</Label>
              <select
                id="program_id"
                className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
                value={data.program_id}
                onChange={(e) => setData('program_id', e.target.value)}
              >
                <option value="">—</option>
                {deptPrograms.map((p) => (
                  <option key={p.id} value={p.id}>
                    {ar ? p.name : p.name_en || p.name}
                  </option>
                ))}
              </select>
              {errors.program_id && <p className="text-destructive mt-1 text-xs">{errors.program_id}</p>}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="year">{c.levels.academicYearHint}</Label>
              <Input id="year" type="number" min="1" max="10" value={data.year} onChange={(e) => setData('year', e.target.value)} />
              {errors.year && <p className="text-destructive mt-1 text-xs">{errors.year}</p>}
            </div>

            <div>
              <Label htmlFor="section">{c.levels.sectionHint}</Label>
              <Input id="section" value={data.section} onChange={(e) => setData('section', e.target.value)} />
              {errors.section && <p className="text-destructive mt-1 text-xs">{errors.section}</p>}
            </div>
          </div>

          <div>
            <Label htmlFor="capacity">{c.levels.capacity}</Label>
            <Input id="capacity" type="number" value={data.capacity} onChange={(e) => setData('capacity', e.target.value)} />
          </div>

          <div className="flex items-center gap-3 pt-4">
            <Button type="submit" disabled={processing}>
              {c.levels.saveSection}
            </Button>
            <Button variant="outline" asChild>
              <Link href="/cms/levels">{c.common.cancel}</Link>
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
