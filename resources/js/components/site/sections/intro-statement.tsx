import { Reveal } from '@/components/site/primitives/reveal';
import { SectionTag } from '@/components/site/primitives/section-tag';
import { TextLink } from '@/components/site/primitives/text-link';
import { useSite } from '@/context/site-context';

export function IntroStatement() {
  const { t } = useSite();

  return (
    <section aria-labelledby="intro-heading" className="bg-paper site-md:py-[120px] py-[80px]">
      <div className="site-container site-lg:grid-cols-[0.8fr_1.2fr] site-lg:gap-[72px] grid gap-[30px]">
        <Reveal>
          <SectionTag index="01" label={t.nav.about} />
        </Reveal>
        <Reveal delay="delay">
          <h2
            id="intro-heading"
            className="text-site-h2 text-ink m-0 leading-[1.3] font-semibold ltr:leading-[1.2] ltr:tracking-[-0.04em] rtl:tracking-normal"
          >
            {t.about.title}
          </h2>
          <p className="text-ink-muted site-md:text-[16px] mt-[26px] max-w-[620px] text-[15px] leading-[2]">{t.about.body}</p>
          <TextLink href={t.whyUs.moreHref} className="mt-[26px]">
            {t.whyUs.moreLabel}
          </TextLink>
        </Reveal>
      </div>
    </section>
  );
}
