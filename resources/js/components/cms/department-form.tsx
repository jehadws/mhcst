import ImageUploader from '@/components/image-uploader';
import FormField from '@/components/shared/form-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCms } from '@/hooks/use-cms';
import { CmsDepartment, CmsTeacher } from '@/types/cms';
import { Link, useForm } from '@inertiajs/react';
import { Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';

interface Props {
  department?: CmsDepartment;
  teachers: CmsTeacher[];
}

export default function DepartmentForm({ department, teachers }: Props) {
  const { c } = useCms();
  const d = c.departments;
  const isEditing = !!department;

  const form = useForm({
    name: department?.name || '',
    name_en: department?.name_en || '',
    head_id: department?.head_id ? String(department.head_id) : '',
    description: department?.description || '',
    vision: department?.vision || '',
    mission: department?.mission || '',
    objectives: (department?.objectives ?? []).join('\n'),
    email: department?.email || '',
    phone: department?.phone || '',
    address: department?.address || '',
    sort_order: department?.sort_order ?? 0,
    is_active: department?.is_active ?? true,
    image: department?.image || null,
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    form.transform((data) => ({
      ...data,
      objectives: data.objectives
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    }));

    const options = {
      preserveScroll: true,
      onSuccess: () => toast.success(isEditing ? d.updated : d.created),
      onError: () => toast.error(d.operationFailed),
    };

    if (isEditing && department) {
      form.put(`/cms/departments/${department.id}`, options);
    } else {
      form.post('/cms/departments', options);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{d.basicSection}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            <FormField label={d.name} htmlFor="name" required error={form.errors.name}>
              <Input
                id="name"
                value={form.data.name}
                onChange={(e) => form.setData('name', e.target.value)}
                placeholder={d.namePlaceholder}
              />
            </FormField>

            <FormField label={d.nameEn} htmlFor="name_en" error={form.errors.name_en}>
              <Input
                id="name_en"
                dir="ltr"
                value={form.data.name_en}
                onChange={(e) => form.setData('name_en', e.target.value)}
                placeholder={d.nameEnPlaceholder}
              />
            </FormField>
          </div>

          <FormField label={d.headLabel} htmlFor="head_id" description={d.headHint} error={form.errors.head_id}>
            <Select
              value={form.data.head_id || 'none'}
              onValueChange={(value) => form.setData('head_id', value === 'none' ? '' : value)}
            >
              <SelectTrigger id="head_id">
                <SelectValue placeholder={d.selectHead} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{d.unassigned}</SelectItem>
                {teachers.map((teacher) => (
                  <SelectItem key={teacher.id} value={String(teacher.id)}>
                    {teacher.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField label={d.description} htmlFor="description" description={d.descriptionHint} error={form.errors.description}>
            <Textarea
              id="description"
              value={form.data.description}
              onChange={(e) => form.setData('description', e.target.value)}
              rows={3}
            />
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{d.academicSection}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            <FormField label={d.vision} htmlFor="vision" error={form.errors.vision}>
              <Textarea id="vision" value={form.data.vision} onChange={(e) => form.setData('vision', e.target.value)} rows={4} />
            </FormField>
            <FormField label={d.mission} htmlFor="mission" error={form.errors.mission}>
              <Textarea id="mission" value={form.data.mission} onChange={(e) => form.setData('mission', e.target.value)} rows={4} />
            </FormField>
          </div>

          <FormField label={d.objectives} htmlFor="objectives" description={d.objectivesHint} error={form.errors.objectives}>
            <Textarea
              id="objectives"
              value={form.data.objectives}
              onChange={(e) => form.setData('objectives', e.target.value)}
              rows={4}
            />
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{d.contactSection}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-5 md:grid-cols-3">
            <FormField label={d.email} htmlFor="email" error={form.errors.email}>
              <Input id="email" type="email" dir="ltr" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} />
            </FormField>
            <FormField label={d.phone} htmlFor="phone" error={form.errors.phone}>
              <Input id="phone" dir="ltr" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} />
            </FormField>
            <FormField label={d.address} htmlFor="address" error={form.errors.address}>
              <Input id="address" value={form.data.address} onChange={(e) => form.setData('address', e.target.value)} />
            </FormField>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <FormField label={d.image} description={d.imageHint} error={form.errors.image}>
              <ImageUploader value={form.data.image} onChange={(path) => form.setData('image', path)} folder="departments" label="" />
            </FormField>

            <div className="space-y-5">
              <FormField label={d.sortOrder} htmlFor="sort_order" description={d.sortOrderHint} error={form.errors.sort_order}>
                <Input
                  id="sort_order"
                  type="number"
                  min={0}
                  max={1000}
                  value={form.data.sort_order}
                  onChange={(e) => form.setData('sort_order', Number(e.target.value))}
                />
              </FormField>

              <FormField label={d.active} description={d.activeHint} error={form.errors.is_active}>
                <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-3">
                  <Checkbox checked={form.data.is_active} onCheckedChange={(checked) => form.setData('is_active', checked === true)} />
                  <span className="text-sm font-medium">{d.active}</span>
                </label>
              </FormField>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="bg-background/95 sticky bottom-0 z-10 flex items-center justify-end gap-3 rounded-xl border p-3 shadow-sm backdrop-blur">
        <Button type="button" variant="outline" asChild>
          <Link href="/cms/departments">{c.common.cancel}</Link>
        </Button>
        <Button type="submit" disabled={form.processing} className="gap-2">
          {form.processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {form.processing ? c.common.saving : isEditing ? c.common.saveChanges : d.saveDepartment}
        </Button>
      </div>
    </form>
  );
}
