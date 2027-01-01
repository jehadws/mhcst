import { buttonVariants } from '@/components/site/primitives/button';
import { Reveal } from '@/components/site/primitives/reveal';
import { SectionTag } from '@/components/site/primitives/section-tag';
import { useSite } from '@/context/site-context';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';

export function CampusSplit() {
  const { t } = useSite();

  return (
    <section aria-labelledby="campus-heading" className="bg-ink inner-hero-surface site-md:py-[115px] py-[80px] text-white">
      <div className="site-container site-lg:grid-cols-2 site-lg:gap-[72px] grid items-center gap-[38px]">
        <Reveal>
          <SectionTag index="03" label={t.campus.label} light />
          <h2
            id="campus-heading"
            className="text-site-h2 m-0 mt-[18px] leading-[1.28] font-semibold ltr:tracking-[-0.04em] rtl:tracking-normal"
          >
            {t.campus.title} <span className="text-coral">{t.campus.titleAccent}</span>
          </h2>
          <p className="site-md:text-[16px] mt-[22px] max-w-[510px] text-[15px] leading-[2] text-white/[0.72]">{t.campus.description}</p>
          <Link href="/about" className={cn(buttonVariants({ variant: 'outline-light' }), 'mt-[30px]')}>
            {t.campus.discover}
          </Link>
        </Reveal>

        <Reveal delay="delay">
          <div className="relative overflow-hidden rounded-[22px] border border-white/10 shadow-[0_24px_60px_rgb(0_0_0/0.35)]">
            <img
              src="/images/campus-life.webp"
              alt={t.campus.cards[2].name}
              loading="lazy"
              decoding="async"
              className="site-md:h-[420px] h-[300px] w-full object-cover"
            />
            <div className="absolute start-4 bottom-4 flex items-center gap-3 rounded-full border border-white/15 bg-black/45 px-4 py-2 backdrop-blur-md">
              <span className="font-site-latin text-mint text-[10px] font-bold tracking-[0.12em]">CAMPUS / 01</span>
              <span className="text-[11.5px] text-white/90">{t.campus.cards[2].name}</span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
