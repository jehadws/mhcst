import NotificationTemplateForm from '@/components/forms/notification-template-form';
import AppLayout from '@/layouts/app-layout';
import { BreadcrumbItem, NotificationTemplate } from '@/types';
import { Head } from '@inertiajs/react';

export default function EditNotificationTemplate({ template }: { template: NotificationTemplate }) {
  const breadcrumbs: BreadcrumbItem[] = [
    { title: 'لوحة التحكم', href: '/dashboard' },
    { title: 'قوالب الإشعارات', href: '/dashboard/notification-templates/list' },
    { title: template.name, href: '#' },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={`تعديل — ${template.name}`} />
      <div className="mx-auto flex h-full w-full max-w-3xl flex-1 flex-col gap-6 p-4 sm:p-6">
        <NotificationTemplateForm template={template} />
      </div>
    </AppLayout>
  );
}
