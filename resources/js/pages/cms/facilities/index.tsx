import CmsErrorBanner from '@/components/cms/cms-error-banner';
import ConfirmationDialog from '@/components/confirmation-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { cn } from '@/lib/utils';
import { BreadcrumbItem } from '@/types';
import { CmsDepartment, CmsFacility } from '@/types/cms';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { BookOpen, Building2, Cloud, FlaskConical, MapPin, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

const TYPE_META: Record<string, { ar: string; en: string; icon: typeof Building2; tone: string }> = {
  lab: { ar: 'معمل تخصصي', en: 'Lab', icon: FlaskConical, tone: 'bg-primary/10 text-primary' },
  classroom: { ar: 'قاعة دراسية', en: 'Classroom', icon: Building2, tone: 'bg-info/10 text-info' },
  training_ground: { ar: 'ساحة تدريب عملي', en: 'Training Ground', icon: MapPin, tone: 'bg-warning/15 text-warning' },
  library: { ar: 'مكتبة', en: 'Library', icon: BookOpen, tone: 'bg-success/10 text-success' },
  cloud_environment: { ar: 'بيئة سحابية (GPU)', en: 'Cloud Environment', icon: Cloud, tone: 'bg-primary/10 text-primary' },
  other: { ar: 'أخرى', en: 'Other', icon: Building2, tone: 'bg-muted text-muted-foreground' },
};

export default function FacilitiesIndex({ facilities, departments }: { facilities: CmsFacility[]; departments: CmsDepartment[] }) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.facilities, href: '/cms/facilities' }]);

  const [createOpen, setCreateOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState<CmsFacility | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');

  const form = useForm({
    department_id: '',
    type: 'lab',
    name: '',
    code: '',
    capacity: '25',
    description: '',
    is_active: true,
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    form.post('/cms/facilities', {
      preserveScroll: true,
      onSuccess: () => {
        form.reset('name', 'code', 'description');
        setCreateOpen(false);
      },
    });
  };

  const confirmDelete = () => {
    if (!deleteItem) return;
    router.delete(`/cms/facilities/${deleteItem.id}`, {
      preserveScroll: true,
      onFinish: () => setDeleteItem(null),
    });
  };

  const summary = useMemo(() => {
    const labs = facilities.filter((f) => f.type === 'lab').length;
    const totalSeats = facilities.reduce((acc, f) => acc + (f.capacity ?? 0), 0);
    const shared = facilities.filter((f) => !f.department_id).length;
    return { total: facilities.length, labs, totalSeats, shared };
  }, [facilities]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return facilities.filter((f) => {
      if (typeFilter && f.type !== typeFilter) return false;
      if (deptFilter === 'shared' && f.department_id) return false;
      if (deptFilter && deptFilter !== 'shared' && String(f.department_id) !== deptFilter) return false;
      if (q && ![f.name, f.code, f.description, f.department?.name].filter(Boolean).some((v) => String(v).toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });
  }, [facilities, search, typeFilter, deptFilter]);

  const hasFilters = !!(search || typeFilter || deptFilter);

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.nav.facilities} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <CmsErrorBanner />

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl ltr:tracking-tight rtl:tracking-normal">
              {c.nav.facilities}
            </h1>
            <p className="text-muted-foreground text-sm">
              {ar
                ? 'المعامل المتخصصة والقاعات وساحات التدريب وبيئات الحوسبة السحابية'
                : 'Specialized labs, classrooms, training grounds, library, and GPU cloud environments'}
            </p>
          </div>
          <Button onClick={() => setCreateOpen(true)} className="gap-2 rounded-lg shadow-sm">
            <Plus className="h-4 w-4" />
            {ar ? 'إضافة مرفق' : 'Add facility'}
          </Button>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="bg-card flex items-center gap-3.5 rounded-xl border px-4 py-3.5">
            <div className="bg-primary/10 text-primary grid h-10 w-10 shrink-0 place-items-center rounded-lg">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs font-medium">{ar ? 'إجمالي المرافق' : 'Total facilities'}</p>
              <p className="font-display text-xl leading-tight font-extrabold tabular-nums">{summary.total}</p>
            </div>
          </div>
          <div className="bg-card flex items-center gap-3.5 rounded-xl border px-4 py-3.5">
            <div className="bg-info/10 text-info grid h-10 w-10 shrink-0 place-items-center rounded-lg">
              <FlaskConical className="h-4 w-4" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs font-medium">{ar ? 'المعامل التخصصية' : 'Labs'}</p>
              <p className="font-display text-xl leading-tight font-extrabold tabular-nums">{summary.labs}</p>
            </div>
          </div>
          <div className="bg-card flex items-center gap-3.5 rounded-xl border px-4 py-3.5">
            <div className="bg-success/10 text-success grid h-10 w-10 shrink-0 place-items-center rounded-lg">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs font-medium">{ar ? 'السعة الإجمالية' : 'Total capacity'}</p>
              <p className="font-display text-xl leading-tight font-extrabold tabular-nums">{summary.totalSeats}</p>
            </div>
          </div>
          <div className="bg-card flex items-center gap-3.5 rounded-xl border px-4 py-3.5">
            <div className="bg-warning/15 text-warning grid h-10 w-10 shrink-0 place-items-center rounded-lg">
              <MapPin className="h-4 w-4" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs font-medium">{ar ? 'مرافق عامة للكلية' : 'College-wide'}</p>
              <p className="font-display text-xl leading-tight font-extrabold tabular-nums">{summary.shared}</p>
            </div>
          </div>
        </div>

        {/* Soft Filter Bar */}
        <div className="bg-card flex flex-wrap items-center gap-2.5 rounded-xl border p-2.5">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={ar ? 'ابحث بالاسم أو الرمز...' : 'Search by name or code...'}
              className="bg-muted/50 border-0 ps-9 shadow-none focus-visible:ring-1"
            />
          </div>
          <select
            className="bg-muted/50 hover:bg-muted focus:ring-primary h-9 rounded-lg border-0 px-3 text-sm font-medium transition-colors outline-none focus:ring-1"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="">{ar ? 'كل الأنواع' : 'All types'}</option>
            {Object.entries(TYPE_META).map(([k, v]) => (
              <option key={k} value={k}>
                {ar ? v.ar : v.en}
              </option>
            ))}
          </select>
          <select
            className="bg-muted/50 hover:bg-muted focus:ring-primary h-9 rounded-lg border-0 px-3 text-sm font-medium transition-colors outline-none focus:ring-1"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          >
            <option value="">{c.levels.allDepartments}</option>
            <option value="shared">{ar ? 'مرافق عامة للكلية' : 'College-wide'}</option>
            {departments.map((d) => (
              <option key={d.id} value={String(d.id)}>
                {d.name}
              </option>
            ))}
          </select>
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              className="h-9 gap-1 px-2.5 text-xs"
              onClick={() => {
                setSearch('');
                setTypeFilter('');
                setDeptFilter('');
              }}
            >
              <X className="h-3.5 w-3.5" /> {ar ? 'مسح' : 'Clear'}
            </Button>
          )}
        </div>

        {/* Clean Single-Border Grid */}
        {filtered.length === 0 ? (
          <div className="bg-card flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-16 text-center">
            <div className="bg-primary/10 text-primary mb-4 grid h-12 w-12 place-items-center rounded-full">
              <Building2 className="h-5 w-5" />
            </div>
            <p className="text-sm font-bold">{ar ? 'لا توجد مرافق مطابقة' : 'No matching facilities'}</p>
            {!hasFilters && (
              <Button size="sm" className="mt-4 gap-1.5" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" /> {ar ? 'إضافة مرفق' : 'Add facility'}
              </Button>
            )}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((facility) => {
              const meta = TYPE_META[facility.type] ?? TYPE_META.other;
              const Icon = meta.icon;
              return (
                <article
                  key={facility.id}
                  className="bg-card hover:border-primary/35 flex flex-col justify-between gap-4 rounded-2xl border p-5 shadow-xs transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', meta.tone)}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="flex items-center gap-1.5">
                        {facility.code && (
                          <span className="bg-muted text-muted-foreground rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold" dir="ltr">
                            {facility.code}
                          </span>
                        )}
                        <Badge variant="outline" className="text-[11px]">
                          {ar ? meta.ar : meta.en}
                        </Badge>
                      </div>
                    </div>

                    <div>
                      <h2 className="text-base leading-snug font-bold">{facility.name}</h2>
                      <p className="text-muted-foreground mt-1 line-clamp-2 text-xs leading-relaxed">
                        {facility.description || c.common.noDescription}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t pt-3 text-xs">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      {facility.department ? (
                        <Link
                          href={`/cms/programs?department_id=${facility.department.id}`}
                          className="text-primary truncate font-semibold hover:underline"
                        >
                          {facility.department.name}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground font-medium">{ar ? 'مرفق عام' : 'College-wide'}</span>
                      )}
                      {facility.capacity && (
                        <span className="text-muted-foreground tabular-nums">
                          · {facility.capacity} {ar ? 'مقعد' : 'seats'}
                        </span>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive h-8 w-8 shrink-0 rounded-lg"
                      onClick={() => setDeleteItem(facility)}
                      title={c.common.delete}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Create Dialog */}
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display">{ar ? 'إضافة مرفق / معمل جديد' : 'Add Facility / Lab'}</DialogTitle>
              <DialogDescription>
                {ar ? 'أدخل بيانات المعمل أو القاعة لربطها بالجداول الدراسية.' : 'Add lab or room details so it can be assigned in schedules.'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={submit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="fac_name">{ar ? 'الاسم' : 'Name'}</Label>
                  <Input id="fac_name" className="mt-1" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
                </div>
                <div>
                  <Label htmlFor="fac_code">{ar ? 'الرمز' : 'Code'}</Label>
                  <Input
                    id="fac_code"
                    className="mt-1"
                    dir="ltr"
                    value={form.data.code}
                    onChange={(e) => form.setData('code', e.target.value)}
                    placeholder="LAB-CT-02"
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="fac_type">{ar ? 'النوع' : 'Type'}</Label>
                  <select
                    id="fac_type"
                    className="bg-background mt-1 h-9 w-full rounded-lg border px-3 text-sm"
                    value={form.data.type}
                    onChange={(e) => form.setData('type', e.target.value)}
                  >
                    {Object.entries(TYPE_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {ar ? v.ar : v.en}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="fac_capacity">{ar ? 'السعة الاستيعابية' : 'Capacity'}</Label>
                  <Input
                    id="fac_capacity"
                    className="mt-1"
                    type="number"
                    min="1"
                    value={form.data.capacity}
                    onChange={(e) => form.setData('capacity', e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="fac_dept">{ar ? 'القسم (اختياري)' : 'Department (optional)'}</Label>
                <select
                  id="fac_dept"
                  className="bg-background mt-1 h-9 w-full rounded-lg border px-3 text-sm"
                  value={form.data.department_id}
                  onChange={(e) => form.setData('department_id', e.target.value)}
                >
                  <option value="">{ar ? 'مشترك للكلية' : 'College-wide'}</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="fac_desc">{ar ? 'الوصف والتجهيزات' : 'Description'}</Label>
                <Textarea
                  id="fac_desc"
                  className="mt-1"
                  rows={2}
                  value={form.data.description}
                  onChange={(e) => form.setData('description', e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                  {c.common.cancel}
                </Button>
                <Button type="submit" disabled={form.processing} className="gap-1.5">
                  <Plus className="h-4 w-4" /> {c.common.add}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <ConfirmationDialog
          isOpen={!!deleteItem}
          onClose={() => setDeleteItem(null)}
          onConfirm={confirmDelete}
          title={ar ? 'حذف المرفق' : 'Delete facility'}
          description={ar ? `هل أنت متأكد من حذف "${deleteItem?.name ?? ''}"؟` : `Are you sure you want to delete "${deleteItem?.name ?? ''}"?`}
        />
      </div>
    </AppLayout>
  );
}
