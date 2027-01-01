import { ContentDashboardView, StudentDashboardView, TeacherDashboardView } from '@/components/dashboard/role-dashboards';
import { WorkbenchSection } from '@/components/dashboard/workbench';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSite } from '@/context/site-context';
import AppLayout from '@/layouts/app-layout';
import { BreadcrumbItem } from '@/types';
import type { Workbench } from '@/types/cms';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, Award, BarChart3, Calendar, CalendarCheck, ClipboardList, GraduationCap, Plus, UserCheck, Users } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

interface CmsStudent {
  id: number;
  student_no: string;
  name: string;
  email?: string;
  created_at: string;
  level?: {
    year: number;
    section: string;
    department?: {
      name: string;
    };
  };
}

interface CmsGrade {
  id: number;
  total?: number;
  grade_letter?: string;
  entered_at?: string;
  enrollment?: {
    student?: { id: number; name: string; student_no: string };
    subject?: { id: number; code: string; name: string };
  };
}

interface CmsSchedule {
  id: number;
  day: string;
  start_time: string;
  end_time: string;
  room?: string;
  subject?: {
    name: string;
    code: string;
  };
  teacher?: {
    name: string;
  };
  level?: {
    year: number;
    section: string;
    department?: {
      name: string;
    };
  };
}

