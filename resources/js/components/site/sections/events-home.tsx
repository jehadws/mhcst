import { Reveal } from '@/components/site/primitives/reveal';
import { SectionTag } from '@/components/site/primitives/section-tag';
import { TextLink } from '@/components/site/primitives/text-link';
import { useSite } from '@/context/site-context';
import { CalendarDays, MapPin } from 'lucide-react';

export interface PublicEventItem {
  id: number;
  title: string;
  type: string;
  description?: string | null;
  location?: string | null;
  starts_at: string;
  ends_at?: string | null;
  department?: { id: number; name: string; name_en?: string | null } | null;
}

const eventTypeLabels: Record<string, { ar: string; en: string }> = {
  competition: { ar: 'مسابقة', en: 'Competition' },
  workshop: { ar: 'ورشة عمل', en: 'Workshop' },
  seminar: { ar: 'ندوة', en: 'Seminar' },
  trip: { ar: 'رحلة علمية', en: 'Field Trip' },
  other: { ar: 'فعالية', en: 'Event' },
};

export function EventsHome({ activities = [] }: { activities?: PublicEventItem[] }) {
  const { locale } = useSite();
  const isAr = locale === 'ar';

  if (activities.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="events-home-heading" className="bg-paper border-line site-md:py-[110px] border-t py-[75px]">
      <div className="site-container">
        <Reveal>
          <div className="mb-[50px] flex flex-wrap items-end justify-between gap-6">
            <div>
              <SectionTag index="05" label={isAr ? 'الفعاليات والتقويم' : 'Events & Calendar'} />
              <h2
                id="events-home-heading"
                className="text-site-h2 text-ink m-0 mt-[18px] leading-[1.28] font-semibold ltr:tracking-[-0.04em] rtl:tracking-normal"
              >
                {isAr ? 'الفعاليات ' : 'Upcoming '}
                <span className="text-teal-dark">{isAr ? 'القادمة' : 'events'}</span>
              </h2>
            </div>
            <TextLink href="/events">{isAr ? 'كل الفعاليات والتقويم' : 'All events & calendar'}</TextLink>
          </div>
        </Reveal>

        <div className="site-md:grid-cols-2 grid gap-4">
          {activities.map((activity, index) => {
            const typeLabel = eventTypeLabels[activity.type]?.[isAr ? 'ar' : 'en'] ?? activity.type;
            const deptName = activity.department ? (isAr ? activity.department.name : activity.department.name_en || activity.department.name) : null;

            return (
              <Reveal key={activity.id} delay={index % 2 === 1 ? 'delay' : 'none'}>
                <article className="site-card site-card-interactive flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="bg-coral/10 text-coral rounded-full px-3 py-1 font-semibold">{typeLabel}</span>
                      <span className="font-site-latin text-ink-muted inline-flex items-center gap-1.5 tabular-nums" dir="ltr">
                        <CalendarDays className="size-3.5" aria-hidden="true" />
                        {activity.starts_at.slice(0, 10)}
                      </span>
                    </div>
                    <h3 className="text-ink m-0 mt-4 text-[18px] leading-[1.55] font-semibold ltr:tracking-[-0.02em] rtl:tracking-normal">
                      {activity.title}
                    </h3>
                    {activity.description ? (
                      <p className="text-ink-muted m-0 mt-2 line-clamp-2 text-[13.5px] leading-[1.9]">{activity.description}</p>
                    ) : null}
                  </div>
                  {(activity.location || deptName) && (
                    <div className="border-line text-ink-muted mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-3 text-[11px]">
                      {activity.location ? (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="text-teal size-3.5" aria-hidden="true" />
                          {activity.location}
                        </span>
                      ) : null}
                      {deptName ? <span className="text-teal-dark font-semibold">{deptName}</span> : null}
                    </div>
                  )}
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
