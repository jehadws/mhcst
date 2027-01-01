import { SeoHead } from '@/components/seo-head';
import { InnerHero } from '@/components/site/primitives/inner-hero';
import { InnerSection } from '@/components/site/primitives/inner-section';
import { CtaBand } from '@/components/site/sections/cta-band';
import { SiteLayout } from '@/components/site/site-layout';
import { useSite } from '@/context/site-context';
import { cn } from '@/lib/utils';
import { BookOpen, ExternalLink, Search } from 'lucide-react';
import { useMemo, useState } from 'react';

interface ResourceItem {
  id: number;
  type: 'textbook' | 'reference' | 'journal' | 'database' | 'ebook';
  title: string;
  author?: string | null;
  isbn?: string | null;
  url?: string | null;
  is_digital: boolean;
  is_required: boolean;
  copies_available?: number | null;
  department?: { id: number; name: string; name_en?: string | null } | null;
  subject?: { id: number; code: string; name: string; name_en?: string | null } | null;
}

interface DepartmentOption {
  id: number;
  name: string;
  name_en?: string | null;
}

interface Props {
  resources?: ResourceItem[];
  departments?: DepartmentOption[];
}

const resourceTypes: Record<string, { ar: string; en: string }> = {
  all: { ar: 'الكل', en: 'All' },
  textbook: { ar: 'كتب مقررة', en: 'Textbooks' },
  reference: { ar: 'مراجع', en: 'References' },
  journal: { ar: 'مجلات علمية', en: 'Journals' },
  database: { ar: 'قواعد بيانات', en: 'Databases' },
  ebook: { ar: 'كتب إلكترونية', en: 'E-Books' },
};

