import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Link } from '@inertiajs/react';
import { ArrowUpLeft, ArrowUpRight, Info } from 'lucide-react';
import { useSite } from '@/context/site-context';

export interface CmsGuideLink {
  label: string;
  href: string;
  external?: boolean;
}

interface CmsPageGuideProps {
  where: string;
  description: string;
  links?: CmsGuideLink[];
  variant?: 'default' | 'compact';
}

/**
 * Plain-language banner telling admins why a CMS page or tab exists and where
 * its records are displayed (public site, student portal, or internal only).
 */
export default function CmsPageGuide({ where, description, links = [], variant = 'default' }: CmsPageGuideProps) {
  const { isRTL } = useSite();
  const ExternalArrow = isRTL ? ArrowUpLeft : ArrowUpRight;

  return (
    <div
      className={
        variant === 'compact'
          ? 'bg-muted/40 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs'
          : 'bg-muted/40 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm'
      }
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <Info className="text-primary size-4 shrink-0" aria-hidden="true" />
        <Badge variant="secondary" className="shrink-0 font-semibold">
          {where}
        </Badge>
        <span className="text-muted-foreground">{description}</span>
      </div>

      {links.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {links.map((item) => (
            <Button key={item.href + item.label} variant="outline" size="sm" className="h-7 gap-1 text-xs" asChild>
              {item.external ? (
                <a href={item.href} target="_blank" rel="noopener noreferrer">
                  {item.label}
                  <ExternalArrow className="size-3" />
                </a>
              ) : (
                <Link href={item.href}>{item.label}</Link>
              )}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
