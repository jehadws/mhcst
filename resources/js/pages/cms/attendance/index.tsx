import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsEnrollment, CmsSubject } from '@/types/cms';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { AlertCircle, CheckCircle, Clock, Download, FileText, ShieldCheck, XCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface AttendanceAlert {
  has_alert: boolean;
  consecutive_absences: number;
  absence_rate: number;
  alert_reasons: string[];
}

export default function AttendanceIndex({
  subjects,
  selectedSubjectId,
  date,
  enrollments,
  alerts,
}: {
  subjects: CmsSubject[];
  selectedSubjectId: number;
  date: string;
  enrollments: CmsEnrollment[];
  alerts: Record<number, AttendanceAlert>;
}) {
  const { c, canManage } = useCms();
  const serverErrors = usePage().props.errors as Record<string, string>;
  const serverError = serverErrors ? Object.values(serverErrors)[0] : null;

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.attendance, href: '/cms/attendance' }]);

  const [attendanceState, setAttendanceState] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const initial: Record<number, string> = {};
    enrollments.forEach((e) => {
      initial[e.id] = e.attendance && e.attendance[0] ? e.attendance[0].status : 'present';
    });
    setAttendanceState(initial);
  }, [enrollments]);

  const handleSubjectDateChange = (subId: number, d: string) => {
    router.get('/cms/attendance', { subject_id: subId, date: d }, { preserveState: true });
  };

  const setStatus = (enrollmentId: number, status: string) => {
    setAttendanceState((prev) => ({ ...prev, [enrollmentId]: status }));
  };

  const markAllPresent = () => {
    const updated: Record<number, string> = {};
    enrollments.forEach((e) => {
      updated[e.id] = 'present';
    });
    setAttendanceState(updated);
  };

  const saveAttendance = () => {
    setSaving(true);
    const records = Object.entries(attendanceState).map(([enrId, status]) => ({
      enrollment_id: parseInt(enrId),
      status: status,
    }));

    router.post(
      '/cms/attendance/bulk',
      { date: date, records: records },
      {
        onFinish: () => setSaving(false),
      },
    );
  };

  const summary = useMemo(() => {
    const counts = { present: 0, absent: 0, late: 0, excused: 0, alerts: 0 };
    for (const e of enrollments) {
      const st = (attendanceState[e.id] || 'present') as 'present' | 'absent' | 'late' | 'excused';
      if (st in counts) counts[st] += 1;
      if (alerts[e.id]) counts.alerts += 1;
    }
    return counts;
  }, [enrollments, attendanceState, alerts]);

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.attendance.title} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl ltr:tracking-tight rtl:tracking-normal">
              {c.attendance.title}
            </h1>
            <p className="text-muted-foreground text-sm">{c.attendance.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canManage && (
              <>
                <Button variant="outline" size="sm" asChild className="gap-1.5 rounded-lg">
                  <a href={`/cms/attendance/export?format=xlsx&subject_id=${selectedSubjectId}&date=${date}`}>
                    <Download className="h-4 w-4" /> {c.common.exportExcel}
                  </a>
                </Button>
                <Button variant="outline" size="sm" asChild className="gap-1.5 rounded-lg">
                  <a
                    href={`/cms/attendance/export?format=pdf&subject_id=${selectedSubjectId}&date=${date}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FileText className="h-4 w-4" /> {c.common.exportPdf}
                  </a>
                </Button>
              </>
            )}
            <Button variant="outline" size="sm" onClick={markAllPresent} className="rounded-lg">
              {c.attendance.markAllPresent}
            </Button>
            <Button size="sm" onClick={saveAttendance} disabled={saving} className="rounded-lg shadow-sm">
              {saving ? c.common.saving : c.attendance.saveSheet}
            </Button>
          </div>
        </div>

        {serverError && (
          <div className="border-destructive/20 bg-destructive/10 text-destructive rounded-xl border p-4 text-sm font-medium">{serverError}</div>
        )}

        <div className="bg-card flex flex-wrap items-end gap-3 rounded-xl border p-3">
          <div className="min-w-[240px] flex-1 sm:max-w-sm">
            <label className="text-muted-foreground mb-1 block text-xs font-semibold">{c.attendance.selectSubject}</label>
            <select
              className="bg-muted/50 hover:bg-muted focus:ring-primary h-9 w-full rounded-lg border-0 px-3 text-sm font-medium transition-colors outline-none focus:ring-1"
              value={selectedSubjectId}
              onChange={(e) => handleSubjectDateChange(parseInt(e.target.value), date)}
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-muted-foreground mb-1 block text-xs font-semibold">{c.attendance.selectDate}</label>
            <Input
              type="date"
              value={date}
              onChange={(e) => handleSubjectDateChange(selectedSubjectId, e.target.value)}
              className="bg-muted/50 h-9 border-0 shadow-none focus-visible:ring-1"
            />
          </div>

          {enrollments.length > 0 && (
            <div className="ms-auto flex flex-wrap items-center gap-2 text-xs font-semibold tabular-nums">
              <span className="bg-success/10 text-success rounded-full px-2.5 py-1">
                {c.labels.attendanceStatus.present}: {summary.present}
              </span>
              <span className="bg-destructive/10 text-destructive rounded-full px-2.5 py-1">
                {c.labels.attendanceStatus.absent}: {summary.absent}
              </span>
              <span className="bg-warning/15 text-warning rounded-full px-2.5 py-1">
                {c.labels.attendanceStatus.late}: {summary.late}
              </span>
              <span className="bg-primary/10 text-primary rounded-full px-2.5 py-1">
                {c.labels.attendanceStatus.excused}: {summary.excused}
              </span>
            </div>
          )}
        </div>

        <div className="bg-card overflow-x-auto rounded-2xl border shadow-xs">
          <table className="w-full text-start text-sm">
            <thead className="bg-muted/50 text-muted-foreground border-b">
              <tr>
                <th className="p-4 text-start text-xs font-semibold">{c.attendance.studentName}</th>
                <th className="p-4 text-start text-xs font-semibold">{c.attendance.studentNo}</th>
                <th className="p-4 text-center text-xs font-semibold">{c.attendance.todayStatus}</th>
                <th className="p-4 text-start text-xs font-semibold">{c.attendance.absenceAlerts}</th>
              </tr>
            </thead>
            <tbody className="divide-border/70 divide-y">
              {enrollments.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-muted-foreground px-6 py-10 text-center">
                    {c.attendance.empty}
                  </td>
                </tr>
              ) : (
                enrollments.map((enr) => {
                  const st = attendanceState[enr.id] || 'present';
                  const alertInfo = alerts[enr.id];

                  return (
                    <tr key={enr.id} className="hover:bg-muted/35 transition-colors">
                      <td className="p-4 font-semibold">
                        {enr.student ? (
                          <Link href={`/cms/students/${enr.student.id}`} className="hover:text-primary transition-colors">
                            {enr.student.name}
                          </Link>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="text-muted-foreground p-4 font-mono text-xs tabular-nums" dir="ltr">
                        {enr.student?.student_no}
                      </td>
                      <td className="p-4 text-center">
                        <div className="inline-flex flex-wrap items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setStatus(enr.id, 'present')}
                            className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                              st === 'present' ? 'bg-success text-success-foreground shadow-xs' : 'bg-muted/70 text-muted-foreground hover:bg-muted'
                            }`}
                          >
                            <CheckCircle className="h-3.5 w-3.5" /> {c.labels.attendanceStatus.present}
                          </button>
                          <button
                            type="button"
                            onClick={() => setStatus(enr.id, 'absent')}
                            className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                              st === 'absent'
                                ? 'bg-destructive text-destructive-foreground shadow-xs'
                                : 'bg-muted/70 text-muted-foreground hover:bg-muted'
                            }`}
                          >
                            <XCircle className="h-3.5 w-3.5" /> {c.labels.attendanceStatus.absent}
                          </button>
                          <button
                            type="button"
                            onClick={() => setStatus(enr.id, 'late')}
                            className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                              st === 'late' ? 'bg-warning text-warning-foreground shadow-xs' : 'bg-muted/70 text-muted-foreground hover:bg-muted'
                            }`}
                          >
                            <Clock className="h-3.5 w-3.5" /> {c.labels.attendanceStatus.late}
                          </button>
                          <button
                            type="button"
                            onClick={() => setStatus(enr.id, 'excused')}
                            className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                              st === 'excused' ? 'bg-primary text-primary-foreground shadow-xs' : 'bg-muted/70 text-muted-foreground hover:bg-muted'
                            }`}
                          >
                            <ShieldCheck className="h-3.5 w-3.5" /> {c.labels.attendanceStatus.excused}
                          </button>
                        </div>
                      </td>
                      <td className="p-4">
                        {alertInfo ? (
                          <div className="text-destructive bg-destructive/10 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            {alertInfo.alert_reasons.join(' ')}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">{c.attendance.ok}</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
