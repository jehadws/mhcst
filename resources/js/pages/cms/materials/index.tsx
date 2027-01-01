import CmsErrorBanner from '@/components/cms/cms-error-banner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { Download, ExternalLink, Eye, EyeOff, FileText, Link2, Megaphone, Pin, PinOff, Trash2, Upload } from 'lucide-react';
import { FormEvent, useMemo, useRef, useState } from 'react';

interface SubjectOption {
  id: number;
  code: string;
  name: string;
  name_en?: string | null;
}

interface MaterialRow {
  id: number;
  subject_id: number;
  title: string;
  description?: string | null;
  type: 'file' | 'link';
  file_name?: string | null;
  file_size?: number | null;
  external_url?: string | null;
  is_published: boolean;
  created_at: string;
  subject?: SubjectOption | null;
  uploader?: { id: number; name: string } | null;
}

interface AnnouncementRow {
  id: number;
  subject_id: number;
  title: string;
  body: string;
  priority: 'normal' | 'important';
  pinned: boolean;
  created_at: string;
  subject?: SubjectOption | null;
  author?: { id: number; name: string } | null;
}

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MaterialsIndex({
  subjects,
  materials,
  announcements,
  filters,
}: {
  subjects: SubjectOption[];
  materials: MaterialRow[];
  announcements: AnnouncementRow[];
  filters: { subject_id?: number | null };
  isTeacher: boolean;
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<string>(filters.subject_id ? String(filters.subject_id) : 'all');

  const pageTitle = ar ? 'المواد العلمية والإعلانات' : 'Lecture Materials & Announcements';

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: pageTitle, href: '/cms/materials' }]);

  const materialForm = useForm<{
    subject_id: string;
    title: string;
    description: string;
    type: 'file' | 'link';
    file: File | null;
    external_url: string;
    is_published: boolean;
  }>({
    subject_id: filters.subject_id ? String(filters.subject_id) : subjects[0]?.id ? String(subjects[0].id) : '',
    title: '',
    description: '',
    type: 'file',
    file: null,
    external_url: '',
    is_published: true,
  });

  const announcementForm = useForm<{
    subject_id: string;
    title: string;
    body: string;
    priority: 'normal' | 'important';
    pinned: boolean;
  }>({
    subject_id: filters.subject_id ? String(filters.subject_id) : subjects[0]?.id ? String(subjects[0].id) : '',
    title: '',
    body: '',
    priority: 'normal',
    pinned: false,
  });

  const filteredMaterials = useMemo(
    () => (selectedSubject === 'all' ? materials : materials.filter((m) => String(m.subject_id) === selectedSubject)),
    [materials, selectedSubject],
  );

  const filteredAnnouncements = useMemo(
    () => (selectedSubject === 'all' ? announcements : announcements.filter((a) => String(a.subject_id) === selectedSubject)),
    [announcements, selectedSubject],
  );

  const submitMaterial = (e: FormEvent) => {
    e.preventDefault();
    materialForm.post('/cms/materials', {
      forceFormData: true,
      preserveScroll: true,
      onSuccess: () => {
        materialForm.reset('title', 'description', 'file', 'external_url');
        if (fileInputRef.current) fileInputRef.current.value = '';
      },
    });
  };

  const submitAnnouncement = (e: FormEvent) => {
    e.preventDefault();
    announcementForm.post('/cms/announcements', {
      preserveScroll: true,
      onSuccess: () => announcementForm.reset('title', 'body', 'pinned'),
    });
  };

  const handleFilterChange = (value: string) => {
    setSelectedSubject(value);
    if (value !== 'all') {
      materialForm.setData('subject_id', value);
      announcementForm.setData('subject_id', value);
    }
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={pageTitle} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl ltr:tracking-tight rtl:tracking-normal">{pageTitle}</h1>
            <p className="text-muted-foreground text-sm">
              {ar
                ? 'ارفع ملفات المحاضرات والروابط وانشر الإعلانات لطلاب المواد المسندة إليك.'
                : 'Upload lecture files, share external links, and post announcements for your enrolled students.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Label htmlFor="subject-filter" className="text-xs whitespace-nowrap">
              {ar ? 'تصفية بالمادة:' : 'Filter subject:'}
            </Label>
            <select
              id="subject-filter"
              value={selectedSubject}
              onChange={(e) => handleFilterChange(e.target.value)}
              className="border-input bg-background h-9 rounded-md border px-3 text-sm"
            >
              <option value="all">{ar ? 'كل المواد' : 'All subjects'}</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={String(subject.id)}>
                  {subject.code} — {ar ? subject.name : subject.name_en || subject.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <CmsErrorBanner />

        {subjects.length === 0 ? (
          <Card>
            <CardContent className="text-muted-foreground py-12 text-center text-sm">
              {ar ? 'لا توجد مواد مسندة إليك حالياً.' : 'No subjects are currently assigned to you.'}
            </CardContent>
          </Card>
        ) : (
          <Tabs defaultValue="materials" className="space-y-6">
            <TabsList>
              <TabsTrigger value="materials" className="gap-2">
                <Upload className="h-4 w-4" />
                {ar ? `المواد العلمية (${filteredMaterials.length})` : `Materials (${filteredMaterials.length})`}
              </TabsTrigger>
              <TabsTrigger value="announcements" className="gap-2">
                <Megaphone className="h-4 w-4" />
                {ar ? `إعلانات المواد (${filteredAnnouncements.length})` : `Announcements (${filteredAnnouncements.length})`}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="materials" className="grid gap-6 lg:grid-cols-5">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="text-base">{ar ? 'إضافة مادة علمية جديدة' : 'Add lecture material'}</CardTitle>
                  <CardDescription>
                    {ar ? 'PDF أو شرائح أو مستندات (حتى 20 ميجابايت) أو رابط خارجي.' : 'PDF, slides, documents (up to 20 MB), or an external link.'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={submitMaterial} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="mat-subject">{ar ? 'المادة' : 'Subject'}</Label>
                      <select
                        id="mat-subject"
                        value={materialForm.data.subject_id}
                        onChange={(e) => materialForm.setData('subject_id', e.target.value)}
                        className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
                        required
                      >
                        {subjects.map((subject) => (
                          <option key={subject.id} value={String(subject.id)}>
                            {subject.code} — {ar ? subject.name : subject.name_en || subject.name}
                          </option>
                        ))}
                      </select>
                      {materialForm.errors.subject_id && <p className="text-destructive text-xs">{materialForm.errors.subject_id}</p>}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="mat-title">{ar ? 'العنوان' : 'Title'}</Label>
                      <Input
                        id="mat-title"
                        value={materialForm.data.title}
                        onChange={(e) => materialForm.setData('title', e.target.value)}
                        placeholder={ar ? 'مثال: المحاضرة 3 — هياكل البيانات' : 'e.g. Lecture 3 — Data Structures'}
                        required
                      />
                      {materialForm.errors.title && <p className="text-destructive text-xs">{materialForm.errors.title}</p>}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="mat-type">{ar ? 'النوع' : 'Type'}</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          type="button"
                          variant={materialForm.data.type === 'file' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => materialForm.setData('type', 'file')}
                          className="gap-1.5"
                        >
                          <FileText className="h-4 w-4" />
                          {ar ? 'ملف' : 'File'}
                        </Button>
                        <Button
                          type="button"
                          variant={materialForm.data.type === 'link' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => materialForm.setData('type', 'link')}
                          className="gap-1.5"
                        >
                          <Link2 className="h-4 w-4" />
                          {ar ? 'رابط' : 'Link'}
                        </Button>
                      </div>
                    </div>

                    {materialForm.data.type === 'file' ? (
                      <div className="space-y-1.5">
                        <Label htmlFor="mat-file">{ar ? 'الملف' : 'File'}</Label>
                        <Input
                          ref={fileInputRef}
                          id="mat-file"
                          type="file"
                          accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.csv,.zip,.png,.jpg,.jpeg,.webp"
                          onChange={(e) => materialForm.setData('file', e.target.files?.[0] ?? null)}
                          required
                        />
                        {materialForm.errors.file && <p className="text-destructive text-xs">{materialForm.errors.file}</p>}
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <Label htmlFor="mat-url">{ar ? 'الرابط الخارجي' : 'External URL'}</Label>
                        <Input
                          id="mat-url"
                          type="url"
                          dir="ltr"
                          value={materialForm.data.external_url}
                          onChange={(e) => materialForm.setData('external_url', e.target.value)}
                          placeholder="https://drive.google.com/..."
                          required
                        />
                        {materialForm.errors.external_url && <p className="text-destructive text-xs">{materialForm.errors.external_url}</p>}
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label htmlFor="mat-desc">{ar ? 'وصف (اختياري)' : 'Description (optional)'}</Label>
                      <Textarea
                        id="mat-desc"
                        rows={3}
                        value={materialForm.data.description}
                        onChange={(e) => materialForm.setData('description', e.target.value)}
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="mat-published"
                        checked={materialForm.data.is_published}
                        onCheckedChange={(checked) => materialForm.setData('is_published', !!checked)}
                      />
                      <Label htmlFor="mat-published" className="cursor-pointer text-sm">
                        {ar ? 'متاح للطلاب فوراً' : 'Visible to students immediately'}
                      </Label>
                    </div>

                    <Button type="submit" disabled={materialForm.processing} className="w-full gap-2">
                      <Upload className="h-4 w-4" />
                      {ar ? 'رفع المادة العلمية' : 'Upload material'}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="lg:col-span-3">
                <CardHeader>
                  <CardTitle className="text-base">{ar ? 'الملفات والروابط المنشورة' : 'Published materials'}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {filteredMaterials.length === 0 ? (
                    <p className="text-muted-foreground py-10 text-center text-sm">
                      {ar ? 'لا توجد مواد علمية بعد.' : 'No lecture materials uploaded yet.'}
                    </p>
                  ) : (
                    filteredMaterials.map((item) => (
                      <div key={item.id} className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="outline">{item.subject?.code}</Badge>
                            <Badge variant={item.is_published ? 'default' : 'secondary'}>
                              {item.is_published ? (ar ? 'منشور' : 'Published') : ar ? 'مخفي' : 'Hidden'}
                            </Badge>
                            <Badge variant="secondary">{item.type === 'file' ? (ar ? 'ملف' : 'File') : ar ? 'رابط' : 'Link'}</Badge>
                          </div>
                          <p className="font-semibold">{item.title}</p>
                          {item.description && <p className="text-muted-foreground text-xs">{item.description}</p>}
                          <p className="text-muted-foreground text-xs">
                            {item.type === 'file'
                              ? `${item.file_name ?? ''} ${item.file_size ? `· ${formatBytes(item.file_size)}` : ''}`
                              : item.external_url}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {item.type === 'file' ? (
                            <Button variant="outline" size="icon" asChild title={ar ? 'تحميل' : 'Download'}>
                              <a href={`/cms/materials/${item.id}/download`}>
                                <Download className="h-4 w-4" />
                              </a>
                            </Button>
                          ) : item.external_url ? (
                            <Button variant="outline" size="icon" asChild title={ar ? 'فتح الرابط' : 'Open link'}>
                              <a href={item.external_url} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            </Button>
                          ) : null}

                          <Button
                            variant="outline"
                            size="icon"
                            title={item.is_published ? (ar ? 'إخفاء' : 'Hide') : ar ? 'نشر' : 'Publish'}
                            onClick={() => router.patch(`/cms/materials/${item.id}/toggle`, {}, { preserveScroll: true })}
                          >
                            {item.is_published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>

                          <Button
                            variant="outline"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            title={ar ? 'حذف' : 'Delete'}
                            onClick={() => router.delete(`/cms/materials/${item.id}`, { preserveScroll: true })}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="announcements" className="grid gap-6 lg:grid-cols-5">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="text-base">{ar ? 'نشر إعلان جديد' : 'Post announcement'}</CardTitle>
                  <CardDescription>
                    {ar ? 'يظهر الإعلان فوراً لطلاب المادة داخل لوحتهم.' : 'Appears immediately to students enrolled in the selected subject.'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={submitAnnouncement} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="ann-subject">{ar ? 'المادة' : 'Subject'}</Label>
                      <select
                        id="ann-subject"
                        value={announcementForm.data.subject_id}
                        onChange={(e) => announcementForm.setData('subject_id', e.target.value)}
                        className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
                        required
                      >
                        {subjects.map((subject) => (
                          <option key={subject.id} value={String(subject.id)}>
                            {subject.code} — {ar ? subject.name : subject.name_en || subject.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="ann-title">{ar ? 'عنوان الإعلان' : 'Title'}</Label>
                      <Input
                        id="ann-title"
                        value={announcementForm.data.title}
                        onChange={(e) => announcementForm.setData('title', e.target.value)}
                        placeholder={ar ? 'مثال: تأجيل الاختبار النصفي' : 'e.g. Midterm date update'}
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="ann-body">{ar ? 'نص الإعلان' : 'Message'}</Label>
                      <Textarea
                        id="ann-body"
                        rows={4}
                        value={announcementForm.data.body}
                        onChange={(e) => announcementForm.setData('body', e.target.value)}
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="ann-priority">{ar ? 'الأهمية' : 'Priority'}</Label>
                      <select
                        id="ann-priority"
                        value={announcementForm.data.priority}
                        onChange={(e) => announcementForm.setData('priority', e.target.value as 'normal' | 'important')}
                        className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
                      >
                        <option value="normal">{ar ? 'عادي' : 'Normal'}</option>
                        <option value="important">{ar ? 'مهم' : 'Important'}</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="ann-pinned"
                        checked={announcementForm.data.pinned}
                        onCheckedChange={(checked) => announcementForm.setData('pinned', !!checked)}
                      />
                      <Label htmlFor="ann-pinned" className="cursor-pointer text-sm">
                        {ar ? 'تثبيت في أعلى القائمة' : 'Pin to top'}
                      </Label>
                    </div>

                    <Button type="submit" disabled={announcementForm.processing} className="w-full gap-2">
                      <Megaphone className="h-4 w-4" />
                      {ar ? 'نشر الإعلان' : 'Publish announcement'}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="lg:col-span-3">
                <CardHeader>
                  <CardTitle className="text-base">{ar ? 'الإعلانات المنشورة' : 'Posted announcements'}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {filteredAnnouncements.length === 0 ? (
                    <p className="text-muted-foreground py-10 text-center text-sm">{ar ? 'لا توجد إعلانات بعد.' : 'No announcements posted yet.'}</p>
                  ) : (
                    filteredAnnouncements.map((item) => (
                      <div key={item.id} className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="outline">{item.subject?.code}</Badge>
                            {item.pinned && <Badge variant="secondary">{ar ? 'مثبّت' : 'Pinned'}</Badge>}
                            {item.priority === 'important' && <Badge variant="destructive">{ar ? 'مهم' : 'Important'}</Badge>}
                            <span className="text-muted-foreground text-xs">{item.created_at.slice(0, 10)}</span>
                          </div>
                          <p className="font-semibold">{item.title}</p>
                          <p className="text-muted-foreground text-sm whitespace-pre-line">{item.body}</p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="icon"
                            title={item.pinned ? (ar ? 'إلغاء التثبيت' : 'Unpin') : ar ? 'تثبيت' : 'Pin'}
                            onClick={() => router.patch(`/cms/announcements/${item.id}/pin`, {}, { preserveScroll: true })}
                          >
                            {item.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                          </Button>

                          <Button
                            variant="outline"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            title={ar ? 'حذف' : 'Delete'}
                            onClick={() => router.delete(`/cms/announcements/${item.id}`, { preserveScroll: true })}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </AppLayout>
  );
}
