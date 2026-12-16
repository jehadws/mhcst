import { Button } from '@/components/ui/button';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs, enrollmentStatusLabel, semesterLabel } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsEnrollment } from '@/types/cms';
import { Head, Link } from '@inertiajs/react';
import { Edit } from 'lucide-react';

export default function EnrollmentShow({ enrollment }: { enrollment: CmsEnrollment }) {
  const { c } = useCms();

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [
    { label: c.nav.enrollments, href: '/cms/enrollments' },
    { label: enrollment.student?.name ?? c.enrollments.showDetails, href: `/cms/enrollments/${enrollment.id}` },
  ]);

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.enrollments.showTitle.replace('{name}', enrollment.student?.name ?? '')} />
      <div className="mx-auto max-w-3xl space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl">{enrollment.student?.name}</h1>
            <p className="text-muted-foreground text-sm">
              {enrollment.subject?.name} ({enrollment.subject?.code})
            </p>
          </div>
          <Button asChild variant="outline" className="gap-2">
            <Link href={`/cms/enrollments/${enrollment.id}/edit`}>
              <Edit className="h-4 w-4" /> {c.common.edit}
            </Link>
          </Button>
        </div>

        <dl className="bg-card divide-y rounded-xl border text-sm">
          <div className="flex justify-between p-4">
            <dt className="text-muted-foreground">{c.enrollments.studentNo}</dt>
            <dd className="font-semibold tabular-nums">{enrollment.student?.student_no}</dd>
          </div>
          <div className="flex justify-between p-4">
            <dt className="text-muted-foreground">{c.common.department}</dt>
            <dd className="font-semibold">{enrollment.student?.level?.department?.name ?? '—'}</dd>
          </div>
          <div className="flex justify-between p-4">
            <dt className="text-muted-foreground">{c.enrollments.yearSemester}</dt>
            <dd className="font-semibold">
              {enrollment.academic_year} — {semesterLabel(c, enrollment.semester)}
            </dd>
          </div>
          <div className="flex justify-between p-4">
            <dt className="text-muted-foreground">{c.common.status}</dt>
            <dd className="font-semibold">{enrollmentStatusLabel(c, enrollment.status)}</dd>
          </div>
          {enrollment.grade && (
            <div className="flex justify-between p-4">
              <dt className="text-muted-foreground">{c.common.grade}</dt>
              <dd className="font-semibold">{enrollment.grade.total ?? '—'}</dd>
            </div>
          )}
          <div className="flex justify-between p-4">
            <dt className="text-muted-foreground">{c.enrollments.attendanceRecords}</dt>
            <dd className="font-semibold">{enrollment.attendance?.length ?? 0}</dd>
          </div>
        </dl>
      </div>
    </AppLayout>
  );
}
