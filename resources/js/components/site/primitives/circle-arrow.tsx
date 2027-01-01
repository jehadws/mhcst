import { cn } from '@/lib/utils';

interface CircleArrowProps {
  light?: boolean;
  className?: string;
}

/** 38px outlined arrow disc that inverts on hover. Decorative — the parent link carries the label. */
export function CircleArrow({ light = false, className }: CircleArrowProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid size-[36px] shrink-0 place-items-center rounded-full border text-[15px] transition-[background-color,color,border-color,transform] duration-250 group-hover:scale-105',
        light
          ? 'group-hover:text-ink border-white/35 bg-white/10 text-white group-hover:border-white group-hover:bg-white'
          : 'border-line-strong text-ink group-hover:border-ink group-hover:bg-ink group-hover:text-white',
        className,
      )}
    >
      ↗
    </span>
  );
}
