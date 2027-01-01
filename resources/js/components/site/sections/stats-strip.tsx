import { useSite } from '@/context/site-context';

interface Stats {
  students_count?: number;
  teachers_count?: number;
  departments_count?: number;
  programs_count?: number;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function StatsStrip({ stats }: { stats?: Stats }) {
  const { t, locale } = useSite();
  const isAr = locale === 'ar';

  const items = [
    { value: `+${pad(stats?.teachers_count ?? 0)}`, label: t.statsBar.instructors },
    { value: pad(stats?.departments_count ?? 0), label: t.statsBar.departments },
    { value: pad(stats?.programs_count ?? 0), label: isAr ? 'البرامج الأكاديمية' : 'Academic programs' },
    { value: `+${pad(stats?.students_count ?? 0)}`, label: t.statsBar.graduates },
    { value: t.hero.foundedYear, label: t.statsBar.founded },
  ];

  return (
    <section aria-label={t.statsBar.founded} className="bg-paper py-6">
      <div className="site-container">
        <div className="site-card site-md:grid-cols-5 divide-line site-md:divide-y-0 grid grid-cols-2 divide-y overflow-hidden site-md:divide-x rtl:divide-x-reverse">
          {items.map((item) => (
            <div key={item.label} className="site-md:px-6 flex min-h-[116px] flex-col justify-center px-5 py-6">
              <strong className="font-site-latin text-ink block text-[30px] leading-none font-bold tabular-nums ltr:tracking-[-0.03em] rtl:tracking-normal">
                <span dir="ltr">{item.value}</span>
              </strong>
              <span className="text-ink-muted mt-2.5 block text-[12.5px] font-medium">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
