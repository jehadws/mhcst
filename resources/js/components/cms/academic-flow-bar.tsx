import { useCms } from '@/hooks/use-cms';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export type AcademicFlowStep = 'departments' | 'programs' | 'levels' | 'subjects' | 'students' | 'enrollments';

export default function AcademicFlowBar({ current }: { current: AcademicFlowStep }) {
  const { c, isRTL, locale } = useCms();
  const ar = locale === 'ar';
  const Separator = isRTL ? ChevronLeft : ChevronRight;

  const steps: Array<{ key: AcademicFlowStep; label: string; href: string; hint: string }> = [
    {
      key: 'departments',
      label: c.nav.departments,
      href: '/cms/departments',
      hint: ar ? 'الوحدة الأساسية' : 'Top level',
    },
    {
      key: 'programs',
      label: c.nav.programs,
      href: '/cms/programs',
      hint: ar ? 'التخصص والخطة الدراسية' : 'Track & study plan',
    },
    {
      key: 'levels',
      label: c.nav.levels,
      href: '/cms/levels',
      hint: ar ? 'السنة والمجموعة (A/B)' : 'Year & group (A/B)',
    },
    {
      key: 'subjects',
      label: c.nav.subjects,
      href: '/cms/subjects',
      hint: ar ? 'مقررات الأقسام والخطط' : 'Department & plan courses',
    },
    {
      key: 'students',
      label: c.nav.students,
      href: '/cms/students',
      hint: ar ? 'ملفات الطلاب' : 'Student profiles',
    },
    {
      key: 'enrollments',
      label: c.nav.enrollments,
      href: '/cms/enrollments',
      hint: ar ? 'ربط الطالب بالمادة في الفصل' : 'Student + subject for the term',
    },
  ];

  const activeStep = steps.find((s) => s.key === current);

  return (
    <div className="bg-muted/40 flex flex-col gap-2 rounded-xl border px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
      <nav aria-label={ar ? 'مسار الهيكل الأكاديمي' : 'Academic hierarchy'} className="flex flex-wrap items-center gap-1 text-xs">
        {steps.map((step, idx) => {
          const isActive = step.key === current;
          return (
            <div key={step.key} className="flex items-center gap-1">
              {idx > 0 && <Separator className="text-muted-foreground/60 h-3.5 w-3.5 shrink-0" />}
              <Link
                href={step.href}
                className={cn(
                  'rounded-md px-2 py-1 font-medium transition-colors',
                  isActive ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:bg-background hover:text-foreground',
                )}
              >
                <span className="me-1 tabular-nums opacity-70">{idx + 1}.</span>
                {step.label}
              </Link>
            </div>
          );
        })}
      </nav>
      {activeStep && <span className="text-muted-foreground shrink-0 text-xs">{activeStep.hint}</span>}
    </div>
  );
}
