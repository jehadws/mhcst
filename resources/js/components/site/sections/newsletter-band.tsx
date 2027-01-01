import { useSite } from '@/context/site-context';
import { router } from '@inertiajs/react';
import { Check, LoaderCircle } from 'lucide-react';
import { useState } from 'react';

/** Kit's newsletter row: heading on one side, single-field subscribe form on the other. */
export function NewsletterBand() {
  const { t } = useSite();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      return;
    }
    setSubmitting(true);

    router.post(
      route('newsletter.subscribe'),
      { email },
      {
        onSuccess: () => {
          setDone(true);
          setSubmitting(false);
        },
        onError: () => {
          setSubmitting(false);
        },
      },
    );
  };

  return (
    <section className="bg-paper site-md:py-[90px] py-[70px]">
      <div className="site-container flex flex-wrap items-end justify-between gap-[35px]">
        <div className="max-w-[520px] min-w-0">
          <span className="font-site-latin text-teal-dark block text-[10px] font-bold tracking-[0.13em]">MHCST / NOTES</span>
          <h2 className="m-0 mt-4 text-[clamp(2.1rem,5vw,3.4rem)] leading-[1.24] font-semibold tracking-[-0.06em]">{t.newsletter.title}</h2>
          <p className="text-ink-muted m-0 mt-4 text-[15px] leading-[2.05]">{t.newsletter.subtitle}</p>
        </div>

        {done ? (
          <p className="border-line text-teal-dark flex items-center gap-2 border-t pt-4 text-[13px] font-semibold">
            <Check className="size-4" aria-hidden="true" />
            {t.newsletter.success}
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="w-full max-w-[460px] pt-2">
            <label htmlFor="newsletter-email" className="text-ink-muted mb-2 block text-[12px]">
              {t.newsletter.emailPlaceholder}
            </label>
            <div className="flex gap-2">
              <input
                id="newsletter-email"
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="border-line bg-cream text-ink focus:border-coral focus:ring-coral/15 min-w-0 flex-1 rounded-[10px] border px-4 py-[12px] text-[14px] transition-[border-color,box-shadow] outline-none focus:bg-white focus:ring-3"
              />
              <button
                type="submit"
                disabled={submitting}
                className="bg-ink hover:bg-ink-2 inline-flex items-center justify-center gap-2 rounded-[10px] border border-transparent px-[22px] py-[12px] text-[13.5px] font-semibold whitespace-nowrap text-white shadow-[0_6px_16px_rgb(11_26_51/0.18)] transition-[background-color,transform] hover:-translate-y-[1px] disabled:opacity-50"
              >
                {submitting ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
                {submitting ? t.newsletter.subscribing : t.newsletter.subscribe}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
