import { CircleArrow } from '@/components/site/primitives/circle-arrow';
import { Reveal } from '@/components/site/primitives/reveal';
import { SectionTag } from '@/components/site/primitives/section-tag';
import { TextLink } from '@/components/site/primitives/text-link';
import { useSite } from '@/context/site-context';
import { formatNewsDateShort, newsImage, newsTagKey, newsTitle, type NewsPost } from '@/lib/news';
import { Link } from '@inertiajs/react';

export function NewsHome({ posts = [] }: { posts?: NewsPost[] }) {
  const { t, locale } = useSite();
  const news = t.news;

  if (posts.length === 0) {
    return (
      <section className="bg-cream site-md:py-[120px] py-[80px]">
        <div className="site-container text-center">
          <h2 className="text-site-h2 text-ink m-0 font-semibold tracking-[-0.06em]">{news.emptyTitle}</h2>
          <p className="text-ink-muted mt-3 text-[14px]">{news.emptyBody}</p>
        </div>
      </section>
    );
  }

  const [featured, ...rest] = posts;
  const others = rest.slice(0, 2);

  return (
    <section aria-labelledby="news-heading" className="bg-cream site-md:py-[120px] py-[80px]">
      <div className="site-container">
        <Reveal>
          <div className="mb-[60px] flex flex-wrap items-end justify-between gap-6 max-[760px]:mb-[38px]">
            <div>
              <SectionTag index="06" label={news.pageTitle} />
              <h2
                id="news-heading"
                className="text-site-h2 text-ink m-0 mt-[18px] leading-[1.28] font-semibold ltr:tracking-[-0.04em] rtl:tracking-normal"
              >
                {news.title} <span className="text-teal-dark">{news.titleAccent}</span>
              </h2>
            </div>
            <TextLink href="/blog-posts">{news.viewAll}</TextLink>
          </div>
        </Reveal>

        <div className="site-lg:grid-cols-[1.15fr_0.85fr] grid gap-[24px]">
          <Reveal>
            <Link
              href={`/blog-posts/${featured.slug}`}
              className="site-card site-card-interactive group site-md:grid-cols-2 site-md:grid flex h-full min-h-[365px] flex-col overflow-hidden no-underline"
            >
              <div className="bg-ink relative min-h-[220px] overflow-hidden">
                <img
                  src={newsImage(featured)}
                  alt={newsTitle(featured)}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
              </div>
              <div className="flex flex-col justify-between p-[30px]">
                <div>
                  <div className="text-ink-muted flex items-center gap-3 text-[11px]">
                    <span>{formatNewsDateShort(featured.published_at, locale)}</span>
                    <span className="bg-coral/10 text-coral rounded-full px-2.5 py-0.5 font-semibold">{news.tags[newsTagKey(featured)]}</span>
                  </div>
                  <h3 className="text-ink m-0 mt-5 max-w-[330px] text-[22px] leading-[1.55] font-semibold ltr:tracking-[-0.02em] rtl:tracking-normal">
                    {newsTitle(featured)}
                  </h3>
                </div>
                <div className="mt-8">
                  <CircleArrow />
                </div>
              </div>
            </Link>
          </Reveal>

          <div className="grid gap-[24px]">
            {others.map((post, index) => (
              <Reveal key={post.id} delay={index === 0 ? 'delay' : 'delay-2'} className="h-full">
                <Link
                  href={`/blog-posts/${post.slug}`}
                  className="site-card site-card-interactive group flex h-full flex-col justify-between p-[28px] no-underline"
                >
                  <div>
                    <div className="text-ink-muted flex items-center justify-between text-[11px]">
                      <span className="bg-teal/10 text-teal-dark rounded-full px-2.5 py-0.5 font-semibold">{news.tags[newsTagKey(post)]}</span>
                      <span>{formatNewsDateShort(post.published_at, locale)}</span>
                    </div>
                    <h3 className="text-ink m-0 mt-5 text-[18px] leading-[1.6] font-semibold ltr:tracking-[-0.02em] rtl:tracking-normal">
                      {newsTitle(post)}
                    </h3>
                  </div>
                  <div className="mt-8">
                    <CircleArrow />
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
