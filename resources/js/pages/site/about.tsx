import { SeoHead } from '@/components/seo-head';
import { InnerHero } from '@/components/site/primitives/inner-hero';
import { InnerSection } from '@/components/site/primitives/inner-section';
import { Reveal } from '@/components/site/primitives/reveal';
import { CtaBand } from '@/components/site/sections/cta-band';
import { OrganizationalStructure } from '@/components/site/sections/organizational-structure';
import { TestimonialsBand, type TestimonialItem } from '@/components/site/sections/testimonials-band';
import { SiteLayout } from '@/components/site/site-layout';
import { useSite } from '@/context/site-context';
import { aboutIcon } from '@/lib/about-icons';
import type { AboutItemContent, AboutMilestoneContent, AboutPageContent } from '@/types';
import { useMemo } from 'react';

interface PublicActivity {
  id: number;
  title: string;
  type: string;
  description?: string | null;
  location?: string | null;
  starts_at: string;
}

interface PublicPartner {
  id: number;
  name: string;
  name_en?: string | null;
  type: string;
  description?: string | null;
}

interface Props {
  testimonials?: TestimonialItem[];
  aboutContent?: AboutPageContent | null;
  activities?: PublicActivity[];
  partners?: PublicPartner[];
}

const resolveImage = (image: string) => (image.startsWith('http') || image.startsWith('/') ? image : `/storage/${image}`);

