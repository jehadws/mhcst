import CmsErrorBanner from '@/components/cms/cms-error-banner';
import CmsPageGuide from '@/components/cms/cms-page-guide';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsStudent, CmsSubject } from '@/types/cms';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

interface GradeAppealRow {
  id: number;
  kind: string;
  submitted_via: string;
  reason: string;
  status: string;
  student?: { name: string } | null;
  enrollment?: { subject?: { name: string } | null } | null;
}

interface ConductCaseRow {
  id: number;
  type: string;
  description: string;
  status: string;
  student?: { name: string } | null;
}

interface SupportRecordRow {
  id: number;
  type: string;
  notes?: string | null;
  opened_at: string;
  student?: { name: string } | null;
}

interface StatusChangeRow {
  id: number;
  from_status: string;
  to_status: string;
  reason?: string | null;
  effective_date: string;
  student?: { name: string } | null;
}

interface TransferCreditRow {
  id: number;
  source_institution: string;
  source_course_name: string;
  credits_awarded: number;
  status: string;
  student?: { name: string } | null;
  subject?: { code: string } | null;
}

export default function StudentServicesIndex({
  gradeAppeals,
  conductCases,
  supportRecords,
  statusChanges,
  transferCredits,
  students,
  subjects,
  terms,
}: {
  gradeAppeals: GradeAppealRow[];
  conductCases: ConductCaseRow[];
  supportRecords: SupportRecordRow[];
  statusChanges: StatusChangeRow[];
  transferCredits: TransferCreditRow[];
  students: CmsStudent[];
  subjects: CmsSubject[];
  terms: Array<{ id: number; academic_year: string; semester: string }>;
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.studentServices, href: '/cms/student-services' }]);

  const conductForm = useForm({
    student_id: students[0]?.id ? String(students[0].id) : '',
    type: 'academic_integrity',
    incident_date: '',
    description: '',
  });
  const supportForm = useForm({
    student_id: students[0]?.id ? String(students[0].id) : '',
    type: 'excellence_program',
    opened_at: new Date().toISOString().slice(0, 10),
    notes: '',
  });
  const statusForm = useForm({
    student_id: students[0]?.id ? String(students[0].id) : '',
    term_id: terms[0]?.id ? String(terms[0].id) : '',
    to_status: 'suspended',
    effective_date: new Date().toISOString().slice(0, 10),
    reason: '',
  });
  const transferForm = useForm({
    student_id: students[0]?.id ? String(students[0].id) : '',
    subject_id: subjects[0]?.id ? String(subjects[0].id) : '',
    source_institution: '',
    source_course_name: '',
    credits_awarded: '3',
    status: 'approved',
  });

  const submitConduct = (e: FormEvent) => {
    e.preventDefault();
    conductForm.post('/cms/conduct-cases', { preserveScroll: true, onSuccess: () => conductForm.reset('description') });
  };
  const submitSupport = (e: FormEvent) => {
    e.preventDefault();
    supportForm.post('/cms/support-records', { preserveScroll: true, onSuccess: () => supportForm.reset('notes') });
  };
  const submitStatus = (e: FormEvent) => {
    e.preventDefault();
    statusForm.post('/cms/status-changes', { preserveScroll: true, onSuccess: () => statusForm.reset('reason') });
  };
  const submitTransfer = (e: FormEvent) => {
    e.preventDefault();
    transferForm.post('/cms/transfer-credits', {
      preserveScroll: true,
      onSuccess: () => transferForm.reset('source_institution', 'source_course_name'),
    });
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.nav.studentServices} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <CmsErrorBanner />
        <CmsPageGuide
          where={ar ? 'طلبات الطلاب + سجل داخلي' : 'Student Requests + Internal'}
          description={
            ar
              ? 'التظلمات يرسلها الطلاب من صفحة «درجاتي» فتصل هنا للبتّ فيها، وتغيير الحالة يحدّث حالة الطالب فعلياً؛ بقية التبويبات سجلات إدارية داخلية.'
              : 'Grade Appeals come from students’ My Grades page; Status Changes update the student record; the remaining tabs are internal affairs logs.'
          }
          links={[{ label: c.nav.students, href: '/cms/students' }]}
        />

        <div>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{c.nav.studentServices}</h1>
          <p className="text-muted-foreground text-sm">
            {ar
              ? 'إدارة طلبات التظلم ومراجعة الدرجات، ميثاق السلوك، الرعاية الطلابية، إيقاف القيد، ومعادلة المقررات'
              : 'Grade appeals, conduct cases, student support, status changes, and transfer credits'}
          </p>
        </div>

        <Tabs defaultValue="appeals" className="space-y-4">
          <TabsList className="flex-wrap">
            <TabsTrigger value="appeals">{ar ? 'التظلمات ومراجعة النتائج' : 'Grade Appeals'}</TabsTrigger>
            <TabsTrigger value="conduct">{ar ? 'ميثاق السلوك' : 'Conduct Cases'}</TabsTrigger>
            <TabsTrigger value="support">{ar ? 'الرعاية الطلابية' : 'Student Support'}</TabsTrigger>
            <TabsTrigger value="status">{ar ? 'إيقاف القيد والحالات' : 'Status Changes'}</TabsTrigger>
            <TabsTrigger value="transfers">{ar ? 'معادلة المقررات' : 'Transfer Credits'}</TabsTrigger>
          </TabsList>

          <TabsContent value="appeals" className="space-y-4">
            <CmsPageGuide
              variant="compact"
              where={ar ? 'مرسل من بوابة الطالب (درجاتي)' : 'From Student Portal (My Grades)'}
              description={
                ar
                  ? 'عندما يرفع الطالب تظلماً على درجة من حسابه يظهر هنا لمراجعته وقبوله أو رفضه.'
                  : 'Appeals submitted by students from My Grades arrive here for review and decision.'
              }
            />
            {gradeAppeals.length === 0 ? (
              <Card>
                <CardContent className="text-muted-foreground p-8 text-center text-sm">{c.common.noRecords}</CardContent>
              </Card>
            ) : (
              gradeAppeals.map((appeal) => (
                <Card key={appeal.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{appeal.student?.name}</span>
                        <Badge variant="outline">{appeal.kind}</Badge>
                        <Badge variant="secondary">{appeal.submitted_via}</Badge>
                        <Badge>{appeal.status}</Badge>
                      </div>
                      <p className="text-muted-foreground text-xs">{appeal.enrollment?.subject?.name ?? '—'}</p>
                      <p className="text-sm">{appeal.reason}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => router.patch(`/cms/grade-appeals/${appeal.id}`, { status: 'under_review' }, { preserveScroll: true })}
                      >
                        {ar ? 'قيد المراجعة' : 'Review'}
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => router.patch(`/cms/grade-appeals/${appeal.id}`, { status: 'accepted' }, { preserveScroll: true })}
                      >
                        {ar ? 'قبول' : 'Accept'}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => router.patch(`/cms/grade-appeals/${appeal.id}`, { status: 'rejected' }, { preserveScroll: true })}
                      >
                        {ar ? 'رفض' : 'Reject'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="conduct" className="space-y-4">
            <CmsPageGuide
              variant="compact"
              where={ar ? 'سجل داخلي في الإدارة' : 'Internal CMS Only'}
              description={
                ar
                  ? 'لتسجيل المخالفات السلوكية والأكاديمية والقرارات الصادرة بحقها.'
                  : 'Internal disciplinary and academic integrity case log.'
              }
            />
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{ar ? 'فتح حالة سلوكية / أمانة علمية' : 'Open Conduct Case'}</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={submitConduct} className="grid gap-3 md:grid-cols-3">
                  <div>
                    <Label>{c.common.student}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={conductForm.data.student_id}
                      onChange={(e) => conductForm.setData('student_id', e.target.value)}
                    >
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.student_no} — {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>{ar ? 'النوع' : 'Type'}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={conductForm.data.type}
                      onChange={(e) => conductForm.setData('type', e.target.value)}
                    >
                      <option value="academic_integrity">{ar ? 'الأمانة العلمية' : 'Academic Integrity'}</option>
                      <option value="behavior">{ar ? 'سلوكي' : 'Behavior'}</option>
                      <option value="attendance">{ar ? 'الحضور والمواظبة' : 'Attendance'}</option>
                      <option value="other">{ar ? 'أخرى' : 'Other'}</option>
                    </select>
                  </div>
                  <div>
                    <Label>{ar ? 'تاريخ الواقعة' : 'Incident Date'}</Label>
                    <Input
                      type="date"
                      value={conductForm.data.incident_date}
                      onChange={(e) => conductForm.setData('incident_date', e.target.value)}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <Label>{ar ? 'التفاصيل' : 'Description'}</Label>
                    <Textarea
                      rows={2}
                      value={conductForm.data.description}
                      onChange={(e) => conductForm.setData('description', e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-fit">
                    {c.common.save}
                  </Button>
                </form>
              </CardContent>
            </Card>
            {conductCases.map((item) => (
              <Card key={item.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{item.student?.name}</span>
                      <Badge variant="outline">{item.type}</Badge>
                      <Badge>{item.status}</Badge>
                    </div>
                    <p className="text-muted-foreground mt-1 text-sm">{item.description}</p>
                  </div>
                  {item.status === 'open' && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => router.patch(`/cms/conduct-cases/${item.id}`, { status: 'decided' }, { preserveScroll: true })}
                      >
                        {ar ? 'حسم' : 'Decide'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => router.patch(`/cms/conduct-cases/${item.id}`, { status: 'dismissed' }, { preserveScroll: true })}
                      >
                        {ar ? 'إغلاق' : 'Dismiss'}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="support" className="space-y-4">
            <CmsPageGuide
              variant="compact"
              where={ar ? 'سجل داخلي في الإدارة' : 'Internal CMS Only'}
              description={
                ar
                  ? 'لتوثيق حالات الرعاية الطلابية أو برامج التفوق والدعم الأكاديمي.'
                  : 'Internal log for student support, advising follow-ups, and excellence programs.'
              }
            />
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{ar ? 'إضافة سجل رعاية طلابية' : 'Add Student Support Record'}</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={submitSupport} className="grid gap-3 md:grid-cols-3">
                  <div>
                    <Label>{c.common.student}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={supportForm.data.student_id}
                      onChange={(e) => supportForm.setData('student_id', e.target.value)}
                    >
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.student_no} — {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>{ar ? 'البرنامج / الخدمة' : 'Program / Service'}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={supportForm.data.type}
                      onChange={(e) => supportForm.setData('type', e.target.value)}
                    >
                      <option value="excellence_program">{ar ? 'رعاية المتفوقين' : 'Excellence Program'}</option>
                      <option value="remedial_program">{ar ? 'دعم المتعثرين' : 'Remedial Program'}</option>
                      <option value="accommodation">{ar ? 'تسهيلات ذوي الإعاقة' : 'Disability Accommodation'}</option>
                      <option value="health_service">{ar ? 'خدمات صحية' : 'Health Service'}</option>
                      <option value="counseling">{ar ? 'إرشاد وتوجيه' : 'Counseling'}</option>
                    </select>
                  </div>
                  <div>
                    <Label>{ar ? 'تاريخ الفتح' : 'Opened At'}</Label>
                    <Input
                      type="date"
                      value={supportForm.data.opened_at}
                      onChange={(e) => supportForm.setData('opened_at', e.target.value)}
                      required
                    />
                  </div>
                  <div className="md:col-span-3">
                    <Label>{ar ? 'ملاحظات' : 'Notes'}</Label>
                    <Textarea rows={2} value={supportForm.data.notes} onChange={(e) => supportForm.setData('notes', e.target.value)} />
                  </div>
                  <Button type="submit" className="w-fit">
                    {c.common.save}
                  </Button>
                </form>
              </CardContent>
            </Card>
            {supportRecords.map((rec) => (
              <Card key={rec.id}>
                <CardContent className="flex items-center justify-between p-4 text-sm">
                  <div>
                    <span className="font-semibold">{rec.student?.name}</span> — <Badge variant="outline">{rec.type}</Badge>
                    <p className="text-muted-foreground mt-1 text-xs">{rec.notes}</p>
                  </div>
                  <span className="text-muted-foreground text-xs">{rec.opened_at}</span>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="status" className="space-y-4">
            <CmsPageGuide
              variant="compact"
              where={ar ? 'يحدّث ملف الطالب مباشرة' : 'Updates Student Status'}
              description={
                ar
                  ? 'توثيق إيقاف القيد أو السحب أو التخرج مع تعديل حالة الطالب تلقائياً في النظام.'
                  : 'Records suspension, withdrawal, or graduation and automatically updates the student’s status.'
              }
            />
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{ar ? 'تغيير حالة القيد (إيقاف قيد / انسحاب / تخرج / عودة)' : 'Record Status Change'}</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={submitStatus} className="grid gap-3 md:grid-cols-4">
                  <div>
                    <Label>{c.common.student}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={statusForm.data.student_id}
                      onChange={(e) => statusForm.setData('student_id', e.target.value)}
                    >
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.student_no} — {s.name} ({s.status})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>{ar ? 'الحالة الجديدة' : 'New Status'}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={statusForm.data.to_status}
                      onChange={(e) => statusForm.setData('to_status', e.target.value)}
                    >
                      <option value="suspended">{ar ? 'إيقاف قيد' : 'Suspended'}</option>
                      <option value="withdrawn">{ar ? 'منسحب' : 'Withdrawn'}</option>
                      <option value="active">{ar ? 'عودة للدراسة (نشط)' : 'Active (Return)'}</option>
                      <option value="graduated">{ar ? 'خريج' : 'Graduated'}</option>
                    </select>
                  </div>
                  <div>
                    <Label>{ar ? 'تاريخ السريان' : 'Effective Date'}</Label>
                    <Input
                      type="date"
                      value={statusForm.data.effective_date}
                      onChange={(e) => statusForm.setData('effective_date', e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label>{ar ? 'السبب' : 'Reason'}</Label>
                    <Input value={statusForm.data.reason} onChange={(e) => statusForm.setData('reason', e.target.value)} />
                  </div>
                  <Button type="submit" className="w-fit">
                    {c.common.save}
                  </Button>
                </form>
              </CardContent>
            </Card>
            {statusChanges.map((sc) => (
              <Card key={sc.id}>
                <CardContent className="flex items-center justify-between p-4 text-sm">
                  <div>
                    <span className="font-semibold">{sc.student?.name}</span>: <Badge variant="outline">{sc.from_status}</Badge> →{' '}
                    <Badge>{sc.to_status}</Badge>
                    {sc.reason && <p className="text-muted-foreground mt-1 text-xs">{sc.reason}</p>}
                  </div>
                  <span className="text-muted-foreground text-xs">{sc.effective_date}</span>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="transfers" className="space-y-4">
            <CmsPageGuide
              variant="compact"
              where={ar ? 'سجل داخلي في الإدارة' : 'Internal CMS Only'}
              description={
                ar
                  ? 'تسجيل معادلة المقررات للطلاب المنتقلين من مؤسسات أخرى.'
                  : 'Internal record of transferred credits and course equivalencies for transfer students.'
              }
            />
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{ar ? 'تسجيل معادلة مقرر لطالب منتقل' : 'Record Transfer Credit Equivalency'}</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={submitTransfer} className="grid gap-3 md:grid-cols-3">
                  <div>
                    <Label>{c.common.student}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={transferForm.data.student_id}
                      onChange={(e) => transferForm.setData('student_id', e.target.value)}
                    >
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.student_no} — {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>{ar ? 'المقرر المعادل بالكلية' : 'Equivalent Subject'}</Label>
                    <select
                      className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                      value={transferForm.data.subject_id}
                      onChange={(e) => transferForm.setData('subject_id', e.target.value)}
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.code} — {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>{ar ? 'المؤسسة السابقة' : 'Source Institution'}</Label>
                    <Input
                      value={transferForm.data.source_institution}
                      onChange={(e) => transferForm.setData('source_institution', e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label>{ar ? 'اسم المقرر السابق' : 'Source Course Name'}</Label>
                    <Input
                      value={transferForm.data.source_course_name}
                      onChange={(e) => transferForm.setData('source_course_name', e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label>{ar ? 'الوحدات المعتمدة' : 'Credits Awarded'}</Label>
                    <Input
                      type="number"
                      min="0"
                      value={transferForm.data.credits_awarded}
                      onChange={(e) => transferForm.setData('credits_awarded', e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex items-end">
                    <Button type="submit" className="w-full">
                      {c.common.save}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
            {transferCredits.map((tc) => (
              <Card key={tc.id}>
                <CardContent className="flex items-center justify-between p-4 text-sm">
                  <div>
                    <span className="font-semibold">{tc.student?.name}</span> — {tc.subject?.code} ({tc.credits_awarded} {ar ? 'وحدات' : 'cr'})
                    <p className="text-muted-foreground text-xs">
                      {tc.source_institution} · {tc.source_course_name}
                    </p>
                  </div>
                  <Badge>{tc.status}</Badge>
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
