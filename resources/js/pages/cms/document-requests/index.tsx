import CmsErrorBanner from '@/components/cms/cms-error-banner';
import CmsPagination from '@/components/cms/cms-pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { cn } from '@/lib/utils';
import { BreadcrumbItem, PaginatedData } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { FileCheck2 } from 'lucide-react';
import { useState } from 'react';

interface RequestRow {
  id: number;
  type: string;
  notes?: string | null;
  status: string;
  admin_notes?: string | null;
  ready_at?: string | null;
  created_at: string;
  student?: {
    id: number;
    student_no: string;
    name: string;
    level?: { department?: { name: string } | null } | null;
  } | null;
  handler?: { id: number; name: string } | null;
}

const docTypeLabels: Record<string, { ar: string; en: string }> = {
  enrollment_letter: { ar: 'إفادة قيد', en: 'Enrollment Letter' },
  official_transcript: { ar: 'كشف درجات رسمي', en: 'Official Transcript' },
  good_standing: { ar: 'شهادة حسن سيرة وسلوك', en: 'Good Standing' },
  graduation_certificate: { ar: 'شهادة تخرج', en: 'Graduation Certificate' },
  other: { ar: 'مستند آخر', en: 'Other' },
};

const statusOptions = [
  { key: 'all', ar: 'الكل', en: 'All', pill: 'bg-muted text-muted-foreground' },
  { key: 'pending', ar: 'قيد الانتظار', en: 'Pending', pill: 'bg-warning/15 text-warning' },
  { key: 'processing', ar: 'قيد التجهيز', en: 'Processing', pill: 'bg-info/10 text-info' },
  { key: 'ready', ar: 'جاهز', en: 'Ready', pill: 'bg-success/10 text-success' },
  { key: 'collected', ar: 'تم التسليم', en: 'Collected', pill: 'bg-primary/10 text-primary' },
  { key: 'rejected', ar: 'مرفوض', en: 'Rejected', pill: 'bg-destructive/10 text-destructive' },
];

export default function DocumentRequestsIndex({
  requests,
  counts,
  filters,
}: {
  requests: PaginatedData<RequestRow>;
  counts: Record<string, number>;
  filters: { status?: string };
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';
  const title = ar ? 'طلبات المستندات الرسمية' : 'Document Requests';

  const [notesById, setNotesById] = useState<Record<number, string>>({});

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: title, href: '/cms/document-requests' }]);

  const filterStatus = (status: string) => {
    router.get('/cms/document-requests', status === 'all' ? {} : { status }, { preserveState: true, replace: true });
  };

  const updateStatus = (row: RequestRow, status: string) => {
    router.patch(`/cms/document-requests/${row.id}`, { status, admin_notes: notesById[row.id] ?? row.admin_notes ?? '' }, { preserveScroll: true });
  };

  const totalCount = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={title} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl ltr:tracking-tight rtl:tracking-normal">{title}</h1>
          <p className="text-muted-foreground text-sm">
            {ar
              ? 'إدارة طلبات الإفادات وكشوف الدرجات الرسمية للطلبة وإشعارهم فور الجاهزية.'
              : 'Process student document requests and notify them when ready.'}
          </p>
        </div>

        <CmsErrorBanner />

        {/* Status Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {statusOptions.map((opt) => {
            const active = (filters.status ?? 'all') === opt.key;
            const count = opt.key === 'all' ? totalCount : (counts[opt.key] ?? 0);
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => filterStatus(opt.key)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors',
                  active ? 'bg-primary text-primary-foreground shadow-xs' : 'bg-card text-muted-foreground hover:border-primary/40 border',
                )}
              >
                {opt[ar ? 'ar' : 'en']}
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[11px] leading-none tabular-nums',
                    active ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-muted text-foreground/70',
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Single-border Queue with Hairline Rows */}
        <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
          {requests.data.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="bg-muted text-muted-foreground mb-3 grid h-12 w-12 place-items-center rounded-full">
                <FileCheck2 className="h-5 w-5" />
              </div>
              <p className="text-muted-foreground text-sm">{ar ? 'لا توجد طلبات مطابقة.' : 'No matching document requests.'}</p>
            </div>
          ) : (
            <div className="divide-border divide-y">
              {requests.data.map((row) => {
                const statusMeta = statusOptions.find((s) => s.key === row.status) ?? statusOptions[0];
                return (
                  <div key={row.id} className="hover:bg-muted/25 space-y-3 p-4 transition-colors sm:p-5">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {row.student ? (
                            <Link href={`/cms/students/${row.student.id}`} className="hover:text-primary text-sm font-bold transition-colors">
                              {row.student.name}
                            </Link>
                          ) : (
                            <span className="text-sm font-bold">—</span>
                          )}
                          {row.student?.student_no && (
                            <span className="text-muted-foreground font-mono text-xs tabular-nums" dir="ltr">
                              {row.student.student_no}
                            </span>
                          )}
                        </div>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                          <span className="text-foreground font-medium">{docTypeLabels[row.type]?.[ar ? 'ar' : 'en'] ?? row.type}</span>
                          {row.student?.level?.department?.name ? ` · ${row.student.level.department.name}` : ''}
                          <span className="tabular-nums" dir="ltr">
                            {` · ${row.created_at.slice(0, 10)}`}
                          </span>
                        </p>
                      </div>
                      <span className={cn('w-fit shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold', statusMeta.pill)}>
                        {statusMeta[ar ? 'ar' : 'en']}
                      </span>
                    </div>

                    {row.notes && <p className="bg-muted/50 text-foreground/80 rounded-lg px-3 py-2 text-xs">{row.notes}</p>}

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <Input
                        placeholder={ar ? 'ملاحظة للطالب (اختياري)...' : 'Note to student (optional)...'}
                        value={notesById[row.id] ?? row.admin_notes ?? ''}
                        onChange={(e) => setNotesById((prev) => ({ ...prev, [row.id]: e.target.value }))}
                        className="bg-muted/40 h-9 flex-1 border-0 text-xs shadow-none focus-visible:ring-1"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {(['processing', 'ready', 'collected', 'rejected'] as const).map((nextStatus) => {
                          const meta = statusOptions.find((s) => s.key === nextStatus)!;
                          return (
                            <Button
                              key={nextStatus}
                              type="button"
                              size="sm"
                              variant={nextStatus === 'ready' ? 'default' : nextStatus === 'rejected' ? 'outline' : 'outline'}
                              className={cn(
                                'h-8 rounded-lg text-xs',
                                nextStatus === 'rejected' && 'border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive',
                              )}
                              disabled={row.status === nextStatus}
                              onClick={() => updateStatus(row, nextStatus)}
                            >
                              {meta[ar ? 'ar' : 'en']}
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <CmsPagination paginator={requests} />
      </div>
    </AppLayout>
  );
}
