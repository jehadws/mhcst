import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs, semesterLabel } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsStudent } from '@/types/cms';
import { Head, Link } from '@inertiajs/react';
import { Award, Edit, FileSpreadsheet, IdCard, Plus, ReceiptText } from 'lucide-react';

export default function StudentShow({ student }: { student: CmsStudent }) {
  const { c, canManage, locale } = useCms();
  const ar = locale === 'ar';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [
    { label: c.nav.students, href: '/cms/students' },
    { label: student.name, href: `/cms/students/${student.id}` },
  ]);

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={`${c.student.profile} - ${student.name}`} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="bg-primary text-primary-foreground flex h-16 w-16 items-center justify-center rounded-full text-2xl font-bold">
              {student.name.charAt(0)}
            </div>
            <div>
              <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl">{student.name}</h1>
              <p className="text-muted-foreground text-sm tabular-nums">
                {c.student.studentNoLabel.replace('{studentNo}', student.student_no)} | {student.level?.department?.name}
              </p>
            </div>
          </div>
          {canManage && (
            <div className="flex flex-wrap items-center justify-end gap-3">
              <Button variant="outline" asChild className="gap-2">
                <a href={`/cms/students/${student.id}/transcript`} target="_blank" rel="noopener noreferrer">
                  <FileSpreadsheet className="h-4 w-4" /> {c.student.printTranscript}
                </a>
              </Button>
              <Button variant="outline" asChild className="gap-2">
                <a href={`/cms/students/${student.id}/enrollment-receipt`} target="_blank" rel="noopener noreferrer">
                  <ReceiptText className="h-4 w-4" /> {c.student.printReceipt}
                </a>
              </Button>
              <Button variant="outline" asChild className="gap-2">
                <a href={`/cms/students/${student.id}/id-card`} target="_blank" rel="noopener noreferrer">
                  <IdCard className="h-4 w-4" /> {c.student.printIdCard}
                </a>
              </Button>
              <Button asChild variant="outline">
                <Link href={`/cms/students/${student.id}/edit`}>
                  <Edit className="ms-2 h-4 w-4" /> {c.student.editProfile}
                </Link>
              </Button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <Card className="border">
            <CardHeader>
              <CardTitle>{c.student.personalInfo}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between border-b py-1">
                <span className="text-muted-foreground">{c.student.department}</span>
                <span className="font-semibold">{student.level?.department?.name}</span>
              </div>
              {student.program && (
                <div className="flex justify-between border-b py-1">
                  <span className="text-muted-foreground">{c.levels.program}</span>
                  <Link href={`/cms/programs/${student.program.id}`} className="text-primary font-semibold hover:underline">
                    {ar ? student.program.name : student.program.name_en || student.program.name}
                  </Link>
                </div>
              )}
              <div className="flex justify-between border-b py-1">
                <span className="text-muted-foreground">{c.student.yearSection}</span>
                <Link
                  href={`/cms/levels?department_id=${student.level?.department_id ?? ''}`}
                  className="hover:text-primary font-semibold transition-colors"
                >
                  {c.student.yearSectionValue
                    .replace('{year}', String(student.level?.year ?? ''))
                    .replace('{section}', String(student.level?.section ?? ''))}
                </Link>
              </div>
              {student.advisor && (
                <div className="flex justify-between border-b py-1">
                  <span className="text-muted-foreground">{ar ? 'المرشد الأكاديمي' : 'Academic advisor'}</span>
                  <span className="font-semibold">{student.advisor.name}</span>
                </div>
              )}
              <div className="flex justify-between border-b py-1">
                <span className="text-muted-foreground">{c.common.email}:</span>
                <span className="font-semibold">{student.email || '—'}</span>
              </div>
              <div className="flex justify-between border-b py-1">
                <span className="text-muted-foreground">{c.common.phone}:</span>
                <span className="font-semibold">{student.phone || '—'}</span>
              </div>
              <div className="flex justify-between border-b py-1">
                <span className="text-muted-foreground">{c.students.gender}:</span>
                <span className="font-semibold">{student.gender === 'male' ? c.labels.gender.male : c.labels.gender.female}</span>
              </div>
              <div className="flex justify-between border-b py-1">
                <span className="text-muted-foreground">{c.students.enrollmentDate}:</span>
                <span className="font-semibold">{student.enrollment_date}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border md:col-span-2">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
              <CardTitle className="flex items-center gap-2">
                <Award className="text-primary h-5 w-5" /> {c.student.coursesAndGrades}
              </CardTitle>
              {canManage && (
                <Button size="sm" asChild className="gap-1.5">
                  <Link href={`/cms/enrollments/create?student_id=${student.id}`}>
                    <Plus className="h-4 w-4" /> {c.enrollments.add}
                  </Link>
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {!student.enrollments || student.enrollments.length === 0 ? (
                <p className="text-muted-foreground py-6 text-center text-sm">{c.students.noEnrollments}</p>
              ) : (
                <div className="space-y-4">
                  {student.enrollments.map((enr) => (
                    <div key={enr.id} className="bg-muted/50 flex items-center justify-between rounded-xl border p-4">
                      <div>
                        <div className="text-sm font-bold">
                          {enr.subject?.name} ({enr.subject?.code})
                        </div>
                        <div className="text-muted-foreground text-xs">
                          {c.students.credits}: {enr.subject?.credits} | {c.students.academicYear}: {enr.academic_year} (
                          {semesterLabel(c, enr.semester)})
                        </div>
                      </div>
                      <div className="text-end">
                        {enr.grade ? (
                          <div>
                            <span className="font-display text-xl leading-tight font-extrabold tabular-nums">{enr.grade.total ?? '—'}</span>
                            <span className="bg-primary/10 text-primary ms-2 rounded-full px-2 py-0.5 text-xs font-bold">
                              {enr.grade.grade_letter}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">{c.students.notGraded}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
