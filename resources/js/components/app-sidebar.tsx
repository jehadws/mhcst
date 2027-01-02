import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { useSite } from '@/context/site-context';
import { canAccessCms, canAccessCmsAdmin, canAccessContent, canAccessCrm, canAccessSettings, canAccessStudent } from '@/lib/dashboard-access';
import { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import {
  Award,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  CalendarCheck2,
  CalendarDays,
  ClipboardList,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Handshake,
  HelpCircle,
  IdCard,
  Image,
  Inbox,
  Layers,
  LayoutGrid,
  LifeBuoy,
  Presentation,
  ScrollText,
  Send,
  Settings,
  Settings2,
  Sparkles,
  Star,
  Tag,
  UserCheck,
  Users,
} from 'lucide-react';
import { type UIEvent, useEffect, useLayoutEffect, useRef } from 'react';
import AppLogo from './app-logo';

const SIDEBAR_SCROLL_STORAGE_KEY = 'app-sidebar-scroll-top';
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
let cachedSidebarScrollTop: number | null = null;

function readSavedSidebarScrollTop(): number {
  if (cachedSidebarScrollTop !== null) {
    return cachedSidebarScrollTop;
  }
  if (typeof window === 'undefined') {
    return 0;
  }
  try {
    const raw = window.sessionStorage.getItem(SIDEBAR_SCROLL_STORAGE_KEY);
    const parsed = raw ? Number(raw) : 0;
    cachedSidebarScrollTop = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    cachedSidebarScrollTop = 0;
  }
  return cachedSidebarScrollTop;
}

function writeSavedSidebarScrollTop(scrollTop: number): void {
  const normalized = Math.max(0, scrollTop);
  cachedSidebarScrollTop = normalized;
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.setItem(SIDEBAR_SCROLL_STORAGE_KEY, String(normalized));
  } catch {
    // Ignore storage access errors (e.g. private browsing restrictions).
  }
}

