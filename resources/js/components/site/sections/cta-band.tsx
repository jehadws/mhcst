import { buttonVariants } from '@/components/site/primitives/button';
import { useSite } from '@/context/site-context';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';

export function CtaBand() {
  const { t } = useSite();

  return (
    <section aria-labelledby="cta-heading" className="bg-coral cta-band-surface relative overflow-hidden text-white">
      <div aria-hidden="true" className="pointer-events-none absolute -end-[180px] -top-[180px] size-[520px] rounded-full border border-white/20" />
      <div aria-hidden="true" className="pointer-events-none absolute -end-[110px] -top-[110px] size-[380px] rounded-full border border-white/15" />

      <div className="site-container relative z-10 flex min-h-[415px] flex-col items-start justify-center py-[80px]">
        <span className="ltr:font-site-latin text-[11px] font-semibold text-white/[0.8] ltr:tracking-[0.14em] ltr:uppercase rtl:tracking-normal">
          {t.ctaBanner.eyebrow}
        </span>
        <h2
          id="cta-heading"
          className="text-site-cta m-0 mt-4 max-w-[720px] leading-[1.2] font-semibold ltr:leading-[1.1] ltr:tracking-[-0.04em] rtl:tracking-normal"
        >
          {t.ctaBanner.title}
        </h2>
        <p className="site-md:text-[16px] m-0 mt-5 max-w-[520px] text-[15px] leading-[2] text-white/[0.85]">{t.ctaBanner.description}</p>
        <Link href="/student/register" className={cn(buttonVariants({ variant: 'light' }), 'mt-[34px]')}>
          {t.ctaBanner.button}
        </Link>
      </div>
    </section>
  );
}