export default function PublicAboutPage({ testimonials, aboutContent, activities = [], partners = [] }: Props) {
  const { t, locale, tr } = useSite();
  const isAr = locale === 'ar';

  const fallback = useMemo(
    () => ({
      pillars: [
        {
          icon: 'eye',
          title: 'Our Vision (2031)',
          title_ar: 'الرؤية (2031)',
          body: 'To be a leading technical educational institution in Tripoli by 2031 in Cybersecurity, IT, Digital Marketing, Oil & Gas, and Occupational Safety.',
          body_ar:
            'أن تكون كلية المعايير الحديثة للعلوم والتقنية مؤسسة تعليمية تقنية رائدة على مستوى طرابلس بحلول عام 2031 في مجالات تقنية الأمن السيبراني وتقنية المعلومات والتسويق الرقمي والنفط والغاز والسلامة المهنية.',
        },
        {
          icon: 'target',
          title: 'Our Mission',
          title_ar: 'الرسالة',
          body: 'Preparing qualified technical professionals capable of competing in the labor market through modern bachelor programs and active partnerships.',
          body_ar:
            'إعداد كوادر تقنية مؤهلة وقادرة على المنافسة في سوق العمل من خلال برامج بكالوريوس علمية وتقنية حديثة وبيئة تعليمية محفزة وشراكات فاعلة.',
        },
        {
          icon: 'compass',
          title: 'Strategic Goals',
          title_ar: 'الأهداف الاستراتيجية',
          body: 'Achieving institutional & program accreditation, growing enrollment, graduating our first cohort by 2029/2030, and advancing applied research.',
          body_ar:
            'بناء الأساس المؤسسي وتحقيق الاعتماد وفق معايير الجودة، وتنمية القيد الطلابي، وتخريج أول دفعة بحلول 2029/2030، ودعم البحث العلمي وخدمة المجتمع.',
        },
      ] as AboutItemContent[],
      values: [
        {
          icon: 'shield-check',
          title: 'Quality & Excellence',
          title_ar: 'الجودة والتميز',
          body: 'Commitment to national quality standards across all academic and administrative processes.',
          body_ar: 'التزام بمعايير الجودة في كل عناصر العملية التعليمية والإدارية.',
        },
        {
          icon: 'sparkles',
          title: 'Innovation & Modern Tech',
          title_ar: 'الابتكار ومواكبة التقنيات الحديثة',
          body: 'Especially in cybersecurity, information technology, and digital marketing.',
          body_ar: 'خاصة في مجالات الأمن السيبراني وتقنية المعلومات والتسويق الرقمي.',
        },
        {
          icon: 'users',
          title: 'Teamwork',
          title_ar: 'العمل الجماعي',
          body: 'Integrated roles across academic departments and directorates.',
          body_ar: 'تكامل الأدوار بين الأقسام والإدارات الثلاث.',
        },
        {
          icon: 'check-circle',
          title: 'Transparency & Consultation',
          title_ar: 'الشفافية والشورى',
          body: 'Institutional decision-making through the College Scientific Council.',
          body_ar: 'في اتخاذ القرار المؤسسي عبر المجلس العلمي للكلية.',
        },
        {
          icon: 'flag',
          title: 'Responsibility & Accountability',
          title_ar: 'المسؤولية والمحاسبة',
          body: 'Clear roles and performance accountability.',
          body_ar: 'وضوح الأدوار والمساءلة عن الأداء.',
        },
        {
          icon: 'globe',
          title: 'Community Partnership',
          title_ar: 'الشراكة المجتمعية',
          body: 'Openness to the local community and business sector.',
          body_ar: 'الانفتاح على المجتمع المحلي وقطاع الأعمال.',
        },
        {
          icon: 'book-open',
          title: 'Academic Freedom',
          title_ar: 'الحرية الأكاديمية والفكرية',
          body: 'Academic and intellectual freedom within applicable laws.',
          body_ar: 'بما لا يخالف التشريعات النافذة.',
        },
      ] as AboutItemContent[],
      milestones: [
        { year: '2026', label: 'Academic Launch (2026/2027)', label_ar: 'انطلاق العام الجامعي 2026/2027' },
        { year: '25', label: 'Students / Practical Section', label_ar: 'طالباً / الشعبة العملية' },
        { year: '8', label: 'Semesters (4-Year B.Sc.)', label_ar: 'فصول دراسية (4 سنوات)' },
        { year: '2029', label: 'First Cohort (2029/2030)', label_ar: 'تخريج أول دفعة 2029/2030' },
        { year: '2031', label: 'Tripoli Leadership Vision', label_ar: 'رؤية الريادة على مستوى طرابلس' },
      ] as AboutMilestoneContent[],
    }),
    [],
  );

  const pillars = aboutContent?.pillars?.length ? aboutContent.pillars : fallback.pillars;
  const values = aboutContent?.values?.length ? aboutContent.values : fallback.values;
  const milestones = aboutContent?.milestones?.length ? aboutContent.milestones : fallback.milestones;

  const hero = aboutContent?.hero;
  const heroTitle = tr({ en: hero?.title || t.about.title, ar: hero?.title_ar || t.about.title });
  const heroIntro = tr({ en: hero?.description || t.about.body, ar: hero?.description_ar || hero?.description || t.about.body });
  const campusImage = resolveImage(hero?.image || '/images/research.webp');

  return (
    <>
      <SeoHead title={isAr ? 'من نحن' : 'About Us'} description={heroIntro} />
      <SiteLayout>
        <InnerHero index="01" eyebrow={t.nav.about} title={heroTitle} intro={heroIntro} />

        <InnerSection tone="cream" kicker={t.nav.about}>
          <div className="site-md:grid-cols-3 mt-2 grid gap-x-4">
            {pillars.map((pillar, index) => (
              <article key={index} className="site-card p-6">
                <span className="font-site-latin bg-coral/10 text-coral inline-flex size-8 items-center justify-center rounded-lg text-[11px] font-bold tabular-nums" dir="ltr">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className="m-[18px_0_8px] text-[19px] leading-snug font-semibold">
                  {tr({ en: pillar.title, ar: pillar.title_ar })}
                </h3>
                <p className="text-ink-muted m-0 text-[13.5px] leading-[1.95]">{tr({ en: pillar.body, ar: pillar.body_ar })}</p>
              </article>
            ))}
          </div>
        </InnerSection>

        {aboutContent?.dean_message && (aboutContent.dean_message.body || aboutContent.dean_message.body_ar) && (
          <InnerSection
            tone="paper"
            kicker={isAr ? 'كلمة العميد' : "Dean's Message"}
            title={tr({
              en: aboutContent.dean_message.title || "Message from the Dean",
              ar: aboutContent.dean_message.title_ar || 'كلمة عميد الكلية',
            })}
          >
            <div className="site-card site-md:grid-cols-[220px_1fr] grid items-start gap-8 bg-cream p-7">
              {aboutContent.dean_message.image ? (
                <img
                  src={resolveImage(aboutContent.dean_message.image)}
                  alt={tr({ en: aboutContent.dean_message.name || 'Dean', ar: aboutContent.dean_message.name_ar || 'عميد الكلية' })}
                  className="aspect-[4/5] w-full rounded-[14px] object-cover"
                />
              ) : (
                <div className="bg-ink flex aspect-[4/5] w-full items-center justify-center rounded-[14px] text-[42px] font-bold text-white">
                  {tr({ en: aboutContent.dean_message.name || 'D', ar: aboutContent.dean_message.name_ar || 'ع' }).charAt(0)}
                </div>
              )}
              <div>
                <p className="text-ink-muted m-0 whitespace-pre-line text-[15px] leading-[2.1]">
                  {tr({ en: aboutContent.dean_message.body || '', ar: aboutContent.dean_message.body_ar || aboutContent.dean_message.body || '' })}
                </p>
                {(aboutContent.dean_message.name || aboutContent.dean_message.name_ar) && (
                  <div className="border-line mt-6 border-t pt-4">
                    <p className="text-ink m-0 text-[16px] font-bold">
                      {tr({ en: aboutContent.dean_message.name || '', ar: aboutContent.dean_message.name_ar || '' })}
                    </p>
                    <p className="text-teal-dark m-0 mt-0.5 text-[12px] font-semibold">
                      {isAr ? 'عميد كلية المعايير الحديثة للعلوم والتقنية' : 'Dean, MHCST'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </InnerSection>
        )}

        <OrganizationalStructure />

        <section className="bg-ink text-white">
          <div className="site-container site-lg:grid-cols-[1.1fr_0.9fr] grid items-center">
            <div className="site-md:h-[460px] site-lg:h-[560px] relative h-[320px] overflow-hidden">
              <img src={campusImage} alt={t.campus.title} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
            </div>
            <Reveal className="site-md:p-[60px] p-[35px]">
              <span className="font-site-latin text-kicker-light text-[10px] font-bold tracking-[0.13em]">{t.campus.label}</span>
              <h2 className="m-[18px_0_25px] text-[clamp(2.1rem,5vw,3.4rem)] leading-[1.24] font-semibold tracking-[-0.06em]">
                {t.campus.title} <span className="text-coral">{t.campus.titleAccent}</span>
              </h2>
              <p className="m-0 max-w-[470px] text-[15px] leading-[2.05] text-white/[0.64]">{t.campus.description}</p>

              <div className="site-md:grid-cols-2 mt-9 grid gap-7">
                {t.campus.cards.map((card, index) => (
                  <article key={card.name} className="border-t border-white/15 pt-[18px]">
                    <b className="font-site-latin text-coral text-[11px] font-bold" dir="ltr">
                      {String(index + 1).padStart(2, '0')}
                    </b>
                    <h3 className="m-[18px_0_8px] text-[17px] font-semibold">{card.name}</h3>
                    <p className="m-0 text-[12px] leading-[1.95] text-white/[0.55]">{card.desc}</p>
                  </article>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        <InnerSection tone="paper" kicker={t.whyUs.groupTitle} title={t.whyUs.titlePrefix} accent={t.whyUs.titleAccent} lead={t.whyUs.description}>
          <ul className="site-md:grid-cols-2 m-0 grid list-none gap-0 p-0">
            {values.map((value, index) => {
              const Icon = aboutIcon(value.icon);
              return (
                <li
                  key={index}
                  className="border-line site-md:odd:pe-8 site-md:even:border-s site-md:even:ps-8 flex items-start gap-4 border-b py-[22px]"
                >
                  <span className="bg-cream text-teal-dark grid size-[38px] shrink-0 place-items-center rounded-[2px]">
                    <Icon className="size-[17px]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="m-0 text-[16px] font-semibold">{tr({ en: value.title, ar: value.title_ar })}</h3>
                    <p className="text-ink-muted m-0 mt-1.5 text-[13px] leading-[1.9]">{tr({ en: value.body, ar: value.body_ar })}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </InnerSection>

        <InnerSection
          tone="cream"
          kicker={t.statsBar.founded}
          title={isAr ? 'محطات مسيرتنا' : 'Our milestones'}
          lead={isAr ? 'من التأسيس إلى اليوم — محطات صنعت الكلية.' : 'From founding day to today — the milestones that shaped the college.'}
        >
          <div className="site-md:grid-cols-3 site-lg:grid-cols-5 grid grid-cols-2 gap-x-6 gap-y-9">
            {milestones.map((milestone, index) => (
              <article key={milestone.year} className={index > 0 ? 'site-lg:border-s site-lg:border-line site-lg:ps-7' : undefined}>
                <p className="font-site-latin text-teal-dark m-0 text-[34px] leading-none font-extrabold tracking-[-0.05em]">
                  <span dir="ltr">{milestone.year}</span>
                </p>
                <p className="text-ink-muted mt-2 text-[13px] font-semibold">{tr({ en: milestone.label, ar: milestone.label_ar })}</p>
              </article>
            ))}
          </div>
        </InnerSection>

        {activities.length > 0 && (
          <InnerSection
            tone="paper"
            kicker={isAr ? 'الأنشطة الطلابية' : 'Student Activities'}
            title={isAr ? 'الأنشطة العلمية والمسابقات' : 'Scientific activities & competitions'}
          >
            <div className="site-md:grid-cols-2 grid gap-4">
              {activities.map((act) => (
                <article key={act.id} className="site-card site-card-interactive p-6">
                  <span className="font-site-latin text-coral text-[10px] font-bold tracking-[0.1em]" dir="ltr">
                    {act.starts_at.slice(0, 10)}
                  </span>
                  <h3 className="text-ink m-0 mt-2 text-[16px] font-semibold">{act.title}</h3>
                  {act.description && <p className="text-ink-muted m-0 mt-2 text-[13px] leading-[1.9]">{act.description}</p>}
                  {act.location && <p className="text-teal-dark m-0 mt-2 text-[11px] font-medium">{act.location}</p>}
                </article>
              ))}
            </div>
          </InnerSection>
        )}

        {partners.length > 0 && (
          <InnerSection
            tone="cream"
            kicker={isAr ? 'الشراكات والتدريب' : 'Partnerships'}
            title={isAr ? 'شركاؤنا في التدريب والتوظيف' : 'Industry & training partners'}
            lead={
              isAr
                ? 'نتعاون مع مؤسسات وشركات رائدة لتوفير التدريب الميداني ومواءمة مخرجاتنا مع سوق العمل.'
                : 'We collaborate with leading organizations for field training and labor-market alignment.'
            }
          >
            <div className={partners.length === 1 ? 'max-w-lg' : partners.length === 2 ? 'site-md:grid-cols-2 grid gap-4' : 'site-md:grid-cols-2 site-lg:grid-cols-3 grid gap-4'}>
              {partners.map((partner) => (
                <article key={partner.id} className="site-card p-6">
                  <h3 className="text-ink m-0 text-[16px] font-semibold">{isAr ? partner.name : partner.name_en || partner.name}</h3>
                  {isAr && partner.name_en ? (
                    <p className="font-site-latin text-ink-muted m-0 mt-1 text-[11px]" dir="ltr">
                      {partner.name_en}
                    </p>
                  ) : null}
                  {partner.description ? <p className="text-ink-muted m-0 mt-2.5 text-[12px] leading-[1.9]">{partner.description}</p> : null}
                </article>
              ))}
            </div>
          </InnerSection>
        )}

        <TestimonialsBand items={testimonials} />
        <CtaBand />
      </SiteLayout>
    </>
  );
}
