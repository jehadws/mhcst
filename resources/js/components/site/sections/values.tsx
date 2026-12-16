import { Reveal } from '@/components/site/primitives/reveal';
import { SectionHead } from '@/components/site/primitives/section-head';
import { useSite } from '@/context/site-context';

const SYMBOLS = ['◎', '↗', '✦', '❖'];

export function Values() {
  const { t } = useSite();
  const wy = t.whyUs;

  return (
    <section aria-labelledby="values-heading" className="bg-paper site-md:py-[120px] py-[80px]">
      <div className="site-container">
        <Reveal>
          <SectionHead
            index="05"
            label={wy.groupTitle}
            title={
              <span id="values-heading">
                {wy.titlePrefix} <span className="text-teal-dark">{wy.titleAccent}</span>
              </span>
            }
          />
        </Reveal>

        <div className="site-md:grid-cols-2 site-lg:grid-cols-4 grid gap-[24px]">
          {wy.items.map((item, index) => (
            <Reveal key={item.title} delay={index === 1 ? 'delay' : index === 2 ? 'delay-2' : 'none'} className="h-full">
              <article className="border-line hover:border-teal/40 h-full border bg-white p-[26px] transition-colors duration-300">
                <div className="flex items-center justify-between">
                  <span className="font-site-latin text-coral text-[11px] font-bold tracking-[0.1em]">{String(index + 1).padStart(2, '0')}</span>
                  <span aria-hidden="true" className="text-teal text-[18px]">
                    {SYMBOLS[index % SYMBOLS.length]}
                  </span>
                </div>
                <h3 className="text-ink m-0 mt-[34px] text-[17px] leading-[1.5] font-semibold">{item.title}</h3>
                <p className="text-ink-muted m-0 mt-3 text-[13px] leading-[2]">{item.description}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
