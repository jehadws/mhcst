import { cn } from '@/lib/utils';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2.5 rounded-site-button border font-semibold text-[13.5px] leading-normal whitespace-nowrap',
    'transition-[transform,background-color,color,border-color,box-shadow] duration-[220ms] ease-[cubic-bezier(.22,1,.36,1)]',
    'motion-safe:hover:-translate-y-[1px] active:scale-[0.985]',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral',
  ],
  {
    variants: {
      variant: {
        dark: 'border-transparent bg-ink text-white shadow-[0_6px_18px_rgb(11_26_51/0.18)] hover:bg-ink-2 hover:shadow-[0_10px_24px_rgb(11_26_51/0.24)]',
        accent: 'border-transparent bg-coral text-white shadow-[0_6px_18px_rgb(29_91_214/0.28)] hover:bg-coral-hover hover:shadow-[0_10px_24px_rgb(29_91_214/0.36)]',
        light: 'border-transparent bg-white text-ink shadow-[0_6px_18px_rgb(11_26_51/0.14)] hover:bg-cream',
        'outline-light': 'border-white/35 bg-white/5 text-white backdrop-blur-xs hover:bg-white hover:text-ink',
      },
      size: {
        default: 'px-[22px] py-[13px]',
        small: 'px-[16px] py-[9.5px] text-[12.5px]',
      },
    },
    defaultVariants: {
      variant: 'dark',
      size: 'default',
    },
  },
);

export interface SiteButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function SiteButton({ className, variant, size, asChild = false, ...props }: SiteButtonProps) {
  const Comp = asChild ? Slot : 'button';

  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { buttonVariants };
