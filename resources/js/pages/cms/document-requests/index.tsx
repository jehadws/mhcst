import CmsErrorBanner from '@/components/cms/cms-error-banner';
import CmsPagination from '@/components/cms/cms-pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem, PaginatedData } from '@/types';
import { Head, router } from '@inertiajs/react';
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
  { key: 'all', ar: 'الكل', en: 'All' },
  { key: 'pending', ar: 'قيد الانتظار', en: 'Pending' },
  { key: 'processing', ar: 'قيد التجهيز', en: 'Processing' },
  { key: 'ready', ar: 'جاهز', en: 'Ready' },
  { key: 'collected', ar: 'تم التسليم', en: 'Collected' },
  { key: 'rejected', ar: 'مرفوض', en: 'Rejected' },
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
    router.patch(
      `/cms/document-requests/${row.id}`,
      { status, admin_notes: notesById[row.id] ?? row.admin_notes ?? '' },
      { preserveScroll: true },
    );
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={title} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <div>
          <h1 className="font-display text-2xl leading-snug font-extrabold tracking-tight sm:text-3xl">{title}</h1>
          <p className="text-muted-foreground text-sm">
            {ar ? 'إدارة طلبات الإفادات وكشوف الدرجات الرسمية للطلبة وإشعارهم فور الجاهزية.' : 'Process student document requests and notify them when ready.'}
          </p>
        </div>

        <CmsErrorBanner />

        <div className="flex flex-wrap gap-2">
          {statusOptions.map((opt) => {
            const active = (filters.status ?? 'all') === opt.key;
            const count = opt.key === 'all' ? Object.values(counts).reduce((a, b) => a + b, 0) : (counts[opt.key] ?? 0);
            return (
              <Button key={opt.key} variant={active ? 'default' : 'outline'} size="sm" onClick={() => filterStatus(opt.key)} className="gap-1.5">
                {opt[ar ? 'ar' : 'en']}
                <Badge variant={active ? 'secondary' : 'outline'} className="px-1.5 py-0 text-[10px]">
                  {count}
                </Badge>
              </Button>
            );
          })}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{ar ? 'قائمة الطلبات' : 'Requests queue'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {requests.data.length === 0 ? (
              <p className="text-muted-foreground py-12 text-center text-sm">{ar ? 'لا توجد طلبات مطابقة.' : 'No matching document requests.'}</p>
            ) : (
              requests.data.map((row) => (
                <div key={row.id} className="space-y-3 rounded-xl border p-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-semibold">
                        {row.student?.name ?? '—'}{' '}
                        <span className="text-muted-foreground font-mono text-xs">{row.student?.student_no}</span>
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {docTypeLabels[row.type]?.[ar ? 'ar' : 'en'] ?? row.type}
                        {row.student?.level?.department?.name ? ` · ${row.student.level.department.name}` : ''}
                        {` · ${row.created_at.slice(0, 10)}`}
                      </p>
                    </div>
                    <Badge variant={row.status === 'ready' ? 'default' : row.status === 'rejected' ? 'destructive' : 'secondary'}>
                      {statusOptions.find((s) => s.key === row.status)?.[ar ? 'ar' : 'en'] ?? row.status}
                    </Badge>
                  </div>

                  {row.notes && <p className="text-muted-foreground text-xs">{row.notes}</p>}

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Input
                      placeholder={ar ? 'ملاحظة للطالب (اختياري)...' : 'Note to student (optional)...'}
                      value={notesById[row.id] ?? row.admin_notes ?? ''}
                      onChange={(e) => setNotesById((prev) => ({ ...prev, [row.id]: e.target.value }))}
                      className="h-9 flex-1 text-xs"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {(['processing', 'ready', 'collected', 'rejected'] as const).map((nextStatus) => (
                        <Button
                          key={nextStatus}
                          type="button"
                          size="sm"
                          variant={nextStatus === 'ready' ? 'default' : nextStatus === 'rejected' ? 'destructive' : 'outline'}
                          className="h-8 text-xs"
                          disabled={row.status === nextStatus}
                          onClick={() => updateStatus(row, nextStatus)}
                        >
                          {statusOptions.find((s) => s.key === nextStatus)?.[ar ? 'ar' : 'en']}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              ))
            )}

            <CmsPagination links={requests.links} />
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
