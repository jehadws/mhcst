import { buttonVariants } from '@/components/site/primitives/button';
import { Reveal } from '@/components/site/primitives/reveal';
import { SectionTag } from '@/components/site/primitives/section-tag';
import { useSite } from '@/context/site-context';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';

export function Admissions() {
  const { t } = useSite();
  const as = t.applicationSteps;

  return (
    <section aria-labelledby="admissions-heading" className="bg-cream site-md:py-[120px] py-[80px]">
      <div className="site-container site-lg:grid-cols-[0.9fr_1.1fr] site-lg:gap-[72px] grid gap-[38px]">
        <Reveal>
          <SectionTag index="04" label={as.label} />
          <h2
            id="admissions-heading"
            className="text-site-h2 text-ink m-0 mt-[18px] leading-[1.28] font-semibold ltr:tracking-[-0.04em] rtl:tracking-normal"
          >
            {as.title} <span className="text-teal-dark">{as.titleAccent}</span>
          </h2>
          <p className="text-ink-muted mt-[22px] max-w-[440px] text-[15px] leading-[2]">{as.description}</p>
          <Link href="/student/register" className={cn(buttonVariants({ variant: 'dark' }), 'mt-[30px]')}>
            {as.cta}
          </Link>
        </Reveal>

        <Reveal delay="delay">
          <ol className="m-0 list-none space-y-3 p-0">
            {as.steps.map((step, index) => (
              <li
                key={step.title}
                className="site-card site-card-interactive site-md:gap-6 flex items-start gap-4 p-6"
              >
                <span
                  className="font-site-latin bg-coral/12 text-coral grid size-10 shrink-0 place-items-center rounded-xl text-[12px] font-bold tabular-nums"
                  dir="ltr"
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-ink m-0 text-[17px] font-semibold">{step.title}</h3>
                  <p className="text-ink-muted m-0 mt-1.5 text-[13.5px] leading-[1.9]">{step.description}</p>
                </div>
                <span aria-hidden="true" className="text-coral/70 pt-1 text-[16px]">
                  ↗
                </span>
              </li>
            ))}
          </ol>
        </Reveal>
      </div>
    </section>
  );
}
