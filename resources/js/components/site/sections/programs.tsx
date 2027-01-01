import { Reveal } from '@/components/site/primitives/reveal';
import { SectionHead } from '@/components/site/primitives/section-head';
import { TextLink } from '@/components/site/primitives/text-link';
import { useSite } from '@/context/site-context';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';

export interface DepartmentProgram {
  id: number;
  name: string;
  name_en?: string | null;
  degree_title?: string;
  total_units?: number | null;
}

export interface Department {
  id: number;
  name: string;
  name_en?: string | null;
  slug?: string | null;
  description?: string;
  vision?: string | null;
  image?: string | null;
  programs?: DepartmentProgram[];
  students_count?: number;
  subjects_count?: number;
}

const GLYPHS = ['⌁', '△', '＋', '◈'];

const pad = (n: number) => String(n).padStart(2, '0');

interface ProgramsProps {
  departments?: Department[];
}

export function Programs({ departments = [] }: ProgramsProps) {
  const { t, locale } = useSite();
  const ds = t.departmentsSection;

  return (
    <section aria-labelledby="programs-heading" className="bg-paper site-md:py-[120px] py-[80px]">
      <div className="site-container">
        <Reveal>
          <SectionHead index="02" label={ds.label} title={<span id="programs-heading">{ds.title}</span>} lead={ds.description} />
        </Reveal>

        {departments.length === 0 ? (
          <div className="border-line border p-[40px] text-center">
            <h3 className="text-ink m-0 text-[17px] font-semibold">{ds.emptyTitle}</h3>
            <p className="text-ink-muted mt-2 text-[13px]">{ds.emptyBody}</p>
          </div>
        ) : (
          <div className="site-md:grid-cols-2 site-lg:grid-cols-2 grid gap-[24px]">
            {departments.map((dept, index) => {
              const featured = index === 0;
              const image = dept.image ? (dept.image.startsWith('http') ? dept.image : `/storage/${dept.image}`) : null;

              const href = `/departments/${dept.slug || dept.id}`;

              return (
                <Reveal key={dept.id} delay={index === 1 ? 'delay' : index === 2 ? 'delay-2' : 'none'} className="h-full">
                  <Link
                    href={href}
                    aria-label={`${locale === 'ar' ? 'عرض تفاصيل قسم' : 'View department'} ${dept.name}`}
                    className="group block h-full"
                  >
                    <article
                      className={cn(
                        'motion-safe:hover:shadow-[var(--shadow-card-hover)] flex h-full min-h-[390px] flex-col border p-[27px] pb-[22px] transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(.22,1,.36,1)] motion-safe:hover:-translate-y-[3px]',
                        featured ? 'border-ink bg-ink text-white shadow-[var(--shadow-card-subtle)]' : 'border-line text-ink hover:border-line-strong bg-white shadow-[var(--shadow-card-subtle)]',
                      )}
                    >
                    <div className="flex items-center justify-between">
                      <span
                        dir="ltr"
                        className={cn('font-site-latin text-[11px] font-bold tracking-[0.1em]', featured ? 'text-white/55' : 'text-ink-muted')}
                      >
                        {pad(index + 1)} / {pad(departments.length)}
                      </span>
                      <span aria-hidden="true" className={cn('text-[20px]', featured ? 'text-coral' : 'text-teal')}>
                        {GLYPHS[index % GLYPHS.length]}
                      </span>
                    </div>

                    {image ? (
                      <img
                        src={image}
                        alt={dept.name}
                        loading={index === 0 ? 'eager' : 'lazy'}
                        decoding="async"
                        className="mt-6 h-[150px] w-full rounded-ss-[26px] object-cover"
                      />
                    ) : null}

                    <h3
                      className={cn(
                        'mt-16 text-[25px] leading-[1.4] font-semibold ltr:tracking-[-0.03em] rtl:tracking-normal',
                        image && 'mt-6',
                      )}
                    >
                      {locale === 'ar' ? dept.name : dept.name_en || dept.name}
                    </h3>
                    <p className={cn('mt-3 text-[13px] leading-[2]', featured ? 'text-white/65' : 'text-ink-muted')}>
                      {dept.description ||
                        dept.vision ||
                        (locale === 'ar'
                          ? 'برنامج بكالوريوس تقني معتمد في بيئة تعليمية حديثة.'
                          : 'An accredited Technical B.Sc. program in a modern applied environment.')}
                    </p>

                    {dept.programs && dept.programs.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {dept.programs.map((prog) => (
                          <span
                            key={prog.id}
                            className={cn(
                              'border px-2 py-0.5 text-[10px] font-medium',
                              featured ? 'border-white/20 text-white/80' : 'border-line text-ink-muted',
                            )}
                          >
                            {locale === 'ar' ? prog.name : prog.name_en || prog.name}
                            {prog.total_units ? ` · ${prog.total_units}` : ''}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className={cn('mt-auto border-t pt-4', featured ? 'border-white/15' : 'border-line')}>
                      <div className="flex items-center justify-between">
                        <span className={cn('text-[10px]', featured ? 'text-white/55' : 'text-ink-muted')}>
                          {typeof dept.students_count === 'number'
                            ? `${dept.students_count} ${locale === 'ar' ? 'طالب' : 'students'} · ${dept.subjects_count ?? 0} ${locale === 'ar' ? 'مادة' : 'subjects'}`
                            : locale === 'ar'
                              ? 'قسم أكاديمي'
                              : 'Academic department'}
                        </span>
                        <span
                          aria-hidden="true"
                          className="bg-coral group-hover:bg-coral-hover flex size-[28px] items-center justify-center rounded-full text-[13px] text-white transition-colors"
                        >
                          ↗
                        </span>
                      </div>
                    </div>
                    </article>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        )}

        <div className="mt-[46px] text-center">
          <TextLink href="/departments">{ds.viewPrograms}</TextLink>
        </div>
      </div>
    </section>
  );
}
