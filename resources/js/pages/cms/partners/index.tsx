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
import { CmsDepartment, CmsStudent, CmsTeacher } from '@/types/cms';
import { Head, router, useForm } from '@inertiajs/react';
import { Briefcase, Handshake, Plus, Trash2 } from 'lucide-react';
import { FormEvent } from 'react';

interface PartnerRow {
  id: number;
  name: string;
  name_en?: string | null;
  type: string;
  description?: string | null;
  departments: Array<{ id: number; name: string; pivot: { scope?: string | null } }>;
  field_trainings_count: number;
  graduate_outcomes_count: number;
}

interface FieldTrainingRow {
  id: number;
  status: string;
  hours_completed: number;
  evaluation_score?: string | null;
  site_supervisor?: string | null;
  enrollment?: { student?: { student_no: string; name: string }; subject?: { code: string; name: string } };
  partner?: { name: string } | null;
  academic_supervisor?: { name: string } | null;
}

interface GraduateOutcomeRow {
  id: number;
  employer_name?: string | null;
  job_title?: string | null;
  started_on?: string | null;
  source: string;
  student?: { student_no: string; name: string };
  partner?: { name: string } | null;
}

export default function PartnersIndex({
  partners,
  departments,
  fieldTrainings,
  graduateOutcomes,
  enrollments,
  students,
  teachers,
}: {
  partners: PartnerRow[];
  departments: CmsDepartment[];
  fieldTrainings: FieldTrainingRow[];
  graduateOutcomes: GraduateOutcomeRow[];
  enrollments: Array<{ id: number; student?: { student_no: string; name: string }; subject?: { code: string; name: string } }>;
  students: CmsStudent[];
  teachers: CmsTeacher[];
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.partners, href: '/cms/partners' }]);

  const partnerForm = useForm({ name: '', name_en: '', type: 'training_provider', description: '', contact_name: '', contact_phone: '' });
  const linkForm = useForm({
    partner_id: partners[0]?.id ? String(partners[0].id) : '',
    department_id: departments[0]?.id ? String(departments[0].id) : '',
    scope: '',
  });
  const trainingForm = useForm({
    enrollment_id: enrollments[0]?.id ? String(enrollments[0].id) : '',
    partner_id: partners[0]?.id ? String(partners[0].id) : '',
    academic_supervisor_id: teachers[0]?.id ? String(teachers[0].id) : '',
    site_supervisor: '',
    starts_on: '',
    ends_on: '',
    hours_completed: '0',
    status: 'active',
  });
  const outcomeForm = useForm({
    student_id: students[0]?.id ? String(students[0].id) : '',
    partner_id: '',
    employer_name: '',
    job_title: '',
    started_on: '',
    source: 'department_partnership',
  });

  const submitPartner = (e: FormEvent) => {
    e.preventDefault();
    partnerForm.post('/cms/partners', { preserveScroll: true, onSuccess: () => partnerForm.reset() });
  };

  const submitLink = (e: FormEvent) => {
    e.preventDefault();
    if (!linkForm.data.partner_id) return;
    linkForm.post(`/cms/partners/${linkForm.data.partner_id}/departments`, { preserveScroll: true, onSuccess: () => linkForm.reset('scope') });
  };

  const submitTraining = (e: FormEvent) => {
    e.preventDefault();
    trainingForm.post('/cms/field-trainings', { preserveScroll: true });
  };

  const submitOutcome = (e: FormEvent) => {
    e.preventDefault();
    outcomeForm.post('/cms/graduate-outcomes', { preserveScroll: true, onSuccess: () => outcomeForm.reset('employer_name', 'job_title') });
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.nav.partners} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <CmsErrorBanner />
        <CmsPageGuide
          where={ar ? 'الموقع العام + سجل داخلي' : 'Public Site + Internal'}
          description={
            ar
              ? 'الشركاء المرتبطون بقسم يظهرون في صفحة الأقسام للزوار؛ أما متابعة التدريب الميداني وتوظيف الخريجين فهي سجلات إدارية داخلية.'
              : 'Partners linked to a department appear publicly on the Departments page; Field Training and Graduate Outcomes are internal CMS tracking.'
          }
          links={[{ label: ar ? 'عرض في الموقع' : 'View on site', href: '/departments', external: true }]}
        />

        <div>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{c.nav.partners}</h1>
          <p className="text-muted-foreground text-sm">
            {ar
              ? 'إدارة الشراكات المهنية (مثل شركة السلامة الدولية)، التدريب الميداني (5 وحدات)، ومتابعة توظيف الخريجين'
              : 'Industry partners, field training (5 units), and graduate employment outcomes'}
          </p>
        </div>

        <Tabs defaultValue="partners" className="space-y-4">
          <TabsList>
            <TabsTrigger value="partners">{ar ? 'الشركاء والاتفاقيات' : 'Partners & Agreements'}</TabsTrigger>
            <TabsTrigger value="training">{ar ? 'التدريب الميداني' : 'Field Training'}</TabsTrigger>
            <TabsTrigger value="outcomes">{ar ? 'توظيف الخريجين' : 'Graduate Outcomes'}</TabsTrigger>
          </TabsList>

          <TabsContent value="partners" className="space-y-6">
            <CmsPageGuide
              variant="compact"
              where={ar ? 'الموقع العام' : 'Public Site'}
              description={
                ar
                  ? 'أضف جهة التدريب ثم اربطها بالقسم الأكاديمي لتظهر كشريك تحت القسم في صفحة الأقسام.'
                  : 'Add an organization and link it to a department so it appears as a partner on the public Departments page.'
              }
            />
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">{ar ? 'إضافة شريك جديد' : 'Add Partner'}</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={submitPartner} className="grid gap-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label>{ar ? 'اسم الجهة (عربي)' : 'Name (AR)'}</Label>
                        <Input value={partnerForm.data.name} onChange={(e) => partnerForm.setData('name', e.target.value)} required />
                      </div>
                      <div>
                        <Label>{ar ? 'اسم الجهة (إنجليزي)' : 'Name (EN)'}</Label>
                        <Input value={partnerForm.data.name_en} onChange={(e) => partnerForm.setData('name_en', e.target.value)} />
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label>{ar ? 'النوع' : 'Type'}</Label>
                        <select
                          className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                          value={partnerForm.data.type}
                          onChange={(e) => partnerForm.setData('type', e.target.value)}
                        >
                          <option value="training_provider">{ar ? 'جهة تدريب ميداني' : 'Training Provider'}</option>
                          <option value="employer">{ar ? 'جهة توظيف' : 'Employer'}</option>
                          <option value="industry">{ar ? 'قطاع صناعي' : 'Industry'}</option>
                          <option value="government">{ar ? 'قطاع عام' : 'Government'}</option>
                          <option value="academic">{ar ? 'مؤسسة أكاديمية' : 'Academic'}</option>
                        </select>
                      </div>
                      <div>
                        <Label>{ar ? 'الوصف' : 'Description'}</Label>
                        <Input value={partnerForm.data.description} onChange={(e) => partnerForm.setData('description', e.target.value)} />
                      </div>
                    </div>
                    <Button type="submit" disabled={partnerForm.processing} className="w-fit gap-2">
                      <Plus className="h-4 w-4" />
                      {c.common.add}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">{ar ? 'ربط شريك بقسم علمي' : 'Link Partner to Department'}</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={submitLink} className="grid gap-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label>{ar ? 'الشريك' : 'Partner'}</Label>
                        <select
                          className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                          value={linkForm.data.partner_id}
                          onChange={(e) => linkForm.setData('partner_id', e.target.value)}
                        >
                          {partners.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <Label>{ar ? 'القسم' : 'Department'}</Label>
                        <select
                          className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                          value={linkForm.data.department_id}
                          onChange={(e) => linkForm.setData('department_id', e.target.value)}
                        >
                          {departments.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <Label>{ar ? 'نطاق الاتفاقية' : 'Agreement Scope'}</Label>
                      <Input
                        value={linkForm.data.scope}
                        onChange={(e) => linkForm.setData('scope', e.target.value)}
                        placeholder={ar ? 'مثال: التدريب العملي على الوقاية ومكافحة الحرائق' : 'Scope of cooperation'}
                      />
                    </div>
                    <Button type="submit" disabled={linkForm.processing} className="w-fit gap-2">
                      <Handshake className="h-4 w-4" />
                      {ar ? 'ربط الاتفاقية' : 'Link Agreement'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {partners.map((partner) => (
                <Card key={partner.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{partner.name}</CardTitle>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => router.delete(`/cms/partners/${partner.id}`, { preserveScroll: true })}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    <p className="text-muted-foreground">{partner.description || c.common.noDescription}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {partner.departments.map((d) => (
                        <Badge key={d.id} variant="secondary">
                          {d.name}
                          {d.pivot.scope ? ` — ${d.pivot.scope}` : ''}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="training" className="space-y-4">
            <CmsPageGuide
              variant="compact"
              where={ar ? 'سجل داخلي في الإدارة' : 'Internal CMS Only'}
              description={
                ar
                  ? 'لتوثيق ساعات التدريب الميداني وتقييم جهة التدريب لكل طالب مسجل في مادة تدريب ميداني.'
                  : 'Internal record for tracking student internship hours, site supervisors, and evaluations.'
              }
            />
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{ar ? 'تسجيل تدريب ميداني لطالب' : 'Record Field Training'}</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={submitTraining} className="grid gap-3 md:grid-cols-4">
                  <div className="md:col-span-2">
                    <Label>{ar ? 'القيد الدراسي (الطالب / المقرر)' : 'Enrollment'}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={trainingForm.data.enrollment_id}
                      onChange={(e) => trainingForm.setData('enrollment_id', e.target.value)}
                    >
                      {enrollments.map((enr) => (
                        <option key={enr.id} value={enr.id}>
                          {enr.student?.student_no} — {enr.student?.name} ({enr.subject?.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>{ar ? 'جهة التدريب' : 'Partner'}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={trainingForm.data.partner_id}
                      onChange={(e) => trainingForm.setData('partner_id', e.target.value)}
                    >
                      <option value="">—</option>
                      {partners.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>{ar ? 'المشرف الأكاديمي' : 'Academic Supervisor'}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={trainingForm.data.academic_supervisor_id}
                      onChange={(e) => trainingForm.setData('academic_supervisor_id', e.target.value)}
                    >
                      <option value="">—</option>
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>{ar ? 'المشرف الميداني' : 'Site Supervisor'}</Label>
                    <Input value={trainingForm.data.site_supervisor} onChange={(e) => trainingForm.setData('site_supervisor', e.target.value)} />
                  </div>
                  <div>
                    <Label>{ar ? 'الساعات المنجزة' : 'Hours'}</Label>
                    <Input
                      type="number"
                      min="0"
                      value={trainingForm.data.hours_completed}
                      onChange={(e) => trainingForm.setData('hours_completed', e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>{ar ? 'الحالة' : 'Status'}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={trainingForm.data.status}
                      onChange={(e) => trainingForm.setData('status', e.target.value)}
                    >
                      <option value="planned">{ar ? 'مخطط' : 'Planned'}</option>
                      <option value="active">{ar ? 'جاري' : 'Active'}</option>
                      <option value="completed">{ar ? 'مكتمل' : 'Completed'}</option>
                      <option value="cancelled">{ar ? 'ملغى' : 'Cancelled'}</option>
                    </select>
                  </div>
                  <div className="flex items-end">
                    <Button type="submit" disabled={trainingForm.processing} className="w-full">
                      {c.common.save}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-0">
                <table className="w-full text-start text-sm">
                  <thead className="bg-muted text-muted-foreground border-b text-xs">
                    <tr>
                      <th className="p-3 text-start">{c.common.student}</th>
                      <th className="p-3 text-start">{c.common.subject}</th>
                      <th className="p-3 text-start">{ar ? 'الشريك' : 'Partner'}</th>
                      <th className="p-3 text-center">{ar ? 'الساعات' : 'Hours'}</th>
                      <th className="p-3 text-center">{c.common.status}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {fieldTrainings.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-muted-foreground p-6 text-center">
                          {c.common.noRecords}
                        </td>
                      </tr>
                    ) : (
                      fieldTrainings.map((ft) => (
                        <tr key={ft.id}>
                          <td className="p-3">{ft.enrollment?.student?.name}</td>
                          <td className="p-3 text-xs">{ft.enrollment?.subject?.name}</td>
                          <td className="p-3 text-xs">{ft.partner?.name ?? '—'}</td>
                          <td className="p-3 text-center">{ft.hours_completed}</td>
                          <td className="p-3 text-center">
                            <Badge variant="outline">{ft.status}</Badge>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="outcomes" className="space-y-4">
            <CmsPageGuide
              variant="compact"
              where={ar ? 'سجل داخلي في الإدارة' : 'Internal CMS Only'}
              description={
                ar
                  ? 'لتوثيق أماكن عمل الخريجين وربطها بالشركاء لمتابعة نسب التوظيف.'
                  : 'Internal archive tracking graduate jobs and employers for placement follow-up.'
              }
            />
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{ar ? 'تسجيل توظيف خريج' : 'Record Graduate Employment'}</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={submitOutcome} className="grid gap-3 md:grid-cols-4">
                  <div>
                    <Label>{c.common.student}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={outcomeForm.data.student_id}
                      onChange={(e) => outcomeForm.setData('student_id', e.target.value)}
                    >
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.student_no} — {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>{ar ? 'جهة العمل' : 'Employer'}</Label>
                    <Input value={outcomeForm.data.employer_name} onChange={(e) => outcomeForm.setData('employer_name', e.target.value)} />
                  </div>
                  <div>
                    <Label>{ar ? 'المسمى الوظيفي' : 'Job Title'}</Label>
                    <Input value={outcomeForm.data.job_title} onChange={(e) => outcomeForm.setData('job_title', e.target.value)} />
                  </div>
                  <div className="flex items-end">
                    <Button type="submit" disabled={outcomeForm.processing} className="w-full gap-2">
                      <Briefcase className="h-4 w-4" />
                      {c.common.save}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-0">
                <table className="w-full text-start text-sm">
                  <thead className="bg-muted text-muted-foreground border-b text-xs">
                    <tr>
                      <th className="p-3 text-start">{c.common.student}</th>
                      <th className="p-3 text-start">{ar ? 'جهة العمل' : 'Employer'}</th>
                      <th className="p-3 text-start">{ar ? 'المسمى الوظيفي' : 'Job Title'}</th>
                      <th className="p-3 text-end">{c.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {graduateOutcomes.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-muted-foreground p-6 text-center">
                          {c.common.noRecords}
                        </td>
                      </tr>
                    ) : (
                      graduateOutcomes.map((go) => (
                        <tr key={go.id}>
                          <td className="p-3">{go.student?.name}</td>
                          <td className="p-3">{go.employer_name || go.partner?.name || '—'}</td>
                          <td className="p-3">{go.job_title || '—'}</td>
                          <td className="p-3 text-end">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive"
                              onClick={() => router.delete(`/cms/graduate-outcomes/${go.id}`, { preserveScroll: true })}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
