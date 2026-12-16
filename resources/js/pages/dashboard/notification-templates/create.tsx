import NotificationTemplateForm from '@/components/forms/notification-template-form';
import AppLayout from '@/layouts/app-layout';
import { BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';

const breadcrumbs: BreadcrumbItem[] = [
  { title: 'لوحة التحكم', href: '/dashboard' },
  { title: 'قوالب الإشعارات', href: '/dashboard/notification-templates/list' },
  { title: 'إضافة', href: '#' },
];

export default function CreateNotificationTemplate() {
  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title="إضافة قالب إشعار" />
      <div className="mx-auto flex h-full w-full max-w-3xl flex-1 flex-col gap-6 p-4 sm:p-6">
        <NotificationTemplateForm />
      </div>
    </AppLayout>
  );
}
