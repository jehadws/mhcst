import CmsErrorBanner from '@/components/cms/cms-error-banner';
import CmsPageGuide from '@/components/cms/cms-page-guide';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsDepartment, CmsFacility } from '@/types/cms';
import { Head, router, useForm } from '@inertiajs/react';
import { Building2, Plus, Trash2 } from 'lucide-react';
import { FormEvent } from 'react';

export default function FacilitiesIndex({ facilities, departments }: { facilities: CmsFacility[]; departments: CmsDepartment[] }) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.facilities, href: '/cms/facilities' }]);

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
      onSuccess: () => form.reset('name', 'code', 'description'),
    });
  };

  const typeLabel: Record<string, { ar: string; en: string }> = {
    lab: { ar: 'معمل حاسوب / تخصصي', en: 'Lab' },
    classroom: { ar: 'قاعة دراسية', en: 'Classroom' },
    training_ground: { ar: 'ساحة تدريب عملي', en: 'Training Ground' },
    library: { ar: 'مكتبة ورقية وإلكترونية', en: 'Library' },
    cloud_environment: { ar: 'بيئة سحابية (GPU)', en: 'Cloud Environment' },
    other: { ar: 'أخرى', en: 'Other' },
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.nav.facilities} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <CmsErrorBanner />
        <CmsPageGuide
          where={ar ? 'الموقع العام + الجدول الدراسي' : 'Public Site + Schedules'}
          description={
            ar
              ? 'تظهر المعامل والمرافق المرتبطة بقسم على صفحة الأقسام للزوار، كما تُختار هنا كقاعات ومعامل عند بناء الجدول الدراسي.'
              : 'Facilities linked to a department appear on the public Departments page, and all facilities can be assigned as rooms in Class Schedules.'
          }
          links={[
            { label: c.nav.schedules, href: '/cms/schedules' },
            { label: ar ? 'عرض في الموقع' : 'View on site', href: '/departments', external: true },
          ]}
        />

        <div>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{c.nav.facilities}</h1>
          <p className="text-muted-foreground text-sm">
            {ar
              ? 'المعامل المتخصصة (25 طالباً للشعبة العملية)، ساحة التدريب، المكتبة، وبيئات الحوسبة السحابية'
              : 'Specialized labs (25 seats/section), training grounds, library, and GPU cloud environments'}
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{ar ? 'إضافة مرفق / معمل جديد' : 'Add Facility / Lab'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="grid gap-4 md:grid-cols-4">
              <div>
                <Label>{ar ? 'الاسم' : 'Name'}</Label>
                <Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
              </div>
              <div>
                <Label>{ar ? 'الرمز' : 'Code'}</Label>
                <Input value={form.data.code} onChange={(e) => form.setData('code', e.target.value)} placeholder="LAB-CT-02" />
              </div>
              <div>
                <Label>{ar ? 'النوع' : 'Type'}</Label>
                <select
                  className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
                  value={form.data.type}
                  onChange={(e) => form.setData('type', e.target.value)}
                >
                  {Object.entries(typeLabel).map(([k, v]) => (
                    <option key={k} value={k}>
                      {ar ? v.ar : v.en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label>{ar ? 'القسم (اختياري)' : 'Department (optional)'}</Label>
                <select
                  className="bg-background mt-1 w-full rounded-lg border p-2 text-sm"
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
                <Label>{ar ? 'السعة الاستيعابية' : 'Capacity'}</Label>
                <Input type="number" min="1" value={form.data.capacity} onChange={(e) => form.setData('capacity', e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <Label>{ar ? 'الوصف والتجهيزات' : 'Description'}</Label>
                <Textarea rows={1} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={form.processing} className="w-full gap-2">
                  <Plus className="h-4 w-4" />
                  {c.common.add}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {facilities.map((facility) => (
            <Card key={facility.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <Badge variant="outline">{ar ? typeLabel[facility.type]?.ar : typeLabel[facility.type]?.en}</Badge>
                  {facility.code && <span className="text-muted-foreground font-mono text-xs">{facility.code}</span>}
                </div>
                <CardTitle className="mt-2 flex items-center gap-2 text-base">
                  <Building2 className="text-primary h-4 w-4 shrink-0" />
                  {facility.name}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <p className="text-muted-foreground">{facility.description || c.common.noDescription}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2">
                  <span>
                    {facility.department?.name ?? (ar ? 'مرفق عام للكلية' : 'College-wide')}
                    {facility.capacity ? ` · ${facility.capacity} ${ar ? 'مقعد/جهاز' : 'seats'}` : ''}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive h-7 px-2"
                    onClick={() => router.delete(`/cms/facilities/${facility.id}`, { preserveScroll: true })}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
