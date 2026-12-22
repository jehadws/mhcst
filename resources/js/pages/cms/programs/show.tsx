import CmsErrorBanner from '@/components/cms/cms-error-banner';
import CmsPageGuide from '@/components/cms/cms-page-guide';
import CmsPagination from '@/components/cms/cms-pagination';
import ConfirmationDialog from '@/components/confirmation-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs, studentStatusLabel } from '@/lib/cms-helpers';
import { BreadcrumbItem, PaginatedData } from '@/types';
import { CmsDepartment, CmsProgram, CmsStudent, CmsSubject } from '@/types/cms';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, BookOpen, BookPlus, Check, Edit, ExternalLink, GraduationCap, Layers, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { FormEvent, useState } from 'react';

type PivotSubject = NonNullable<CmsProgram['subjects']>[number];
type ProgramLevel = NonNullable<CmsProgram['levels']>[number];

const TABS = ['overview', 'plan', 'sections', 'students'] as const;

export default function ProgramShow({
  program,
  students,
  student_filters,
  tab = 'overview',
  departments,
  subjects,
}: {
  program: CmsProgram;
  students: PaginatedData<CmsStudent>;
  student_filters: { search?: string };
  tab?: string;
  departments: CmsDepartment[];
  subjects: CmsSubject[];
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';
  const p = c.programs;

  const displayName = ar ? program.name : program.name_en || program.name;
  const displayDegree = ar ? program.degree_title : program.degree_title_en || program.degree_title;

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [
    { label: c.nav.programs, href: '/cms/programs' },
    { label: displayName, href: `/cms/programs/${program.id}` },
  ]);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<string>(TABS.includes(tab as (typeof TABS)[number]) ? tab : 'overview');

  const scopedSubjects = subjects.filter((s) => s.department_id === null || s.department_id === program.department_id);
  const [includeOtherDepartments, setIncludeOtherDepartments] = useState(false);
  const availableSubjects = includeOtherDepartments ? subjects : scopedSubjects;

  const overviewForm = useForm({
    department_id: String(program.department_id),
    slug: program.slug ?? '',
    name: program.name ?? '',
    name_en: program.name_en ?? '',
    degree_title: program.degree_title ?? '',
    degree_title_en: program.degree_title_en ?? '',
    description: program.description ?? '',
    duration_years: String(program.duration_years ?? 4),
    semesters_count: String(program.semesters_count ?? 8),
    total_units: program.total_units != null ? String(program.total_units) : '',
    field_training_units: program.field_training_units != null ? String(program.field_training_units) : '',
    graduation_project_units: program.graduation_project_units != null ? String(program.graduation_project_units) : '',
    project_min_units: program.project_min_units != null ? String(program.project_min_units) : '',
    min_credits_per_term: program.min_credits_per_term != null ? String(program.min_credits_per_term) : '',
    max_credits_per_term: program.max_credits_per_term != null ? String(program.max_credits_per_term) : '',
    instruction_languages: program.instruction_languages ?? '',
    careers: (program.careers ?? []).join('\n'),
    accreditation_status: program.accreditation_status,
    accredited_at: program.accredited_at ? program.accredited_at.slice(0, 10) : '',
    accreditation_ref: program.accreditation_ref ?? '',
    accepts_applications: !!program.accepts_applications,
    is_active: !!program.is_active,
    sort_order: String(program.sort_order ?? 0),
  });

  const planForm = useForm({
    subject_id: scopedSubjects[0]?.id ? String(scopedSubjects[0].id) : '',
    type: 'required',
    category: 'specialized',
    study_year: '1',
  });

  const [newSubjectOpen, setNewSubjectOpen] = useState(false);
  const newSubjectForm = useForm({
    code: '',
    name: '',
    name_en: '',
    credits: '3',
    semester: 'first',
    has_lab: false as boolean,
    type: 'required',
    category: 'specialized',
    study_year: '1',
  });

  const [editingId, setEditingId] = useState<number | null>(null);
  const editPlanForm = useForm({
    subject_id: '',
    type: 'required',
    category: 'specialized',
    study_year: '1',
  });

  const sectionForm = useForm({
    year: '1',
    section: 'A',
    capacity: '25',
  });

  const [studentSearch, setStudentSearch] = useState(student_filters.search ?? '');

  const planSubjects: PivotSubject[] = program.subjects ?? [];
  const levels: ProgramLevel[] = program.levels ?? [];
  const requiredCount = planSubjects.filter((s) => s.pivot.type === 'required').length;
  const electiveCount = planSubjects.filter((s) => s.pivot.type === 'elective').length;

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', value);
      if (value !== 'students') {
        url.searchParams.delete('student_search');
        url.searchParams.delete('page');
      }
      window.history.replaceState({}, '', `${url.pathname}${url.search}`);
    }
  };

  const submitOverview = (e: FormEvent) => {
    e.preventDefault();
    overviewForm.transform((data) => ({
      ...data,
      careers: data.careers
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    }));
    overviewForm.put(`/cms/programs/${program.id}`, { preserveScroll: true });
  };

  const submitPlanSubject = (e: FormEvent) => {
    e.preventDefault();
    planForm.post(`/cms/programs/${program.id}/subjects`, { preserveScroll: true });
  };

  const toggleOtherDepartments = (checked: boolean) => {
    setIncludeOtherDepartments(checked);
    const next = checked ? subjects : scopedSubjects;
    if (next.length > 0 && !next.some((s) => String(s.id) === planForm.data.subject_id)) {
      planForm.setData('subject_id', String(next[0].id));
    }
  };

  const submitNewSubject = (e: FormEvent) => {
    e.preventDefault();
    newSubjectForm.post(`/cms/programs/${program.id}/subjects/new`, {
      preserveScroll: true,
      onSuccess: () => {
        newSubjectForm.reset();
        setNewSubjectOpen(false);
      },
    });
  };

  const startEditRow = (subj: PivotSubject) => {
    editPlanForm.clearErrors();
    editPlanForm.setData({
      subject_id: String(subj.id),
      type: subj.pivot.type,
      category: subj.pivot.category ?? 'specialized',
      study_year: subj.pivot.study_year != null ? String(subj.pivot.study_year) : '1',
    });
    setEditingId(subj.id);
  };

  const saveEditRow = () => {
    editPlanForm.post(`/cms/programs/${program.id}/subjects`, {
      preserveScroll: true,
      onSuccess: () => setEditingId(null),
    });
  };

  const submitSection = (e: FormEvent) => {
    e.preventDefault();
    sectionForm.post(`/cms/programs/${program.id}/sections`, {
      preserveScroll: true,
      onSuccess: () => sectionForm.reset(),
    });
  };

  const submitStudentSearch = (e: FormEvent) => {
    e.preventDefault();
    router.get(
      `/cms/programs/${program.id}`,
      { tab: 'students', student_search: studentSearch.trim() || undefined },
      { preserveScroll: true, preserveState: true },
    );
  };

  const confirmDelete = () => {
    router.delete(`/cms/programs/${program.id}`, {
      onFinish: () => setDeleteOpen(false),
    });
  };

  const fieldError = (key: string) =>
    (overviewForm.errors as Record<string, string | undefined>)[key] ? (
      <p className="text-destructive mt-1 text-xs">{(overviewForm.errors as Record<string, string | undefined>)[key]}</p>
    ) : null;

  const categoryLabel = (category?: string | null) => {
    if (!category) return '—';
    return p.categoryLabels[category as keyof typeof p.categoryLabels] ?? category;
  };

  const accreditationLabel = (status: CmsProgram['accreditation_status']) => {
    if (status === 'accredited') return p.accreditationAccredited;
    if (status === 'pending') return p.accreditationPending;
    return p.accreditationNone;
  };

  const stats = [
    { label: p.statsStudents, value: program.students_count ?? 0, icon: Users },
    { label: p.statsSections, value: program.levels_count ?? levels.length, icon: Layers },
    { label: p.statsSubjects, value: program.subjects_count ?? planSubjects.length, icon: BookOpen },
    { label: p.statsUnits, value: program.total_units ?? '—', icon: GraduationCap },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={displayName} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <CmsErrorBanner />

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Button variant="ghost" size="sm" asChild className="-ms-2 gap-1">
              <Link href="/cms/programs">
                <ArrowLeft className="size-4 rtl:rotate-180" />
                {p.backToPrograms}
              </Link>
            </Button>
            <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{displayName}</h1>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">{displayDegree}</span>
              <Badge variant="outline">{program.department?.name ?? p.department}</Badge>
              <Badge variant={program.is_active ? 'default' : 'secondary'}>{program.is_active ? p.active : p.inactive}</Badge>
              <Badge variant="outline">{accreditationLabel(program.accreditation_status)}</Badge>
            </div>
          </div>
          <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)} className="gap-1.5">
            <Trash2 className="size-3.5" />
            {c.common.delete}
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <Card key={stat.label}>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-muted-foreground text-xs">{stat.label}</p>
                  <p className="font-display text-2xl font-extrabold">{stat.value}</p>
                </div>
                <stat.icon className="text-muted-foreground size-5" />
              </CardContent>
            </Card>
          ))}
        </div>

        <CmsPageGuide
          variant="compact"
          where={ar ? 'الموقع العام + خطة الطالب' : 'Public Site + Study Plans'}
          description={
            ar
              ? 'عدّل البيانات من تبويب النظرة العامة، وأدر المقررات من الخطة الدراسية، وتابع الشُعب والطلاب من تبويباتهم.'
              : 'Edit degree details in Overview, manage curriculum in Study Plan, and track sections and students in their tabs.'
          }
          links={[{ label: ar ? 'عرض في الموقع' : 'View on site', href: '/departments', external: true }]}
        />

        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
          <TabsList className="h-auto flex-wrap">
            <TabsTrigger value="overview">{p.overview}</TabsTrigger>
            <TabsTrigger value="plan">
              {p.studyPlan}
              <span className="bg-muted ms-2 rounded-full px-1.5 text-xs">{planSubjects.length}</span>
            </TabsTrigger>
            <TabsTrigger value="sections">
              {p.sections}
              <span className="bg-muted ms-2 rounded-full px-1.5 text-xs">{levels.length}</span>
            </TabsTrigger>
            <TabsTrigger value="students">
              {p.students}
              <span className="bg-muted ms-2 rounded-full px-1.5 text-xs">{program.students_count ?? students.total}</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <Card>
              <CardHeader>
                <CardTitle>{p.programInfo}</CardTitle>
                <CardDescription>{p.programInfoHint}</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={submitOverview} className="grid gap-4 md:grid-cols-3">
                  <div>
                    <Label>{p.department}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={overviewForm.data.department_id}
                      onChange={(e) => overviewForm.setData('department_id', e.target.value)}
                    >
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    {fieldError('department_id')}
                  </div>
                  <div>
                    <Label>{p.nameAr}</Label>
                    <Input value={overviewForm.data.name} onChange={(e) => overviewForm.setData('name', e.target.value)} />
                    {fieldError('name')}
                  </div>
                  <div>
                    <Label>{p.nameEn}</Label>
                    <Input value={overviewForm.data.name_en} onChange={(e) => overviewForm.setData('name_en', e.target.value)} />
                    {fieldError('name_en')}
                  </div>
                  <div>
                    <Label>{p.degreeTitleAr}</Label>
                    <Input value={overviewForm.data.degree_title} onChange={(e) => overviewForm.setData('degree_title', e.target.value)} />
                    {fieldError('degree_title')}
                  </div>
                  <div>
                    <Label>{p.degreeTitleEn}</Label>
                    <Input value={overviewForm.data.degree_title_en} onChange={(e) => overviewForm.setData('degree_title_en', e.target.value)} />
                    {fieldError('degree_title_en')}
                  </div>
                  <div>
                    <Label>{p.accreditationStatus}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={overviewForm.data.accreditation_status}
                      onChange={(e) => overviewForm.setData('accreditation_status', e.target.value as CmsProgram['accreditation_status'])}
                    >
                      <option value="none">{p.accreditationNone}</option>
                      <option value="pending">{p.accreditationPending}</option>
                      <option value="accredited">{p.accreditationAccredited}</option>
                    </select>
                    {fieldError('accreditation_status')}
                  </div>
                  <div>
                    <Label>{p.durationYears}</Label>
                    <Input
                      type="number"
                      min="1"
                      max="8"
                      value={overviewForm.data.duration_years}
                      onChange={(e) => overviewForm.setData('duration_years', e.target.value)}
                    />
                    {fieldError('duration_years')}
                  </div>
                  <div>
                    <Label>{p.semestersCount}</Label>
                    <Input
                      type="number"
                      min="1"
                      max="16"
                      value={overviewForm.data.semesters_count}
                      onChange={(e) => overviewForm.setData('semesters_count', e.target.value)}
                    />
                    {fieldError('semesters_count')}
                  </div>
                  <div>
                    <Label>{p.totalUnits}</Label>
                    <Input
                      type="number"
                      value={overviewForm.data.total_units}
                      onChange={(e) => overviewForm.setData('total_units', e.target.value)}
                    />
                    {fieldError('total_units')}
                  </div>
                  <div>
                    <Label>{p.fieldTrainingUnits}</Label>
                    <Input
                      type="number"
                      value={overviewForm.data.field_training_units}
                      onChange={(e) => overviewForm.setData('field_training_units', e.target.value)}
                    />
                    {fieldError('field_training_units')}
                  </div>
                  <div>
                    <Label>{p.graduationProjectUnits}</Label>
                    <Input
                      type="number"
                      value={overviewForm.data.graduation_project_units}
                      onChange={(e) => overviewForm.setData('graduation_project_units', e.target.value)}
                    />
                    {fieldError('graduation_project_units')}
                  </div>
                  <div>
                    <Label>{p.projectMinUnits}</Label>
                    <Input
                      type="number"
                      value={overviewForm.data.project_min_units}
                      onChange={(e) => overviewForm.setData('project_min_units', e.target.value)}
                    />
                    {fieldError('project_min_units')}
                  </div>
                  <div>
                    <Label>{p.minCreditsPerTerm}</Label>
                    <Input
                      type="number"
                      value={overviewForm.data.min_credits_per_term}
                      onChange={(e) => overviewForm.setData('min_credits_per_term', e.target.value)}
                    />
                    {fieldError('min_credits_per_term')}
                  </div>
                  <div>
                    <Label>{p.maxCreditsPerTerm}</Label>
                    <Input
                      type="number"
                      value={overviewForm.data.max_credits_per_term}
                      onChange={(e) => overviewForm.setData('max_credits_per_term', e.target.value)}
                    />
                    {fieldError('max_credits_per_term')}
                  </div>
                  <div>
                    <Label>{p.instructionLanguages}</Label>
                    <Input
                      value={overviewForm.data.instruction_languages}
                      onChange={(e) => overviewForm.setData('instruction_languages', e.target.value)}
                      placeholder="ar,en"
                    />
                    <p className="text-muted-foreground mt-1 text-xs">{p.instructionLanguagesHint}</p>
                    {fieldError('instruction_languages')}
                  </div>
                  <div>
                    <Label>{p.accreditedAt}</Label>
                    <Input
                      type="date"
                      value={overviewForm.data.accredited_at}
                      onChange={(e) => overviewForm.setData('accredited_at', e.target.value)}
                    />
                    {fieldError('accredited_at')}
                  </div>
                  <div>
                    <Label>{p.accreditationRef}</Label>
                    <Input value={overviewForm.data.accreditation_ref} onChange={(e) => overviewForm.setData('accreditation_ref', e.target.value)} />
                    {fieldError('accreditation_ref')}
                  </div>
                  <div className="md:col-span-3">
                    <Label>{p.description}</Label>
                    <Textarea rows={3} value={overviewForm.data.description} onChange={(e) => overviewForm.setData('description', e.target.value)} />
                  </div>
                  <div className="md:col-span-3">
                    <Label>{p.careers}</Label>
                    <Textarea rows={3} value={overviewForm.data.careers} onChange={(e) => overviewForm.setData('careers', e.target.value)} />
                    <p className="text-muted-foreground mt-1 text-xs">{p.careersHint}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-6 md:col-span-3">
                    <label className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={overviewForm.data.accepts_applications}
                        onCheckedChange={(checked) => overviewForm.setData('accepts_applications', checked === true)}
                      />
                      {p.acceptsApplications}
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={overviewForm.data.is_active}
                        onCheckedChange={(checked) => overviewForm.setData('is_active', checked === true)}
                      />
                      {p.active}
                    </label>
                  </div>
                  <div className="md:col-span-3">
                    <Button type="submit" disabled={overviewForm.processing}>
                      {overviewForm.processing ? c.common.saving : p.saveProgram}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="plan">
            <Card>
              <CardHeader className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle>{p.planTitle}</CardTitle>
                  <CardDescription>{p.planSubtitle}</CardDescription>
                </div>
                <Button size="sm" onClick={() => setNewSubjectOpen(true)} className="gap-1.5">
                  <Plus className="size-3.5" />
                  {p.newSubject}
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={submitPlanSubject} className="bg-muted/40 grid gap-3 rounded-xl border p-4 md:grid-cols-5">
                  <div className="md:col-span-2">
                    <Label>{p.subject}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={planForm.data.subject_id}
                      onChange={(e) => planForm.setData('subject_id', e.target.value)}
                    >
                      {availableSubjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.code} — {ar ? s.name : s.name_en || s.name} ({s.credits} {ar ? 'و' : 'cr'})
                        </option>
                      ))}
                    </select>
                    {planForm.errors.subject_id && <p className="text-destructive mt-1 text-xs">{planForm.errors.subject_id}</p>}
                  </div>
                  <div>
                    <Label>{p.type}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={planForm.data.type}
                      onChange={(e) => planForm.setData('type', e.target.value)}
                    >
                      <option value="required">{p.required}</option>
                      <option value="elective">{p.elective}</option>
                    </select>
                  </div>
                  <div>
                    <Label>{p.category}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={planForm.data.category}
                      onChange={(e) => planForm.setData('category', e.target.value)}
                    >
                      {Object.entries(p.categoryLabels).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <Label>{p.studyYear}</Label>
                      <Input
                        type="number"
                        min="1"
                        max="6"
                        value={planForm.data.study_year}
                        onChange={(e) => planForm.setData('study_year', e.target.value)}
                      />
                    </div>
                    <Button type="submit" disabled={planForm.processing || availableSubjects.length === 0} className="gap-1">
                      <BookPlus className="h-4 w-4" />
                      {c.common.add}
                    </Button>
                  </div>
                  {availableSubjects.length === 0 && <p className="text-muted-foreground text-xs md:col-span-5">{p.allDepartmentsSubjectsEmpty}</p>}
                  <label className="flex items-center gap-2 text-xs md:col-span-5">
                    <Checkbox checked={includeOtherDepartments} onCheckedChange={(checked) => toggleOtherDepartments(checked === true)} />
                    {p.includeOtherDepartments}
                  </label>
                </form>

                <p className="text-muted-foreground text-xs">
                  {p.planTotals
                    .replace('{count}', String(planSubjects.length))
                    .replace('{required}', String(requiredCount))
                    .replace('{elective}', String(electiveCount))}
                </p>

                {Object.keys(editPlanForm.errors).length > 0 && <p className="text-destructive text-xs">{p.rowEditFailed}</p>}

                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-start text-sm">
                    <thead className="bg-muted text-muted-foreground border-b text-xs">
                      <tr>
                        <th className="p-3 text-start">{p.code}</th>
                        <th className="p-3 text-start">{p.subject}</th>
                        <th className="p-3 text-center">{p.units}</th>
                        <th className="p-3 text-center">{p.type}</th>
                        <th className="p-3 text-center">{p.category}</th>
                        <th className="p-3 text-center">{p.studyYear}</th>
                        <th className="p-3 text-end">{c.common.actions}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {planSubjects.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-muted-foreground p-6 text-center">
                            {p.planEmpty}
                          </td>
                        </tr>
                      ) : (
                        planSubjects.map((subj) =>
                          editingId === subj.id ? (
                            <tr key={subj.id} className="bg-muted/40">
                              <td className="p-3 font-mono text-xs">{subj.code}</td>
                              <td className="p-3 font-medium">{ar ? subj.name : subj.name_en || subj.name}</td>
                              <td className="p-3 text-center">{subj.credits}</td>
                              <td className="p-2 text-center">
                                <select
                                  className="bg-background rounded-lg border p-1.5 text-xs"
                                  value={editPlanForm.data.type}
                                  onChange={(e) => editPlanForm.setData('type', e.target.value)}
                                >
                                  <option value="required">{p.required}</option>
                                  <option value="elective">{p.elective}</option>
                                </select>
                              </td>
                              <td className="p-2 text-center">
                                <select
                                  className="bg-background rounded-lg border p-1.5 text-xs"
                                  value={editPlanForm.data.category}
                                  onChange={(e) => editPlanForm.setData('category', e.target.value)}
                                >
                                  {Object.entries(p.categoryLabels).map(([key, label]) => (
                                    <option key={key} value={key}>
                                      {label}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="p-2 text-center">
                                <Input
                                  type="number"
                                  min="1"
                                  max="6"
                                  className="mx-auto h-8 w-16 text-center text-xs"
                                  value={editPlanForm.data.study_year}
                                  onChange={(e) => editPlanForm.setData('study_year', e.target.value)}
                                />
                              </td>
                              <td className="p-2 text-end">
                                <div className="flex items-center justify-end gap-1">
                                  <Button size="sm" className="h-8 gap-1 px-2" disabled={editPlanForm.processing} onClick={saveEditRow}>
                                    <Check className="size-3.5" />
                                    {p.saveRow}
                                  </Button>
                                  <Button size="sm" variant="ghost" className="h-8 px-2" onClick={() => setEditingId(null)} title={p.cancelRow}>
                                    <X className="size-4" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ) : (
                            <tr key={subj.id}>
                              <td className="p-3 font-mono text-xs">{subj.code}</td>
                              <td className="p-3 font-medium">{ar ? subj.name : subj.name_en || subj.name}</td>
                              <td className="p-3 text-center">{subj.credits}</td>
                              <td className="p-3 text-center">
                                <Badge variant={subj.pivot.type === 'required' ? 'default' : 'secondary'}>
                                  {subj.pivot.type === 'required' ? p.required : p.elective}
                                </Badge>
                              </td>
                              <td className="p-3 text-center text-xs">{categoryLabel(subj.pivot.category)}</td>
                              <td className="p-3 text-center">{subj.pivot.study_year ?? '—'}</td>
                              <td className="p-3 text-end">
                                <div className="flex items-center justify-end gap-1">
                                  <Button variant="ghost" size="sm" onClick={() => startEditRow(subj)} title={p.editRow}>
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-destructive"
                                    onClick={() => router.delete(`/cms/programs/${program.id}/subjects/${subj.id}`, { preserveScroll: true })}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ),
                        )
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sections">
            <Card>
              <CardHeader className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle>{p.sectionsTitle}</CardTitle>
                  <CardDescription>{p.sectionsSubtitle}</CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" asChild className="gap-1.5">
                    <Link href={`/cms/levels?program_id=${program.id}`}>
                      <Layers className="size-3.5" />
                      {p.manageSections}
                    </Link>
                  </Button>
                  <Button size="sm" asChild className="gap-1.5">
                    <Link href={`/cms/levels/create?program_id=${program.id}`}>
                      <Plus className="size-3.5" />
                      {c.levels.add}
                    </Link>
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={submitSection} className="bg-muted/40 grid gap-3 rounded-xl border p-4 sm:grid-cols-4">
                  <div className="sm:col-span-4">
                    <p className="text-sm font-semibold">{p.addSectionTitle}</p>
                    <p className="text-muted-foreground text-xs">{p.addSectionHint}</p>
                  </div>
                  <div>
                    <Label>{c.levels.academicYear}</Label>
                    <Input
                      type="number"
                      min="1"
                      max="10"
                      value={sectionForm.data.year}
                      onChange={(e) => sectionForm.setData('year', e.target.value)}
                    />
                    {sectionForm.errors.year && <p className="text-destructive mt-1 text-xs">{sectionForm.errors.year}</p>}
                  </div>
                  <div>
                    <Label>{p.section}</Label>
                    <Input value={sectionForm.data.section} onChange={(e) => sectionForm.setData('section', e.target.value)} />
                    {sectionForm.errors.section && <p className="text-destructive mt-1 text-xs">{sectionForm.errors.section}</p>}
                  </div>
                  <div>
                    <Label>{p.capacity}</Label>
                    <Input
                      type="number"
                      min="1"
                      max="500"
                      value={sectionForm.data.capacity}
                      onChange={(e) => sectionForm.setData('capacity', e.target.value)}
                    />
                    {sectionForm.errors.capacity && <p className="text-destructive mt-1 text-xs">{sectionForm.errors.capacity}</p>}
                  </div>
                  <div className="flex items-end">
                    <Button type="submit" disabled={sectionForm.processing} className="w-full gap-1">
                      <Plus className="size-4" />
                      {c.common.add}
                    </Button>
                  </div>
                </form>

                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-start text-sm">
                    <thead className="bg-muted text-muted-foreground border-b text-xs">
                      <tr>
                        <th className="p-3 text-start">{p.year}</th>
                        <th className="p-3 text-start">{p.section}</th>
                        <th className="p-3 text-center">{p.capacity}</th>
                        <th className="p-3 text-center">{p.studentsCount}</th>
                        <th className="p-3 text-end">{c.common.actions}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {levels.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-muted-foreground p-6 text-center">
                            {p.sectionsEmpty}
                          </td>
                        </tr>
                      ) : (
                        levels.map((lvl) => (
                          <tr key={lvl.id}>
                            <td className="p-3 font-semibold">{c.levels.yearLabel.replace('{year}', String(lvl.year))}</td>
                            <td className="p-3">
                              <span className="bg-primary/10 text-primary rounded-full px-2.5 py-1 text-xs font-bold">
                                {c.levels.sectionLabel.replace('{section}', lvl.section)}
                              </span>
                            </td>
                            <td className="p-3 text-center">
                              {lvl.capacity} {c.levels.studentsUnit}
                            </td>
                            <td className="text-success p-3 text-center font-semibold">{lvl.students_count ?? 0}</td>
                            <td className="p-3 text-end">
                              <Button variant="ghost" size="sm" asChild>
                                <Link href={`/cms/levels/${lvl.id}/edit`}>
                                  <Edit className="h-4 w-4" />
                                </Link>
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
          </TabsContent>

          <TabsContent value="students">
            <Card>
              <CardHeader className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle>{p.studentsTitle}</CardTitle>
                  <CardDescription>{p.studentsSubtitle}</CardDescription>
                </div>
                <Button variant="outline" size="sm" asChild className="gap-1.5">
                  <Link href={`/cms/students?program_id=${program.id}`}>
                    {p.viewAllStudents}
                    <ExternalLink className="size-3.5" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                <form onSubmit={submitStudentSearch} className="relative w-full sm:w-80">
                  <Search className="text-muted-foreground absolute start-3 top-1/2 size-4 -translate-y-1/2" />
                  <Input value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} placeholder={p.studentsSearch} className="ps-9" />
                </form>
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-start text-sm">
                    <thead className="bg-muted text-muted-foreground border-b text-xs">
                      <tr>
                        <th className="p-3 text-start">{p.studentNo}</th>
                        <th className="p-3 text-start">{p.student}</th>
                        <th className="p-3 text-start">{p.sections}</th>
                        <th className="p-3 text-start">{c.common.email}</th>
                        <th className="p-3 text-start">{p.status}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {students.data.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-muted-foreground p-6 text-center">
                            {student_filters.search ? p.studentsEmptyFiltered : p.studentsEmpty}
                          </td>
                        </tr>
                      ) : (
                        students.data.map((student) => (
                          <tr key={student.id}>
                            <td className="p-3 font-mono text-xs">{student.student_no}</td>
                            <td className="p-3 font-medium">
                              <Link href={`/cms/students/${student.id}`} className="hover:text-primary hover:underline">
                                {student.name}
                              </Link>
                            </td>
                            <td className="p-3 text-xs">
                              {student.level
                                ? c.levels.yearSection.replace('{year}', String(student.level.year)).replace('{section}', student.level.section)
                                : '—'}
                            </td>
                            <td className="p-3 text-xs">{student.email ?? '—'}</td>
                            <td className="p-3">
                              <Badge variant={student.status === 'active' ? 'default' : 'secondary'}>{studentStatusLabel(c, student.status)}</Badge>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <CmsPagination paginator={students} query={{ tab: 'students', student_search: student_filters.search || undefined }} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Dialog open={newSubjectOpen} onOpenChange={setNewSubjectOpen}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>{p.newSubjectTitle}</DialogTitle>
              <DialogDescription>{p.newSubjectDescription}</DialogDescription>
            </DialogHeader>
            <form onSubmit={submitNewSubject} className="grid gap-4 md:grid-cols-2">
              <div>
                <Label>{p.subjectCode}</Label>
                <Input value={newSubjectForm.data.code} onChange={(e) => newSubjectForm.setData('code', e.target.value)} required />
                {newSubjectForm.errors.code && <p className="text-destructive mt-1 text-xs">{newSubjectForm.errors.code}</p>}
              </div>
              <div>
                <Label>{p.credits}</Label>
                <Input
                  type="number"
                  min="1"
                  max="10"
                  value={newSubjectForm.data.credits}
                  onChange={(e) => newSubjectForm.setData('credits', e.target.value)}
                />
                {newSubjectForm.errors.credits && <p className="text-destructive mt-1 text-xs">{newSubjectForm.errors.credits}</p>}
              </div>
              <div>
                <Label>{p.subjectNameAr}</Label>
                <Input value={newSubjectForm.data.name} onChange={(e) => newSubjectForm.setData('name', e.target.value)} required />
                {newSubjectForm.errors.name && <p className="text-destructive mt-1 text-xs">{newSubjectForm.errors.name}</p>}
              </div>
              <div>
                <Label>{p.subjectNameEn}</Label>
                <Input value={newSubjectForm.data.name_en} onChange={(e) => newSubjectForm.setData('name_en', e.target.value)} />
              </div>
              <div>
                <Label>{p.semester}</Label>
                <select
                  className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                  value={newSubjectForm.data.semester}
                  onChange={(e) => newSubjectForm.setData('semester', e.target.value)}
                >
                  <option value="first">{p.semesterFirst}</option>
                  <option value="second">{p.semesterSecond}</option>
                  <option value="summer">{p.semesterSummer}</option>
                </select>
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={newSubjectForm.data.has_lab}
                    onCheckedChange={(checked) => newSubjectForm.setData('has_lab', checked === true)}
                  />
                  {p.hasLab}
                </label>
              </div>
              <div>
                <Label>{p.type}</Label>
                <select
                  className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                  value={newSubjectForm.data.type}
                  onChange={(e) => newSubjectForm.setData('type', e.target.value)}
                >
                  <option value="required">{p.required}</option>
                  <option value="elective">{p.elective}</option>
                </select>
              </div>
              <div>
                <Label>{p.category}</Label>
                <select
                  className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                  value={newSubjectForm.data.category}
                  onChange={(e) => newSubjectForm.setData('category', e.target.value)}
                >
                  {Object.entries(p.categoryLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label>{p.studyYear}</Label>
                <Input
                  type="number"
                  min="1"
                  max="6"
                  value={newSubjectForm.data.study_year}
                  onChange={(e) => newSubjectForm.setData('study_year', e.target.value)}
                />
              </div>
              <DialogFooter className="md:col-span-2">
                <Button type="button" variant="outline" onClick={() => setNewSubjectOpen(false)}>
                  {c.common.cancel}
                </Button>
                <Button type="submit" disabled={newSubjectForm.processing}>
                  {newSubjectForm.processing ? c.common.saving : c.common.save}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <ConfirmationDialog
          isOpen={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          onConfirm={confirmDelete}
          title={p.deleteTitle}
          description={`${p.deleteDescription.replace('{name}', displayName)} ${p.deleteBlockedHint}`}
          confirmText={c.common.delete}
          cancelText={c.common.cancel}
          variant="destructive"
        />
      </div>
    </AppLayout>
  );
}
