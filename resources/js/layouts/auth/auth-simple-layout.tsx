import { BrandMark } from '@/components/site/primitives/brand-mark';
import { useSite } from '@/context/site-context';
import { useBrandText } from '@/hooks/use-site-settings';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface AuthLayoutProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
}

export default function AuthSimpleLayout({ children, title, description }: AuthLayoutProps) {
  const { t, locale, isRTL, toggleLocale } = useSite();
  const { brandName, brandSub } = useBrandText();
  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  return (
    <div className={cn('bg-cream text-ink flex min-h-svh flex-col', locale === 'ar' ? 'font-site' : 'font-site-latin')}>
      <header className="bg-ink">
        <div className="site-container flex min-h-[76px] flex-wrap items-center justify-between gap-4 py-[14px]">
          <Link href="/" className="flex min-w-0 items-center gap-3" aria-label={brandName}>
            <BrandMark />
            <span className="leading-tight">
              <span className="block text-[14px] font-bold">{brandName}</span>
              {brandSub !== brandName ? (
                <span className="font-site-latin block text-[9px] font-semibold tracking-[1px] text-white/[0.64]">{brandSub}</span>
              ) : null}
            </span>
          </Link>

          <div className="flex items-center gap-5">
            <Link href="/" className="inline-flex items-center gap-2 text-[12px] font-bold text-white/76 transition-colors hover:text-white">
              <BackArrow className="size-4" aria-hidden="true" />
              {t.nav.home}
            </Link>
            <button
              type="button"
              onClick={toggleLocale}
              className="font-site-latin hover:border-coral hover:text-coral border border-white/38 px-[12px] py-[7px] text-[11px] font-bold text-white/82 transition-colors"
            >
              {locale === 'ar' ? 'EN' : 'ع'}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="site-md:px-6 site-md:py-[90px] flex flex-1 items-center justify-center px-4 py-[60px]">
        <div className="site-md:p-[34px] w-full max-w-[520px] bg-white p-[26px]">
          {(title || description) && (
            <div className="mb-8">
              {title && <h1 className="m-0 mb-3 text-[25px] font-semibold tracking-[-0.04em]">{title}</h1>}
              {description && <p className="text-ink-muted m-0 text-[13px] leading-[1.9]">{description}</p>}
            </div>
          )}
          {children}
        </div>
      </main>

      <footer className="border-line border-t">
        <div className="site-container text-ink-muted site-md:flex-row flex flex-col-reverse items-center justify-between gap-3 py-[18px] text-[11px]">
          <p className="m-0">
            © {new Date().getFullYear()} {brandName} — {t.auth.footerRights}
          </p>
          <nav className="flex items-center gap-6" aria-label={t.auth.footerLinks}>
            <Link href={route('privacy-policy')} className="hover:text-ink transition-colors">
              {t.auth.privacy}
            </Link>
            <Link href={route('terms-of-use')} className="hover:text-ink transition-colors">
              {t.auth.terms}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
