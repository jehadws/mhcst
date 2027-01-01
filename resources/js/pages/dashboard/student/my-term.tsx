import {
  PendingApprovalBanner,
  StudentNotLinkedCard,
  StudentProfileHeader,
  StudentScheduleList,
  type StudentProfile,
  type StudentScheduleSession,
} from '@/components/dashboard/student';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useSite } from '@/context/site-context';
import AppLayout from '@/layouts/app-layout';
import { dayLabel, enrollmentStatusLabel, semesterLabel, termLabel } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { BookOpen, CalendarCheck, CalendarDays, ClipboardList, Clock3, FileText, Info, Megaphone } from 'lucide-react';

interface TermSubject {
  id: number;
  code: string;
  name: string;
  credits: number;
  has_lab: boolean;
}

interface TermEnrollment {
  id: number;
  status: string;
  source: string;
  withdrawn_reason?: string | null;
  subject: TermSubject | null;
  grade?: { total: number | null; grade_letter: string | null } | null;
  attendance: { total: number; absent: number; rate: number | null };
}

interface AdvisorInfo {
  name: string;
  academic_rank?: string | null;
  email?: string | null;
  office_hours: Array<{ id: number; day: string; start_time: string; end_time: string; location?: string | null }>;
}

interface ActivityItem {
  id: number;
  title: string;
  type: string;
  location?: string | null;
  starts_at: string;
}

interface SubjectAnnouncementItem {
  id: number;
  subject_id: number;
  title: string;
  body: string;
  priority: 'normal' | 'important';
  pinned: boolean;
  created_at: string;
  subject?: { id: number; code: string; name: string } | null;
}

interface MyTermProps {
  student: StudentProfile | null;
  term: {
    academic_year: string | null;
    semester: string | null;
    classes_start_at?: string | null;
    midterm_starts_at?: string | null;
    final_exams_start_at?: string | null;
  };
  registration_window: {
    open: boolean;
    student_active: boolean;
    starts_at: string | null;
    ends_at: string | null;
    add_drop_deadline: string | null;
    self_drop_open: boolean;
  };
  enrollments: TermEnrollment[];
  sessions: StudentScheduleSession[];
  advisor?: AdvisorInfo | null;
  activities?: ActivityItem[];
  subjectAnnouncements?: SubjectAnnouncementItem[];
  materialCounts?: Record<number, number>;
}

