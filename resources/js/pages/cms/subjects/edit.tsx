import { PrerequisiteOption, PrerequisitePicker } from '@/components/cms/prerequisite-picker';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { CmsDepartment, CmsSubject } from '@/types/cms';
import { Head, Link, useForm } from '@inertiajs/react';

export default function SubjectEdit({
  subject,
  departments,
  availableSubjects = [],
}: {
  subject: CmsSubject & { prerequisites?: PrerequisiteOption[] };
  departments: CmsDepartment[];
  availableSubjects?: PrerequisiteOption[];
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [
    { label: c.nav.subjects, href: '/cms/subjects' },
    { label: c.subjects.editTitle, href: `/cms/subjects/${subject.id}/edit` },
  ]);

  const { data, setData, put, processing, errors } = useForm({
    department_id: subject.department_id != null ? String(subject.department_id) : '',
    code: subject.code,
    name: subject.name,
    name_en: subject.name_en ?? '',
    credits: String(subject.credits),
    theory_hours: String(subject.theory_hours ?? 0),
    practical_hours: String(subject.practical_hours ?? 0),
    has_lab: subject.has_lab,
    semester: subject.semester,
    instruction_language: subject.instruction_language ?? 'both',
    description: subject.description || '',
    prerequisite_ids: (subject.prerequisites ?? []).map((p) => p.id),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    put(`/cms/subjects/${subject.id}`);
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={`${c.subjects.editTitle} ${subject.name}`} />
      <div className="p-4 sm:p-6">
        <h1 className="font-display mb-6 text-3xl leading-snug font-extrabold">{c.subjects.editHeading}</h1>
        <form onSubmit={submit} className="bg-card space-y-5 rounded-xl border p-4 sm:p-6">
          <div>
            <Label htmlFor="department_id">{c.levels.department}</Label>
            <select
              id="department_id"
              className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
              value={data.department_id}
              onChange={(e) => setData('department_id', e.target.value)}
            >
              <option value="">{ar ? 'مقرر عام مشترك على مستوى الكلية' : 'Shared / College-wide Subject'}</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="code">{c.subjects.code} *</Label>
              <Input id="code" value={data.code} onChange={(e) => setData('code', e.target.value)} />
              {errors.code && <p className="text-destructive mt-1 text-xs">{errors.code}</p>}
            </div>

            <div>
              <Label htmlFor="name">{c.subjects.name}</Label>
              <Input id="name" value={data.name} onChange={(e) => setData('name', e.target.value)} />
              {errors.name && <p className="text-destructive mt-1 text-xs">{errors.name}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <Label htmlFor="name_en">{ar ? 'اسم المادة (إنجليزي)' : 'Name (EN)'}</Label>
              <Input id="name_en" value={data.name_en} onChange={(e) => setData('name_en', e.target.value)} />
            </div>
            <div>
              <Label htmlFor="theory_hours">{ar ? 'ساعات نظرية' : 'Theory hrs'}</Label>
              <Input id="theory_hours" type="number" min="0" value={data.theory_hours} onChange={(e) => setData('theory_hours', e.target.value)} />
            </div>
            <div>
              <Label htmlFor="practical_hours">{ar ? 'ساعات عملية' : 'Practical hrs'}</Label>
              <Input
                id="practical_hours"
                type="number"
                min="0"
                value={data.practical_hours}
                onChange={(e) => setData('practical_hours', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="instruction_language">{ar ? 'لغة التدريس' : 'Language'}</Label>
              <select
                id="instruction_language"
                className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
                value={data.instruction_language}
                onChange={(e) => setData('instruction_language', e.target.value as typeof data.instruction_language)}
              >
                <option value="both">{ar ? 'العربية والإنجليزية' : 'Arabic & English'}</option>
                <option value="ar">{ar ? 'العربية' : 'Arabic'}</option>
                <option value="en">{ar ? 'الإنجليزية' : 'English'}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="credits">{c.subjects.credits}</Label>
              <Input id="credits" type="number" value={data.credits} onChange={(e) => setData('credits', e.target.value)} />
            </div>

            <div>
              <Label htmlFor="semester">{c.subjects.semester}</Label>
              <select
                id="semester"
                className="bg-background mt-1 w-full rounded-lg border p-2.5 text-sm"
                value={data.semester}
                onChange={(e) => setData('semester', e.target.value as typeof data.semester)}
              >
                <option value="first">{c.labels.semesters.first}</option>
                <option value="second">{c.labels.semesters.second}</option>
                <option value="summer">{c.labels.semesters.summer}</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <Checkbox id="has_lab" checked={data.has_lab} onCheckedChange={(checked) => setData('has_lab', !!checked)} />
            <Label htmlFor="has_lab" className="cursor-pointer font-medium">
              {c.subjects.hasLab}
            </Label>
          </div>

          <div>
            <Label htmlFor="description">{c.subjects.description}</Label>
            <Textarea id="description" value={data.description} onChange={(e) => setData('description', e.target.value)} rows={3} />
          </div>

          <PrerequisitePicker
            locale={locale}
            options={availableSubjects}
            selectedIds={data.prerequisite_ids}
            onChange={(ids) => setData('prerequisite_ids', ids)}
            error={errors.prerequisite_ids}
          />

          <div className="flex items-center gap-3 pt-4">
            <Button type="submit" disabled={processing}>
              {c.common.saveChanges}
            </Button>
            <Button variant="outline" asChild>
              <Link href="/cms/subjects">{c.common.cancel}</Link>
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