export default function Dashboard() {
  const pageProps = usePage<{
    dashboardRole?: 'admin' | 'teacher' | 'student' | 'content';
    stats?: Record<string, number | null>;
    studentsByDepartment?: Array<{ name: string; count: number }>;
    recentStudents?: CmsStudent[];
    recentGrades?: CmsGrade[] | Array<{ subject?: string; code?: string; total?: number; grade_letter?: string }>;
    todaySchedules?: CmsSchedule[];
    attendanceByMonth?: Array<{ month: string; value: number }>;
    teacherProfile?: { name: string; specialization?: string | null };
    teacherClasses?: Array<{ id: number; code: string; name: string; student_count: number; pending_grades: number }>;
    studentProfile?: { id: number; name: string; student_no: string; department?: string | null } | null;
    transcriptUrl?: string | null;
    application?: { status: string; rejected_reason?: string | null } | null;
    workbench?: Workbench;
  }>().props;

  const {
    dashboardRole = 'admin',
    stats = {},
    studentsByDepartment = [],
    recentStudents = [],
    recentGrades = [],
    todaySchedules = [],
    attendanceByMonth = [],
    teacherProfile,
    teacherClasses = [],
    studentProfile,
    transcriptUrl,
    application,
    workbench,
  } = pageProps;

  const { t, locale } = useSite();
  const ar = locale === 'ar';
  const d = t.dashboard;
  const breadcrumbs: BreadcrumbItem[] = [{ title: d.sidebar.items.dashboard, href: '/dashboard' }];

  const numberFmt = new Intl.NumberFormat(ar ? 'ar-LY' : 'en-GB');

  const studentsLabel = ar ? 'الطلاب' : 'Students';
  const attendanceLabel = ar ? 'سجلات الحضور' : 'Attendance';

  const attendanceChartConfig = {
    value: { label: attendanceLabel, color: 'var(--color-success)' },
  };
  const deptChartConfig = {
    count: { label: studentsLabel, color: 'var(--color-primary)' },
  };

  const hasDeptData = studentsByDepartment.some((item) => item.count > 0);
  const hasAttendanceData = attendanceByMonth.some((item) => item.value > 0);

  const statCards = [
    {
      label: ar ? 'الطلاب المقيدون' : 'Academic Students',
      value: numberFmt.format((stats.students_count as number) ?? 0),
      meta:
        stats.students_delta !== null && stats.students_delta !== undefined
          ? `${stats.students_delta >= 0 ? '+' : ''}${stats.students_delta}% ${ar ? 'عن الشهر الماضي' : 'vs last month'}`
          : ar
            ? `${numberFmt.format((stats.active_students as number) ?? 0)} طالب نشط`
            : `${numberFmt.format((stats.active_students as number) ?? 0)} active`,
      href: route('cms.students.index'),
      icon: GraduationCap,
      iconClass: 'bg-primary/10 text-primary',
      delta: stats.students_delta as number | null | undefined,
    },
    {
      label: ar ? 'أعضاء هيئة التدريس' : 'Teaching Staff',
      value: numberFmt.format((stats.teachers_count as number) ?? 0),
      meta: ar
        ? `${numberFmt.format((stats.departments_count as number) ?? 0)} أقسام أكاديمية`
        : `${numberFmt.format((stats.departments_count as number) ?? 0)} departments`,
      href: route('cms.teachers.index'),
      icon: UserCheck,
      iconClass: 'bg-success/10 text-success',
      delta: null,
    },
    {
      label: ar ? 'التسجيلات الفعالة' : 'Active Enrollments',
      value: numberFmt.format((stats.enrollments_count as number) ?? 0),
      meta: ar
        ? `${numberFmt.format((stats.subjects_count as number) ?? 0)} مادة دراسية`
        : `${numberFmt.format((stats.subjects_count as number) ?? 0)} subjects`,
      href: route('cms.enrollments.index'),
      icon: ClipboardList,
      iconClass: 'bg-info/10 text-info',
      delta: null,
    },
    {
      label: ar ? 'حضور اليوم' : "Today's Attendance",
      value: numberFmt.format((stats.attendance_today_count as number) ?? 0),
      meta: ar ? 'سجل حضور مسجّل اليوم' : 'Entries logged today',
      href: route('cms.attendance.index'),
      icon: CalendarCheck,
      iconClass: 'bg-warning/10 text-warning',
      delta: null,
    },
  ];

  const renderRoleView = () => {
    if (dashboardRole === 'teacher' && teacherProfile) {
      return (
        <TeacherDashboardView
          locale={locale}
          teacherProfile={teacherProfile}
          stats={{
            classes_count: (stats.classes_count as number) ?? 0,
            students_count: (stats.students_count as number) ?? 0,
            pending_grades_count: (stats.pending_grades_count as number) ?? 0,
            today_classes_count: (stats.today_classes_count as number) ?? 0,
          }}
          todaySchedules={todaySchedules}
          teacherClasses={teacherClasses}
        />
      );
    }

    if (dashboardRole === 'student') {
      return (
        <StudentDashboardView
          locale={locale}
          studentProfile={studentProfile ?? null}
          application={application ?? null}
          stats={{
            enrolled_subjects: (stats.enrolled_subjects as number) ?? 0,
            gpa: stats.gpa as number | null,
            attendance_rate: stats.attendance_rate as number | null,
            today_classes_count: (stats.today_classes_count as number) ?? 0,
          }}
          todaySchedules={todaySchedules}
          recentGrades={recentGrades as Array<{ subject?: string; code?: string; total?: number; grade_letter?: string }>}
          transcriptUrl={transcriptUrl}
        />
      );
    }

    if (dashboardRole === 'content') {
      return (
        <ContentDashboardView
          locale={locale}
          stats={{
            blog_posts_count: (stats.blog_posts_count as number) ?? 0,
            published_posts_count: (stats.published_posts_count as number) ?? 0,
            faqs_count: (stats.faqs_count as number) ?? 0,
            testimonials_count: (stats.testimonials_count as number) ?? 0,
          }}
        />
      );
    }

    return null;
  };

  const adminView = renderRoleView() === null;
  const typedGrades = recentGrades as CmsGrade[];

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={ar ? 'لوحة التحكم الأكاديمية' : 'College Dashboard'} />
      <div className="flex h-full flex-1 flex-col gap-6 p-4 sm:p-6">
        {adminView ? (
          <>
            {/* ─── Header + Quick Actions ─── */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1">
                <h1 className="font-display text-2xl leading-snug font-bold sm:text-3xl ltr:tracking-tight rtl:tracking-normal">
                  {ar ? 'نظرة عامة على الكلية' : 'College overview'}
                </h1>
                <p className="text-muted-foreground text-sm">
                  {ar
                    ? 'ملخص الإحصائيات الأكاديمية والمهام التي تحتاج متابعتك اليوم.'
                    : 'Academic metrics, pending actions, and today’s activity at a glance.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" asChild className="gap-1.5">
                  <Link href="/cms/applications">
                    <ClipboardList className="h-4 w-4" />
                    {ar ? 'مراجعة الطلبات' : 'Applications'}
                  </Link>
                </Button>
                <Button size="sm" asChild className="gap-1.5">
                  <Link href={route('cms.students.create')}>
                    <Plus className="h-4 w-4" />
                    {ar ? 'إضافة طالب' : 'Add student'}
                  </Link>
                </Button>
              </div>
            </div>

            {/* ─── 4 Primary KPI Cards ─── */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {statCards.map((card) => (
                <Link key={card.label} href={card.href} className="group block">
                  <Card className="hover:border-primary/40 h-full transition-colors">
                    <CardContent className="flex items-start justify-between gap-4 p-5">
                      <div className="min-w-0 space-y-1.5">
                        <p className="text-muted-foreground truncate text-sm font-medium">{card.label}</p>
                        <p className="font-display text-3xl leading-none font-bold tabular-nums">{card.value}</p>
                        <p
                          className={`flex items-center gap-1 pt-1 text-xs font-medium ${
                            card.delta !== null && card.delta !== undefined
                              ? card.delta >= 0
                                ? 'text-success'
                                : 'text-destructive'
                              : 'text-muted-foreground'
                          }`}
                        >
                          {card.delta !== null && card.delta !== undefined && (
                            <ArrowUpRight className={`h-3.5 w-3.5 ${card.delta < 0 ? 'rotate-90' : ''}`} />
                          )}
                          <span className="truncate">{card.meta}</span>
                        </p>
                      </div>
                      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${card.iconClass}`}>
                        <card.icon className="h-5 w-5" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>

            {/* ─── Action Center (Queues + Deadlines) ─── */}
            {workbench && <WorkbenchSection workbench={workbench} locale={locale} />}

            {/* ─── Charts ─── */}
            <div className="grid gap-5 lg:grid-cols-2">
              <Card className="min-w-0">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{ar ? 'توزيع الطلاب حسب القسم' : 'Students per department'}</CardTitle>
                  <CardDescription>{ar ? 'إجمالي المقيدين في كل قسم أكاديمي' : 'Registered students by academic department'}</CardDescription>
                </CardHeader>
                <CardContent>
                  {!hasDeptData ? (
                    <div className="text-muted-foreground flex h-[240px] flex-col items-center justify-center gap-2 text-center text-sm">
                      <BarChart3 className="h-7 w-7 opacity-40" />
                      <p>{ar ? 'لا توجد بيانات طلاب لعرضها بعد' : 'No student data to chart yet'}</p>
                    </div>
                  ) : (
                    <ChartContainer config={deptChartConfig} className="h-[240px] w-full">
                      <BarChart data={studentsByDepartment} margin={{ left: 4, right: 4, top: 8 }}>
                        <CartesianGrid vertical={false} className="stroke-border/60" />
                        <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} fontSize={12} />
                        <YAxis tickLine={false} axisLine={false} tickMargin={8} allowDecimals={false} width={32} fontSize={12} />
                        <ChartTooltip cursor={{ fill: 'var(--color-muted)', opacity: 0.4 }} content={<ChartTooltipContent />} />
                        <Bar dataKey="count" name={studentsLabel} fill="var(--color-primary)" radius={[6, 6, 0, 0]} maxBarSize={48} />
                      </BarChart>
                    </ChartContainer>
                  )}
                </CardContent>
              </Card>

              <Card className="min-w-0">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{ar ? 'نشاط الحضور الشهري' : 'Monthly attendance activity'}</CardTitle>
                  <CardDescription>
                    {ar ? 'إجمالي سجلات الحضور خلال آخر 12 شهراً' : 'Attendance entries logged over the last 12 months'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {!hasAttendanceData ? (
                    <div className="text-muted-foreground flex h-[240px] flex-col items-center justify-center gap-2 text-center text-sm">
                      <CalendarCheck className="h-7 w-7 opacity-40" />
                      <p>{ar ? 'لم تُسجّل بيانات حضور بعد' : 'No attendance records yet'}</p>
                    </div>
                  ) : (
                    <ChartContainer config={attendanceChartConfig} className="h-[240px] w-full">
                      <AreaChart data={attendanceByMonth} margin={{ left: 4, right: 4, top: 8 }}>
                        <defs>
                          <linearGradient id="fillAttendance" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--color-success)" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="var(--color-success)" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid vertical={false} className="stroke-border/60" />
                        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} fontSize={12} />
                        <YAxis tickLine={false} axisLine={false} tickMargin={8} allowDecimals={false} width={32} fontSize={12} />
                        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                        <Area
                          dataKey="value"
                          type="monotone"
                          name={attendanceLabel}
                          stroke="var(--color-success)"
                          strokeWidth={2}
                          fill="url(#fillAttendance)"
                        />
                      </AreaChart>
                    </ChartContainer>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* ─── Unified Tabbed Activity Card ─── */}
            <Card className="min-w-0">
              <Tabs defaultValue="schedule">
                <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base">{ar ? 'النشاط اليومي والحديث' : 'Recent activity'}</CardTitle>
                    <CardDescription>
                      {ar ? 'الجدول اليومي، آخر المسجلين، وآخر الدرجات المرصودة' : 'Today’s classes, latest students, and recent grades'}
                    </CardDescription>
                  </div>
                  <TabsList>
                    <TabsTrigger value="schedule" className="gap-1.5 text-xs">
                      <Calendar className="h-3.5 w-3.5" />
                      {ar ? 'جدول اليوم' : 'Schedule'}
                      <Badge variant="secondary" className="ms-0.5 px-1.5 py-0 text-[10px]">
                        {todaySchedules.length}
                      </Badge>
                    </TabsTrigger>
                    <TabsTrigger value="students" className="gap-1.5 text-xs">
                      <Users className="h-3.5 w-3.5" />
                      {ar ? 'الطلاب' : 'Students'}
                      <Badge variant="secondary" className="ms-0.5 px-1.5 py-0 text-[10px]">
                        {recentStudents.length}
                      </Badge>
                    </TabsTrigger>
                    <TabsTrigger value="grades" className="gap-1.5 text-xs">
                      <Award className="h-3.5 w-3.5" />
                      {ar ? 'الدرجات' : 'Grades'}
                      <Badge variant="secondary" className="ms-0.5 px-1.5 py-0 text-[10px]">
                        {typedGrades.length}
                      </Badge>
                    </TabsTrigger>
                  </TabsList>
                </CardHeader>

                <CardContent className="pt-0">
                  <TabsContent value="schedule" className="mt-0 space-y-3">
                    {todaySchedules.length === 0 ? (
                      <p className="text-muted-foreground py-10 text-center text-sm">
                        {ar ? 'لا توجد محاضرات مجدولة اليوم.' : 'No classes scheduled today.'}
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-muted-foreground border-b text-start text-xs [&_th]:px-3 [&_th]:py-2.5 [&_th]:font-medium">
                              <th className="text-start">{ar ? 'المادة' : 'Subject'}</th>
                              <th className="text-start">{ar ? 'الأستاذ' : 'Teacher'}</th>
                              <th className="text-start">{ar ? 'القاعة' : 'Room'}</th>
                              <th className="text-start">{ar ? 'الوقت' : 'Time'}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {todaySchedules.map((schedule) => (
                              <tr key={schedule.id} className="hover:bg-muted/40 border-b last:border-0">
                                <td className="px-3 py-3 font-medium">{schedule.subject?.name || '—'}</td>
                                <td className="text-muted-foreground px-3 py-3">{schedule.teacher?.name || '—'}</td>
                                <td className="px-3 py-3">
                                  <Badge variant="outline">{schedule.room || '—'}</Badge>
                                </td>
                                <td className="text-muted-foreground px-3 py-3 text-xs tabular-nums">
                                  <span dir="ltr">
                                    {schedule.start_time} – {schedule.end_time}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    <div className="flex justify-end pt-1">
                      <Button variant="ghost" size="sm" asChild className="text-xs">
                        <Link href={route('cms.schedules.index')}>{ar ? 'عرض الجدول الكامل' : 'View full schedule'}</Link>
                      </Button>
                    </div>
                  </TabsContent>

                  <TabsContent value="students" className="mt-0 space-y-3">
                    {recentStudents.length === 0 ? (
                      <p className="text-muted-foreground py-10 text-center text-sm">
                        {ar ? 'لا يوجد طلاب مسجلون حديثاً.' : 'No recently registered students.'}
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-muted-foreground border-b text-start text-xs [&_th]:px-3 [&_th]:py-2.5 [&_th]:font-medium">
                              <th className="text-start">{ar ? 'رقم القيد' : 'Student No'}</th>
                              <th className="text-start">{ar ? 'الاسم' : 'Name'}</th>
                              <th className="text-start">{ar ? 'القسم' : 'Department'}</th>
                              <th className="text-start">{ar ? 'المستوى' : 'Level'}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {recentStudents.map((student) => (
                              <tr key={student.id} className="hover:bg-muted/40 border-b last:border-0">
                                <td className="px-3 py-3 font-mono text-xs font-semibold tabular-nums" dir="ltr">
                                  {student.student_no}
                                </td>
                                <td className="px-3 py-3 font-medium">
                                  <Link href={route('cms.students.show', student.id)} className="hover:text-primary hover:underline">
                                    {student.name}
                                  </Link>
                                </td>
                                <td className="text-muted-foreground px-3 py-3 text-xs">{student.level?.department?.name || '—'}</td>
                                <td className="text-muted-foreground px-3 py-3 text-xs">
                                  {student.level
                                    ? ar
                                      ? `سنة ${student.level.year} - ${student.level.section}`
                                      : `Y${student.level.year} - ${student.level.section}`
                                    : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    <div className="flex justify-end pt-1">
                      <Button variant="ghost" size="sm" asChild className="text-xs">
                        <Link href={route('cms.students.index')}>{ar ? 'عرض جميع الطلاب' : 'View all students'}</Link>
                      </Button>
                    </div>
                  </TabsContent>

                  <TabsContent value="grades" className="mt-0 space-y-3">
                    {typedGrades.length === 0 ? (
                      <p className="text-muted-foreground py-10 text-center text-sm">{ar ? 'لم يتم رصد أي درجات بعد.' : 'No grades recorded yet.'}</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-muted-foreground border-b text-start text-xs [&_th]:px-3 [&_th]:py-2.5 [&_th]:font-medium">
                              <th className="text-start">{ar ? 'الطالب' : 'Student'}</th>
                              <th className="text-start">{ar ? 'المادة' : 'Subject'}</th>
                              <th className="text-start">{ar ? 'المجموع' : 'Total'}</th>
                              <th className="text-start">{ar ? 'التقدير' : 'Grade'}</th>
                              <th className="text-start">{ar ? 'التاريخ' : 'Date'}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {typedGrades.map((grade) => (
                              <tr key={grade.id} className="hover:bg-muted/40 border-b last:border-0">
                                <td className="px-3 py-3 font-medium">
                                  {grade.enrollment?.student?.id ? (
                                    <Link
                                      href={route('cms.students.show', grade.enrollment.student.id)}
                                      className="hover:text-primary hover:underline"
                                    >
                                      {grade.enrollment.student.name}
                                    </Link>
                                  ) : (
                                    '—'
                                  )}
                                </td>
                                <td className="text-muted-foreground px-3 py-3 text-xs">
                                  <span className="text-foreground font-mono">{grade.enrollment?.subject?.code || '—'}</span>
                                  {grade.enrollment?.subject?.name ? ` — ${grade.enrollment.subject.name}` : ''}
                                </td>
                                <td className="px-3 py-3 font-semibold tabular-nums">{grade.total ?? '—'}</td>
                                <td className="px-3 py-3">{grade.grade_letter ? <Badge variant="secondary">{grade.grade_letter}</Badge> : '—'}</td>
                                <td className="text-muted-foreground px-3 py-3 text-xs tabular-nums">
                                  {grade.entered_at ? new Date(grade.entered_at).toLocaleDateString(ar ? 'ar-LY' : 'en-GB') : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    <div className="flex justify-end pt-1">
                      <Button variant="ghost" size="sm" asChild className="text-xs">
                        <Link href={route('cms.grades.index')}>{ar ? 'فتح سجل الدرجات' : 'Open grades'}</Link>
                      </Button>
                    </div>
                  </TabsContent>
                </CardContent>
              </Tabs>
            </Card>
          </>
        ) : (
          renderRoleView()
        )}
      </div>
    </AppLayout>
  );
}