export default function MyTerm({
  student,
  term,
  registration_window: registrationWindow,
  enrollments,
  sessions,
  advisor,
  activities = [],
  subjectAnnouncements = [],
  materialCounts = {},
}: MyTermProps) {
  const { t, locale } = useSite();
  const c = t.cms;
  const termC = c.myTerm;
  const ar = locale === 'ar';

  const termConfigured = term.academic_year !== null && term.semester !== null;
  const pending = enrollments.filter((enrollment) => enrollment.status === 'pending');

  const dayGroups = Object.keys(c.labels.days)
    .map((day) => ({ day, daySessions: sessions.filter((session) => session.day === day) }))
    .filter((group) => group.daySessions.length > 0);

  const statusBadge = (status: string) => {
    const label = enrollmentStatusLabel(c, status);
    switch (status) {
      case 'pending':
        return <span className="bg-warning/10 text-warning rounded-full px-2.5 py-0.5 text-xs font-semibold">{label}</span>;
      case 'active':
        return <span className="bg-success/10 text-success rounded-full px-2.5 py-0.5 text-xs font-semibold">{label}</span>;
      case 'completed':
        return <span className="bg-info/10 text-info rounded-full px-2.5 py-0.5 text-xs font-semibold">{label}</span>;
      case 'dropped':
      case 'withdrawn':
        return <span className="bg-destructive/10 text-destructive rounded-full px-2.5 py-0.5 text-xs font-semibold">{label}</span>;
      default:
        return <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-xs font-semibold">{label}</span>;
    }
  };

  const breadcrumbs: BreadcrumbItem[] = [
    { title: t.dashboard.sidebar.items.dashboard, href: '/dashboard' },
    { title: termC.title, href: '/dashboard/my-term' },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={termC.title} />
      <div className="space-y-6 px-4 py-6">
        {student === null ? (
          <StudentNotLinkedCard locale={locale} />
        ) : (
          <div className="space-y-6">
            {student.status === 'pending' && <PendingApprovalBanner locale={locale} />}
            <StudentProfileHeader locale={locale} student={student} transcriptUrl={route('dashboard.my-transcript')} />

            <div className="flex flex-col gap-2">
              <h2 className="font-display text-2xl leading-snug font-extrabold tracking-tight">{termC.title}</h2>
              <p className="text-muted-foreground text-sm">{termC.subtitle}</p>
            </div>

            {!termConfigured ? (
              <div className="border-warning/20 bg-warning/10 text-warning flex items-start gap-3 rounded-xl border p-4 text-sm">
                <Info className="mt-1 h-4 w-4 shrink-0" />
                <p>{termC.termNotConfigured}</p>
              </div>
            ) : (
              <>
                <Card>
                  <CardHeader className="flex-row items-center justify-between space-y-0">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <CalendarDays className="h-4 w-4" />
                        {c.myStudies.currentTerm}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {termLabel(c, term)} • {semesterLabel(c, term.semester ?? '')}
                      </CardDescription>
                    </div>
                    <Button variant="outline" size="sm" asChild className="gap-2">
                      <Link href="/dashboard/subject-registration">
                        <ClipboardList className="h-4 w-4" />
                        {termC.registerCta}
                      </Link>
                    </Button>
                  </CardHeader>
                  <CardContent className="text-muted-foreground flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
                    {registrationWindow.add_drop_deadline && (
                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 className="h-3.5 w-3.5" />
                        {c.registration.deadlineLabel.replace('{date}', registrationWindow.add_drop_deadline)}
                      </span>
                    )}
                    {!registrationWindow.open && <span className="text-warning">{c.registration.blockedClosed}</span>}
                    {term.midterm_starts_at && <span>{ar ? `النصفية: ${term.midterm_starts_at}` : `Midterms: ${term.midterm_starts_at}`}</span>}
                    {term.final_exams_start_at && (
                      <span>{ar ? `النهائية: ${term.final_exams_start_at}` : `Finals: ${term.final_exams_start_at}`}</span>
                    )}
                  </CardContent>
                </Card>

                {subjectAnnouncements.length > 0 && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Megaphone className="h-4 w-4" />
                        {ar ? 'إعلانات المواد الدراسية' : 'Course Announcements'}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {subjectAnnouncements.map((ann) => (
                        <div key={ann.id} className="border-b pb-2.5 text-sm last:border-b-0 last:pb-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="text-muted-foreground font-mono">{ann.subject?.code}</span>
                            <span className="font-semibold">{ann.title}</span>
                            {ann.priority === 'important' && (
                              <span className="bg-destructive/10 text-destructive rounded-full px-2 py-0.5 font-semibold">
                                {ar ? 'مهم' : 'Important'}
                              </span>
                            )}
                            <span className="text-muted-foreground">{ann.created_at.slice(0, 10)}</span>
                          </div>
                          <p className="text-muted-foreground mt-1 text-xs whitespace-pre-line">{ann.body}</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {(advisor || activities.length > 0) && (
                  <div className="grid gap-4 md:grid-cols-2">
                    {advisor && (
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base">{ar ? 'المرشد الأكاديمي والساعات المكتبية' : 'Academic Advisor & Office Hours'}</CardTitle>
                          <CardDescription>
                            {advisor.academic_rank ? `${advisor.academic_rank} ` : ''}
                            {advisor.name}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-1.5 text-xs">
                          {advisor.office_hours.length === 0 ? (
                            <p className="text-muted-foreground">{ar ? 'لم تُعلن الساعات المكتبية بعد.' : 'No office hours posted yet.'}</p>
                          ) : (
                            advisor.office_hours.map((oh) => (
                              <div key={oh.id} className="flex items-center justify-between border-b py-1 last:border-0">
                                <span className="font-medium">{dayLabel(c, oh.day)}</span>
                                <span className="text-muted-foreground" dir="ltr">
                                  {oh.start_time.slice(0, 5)} – {oh.end_time.slice(0, 5)}
                                </span>
                                {oh.location && <span>{oh.location}</span>}
                              </div>
                            ))
                          )}
                        </CardContent>
                      </Card>
                    )}
                    {activities.length > 0 && (
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base">{ar ? 'الأنشطة العلمية والمسابقات القادمة' : 'Upcoming Scientific Activities'}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-xs">
                          {activities.map((act) => (
                            <div key={act.id} className="border-b pb-1.5 last:border-0">
                              <p className="font-semibold">{act.title}</p>
                              <p className="text-muted-foreground">
                                {act.location ?? ''} · {act.starts_at.slice(0, 10)}
                              </p>
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    )}
                  </div>
                )}

                <div className="grid gap-6 lg:grid-cols-5">
                  <Card className="lg:col-span-3">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4" />
                        {termC.enrolledSubjects}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {enrollments.length === 0 ? (
                        <p className="text-muted-foreground py-10 text-center text-sm">{termC.noSubjects}</p>
                      ) : (
                        enrollments.map((enrollment) => (
                          <div key={enrollment.id} className="rounded-xl border p-3 text-sm">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate font-medium">
                                  {enrollment.subject ? `${enrollment.subject.name} (${enrollment.subject.code})` : c.common.notSpecified}
                                </p>
                                <p className="text-muted-foreground text-xs">
                                  {enrollment.subject ? `${enrollment.subject.credits} ${c.registration.credits}` : ''}
                                  {enrollment.subject?.has_lab ? ` • ${c.registration.lab}` : ''}
                                </p>
                              </div>
                              {statusBadge(enrollment.status)}
                            </div>
                            <div className="text-muted-foreground mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-2 text-xs">
                              <span>
                                {termC.grade}:{' '}
                                {enrollment.grade?.total !== null && enrollment.grade?.total !== undefined ? (
                                  <span className="text-foreground font-semibold tabular-nums">
                                    {enrollment.grade.total}
                                    {enrollment.grade.grade_letter ? ` (${enrollment.grade.grade_letter})` : ''}
                                  </span>
                                ) : (
                                  c.myStudies.notGraded
                                )}
                              </span>
                              {enrollment.attendance.total > 0 && (
                                <span>
                                  {termC.attendance}:{' '}
                                  <span className="tabular-nums">
                                    {termC.attendanceRate.replace('{rate}', String(enrollment.attendance.rate ?? 0))}
                                  </span>
                                  {enrollment.attendance.absent > 0
                                    ? ` • ${termC.attendanceAbsent.replace('{count}', String(enrollment.attendance.absent))}`
                                    : ''}
                                </span>
                              )}
                              {enrollment.subject && (materialCounts[enrollment.subject.id] ?? 0) > 0 && (
                                <Link
                                  href="/dashboard/my-courses"
                                  className="text-primary inline-flex items-center gap-1 font-semibold hover:underline"
                                >
                                  <FileText className="h-3.5 w-3.5" />
                                  {ar
                                    ? `${materialCounts[enrollment.subject.id]} مادة علمية`
                                    : `${materialCounts[enrollment.subject.id]} material(s)`}
                                </Link>
                              )}
                            </div>
                            {enrollment.status === 'withdrawn' && enrollment.withdrawn_reason && (
                              <p className="text-destructive mt-2 border-t pt-2 text-xs">
                                {termC.withdrawnReason}: {enrollment.withdrawn_reason}
                              </p>
                            )}
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>

                  <div className="space-y-6 lg:col-span-2">
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <CalendarCheck className="h-4 w-4" />
                          {termC.pendingRequests}
                        </CardTitle>
                        <CardDescription>{termC.pendingRequestsHint}</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        {pending.length === 0 ? (
                          <p className="text-muted-foreground py-6 text-center text-sm">{c.common.noRecords}</p>
                        ) : (
                          pending.map((enrollment) => (
                            <div key={enrollment.id} className="flex items-center justify-between gap-3 rounded-xl border p-3 text-sm">
                              <p className="min-w-0 truncate">
                                {enrollment.subject ? `${enrollment.subject.name} (${enrollment.subject.code})` : c.common.notSpecified}
                              </p>
                              {statusBadge(enrollment.status)}
                            </div>
                          ))
                        )}
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <CalendarDays className="h-4 w-4" />
                          {termC.schedule}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {dayGroups.length === 0 ? (
                          <p className="text-muted-foreground py-6 text-center text-sm">{c.myStudies.noClasses}</p>
                        ) : (
                          dayGroups.map(({ day, daySessions }) => (
                            <div key={day}>
                              <p className="text-muted-foreground mb-2 text-xs font-semibold tracking-wide uppercase">{dayLabel(c, day)}</p>
                              <StudentScheduleList sessions={daySessions} locale={locale} />
                            </div>
                          ))
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
