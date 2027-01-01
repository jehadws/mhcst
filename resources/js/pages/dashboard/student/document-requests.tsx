import { PendingApprovalBanner, StudentNotLinkedCard, StudentProfileHeader, type StudentProfile } from '@/components/dashboard/student';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useSite } from '@/context/site-context';
import AppLayout from '@/layouts/app-layout';
import { BreadcrumbItem } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { FileCheck2, FilePlus2 } from 'lucide-react';
import { FormEvent } from 'react';

interface DocumentRequestRow {
  id: number;
  type: string;
  notes?: string | null;
  status: string;
  admin_notes?: string | null;
  ready_at?: string | null;
  created_at: string;
}

const docTypeLabels: Record<string, { ar: string; en: string }> = {
  enrollment_letter: { ar: 'إفادة قيد', en: 'Enrollment Letter' },
  official_transcript: { ar: 'كشف درجات رسمي مختوم', en: 'Official Transcript' },
  good_standing: { ar: 'شهادة حسن سيرة وسلوك', en: 'Good Standing Certificate' },
  graduation_certificate: { ar: 'شهادة تخرج', en: 'Graduation Certificate' },
  other: { ar: 'مستند آخر', en: 'Other Document' },
};

const statusMeta: Record<string, { ar: string; en: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  pending: { ar: 'قيد الانتظار', en: 'Pending', variant: 'outline' },
  processing: { ar: 'قيد التجهيز', en: 'Processing', variant: 'secondary' },
  ready: { ar: 'جاهز للاستلام', en: 'Ready', variant: 'default' },
  collected: { ar: 'تم التسليم', en: 'Collected', variant: 'secondary' },
  rejected: { ar: 'مرفوض', en: 'Rejected', variant: 'destructive' },
};

export default function StudentDocumentRequests({ student, requests }: { student: StudentProfile | null; requests: DocumentRequestRow[] }) {
  const { t, locale } = useSite();
  const ar = locale === 'ar';
  const title = ar ? 'طلبات المستندات الرسمية' : 'Official Document Requests';

  const form = useForm({
    type: 'enrollment_letter',
    notes: '',
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    form.post('/dashboard/document-requests', {
      preserveScroll: true,
      onSuccess: () => form.reset('notes'),
    });
  };

  const breadcrumbs: BreadcrumbItem[] = [
    { title: t.dashboard.sidebar.items.dashboard, href: '/dashboard' },
    { title, href: '/dashboard/document-requests' },
  ];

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

            <div className="grid gap-6 lg:grid-cols-5">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FilePlus2 className="h-4 w-4" />
                    {ar ? 'تقديم طلب مستند جديد' : 'Request a document'}
                  </CardTitle>
                  <CardDescription>
                    {ar ? 'سيتم إشعارك فور جاهزية المستند للاستلام من مكتب المسجل العام.' : 'You will be notified once your document is ready for pickup.'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={submit} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="doc-type">{ar ? 'نوع المستند' : 'Document type'}</Label>
                      <select
                        id="doc-type"
                        value={form.data.type}
                        onChange={(e) => form.setData('type', e.target.value)}
                        className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
                        required
                      >
                        {Object.entries(docTypeLabels).map(([key, labels]) => (
                          <option key={key} value={key}>
                            {labels[ar ? 'ar' : 'en']}
                          </option>
                        ))}
                      </select>
                      {form.errors.type && <p className="text-destructive text-xs">{form.errors.type}</p>}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="doc-notes">{ar ? 'ملاحظات إضافية (اختياري)' : 'Additional notes (optional)'}</Label>
                      <Textarea
                        id="doc-notes"
                        rows={3}
                        value={form.data.notes}
                        onChange={(e) => form.setData('notes', e.target.value)}
                        placeholder={ar ? 'مثال: موجهة إلى جهة عمل أو منحة...' : 'e.g. Addressed to an employer or embassy...'}
                      />
                    </div>

                    <Button type="submit" disabled={form.processing} className="w-full gap-2">
                      <FilePlus2 className="h-4 w-4" />
                      {ar ? 'إرسال الطلب' : 'Submit request'}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="lg:col-span-3">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FileCheck2 className="h-4 w-4" />
                    {ar ? `طلباتي السابقة (${requests.length})` : `My requests (${requests.length})`}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {requests.length === 0 ? (
                    <p className="text-muted-foreground py-10 text-center text-sm">
                      {ar ? 'لم ترسل أي طلبات مستندات بعد.' : 'No document requests submitted yet.'}
                    </p>
                  ) : (
                    requests.map((req) => {
                      const meta = statusMeta[req.status] ?? statusMeta.pending;
                      return (
                        <div key={req.id} className="space-y-2 rounded-xl border p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-semibold">{docTypeLabels[req.type]?.[ar ? 'ar' : 'en'] ?? req.type}</p>
                            <Badge variant={meta.variant}>{meta[ar ? 'ar' : 'en']}</Badge>
                          </div>
                          {req.notes && <p className="text-muted-foreground text-xs">{req.notes}</p>}
                          {req.admin_notes && (
                            <p className="bg-muted/60 rounded-lg px-3 py-2 text-xs">
                              <strong>{ar ? 'ملاحظة الإدارة: ' : 'Office note: '}</strong>
                              {req.admin_notes}
                            </p>
                          )}
                          <p className="text-muted-foreground text-[11px]" dir="ltr">
                            {req.created_at.slice(0, 10)}
                            {req.ready_at ? ` · Ready ${req.ready_at.slice(0, 10)}` : ''}
                          </p>
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
