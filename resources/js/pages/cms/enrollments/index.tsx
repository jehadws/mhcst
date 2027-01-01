import AcademicFlowBar from '@/components/cms/academic-flow-bar';
import CmsErrorBanner from '@/components/cms/cms-error-banner';
import CmsPagination from '@/components/cms/cms-pagination';
import ReasonRejectDialog from '@/components/cms/reason-reject-dialog';
import WaFollowupsPanel from '@/components/cms/wa-followups';
import ConfirmationDialog from '@/components/confirmation-dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs, enrollmentStatusLabel, semesterLabel } from '@/lib/cms-helpers';
import { BreadcrumbItem, PaginatedData } from '@/types';
import { CmsEnrollment, CmsSubject, WaFollowup } from '@/types/cms';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Check, Edit, Eye, Plus, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';

interface EnrollmentFilters {
  subject_id?: string;
  academic_year?: string;
  semester?: string;
  status?: string;
  source?: string;
}

export default function EnrollmentsIndex({
  enrollments,
  subjects,
  filters = {},
  pendingCount = 0,
}: {
  enrollments: PaginatedData<CmsEnrollment>;
  subjects: CmsSubject[];
  filters?: EnrollmentFilters;
  pendingCount?: number;
}) {
  const { c, canManage } = useCms();
  const { props } = usePage<{ flash?: { wa_followups?: WaFollowup[] | null } }>();

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.enrollments, href: '/cms/enrollments' }]);

  const [deleteItem, setDeleteItem] = useState<CmsEnrollment | null>(null);
  const [rejectIds, setRejectIds] = useState<number[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);

  const pendingIds = useMemo(() => enrollments.data.filter((enr) => enr.status === 'pending').map((enr) => enr.id), [enrollments.data]);
  const allPendingSelected = pendingIds.length > 0 && pendingIds.every((id) => selected.includes(id));

  const toggleSelected = (id: number) => {
    setSelected((current) => (current.includes(id) ? current.filter((s) => s !== id) : [...current, id]));
  };

  const toggleSelectAllPending = () => {
    setSelected(allPendingSelected ? [] : pendingIds);
  };

  const applyFilter = (key: string, value: string) => {
    router.get('/cms/enrollments', { ...filters, [key]: value || undefined }, { preserveState: true });
  };

  const clearFilters = () => {
    router.get('/cms/enrollments', {}, { preserveState: true });
  };

  const approve = (ids: number[]) => {
    if (ids.length === 0 || busy) return;
    setBusy(true);
    router.post(
      '/cms/enrollments/approve',
      { enrollment_ids: ids },
      {
        preserveState: true,
        onSuccess: () => setSelected([]),
        onFinish: () => setBusy(false),
      },
    );
  };

  const handleReject = (reason: string) => {
    if (rejectIds.length === 0 || busy) return;
    setBusy(true);
    const bulk = rejectIds.length > 1;
    router.post(
      bulk ? '/cms/enrollments/bulk-reject' : `/cms/enrollments/${rejectIds[0]}/reject`,
      bulk ? { enrollment_ids: rejectIds, reason } : { reason },
      {
        preserveScroll: true,
        onSuccess: () => {
          setRejectIds([]);
          setSelected([]);
        },
        onFinish: () => setBusy(false),
      },
    );
  };

  const handleDelete = () => {
    if (!deleteItem || busy) return;
    setBusy(true);
    router.delete(`/cms/enrollments/${deleteItem.id}`, {
      onFinish: () => {
        setDeleteItem(null);
        setBusy(false);
      },
    });
  };

  const statusBadge = (status: string) => {
    const label = enrollmentStatusLabel(c, status);
    switch (status) {
      case 'pending':
        return <span className="bg-warning/10 text-warning rounded-full px-2.5 py-0.5 text-xs font-semibold">{label}</span>;
      case 'active':
        return <span className="bg-success/10 text-success rounded-full px-2.5 py-0.5 text-xs font-semibold">{label}</span>;
      case 'completed':
        return <span className="bg-primary/10 text-primary rounded-full px-2.5 py-0.5 text-xs font-semibold">{label}</span>;
      default:
        return <span className="bg-destructive/10 text-destructive rounded-full px-2.5 py-0.5 text-xs font-semibold">{label}</span>;
    }
  };

  const sourceBadge = (source: string) => {
    return source === 'self' ? (
      <span className="bg-info/10 text-info rounded-full px-2 py-0.5 text-xs font-medium">{c.enrollments.sourceSelf}</span>
    ) : (
      <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs font-medium">{c.enrollments.sourceAdmin}</span>
    );
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.nav.enrollments} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <CmsErrorBanner />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl">{c.enrollments.title}</h1>
            <p className="text-muted-foreground text-sm">{c.enrollments.subtitle}</p>
          </div>
          {canManage && (
            <Button asChild className="gap-2">
              <Link href="/cms/enrollments/create">
                <Plus className="h-4 w-4" /> {c.enrollments.add}
              </Link>
            </Button>
          )}
        </div>

        <AcademicFlowBar current="enrollments" />

        <div className="flex flex-wrap items-center gap-2">
          {[
            { status: '', label: c.enrollments.allStatuses },
            { status: 'pending', label: enrollmentStatusLabel(c, 'pending'), count: pendingCount },
            { status: 'active', label: enrollmentStatusLabel(c, 'active') },
            { status: 'completed', label: enrollmentStatusLabel(c, 'completed') },
            { status: 'withdrawn', label: enrollmentStatusLabel(c, 'withdrawn') },
            { status: 'dropped', label: enrollmentStatusLabel(c, 'dropped') },
          ].map((tab) => {
            const active = (filters.status ?? '') === tab.status;
            return (
              <button
                key={tab.status || 'all'}
                type="button"
                onClick={() => applyFilter('status', tab.status)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                  active ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-card text-muted-foreground hover:border-primary/40 border'
                }`}
              >
                {tab.label}
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-xs leading-none tabular-nums ${
                      active ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-warning/20 text-warning'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {props.flash?.wa_followups && props.flash.wa_followups.length > 0 && (
          <WaFollowupsPanel
            followups={props.flash.wa_followups}
            title={c.enrollments.followupsTitle}
            hint={c.enrollments.followupsHint}
            copyLabel={c.enrollments.copy}
            copiedLabel={c.enrollments.copied}
            dismissLabel={c.enrollments.dismiss}
          />
        )}

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-muted-foreground text-sm font-medium">{c.enrollments.filters}:</span>
          <select
            className="bg-background rounded-lg border px-3 py-2 text-sm"
            value={filters.subject_id ?? ''}
            onChange={(e) => applyFilter('subject_id', e.target.value)}
          >
            <option value="">{c.common.allSubjects}</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.code} — {subject.name}
              </option>
            ))}
          </select>
          <select
            className="bg-background rounded-lg border px-3 py-2 text-sm"
            value={filters.source ?? ''}
            onChange={(e) => applyFilter('source', e.target.value)}
          >
            <option value="">{c.enrollments.allSources}</option>
            <option value="self">{c.enrollments.sourceSelf}</option>
            <option value="admin">{c.enrollments.sourceAdmin}</option>
          </select>
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            {c.enrollments.clearFilters}
          </Button>
        </div>

        {canManage && pendingIds.length > 0 && (
          <div className="border-warning/20 bg-warning/10 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
              <Checkbox checked={allPendingSelected} onCheckedChange={toggleSelectAllPending} />
              {c.enrollments.pendingBadge} ({pendingIds.length})
            </label>
            <div className="flex items-center gap-2">
              <Button size="sm" className="gap-2" disabled={selected.length === 0 || busy} onClick={() => approve(selected)}>
                <Check className="h-4 w-4" />
                {c.enrollments.approveSelected}
                {selected.length > 0 && ` (${selected.length})`}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-destructive/40 text-destructive hover:bg-destructive/10 gap-2"
                disabled={selected.length === 0 || busy}
                onClick={() => setRejectIds(selected.filter((id) => pendingIds.includes(id)))}
              >
                <X className="h-4 w-4" />
                {c.enrollments.rejectSelected}
                {selected.length > 0 && ` (${selected.filter((id) => pendingIds.includes(id)).length})`}
              </Button>
            </div>
          </div>
        )}

        <div className="bg-card overflow-x-auto rounded-xl border shadow-sm">
          <table className="w-full text-start text-sm">
            <thead className="bg-muted text-muted-foreground border-b">
              <tr>
                {canManage && (
                  <th className="w-10 p-4">
                    <Checkbox checked={allPendingSelected} disabled={pendingIds.length === 0} onCheckedChange={toggleSelectAllPending} />
                  </th>
                )}
                <th className="p-4 text-start font-semibold">{c.common.student}</th>
                <th className="p-4 text-start font-semibold">{c.enrollments.studentNo}</th>
                <th className="p-4 text-start font-semibold">{c.enrollments.subject}</th>
                <th className="p-4 text-start font-semibold">{c.enrollments.academicYear}</th>
                <th className="p-4 text-start font-semibold">{c.enrollments.semester}</th>
                <th className="p-4 text-start font-semibold">{c.common.status}</th>
                <th className="p-4 text-start font-semibold">{c.enrollments.source}</th>
                <th className="p-4 text-end font-semibold">{c.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {enrollments.data.length === 0 ? (
                <tr>
                  <td colSpan={canManage ? 9 : 8} className="text-muted-foreground px-6 py-10 text-center">
                    {c.enrollments.empty}
                  </td>
                </tr>
              ) : (
                enrollments.data.map((enr) => (
                  <tr key={enr.id} className="hover:bg-muted/50">
                    {canManage && (
                      <td className="p-4">
                        {enr.status === 'pending' && <Checkbox checked={selected.includes(enr.id)} onCheckedChange={() => toggleSelected(enr.id)} />}
                      </td>
                    )}
                    <td className="p-4 font-semibold">{enr.student?.name}</td>
                    <td className="p-4 text-xs tabular-nums">{enr.student?.student_no}</td>
                    <td className="p-4 font-medium">
                      {enr.subject?.name} ({enr.subject?.code})
                    </td>
                    <td className="p-4">{enr.academic_year}</td>
                    <td className="p-4">{semesterLabel(c, enr.semester)}</td>
                    <td className="p-4">{statusBadge(enr.status)}</td>
                    <td className="p-4">{sourceBadge(enr.source)}</td>
                    <td className="p-4 text-end">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/cms/enrollments/${enr.id}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        {canManage && (
                          <>
                            {enr.status === 'pending' && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={busy}
                                  onClick={() => approve([enr.id])}
                                  title={c.enrollments.approve}
                                  className="text-success hover:text-success/80"
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={busy}
                                  onClick={() => setRejectIds([enr.id])}
                                  title={c.enrollments.reject}
                                  className="text-destructive hover:text-destructive/80"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                            <Button variant="ghost" size="sm" asChild>
                              <Link href={`/cms/enrollments/${enr.id}/edit`}>
                                <Edit className="h-4 w-4" />
                              </Link>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteItem(enr)}
                              className="text-destructive hover:text-destructive/80"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <CmsPagination paginator={enrollments} />

        <ConfirmationDialog
          isOpen={!!deleteItem}
          onClose={() => setDeleteItem(null)}
          onConfirm={handleDelete}
          title={c.enrollments.deleteTitle}
          description={c.enrollments.deleteDescription}
        />

        <ReasonRejectDialog
          isOpen={rejectIds.length > 0}
          onClose={() => setRejectIds([])}
          onSubmit={handleReject}
          title={c.enrollments.bulkRejectTitle}
          description={c.enrollments.bulkRejectDescription}
          reasonLabel={c.enrollments.reasonLabel}
          reasonPlaceholder={c.enrollments.reasonPlaceholder}
          presets={c.enrollments.rejectReasons}
          confirmText={c.enrollments.reject}
          cancelText={c.common.cancel}
          processing={busy}
        />
      </div>
    </AppLayout>
  );
}
