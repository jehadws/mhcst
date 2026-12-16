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
    <section className={cn('bg-ink site-md:pb-[80px] site-md:pt-[85px] relative overflow-hidden pt-[60px] pb-[70px] text-white', className)}>
      <span className="inner-ornament" aria-hidden="true" />

      <div className="site-container relative z-10 flex flex-wrap items-end justify-between gap-x-[60px] gap-y-[30px] max-[760px]:gap-y-[26px]">
        <div className="max-w-[780px] min-w-0">
          <span className="font-site-latin text-eyebrow-light flex items-center gap-[10px] text-[10px] font-bold tracking-[0.1em]">
            <span className="bg-coral inline-block size-[7px] rounded-full" aria-hidden="true" />
            <span>{eyebrow}</span>
          </span>

          <h1 className="m-[22px_0_18px] text-[clamp(2.9rem,7vw,5.75rem)] leading-[1.13] font-semibold tracking-[-0.07em]">
            {title} {accent ? <span className="text-coral">{accent}</span> : null}
          </h1>

          {intro ? <p className="site-md:text-[16px] m-0 max-w-[560px] text-[15px] leading-[2] text-white/[0.68]">{intro}</p> : null}

          {aside ? <div className="mt-[30px]">{aside}</div> : null}
        </div>

        {index ? (
          <span
            className="font-site-latin text-end text-[11px] leading-[2] font-semibold tracking-[0.18em] whitespace-nowrap text-white/35"
            dir="ltr"
            aria-hidden="true"
          >
            MHCST
            <br />
            <span className="text-coral text-[26px]">/{index}</span>
          </span>
        ) : null}
      </div>
    </section>
  );
}
