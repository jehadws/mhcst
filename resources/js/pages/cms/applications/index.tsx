import CmsPagination from '@/components/cms/cms-pagination';
import ReasonRejectDialog from '@/components/cms/reason-reject-dialog';
import WaFollowupsPanel from '@/components/cms/wa-followups';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem, PaginatedData } from '@/types';
import type { WaFollowup } from '@/types/cms';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Check, CheckCircle2, Clock, Copy, FileText, MessageCircle, Search, XCircle } from 'lucide-react';
import { FormEventHandler, useMemo, useState } from 'react';

interface ApplicationDocumentRow {
  id: number;
  status: string;
  copies_received: number;
  original_received: boolean;
  notes?: string | null;
  type?: { code: string; name: string; must_be_original: boolean; copies_required: number } | null;
}

interface ApplicationRow {
  id: number;
  status: string;
  applicant_type?: 'new' | 'transfer';
  is_international?: boolean;
  rejected_reason?: string | null;
  submitted_at?: string | null;
  applicant: {
    name?: string | null;
    email?: string | null;
    phone?: string | null;
    nationality?: string | null;
    national_id?: string | null;
    passport_no?: string | null;
    previous_qualification?: string | null;
    previous_institution?: string | null;
  };
  department?: string | null;
  department_id?: number | null;
  program?: string | null;
  program_id?: number | null;
  level?: { year: number; section: string } | null;
  level_id?: number | null;
  documents?: ApplicationDocumentRow[];
  student_no?: string | null;
  wa_link: string | null;
  wa_message: string;
}

interface LevelOption {
  id: number;
  program_id?: number | null;
  year: number;
  section: string;
  label: string;
}

