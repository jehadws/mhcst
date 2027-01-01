import { SeoHead } from '@/components/seo-head';
import { Admissions } from '@/components/site/sections/admissions';
import { CampusSplit } from '@/components/site/sections/campus-split';
import { CtaBand } from '@/components/site/sections/cta-band';
import { EventsHome, type PublicEventItem } from '@/components/site/sections/events-home';
import { HeroSection } from '@/components/site/sections/hero-section';
import { IntroStatement } from '@/components/site/sections/intro-statement';
import { NewsHome } from '@/components/site/sections/news-home';
import { Programs, type Department } from '@/components/site/sections/programs';
import { StatsStrip } from '@/components/site/sections/stats-strip';
import { TestimonialsBand, type TestimonialItem } from '@/components/site/sections/testimonials-band';
import { TrustBand } from '@/components/site/sections/trust-band';
import { Values } from '@/components/site/sections/values';
import { SiteLayout } from '@/components/site/site-layout';
import { type NewsPost } from '@/lib/news';
import type { Banner } from '@/types';

interface Props {
  departments?: Department[];
  posts?: NewsPost[];
  banners?: Banner[];
  testimonials?: TestimonialItem[];
  activities?: PublicEventItem[];
  stats?: {
    students_count?: number;
    teachers_count?: number;
    departments_count?: number;
    programs_count?: number;
  };
}

export default function Welcome({ banners, departments, posts, stats, testimonials, activities }: Props) {
  return (
    <>
      <SeoHead />
      <SiteLayout>
        <HeroSection banners={banners} departments={departments} />
        <IntroStatement />
        <StatsStrip stats={stats} />
        <Programs departments={departments} />
        <CampusSplit />
        <Admissions />
        <EventsHome activities={activities} />
        <Values />
        <TrustBand />
        <TestimonialsBand items={testimonials} />
        <NewsHome posts={posts} />
        <CtaBand />
      </SiteLayout>
    </>
  );
}
