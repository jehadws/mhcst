import AboutForm from '@/components/forms/about-form';
import { useSite } from '@/context/site-context';
import AppLayout from '@/layouts/app-layout';
import type { AboutPageContent, BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';

interface Props {
  aboutContent: AboutPageContent;
}

export default function AboutPageEditor({ aboutContent }: Props) {
  const { t } = useSite();
  const d = t.dashboard;

  const breadcrumbs: BreadcrumbItem[] = [
    { title: d.sidebar.items.dashboard, href: '/dashboard' },
    { title: d.sidebar.items.aboutPage, href: route('dashboard.pages.about.edit') },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={d.sidebar.items.aboutPage} />
      <AboutForm content={aboutContent} />
    </AppLayout>
  );
}
