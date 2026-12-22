import CmsErrorBanner from '@/components/cms/cms-error-banner';
import CmsPageGuide from '@/components/cms/cms-page-guide';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsDepartment, CmsProgram } from '@/types/cms';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowRight, BookOpen, Layers, Plus, Search, Users } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

interface Filters {
  department_id?: string;
}

export default function ProgramsIndex({
  programs,
  departments,
  filters,
}: {
  programs: CmsProgram[];
  departments: CmsDepartment[];
  filters: Filters;
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';
  const p = c.programs;

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.programs, href: '/cms/programs' }]);

  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState('');

  const createForm = useForm({
    department_id: departments[0]?.id ? String(departments[0].id) : '',
    name: '',
    name_en: '',
    degree_title: '',
    degree_title_en: '',
    description: '',
    duration_years: '4',
    semesters_count: '8',
    total_units: '',
    field_training_units: '5',
    graduation_project_units: '6',
    project_min_units: '100',
    min_credits_per_term: '',
    max_credits_per_term: '',
    instruction_languages: 'ar,en',
    careers: '',
    accreditation_status: 'accredited',
    accredited_at: '',
    accreditation_ref: '',
    accepts_applications: true as boolean,
    is_active: true as boolean,
    sort_order: '0',
  });

  const filteredPrograms = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return programs;

    return programs.filter((program) =>
      [program.name, program.name_en, program.degree_title, program.degree_title_en, program.department?.name]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [programs, search]);

  const applyDepartmentFilter = (departmentId: string) => {
    router.get('/cms/programs', { department_id: departmentId || undefined }, { preserveState: true, preserveScroll: true });
  };

  const submitProgram = (e: FormEvent) => {
    e.preventDefault();
    createForm.transform((data) => ({
      ...data,
      careers: data.careers
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    }));
    createForm.post('/cms/programs', {
      preserveScroll: true,
      onSuccess: () => {
        createForm.reset();
        setCreateOpen(false);
      },
    });
  };

  const accreditationLabel = (status: CmsProgram['accreditation_status']) => {
    if (status === 'accredited') return p.accreditationAccredited;
    if (status === 'pending') return p.accreditationPending;
    return p.accreditationNone;
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.nav.programs} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <CmsErrorBanner />
        <CmsPageGuide
          where={ar ? 'الموقع العام + خطة الطالب' : 'Public Site + Study Plans'}
          description={
            ar
              ? 'كل برنامج يمثّل التخصص والشهادة وخطة مواده الدراسية وشعبه وطلابه؛ افتح البرنامج لإدارة كل ذلك في مكان واحد.'
              : 'Each program holds its degree details, study plan, sections, and students; open a program to manage everything in one place.'
          }
          links={[
            { label: c.nav.subjects, href: '/cms/subjects' },
            { label: c.nav.levels, href: '/cms/levels' },
            { label: ar ? 'عرض في الموقع' : 'View on site', href: '/departments', external: true },
          ]}
        />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{p.title}</h1>
            <p className="text-muted-foreground text-sm">{p.subtitle}</p>
          </div>
          <Button onClick={() => setCreateOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            {p.add}
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-72">
            <Search className="text-muted-foreground absolute start-3 top-1/2 size-4 -translate-y-1/2" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={p.search} className="ps-9" />
          </div>
          <select
            className="bg-background rounded-lg border px-3 py-2 text-sm"
            value={filters.department_id ?? ''}
            onChange={(e) => applyDepartmentFilter(e.target.value)}
          >
            <option value="">{p.allDepartments}</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>

        {filteredPrograms.length === 0 ? (
          <Card>
            <CardContent className="text-muted-foreground py-12 text-center text-sm">{programs.length === 0 ? p.empty : p.emptyFiltered}</CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredPrograms.map((program) => (
              <Link key={program.id} href={`/cms/programs/${program.id}`} className="group block">
                <Card className="hover:border-primary/60 h-full transition-all hover:shadow-md">
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <Badge variant="outline">{program.department?.name ?? p.department}</Badge>
                      <div className="flex items-center gap-1.5">
                        <Badge variant={program.is_active ? 'default' : 'secondary'}>{program.is_active ? p.active : p.inactive}</Badge>
                        <Badge variant="outline">{accreditationLabel(program.accreditation_status)}</Badge>
                      </div>
                    </div>
                    <CardTitle className="mt-2 text-base group-hover:underline">{ar ? program.name : program.name_en || program.name}</CardTitle>
                    <CardDescription className="text-xs">
                      {ar ? program.degree_title : program.degree_title_en || program.degree_title}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="text-muted-foreground space-y-2 text-xs">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-muted/50 flex flex-col items-center rounded-lg border px-2 py-2">
                        <Users className="mb-1 size-4" />
                        <span className="text-foreground font-bold">{program.students_count ?? 0}</span>
                        <span>{p.statsStudents}</span>
                      </div>
                      <div className="bg-muted/50 flex flex-col items-center rounded-lg border px-2 py-2">
                        <Layers className="mb-1 size-4" />
                        <span className="text-foreground font-bold">{program.levels_count ?? 0}</span>
                        <span>{p.statsSections}</span>
                      </div>
                      <div className="bg-muted/50 flex flex-col items-center rounded-lg border px-2 py-2">
                        <BookOpen className="mb-1 size-4" />
                        <span className="text-foreground font-bold">{program.subjects_count ?? 0}</span>
                        <span>{p.statsSubjects}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span>
                        {p.durationYears}: <strong className="text-foreground">{program.duration_years}</strong> · {p.statsUnits}:{' '}
                        <strong className="text-foreground">{program.total_units ?? '—'}</strong>
                      </span>
                      <span className="text-primary inline-flex items-center gap-1 font-semibold">
                        {p.open}
                        <ArrowRight className="size-3.5 rtl:rotate-180" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
            <DialogHeader>
              <DialogTitle>{p.addTitle}</DialogTitle>
              <DialogDescription>{p.addDescription}</DialogDescription>
            </DialogHeader>

            <form onSubmit={submitProgram} className="grid gap-4 pt-2 md:grid-cols-3">
              <div>
                <Label>{p.department}</Label>
                <select
                  className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                  value={createForm.data.department_id}
                  onChange={(e) => createForm.setData('department_id', e.target.value)}
                  required
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                {createForm.errors.department_id && <p className="text-destructive mt-1 text-xs">{createForm.errors.department_id}</p>}
              </div>
              <div>
                <Label>{p.nameAr}</Label>
                <Input value={createForm.data.name} onChange={(e) => createForm.setData('name', e.target.value)} required />
                {createForm.errors.name && <p className="text-destructive mt-1 text-xs">{createForm.errors.name}</p>}
              </div>
              <div>
                <Label>{p.nameEn}</Label>
                <Input value={createForm.data.name_en} onChange={(e) => createForm.setData('name_en', e.target.value)} />
              </div>
              <div>
                <Label>{p.degreeTitleAr}</Label>
                <Input value={createForm.data.degree_title} onChange={(e) => createForm.setData('degree_title', e.target.value)} required />
                {createForm.errors.degree_title && <p className="text-destructive mt-1 text-xs">{createForm.errors.degree_title}</p>}
              </div>
              <div>
                <Label>{p.degreeTitleEn}</Label>
                <Input value={createForm.data.degree_title_en} onChange={(e) => createForm.setData('degree_title_en', e.target.value)} />
              </div>
              <div>
                <Label>{p.accreditationStatus}</Label>
                <select
                  className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                  value={createForm.data.accreditation_status}
                  onChange={(e) => createForm.setData('accreditation_status', e.target.value)}
                >
                  <option value="none">{p.accreditationNone}</option>
                  <option value="pending">{p.accreditationPending}</option>
                  <option value="accredited">{p.accreditationAccredited}</option>
                </select>
              </div>
              <div>
                <Label>{p.durationYears}</Label>
                <Input
                  type="number"
                  min="1"
                  max="8"
                  value={createForm.data.duration_years}
                  onChange={(e) => createForm.setData('duration_years', e.target.value)}
                />
              </div>
              <div>
                <Label>{p.semestersCount}</Label>
                <Input
                  type="number"
                  min="1"
                  max="16"
                  value={createForm.data.semesters_count}
                  onChange={(e) => createForm.setData('semesters_count', e.target.value)}
                />
              </div>
              <div>
                <Label>{p.totalUnits}</Label>
                <Input type="number" value={createForm.data.total_units} onChange={(e) => createForm.setData('total_units', e.target.value)} />
              </div>
              <div>
                <Label>{p.fieldTrainingUnits}</Label>
                <Input
                  type="number"
                  value={createForm.data.field_training_units}
                  onChange={(e) => createForm.setData('field_training_units', e.target.value)}
                />
              </div>
              <div>
                <Label>{p.graduationProjectUnits}</Label>
                <Input
                  type="number"
                  value={createForm.data.graduation_project_units}
                  onChange={(e) => createForm.setData('graduation_project_units', e.target.value)}
                />
              </div>
              <div>
                <Label>{p.projectMinUnits}</Label>
                <Input
                  type="number"
                  value={createForm.data.project_min_units}
                  onChange={(e) => createForm.setData('project_min_units', e.target.value)}
                />
              </div>
              <div className="md:col-span-3">
                <Label>{p.description}</Label>
                <Textarea rows={2} value={createForm.data.description} onChange={(e) => createForm.setData('description', e.target.value)} />
              </div>
              <div className="flex flex-wrap items-center gap-6 md:col-span-3">
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={createForm.data.accepts_applications}
                    onCheckedChange={(checked) => createForm.setData('accepts_applications', checked === true)}
                  />
                  {p.acceptsApplications}
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={createForm.data.is_active} onCheckedChange={(checked) => createForm.setData('is_active', checked === true)} />
                  {p.active}
                </label>
              </div>
              <DialogFooter className="md:col-span-3">
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                  {c.common.cancel}
                </Button>
                <Button type="submit" disabled={createForm.processing}>
                  {createForm.processing ? c.common.saving : c.common.save}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
