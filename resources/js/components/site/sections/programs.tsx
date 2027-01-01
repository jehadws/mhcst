import { Reveal } from '@/components/site/primitives/reveal';
import { SectionHead } from '@/components/site/primitives/section-head';
import { TextLink } from '@/components/site/primitives/text-link';
import { useSite } from '@/context/site-context';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { ArrowUpRight, BriefcaseBusiness, Cpu, Flame, ShieldCheck } from 'lucide-react';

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

const ICONS = [Cpu, ShieldCheck, Flame, BriefcaseBusiness];

const pad = (n: number) => String(n).padStart(2, '0');

interface ProgramsProps {
  departments?: Department[];
}

export function Programs({ departments = [] }: ProgramsProps) {
  const { t, locale } = useSite();
  const ds = t.departmentsSection;

  return (
    <section aria-labelledby="programs-heading" className="bg-paper site-md:py-[115px] py-[80px]">
      <div className="site-container">
        <Reveal>
          <SectionHead index="02" label={ds.label} title={<span id="programs-heading">{ds.title}</span>} lead={ds.description} />
        </Reveal>

        {departments.length === 0 ? (
          <div className="site-card p-[44px] text-center">
            <h3 className="text-ink m-0 text-[17px] font-semibold">{ds.emptyTitle}</h3>
            <p className="text-ink-muted mt-2 text-[13px]">{ds.emptyBody}</p>
          </div>
        ) : (
          <div className="site-md:grid-cols-2 grid gap-[24px]">
            {departments.map((dept, index) => {
              const featured = index === 0;
              const image = dept.image ? (dept.image.startsWith('http') ? dept.image : `/storage/${dept.image}`) : null;
              const Icon = ICONS[index % ICONS.length];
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
                        'motion-safe:hover:shadow-[var(--shadow-card-hover)] flex h-full min-h-[370px] flex-col rounded-[20px] border p-[28px] pb-[24px] transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(.22,1,.36,1)] motion-safe:hover:-translate-y-[3px]',
                        featured
                          ? 'border-ink bg-ink inner-hero-surface text-white shadow-[var(--shadow-card-subtle)]'
                          : 'border-line text-ink hover:border-line-strong bg-white shadow-[var(--shadow-card-subtle)]',
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          dir="ltr"
                          className={cn(
                            'font-site-latin rounded-full px-3 py-1 text-[11px] font-semibold tabular-nums',
                            featured ? 'bg-white/10 text-white/75' : 'bg-cream text-ink-muted',
                          )}
                        >
                          {pad(index + 1)} / {pad(departments.length)}
                        </span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            'grid size-11 place-items-center rounded-2xl',
                            featured ? 'bg-coral/20 text-coral' : 'bg-teal/10 text-teal-dark',
                          )}
                        >
                          <Icon className="size-5" />
                        </span>
                      </div>

                      {image ? (
                        <div className="mt-6 h-[160px] w-full overflow-hidden rounded-[14px]">
                          <img
                            src={image}
                            alt={dept.name}
                            loading={index === 0 ? 'eager' : 'lazy'}
                            decoding="async"
                            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        </div>
                      ) : null}

                      <h3
                        className={cn(
                          'mt-10 text-[24px] leading-[1.38] font-semibold ltr:tracking-[-0.02em] rtl:tracking-normal',
                          image && 'mt-6',
                        )}
                      >
                        {locale === 'ar' ? dept.name : dept.name_en || dept.name}
                      </h3>
                      <p className={cn('mt-3 text-[13.5px] leading-[1.95]', featured ? 'text-white/70' : 'text-ink-muted')}>
                        {dept.description ||
                          dept.vision ||
                          (locale === 'ar'
                            ? 'برنامج بكالوريوس تقني معتمد في بيئة تعليمية حديثة.'
                            : 'An accredited Technical B.Sc. program in a modern applied environment.')}
                      </p>

                      {dept.programs && dept.programs.length > 0 && (
                        <div className="mt-5 flex flex-wrap gap-2">
                          {dept.programs.map((prog) => (
                            <span
                              key={prog.id}
                              className={cn(
                                'rounded-full border px-3 py-1 text-[11px] font-medium tabular-nums',
                                featured ? 'border-white/15 bg-white/[0.06] text-white/85' : 'border-line bg-paper text-ink-muted',
                              )}
                            >
                              {locale === 'ar' ? prog.name : prog.name_en || prog.name}
                              {prog.total_units ? ` · ${prog.total_units}` : ''}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className={cn('mt-auto border-t pt-4', featured ? 'border-white/12' : 'border-line')}>
                        <div className="flex items-center justify-between">
                          <span className={cn('text-[11.5px] tabular-nums', featured ? 'text-white/60' : 'text-ink-muted')}>
                            {typeof dept.students_count === 'number'
                              ? `${dept.students_count} ${locale === 'ar' ? 'طالب' : 'students'} · ${dept.subjects_count ?? 0} ${locale === 'ar' ? 'مادة' : 'subjects'}`
                              : locale === 'ar'
                                ? 'قسم أكاديمي'
                                : 'Academic department'}
                          </span>
                          <span
                            aria-hidden="true"
                            className="bg-coral group-hover:bg-coral-hover flex size-[34px] items-center justify-center rounded-full text-white transition-[background-color,transform] duration-250 group-hover:scale-105"
                          >
                            <ArrowUpRight className="size-4" />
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
