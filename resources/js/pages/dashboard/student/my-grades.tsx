import { PendingApprovalBanner, StudentNotLinkedCard, StudentProfileHeader, type StudentProfile } from '@/components/dashboard/student';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useSite } from '@/context/site-context';
import AppLayout from '@/layouts/app-layout';
import { enrollmentStatusLabel, semesterLabel } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { Award, FileText } from 'lucide-react';
import { FormEvent } from 'react';

interface GradeDetails {
  midterm: string | null;
  final: string | null;
  assignments: string | null;
  projects: string | null;
  participation: string | null;
  total: string | null;
  grade_letter: string | null;
  entered_at: string | null;
}

interface GradeRow {
  id: number;
  status: string;
  academic_year: string;
  semester: string;
  subject: { id: number; code: string; name: string; credits: number } | null;
  grade: GradeDetails | null;
}

interface AppealRow {
  id: number;
  subject?: string | null;
  subject_code?: string | null;
  kind: string;
  submitted_via: string;
  reason: string;
  status: string;
  resolution?: string | null;
  created_at?: string | null;
}

interface MyGradesProps {
  student: StudentProfile | null;
  grades: GradeRow[];
  gpa: number | null;
  appeals?: AppealRow[];
  assessmentComponents?: Array<{ code: string; name: string; weight_percent: number }>;
}

export default function MyGrades({ student, grades, gpa, appeals = [], assessmentComponents = [] }: MyGradesProps) {
  const { t, locale } = useSite();
  const c = t.cms;
  const ar = locale === 'ar';

  const appealForm = useForm({
    enrollment_id: grades[0]?.id ? String(grades[0].id) : '',
    kind: 'grade_review',
    submitted_via: 'registrar',
    reason: '',
  });

  const submitAppeal = (e: FormEvent) => {
    e.preventDefault();
    appealForm.post(route('dashboard.grade-appeals.store'), {
      preserveScroll: true,
      onSuccess: () => appealForm.reset('reason'),
    });
  };

  const termGroups = new Map<string, GradeRow[]>();
  for (const row of grades) {
    const key = `${row.academic_year} · ${semesterLabel(c, row.semester)}`;
    termGroups.set(key, [...(termGroups.get(key) ?? []), row]);
  }

  const breadcrumbs: BreadcrumbItem[] = [
    { title: t.dashboard.sidebar.items.dashboard, href: '/dashboard' },
    { title: c.myStudies.grades, href: '/dashboard/my-grades' },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.myStudies.grades} />
      <div className="space-y-6 px-4 py-6">
        {student === null ? (
          <StudentNotLinkedCard locale={locale} />
        ) : (
          <div className="space-y-6">
            {student.status === 'pending' && <PendingApprovalBanner locale={locale} />}
            <StudentProfileHeader locale={locale} student={student} transcriptUrl={route('dashboard.my-transcript')} />

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Award className="h-4 w-4" />
                  {c.myStudies.gpa}
                </CardTitle>
                {assessmentComponents.length > 0 && (
                  <CardDescription>{assessmentComponents.map((comp) => `${comp.name} (${comp.weight_percent}%)`).join(' · ')}</CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{gpa === null ? '—' : gpa.toFixed(2)}</p>
              </CardContent>
            </Card>

            {termGroups.size === 0 ? (
              <Card>
                <CardContent className="text-muted-foreground flex flex-col items-center gap-2 p-8 text-center">
                  <FileText className="h-8 w-8 opacity-50" />
                  {c.common.noRecords}
                </CardContent>
              </Card>
            ) : (
              [...termGroups.entries()].map(([termKey, termGrades]) => (
                <Card key={termKey}>
                  <CardHeader>
                    <CardTitle className="text-base">{termKey}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="divide-y">
                      {termGrades.map((row) => (
                        <li key={row.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{row.subject?.name ?? c.common.notSpecified}</p>
                            <p className="text-muted-foreground text-xs">{row.subject?.code}</p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <Badge variant={row.status === 'completed' ? 'secondary' : 'outline'}>{enrollmentStatusLabel(c, row.status)}</Badge>
                            {row.grade?.total ? (
                              <>
                                <span dir="ltr" className="text-sm font-semibold">
                                  {Number(row.grade.total)}
                                </span>
                                {row.grade.grade_letter && <Badge>{row.grade.grade_letter}</Badge>}
                              </>
                            ) : (
                              <span className="text-muted-foreground text-sm">{c.myStudies.notGraded}</span>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))
            )}

            {grades.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">{ar ? 'تقديم طلب مراجعة أو تظلم على النتائج' : 'Submit Grade Review / Grievance'}</CardTitle>
                  <CardDescription>
                    {ar
                      ? 'يكفل النظام حق التقدم بطلب مراجعة أو تظلم عبر قسم القبول والتسجيل أو القسم العلمي وفق لائحة الطالب.'
                      : 'Request a grade review or grievance via the Registrar or Department.'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <form onSubmit={submitAppeal} className="grid gap-3 md:grid-cols-3">
                    <div>
                      <Label>{c.common.subject}</Label>
                      <select
                        className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                        value={appealForm.data.enrollment_id}
                        onChange={(e) => appealForm.setData('enrollment_id', e.target.value)}
                      >
                        {grades.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.subject?.code} — {g.subject?.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <Label>{ar ? 'نوع الطلب' : 'Request Kind'}</Label>
                      <select
                        className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                        value={appealForm.data.kind}
                        onChange={(e) => appealForm.setData('kind', e.target.value)}
                      >
                        <option value="grade_review">{ar ? 'مراجعة درجة' : 'Grade Review'}</option>
                        <option value="grievance">{ar ? 'تظلم' : 'Grievance'}</option>
                      </select>
                    </div>
                    <div>
                      <Label>{ar ? 'الجهة المستلمة' : 'Submitted Via'}</Label>
                      <select
                        className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                        value={appealForm.data.submitted_via}
                        onChange={(e) => appealForm.setData('submitted_via', e.target.value)}
                      >
                        <option value="registrar">{ar ? 'قسم القبول والتسجيل' : 'Registrar'}</option>
                        <option value="department">{ar ? 'القسم العلمي' : 'Academic Department'}</option>
                      </select>
                    </div>
                    <div className="md:col-span-3">
                      <Label>{ar ? 'سبب المراجعة / التظلم' : 'Reason'}</Label>
                      <Textarea rows={2} value={appealForm.data.reason} onChange={(e) => appealForm.setData('reason', e.target.value)} required />
                    </div>
                    <Button type="submit" disabled={appealForm.processing} className="w-fit">
                      {ar ? 'إرسال الطلب' : 'Submit Appeal'}
                    </Button>
                  </form>

                  {appeals.length > 0 && (
                    <div className="space-y-2 border-t pt-4">
                      {appeals.map((a) => (
                        <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-xs">
                          <div>
                            <span className="font-semibold">
                              {a.subject_code} — {a.subject}
                            </span>
                            <p className="text-muted-foreground mt-0.5">{a.reason}</p>
                            {a.resolution && <p className="text-primary mt-1">{a.resolution}</p>}
                          </div>
                          <Badge>{a.status}</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
