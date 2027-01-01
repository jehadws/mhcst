import { BrandMark } from '@/components/site/primitives/brand-mark';
import { useSite } from '@/context/site-context';
import { useBrandText, useSiteSettings } from '@/hooks/use-site-settings';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { LayoutDashboard, LogIn } from 'lucide-react';
import { useState } from 'react';

export function SiteHeader() {
  const { t, locale, toggleLocale } = useSite();
  const { brandName, brandSub } = useBrandText();
  const { show_teachers_page: showTeachersPage, hide_instructor_names: hideInstructorNames } = useSiteSettings();
  const { url, props } = usePage<SharedData>();
  const { auth } = props;
  const canAccessDashboard = Boolean(auth.user && (auth.roles?.length ?? 0) > 0);
  const [open, setOpen] = useState(false);

  const links = [
    { href: '/about', label: t.nav.about },
    { href: '/departments', label: locale === 'ar' ? 'الأقسام والبرامج' : 'Departments' },
    { href: '/events', label: locale === 'ar' ? 'الفعاليات' : 'Events' },
    { href: '/library', label: locale === 'ar' ? 'المكتبة' : 'Library' },
    ...(showTeachersPage && !hideInstructorNames ? [{ href: '/teachers', label: locale === 'ar' ? 'هيئة التدريس' : 'Faculty' }] : []),
    { href: '/blog-posts', label: locale === 'ar' ? 'الأخبار' : 'News' },
    { href: '/contact', label: t.nav.contact },
  ];

  const isActive = (href: string) => url === href || url.startsWith(`${href}/`);

  return (
    <>
      <a
        href="#main-content"
        className="bg-coral absolute start-4 -top-[100px] z-[60] px-[14px] py-[8px] text-[12px] font-bold text-white transition-[top] duration-200 focus:top-[10px]"
      >
        {locale === 'ar' ? 'تخطى إلى المحتوى' : 'Skip to content'}
      </a>
      <header className="border-ink/10 text-ink sticky top-0 z-30 border-b bg-white/95 backdrop-blur-md">
        <div className="site-container site-lg:h-[90px] flex h-[76px] items-center justify-between gap-[30px]">
          <Link href="/" className="flex min-w-0 items-center gap-3" aria-label={brandName}>
            <BrandMark />
            <span className="leading-tight">
              <span className="block text-[14px] font-bold">{brandName}</span>
              {brandSub !== brandName ? (
                <span className="font-site-latin text-ink-muted block text-[9px] font-semibold tracking-[1px]">{brandSub}</span>
              ) : null}
            </span>
          </Link>

          <nav className="site-lg:flex hidden items-center gap-[28px]" aria-label={locale === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'}>
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? 'page' : undefined}
                className={cn(
                  'site-nav-link hover:text-coral text-[13px] font-medium transition-colors duration-200',
                  isActive(item.href) ? 'text-ink font-semibold' : 'text-ink/85',
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-[10px]">
            <Link
              href="/student/register"
              className="bg-coral hover:bg-coral-hover rounded-site-button site-md:inline-flex hidden items-center px-[18px] py-[9px] text-[12.5px] font-semibold text-white shadow-[0_4px_14px_rgb(29_91_214/0.28)] transition-[background-color,box-shadow,transform] hover:-translate-y-[1px] hover:shadow-[0_6px_18px_rgb(29_91_214/0.36)]"
            >
              {locale === 'ar' ? 'قدّم الآن' : 'Apply Now'}
            </Link>

            <button
              type="button"
              onClick={toggleLocale}
              className="font-site-latin border-line text-ink hover:border-line-strong hover:bg-cream/60 focus-visible:outline-coral rounded-[10px] border px-[11px] py-[7px] text-[11px] font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2"
              aria-label={locale === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
            >
              {locale === 'ar' ? 'EN' : 'AR'}
            </button>

            {canAccessDashboard ? (
              <Link
                href="/dashboard"
                className="border-line hover:border-coral hover:text-coral site-md:flex text-ink hidden size-9 items-center justify-center rounded-[10px] border transition-colors"
                aria-label={t.nav.dashboard}
              >
                <LayoutDashboard className="size-[17px]" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                href="/login"
                className="border-line hover:border-coral hover:text-coral site-md:flex text-ink hidden size-9 items-center justify-center rounded-[10px] border transition-colors"
                aria-label={t.nav.login}
              >
                <LogIn className="size-[17px]" aria-hidden="true" />
              </Link>
            )}

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-panel"
              className="site-lg:hidden flex flex-col justify-center gap-[10px] py-2"
              aria-label={open ? (locale === 'ar' ? 'إغلاق القائمة' : 'Close menu') : locale === 'ar' ? 'فتح القائمة' : 'Open menu'}
            >
              <span
                className="bg-ink block h-[2px] w-6 transition-transform duration-300"
                style={open ? { transform: 'translateY(6px) rotate(45deg)' } : undefined}
              />
              <span
                className="bg-ink block h-[2px] w-6 transition-transform duration-300"
                style={open ? { transform: 'translateY(-6px) rotate(-45deg)' } : undefined}
              />
            </button>
          </div>
        </div>

        <div
          id="mobile-panel"
          inert={!open}
          className={cn(
            'site-lg:hidden overflow-hidden bg-white transition-[max-height,padding] duration-300',
            open ? 'max-h-[480px] py-[12px] pb-[18px]' : 'max-h-0 py-0',
          )}
        >
          <nav className="px-5" aria-label={locale === 'ar' ? 'قائمة الجوال' : 'Mobile menu'}>
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(item.href) ? 'page' : undefined}
                className={cn(
                  'border-ink/10 hover:text-coral block border-b px-[2px] py-[13px] text-[13px] transition-colors',
                  isActive(item.href) ? 'text-coral' : 'text-ink',
                )}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-[14px] flex items-center gap-3">
              <Link
                href="/student/register"
                onClick={() => setOpen(false)}
                className="bg-coral hover:bg-coral-hover rounded-site-button inline-flex flex-1 items-center justify-center px-4 py-[10px] text-[12px] font-bold text-white transition-colors"
              >
                {locale === 'ar' ? 'قدّم الآن' : 'Apply Now'}
              </Link>
              <Link
                href={canAccessDashboard ? '/dashboard' : '/login'}
                onClick={() => setOpen(false)}
                className="rounded-site-button border-ink/20 text-ink hover:border-coral hover:text-coral flex size-[38px] items-center justify-center border transition-colors"
                aria-label={canAccessDashboard ? t.nav.dashboard : t.nav.login}
              >
                {canAccessDashboard ? <LayoutDashboard className="size-4" aria-hidden="true" /> : <LogIn className="size-4" aria-hidden="true" />}
              </Link>
            </div>
          </nav>
        </div>
      </header>
    </>
  );
}
