import CmsErrorBanner from '@/components/cms/cms-error-banner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsDepartment, CmsProgram, CmsSubject } from '@/types/cms';
import { Head, router, useForm } from '@inertiajs/react';
import { BookPlus, Layers, Plus, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';

export default function ProgramsIndex({
  programs,
  departments,
  subjects,
}: {
  programs: CmsProgram[];
  departments: CmsDepartment[];
  subjects: CmsSubject[];
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.programs, href: '/cms/programs' }]);

  const [showCreate, setShowCreate] = useState(false);
  const [selectedProgramId, setSelectedProgramId] = useState<number>(programs[0]?.id ?? 0);

  const createForm = useForm({
    department_id: departments[0]?.id ? String(departments[0].id) : '',
    name: '',
    name_en: '',
    degree_title: '',
    degree_title_en: '',
    duration_years: '4',
    semesters_count: '8',
    total_units: '',
    field_training_units: '5',
    graduation_project_units: '6',
    project_min_units: '100',
    accreditation_status: 'accredited',
    accepts_applications: true,
    is_active: true,
    description: '',
  });

  const planForm = useForm({
    subject_id: subjects[0]?.id ? String(subjects[0].id) : '',
    type: 'required',
    category: 'specialized',
    study_year: '1',
  });

  const selectedProgram = programs.find((p) => p.id === selectedProgramId) ?? programs[0] ?? null;

  const submitProgram = (e: FormEvent) => {
    e.preventDefault();
    createForm.post('/cms/programs', {
      preserveScroll: true,
      onSuccess: () => {
        createForm.reset('name', 'name_en', 'degree_title', 'degree_title_en', 'total_units', 'description');
        setShowCreate(false);
      },
    });
  };

  const submitPlanSubject = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProgram) return;
    planForm.post(`/cms/programs/${selectedProgram.id}/subjects`, {
      preserveScroll: true,
    });
  };

  const categoryLabels: Record<string, { ar: string; en: string }> = {
    humanities: { ar: 'مواد إنسانية', en: 'Humanities' },
    general_science: { ar: 'علوم عامة', en: 'General Science' },
    general_tech: { ar: 'علوم تقنية عامة', en: 'General Tech' },
    foundation: { ar: 'داعمة وتأسيسية', en: 'Foundation' },
    specialized: { ar: 'تخصصية', en: 'Specialized' },
    field_training: { ar: 'التدريب الميداني', en: 'Field Training' },
    graduation_project: { ar: 'مشروع التخرج', en: 'Graduation Project' },
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.nav.programs} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <CmsErrorBanner />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{c.nav.programs}</h1>
            <p className="text-muted-foreground text-sm">
              {ar ? 'إدارة الشعب العلمية والدرجات والخطط الدراسية لكل برنامج' : 'Manage academic tracks, degrees, and program study plans'}
            </p>
          </div>
          <Button onClick={() => setShowCreate((v) => !v)} className="gap-2">
            <Plus className="h-4 w-4" />
            {ar ? 'إضافة شعبة / برنامج' : 'Add program'}
          </Button>
        </div>

        {showCreate && (
          <Card>
            <CardHeader>
              <CardTitle>{ar ? 'شعبة / برنامج جديد' : 'New Program / Track'}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={submitProgram} className="grid gap-4 md:grid-cols-3">
                <div>
                  <Label>{ar ? 'القسم العلمي' : 'Department'}</Label>
                  <select
                    className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                    value={createForm.data.department_id}
                    onChange={(e) => createForm.setData('department_id', e.target.value)}
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>{ar ? 'اسم الشعبة (عربي)' : 'Program Name (AR)'}</Label>
                  <Input value={createForm.data.name} onChange={(e) => createForm.setData('name', e.target.value)} required />
                </div>
                <div>
                  <Label>{ar ? 'اسم الشعبة (إنجليزي)' : 'Program Name (EN)'}</Label>
                  <Input value={createForm.data.name_en} onChange={(e) => createForm.setData('name_en', e.target.value)} />
                </div>
                <div>
                  <Label>{ar ? 'الدرجة الممنوحة (عربي)' : 'Degree Title (AR)'}</Label>
                  <Input value={createForm.data.degree_title} onChange={(e) => createForm.setData('degree_title', e.target.value)} required />
                </div>
                <div>
                  <Label>{ar ? 'الدرجة الممنوحة (إنجليزي)' : 'Degree Title (EN)'}</Label>
                  <Input value={createForm.data.degree_title_en} onChange={(e) => createForm.setData('degree_title_en', e.target.value)} />
                </div>
                <div>
                  <Label>{ar ? 'إجمالي الوحدات' : 'Total Units'}</Label>
                  <Input type="number" value={createForm.data.total_units} onChange={(e) => createForm.setData('total_units', e.target.value)} />
                </div>
                <div>
                  <Label>{ar ? 'وحدات التدريب الميداني' : 'Field Training Units'}</Label>
                  <Input
                    type="number"
                    value={createForm.data.field_training_units}
                    onChange={(e) => createForm.setData('field_training_units', e.target.value)}
                  />
                </div>
                <div>
                  <Label>{ar ? 'وحدات مشروع التخرج' : 'Graduation Project Units'}</Label>
                  <Input
                    type="number"
                    value={createForm.data.graduation_project_units}
                    onChange={(e) => createForm.setData('graduation_project_units', e.target.value)}
                  />
                </div>
                <div>
                  <Label>{ar ? 'الحد الأدنى للمشروع (وحدات)' : 'Min Units Before Project'}</Label>
                  <Input
                    type="number"
                    value={createForm.data.project_min_units}
                    onChange={(e) => createForm.setData('project_min_units', e.target.value)}
                  />
                </div>
                <div className="md:col-span-3">
                  <Label>{ar ? 'الوصف' : 'Description'}</Label>
                  <Textarea rows={2} value={createForm.data.description} onChange={(e) => createForm.setData('description', e.target.value)} />
                </div>
                <div className="flex gap-2 md:col-span-3">
                  <Button type="submit" disabled={createForm.processing}>
                    {c.common.save}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
                    {c.common.cancel}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {programs.map((program) => (
            <Card
              key={program.id}
              onClick={() => setSelectedProgramId(program.id)}
              className={`cursor-pointer transition-all ${selectedProgram?.id === program.id ? 'border-primary ring-primary/20 ring-2' : ''}`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="outline">{program.department?.name}</Badge>
                  <Layers className="text-muted-foreground h-4 w-4 shrink-0" />
                </div>
                <CardTitle className="mt-2 text-base">{ar ? program.name : program.name_en || program.name}</CardTitle>
                <CardDescription className="text-xs">{ar ? program.degree_title : program.degree_title_en || program.degree_title}</CardDescription>
              </CardHeader>
              <CardContent className="text-muted-foreground space-y-1 text-xs">
                <div>
                  {ar ? 'المدة' : 'Duration'}: <strong className="text-foreground">{program.duration_years}</strong> {ar ? 'سنوات' : 'yrs'} (
                  {program.semesters_count} {ar ? 'فصول' : 'sem'})
                </div>
                <div>
                  {ar ? 'الوحدات' : 'Units'}: <strong className="text-foreground">{program.total_units ?? '—'}</strong> ·{' '}
                  {ar ? 'مقررات الخطة' : 'Plan courses'}: <strong className="text-foreground">{program.subjects_count ?? 0}</strong>
                </div>
                <div>
                  {ar ? 'الطلاب' : 'Students'}: <strong className="text-foreground">{program.students_count ?? 0}</strong> ·{' '}
                  {ar ? 'المستويات' : 'Levels'}: <strong className="text-foreground">{program.levels_count ?? 0}</strong>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {selectedProgram && (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-lg">
                    {ar ? `الخطة الدراسية — ${selectedProgram.name}` : `Study Plan — ${selectedProgram.name_en || selectedProgram.name}`}
                  </CardTitle>
                  <CardDescription>
                    {selectedProgram.field_training_units
                      ? ar
                        ? `التدريب الميداني: ${selectedProgram.field_training_units} وحدات · مشروع التخرج: ${selectedProgram.graduation_project_units} وحدات (بعد اجتياز ${selectedProgram.project_min_units} وحدة)`
                        : `Field training: ${selectedProgram.field_training_units} units · Graduation project: ${selectedProgram.graduation_project_units} units (after ${selectedProgram.project_min_units} units)`
                      : ar
                        ? 'إدارة مقررات الخطة الدراسية لهذا البرنامج'
                        : 'Manage curriculum subjects for this program'}
                  </CardDescription>
                </div>
                <Button variant="destructive" size="sm" onClick={() => router.delete(`/cms/programs/${selectedProgram.id}`)}>
                  <Trash2 className="me-1 h-3.5 w-3.5" />
                  {c.common.delete}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <form onSubmit={submitPlanSubject} className="bg-muted/40 grid gap-3 rounded-xl border p-4 md:grid-cols-5">
                <div className="md:col-span-2">
                  <Label>{ar ? 'المقرر الدراسي' : 'Subject'}</Label>
                  <select
                    className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                    value={planForm.data.subject_id}
                    onChange={(e) => planForm.setData('subject_id', e.target.value)}
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} — {s.name} ({s.credits} {ar ? 'و' : 'cr'})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>{ar ? 'النوع' : 'Type'}</Label>
                  <select
                    className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                    value={planForm.data.type}
                    onChange={(e) => planForm.setData('type', e.target.value)}
                  >
                    <option value="required">{ar ? 'إلزامي' : 'Required'}</option>
                    <option value="elective">{ar ? 'اختياري' : 'Elective'}</option>
                  </select>
                </div>
                <div>
                  <Label>{ar ? 'التصنيف' : 'Category'}</Label>
                  <select
                    className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                    value={planForm.data.category}
                    onChange={(e) => planForm.setData('category', e.target.value)}
                  >
                    {Object.entries(categoryLabels).map(([key, label]) => (
                      <option key={key} value={key}>
                        {ar ? label.ar : label.en}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <Label>{ar ? 'السنة' : 'Year'}</Label>
                    <Input
                      type="number"
                      min="1"
                      max="6"
                      value={planForm.data.study_year}
                      onChange={(e) => planForm.setData('study_year', e.target.value)}
                    />
                  </div>
                  <Button type="submit" disabled={planForm.processing} className="gap-1">
                    <BookPlus className="h-4 w-4" />
                    {c.common.add}
                  </Button>
                </div>
              </form>

              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full text-start text-sm">
                  <thead className="bg-muted text-muted-foreground border-b text-xs">
                    <tr>
                      <th className="p-3 text-start">{ar ? 'الرمز' : 'Code'}</th>
                      <th className="p-3 text-start">{ar ? 'المقرر' : 'Subject'}</th>
                      <th className="p-3 text-center">{ar ? 'الوحدات' : 'Units'}</th>
                      <th className="p-3 text-center">{ar ? 'النوع' : 'Type'}</th>
                      <th className="p-3 text-center">{ar ? 'التصنيف' : 'Category'}</th>
                      <th className="p-3 text-center">{ar ? 'السنة' : 'Year'}</th>
                      <th className="p-3 text-end">{c.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {(selectedProgram.subjects ?? []).length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-muted-foreground p-6 text-center">
                          {ar ? 'لم تتم إضافة مقررات للخطة الدراسية بعد.' : 'No subjects in this study plan yet.'}
                        </td>
                      </tr>
                    ) : (
                      (selectedProgram.subjects ?? []).map((subj) => (
                        <tr key={subj.id}>
                          <td className="p-3 font-mono text-xs">{subj.code}</td>
                          <td className="p-3 font-medium">{subj.name}</td>
                          <td className="p-3 text-center">{subj.credits}</td>
                          <td className="p-3 text-center">
                            <Badge variant={subj.pivot.type === 'required' ? 'default' : 'secondary'}>
                              {subj.pivot.type === 'required' ? (ar ? 'إلزامي' : 'Required') : ar ? 'اختياري' : 'Elective'}
                            </Badge>
                          </td>
                          <td className="p-3 text-center text-xs">
                            {subj.pivot.category ? (ar ? categoryLabels[subj.pivot.category]?.ar : categoryLabels[subj.pivot.category]?.en) : '—'}
                          </td>
                          <td className="p-3 text-center">{subj.pivot.study_year ?? '—'}</td>
                          <td className="p-3 text-end">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive"
                              onClick={() => router.delete(`/cms/programs/${selectedProgram.id}/subjects/${subj.id}`, { preserveScroll: true })}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
