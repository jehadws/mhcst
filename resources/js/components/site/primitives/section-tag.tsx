import { cn } from '@/lib/utils';
import type * as React from 'react';

interface SectionTagProps {
  index: string;
  label: React.ReactNode;
  light?: boolean;
  className?: string;
}

export function SectionTag({ index, label, light = false, className }: SectionTagProps) {
  return (
    <span
      className={cn(
        'ltr:font-site-latin flex items-center gap-[10px] text-[11px] font-bold whitespace-nowrap ltr:tracking-[0.12em] ltr:uppercase rtl:tracking-normal',
        light ? 'text-eyebrow-light' : 'text-teal-dark',
        className,
      )}
    >
      <span className="font-site-latin text-coral text-[11px] tabular-nums" dir="ltr">
        {index}
      </span>
      <span className="bg-coral block h-px w-[34px]" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

interface EyebrowProps {
  children: React.ReactNode;
  light?: boolean;
  className?: string;
}

export function Eyebrow({ children, light = false, className }: EyebrowProps) {
  return (
    <span
      className={cn(
        'ltr:font-site-latin flex items-center gap-[9px] text-[11px] font-bold ltr:tracking-[0.1em] ltr:uppercase rtl:tracking-normal',
        light ? 'text-eyebrow-light' : 'text-teal-dark',
        className,
      )}
    >
      <span className="bg-coral inline-block size-[7px] rounded-full" aria-hidden="true" />
      <span>{children}</span>
    </span>
  );
}
