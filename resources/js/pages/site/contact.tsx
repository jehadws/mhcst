import { SeoHead } from '@/components/seo-head';
import { InnerHero } from '@/components/site/primitives/inner-hero';
import { InnerSection } from '@/components/site/primitives/inner-section';
import { FaqList } from '@/components/site/sections/faq-list';
import { CtaBand } from '@/components/site/sections/cta-band';
import { SiteLayout } from '@/components/site/site-layout';
import { useSite } from '@/context/site-context';
import { useSiteSettings } from '@/hooks/use-site-settings';
import { cn } from '@/lib/utils';
import { Link, router } from '@inertiajs/react';
import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

interface FaqItem {
  question: string;
  answer: string;
}

interface DepartmentContact {
  id: number;
  name: string;
  name_en?: string | null;
  slug?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
}

interface Props {
  departments?: DepartmentContact[];
  faqs?: FaqItem[];
}

const inputClass =
  'w-full rounded-[10px] border border-line bg-paper px-3.5 py-[11px] text-[14px] text-ink outline-none transition-[border-color,box-shadow,background-color] focus:border-coral focus:bg-white focus:ring-3 focus:ring-coral/15';
const labelClass = 'mb-2 block text-[12px] text-ink-muted';

export default function PublicContactPage({ departments = [], faqs = [] }: Props) {
  const { t, locale } = useSite();
  const settings = useSiteSettings();
  const isAr = locale === 'ar';

  const contactPhone = settings.contact_phone || '+218 91 234 5678';
  const contactEmail = settings.contact_email || 'info@mhcst.edu.ly';
  const address = settings.address || t.location.address;

  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    router.post(route('contact.store'), form, {
      onSuccess: () => {
        toast.success(t.enroll.successTitle);
        setForm({ name: '', email: '', phone: '', subject: '', message: '' });
        setSubmitting(false);
      },
      onError: () => {
        toast.error(isAr ? 'حدث خطأ، يرجى المحاولة لاحقاً' : 'Something went wrong, please try again.');
        setSubmitting(false);
      },
    });
  };

  const details = [
    { label: t.location.email, value: contactEmail, href: `mailto:${contactEmail}`, ltr: true },
    { label: t.location.phone, value: contactPhone, href: `tel:${contactPhone.replace(/\s/g, '')}`, ltr: true },
    {
      label: isAr ? 'العنوان' : 'Address',
      value: address,
      href: `https://maps.google.com/?q=${encodeURIComponent(address)}`,
      external: true,
      ltr: false,
    },
    {
      label: 'WhatsApp',
      value: t.location.whatsapp,
      href: `https://wa.me/${(settings.whatsapp_number || contactPhone).replace(/\D/g, '')}`,
      external: true,
      ltr: true,
    },
  ];

  return (
    <>
      <SeoHead title={t.nav.contact} description={isAr ? `تواصل مع ${t.brandFull}` : `Contact ${t.brandFull}`} />
      <SiteLayout>
        <InnerHero index="08" eyebrow={t.nav.contact} title={t.location.title} intro={t.location.subtitle} />

        <InnerSection tone="cream" kicker={t.enroll.title} title={t.enroll.title} lead={t.enroll.subtitle}>
          <div className="site-lg:grid site-lg:grid-cols-2 site-lg:gap-[100px]">
            <form onSubmit={handleSubmit} className="site-card p-7 site-md:p-8">
              <label className={labelClass} htmlFor="c-name">
                {t.enroll.name} *
              </label>
              <input id="c-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />

              <label className={cn(labelClass, 'mt-6')} htmlFor="c-phone">
                {t.enroll.phone} *
              </label>
              <input
                id="c-phone"
                required
                dir="ltr"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputClass}
              />

              <label className={cn(labelClass, 'mt-6')} htmlFor="c-email">
                {t.enroll.email}
              </label>
              <input
                id="c-email"
                type="email"
                dir="ltr"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputClass}
              />

              <label className={cn(labelClass, 'mt-6')} htmlFor="c-message">
                {t.enroll.message}
              </label>
              <textarea
                id="c-message"
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className={cn(inputClass, 'resize-y')}
              />

              <button
                type="submit"
                disabled={submitting}
                className="bg-ink hover:bg-teal-dark mt-8 w-full rounded-[10px] py-[14px] text-[13.5px] font-semibold text-white shadow-[0_6px_18px_rgb(11_26_51/0.18)] transition-[background-color,transform] hover:-translate-y-[1px] disabled:opacity-60"
              >
                {submitting ? t.enroll.submitting : t.enroll.submit}
              </button>
            </form>

            <div className="site-lg:mt-0 mt-10">
              <div className="border-line border-t">
                {details.map((d) => (
                  <a
                    key={d.label}
                    href={d.href}
                    target={d.external ? '_blank' : undefined}
                    rel={d.external ? 'noopener noreferrer' : undefined}
                    className="border-line flex flex-col border-b py-4 no-underline transition-colors hover:bg-white/60"
                  >
                    <small className="text-coral mb-1 text-[10px] font-bold">{d.label}</small>
                    <strong className="font-site-latin text-ink text-[15px] font-semibold">
                      <span dir={d.ltr ? 'ltr' : undefined}>{d.value}</span>
                    </strong>
                  </a>
                ))}
              </div>
              <div className="border-line border-t pt-6">
                <span className="text-coral text-[10px] font-bold tracking-[0.1em]">{t.location.hours}</span>
                <p className="font-site-latin text-ink mt-2 text-[14px] font-semibold">
                  <span dir="ltr">{t.location.hoursValue}</span>
                </p>
              </div>
            </div>
          </div>
        </InnerSection>

        <section className="bg-paper site-md:py-[110px] py-[75px]" aria-labelledby="map-heading">
          <div className="site-container">
            <div className="mb-9 flex flex-wrap items-end justify-between gap-6">
              <h2 id="map-heading" className="m-0 text-[clamp(2.1rem,5vw,3.4rem)] leading-[1.24] font-semibold tracking-[-0.06em]">
                {isAr ? 'تجدنا هنا' : 'Find us here'} <span className="text-teal">{t.location.address}</span>
              </h2>
              <div className="flex flex-col items-start gap-3">
                <p className="text-ink-muted m-0 max-w-[330px] text-[13px] leading-[2]">{t.location.addressLine}</p>
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-coral hover:text-ink inline-flex items-center gap-1.5 text-[12px] font-bold transition-colors"
                >
                  {isAr ? 'فتح في خرائط Google' : 'Open in Google Maps'}
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
            <iframe
              src="https://www.openstreetmap.org/export/embed.html?bbox=13.1,32.8,13.3,32.95&layer=mapnik&marker=32.8872,13.1913"
              width="100%"
              height="420"
              style={{ border: 0 }}
              loading="lazy"
              title={isAr ? 'موقع الكلية' : 'College location'}
              className="border-line block w-full rounded-[18px] border shadow-[var(--shadow-card-subtle)]"
            />
          </div>
        </section>

        {departments.some((d) => d.email || d.phone || d.address) && (() => {
          const contactDepts = departments.filter((d) => d.email || d.phone || d.address);
          return (
            <InnerSection
              tone="paper"
              kicker={isAr ? 'تواصل مع الأقسام' : 'Department Directory'}
              title={isAr ? 'معلومات التواصل حسب القسم' : 'Department contacts'}
            >
              <div
                className={cn(
                  'grid gap-4',
                  contactDepts.length === 4 ? 'site-md:grid-cols-2' : contactDepts.length <= 2 ? 'site-md:grid-cols-2' : 'site-md:grid-cols-2 site-lg:grid-cols-3',
                )}
              >
                {contactDepts.map((dept) => (
                  <article key={dept.id} className="site-card site-card-interactive p-6">
                    <h3 className="text-ink m-0 text-[16px] font-semibold">
                      <Link href={`/departments/${dept.slug || dept.id}`} className="hover:text-teal-dark transition-colors">
                        {isAr ? dept.name : dept.name_en || dept.name}
                      </Link>
                    </h3>
                    <div className="text-ink-muted mt-3 space-y-1.5 text-[12px]">
                      {dept.email ? (
                        <p className="m-0">
                          <a href={`mailto:${dept.email}`} className="hover:text-teal-dark" dir="ltr">
                            {dept.email}
                          </a>
                        </p>
                      ) : null}
                      {dept.phone ? (
                        <p className="m-0">
                          <a href={`tel:${dept.phone.replace(/\s/g, '')}`} className="hover:text-teal-dark" dir="ltr">
                            {dept.phone}
                          </a>
                        </p>
                      ) : null}
                      {dept.address ? <p className="m-0">{dept.address}</p> : null}
                    </div>
                  </article>
                ))}
              </div>
            </InnerSection>
          );
        })()}

        <FaqList items={faqs} />

        <CtaBand />
      </SiteLayout>
    </>
  );
}
