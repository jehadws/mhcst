import { Reveal } from '@/components/site/primitives/reveal';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

type Tone = 'paper' | 'cream' | 'ink';

const toneClass: Record<Tone, string> = {
  paper: 'bg-paper text-ink',
  cream: 'bg-cream text-ink',
  ink: 'bg-ink text-white',
};

interface InnerSectionProps {
  kicker: ReactNode;
  title?: ReactNode;
  /** Trailing part of the heading, set in teal. */
  accent?: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
  tone?: 'paper' | 'cream';
  headingId?: string;
  className?: string;
}

export function InnerSection({ kicker, title, accent, lead, children, tone = 'paper', headingId, className }: InnerSectionProps) {
  return (
    <section id={headingId} className={cn(toneClass[tone], 'site-md:py-[110px] py-[75px]', className)}>
      <div className="site-container">
        <Reveal>
          <div className="site-lg:grid site-lg:grid-cols-[200px_1fr] site-lg:gap-[90px]">
            <div
              className={cn(
                'text-teal-dark ltr:font-site-latin site-lg:mb-0 site-lg:pt-2 mb-[28px] text-[11px] font-bold ltr:tracking-[0.13em] ltr:uppercase rtl:tracking-normal',
                !title && !lead && !children && 'hidden',
              )}
            >
              {kicker}
            </div>
            <div className="min-w-0">
              {title ? (
                <h2 className="m-0 mb-[25px] text-[clamp(2rem,4.6vw,3.1rem)] leading-[1.28] font-semibold ltr:leading-[1.18] ltr:tracking-[-0.04em] rtl:tracking-normal">
                  {title} {accent ? <span className="text-teal">{accent}</span> : null}
                </h2>
              ) : null}
              {lead ? <p className="text-ink-muted m-0 mb-7 max-w-[570px] text-[15px] leading-[2.05]">{lead}</p> : null}
              {children}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

interface ProseProps {
  children: ReactNode;
  className?: string;
}

/** Long-form body copy in the kit's reading rhythm. */
export function Prose({ children, className }: ProseProps) {
  return <div className={cn('text-ink-muted max-w-[680px] space-y-5 text-[15px] leading-[2.05]', className)}>{children}</div>;
}

/** ✓-marked list used for requirements and included items. */
export function CheckList({ items, className }: { items: ReactNode[]; className?: string }) {
  return (
    <ul className={cn('m-0 mt-[10px] max-w-[640px] list-none p-0', className)}>
      {items.map((item, i) => (
        <li key={i} className="border-line text-ink-muted relative flex items-start gap-3.5 border-b py-[16px] text-[14px] leading-[1.8]">
          <span
            className="font-site-latin bg-coral/12 text-coral mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold"
            aria-hidden="true"
          >
            ✓
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** Kit's admissions step rows: coral number, title, description. */
export function StepList({ items, className }: { items: { title: ReactNode; body?: ReactNode }[]; className?: string }) {
  return (
    <div className={cn('border-line border-t', className)}>
      {items.map((item, i) => (
        <div key={i} className="border-line site-md:grid-cols-[70px_1fr] site-md:gap-5 grid grid-cols-[54px_1fr] items-start gap-4 border-b py-[24px]">
          <span
            className="font-site-latin bg-coral/10 text-coral grid size-10 place-items-center rounded-xl text-[12px] font-bold tabular-nums"
            dir="ltr"
          >
            {String(i + 1).padStart(2, '0')}
          </span>
          <div className="min-w-0">
            <h3 className="m-0 mb-[6px] text-[19px] font-semibold ltr:tracking-[-0.02em] rtl:tracking-normal">{item.title}</h3>
            {item.body ? <p className="text-ink-muted m-0 text-[13px] leading-[1.9]">{item.body}</p> : null}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Hairline-ruled numbered rows: index, body, trailing affordance. */
export function NumberedRows({
  items,
  className,
}: {
  items: { index: number; title: ReactNode; body?: ReactNode; meta?: ReactNode; action?: ReactNode }[];
  className?: string;
}) {
  return (
    <div className={cn('border-line border-t', className)}>
      {items.map((item) => (
        <div
          key={item.index}
          className="border-line site-md:grid-cols-[90px_1fr_48px] site-md:gap-[25px] site-md:py-8 grid grid-cols-[45px_1fr_38px] items-start gap-[10px] border-b py-[26px]"
        >
          <span className="font-site-latin text-coral pt-1 text-[12px] font-bold tabular-nums" dir="ltr">
            {String(item.index).padStart(2, '0')}
          </span>
          <div className="min-w-0">
            <h3 className="site-md:text-[24px] m-0 mb-2 text-[19px] font-semibold ltr:tracking-[-0.02em] rtl:tracking-normal">{item.title}</h3>
            {item.body ? <p className="text-ink-muted site-md:text-[14px] m-0 mb-4 text-[12px] leading-[1.9]">{item.body}</p> : null}
            {item.meta}
          </div>
          <div className="flex justify-end">{item.action}</div>
        </div>
      ))}
    </div>
  );
}
