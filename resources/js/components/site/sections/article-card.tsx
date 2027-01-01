import { CircleArrow } from '@/components/site/primitives/circle-arrow';
import { Reveal } from '@/components/site/primitives/reveal';
import { useSite } from '@/context/site-context';
import { formatNewsDateShort, newsExcerpt, newsImage, newsTagKey, newsTitle, newsVideoUrl, type NewsPost } from '@/lib/news';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';

interface ArticleCardProps {
  post: NewsPost;
  index?: number;
  featured?: boolean;
  delay?: 'none' | 'delay' | 'delay-2';
  className?: string;
}

export function ArticleCard({ post, index = 0, featured = false, delay = 'none', className }: ArticleCardProps) {
  const { t, locale } = useSite();
  const video = newsVideoUrl(post);
  const tag = t.news.tags[newsTagKey(post)];
  const href = `/blog-posts/${post.slug}`;

  return (
    <Reveal delay={delay} className={cn('h-full', className)}>
      <article
        className={cn(
          'group flex h-full min-h-[330px] flex-col rounded-[20px] border p-5 transition-[transform,box-shadow,border-color] duration-300 motion-safe:hover:-translate-y-[3px] motion-safe:hover:shadow-[var(--shadow-card-hover)]',
          featured ? 'bg-ink inner-hero-surface border-transparent text-white shadow-[var(--shadow-card-subtle)]' : 'border-line bg-white shadow-[var(--shadow-card-subtle)]',
        )}
      >
        <div className="relative h-[180px] overflow-hidden rounded-[14px]">
          <img
            src={newsImage(post, index)}
            alt={newsTitle(post)}
            loading={index === 0 ? 'eager' : 'lazy'}
            decoding="async"
            className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          {video ? (
            <span className="bg-ink/70 absolute start-3 bottom-3 flex items-center gap-2 rounded-full px-3 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
              <span aria-hidden="true">▶</span>
              {locale === 'ar' ? 'فيديو' : 'Video'}
            </span>
          ) : null}
        </div>

        <div className={cn('mt-5 flex items-center justify-between text-[11px]', featured ? 'text-white/60' : 'text-ink-muted')}>
          <span className={cn('rounded-full px-2.5 py-0.5 font-semibold', featured ? 'bg-coral/20 text-coral' : 'bg-coral/10 text-coral')}>{tag}</span>
          <span>{formatNewsDateShort(post.published_at, locale)}</span>
        </div>

        <h3 className="site-md:text-[20px] m-[12px_0_0] text-[18px] leading-[1.55] font-semibold ltr:tracking-[-0.02em] rtl:tracking-normal">{newsTitle(post)}</h3>
        <p className={cn('mt-2.5 line-clamp-2 text-[13.5px] leading-[1.9]', featured ? 'text-white/68' : 'text-ink-muted')}>{newsExcerpt(post)}</p>

        <Link href={href} className="mt-auto flex items-center gap-3 self-start pt-6 text-[12.5px] font-semibold no-underline" aria-label={newsTitle(post)}>
          <span className={featured ? 'text-white' : 'text-ink group-hover:text-coral transition-colors'}>{t.news.readMore}</span>
          <CircleArrow light={featured} />
        </Link>
      </article>
    </Reveal>
  );
}