export default function PublicLibraryPage({ resources = [], departments = [] }: Props) {
  const { locale } = useSite();
  const isAr = locale === 'ar';

  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [departmentId, setDepartmentId] = useState('all');
  const [digitalOnly, setDigitalOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resources.filter((item) => {
      if (type !== 'all' && item.type !== type) return false;
      if (departmentId !== 'all' && String(item.department?.id ?? '') !== departmentId) return false;
      if (digitalOnly && !item.is_digital) return false;
      if (!q) return true;
      return [item.title, item.author, item.isbn, item.subject?.name, item.subject?.name_en, item.subject?.code, item.department?.name, item.department?.name_en]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [resources, query, type, departmentId, digitalOnly]);

  return (
    <>
      <SeoHead
        title={isAr ? 'المكتبة الرقمية' : 'Digital Library'}
        description={
          isAr
            ? 'دليل الكتب والمراجع العلمية والمجلات وقواعد البيانات المتاحة لطلاب الكلية.'
            : 'Searchable catalog of textbooks, references, scientific journals, e-books, and databases.'
        }
      />
      <SiteLayout>
        <InnerHero
          index="05"
          eyebrow={isAr ? 'المكتبة ومصادر التعلم' : 'Library & Learning Resources'}
          title={isAr ? 'المكتبة الرقمية والورقية' : 'Digital & reference library'}
          intro={
            isAr
              ? 'ابحث في الكتب المقررة، المراجع التخصصية، المجلات العلمية، وقواعد البيانات المعتمدة حسب القسم أو المادة.'
              : 'Search approved textbooks, references, scientific journals, e-books, and databases by department or course.'
          }
        />

        <InnerSection
          tone="cream"
          kicker={isAr ? 'الفهرس' : 'Catalog'}
          title={isAr ? 'مصادر التعلم المتاحة' : 'Available resources'}
          lead={isAr ? `${filtered.length} مصدر من أصل ${resources.length}` : `${filtered.length} of ${resources.length} resources`}
        >
          <div className="site-card mb-8 space-y-4 p-6">
            <div className="site-md:grid-cols-[1fr_240px_auto] grid gap-4">
              <div className="border-line bg-paper focus-within:border-teal focus-within:ring-teal/15 relative flex items-center rounded-[10px] border px-3 transition-[border-color,box-shadow] focus-within:bg-white focus-within:ring-3">
                <Search className="text-ink-muted size-4 shrink-0" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={isAr ? 'ابحث بالعنوان، المؤلف، ISBN، أو رمز المادة...' : 'Search by title, author, ISBN, or course code...'}
                  className="text-ink placeholder:text-ink-muted/70 w-full border-0 bg-transparent px-3 py-2.5 text-[14px] outline-none"
                />
              </div>

              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                aria-label={isAr ? 'القسم' : 'Department'}
                className="border-line bg-paper text-ink focus:border-teal h-[44px] rounded-[10px] border px-3.5 text-[13px] outline-none"
              >
                <option value="all">{isAr ? 'كل الأقسام' : 'All departments'}</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={String(dept.id)}>
                    {isAr ? dept.name : dept.name_en || dept.name}
                  </option>
                ))}
              </select>

              <label className="text-ink flex cursor-pointer items-center gap-2 text-[13px] font-medium whitespace-nowrap">
                <input type="checkbox" checked={digitalOnly} onChange={(e) => setDigitalOnly(e.target.checked)} className="accent-teal-dark size-4" />
                {isAr ? 'رقمي فقط' : 'Digital only'}
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              {Object.entries(resourceTypes).map(([key, labels]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setType(key)}
                  aria-pressed={type === key}
                  className={cn(
                    'rounded-full border px-4 py-[7px] text-[12px] font-semibold transition-colors',
                    type === key ? 'border-ink bg-ink text-white shadow-xs' : 'border-line text-ink-muted hover:border-coral hover:text-ink bg-paper',
                  )}
                >
                  {labels[isAr ? 'ar' : 'en']}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="border-line border-t py-[60px] text-center">
              <BookOpen className="text-ink-muted/50 mx-auto mb-3 size-8" aria-hidden="true" />
              <h3 className="m-0 text-[20px] font-semibold">{isAr ? 'لا توجد مصادر مطابقة' : 'No matching resources'}</h3>
              <p className="text-ink-muted mt-2 text-[14px]">
                {resources.length === 0
                  ? isAr
                    ? 'لم تُضف مراجع إلى فهرس المكتبة بعد.'
                    : 'No library resources have been published yet.'
                  : isAr
                    ? 'جرّب تغيير كلمات البحث أو الفلاتر.'
                    : 'Try adjusting your search query or filters.'}
              </p>
            </div>
          ) : (
            <div className={cn('grid gap-4', filtered.length <= 2 ? 'site-md:grid-cols-2' : 'site-md:grid-cols-2 site-lg:grid-cols-3')}>
              {filtered.map((item) => {
                const deptName = item.department ? (isAr ? item.department.name : item.department.name_en || item.department.name) : null;
                const subjectName = item.subject ? (isAr ? item.subject.name : item.subject.name_en || item.subject.name) : null;

                return (
                  <article key={item.id} className="site-card site-card-interactive flex h-full flex-col justify-between p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-semibold">
                        <span className="bg-cream text-teal-dark rounded-full px-2.5 py-1">
                          {resourceTypes[item.type]?.[isAr ? 'ar' : 'en'] ?? item.type}
                        </span>
                        {item.is_digital ? (
                          <span className="bg-teal/10 text-teal-dark rounded-full px-2.5 py-1">{isAr ? 'رقمي' : 'Digital'}</span>
                        ) : null}
                        {item.is_required ? (
                          <span className="bg-coral/10 text-coral rounded-full px-2.5 py-1">{isAr ? 'مرجع أساسي' : 'Required'}</span>
                        ) : null}
                      </div>

                      <h3 className="text-ink m-0 mt-3 text-[17px] leading-snug font-semibold">{item.title}</h3>
                      {item.author ? <p className="text-ink-muted m-0 mt-1.5 text-[12px]">{item.author}</p> : null}

                      <div className="text-ink-muted mt-3 space-y-1 text-[11px]">
                        {item.isbn ? (
                          <p className="font-site-latin m-0" dir="ltr">
                            ISBN: {item.isbn}
                          </p>
                        ) : null}
                        {subjectName ? (
                          <p className="m-0">
                            <span className="text-ink font-semibold">{item.subject?.code}</span> — {subjectName}
                          </p>
                        ) : null}
                        {deptName ? <p className="text-teal-dark m-0 font-medium">{deptName}</p> : null}
                      </div>
                    </div>

                    <div className="border-line mt-4 flex items-center justify-between gap-3 border-t pt-3 text-[12px]">
                      {item.copies_available != null && item.copies_available > 0 ? (
                        <span className="text-ink-muted text-[11px]">
                          {isAr ? `${item.copies_available} نسخة متاحة` : `${item.copies_available} copies available`}
                        </span>
                      ) : (
                        <span />
                      )}

                      {item.url ? (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-coral hover:text-ink inline-flex items-center gap-1.5 font-bold transition-colors"
                        >
                          {isAr ? 'فتح المصدر' : 'Open resource'}
                          <ExternalLink className="size-3.5" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </InnerSection>

        <CtaBand />
      </SiteLayout>
    </>
  );
}
