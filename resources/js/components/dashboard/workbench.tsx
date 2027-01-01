import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { Workbench } from '@/types/cms';
import { Link } from '@inertiajs/react';
import {
  AlarmClock,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  FileStack,
  UserX,
} from 'lucide-react';

interface WorkbenchSectionProps {
  workbench: Workbench;
  locale: string;
}

const semesterLabel = (semester: string | null, ar: boolean): string => {
  if (!semester) return '';
  if (semester === 'first') return ar ? 'الفصل الأول' : 'First Semester';
  if (semester === 'second') return ar ? 'الفصل الثاني' : 'Second Semester';
  if (semester === 'summer') return ar ? 'الفصل الصيفي' : 'Summer Semester';
  return semester;
};

/**
 * Compact, scannable Admin Action Center:
 * - Left: prioritized decision queues (applications, enrollments, document
 *   requests, students without enrollment) with direct links.
 * - Right: upcoming term deadlines with urgency pills.
 * - Over-capacity alert only expands when an actual violation exists.
 */
export function WorkbenchSection({ workbench, locale }: WorkbenchSectionProps) {
  const ar = locale === 'ar';
  const numberFmt = new Intl.NumberFormat(ar ? 'ar-LY' : 'en-GB');
  const Chevron = ar ? ArrowLeft : ArrowRight;

  const deadlines = workbench.deadlines.map((deadline) => {
    const label =
      deadline.key === 'registration_ends_at'
        ? ar
          ? 'نهاية تسجيل المواد'
          : 'Registration ends'
        : deadline.key === 'add_drop_deadline'
          ? ar
            ? 'آخر موعد للإضافة والحذف'
            : 'Add / drop deadline'
          : ar
            ? 'موعد تسليم الدرجات'
            : 'Grade entry deadline';

    return { ...deadline, label };
  });

  const totalApplications = workbench.applications_submitted + workbench.applications_under_review;
  const docRequests = workbench.pending_document_requests ?? 0;

  const queues = [
    {
      label: ar ? 'طلبات القبول الجديدة' : 'Admission applications',
      hint: ar
        ? `${numberFmt.format(workbench.applications_submitted)} مُرسلة · ${numberFmt.format(workbench.applications_under_review)} قيد المراجعة`
        : `${numberFmt.format(workbench.applications_submitted)} submitted · ${numberFmt.format(workbench.applications_under_review)} in review`,
      count: totalApplications,
      href: '/cms/applications',
      icon: FileStack,
      iconClass: 'bg-info/10 text-info',
    },
    {
      label: ar ? 'اختيارات مواد بانتظار الاعتماد' : 'Pending enrollment picks',
      hint: ar ? 'تحتاج مراجعة وموافقة الإدارة' : 'Awaiting admin approval',
      count: workbench.pending_enrollments,
      href: '/cms/enrollments?status=pending',
      icon: ClipboardList,
      iconClass: 'bg-warning/10 text-warning',
    },
    {
      label: ar ? 'طلبات المستندات الرسمية' : 'Official document requests',
      hint: ar ? 'إفادات قيد وكشوف درجات' : 'Enrollment letters & transcripts',
      count: docRequests,
      href: '/cms/document-requests?status=pending',
      icon: FileCheck2,
      iconClass: 'bg-primary/10 text-primary',
    },
    {
      label: ar ? 'طلاب نشطون بدون تسجيل هذا الفصل' : 'Active students without enrollment',
      hint: ar ? 'لم يسجلوا مواد في الفصل الحالي' : 'No courses registered this term',
      count: workbench.students_without_enrollment_count,
      href: '/cms/students',
      icon: UserX,
      iconClass: 'bg-destructive/10 text-destructive',
    },
  ];

  const totalPending = totalApplications + workbench.pending_enrollments + docRequests + workbench.students_without_enrollment_count;

  const daysLeft = (deadline: (typeof deadlines)[number]) => {
    if (deadline.date === null) return ar ? 'غير محدد' : 'Not set';
    if (deadline.passed) return ar ? 'انقضى' : 'Passed';
    if (deadline.days_remaining === 0) return ar ? 'اليوم' : 'Today';
    return ar ? `متبقٍ ${numberFmt.format(deadline.days_remaining ?? 0)} يوم` : `${numberFmt.format(deadline.days_remaining ?? 0)}d left`;
  };

  const termLabel =
    workbench.term.academic_year && workbench.term.semester
      ? `${workbench.term.academic_year} · ${semesterLabel(workbench.term.semester, ar)}`
      : null;

  return (
    <div className="flex flex-col gap-5" data-testid="workbench">
      {workbench.over_capacity_count > 0 && (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-destructive flex flex-wrap items-center gap-2 text-base">
              <AlertTriangle className="h-5 w-5" />
              {ar ? 'تنبيه: شعب تجاوزت الطاقة الاستيعابية' : 'Alert: over-capacity sections'}
              <Badge variant="destructive">{numberFmt.format(workbench.over_capacity_count)}</Badge>
            </CardTitle>
            <CardDescription>
              {ar
                ? 'عدد المسجلين يتجاوز سعة المقاعد المعتمدة — يُرجى مراجعة الشعب التالية.'
                : 'Active enrollments exceed approved section capacity — review the sections below.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="bg-background overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-muted-foreground border-b text-start text-xs [&_th]:px-3 [&_th]:py-2.5">
                    <th className="text-start">{ar ? 'الشعبة' : 'Section'}</th>
                    <th className="text-start">{ar ? 'المادة' : 'Subject'}</th>
                    <th className="text-start">{ar ? 'الفصل' : 'Term'}</th>
                    <th className="text-start">{ar ? 'المسجلون / السعة' : 'Enrolled / seats'}</th>
                  </tr>
                </thead>
                <tbody>
                  {workbench.over_capacity.map((row, index) => (
                    <tr key={`${row.subject}-${row.term}-${index}`} className="border-b last:border-0">
                      <td className="px-3 py-2.5 font-medium">
                        {ar ? `سنة ${row.level_year} - شعبة ${row.level_section}` : `Year ${row.level_year} - Section ${row.level_section}`}
                      </td>
                      <td className="px-3 py-2.5">{row.subject}</td>
                      <td className="text-muted-foreground px-3 py-2.5 text-xs">{row.term}</td>
                      <td className="text-destructive px-3 py-2.5 font-semibold tabular-nums">
                        {numberFmt.format(row.enrolled)} / {numberFmt.format(row.capacity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Action Queue */}
        <Card className="min-w-0 lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-4">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base">
                {ar ? 'مهام تتطلب إجراءً' : 'Action queue'}
                {totalPending > 0 ? (
                  <Badge variant="secondary" className="tabular-nums">
                    {numberFmt.format(totalPending)}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="border-success/30 text-success gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    {ar ? 'مكتمل' : 'All clear'}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>{ar ? 'اضغط على أي بند للانتقال مباشرة إلى قائمته' : 'Click any row to open its queue'}</CardDescription>
            </div>
            {workbench.over_capacity_count === 0 && (
              <span className="bg-success/10 text-success hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium sm:inline-flex">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {ar ? 'السعة سليمة' : 'Capacity OK'}
              </span>
            )}
          </CardHeader>
          <CardContent className="pt-0">
            <ul className="divide-y">
              {queues.map((queue) => (
                <li key={queue.href}>
                  <Link
                    href={queue.href}
                    className="group hover:bg-muted/50 -mx-2 flex items-center justify-between gap-4 rounded-xl px-2 py-3 transition-colors"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${queue.iconClass}`}>
                        <queue.icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{queue.label}</p>
                        <p className="text-muted-foreground truncate text-xs">{queue.hint}</p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <span
                        className={`min-w-8 rounded-full px-2.5 py-0.5 text-center text-xs font-bold tabular-nums ${
                          queue.count > 0 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {numberFmt.format(queue.count)}
                      </span>
                      <Chevron className="text-muted-foreground group-hover:text-foreground h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>

            {workbench.students_without_enrollment.length > 0 && (
              <div className="bg-muted/40 mt-4 rounded-xl border p-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-muted-foreground text-xs font-semibold">{ar ? 'أبرز الطلاب غير المسجلين' : 'Students awaiting registration'}</p>
                  <Link href="/cms/students" className="text-primary text-xs font-medium hover:underline">
                    {ar ? 'عرض الكل' : 'View all'}
                  </Link>
                </div>
                <div className="flex flex-wrap gap-2">
                  {workbench.students_without_enrollment.slice(0, 5).map((student) => (
                    <Link
                      key={student.id}
                      href={`/cms/students/${student.id}`}
                      className="bg-background hover:border-primary/40 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors"
                    >
                      <span>{student.name}</span>
                      <span className="text-muted-foreground font-mono text-[10px]" dir="ltr">
                        {student.student_no}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Deadlines */}
        <Card className="min-w-0 lg:col-span-5">
          <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-4">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base">
                <AlarmClock className="text-primary h-4 w-4" />
                {ar ? 'المواعيد النهائية للفصل' : 'Term deadlines'}
              </CardTitle>
              <CardDescription>{termLabel ?? (ar ? 'لا يوجد فصل دراسي مفعّل حالياً' : 'No active term configured yet')}</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild className="h-8 gap-1.5 text-xs">
              <Link href="/cms/settings">
                <CalendarClock className="h-3.5 w-3.5" />
                {ar ? 'الإعدادات' : 'Settings'}
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5 pt-0">
            {deadlines.map((deadline) => {
              const badgeClass =
                deadline.date === null
                  ? 'bg-muted text-muted-foreground'
                  : deadline.passed
                    ? 'bg-muted text-muted-foreground line-through'
                    : (deadline.days_remaining ?? 0) <= 3
                      ? 'bg-destructive/10 text-destructive'
                      : 'bg-warning/10 text-warning';

              return (
                <div key={deadline.key} className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{deadline.label}</p>
                    <p className="text-muted-foreground mt-0.5 text-xs tabular-nums" dir="ltr">
                      {deadline.date ?? (ar ? 'لم يُحدد' : 'Not configured')}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}>{daysLeft(deadline)}</span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default WorkbenchSection;
