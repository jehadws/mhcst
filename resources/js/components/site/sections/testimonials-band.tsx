import { InnerSection } from '@/components/site/primitives/inner-section';
import { Reveal } from '@/components/site/primitives/reveal';
import { useSite } from '@/context/site-context';
import { testimonials as defaultTestimonials, type Locale } from '@/data/i18n';

export interface TestimonialItem {
  name: string | Record<Locale, string>;
  quote: string | Record<Locale, string>;
  role?: Record<Locale, string>;
  role_title?: string;
  company?: string;
}

export function TestimonialsBand({ items }: { items?: TestimonialItem[] }) {
  const { t, tr } = useSite();
  const list: TestimonialItem[] = items && items.length > 0 ? items : defaultTestimonials;

  if (list.length === 0) return null;

  return (
    <InnerSection
      tone="paper"
      kicker={t.testimonials.title}
      title={t.testimonials.title}
      accent={t.testimonials.titleAccent}
      lead={t.testimonials.subtitle}
    >
      <div className="site-md:grid-cols-2 mt-2 grid gap-4">
        {list.slice(0, 4).map((item, index) => {
          const name = typeof item.name === 'string' ? item.name : tr(item.name);
          const role = item.role_title || item.company || (item.role ? tr(item.role) : '');
          const quote = typeof item.quote === 'string' ? item.quote : tr(item.quote);

          return (
            <Reveal key={index} delay={index % 2 === 1 ? 'delay' : 'none'} className="h-full">
              <figure className="site-card m-0 flex h-full flex-col p-7">
                <span className="font-site-latin text-gold/75 text-[42px] leading-[0.65] font-extrabold" aria-hidden="true">
                  &ldquo;
                </span>
                <blockquote className="text-ink m-0 mt-4 text-[15.5px] leading-[1.95] font-medium">{quote}</blockquote>
                <figcaption className="border-line mt-auto flex items-center gap-3 border-t pt-5">
                  <span className="bg-ink grid size-[40px] shrink-0 place-items-center rounded-full text-[13px] font-bold text-white">
                    {name.trim().charAt(0)}
                  </span>
                  <span className="min-w-0">
                    <span className="text-ink block text-[13.5px] font-semibold">{name}</span>
                    {role ? <span className="text-ink-muted mt-0.5 block text-[11.5px]">{role}</span> : null}
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          );
        })}
      </div>
    </InnerSection>
  );
}
