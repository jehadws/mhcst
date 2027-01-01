import { Reveal } from '@/components/site/primitives/reveal';
import { SectionHead } from '@/components/site/primitives/section-head';
import { useSite } from '@/context/site-context';
import { Award, Compass, Layers, Users } from 'lucide-react';

const ICONS = [Layers, Users, Award, Compass];

export function Values() {
  const { t } = useSite();
  const wy = t.whyUs;

  return (
    <section aria-labelledby="values-heading" className="bg-paper site-md:py-[115px] py-[80px]">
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

        <div className="site-md:grid-cols-2 site-lg:grid-cols-4 grid gap-[20px]">
          {wy.items.map((item, index) => {
            const Icon = ICONS[index % ICONS.length];
            return (
              <Reveal key={item.title} delay={index === 1 ? 'delay' : index === 2 ? 'delay-2' : 'none'} className="h-full">
                <article className="site-card site-card-interactive h-full p-[26px]">
                  <div className="flex items-center justify-between">
                    <span className="bg-teal/10 text-teal-dark grid size-10 place-items-center rounded-xl">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-site-latin text-coral/80 text-[11px] font-bold tabular-nums" dir="ltr">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="text-ink m-0 mt-7 text-[17px] leading-[1.5] font-semibold">{item.title}</h3>
                  <p className="text-ink-muted m-0 mt-2.5 text-[13.5px] leading-[1.9]">{item.description}</p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
