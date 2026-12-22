import CmsErrorBanner from '@/components/cms/cms-error-banner';
import CmsPageGuide from '@/components/cms/cms-page-guide';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsDepartment, CmsProgram, CmsStudent, CmsTeacher } from '@/types/cms';
import { Head, router, useForm } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { FormEvent } from 'react';

interface OfficeHourRow {
  id: number;
  day: string;
  start_time: string;
  end_time: string;
  location?: string | null;
  teacher?: { name: string } | null;
}

interface ActivityRow {
  id: number;
  title: string;
  type: string;
  location?: string | null;
  starts_at: string;
  participants?: Array<{ id: number }>;
}

interface ProjectMemberRow {
  id: number;
  student?: { name: string } | null;
}

interface GraduationProjectRow {
  id: number;
  title: string;
  status: string;
  program?: { name: string } | null;
  supervisor?: { name: string } | null;
  members?: ProjectMemberRow[];
}

interface ResourceRow {
  id: number;
  title: string;
  type: string;
  department?: { name: string } | null;
}

interface BrochureRow {
  id: number;
  academic_year: string;
  edition: string;
  approved_at?: string | null;
  department?: { name: string } | null;
  approved_by_teacher?: { name: string } | null;
}

export default function AcademicLifeIndex({
  isTeacherOnly,
  teacherProfileId,
  officeHours,
  activities,
  graduationProjects,
  resources,
  brochures,
  teachers,
  departments,
  programs,
  students,
  terms,
}: {
  isTeacherOnly: boolean;
  teacherProfileId?: number | null;
  officeHours: OfficeHourRow[];
  activities: ActivityRow[];
  graduationProjects: GraduationProjectRow[];
  resources: ResourceRow[];
  brochures: BrochureRow[];
  teachers: CmsTeacher[];
  departments: CmsDepartment[];
  programs: CmsProgram[];
  students: CmsStudent[];
  terms: Array<{ id: number; academic_year: string; semester: string }>;
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.academicLife, href: '/cms/academic-life' }]);

  const officeForm = useForm({
    teacher_id: teacherProfileId ? String(teacherProfileId) : teachers[0]?.id ? String(teachers[0].id) : '',
    term_id: terms[0]?.id ? String(terms[0].id) : '',
    day: 'sunday',
    start_time: '11:00',
    end_time: '13:00',
    location: '',
  });
  const activityForm = useForm({
    department_id: '',
    title: '',
    type: 'competition',
    location: '',
    starts_at: '',
    is_public: true,
  });
  const projectForm = useForm({
    program_id: programs[0]?.id ? String(programs[0].id) : '',
    term_id: terms[0]?.id ? String(terms[0].id) : '',
    title: '',
    supervisor_id: teachers[0]?.id ? String(teachers[0].id) : '',
    status: 'proposed',
  });
  const memberForm = useForm({
    project_id: graduationProjects[0]?.id ? String(graduationProjects[0].id) : '',
    student_id: students[0]?.id ? String(students[0].id) : '',
    role: '',
    override_unit_check: false,
  });
  const resourceForm = useForm({
    department_id: '',
    subject_id: '',
    type: 'reference',
    title: '',
    author: '',
    url: '',
    is_digital: true,
    is_required: false,
  });
  const brochureForm = useForm({
    department_id: departments[0]?.id ? String(departments[0].id) : '',
    academic_year: '2026/2027',
    edition: '1',
    approved_by_teacher_id: teachers[0]?.id ? String(teachers[0].id) : '',
  });

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.nav.academicLife} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <CmsErrorBanner />
        <CmsPageGuide
          where={ar ? 'بوابة الطالب + من نحن + أرشيف داخلي' : 'Student Portal + About + Archive'}
          description={
            ar
              ? 'الساعات المكتبية والأنشطة العامة تظهر للطلاب (في صفحة «فصلي» وصفحة «من نحن»)؛ أما مشاريع التخرج والمكتبة والنشرات فهي أرشيف إداري داخلي.'
              : 'Office Hours & public Activities appear to students (My Term & About Us); Graduation Projects, Library, and Brochures are internal CMS archives.'
          }
          links={[{ label: ar ? 'صفحة من نحن' : 'About page', href: '/about', external: true }]}
        />

        <div>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{c.nav.academicLife}</h1>
          <p className="text-muted-foreground text-sm">
            {ar
              ? 'الساعات المكتبية للإرشاد الأكاديمي، الأنشطة العلمية والمسابقات البرمجية، مشاريع التخرج، المكتبة، والنشرات التعريفية'
              : 'Advising office hours, scientific activities, graduation projects, library resources, and brochures'}
          </p>
        </div>

        <Tabs defaultValue="office-hours" className="space-y-4">
          <TabsList className="flex-wrap">
            <TabsTrigger value="office-hours">{ar ? 'الساعات المكتبية' : 'Office Hours'}</TabsTrigger>
            {!isTeacherOnly && (
              <>
                <TabsTrigger value="activities">{ar ? 'الأنشطة والمسابقات' : 'Activities'}</TabsTrigger>
                <TabsTrigger value="projects">{ar ? 'مشاريع التخرج' : 'Graduation Projects'}</TabsTrigger>
                <TabsTrigger value="resources">{ar ? 'المكتبة والمراجع' : 'Library'}</TabsTrigger>
                <TabsTrigger value="brochures">{ar ? 'النشرات التعريفية' : 'Brochures'}</TabsTrigger>
              </>
            )}
          </TabsList>

          <TabsContent value="office-hours" className="space-y-4">
            <CmsPageGuide
              variant="compact"
              where={ar ? 'بوابة الطالب (فصلي)' : 'Student Portal (My Term)'}
              description={
                ar
                  ? 'تظهر هذه المواعيد تلقائياً للطالب في صفحة «فصلي» تحت بطاقة المرشد الأكاديمي.'
                  : 'Displayed automatically to advisees on their My Term page under Academic Advisor.'
              }
            />
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{ar ? 'إضافة ساعات مكتبية للإرشاد الأكاديمي' : 'Add Office Hours'}</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e: FormEvent) => {
                    e.preventDefault();
                    officeForm.post('/cms/office-hours', { preserveScroll: true, onSuccess: () => officeForm.reset('location') });
                  }}
                  className="grid gap-3 md:grid-cols-5"
                >
                  {!isTeacherOnly && (
                    <div>
                      <Label>{c.common.teacher}</Label>
                      <select
                        className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                        value={officeForm.data.teacher_id}
                        onChange={(e) => officeForm.setData('teacher_id', e.target.value)}
                      >
                        {teachers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <Label>{c.common.day}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={officeForm.data.day}
                      onChange={(e) => officeForm.setData('day', e.target.value)}
                    >
                      {['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday'].map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>{ar ? 'من' : 'Start'}</Label>
                    <Input
                      type="time"
                      value={officeForm.data.start_time}
                      onChange={(e) => officeForm.setData('start_time', e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label>{ar ? 'إلى' : 'End'}</Label>
                    <Input type="time" value={officeForm.data.end_time} onChange={(e) => officeForm.setData('end_time', e.target.value)} required />
                  </div>
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <Label>{ar ? 'المكان' : 'Location'}</Label>
                      <Input value={officeForm.data.location} onChange={(e) => officeForm.setData('location', e.target.value)} />
                    </div>
                    <Button type="submit">{c.common.add}</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
            <div className="grid gap-3 md:grid-cols-2">
              {officeHours.map((oh) => (
                <Card key={oh.id}>
                  <CardContent className="flex items-center justify-between p-4 text-sm">
                    <div>
                      <p className="font-semibold">{oh.teacher?.name}</p>
                      <p className="text-muted-foreground text-xs">
                        {oh.day} · {oh.start_time} – {oh.end_time} {oh.location ? `· ${oh.location}` : ''}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => router.delete(`/cms/office-hours/${oh.id}`, { preserveScroll: true })}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {!isTeacherOnly && (
            <>
              <TabsContent value="activities" className="space-y-4">
                <CmsPageGuide
                  variant="compact"
                  where={ar ? 'صفحة «من نحن» + فصلي' : 'About Page + My Term'}
                  description={
                    ar
                      ? 'الأنشطة المعلّمة كـ «عام» تظهر في صفحة «من نحن» على الموقع وفي لوحة الطالب «فصلي».'
                      : 'Activities marked public appear on the public About page and in students’ My Term view.'
                  }
                />
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">{ar ? 'إضافة نشاط علمي / مسابقة برمجية' : 'Add Activity / Competition'}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form
                      onSubmit={(e: FormEvent) => {
                        e.preventDefault();
                        activityForm.post('/cms/activities', { preserveScroll: true, onSuccess: () => activityForm.reset('title', 'location') });
                      }}
                      className="grid gap-3 md:grid-cols-4"
                    >
                      <div className="md:col-span-2">
                        <Label>{ar ? 'العنوان' : 'Title'}</Label>
                        <Input value={activityForm.data.title} onChange={(e) => activityForm.setData('title', e.target.value)} required />
                      </div>
                      <div>
                        <Label>{ar ? 'النوع' : 'Type'}</Label>
                        <select
                          className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                          value={activityForm.data.type}
                          onChange={(e) => activityForm.setData('type', e.target.value)}
                        >
                          <option value="competition">{ar ? 'مسابقة برمجية / علمية' : 'Competition'}</option>
                          <option value="workshop">{ar ? 'ورشة عمل' : 'Workshop'}</option>
                          <option value="seminar">{ar ? 'ندوة' : 'Seminar'}</option>
                          <option value="trip">{ar ? 'زيارة ميدانية' : 'Trip'}</option>
                          <option value="other">{ar ? 'أخرى' : 'Other'}</option>
                        </select>
                      </div>
                      <div>
                        <Label>{ar ? 'تاريخ البداية' : 'Starts At'}</Label>
                        <Input
                          type="datetime-local"
                          value={activityForm.data.starts_at}
                          onChange={(e) => activityForm.setData('starts_at', e.target.value)}
                          required
                        />
                      </div>
                      <Button type="submit" className="w-fit">
                        {c.common.save}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
                {activities.map((act) => (
                  <Card key={act.id}>
                    <CardContent className="flex items-center justify-between p-4 text-sm">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{act.title}</span>
                          <Badge variant="outline">{act.type}</Badge>
                        </div>
                        <p className="text-muted-foreground text-xs">
                          {act.location} · {act.starts_at}
                        </p>
                      </div>
                      <Badge variant="secondary">
                        {act.participants?.length ?? 0} {ar ? 'مشارك' : 'participants'}
                      </Badge>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              <TabsContent value="projects" className="space-y-4">
                <CmsPageGuide
                  variant="compact"
                  where={ar ? 'أرشيف داخلي في الإدارة' : 'Internal CMS Only'}
                  description={
                    ar
                      ? 'سجل إداري لمتابعة مشاريع التخرج والمشرفين وأعضاء الفرق (مع التحقق من الحد الأدنى للوحدات).'
                      : 'Internal administrative record for graduation projects, supervisors, and team members.'
                  }
                />
                <div className="grid gap-4 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">{ar ? 'إنشاء مشروع تخرج (6 وحدات)' : 'Create Graduation Project'}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <form
                        onSubmit={(e: FormEvent) => {
                          e.preventDefault();
                          projectForm.post('/cms/graduation-projects', { preserveScroll: true, onSuccess: () => projectForm.reset('title') });
                        }}
                        className="grid gap-3"
                      >
                        <div>
                          <Label>{ar ? 'البرنامج' : 'Program'}</Label>
                          <select
                            className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                            value={projectForm.data.program_id}
                            onChange={(e) => projectForm.setData('program_id', e.target.value)}
                          >
                            {programs.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <Label>{ar ? 'عنوان المشروع' : 'Project Title'}</Label>
                          <Input value={projectForm.data.title} onChange={(e) => projectForm.setData('title', e.target.value)} required />
                        </div>
                        <Button type="submit" className="w-fit">
                          {c.common.save}
                        </Button>
                      </form>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">{ar ? 'إضافة طالب لمشروع التخرج (شرط 100 وحدة)' : 'Assign Student to Project'}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <form
                        onSubmit={(e: FormEvent) => {
                          e.preventDefault();
                          if (!memberForm.data.project_id) return;
                          memberForm.post(`/cms/graduation-projects/${memberForm.data.project_id}/members`, { preserveScroll: true });
                        }}
                        className="grid gap-3"
                      >
                        <div>
                          <Label>{ar ? 'المشروع' : 'Project'}</Label>
                          <select
                            className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                            value={memberForm.data.project_id}
                            onChange={(e) => memberForm.setData('project_id', e.target.value)}
                          >
                            {graduationProjects.map((gp) => (
                              <option key={gp.id} value={gp.id}>
                                {gp.title}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <Label>{c.common.student}</Label>
                          <select
                            className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                            value={memberForm.data.student_id}
                            onChange={(e) => memberForm.setData('student_id', e.target.value)}
                          >
                            {students.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.student_no} — {s.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <Button type="submit" className="w-fit">
                          {c.common.add}
                        </Button>
                      </form>
                    </CardContent>
                  </Card>
                </div>

                {graduationProjects.map((gp) => (
                  <Card key={gp.id}>
                    <CardContent className="p-4 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{gp.title}</span>
                        <Badge>{gp.status}</Badge>
                      </div>
                      <p className="text-muted-foreground text-xs">
                        {gp.program?.name} · {gp.supervisor?.name ?? '—'}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {(gp.members ?? []).map((m) => (
                          <Badge key={m.id} variant="secondary">
                            {m.student?.name}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              <TabsContent value="resources" className="space-y-4">
                <CmsPageGuide
                  variant="compact"
                  where={ar ? 'أرشيف داخلي في الإدارة' : 'Internal CMS Only'}
                  description={
                    ar
                      ? 'فهرس داخلي للكتب والمراجع الرقمية المرتبطة بالأقسام والمواد (غير معروض حالياً على الموقع العام).'
                      : 'Internal catalog of library books and digital references by department/subject.'
                  }
                />
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">{ar ? 'إضافة مرجع / قاعدة بيانات للمكتبة' : 'Add Library Resource'}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form
                      onSubmit={(e: FormEvent) => {
                        e.preventDefault();
                        resourceForm.post('/cms/resources', { preserveScroll: true, onSuccess: () => resourceForm.reset('title', 'author', 'url') });
                      }}
                      className="grid gap-3 md:grid-cols-4"
                    >
                      <div className="md:col-span-2">
                        <Label>{ar ? 'العنوان' : 'Title'}</Label>
                        <Input value={resourceForm.data.title} onChange={(e) => resourceForm.setData('title', e.target.value)} required />
                      </div>
                      <div>
                        <Label>{ar ? 'النوع' : 'Type'}</Label>
                        <select
                          className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                          value={resourceForm.data.type}
                          onChange={(e) => resourceForm.setData('type', e.target.value)}
                        >
                          <option value="textbook">{ar ? 'كتاب مقرر' : 'Textbook'}</option>
                          <option value="reference">{ar ? 'مرجع علمي' : 'Reference'}</option>
                          <option value="journal">{ar ? 'دورية متخصصة' : 'Journal'}</option>
                          <option value="database">{ar ? 'قاعدة بيانات رقمية' : 'Database'}</option>
                          <option value="ebook">{ar ? 'كتاب إلكتروني' : 'E-book'}</option>
                        </select>
                      </div>
                      <div>
                        <Label>{ar ? 'القسم' : 'Department'}</Label>
                        <select
                          className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                          value={resourceForm.data.department_id}
                          onChange={(e) => resourceForm.setData('department_id', e.target.value)}
                        >
                          <option value="">{ar ? 'عام' : 'General'}</option>
                          {departments.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <Button type="submit" className="w-fit">
                        {c.common.add}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
                {resources.map((res) => (
                  <Card key={res.id}>
                    <CardContent className="flex items-center justify-between p-4 text-sm">
                      <div>
                        <span className="font-semibold">{res.title}</span> <Badge variant="outline">{res.type}</Badge>
                        <p className="text-muted-foreground text-xs">{res.department?.name ?? (ar ? 'المكتبة العامة' : 'General Library')}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => router.delete(`/cms/resources/${res.id}`, { preserveScroll: true })}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              <TabsContent value="brochures" className="space-y-4">
                <CmsPageGuide
                  variant="compact"
                  where={ar ? 'أرشيف داخلي في الإدارة' : 'Internal CMS Only'}
                  description={
                    ar
                      ? 'توثيق إصدارات الأدلة والنشرات الأكاديمية المعتمدة لكل قسم وعام جامعي.'
                      : 'Internal log of approved departmental brochures and academic editions.'
                  }
                />
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">{ar ? 'إصدار واعتماد النشرة التعريفية' : 'Publish Department Brochure'}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form
                      onSubmit={(e: FormEvent) => {
                        e.preventDefault();
                        brochureForm.post('/cms/brochures', { preserveScroll: true });
                      }}
                      className="grid gap-3 md:grid-cols-4"
                    >
                      <div>
                        <Label>{c.common.department}</Label>
                        <select
                          className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                          value={brochureForm.data.department_id}
                          onChange={(e) => brochureForm.setData('department_id', e.target.value)}
                        >
                          {departments.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <Label>{ar ? 'العام الجامعي' : 'Academic Year'}</Label>
                        <Input
                          value={brochureForm.data.academic_year}
                          onChange={(e) => brochureForm.setData('academic_year', e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <Label>{ar ? 'الإصدار' : 'Edition'}</Label>
                        <Input value={brochureForm.data.edition} onChange={(e) => brochureForm.setData('edition', e.target.value)} required />
                      </div>
                      <div className="flex items-end">
                        <Button type="submit" className="w-full">
                          {c.common.save}
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
                {brochures.map((b) => (
                  <Card key={b.id}>
                    <CardContent className="flex items-center justify-between p-4 text-sm">
                      <div>
                        <span className="font-semibold">{b.department?.name}</span> — {b.academic_year} (
                        {ar ? `الإصدار ${b.edition}` : `Edition ${b.edition}`})
                        <p className="text-muted-foreground text-xs">
                          {ar ? 'اعتماد رئيس القسم:' : 'Approved by:'} {b.approved_by_teacher?.name ?? '—'}
                        </p>
                      </div>
                      <Badge variant="secondary">{b.approved_at ?? '—'}</Badge>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>
            </>
          )}
        </Tabs>
      </div>
    </AppLayout>
  );
}
