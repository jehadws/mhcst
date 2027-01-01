import { buttonVariants } from '@/components/site/primitives/button';
import { useSite } from '@/context/site-context';
import { useBrandText } from '@/hooks/use-site-settings';
import { cn } from '@/lib/utils';
import type { Banner } from '@/types';
import { Link } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, ArrowUpLeft, ArrowUpRight } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Department } from './programs';

const AUTOPLAY_MS = 6000;
const SWIPE_THRESHOLD_PX = 40;
const DRAG_INTENT_PX = 8;

const resolveImage = (image: string) => (image.startsWith('http') ? image : image.startsWith('/') ? image : `/storage/${image}`);

interface HeroSlide {
  key: string;
  image: string;
  title: React.ReactNode;
  subtitle?: string;
  ctaText?: string;
  ctaLink?: string;
  staticCta?: boolean;
  alt: string;
}

export function HeroSection({ banners = [], departments = [] }: { banners?: Banner[]; departments?: Department[] }) {
  const { t, locale, isRTL } = useSite();
  const { brandName } = useBrandText();

  const slides: HeroSlide[] = useMemo(() => {
    const cmsSlides: HeroSlide[] = banners.map((banner) => {
      const title = locale === 'ar' && banner.title_ar ? banner.title_ar : banner.title;

      return {
        key: `banner-${banner.id}`,
        image: resolveImage(banner.image),
        title: title || t.hero.imageAlt,
        subtitle: (locale === 'ar' && banner.subtitle_ar ? banner.subtitle_ar : banner.subtitle) || '',
        ctaText: (locale === 'ar' && banner.cta_text_ar ? banner.cta_text_ar : banner.cta_text) || '',
        ctaLink: banner.cta_link || '',
        alt: title || t.hero.imageAlt,
      };
    });

    if (cmsSlides.length > 0) {
      return cmsSlides;
    }

    return [
      {
        key: 'static',
        image: '/images/campus-hero.webp',
        title: `${t.hero.titleLine1} — ${t.hero.titleLine2}`,
        staticCta: true,
        alt: t.hero.imageAlt,
      },
    ];
  }, [banners, locale, t]);

  const count = slides.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovering, setIsHovering] = useState(false);
  const [isPageHidden, setIsPageHidden] = useState(false);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const isDragIntent = useRef(false);
  const suppressClick = useRef(false);

  const prefersReducedMotion = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  const goTo = useCallback((index: number) => setActiveIndex(((index % count) + count) % count), [count]);

  useEffect(() => {
    setActiveIndex(0);
  }, [count]);

  useEffect(() => {
    const handleVisibility = () => setIsPageHidden(document.hidden);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  const autoplayEnabled = count > 1 && !isHovering && !isPageHidden && !prefersReducedMotion;

  useEffect(() => {
    if (!autoplayEnabled) return;

    const id = window.setInterval(() => setActiveIndex((current) => (current + 1) % count), AUTOPLAY_MS);

    return () => window.clearInterval(id);
  }, [autoplayEnabled, count]);

  const prev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);
  const next = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (count <= 1) return;

      if (e.key === 'ArrowLeft') {
        if (isRTL) {
          next();
        } else {
          prev();
        }
      } else if (e.key === 'ArrowRight') {
        if (isRTL) {
          prev();
        } else {
          next();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [count, isRTL, next, prev]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (count <= 1 || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;

    dragStart.current = { x: e.clientX, y: e.clientY };
    isDragIntent.current = false;
    suppressClick.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const start = dragStart.current;

    if (!start || isDragIntent.current) return;

    if (Math.abs(e.clientX - start.x) < DRAG_INTENT_PX && Math.abs(e.clientY - start.y) < DRAG_INTENT_PX) return;

    isDragIntent.current = true;

    // Unlike touches, mouse pointers are not implicitly captured, so claim the
    // drag to keep receiving moves once the cursor leaves the hero.
    if (e.pointerType === 'mouse') {
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const start = dragStart.current;

    dragStart.current = null;
    suppressClick.current = isDragIntent.current;
    isDragIntent.current = false;

    if (!start || count <= 1) return;

    const delta = e.clientX - start.x;

    if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return;

    // In RTL the slides flow right-to-left, so a swipe right moves forward.
    if (isRTL ? delta > 0 : delta < 0) {
      next();
    } else {
      prev();
    }
  };

  const handlePointerCancel = () => {
    dragStart.current = null;
    isDragIntent.current = false;
  };

  // A swipe that ends on top of a CTA link or slide dot must not count as a click.
  const handleDraggedClick = (e: React.MouseEvent) => {
    if (!suppressClick.current) return;

    e.preventDefault();
    e.stopPropagation();
    suppressClick.current = false;
  };

  const active = slides[activeIndex];
  const Corner = isRTL ? ArrowUpLeft : ArrowUpRight;
  const Previous = isRTL ? ArrowRight : ArrowLeft;
  const Next = isRTL ? ArrowLeft : ArrowRight;
  const ctaLink = active.staticCta ? '/departments' : active.ctaLink;
  const ctaText = active.staticCta ? (locale === 'ar' ? 'استكشف التخصصات' : 'Explore programs') : active.ctaText;
  const arrowClass = 'hover:bg-white/15 grid size-11 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-coral';

  return (
    <section aria-label={brandName} className="bg-paper flex flex-col">
      <div
        className="bg-ink site-lg:min-h-[520px] site-lg:h-[calc(100svh-260px)] relative min-h-[440px] touch-pan-y overflow-hidden text-white"
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onClickCapture={handleDraggedClick}
      >
        {slides.map((slide, index) => (
          <img
            key={slide.key}
            src={slide.image}
            alt={index === activeIndex ? slide.alt : ''}
            aria-hidden={index !== activeIndex}
            loading={index === 0 ? 'eager' : 'lazy'}
            fetchPriority={index === 0 ? 'high' : undefined}
            decoding="async"
            draggable={false}
            className={cn(
              'absolute inset-0 size-full object-cover object-center transition-opacity duration-700 motion-reduce:transition-none',
              index === activeIndex ? 'opacity-100' : 'opacity-0',
            )}
          />
        ))}
        <div className="from-ink/90 to-ink/25 absolute inset-0 bg-gradient-to-t" aria-hidden="true" />
        <div className="from-ink/70 absolute inset-0 to-transparent to-70% ltr:bg-gradient-to-r rtl:bg-gradient-to-l" aria-hidden="true" />

        <div className="site-container site-lg:pb-[110px] relative flex h-full flex-col justify-end gap-6 pb-[60px]">
          <div className="flex max-w-[620px] flex-col items-start gap-6">
            <h1 className="site-lg:text-[42px] text-[28px] leading-[1.55] font-medium text-balance">{active.title}</h1>
            {active.subtitle && <p className="site-lg:text-[17px] line-clamp-2 text-[14px] leading-[1.8] text-white/85">{active.subtitle}</p>}
            {ctaLink && ctaText && (
              <Link href={ctaLink} className={cn(buttonVariants({ variant: 'accent' }))}>
                {ctaText}
              </Link>
            )}
          </div>

          {count > 1 && (
            <div className="site-md:absolute site-md:end-0 site-lg:bottom-[60px] site-md:bottom-[60px] flex flex-col gap-3 px-[inherit]">
              <div className="flex items-center justify-between gap-4">
                <span dir="ltr" className="text-2xl font-bold">
                  {String(activeIndex + 1).padStart(2, '0')}
                  <span className="text-sm font-normal"> / {String(count).padStart(2, '0')}</span>
                </span>
                <div className="flex">
                  <button type="button" onClick={prev} aria-label={t.hero.slider.prev} className={arrowClass}>
                    <Previous className="size-5" aria-hidden="true" />
                  </button>
                  <button type="button" onClick={next} aria-label={t.hero.slider.next} className={arrowClass}>
                    <Next className="size-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

            </div>
          )}
        </div>
      </div>

      {departments.length > 0 && (
        <div className="site-container relative z-10 -mt-[42px] shrink-0">
          <div className="border-line site-lg:grid-cols-4 grid grid-cols-2 overflow-hidden rounded-[20px] border bg-white shadow-[var(--shadow-float)] divide-line divide-x divide-y site-lg:divide-y-0 rtl:divide-x-reverse">
            {departments.map((department) => (
              <Link
                key={department.id}
                href={`/departments/${department.slug || department.id}`}
                className="group site-lg:min-h-[142px] hover:bg-coral flex min-h-[126px] flex-col justify-between gap-4 bg-white p-[22px] transition-colors duration-300"
              >
                <span className="bg-coral/10 text-coral group-hover:bg-white/20 group-hover:text-white grid size-9 place-items-center rounded-xl transition-colors duration-300">
                  <Corner className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5" aria-hidden="true" />
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-ink site-lg:text-[17px] text-[14px] leading-[1.5] font-semibold transition-colors duration-300 group-hover:text-white">
                    {locale === 'en' && department.name_en ? department.name_en : department.name}
                  </span>
                  {department.programs && department.programs.length > 1 && (
                    <span className="text-ink-muted site-md:block hidden text-[11.5px] leading-[1.7] transition-colors duration-300 group-hover:text-white/85">
                      {department.programs
                        .map((program) => (locale === 'en' && program.name_en ? program.name_en : program.name.replace(/^شعبة /, '')))
                        .join(' · ')}
                    </span>
                  )}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