export function AppSidebar() {
  const { t, isRTL, locale } = useSite();
  const c = t.cms;
  const sidebar = t.dashboard.sidebar;
  const roles = usePage<SharedData>().props.auth.roles ?? [];
  const cmsCapabilities = usePage<SharedData>().props.cmsCapabilities ?? { canManage: false, isTeacher: false };
  const studentState = usePage<SharedData>().props.auth.student ?? null;
  const ar = locale === 'ar';
  const contentRef = useRef<HTMLDivElement>(null);
  const { state, isMobile, openMobile } = useSidebar();

  useIsomorphicLayoutEffect(() => {
    if (!isMobile && state !== 'expanded') {
      return;
    }

    const savedScrollTop = readSavedSidebarScrollTop();
    if (savedScrollTop <= 0) {
      return;
    }

    const restoreScroll = () => {
      const el = contentRef.current;
      if (!el || el.clientHeight === 0 || el.scrollHeight <= el.clientHeight) {
        return false;
      }
      el.scrollTop = savedScrollTop;
      return true;
    };

    if (restoreScroll()) {
      return;
    }

    if (isMobile && openMobile) {
      const frame = window.requestAnimationFrame(() => {
        restoreScroll();
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [state, isMobile, openMobile]);

  const handleContentScroll = (event: UIEvent<HTMLDivElement>) => {
    if (!isMobile && state !== 'expanded') {
      return;
    }
    const el = event.currentTarget;
    if (el.clientHeight === 0 || el.scrollHeight <= el.clientHeight) {
      return;
    }
    writeSavedSidebarScrollTop(el.scrollTop);
  };

  const teacherNavItems = [
    { title: c.nav.grades, url: '/cms/grades', icon: Award },
    { title: c.nav.attendance, url: '/cms/attendance', icon: UserCheck },
    { title: c.nav.schedules, url: '/cms/schedules', icon: Briefcase },
    { title: ar ? 'الامتحانات النهائية' : 'Final Exams', url: '/cms/exams', icon: CalendarCheck2 },
    { title: ar ? 'المواد والإعلانات' : 'Materials & Notices', url: '/cms/materials', icon: BookOpen },
    { title: c.nav.students, url: '/cms/students', icon: Users },
    { title: c.nav.enrollments, url: '/cms/enrollments', icon: GraduationCap },
    { title: c.nav.academicLife, url: '/cms/academic-life', icon: Sparkles },
  ];

  const adminDailyNavItems = [
    { title: c.nav.applications, url: '/cms/applications', icon: FileText },
    { title: c.nav.schedules, url: '/cms/schedules', icon: Briefcase },
    { title: ar ? 'الامتحانات النهائية' : 'Final Exams', url: '/cms/exams', icon: CalendarCheck2 },
    { title: ar ? 'المواد والإعلانات' : 'Materials & Notices', url: '/cms/materials', icon: BookOpen },
    { title: c.nav.grades, url: '/cms/grades', icon: Award },
    { title: c.nav.attendance, url: '/cms/attendance', icon: UserCheck },
  ];

  const adminStructureNavItems = [
    { title: c.nav.departments, url: '/cms/departments', icon: Presentation },
    { title: c.nav.programs, url: '/cms/programs', icon: Layers },
    { title: c.nav.levels, url: '/cms/levels', icon: Tag },
    { title: c.nav.subjects, url: '/cms/subjects', icon: BookOpen },
    { title: c.nav.students, url: '/cms/students', icon: Users },
    { title: c.nav.enrollments, url: '/cms/enrollments', icon: GraduationCap },
    { title: c.nav.teachers, url: '/cms/teachers', icon: UserCheck },
    { title: c.nav.facilities, url: '/cms/facilities', icon: Building2 },
  ];

  const adminAffairsNavItems = [
    { title: c.nav.studentServices, url: '/cms/student-services', icon: LifeBuoy },
    { title: ar ? 'طلبات المستندات' : 'Document Requests', url: '/cms/document-requests', icon: FileText },
    { title: c.nav.academicLife, url: '/cms/academic-life', icon: Sparkles },
    { title: c.nav.partners, url: '/cms/partners', icon: Handshake },
  ];

  const adminReportsSettingsNavItems = [
    { title: c.nav.reports, url: '/cms/reports', icon: FileText },
    ...(canAccessCmsAdmin(roles)
      ? [
          { title: c.nav.academicSettings, url: '/cms/settings', icon: Settings2 },
          { title: c.nav.auditLog, url: '/cms/audit-logs', icon: ScrollText },
        ]
      : []),
  ];

  return (
    <Sidebar collapsible="icon" variant="inset" side={isRTL ? 'right' : 'left'}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/dashboard" prefetch>
                <AppLogo />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent ref={contentRef} onScroll={handleContentScroll}>
        <NavMain label={sidebar.overview} items={[{ title: sidebar.items.dashboard, url: '/dashboard', icon: LayoutGrid }]} />

        {canAccessCms(roles) &&
          (cmsCapabilities.isTeacher ? (
            <NavMain label={c.title} items={teacherNavItems} />
          ) : (
            <>
              <NavMain label={c.navGroups.daily} items={adminDailyNavItems} />
              <NavMain label={c.navGroups.structure} items={adminStructureNavItems} />
              <NavMain label={c.navGroups.studentAffairs} items={adminAffairsNavItems} />
              <NavMain label={c.navGroups.reportsSettings} items={adminReportsSettingsNavItems} />
            </>
          ))}

        {/* Pending applicants: only the "طلبي" status page is theirs. */}
        {canAccessStudent(roles) && studentState?.application_status && studentState.application_status !== 'accepted' && (
          <NavMain
            label={ar ? 'القبول' : 'Admission'}
            items={[{ title: ar ? 'طلبي' : 'My application', url: '/student/application', icon: FileText }]}
          />
        )}

        {canAccessStudent(roles) && (studentState?.admitted || !studentState?.application_status) && (
          <NavMain
            label={c.myStudies.title}
            items={[
              { title: c.myStudies.courses, url: '/dashboard/my-courses', icon: BookOpen },
              { title: ar ? 'تقدمي الأكاديمي' : 'My Progress', url: '/dashboard/my-progress', icon: GraduationCap },
              { title: c.myStudies.schedule, url: '/dashboard/my-schedule', icon: CalendarDays },
              { title: ar ? 'الامتحانات النهائية' : 'Final Exams', url: '/dashboard/my-exams', icon: CalendarCheck2 },
              { title: c.myStudies.grades, url: '/dashboard/my-grades', icon: Award },
              { title: c.nav.subjectRegistration, url: '/dashboard/subject-registration', icon: ClipboardList },
              { title: c.myStudies.transcript, url: '/dashboard/my-transcript', icon: FileSpreadsheet },
              { title: ar ? 'البطاقة الجامعية' : 'Digital ID Card', url: '/dashboard/my-id-card', icon: IdCard },
              { title: ar ? 'طلبات المستندات' : 'Document Requests', url: '/dashboard/document-requests', icon: FileText },
            ]}
          />
        )}

        {(canAccessCrm(roles) || canAccessContent(roles)) && (
          <NavMain
            collapsible
            defaultOpen={false}
            label={ar ? 'الموقع والتسويق' : 'Website & Marketing'}
            items={[
              ...(canAccessCrm(roles)
                ? [
                    { title: sidebar.items.leads, url: '/dashboard/leads/list', icon: Inbox },
                    { title: sidebar.items.newsletter, url: '/dashboard/newsletter/list', icon: Send },
                    { title: sidebar.items.newsletterCampaigns, url: '/dashboard/newsletter/campaigns/list', icon: Send },
                    { title: c.nav.notificationTemplates, url: '/dashboard/notification-templates/list', icon: Bell },
                    { title: sidebar.items.notificationLogs, url: '/dashboard/notification-logs/list', icon: ScrollText },
                  ]
                : []),
              ...(canAccessContent(roles)
                ? [
                    { title: sidebar.items.blogPosts, url: '/dashboard/blog-posts/list', icon: FileText },
                    { title: sidebar.items.banners, url: '/dashboard/banners/list', icon: Image },
                    { title: sidebar.items.testimonials, url: '/dashboard/testimonials/list', icon: Star },
                    { title: sidebar.items.faqs, url: '/dashboard/faqs/list', icon: HelpCircle },
                    { title: sidebar.items.aboutPage, url: '/dashboard/pages/about', icon: FileText },
                    { title: sidebar.items.privacyPolicy, url: '/dashboard/pages/privacy-policy', icon: BookOpen },
                    { title: sidebar.items.termsOfUse, url: '/dashboard/pages/terms-of-use', icon: BookOpen },
                  ]
                : []),
            ]}
          />
        )}

        {canAccessSettings(roles) && (
          <NavMain
            label={sidebar.settings}
            items={[
              { title: sidebar.items.users, url: '/dashboard/users/list', icon: Users },
              { title: ar ? 'إعدادات الموقع' : 'Website Settings', url: '/dashboard/site-settings', icon: Settings },
            ]}
          />
        )}
      </SidebarContent>

      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