export default function ApplicationsIndex({
  applications,
  counts,
  filters,
  levels = [],
}: {
  applications: PaginatedData<ApplicationRow>;
  counts: Record<string, number>;
  filters: { search?: string; status?: string };
  levels?: LevelOption[];
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';
  const { props } = usePage<{ flash?: { success?: string; wa_followups?: WaFollowup[] | null } }>();
  const t = c.applications;

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: t.title, href: '/cms/applications' }]);

  const [rejectIds, setRejectIds] = useState<number[]>([]);
  const [acceptItem, setAcceptItem] = useState<ApplicationRow | null>(null);
  const [docsItem, setDocsItem] = useState<ApplicationRow | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  const acceptForm = useForm<{ level_id: string; generate_password: boolean }>({
    level_id: '',
    generate_password: true,
  });

  const acceptLevelOptions = useMemo(() => {
    if (!acceptItem) return [];
    return levels.filter((level) => acceptItem.program_id == null || level.program_id === acceptItem.program_id);
  }, [acceptItem, levels]);

  const actionable = (status: string) => status === 'submitted' || status === 'under_review';

  const actionableIds = useMemo(
    () => applications.data.filter((application) => actionable(application.status)).map((application) => application.id),
    [applications.data],
  );
  const allActionableSelected = actionableIds.length > 0 && actionableIds.every((id) => selected.includes(id));

  const toggleSelected = (id: number) => {
    setSelected((current) => (current.includes(id) ? current.filter((s) => s !== id) : [...current, id]));
  };

  const toggleSelectAllActionable = () => {
    setSelected(allActionableSelected ? [] : actionableIds);
  };

  const statusFilter = (status?: string) => {
    router.get('/cms/applications', { status, search: filters.search }, { preserveState: true });
  };

  const search: FormEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    router.get('/cms/applications', { status: filters.status, search: (e.target as HTMLFormElement).search.value });
  };

  const statusLabel = (status: string) =>
    ({ submitted: t.statusSubmitted, under_review: t.statusUnderReview, accepted: t.statusAccepted, rejected: t.statusRejected })[status] ?? status;

  const statusBadge = (status: string) => {
    switch (status) {
      case 'accepted':
        return <span className="bg-success/10 text-success rounded-full px-2.5 py-0.5 text-xs font-semibold">{statusLabel(status)}</span>;
      case 'under_review':
        return <span className="bg-warning/10 text-warning rounded-full px-2.5 py-0.5 text-xs font-semibold">{statusLabel(status)}</span>;
      case 'rejected':
        return <span className="bg-destructive/10 text-destructive rounded-full px-2.5 py-0.5 text-xs font-semibold">{statusLabel(status)}</span>;
      default:
        return <span className="bg-primary/10 text-primary rounded-full px-2.5 py-0.5 text-xs font-semibold">{statusLabel(status)}</span>;
    }
  };

  const openAccept = (application: ApplicationRow) => {
    acceptForm.clearErrors();
    acceptForm.setData({
      level_id: application.level_id != null ? String(application.level_id) : '',
      generate_password: true,
    });
    setAcceptItem(application);
  };

  const confirmAccept = () => {
    if (!acceptItem) return;
    acceptForm.post(`/cms/applications/${acceptItem.id}/accept`, {
      preserveScroll: true,
      onSuccess: () => {
        setAcceptItem(null);
        acceptForm.reset();
      },
    });
  };

  const submitReject = (reason: string) => {
    if (rejectIds.length === 0) return;
    const bulk = rejectIds.length > 1;
    router.post(
      bulk ? '/cms/applications/bulk-reject' : `/cms/applications/${rejectIds[0]}/reject`,
      bulk ? { application_ids: rejectIds, rejected_reason: reason } : { rejected_reason: reason },
      {
        preserveScroll: true,
        onSuccess: () => {
          setRejectIds([]);
          setSelected([]);
        },
      },
    );
  };

  const bulkAccept = () => {
    if (selected.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    router.post(
      '/cms/applications/bulk-accept',
      { application_ids: selected },
      {
        preserveScroll: true,
        onSuccess: () => setSelected([]),
        onFinish: () => setBulkBusy(false),
      },
    );
  };

  const copyMessage = async (application: ApplicationRow) => {
    try {
      await navigator.clipboard.writeText(application.wa_message);
      setCopiedId(application.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard unavailable (insecure context) — the WhatsApp button is the fallback.
    }
  };

  const tabs = [
    { label: t.all, status: undefined, count: Object.values(counts).reduce((sum, n) => sum + n, 0) },
    { label: t.statusSubmitted, status: 'submitted', count: counts.submitted ?? 0 },
    { label: t.statusUnderReview, status: 'under_review', count: counts.under_review ?? 0 },
    { label: t.statusAccepted, status: 'accepted', count: counts.accepted ?? 0 },
    { label: t.statusRejected, status: 'rejected', count: counts.rejected ?? 0 },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={t.title} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl ltr:tracking-tight rtl:tracking-normal">{t.title}</h1>
          <p className="text-muted-foreground text-sm">{t.subtitle}</p>
        </div>

        {props.flash?.success && (
          <div className="border-success/20 bg-success/10 text-success rounded-xl border px-4 py-2.5 text-sm">{props.flash.success}</div>
        )}

        {props.flash?.wa_followups && props.flash.wa_followups.length > 0 && (
          <WaFollowupsPanel
            followups={props.flash.wa_followups}
            title={t.followupsTitle}
            hint={t.followupsHint}
            copyLabel={t.copy}
            copiedLabel={t.copied}
            dismissLabel={t.dismiss}
          />
        )}

        {actionableIds.length > 0 && (
          <div className="border-warning/20 bg-warning/10 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
              <Checkbox checked={allActionableSelected} onCheckedChange={toggleSelectAllActionable} />
              {t.selectAllActionable} ({actionableIds.length})
            </label>
            <div className="flex items-center gap-2">
              <Button size="sm" className="gap-2" disabled={selected.length === 0 || bulkBusy} onClick={bulkAccept}>
                <CheckCircle2 className="size-4" />
                {t.bulkAccept}
                {selected.length > 0 && ` (${selected.length})`}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-destructive/40 text-destructive hover:bg-destructive/10 gap-2"
                disabled={selected.length === 0 || bulkBusy}
                onClick={() => setRejectIds(selected.filter((id) => actionableIds.includes(id)))}
              >
                <XCircle className="size-4" />
                {t.bulkReject}
                {selected.length > 0 && ` (${selected.filter((id) => actionableIds.includes(id)).length})`}
              </Button>
            </div>
          </div>
        )}

        {/* Status filter tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((tab) => {
            const active = (filters.status ?? undefined) === tab.status;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => statusFilter(tab.status)}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                  active ? 'bg-primary text-primary-foreground shadow-xs' : 'bg-card text-muted-foreground hover:border-primary/40 border'
                }`}
              >
                {tab.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none tabular-nums ${
                    active ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-muted text-foreground/70'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}

          <form onSubmit={search} className="relative ms-auto w-full sm:w-72">
            <Search className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2" />
            <Input name="search" defaultValue={filters.search} placeholder={t.search} className="bg-card ps-9 shadow-none" />
          </form>
        </div>

        <div className="bg-card overflow-x-auto rounded-2xl border shadow-xs">
          <table className="w-full text-start text-sm">
            <thead className="bg-muted/50 text-muted-foreground border-b">
              <tr>
                <th className="w-10 p-4">
                  <Checkbox checked={allActionableSelected} disabled={actionableIds.length === 0} onCheckedChange={toggleSelectAllActionable} />
                </th>
                <th className="p-4 text-start text-xs font-semibold">{t.applicant}</th>
                <th className="p-4 text-start text-xs font-semibold">{t.contact}</th>
                <th className="p-4 text-start text-xs font-semibold">{t.department}</th>
                <th className="p-4 text-start text-xs font-semibold">{t.submitted}</th>
                <th className="p-4 text-start text-xs font-semibold">{c.common.status}</th>
                <th className="p-4 text-start text-xs font-semibold">{c.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-border/70 divide-y">
              {applications.data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-muted-foreground px-6 py-10 text-center">
                    {filters.status || filters.search ? t.emptyFiltered : t.empty}
                  </td>
                </tr>
              ) : (
                applications.data.map((application) => (
                  <tr key={application.id} className="hover:bg-muted/50">
                    <td className="p-4">
                      {actionable(application.status) && (
                        <Checkbox checked={selected.includes(application.id)} onCheckedChange={() => toggleSelected(application.id)} />
                      )}
                    </td>
                    <td className="p-4">
                      <div className="font-semibold">{application.applicant.name ?? '—'}</div>
                      <div className="text-muted-foreground text-xs font-normal">
                        <span dir="ltr">{application.applicant.email}</span>
                      </div>
                      {application.student_no && (
                        <div className="text-primary bg-primary/5 mt-1 inline-block rounded px-1.5 py-0.5 text-xs font-bold tabular-nums">
                          {t.studentNo}: {application.student_no}
                        </div>
                      )}
                      {application.status === 'rejected' && application.rejected_reason && (
                        <div className="text-destructive mt-1 text-xs">{t.rejectedReasonLabel.replace('{reason}', application.rejected_reason)}</div>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="tabular-nums">
                        <span dir="ltr">{application.applicant.phone ?? '—'}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div>{application.department ?? '—'}</div>
                      {application.program && <div className="text-primary text-xs font-medium">{application.program}</div>}
                      {application.level && (
                        <div className="text-muted-foreground text-xs">
                          {t.yearSection.replace('{year}', String(application.level.year)).replace('{section}', application.level.section)}
                        </div>
                      )}
                      <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
                        {application.applicant_type === 'transfer' && (
                          <span className="bg-warning/15 text-warning rounded px-1.5 py-0.5 font-semibold">{ar ? 'منتقل' : 'Transfer'}</span>
                        )}
                        {application.is_international && (
                          <span className="bg-primary/10 text-primary rounded px-1.5 py-0.5 font-semibold">{ar ? 'دولي' : 'International'}</span>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      {application.submitted_at ? new Date(application.submitted_at).toLocaleDateString(ar ? 'ar-LY' : 'en-GB') : '—'}
                    </td>
                    <td className="p-4">{statusBadge(application.status)}</td>
                    <td className="p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        {application.status === 'submitted' && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-1.5"
                            onClick={() => router.post(`/cms/applications/${application.id}/review`, {}, { preserveScroll: true })}
                          >
                            <Clock className="size-3.5" />
                            {t.review}
                          </Button>
                        )}
                        {actionable(application.status) && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              className="border-success/40 text-success hover:bg-success/10 gap-1.5"
                              onClick={() => openAccept(application)}
                            >
                              <CheckCircle2 className="size-3.5" />
                              {t.accept}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-destructive hover:bg-destructive/10 border-destructive/40 gap-1.5"
                              onClick={() => setRejectIds([application.id])}
                            >
                              <XCircle className="size-3.5" />
                              {t.reject}
                            </Button>
                          </>
                        )}
                        {application.documents && application.documents.length > 0 && (
                          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setDocsItem(application)}>
                            <FileText className="size-3.5" />
                            {ar
                              ? `ملف الطالب (${application.documents.filter((d) => d.status === 'verified').length}/${application.documents.length})`
                              : `Docs (${application.documents.filter((d) => d.status === 'verified').length}/${application.documents.length})`}
                          </Button>
                        )}
                        {application.wa_link && (
                          <>
                            <Button variant="ghost" size="sm" asChild className="gap-1.5">
                              <a href={application.wa_link} target="_blank" rel="noopener noreferrer" title={t.whatsapp}>
                                <MessageCircle className="text-success size-3.5" />
                              </a>
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => copyMessage(application)} title={t.copy} className="gap-1.5">
                              {copiedId === application.id ? <Check className="text-success size-3.5" /> : <Copy className="size-3.5" />}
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

        {applications.last_page > 1 && <CmsPagination paginator={applications} />}

        {/* Student File Documents Checklist Dialog */}
        <Dialog open={!!docsItem} onOpenChange={(open) => !open && setDocsItem(null)}>
          <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle className="font-display">
                {ar ? `ملف الطالب — ${docsItem?.applicant.name ?? ''}` : `Student File — ${docsItem?.applicant.name ?? ''}`}
              </DialogTitle>
              <DialogDescription>
                {ar ? 'مراجعة والتحقق من المستندات المطلوبة وفق دليل القبول والتسجيل' : 'Verify required admission documents checklist'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              {(docsItem?.documents ?? []).map((doc) => (
                <div key={doc.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{doc.type?.name ?? '—'}</p>
                    <p className="text-muted-foreground text-xs">
                      {doc.type?.must_be_original
                        ? ar
                          ? 'أصل معتمد'
                          : 'Original required'
                        : ar
                          ? `نسخ مطلوبة: ${doc.type?.copies_required ?? 1}`
                          : `Copies: ${doc.type?.copies_required ?? 1}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant={doc.status === 'received' ? 'default' : 'outline'}
                      onClick={() =>
                        router.patch(
                          `/cms/applications/${docsItem!.id}/documents/${doc.id}`,
                          { status: 'received', copies_received: doc.type?.copies_required ?? 1 },
                          { preserveScroll: true, onSuccess: () => setDocsItem(null) },
                        )
                      }
                    >
                      {ar ? 'مستلم' : 'Received'}
                    </Button>
                    <Button
                      size="sm"
                      variant={doc.status === 'verified' ? 'default' : 'outline'}
                      onClick={() =>
                        router.patch(
                          `/cms/applications/${docsItem!.id}/documents/${doc.id}`,
                          {
                            status: 'verified',
                            copies_received: doc.type?.copies_required ?? 1,
                            original_received: doc.type?.must_be_original ?? false,
                          },
                          { preserveScroll: true, onSuccess: () => setDocsItem(null) },
                        )
                      }
                    >
                      {ar ? 'معتمد' : 'Verified'}
                    </Button>
                    <Button
                      size="sm"
                      variant={doc.status === 'rejected' ? 'destructive' : 'outline'}
                      onClick={() =>
                        router.patch(
                          `/cms/applications/${docsItem!.id}/documents/${doc.id}`,
                          { status: 'rejected' },
                          { preserveScroll: true, onSuccess: () => setDocsItem(null) },
                        )
                      }
                    >
                      {ar ? 'مرفوض' : 'Rejected'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </DialogContent>
        </Dialog>

        {/* Accept dialog */}
        <Dialog open={!!acceptItem} onOpenChange={(open) => !open && setAcceptItem(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-display">{t.acceptTitle}</DialogTitle>
              <DialogDescription>{t.acceptDescription}</DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <label htmlFor="accept_level_id" className="text-sm font-medium">
                {t.assignLevel}
              </label>
              <select
                id="accept_level_id"
                className="bg-background w-full rounded-lg border px-3 py-2 text-sm"
                value={acceptForm.data.level_id}
                onChange={(e) => acceptForm.setData('level_id', e.target.value)}
              >
                <option value="">{t.assignLevelPlaceholder}</option>
                {acceptLevelOptions.map((level) => (
                  <option key={level.id} value={String(level.id)}>
                    {level.label}
                  </option>
                ))}
              </select>
              {acceptLevelOptions.length === 0 && <p className="text-muted-foreground text-xs">{t.assignLevelEmpty}</p>}
              {acceptForm.errors.level_id && <p className="text-destructive text-xs">{acceptForm.errors.level_id}</p>}
            </div>
            <label className="text-foreground flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="accent-primary mt-0.5"
                checked={acceptForm.data.generate_password}
                onChange={(e) => acceptForm.setData('generate_password', e.target.checked)}
              />
              {t.generatePassword}
            </label>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAcceptItem(null)}>
                {c.common.cancel}
              </Button>
              <Button onClick={confirmAccept} disabled={acceptForm.processing} className="gap-2">
                {acceptForm.processing ? <Clock className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                {t.confirmAccept}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Reject dialog (single + bulk) with Arabic reason presets */}
        <ReasonRejectDialog
          isOpen={rejectIds.length > 0}
          onClose={() => setRejectIds([])}
          onSubmit={submitReject}
          title={rejectIds.length > 1 ? t.bulkRejectTitle : t.rejectTitle}
          description={rejectIds.length > 1 ? t.bulkRejectDescription : t.rejectDescription}
          reasonLabel={t.rejectReason}
          reasonPlaceholder={t.rejectReasonPlaceholder}
          presets={t.rejectReasons}
          confirmText={t.confirmReject}
          cancelText={c.common.cancel}
        />

        <div className="text-muted-foreground flex items-center gap-2 text-xs">
          <FileText className="size-3.5" />
          {ar
            ? 'كل تغيير حالة يُسجَّل في سجل التدقيق ويُشعر مقدم الطلب به تلقائياً (بريد + رسالة واتساب جاهزة).'
            : 'Every status change is written to the audit log and the applicant is notified automatically (email + ready-made WhatsApp message).'}
        </div>
      </div>
    </AppLayout>
  );
}
