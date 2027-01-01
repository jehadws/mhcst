import CmsPagination from '@/components/cms/cms-pagination';
import { Button } from '@/components/ui/button';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { cn } from '@/lib/utils';
import { BreadcrumbItem, PaginatedData } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { ScrollText, Settings2, X } from 'lucide-react';

interface AuditLog {
  id: number;
  action: string;
  entity_type: string;
  entity_id: number | null;
  entity_url?: string | null;
  ip_address: string | null;
  created_at: string;
  user?: { id: number; name: string; email: string } | null;
}

const ACTION_TONE: Record<string, string> = {
  post: 'bg-success/10 text-success',
  put: 'bg-info/10 text-info',
  patch: 'bg-info/10 text-info',
  delete: 'bg-destructive/10 text-destructive',
};

export default function AuditLogsIndex({ logs, filters }: { logs: PaginatedData<AuditLog>; filters: { entity_type?: string; action?: string } }) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.auditLog, href: '/cms/audit-logs' }]);

  const applyFilter = (key: string, value: string) => {
    router.get('/cms/audit-logs', { ...filters, [key]: value || undefined }, { preserveState: true });
  };

  const hasFilters = !!(filters.entity_type || filters.action);

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.audit.title} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl ltr:tracking-tight rtl:tracking-normal">{c.audit.title}</h1>
            <p className="text-muted-foreground text-sm">{c.audit.subtitle}</p>
          </div>
          <Button variant="outline" asChild className="gap-2 rounded-lg">
            <Link href="/cms/settings">
              <Settings2 className="h-4 w-4" />
              {c.nav.academicSettings}
            </Link>
          </Button>
        </div>

        <div className="bg-card flex flex-wrap items-center gap-2.5 rounded-xl border p-2.5">
          <select
            className="bg-muted/50 hover:bg-muted focus:ring-primary h-9 rounded-lg border-0 px-3 text-sm font-medium transition-colors outline-none focus:ring-1"
            value={filters.entity_type ?? ''}
            onChange={(e) => applyFilter('entity_type', e.target.value)}
          >
            <option value="">{c.audit.allEntities}</option>
            <option value="departments">{c.nav.departments}</option>
            <option value="students">{c.nav.students}</option>
            <option value="grades">{c.nav.grades}</option>
            <option value="schedules">{c.nav.schedules}</option>
            <option value="enrollments">{c.nav.enrollments}</option>
          </select>
          <select
            className="bg-muted/50 hover:bg-muted focus:ring-primary h-9 rounded-lg border-0 px-3 text-sm font-medium transition-colors outline-none focus:ring-1"
            value={filters.action ?? ''}
            onChange={(e) => applyFilter('action', e.target.value)}
          >
            <option value="">{c.audit.allActions}</option>
            <option value="post">POST</option>
            <option value="put">PUT</option>
            <option value="delete">DELETE</option>
          </select>
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              className="h-9 gap-1 px-2.5 text-xs"
              onClick={() => router.get('/cms/audit-logs', {}, { preserveState: true })}
            >
              <X className="h-3.5 w-3.5" /> {ar ? 'مسح' : 'Clear'}
            </Button>
          )}
          <span className="text-muted-foreground ms-auto px-2 text-xs font-medium tabular-nums">
            {logs.total} {ar ? 'سجل' : logs.total === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        <div className="bg-card overflow-x-auto rounded-2xl border shadow-xs">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground border-b">
              <tr>
                <th className="p-4 text-start text-xs font-semibold">{c.audit.date}</th>
                <th className="p-4 text-start text-xs font-semibold">{c.audit.user}</th>
                <th className="p-4 text-start text-xs font-semibold">{c.audit.action}</th>
                <th className="p-4 text-start text-xs font-semibold">{c.audit.entity}</th>
                <th className="p-4 text-start text-xs font-semibold">IP</th>
              </tr>
            </thead>
            <tbody className="divide-border/70 divide-y">
              {logs.data.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-14 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="bg-muted text-muted-foreground grid h-11 w-11 place-items-center rounded-full">
                        <ScrollText className="h-5 w-5" />
                      </div>
                      <span className="text-muted-foreground text-sm">{c.audit.empty}</span>
                    </div>
                  </td>
                </tr>
              ) : (
                logs.data.map((log) => {
                  const actionKey = log.action.toLowerCase();
                  return (
                    <tr key={log.id} className="hover:bg-muted/35 transition-colors">
                      <td className="text-muted-foreground p-4 text-xs whitespace-nowrap tabular-nums" dir="ltr">
                        {new Date(log.created_at).toLocaleString(ar ? 'ar-LY' : 'en-GB')}
                      </td>
                      <td className="p-4 font-medium">{log.user?.name ?? '—'}</td>
                      <td className="p-4">
                        <span
                          className={cn(
                            'inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide',
                            ACTION_TONE[actionKey] ?? 'bg-muted text-muted-foreground',
                          )}
                          dir="ltr"
                        >
                          {log.action.toUpperCase()}
                        </span>
                      </td>
                      <td className="p-4 text-xs tabular-nums">
                        {log.entity_url ? (
                          <Link
                            href={log.entity_url}
                            title={c.audit.openRecord}
                            className="text-primary font-semibold underline-offset-2 hover:underline"
                          >
                            {log.entity_type}
                            {log.entity_id ? ` #${log.entity_id}` : ''}
                          </Link>
                        ) : (
                          <span className="text-foreground/80">
                            {log.entity_type}
                            {log.entity_id ? ` #${log.entity_id}` : ''}
                          </span>
                        )}
                      </td>
                      <td className="text-muted-foreground p-4 font-mono text-xs" dir="ltr">
                        {log.ip_address ?? '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <CmsPagination paginator={logs} />
      </div>
    </AppLayout>
  );
}
