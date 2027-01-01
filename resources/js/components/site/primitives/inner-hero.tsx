import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface InnerHeroProps {
  /** Two-digit page number shown in the decorative MHCST / NN index. Omit to hide the index. */
  index?: string;
  eyebrow: ReactNode;
  title: ReactNode;
  /** Trailing part of the heading, set in coral. */
  accent?: ReactNode;
  intro?: ReactNode;
  aside?: ReactNode;
  className?: string;
}

export function InnerHero({ index, eyebrow, title, accent, intro, aside, className }: InnerHeroProps) {
  return (
    <section
      className={cn(
        'bg-ink inner-hero-surface site-md:pb-[84px] site-md:pt-[88px] relative overflow-hidden pt-[62px] pb-[72px] text-white',
        className,
      )}
    >
      <span className="inner-ornament" aria-hidden="true" />

      <div className="site-container relative z-10 flex flex-wrap items-end justify-between gap-x-[60px] gap-y-[30px] max-[760px]:gap-y-[26px]">
        <div className="max-w-[780px] min-w-0">
          <span className="text-eyebrow-light ltr:font-site-latin inline-flex items-center gap-[9px] rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-semibold backdrop-blur-xs ltr:tracking-[0.1em] ltr:uppercase rtl:tracking-normal">
            <span className="bg-gold-light inline-block size-[6px] rounded-full" aria-hidden="true" />
            <span>{eyebrow}</span>
          </span>

          <h1 className="m-[22px_0_18px] text-[clamp(2.6rem,6.5vw,5rem)] leading-[1.22] font-semibold ltr:leading-[1.12] ltr:tracking-[-0.04em] rtl:tracking-normal">
            {title} {accent ? <span className="text-coral">{accent}</span> : null}
          </h1>

          {intro ? <p className="site-md:text-[16px] m-0 max-w-[560px] text-[15px] leading-[1.95] text-white/[0.72]">{intro}</p> : null}

          {aside ? <div className="mt-[30px]">{aside}</div> : null}
        </div>

        {index ? (
          <span
            className="font-site-latin text-end text-[11px] leading-[1.9] font-semibold tracking-[0.18em] whitespace-nowrap text-white/35 tabular-nums"
            dir="ltr"
            aria-hidden="true"
          >
            MHCST
            <br />
            <span className="text-gold-light text-[26px] tracking-normal">/{index}</span>
          </span>
        ) : null}
      </div>
    </section>
  );
}
