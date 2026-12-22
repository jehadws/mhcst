import { PaginatedData } from '@/types';
import { router } from '@inertiajs/react';

type QueryValue = string | number | boolean | null | undefined;

/**
 * Shared pager for the CMS listing pages. Renders Laravel's paginator
 * `links` and navigates with the full query string intact.
 */
export default function CmsPagination({ paginator, query }: { paginator: PaginatedData<unknown>; query?: Record<string, QueryValue> }) {
  if (paginator.last_page <= 1) return null;

  const withQuery = (url: string) => {
    if (!query) return url;

    const parsed = new URL(url, window.location.origin);
    Object.entries(query).forEach(([key, value]) => {
      if (value === null || value === undefined || value === '') {
        parsed.searchParams.delete(key);
      } else {
        parsed.searchParams.set(key, String(value));
      }
    });

    return `${parsed.pathname}${parsed.search}`;
  };

  return (
    <div className="flex flex-wrap items-center gap-1">
      {paginator.links.map((link, index) => (
        <button
          key={index}
          type="button"
          disabled={!link.url}
          onClick={() => link.url && router.get(withQuery(link.url))}
          className={`rounded-lg px-3 py-1.5 text-sm ${
            link.active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
          } ${!link.url ? 'opacity-50' : ''}`}
          dangerouslySetInnerHTML={{ __html: link.label }}
        />
      ))}
    </div>
  );
}
