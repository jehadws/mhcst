import { SeoHead } from '@/components/seo-head';
import { buttonVariants } from '@/components/site/primitives/button';
import { InnerHero } from '@/components/site/primitives/inner-hero';
import { CheckList, InnerSection } from '@/components/site/primitives/inner-section';
import { CtaBand } from '@/components/site/sections/cta-band';
import { SiteLayout } from '@/components/site/site-layout';
import { useSite } from '@/context/site-context';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { ArrowUpRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';

interface CmsLevel {
  id: number;
  program_id?: number | null;
  year: number;
  section: string;
  capacity: number;
}

interface CmsTeacher {
  id: number;
  name?: string;
  academic_rank?: string | null;
}

interface CmsProgramItem {
  id: number;
  name: string;
  name_en?: string | null;
  degree_title: string;
  degree_title_en?: string | null;
  duration_years: number;
  semesters_count: number;
  total_units?: number | null;
  field_training_units?: number | null;
  graduation_project_units?: number | null;
  project_min_units?: number | null;
  careers?: string[] | null;
}

interface CmsFacilityItem {
  id: number;
  name: string;
  type: string;
  capacity?: number | null;
  description?: string | null;
}

interface CmsPartnerItem {
  id: number;
  name: string;
  name_en?: string | null;
  pivot?: { scope?: string | null };
}

interface CmsDepartment {
  id: number;
  name: string;
  name_en?: string | null;
  slug?: string | null;
  image?: string | null;
  description?: string;
  vision?: string | null;
  mission?: string | null;
  objectives?: string[] | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  head?: CmsTeacher;
  programs?: CmsProgramItem[];
  facilities?: CmsFacilityItem[];
  partners?: CmsPartnerItem[];
  levels?: CmsLevel[];
  students_count?: number;
  subjects_count?: number;
}

interface DocumentTypeItem {
  id: number;
  code: string;
  name: string;
  applies_to: string;
  must_be_original: boolean;
  copies_required: number;
  notes?: string | null;
}

interface AssessmentItem {
  id: number;
  code: string;
  name: string;
  weight_percent: number;
}

interface Props {
  departments?: CmsDepartment[];
  documentChecklist?: DocumentTypeItem[];
  assessmentComponents?: AssessmentItem[];
}

export default function PublicDepartmentsPage({ departments = [], documentChecklist = [], assessmentComponents = [] }: Props) {
  const { t, locale } = useSite();
  const isAr = locale === 'ar';
  const ds = t.departmentsSection;
  const [query, setQuery] = useState('');

  const filteredDepartments = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return departments;

    return departments.filter((dept) =>
      [
        dept.name,
        dept.name_en,
        dept.description,
        dept.vision,
        dept.mission,
        ...(dept.programs ?? []).flatMap((program) => [program.name, program.name_en]),
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [departments, query]);

  const feeRows = isAr
    ? [
        { item: 'رسوم القبول والتسجيل وفتح الملف', amount: '200.00 د.ل', note: 'تُدفع لمرة واحدة عند التسجيل الأولي ولا تُسترد بعد إتمام القيد.' },
        {
          item: 'الرسوم الدراسية السنوية والفصلية',
          amount: '4,000.00 د.ل سنوياً (2,000 د.ل / فصل)',
          note: 'تُغطي فصلي الخريف والربيع (150–170 د.ل للوحدة الدراسية) وتُسدد قبل الدراسة أو على قسطين.',
        },
        {
          item: 'الانسحاب قبل بدء الدراسة أو خلال الأسبوع الأول',
          amount: 'استرداد 100%',
          note: 'يُسترد كامل الرسوم الفصلية المسددة بعد خصم رسوم فتح الملف (200 د.ل) بطلب كتابي.',
        },
        {
          item: 'الانسحاب خلال الأسبوع الثاني من الدراسة',
          amount: 'استرداد 50%',
          note: 'يُسترد نصف قيمة الرسوم الدراسية الفصلية المسددة بناءً على طلب كتابي.',
        },
        {
          item: 'الانسحاب بعد انتهاء الأسبوع الثاني',
          amount: 'استرداد 0%',
          note: 'لا يحق استرداد الرسوم بعد الأسبوع الثاني، مع إمكانية ترحيل الرصيد في حالات إيقاف القيد المعتمدة.',
        },
      ]
    : [
        {
          item: 'Admission, Registration & File Opening Fee',
          amount: '200.00 LYD',
          note: 'One-time fee paid upon initial registration; non-refundable after enrollment.',
        },
        {
          item: 'Annual & Semester Tuition',
          amount: '4,000.00 LYD / year (2,000 LYD / term)',
          note: 'Covers Fall & Spring terms (150–170 LYD/credit); paid upfront or in two installments.',
        },
        {
          item: 'Withdrawal before classes or during Week 1',
          amount: '100% Refund',
          note: 'Full semester tuition refunded minus the 200 LYD file fee upon written request.',
        },
        { item: 'Withdrawal during Week 2', amount: '50% Refund', note: 'Half of the paid semester tuition refunded upon written request.' },
        {
          item: 'Withdrawal after Week 2',
          amount: '0% Refund',
          note: 'No refund after Week 2; balance carry-forward may apply for approved enrollment suspension.',
        },
      ];

  const evalCards =
    assessmentComponents.length > 0
      ? assessmentComponents.map((c) => ({ pct: `${c.weight_percent}%`, label: c.name }))
      : [
          { pct: '30%', label: isAr ? 'الامتحانات التحريرية النصفية' : 'Midterm Written Exams' },
          { pct: '20%', label: isAr ? 'الأعمال الفصلية والأنشطة والتطبيقات المعملية' : 'Coursework, Activities & Labs' },
          { pct: '50%', label: isAr ? 'الامتحان النهائي التحريري الموحد' : 'Unified Final Written Exam' },
        ];

  return (
    <>
      <SeoHead
        title={isAr ? 'الأقسام والشعب الأكاديمية' : 'Academic Departments & Programs'}
        description={
          isAr
            ? `استكشف الأقسام العلمية وبرامج البكالوريوس التقني وشروط القبول والرسوم في ${t.brandFull}`
            : `Explore academic departments, B.Sc. tracks, admission criteria, and tuition at ${t.brandFull}`
        }
      />
      <SiteLayout>
        <InnerHero index="02" eyebrow={ds.label} title={ds.title} intro={ds.description} />

        <InnerSection
          tone="cream"
          kicker={ds.label}
          title={isAr ? `${departments.length} أقسام علمية في الكلية` : `${departments.length} academic departments`}
          lead={
            isAr
              ? 'تعرّف على الرؤية والرسالة والشعب التخصصية والدرجات العلمية الممنوحة والقدرة الاستيعابية.'
              : 'Vision, mission, B.Sc. tracks, accredited units, facilities, and intake capacity.'
          }
        >
          {departments.length === 0 ? (
            <div className="border-line border-t py-[60px] text-center">
              <h3 className="m-0 text-[20px] font-semibold">{ds.emptyTitle}</h3>
              <p className="text-ink-muted mt-2 text-[14px]">{ds.emptyBody}</p>
            </div>
          ) : (
            <div className="mt-2 space-y-5">
              <div className="flex flex-wrap items-center gap-4">
                <div className="relative w-full max-w-md">
                  <Search className="text-ink-muted pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={isAr ? 'ابحث عن قسم أو برنامج...' : 'Search departments or programs...'}
                    className="border-line text-ink placeholder:text-ink-muted/70 focus:border-teal w-full border bg-white py-3 ps-11 pe-4 text-[13px] outline-none"
                  />
                </div>
                <span className="text-ink-muted text-[12px]">
                  {isAr
                    ? `عرض ${filteredDepartments.length} من ${departments.length} أقسام`
                    : `Showing ${filteredDepartments.length} of ${departments.length} departments`}
                </span>
              </div>

              {filteredDepartments.length === 0 ? (
                <div className="border-line border bg-white px-6 py-14 text-center">
                  <h3 className="m-0 text-[18px] font-semibold">{isAr ? 'لا توجد نتائج مطابقة' : 'No matching departments'}</h3>
                  <p className="text-ink-muted mt-2 text-[13px]">
                    {isAr
                      ? 'جرّب كلمة بحث أخرى أو امسح البحث لعرض كل الأقسام.'
                      : 'Try another search term or clear the search to see all departments.'}
                  </p>
                </div>
              ) : (
                <div className="site-md:grid-cols-2 grid gap-[24px]">
                  {filteredDepartments.map((dept, index) => {
                    const name = isAr ? dept.name : dept.name_en || dept.name;
                    const programs = dept.programs ?? [];
                    const image = dept.image ? (dept.image.startsWith('http') ? dept.image : `/storage/${dept.image}`) : null;
                    const href = `/departments/${dept.slug || dept.id}`;

                    return (
                      <Link
                        key={dept.id}
                        href={href}
                        aria-label={`${name} — ${isAr ? 'عرض تفاصيل القسم' : 'View department details'}`}
                        className="group border-line hover:border-line-strong hover:shadow-[var(--shadow-card-hover)] flex h-full flex-col border bg-white shadow-[var(--shadow-card-subtle)] transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(.22,1,.36,1)] motion-safe:hover:-translate-y-[3px]"
                      >
                        <div className={cn('relative overflow-hidden', image ? 'h-[190px]' : 'h-[120px]')}>
                          {image ? (
                            <img
                              src={image}
                              alt={name}
                              loading={index === 0 ? 'eager' : 'lazy'}
                              decoding="async"
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="bg-cream text-teal-dark grid h-full w-full place-items-center">
                              <span className="font-site-latin text-[38px] font-extrabold opacity-40" dir="ltr">
                                {String(index + 1).padStart(2, '0')}
                              </span>
                            </div>
                          )}
                          <span
                            className="bg-ink/85 font-site-latin absolute start-4 top-4 px-2.5 py-1 text-[10px] font-bold tracking-[0.1em] text-white"
                            dir="ltr"
                          >
                            {String(index + 1).padStart(2, '0')} / {String(filteredDepartments.length).padStart(2, '0')}
                          </span>
                        </div>

                        <div className="flex flex-1 flex-col p-6">
                          <h3 className="text-ink m-0 text-[22px] leading-[1.4] font-semibold tracking-[-0.04em]">{name}</h3>
                          {dept.name_en && isAr ? (
                            <span className="text-ink-muted mt-1 block text-[12px]" dir="ltr">
                              {dept.name_en}
                            </span>
                          ) : null}
                          <p className="text-ink-muted mt-3 line-clamp-3 text-[13px] leading-[2]">
                            {dept.vision || dept.description || dept.mission || ''}
                          </p>

                          <div className="text-ink-muted mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
                            <span>
                              <strong className="text-ink">{programs.length}</strong> {isAr ? 'برامج' : 'programs'}
                            </span>
                            <span>
                              <strong className="text-ink">{dept.students_count || 0}</strong> {isAr ? 'طالب' : 'students'}
                            </span>
                            <span>
                              <strong className="text-ink">{dept.subjects_count || 0}</strong> {isAr ? 'مادة' : 'subjects'}
                            </span>
                          </div>

                          <div className="border-line mt-auto flex items-center justify-between gap-4 border-t pt-4">
                            <span className="text-ink-muted min-w-0 truncate text-[11px]">
                              {dept.head?.name ? (
                                <>
                                  {isAr ? 'رئيس القسم: ' : 'Head: '}
                                  <strong className="text-ink font-semibold">{dept.head.name}</strong>
                                </>
                              ) : isAr ? (
                                'قسم أكاديمي'
                              ) : (
                                'Academic department'
                              )}
                            </span>
                            <span className="bg-coral group-hover:bg-coral-hover grid size-[32px] shrink-0 place-items-center rounded-full text-white transition-colors">
                              <ArrowUpRight className="size-[15px]" aria-hidden="true" />
                            </span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </InnerSection>

        <InnerSection
          tone="paper"
          kicker={isAr ? 'التقييم الأكاديمي الموحد' : 'Unified Academic Evaluation'}
          title={isAr ? 'نظام الدراسة والتقييم الموحد' : 'Semester & evaluation system'}
          lead={
            isAr
              ? 'تعتمد الدراسة نظام الفصول الدراسية (الخريف والربيع) بنظام الوحدات الدراسية (ساعة نظرية أو ساعتان عمليتان أسبوعياً)، مع الالتزام بالمتطلبات السابقة وضوابط الحضور.'
              : 'Fall & Spring credit-hour system (1 credit = 1 theory hour or 2 practical hours/week), enforcing prerequisites and attendance rules.'
          }
        >
          <div className="site-md:grid-cols-3 grid gap-4">
            {evalCards.map((card) => (
              <div key={card.label} className="border-line bg-cream border p-6">
                <p className="font-site-latin text-teal-dark m-0 text-[34px] font-extrabold">
                  <span dir="ltr">{card.pct}</span>
                </p>
                <p className="text-ink m-0 mt-2 text-[14px] font-semibold">{card.label}</p>
              </div>
            ))}
          </div>
        </InnerSection>

        <InnerSection
          tone="cream"
          kicker={isAr ? 'الرسوم والاسترداد' : 'Tuition & Refund Policy'}
          title={isAr ? 'الرسوم الدراسية وضوابط السداد والاسترداد' : 'Tuition fees & withdrawal refund rules'}
          lead={
            isAr
              ? 'تُحتسب الرسوم بوضوح وفق اللوائح المعتمدة للعام الجامعي 2026 / 2027م.'
              : 'Approved tuition and withdrawal refund schedule for 2026 / 2027.'
          }
        >
          <div className="border-line overflow-x-auto border bg-white">
            <table className="w-full text-start text-[13px]">
              <thead className="bg-ink text-white">
                <tr>
                  <th className="p-4 text-start font-semibold">{isAr ? 'البند المالي / القاعدة التنظيمية' : 'Fee / Policy Item'}</th>
                  <th className="p-4 text-start font-semibold">{isAr ? 'القيمة / النسبة' : 'Amount / Rate'}</th>
                  <th className="p-4 text-start font-semibold">{isAr ? 'الضوابط والإجراءات المعتمدة' : 'Regulations & Notes'}</th>
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {feeRows.map((row) => (
                  <tr key={row.item}>
                    <td className="text-ink p-4 font-semibold">{row.item}</td>
                    <td className="text-teal-dark p-4 font-bold">{row.amount}</td>
                    <td className="text-ink-muted p-4">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </InnerSection>

        <InnerSection
          tone="paper"
          kicker={t.applicationSteps.label}
          title={isAr ? 'شروط القبول والمستندات المطلوبة' : t.applicationSteps.title}
          accent={isAr ? 'للمحليين والدوليين' : t.applicationSteps.titleAccent}
          lead={
            isAr
              ? 'مراجعة مكتب المسجل العام – قسم القبول والتسجيل. القدرة الاستيعابية للمعامل: 25 طالباً للشعبة العملية الواحدة.'
              : t.applicationSteps.description
          }
        >
          {documentChecklist.length > 0 ? (
            <CheckList
              items={documentChecklist.map((doc) => (
                <>
                  <b className="text-ink block text-[14px] font-semibold">
                    {doc.name}
                    {doc.applies_to !== 'all' ? (
                      <span className="text-coral ms-2 text-[11px] font-medium">
                        (
                        {doc.applies_to === 'local'
                          ? isAr
                            ? 'الليبيون'
                            : 'Local'
                          : doc.applies_to === 'international'
                            ? isAr
                              ? 'الدوليون'
                              : 'International'
                            : isAr
                              ? 'المنتقلون'
                              : 'Transfer'}
                        )
                      </span>
                    ) : null}
                  </b>
                  {doc.notes ? <span className="mt-1 block text-[13px]">{doc.notes}</span> : null}
                </>
              ))}
            />
          ) : (
            <CheckList
              items={t.applicationSteps.steps.map((step) => (
                <>
                  <b className="text-ink block text-[14px] font-semibold">{step.title}</b>
                  <span className="mt-1 block text-[13px]">{step.description}</span>
                </>
              ))}
            />
          )}
          <Link href="/student/register" className={cn(buttonVariants({ variant: 'dark' }), 'mt-9')}>
            {t.applicationSteps.cta}
          </Link>
        </InnerSection>

        <CtaBand />
      </SiteLayout>
    </>
  );
}
