import { PendingApprovalBanner, StudentNotLinkedCard, StudentProfileHeader, type StudentProfile } from '@/components/dashboard/student';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useSite } from '@/context/site-context';
import AppLayout from '@/layouts/app-layout';
import { BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import { CheckCircle2, Circle, Clock, GraduationCap, Loader } from 'lucide-react';

interface PlanItem {
  id: number;
  code: string;
  name: string;
  name_en?: string | null;
  credits: number;
  has_lab: boolean;
  semester?: string | null;
  study_year?: number | null;
  type: 'required' | 'elective';
  category?: string | null;
  progress_status: 'completed' | 'in_progress' | 'pending' | 'remaining';
  grade?: { total: number | null; grade_letter: string | null } | null;
}

interface ProgressSummary {
  total_units: number;
  completed_units: number;
  in_progress_units: number;
  remaining_units: number;
  completion_percent: number;
  courses_total: number;
  courses_completed: number;
  gpa: number | null;
}

interface ProgramSummary {
  name: string;
  name_en?: string | null;
  degree_title: string;
  degree_title_en?: string | null;
  duration_years: number;
  total_units: number;
}

export default function MyProgress({
  student,
  program,
  summary,
  plan,
}: {
  student: StudentProfile | null;
  program: ProgramSummary | null;
  summary: ProgressSummary | null;
  plan: PlanItem[];
}) {
  const { t, locale } = useSite();
  const ar = locale === 'ar';
  const title = ar ? 'تقدمي الأكاديمي' : 'Academic Progress';

  const breadcrumbs: BreadcrumbItem[] = [
    { title: t.dashboard.sidebar.items.dashboard, href: '/dashboard' },
    { title, href: '/dashboard/my-progress' },
  ];

  const groupedByYear = Object.entries(
    plan.reduce<Record<string, PlanItem[]>>((acc, item) => {
      const key = item.study_year ? String(item.study_year) : '0';
      acc[key] = [...(acc[key] ?? []), item];
      return acc;
    }, {}),
  ).sort(([a], [b]) => Number(a) - Number(b));

  const statusMeta = (status: PlanItem['progress_status']) => {
    switch (status) {
      case 'completed':
        return {
          label: ar ? 'مكتملة' : 'Passed',
          icon: CheckCircle2,
          badgeClass: 'bg-success/10 text-success border-success/20',
          iconClass: 'text-success',
        };
      case 'in_progress':
        return {
          label: ar ? 'قيد الدراسة' : 'In Progress',
          icon: Loader,
          badgeClass: 'bg-info/10 text-info border-info/20',
          iconClass: 'text-info',
        };
      case 'pending':
        return {
          label: ar ? 'بانتظار الاعتماد' : 'Pending',
          icon: Clock,
          badgeClass: 'bg-warning/10 text-warning border-warning/20',
          iconClass: 'text-warning',
        };
      default:
        return {
          label: ar ? 'متبقية' : 'Remaining',
          icon: Circle,
          badgeClass: 'bg-muted text-muted-foreground',
          iconClass: 'text-muted-foreground/60',
        };
    }
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={title} />
      <div className="space-y-6 px-4 py-6">
        {student === null ? (
          <StudentNotLinkedCard locale={locale} />
        ) : (
          <div className="space-y-6">
            {student.status === 'pending' && <PendingApprovalBanner locale={locale} />}
            <StudentProfileHeader locale={locale} student={student} transcriptUrl={route('dashboard.my-transcript')} />

            {program === null || summary === null ? (
              <Card>
                <CardContent className="text-muted-foreground flex flex-col items-center gap-2 py-12 text-center">
                  <GraduationCap className="h-8 w-8 opacity-50" />
                  <p>{ar ? 'لم يتم ربط برنامجك الدراسي بعد.' : 'No academic program study plan is linked to your profile yet.'}</p>
                </CardContent>
              </Card>
            ) : (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <GraduationCap className="h-5 w-5" />
                      {ar ? program.name : program.name_en || program.name}
                    </CardTitle>
                    <CardDescription>{ar ? program.degree_title : program.degree_title_en || program.degree_title}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold">{ar ? 'نسبة الإنجاز الكلية' : 'Overall completion'}</span>
                      <span className="font-bold tabular-nums">{summary.completion_percent}%</span>
                    </div>
                    <div className="bg-muted h-3 w-full overflow-hidden rounded-full">
                      <div className="bg-primary h-full transition-all duration-500" style={{ width: `${summary.completion_percent}%` }} />
                    </div>
                  </CardContent>
                </Card>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { label: ar ? 'الوحدات المنجزة' : 'Completed units', value: `${summary.completed_units} / ${summary.total_units}` },
                    { label: ar ? 'الوحدات قيد الدراسة' : 'In progress units', value: summary.in_progress_units },
                    { label: ar ? 'الوحدات المتبقية للتخرج' : 'Remaining to complete', value: summary.remaining_units },
                    { label: ar ? 'المعدل العام' : 'Cumulative average', value: summary.gpa ?? '—' },
                  ].map((stat) => (
                    <Card key={stat.label}>
                      <CardContent className="p-5">
                        <p className="text-muted-foreground text-sm">{stat.label}</p>
                        <p className="font-display mt-1 text-2xl font-extrabold tabular-nums">{stat.value}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {plan.length === 0 ? (
                  <Card>
                    <CardContent className="text-muted-foreground py-10 text-center text-sm">
                      {ar ? 'لم تُضف مواد إلى الخطة الدراسية لهذا البرنامج بعد.' : 'No courses have been added to this program study plan yet.'}
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-5">
                    {groupedByYear.map(([year, items]) => (
                      <Card key={year}>
                        <CardHeader className="pb-3">
                          <CardTitle className="flex items-center gap-2 text-base">
                            <span>{year === '0' ? (ar ? 'مواد الخطة الدراسية' : 'Program Courses') : ar ? `السنة ${year}` : `Year ${year}`}</span>
                            {student.level && String(student.level.year) === year && (
                              <Badge variant="outline" className="border-primary/25 bg-primary/10 text-primary text-[11px] font-semibold">
                                {ar ? 'السنة الحالية' : 'Current year'}
                              </Badge>
                            )}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ul className="divide-y">
                            {items.map((item) => {
                              const meta = statusMeta(item.progress_status);
                              const Icon = meta.icon;

                              return (
                                <li
                                  key={item.id}
                                  className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                                >
                                  <div className="flex min-w-0 items-start gap-3">
                                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${meta.iconClass}`} />
                                    <div className="min-w-0">
                                      <p className="text-sm font-medium">
                                        <span className="text-muted-foreground me-2 font-mono text-xs">{item.code}</span>
                                        {ar ? item.name : item.name_en || item.name}
                                      </p>
                                      <p className="text-muted-foreground text-xs">
                                        {item.credits} {ar ? 'وحدة' : 'credits'}
                                        {item.type === 'elective' ? ` · ${ar ? 'اختياري' : 'Elective'}` : ''}
                                        {item.has_lab ? ` · ${ar ? 'معمل' : 'Lab'}` : ''}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex shrink-0 items-center gap-2">
                                    {item.grade?.total != null && (
                                      <span className="text-xs font-semibold tabular-nums">
                                        {item.grade.total}
                                        {item.grade.grade_letter ? ` (${item.grade.grade_letter})` : ''}
                                      </span>
                                    )}
                                    <Badge variant="outline" className={meta.badgeClass}>
                                      {meta.label}
                                    </Badge>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
