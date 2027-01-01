import {
  ApplicantDashboardCard,
  ApplicationStatusBanner,
  PendingApprovalBanner,
  StudentNotLinkedCard,
  StudentProfileHeader,
  StudentQuickLinks,
  StudentScheduleList,
  StudentViewAllLink,
} from '@/components/dashboard/student';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Link } from '@inertiajs/react';
import { Award, BookOpen, Calendar, CalendarCheck, ClipboardList, FileText, HelpCircle, Star, Users } from 'lucide-react';

interface TeacherClass {
  id: number;
  code: string;
  name: string;
  student_count: number;
  pending_grades: number;
}

interface ScheduleRow {
  id: number;
  start_time: string;
  end_time: string;
  room?: string;
  subject?: { name: string; code: string };
  level?: { year: number; section: string; department?: { name: string } };
}

export function TeacherDashboardView({
  locale,
  teacherProfile,
  stats,
  todaySchedules,
  teacherClasses,
}: {
  locale: string;
  teacherProfile: { name: string; specialization?: string | null };
  stats: { classes_count: number; students_count: number; pending_grades_count: number; today_classes_count: number };
  todaySchedules: ScheduleRow[];
  teacherClasses: TeacherClass[];
}) {
  const ar = locale === 'ar';

  const kpis = [
    { label: ar ? 'محاضرات اليوم' : "Today's Classes", value: stats.today_classes_count, icon: Calendar, iconClass: 'bg-info/10 text-info' },
    { label: ar ? 'المواد التي أدرّسها' : 'My Subjects', value: stats.classes_count, icon: BookOpen, iconClass: 'bg-primary/10 text-primary' },
    { label: ar ? 'إجمالي الطلاب' : 'Students', value: stats.students_count, icon: Users, iconClass: 'bg-success/10 text-success' },
    {
      label: ar ? 'درجات معلّقة' : 'Pending Grades',
      value: stats.pending_grades_count,
      icon: ClipboardList,
      iconClass: stats.pending_grades_count > 0 ? 'bg-warning/10 text-warning' : 'bg-muted text-muted-foreground',
    },
  ];

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl leading-snug font-bold sm:text-3xl ltr:tracking-tight rtl:tracking-normal">
            {ar ? `مرحباً، ${teacherProfile.name}` : `Welcome, ${teacherProfile.name}`}
          </h1>
          <p className="text-muted-foreground text-sm">{teacherProfile.specialization ?? (ar ? 'لوحة عضو هيئة التدريس' : 'Faculty dashboard')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild className="gap-1.5">
            <Link href="/cms/materials">
              <BookOpen className="h-4 w-4" />
              {ar ? 'المواد والإعلانات' : 'Materials'}
            </Link>
          </Button>
          <Button size="sm" asChild className="gap-1.5">
            <Link href={route('cms.grades.index')}>
              <ClipboardList className="h-4 w-4" />
              {ar ? 'رصد الدرجات' : 'Enter Grades'}
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((card) => (
          <Card key={card.label}>
            <CardContent className="flex items-start justify-between gap-4 p-5">
              <div className="space-y-1.5">
                <p className="text-muted-foreground text-sm font-medium">{card.label}</p>
                <p className="font-display text-3xl leading-none font-bold tabular-nums">{card.value}</p>
              </div>
              <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${card.iconClass}`}>
                <card.icon className="h-5 w-5" />
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="min-w-0 lg:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{ar ? 'جدول اليوم' : "Today's schedule"}</CardTitle>
            <CardDescription>{ar ? 'المحاضرات المقررة عليك اليوم' : 'Classes scheduled for you today'}</CardDescription>
          </CardHeader>
          <CardContent>
            {todaySchedules.length === 0 ? (
              <p className="text-muted-foreground py-10 text-center text-sm">{ar ? 'لا توجد محاضرات اليوم.' : 'No classes today.'}</p>
            ) : (
              <ul className="divide-y">
                {todaySchedules.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{s.subject?.name}</p>
                      <p className="text-muted-foreground truncate text-xs">
                        {s.level?.department?.name ?? ''}
                        {s.room ? ` · ${s.room}` : ''}
                      </p>
                    </div>
                    <Badge variant="outline" className="shrink-0 font-mono text-[11px] tabular-nums" dir="ltr">
                      {s.start_time}–{s.end_time}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 lg:col-span-7">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{ar ? 'المواد الدراسية المسندة' : 'Assigned subjects'}</CardTitle>
            <CardDescription>
              {ar ? 'وصول سريع للمواد العلمية والحضور ورصد الدرجات' : 'Quick access to materials, attendance, and grades'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {teacherClasses.length === 0 ? (
              <p className="text-muted-foreground py-10 text-center text-sm">
                {ar ? 'لا توجد مواد مسندة إليك حالياً.' : 'No subjects assigned yet.'}
              </p>
            ) : (
              <ul className="divide-y">
                {teacherClasses.map((c) => (
                  <li key={c.id} className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-muted-foreground font-mono text-xs">{c.code}</span>
                        <p className="truncate text-sm font-semibold">{c.name}</p>
                        {c.pending_grades > 0 && (
                          <Badge variant="secondary" className="text-[10px]">
                            {c.pending_grades} {ar ? 'درجة معلّقة' : 'pending'}
                          </Badge>
                        )}
                      </div>
                      <p className="text-muted-foreground mt-0.5 text-xs tabular-nums">
                        {c.student_count} {ar ? 'طالب مسجل' : 'enrolled students'}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <Button variant="outline" size="sm" asChild className="h-8 text-xs">
                        <Link href={`/cms/materials?subject_id=${c.id}`}>{ar ? 'مواد' : 'Materials'}</Link>
                      </Button>
                      <Button variant="outline" size="sm" asChild className="h-8 text-xs">
                        <Link href={`/cms/attendance?subject_id=${c.id}`}>{ar ? 'حضور' : 'Attendance'}</Link>
                      </Button>
                      <Button variant="outline" size="sm" asChild className="h-8 text-xs">
                        <Link href={`/cms/grades?subject_id=${c.id}`}>{ar ? 'درجات' : 'Grades'}</Link>
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

export function StudentDashboardView({
  locale,
  studentProfile,
  application,
  stats,
  todaySchedules,
  recentGrades,
  transcriptUrl,
}: {
  locale: string;
  studentProfile: {
    id: number;
    name: string;
    student_no: string;
    status?: string;
    department?: string | null;
    level?: { year: number; section: string } | null;
  } | null;
  application?: { status: string; rejected_reason?: string | null } | null;
  stats?: { enrolled_subjects: number; gpa: number | null; attendance_rate: number | null; today_classes_count: number };
  todaySchedules: ScheduleRow[];
  recentGrades: Array<{ subject?: string; code?: string; total?: number; grade_letter?: string }>;
  transcriptUrl?: string | null;
}) {
  const ar = locale === 'ar';

  if (!studentProfile) {
    if (application) {
      return <ApplicantDashboardCard locale={locale} application={application} />;
    }

    return <StudentNotLinkedCard locale={locale} />;
  }

  const kpis = [
    {
      label: ar ? 'المواد المسجّلة' : 'Enrolled Subjects',
      value: stats?.enrolled_subjects ?? 0,
      icon: BookOpen,
      iconClass: 'bg-primary/10 text-primary',
    },
    { label: ar ? 'المعدل الحالي' : 'Current GPA', value: stats?.gpa ?? '—', icon: Award, iconClass: 'bg-info/10 text-info' },
    {
      label: ar ? 'نسبة الحضور' : 'Attendance',
      value: stats?.attendance_rate != null ? `${stats.attendance_rate}%` : '—',
      icon: CalendarCheck,
      iconClass: 'bg-success/10 text-success',
    },
    {
      label: ar ? 'محاضرات اليوم' : "Today's Classes",
      value: stats?.today_classes_count ?? 0,
      icon: Calendar,
      iconClass: 'bg-warning/10 text-warning',
    },
  ];

  return (
    <>
      <StudentProfileHeader locale={locale} student={studentProfile} transcriptUrl={transcriptUrl} />

      {studentProfile.status === 'pending' && application && <ApplicationStatusBanner locale={locale} application={application} />}
      {studentProfile.status === 'pending' && !application && <PendingApprovalBanner locale={locale} />}

      <StudentQuickLinks locale={locale} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((card) => (
          <Card key={card.label}>
            <CardContent className="flex items-start justify-between gap-4 p-5">
              <div className="space-y-1.5">
                <p className="text-muted-foreground text-sm font-medium">{card.label}</p>
                <p className="font-display text-3xl leading-none font-bold tabular-nums">{card.value}</p>
              </div>
              <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${card.iconClass}`}>
                <card.icon className="h-5 w-5" />
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base">{ar ? 'جدول اليوم' : "Today's Schedule"}</CardTitle>
            <StudentViewAllLink locale={locale} href={route('dashboard.my-schedule')} />
          </CardHeader>
          <CardContent>
            <StudentScheduleList sessions={todaySchedules} locale={locale} emptyLabel={ar ? 'لا توجد محاضرات اليوم.' : 'No classes today.'} />
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base">{ar ? 'آخر الدرجات' : 'Recent Grades'}</CardTitle>
            <StudentViewAllLink locale={locale} href={route('dashboard.my-grades')} />
          </CardHeader>
          <CardContent>
            {recentGrades.length === 0 ? (
              <p className="text-muted-foreground py-10 text-center text-sm">{ar ? 'لا توجد درجات مرصودة بعد.' : 'No grades yet.'}</p>
            ) : (
              <ul className="divide-y">
                {recentGrades.map((g, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0">
                    <span className="truncate">
                      <span className="text-muted-foreground me-2 font-mono text-xs">{g.code}</span>
                      <span className="font-medium">{g.subject}</span>
                    </span>
                    <Badge variant="secondary" className="shrink-0 tabular-nums">
                      {g.grade_letter ?? g.total}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

export function ContentDashboardView({
  locale,
  stats,
}: {
  locale: string;
  stats: { blog_posts_count: number; published_posts_count: number; faqs_count: number; testimonials_count: number };
}) {
  const ar = locale === 'ar';

  const cards = [
    {
      label: ar ? 'الأخبار والمقالات' : 'Blog Posts',
      value: stats.blog_posts_count,
      href: '/dashboard/blog-posts/list',
      icon: FileText,
      iconClass: 'bg-primary/10 text-primary',
    },
    {
      label: ar ? 'منشور حالياً' : 'Published',
      value: stats.published_posts_count,
      href: '/dashboard/blog-posts/list',
      icon: BookOpen,
      iconClass: 'bg-success/10 text-success',
    },
    {
      label: ar ? 'الأسئلة الشائعة' : 'FAQs',
      value: stats.faqs_count,
      href: '/dashboard/faqs/list',
      icon: HelpCircle,
      iconClass: 'bg-info/10 text-info',
    },
    {
      label: ar ? 'آراء الخريجين' : 'Testimonials',
      value: stats.testimonials_count,
      href: '/dashboard/testimonials/list',
      icon: Star,
      iconClass: 'bg-warning/10 text-warning',
    },
  ];

  return (
    <>
      <div className="space-y-1">
        <h1 className="font-display text-2xl leading-snug font-bold sm:text-3xl ltr:tracking-tight rtl:tracking-normal">
          {ar ? 'لوحة إدارة المحتوى' : 'Content dashboard'}
        </h1>
        <p className="text-muted-foreground text-sm">
          {ar ? 'إدارة الأخبار والمقالات والصفحات العامة للموقع.' : 'Manage public news, FAQs, and site pages.'}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.label} href={card.href} className="block">
            <Card className="hover:border-primary/40 h-full transition-colors">
              <CardContent className="flex items-start justify-between gap-4 p-5">
                <div className="space-y-1.5">
                  <p className="text-muted-foreground text-sm font-medium">{card.label}</p>
                  <p className="font-display text-3xl leading-none font-bold tabular-nums">{card.value}</p>
                </div>
                <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${card.iconClass}`}>
                  <card.icon className="h-5 w-5" />
                </span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
