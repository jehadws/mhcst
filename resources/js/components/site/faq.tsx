import { SectionHeader } from '@/components/site/section-header';
import { useSite } from '@/context/site-context';
import { faqs as defaultFaqs, type Locale } from '@/data/i18n';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

export interface FaqItem {
  question?: string;
  answer?: string;
  q?: Record<Locale, string>;
  a?: Record<Locale, string>;
}

export function Faq({ items }: { items?: FaqItem[] }) {
  const { t, tr } = useSite();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const list: FaqItem[] = items && items.length > 0 ? items : defaultFaqs;

  return (
    <section id="faq" className="bg-secondary scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <SectionHeader label={t.faq.title} title={t.faq.subtitle} />

        <div className="mt-10 space-y-2">
          {list.map((item, idx) => {
            const question = item.question || (item.q ? tr(item.q) : '');
            const answer = item.answer || (item.a ? tr(item.a) : '');
            const isOpen = openIdx === idx;

            return (
              <div
                key={idx}
                className={cn(
                  'overflow-hidden rounded-xl border transition-colors',
                  isOpen ? 'border-primary/30 bg-card' : 'border-border/80 bg-card/60',
                )}
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="text-foreground flex w-full items-center justify-between gap-4 p-5 text-start text-base font-semibold focus:outline-none sm:text-lg"
                >
                  <span>{question}</span>
                  <ChevronDown
                    className={cn('text-muted-foreground size-5 shrink-0 transition-transform duration-200', isOpen && 'text-primary rotate-180')}
                  />
                </button>

                {isOpen && (
                  <div className="border-border/60 text-muted-foreground border-t px-5 pt-3 pb-5 text-sm leading-relaxed">
                    <p>{answer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
