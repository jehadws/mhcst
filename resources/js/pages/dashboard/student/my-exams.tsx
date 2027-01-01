import { PendingApprovalBanner, StudentNotLinkedCard, StudentProfileHeader, type StudentProfile } from '@/components/dashboard/student';
import { Badge } from '@/components/ui/badge';
import { useSite } from '@/context/site-context';
import AppLayout from '@/layouts/app-layout';
import { semesterLabel } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import { CalendarCheck2, CalendarDays, Clock, MapPin } from 'lucide-react';

interface StudentExamRow {
  id: number;
  exam_date: string;
  start_time: string;
  end_time: string;
  room: string | null;
  notes: string | null;
  subject: {
    id: number;
    code: string;
    name: string;
    name_en?: string | null;
  } | null;
  teacher: {
    id: number;
    name: string;
  } | null;
}

interface MyExamsProps {
  student: StudentProfile | null;
  activeTerm: { academic_year?: string; semester?: string } | null;
  exams: StudentExamRow[];
}

export default function MyExams({ student, activeTerm, exams }: MyExamsProps) {
  const { t, locale } = useSite();
  const c = t.cms;
  const ar = locale === 'ar';

  const pageTitle = ar ? 'جدول الامتحانات النهائية' : 'Final Exams Schedule';

  const breadcrumbs: BreadcrumbItem[] = [
    { title: t.dashboard.sidebar.items.dashboard, href: '/dashboard' },
    { title: pageTitle, href: '/dashboard/my-exams' },
  ];

  const groupedByDate = exams.reduce<{ date: string; rows: StudentExamRow[] }[]>((acc, exam) => {
    const existing = acc.find((group) => group.date === exam.exam_date);
    if (existing) {
      existing.rows.push(exam);
    } else {
      acc.push({ date: exam.exam_date, rows: [exam] });
    }
    return acc;
  }, []);

  const formatDateHeading = (isoDate: string) => {
    const parsed = new Date(`${isoDate}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return isoDate;
    return parsed.toLocaleDateString(ar ? 'ar-LY' : 'en-GB', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={pageTitle} />
      <div className="space-y-6 px-4 py-6">
        {student === null ? (
          <StudentNotLinkedCard locale={locale} />
        ) : (
          <div className="space-y-6">
            {student.status === 'pending' && <PendingApprovalBanner locale={locale} />}
            <StudentProfileHeader locale={locale} student={student} transcriptUrl={route('dashboard.my-transcript')} />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarCheck2 className="text-primary h-5 w-5" />
                <h2 className="font-display text-lg font-extrabold ltr:tracking-tight rtl:tracking-normal">{pageTitle}</h2>
              </div>
              {activeTerm?.academic_year && (
                <Badge variant="outline" className="text-xs">
                  {activeTerm.semester ? `${semesterLabel(c, activeTerm.semester)} · ` : ''}
                  <span dir="ltr">{activeTerm.academic_year}</span>
                </Badge>
              )}
            </div>

            {groupedByDate.length === 0 ? (
              <div className="bg-card text-muted-foreground flex flex-col items-center gap-2 rounded-2xl border border-dashed p-10 text-center text-sm">
                <CalendarCheck2 className="h-8 w-8 opacity-50" />
                {ar ? 'لم يتم نشر جدول الامتحانات النهائية لدفعتك بعد.' : 'No final exam schedule has been published for your cohort yet.'}
              </div>
            ) : (
              <div className="space-y-4">
                {groupedByDate.map(({ date, rows }) => (
                  <section key={date} className="bg-card overflow-hidden rounded-2xl border">
                    <div className="bg-muted/35 flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
                      <div className="flex items-center gap-2">
                        <CalendarDays className="text-primary h-4 w-4" />
                        <h3 className="font-display text-sm font-bold sm:text-base">{formatDateHeading(date)}</h3>
                      </div>
                      <span dir="ltr" className="text-muted-foreground font-mono text-xs tabular-nums">
                        {date}
                      </span>
                    </div>
                    <div className="divide-y">
                      {rows.map((exam) => (
                        <div key={exam.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              {exam.subject?.code && (
                                <span dir="ltr" className="bg-primary/10 text-primary rounded-md px-2 py-0.5 font-mono text-xs font-semibold">
                                  {exam.subject.code}
                                </span>
                              )}
                              <span className="font-bold">{ar ? exam.subject?.name : exam.subject?.name_en || exam.subject?.name}</span>
                            </div>
                            <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                              {exam.room && (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="h-3 w-3" /> {exam.room}
                                </span>
                              )}
                              {exam.teacher && <span>· {exam.teacher.name}</span>}
                              {exam.notes && <span>· {exam.notes}</span>}
                            </div>
                          </div>
                          <span
                            dir="ltr"
                            className="bg-muted text-foreground inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg px-2.5 py-1 font-mono text-xs font-semibold tabular-nums sm:self-center"
                          >
                            <Clock className="h-3.5 w-3.5 opacity-70" />
                            {exam.start_time}–{exam.end_time}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
