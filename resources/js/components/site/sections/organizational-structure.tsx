import { Reveal } from '@/components/site/primitives/reveal';
import { useSite } from '@/context/site-context';
import { cn } from '@/lib/utils';

type BilingualLabel = {
  ar: string;
  en: string;
};

type UnitPair = [BilingualLabel, BilingualLabel];

type DirectorateGroup = {
  id: string;
  title: BilingualLabel;
  head: BilingualLabel;
  headerBg: string;
  surfaceBg: string;
  borderColor: string;
  accentLine: string;
  headBorder: string;
  unitHoverBorder: string;
  rows: UnitPair[];
};

const COUNCIL = {
  title: { ar: 'المجلس العلمي للكلية', en: 'College Scientific Council' },
  subtitle: { ar: 'أعضاء المجلس العلمي للكلية', en: 'Members of the College Scientific Council' },
};

const DEAN: BilingualLabel = {
  ar: 'عميد الكلية',
  en: 'Dean of the College',
};

const LEADERSHIP_DIRECTORY: Array<{ role: BilingualLabel; name: BilingualLabel; group: 'exec' | 'dept' }> = [
  {
    role: { ar: 'عميد الكلية', en: 'Dean of the College' },
    name: { ar: 'د. عبدالفتاح محمد أرحومه', en: 'Dr. Abdulfattah M. Erhuma' },
    group: 'exec',
  },
  { role: { ar: 'رئيس قسم الشؤون العلمية', en: 'Head of Scientific Affairs' }, name: { ar: 'د. محمد نوير', en: 'Dr. Mohamed Nweir' }, group: 'exec' },
  {
    role: { ar: 'مدير مكتب الجودة', en: 'Director of Quality Office' },
    name: { ar: 'أ. محمد علي الرابطي', en: 'Mr. Mohamed Ali Al-Rabti' },
    group: 'exec',
  },
  {
    role: { ar: 'رئيس شؤون أعضاء هيئة التدريس', en: 'Head of Faculty Affairs' },
    name: { ar: 'أ. عبدالقادر علي اشتيوي', en: 'Mr. Abdulqader Ali Eshtiwi' },
    group: 'exec',
  },
  { role: { ar: 'مسجل الكلية', en: 'College Registrar' }, name: { ar: 'م. إسراء عمر عبدالله', en: 'Eng. Esraa Omar Abdullah' }, group: 'exec' },
  {
    role: { ar: 'رئيس القسم المالي', en: 'Head of Financial Affairs' },
    name: { ar: 'أ. أساور عبدالباسط', en: 'Ms. Asawer Abdulbaset' },
    group: 'exec',
  },
  {
    role: { ar: 'رئيس قسم تقنيات الحاسوب', en: 'Head of Computer Technologies' },
    name: { ar: 'أ. حسن أحمد مادي', en: 'Mr. Hassan Ahmed Madi' },
    group: 'dept',
  },
  {
    role: { ar: 'رئيس قسم السلامة والصحة المهنية', en: 'Head of Occupational Safety & Health' },
    name: { ar: 'أ.د. أبوبكر علي أبوشيته', en: 'Prof. Abubaker Ali Abusheita' },
    group: 'dept',
  },
  {
    role: { ar: 'رئيس قسم تقنيات النفط والغاز', en: 'Head of Oil & Gas Technologies' },
    name: { ar: 'أ. عبدالله الشوبكي', en: 'Mr. Abdullah Al-Shoubaki' },
    group: 'dept',
  },
  {
    role: { ar: 'رئيس قسم العلوم الإدارية والمالية', en: 'Head of Admin & Financial Sciences' },
    name: { ar: 'أ. أحمد العجيلي', en: 'Mr. Ahmed Al-Ajili' },
    group: 'dept',
  },
];

// Right side in RTL (start side in logical flow)
const START_OFFICES: BilingualLabel[] = [
  { ar: 'مدير مكتب ضمان الجودة وتقييم الأداء', en: 'Director of Quality Assurance & Performance Evaluation Office' },
  { ar: 'مدير مكتب شؤون أعضاء هيئة التدريس', en: 'Director of Faculty Affairs Office' },
  { ar: 'مدير مكتب البحث العلمي', en: 'Director of Scientific Research Office' },
  { ar: 'مدير مكتب المجتمع والبيئة', en: 'Director of Community & Environment Office' },
];

// Left side in RTL (end side in logical flow)
const END_OFFICES: BilingualLabel[] = [
  { ar: 'مدير مكتب المراجعة الداخلية', en: 'Director of Internal Audit Office' },
  { ar: 'مدير مكتب أمانة السر', en: 'Director of Secretariat Office' },
  { ar: 'المستشار القانوني', en: 'Legal Advisor' },
];

// Ordered right-to-left in RTL (start-to-end in logical flow), matching the official chart
const DIRECTORATES: DirectorateGroup[] = [
  {
    id: 'admin-financial',
    title: { ar: 'إدارة الشؤون الإدارية والمالية', en: 'Administrative & Financial Affairs' },
    head: { ar: 'مدير إدارة الشؤون الإدارية والمالية', en: 'Director of Administrative & Financial Affairs' },
    headerBg: 'bg-[#b37a27]',
    surfaceBg: 'bg-[#f8f2e7]',
    borderColor: 'border-[#dcc196]',
    accentLine: 'bg-[#b37a27]/45',
    headBorder: 'border-[#c99b52]',
    unitHoverBorder: 'hover:border-[#b37a27]',
    rows: [
      [
        { ar: 'رئيس وحدة الشؤون المالية', en: 'Head of Financial Affairs Unit' },
        { ar: 'رئيس وحدة الشؤون الإدارية والمالية', en: 'Head of Administrative & Financial Affairs Unit' },
      ],
      [
        { ar: 'رئيس وحدة المشتريات', en: 'Head of Procurement Unit' },
        { ar: 'رئيس وحدة التوثيق والمعلومات', en: 'Head of Documentation & Information Unit' },
      ],
      [
        { ar: 'رئيس وحدة الخدمات والصيانة', en: 'Head of Services & Maintenance Unit' },
        { ar: 'رئيس وحدة الأمن والسلامة', en: 'Head of Security & Safety Unit' },
      ],
    ],
  },
  {
    id: 'scientific',
    title: { ar: 'إدارة الشؤون العلمية', en: 'Scientific Affairs Directorate' },
    head: { ar: 'مدير إدارة الشؤون العلمية', en: 'Director of Scientific Affairs' },
    headerBg: 'bg-[#255c8a]',
    surfaceBg: 'bg-[#edf3f8]',
    borderColor: 'border-[#b9cde0]',
    accentLine: 'bg-[#255c8a]/45',
    headBorder: 'border-[#5a85aa]',
    unitHoverBorder: 'hover:border-[#255c8a]',
    rows: [
      [
        { ar: 'رئيس قسم الأعمال الإدارية والمالية', en: 'Head of Administrative & Financial Business Dept.' },
        { ar: 'رئيس قسم تقنيات الحاسوب', en: 'Head of Computer Technology Dept.' },
      ],
      [
        { ar: 'رئيس قسم تقنيات النفط والغاز', en: 'Head of Oil & Gas Technology Dept.' },
        { ar: 'رئيس قسم الصحة والسلامة المهنية', en: 'Head of Occupational Health & Safety Dept.' },
      ],
      [
        { ar: 'المجلة العلمية', en: 'Scientific Journal' },
        { ar: 'المكتبة', en: 'The Library' },
      ],
    ],
  },
  {
    id: 'registrar',
    title: { ar: 'المسجل العام', en: 'General Registrar' },
    head: { ar: 'المسجل العام', en: 'General Registrar' },
    headerBg: 'bg-[#1a5a55]',
    surfaceBg: 'bg-[#ebf3f1]',
    borderColor: 'border-[#b4d1cb]',
    accentLine: 'bg-[#1a5a55]/45',
    headBorder: 'border-[#4d8781]',
    unitHoverBorder: 'hover:border-[#1a5a55]',
    rows: [
      [
        { ar: 'رئيس قسم الدراسة والامتحانات', en: 'Head of Study & Examinations Dept.' },
        { ar: 'رئيس وحدة القبول والتسجيل', en: 'Head of Admissions & Registration Unit' },
      ],
      [
        { ar: 'رئيس وحدة الخريجين', en: 'Head of Graduates Unit' },
        { ar: 'رئيس وحدة شؤون الطلبة', en: 'Head of Student Affairs Unit' },
      ],
    ],
  },
  {
    id: 'public-relations',
    title: { ar: 'مكتب العلاقات العامة', en: 'Public Relations Office' },
    head: { ar: 'مدير مكتب العلاقات العامة والتعاون', en: 'Director of Public Relations & Cooperation' },
    headerBg: 'bg-[#6b4585]',
    surfaceBg: 'bg-[#f3eef7]',
    borderColor: 'border-[#cbbad9]',
    accentLine: 'bg-[#6b4585]/45',
    headBorder: 'border-[#8f6ea6]',
    unitHoverBorder: 'hover:border-[#6b4585]',
    rows: [
      [
        { ar: 'رئيس وحدة التعاون المحلي والدولي', en: 'Head of Local & International Cooperation Unit' },
        { ar: 'رئيس وحدة الإعلام', en: 'Head of Media Unit' },
      ],
    ],
  },
];

function BranchConnector({ count, side }: { count: 3 | 4; side: 'start' | 'end' }) {
  // Aligns curves vertically with CSS grid row centers (grid-rows-4 / grid-rows-3)
  const ys = count === 4 ? [12.5, 37.5, 62.5, 87.5] : [16.67, 50, 83.33];
  // Paths are authored assuming lines leave the box on the right (x=48) and reach targets on the left (x=2).
  // The start-side connector sits to the left of the Dean in LTR and to the right in RTL.
  const flip = side === 'start' ? 'rtl:scale-x-[-1]' : 'ltr:scale-x-[-1]';

  return (
    <svg viewBox="0 0 48 100" preserveAspectRatio="none" aria-hidden="true" className={cn('text-ink/40 h-full w-12 shrink-0 overflow-visible', flip)}>
      {ys.map((y) => (
        <path key={y} d={`M 48 50 C 26 50, 26 ${y}, 4 ${y}`} fill="none" stroke="currentColor" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}

function DownArrowHead({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 8" aria-hidden="true" className={cn('h-2 w-3 shrink-0 fill-current', className)}>
      <path d="M6 8L0 0h12L6 8z" />
    </svg>
  );
}

function OfficeNode({ label }: { label: string }) {
  return (
    <div className="border-line bg-cream text-ink hover:border-teal-dark/60 flex h-full min-h-[48px] items-center justify-center rounded-[2px] border px-3.5 py-2.5 text-center text-[12px] leading-[1.45] font-semibold transition-colors">
      {label}
    </div>
  );
}

export function OrganizationalStructure() {
  const { locale, tr } = useSite();
  const isAr = locale === 'ar';

  return (
    <section
      id="organizational-structure"
      aria-labelledby="org-structure-heading"
      className="bg-paper border-line site-md:py-[110px] border-t py-[75px]"
    >
      <div className="site-md:w-[min(1340px,calc(100%-48px))] site-lg:w-[min(1340px,calc(100%-64px))] mx-auto w-[min(1340px,calc(100%-40px))]">
        <Reveal>
          <div className="mx-auto max-w-[760px] text-center">
            <span className="text-teal-dark ltr:font-site-latin text-[11px] font-bold ltr:tracking-[0.13em] ltr:uppercase rtl:tracking-normal">
              {isAr ? 'الحوكمة والإدارة' : 'Governance & Leadership'}
            </span>
            <h2
              id="org-structure-heading"
              className="m-0 mt-3 mb-4 text-[clamp(2rem,4.6vw,3.1rem)] leading-[1.28] font-semibold ltr:leading-[1.18] ltr:tracking-[-0.04em] rtl:tracking-normal"
            >
              {isAr ? 'الهيكل ' : 'Organizational '}
              <span className="text-teal">{isAr ? 'التنظيمي' : 'Structure'}</span>
            </h2>
            <p className="text-ink-muted m-0 mx-auto max-w-[580px] text-[15px] leading-[2]">
              {isAr
                ? 'تنظيم المكاتب الاستشارية والإدارات والوحدات والأقسام العلمية التابعة لعمادة كلية المعايير الحديثة للعلوم والتقنية.'
                : 'Hierarchy of advisory offices, directorates, units, and academic departments under the Dean of MHCST.'}
            </p>
          </div>
        </Reveal>

        <Reveal delay="delay" className="site-md:mt-14 mt-12">
          {/* Tier 1: Scientific Council */}
          <div className="flex flex-col items-center">
            <div className="bg-ink border-ink border-t-coral w-full max-w-[330px] rounded-[2px] border border-t-[3px] px-6 py-4 text-center text-white">
              <h3 className="m-0 text-[16px] leading-[1.4] font-bold">{tr(COUNCIL.title)}</h3>
              <p className="m-0 mt-1 text-[12px] text-white/75">{tr(COUNCIL.subtitle)}</p>
            </div>

            {/* Vertical connector to Dean */}
            <div className="flex flex-col items-center py-0.5" aria-hidden="true">
              <span className="bg-ink/70 block h-7 w-[3px]" />
              <DownArrowHead className="text-ink/70 -mt-px" />
            </div>
          </div>

          {/* Tier 2: Desktop tree (Start offices — Dean — End offices) */}
          <div className="site-lg:flex hidden items-stretch justify-center">
            <div className="grid max-w-[340px] flex-1 grid-rows-4 gap-2.5">
              {START_OFFICES.map((office) => (
                <OfficeNode key={office.en} label={tr(office)} />
              ))}
            </div>

            <div className="flex items-stretch py-0">
              <BranchConnector count={4} side="start" />
            </div>

            <div className="flex shrink-0 items-center">
              <div className="bg-teal-dark border-teal-dark w-[220px] rounded-[2px] border px-6 py-6 text-center text-white">
                <h3 className="m-0 text-[18px] leading-[1.35] font-bold">{tr(DEAN)}</h3>
              </div>
            </div>

            <div className="flex items-stretch py-0">
              <BranchConnector count={3} side="end" />
            </div>

            <div className="grid max-w-[340px] flex-1 grid-rows-3 gap-2.5">
              {END_OFFICES.map((office) => (
                <OfficeNode key={office.en} label={tr(office)} />
              ))}
            </div>
          </div>

          {/* Tier 2: Mobile / Tablet stacked layout */}
          <div className="site-lg:hidden flex flex-col items-center">
            <div className="bg-teal-dark border-teal-dark w-full max-w-[300px] rounded-[2px] border px-6 py-4 text-center text-white">
              <h3 className="m-0 text-[17px] leading-[1.35] font-bold">{tr(DEAN)}</h3>
            </div>

            <div className="bg-ink/30 h-5 w-px" aria-hidden="true" />

            <div className="border-line bg-cream/60 w-full rounded-[2px] border p-4">
              <p className="text-ink-muted m-0 mb-3 text-center text-[11px] font-bold tracking-[0.06em]">
                {isAr ? 'مكاتب تابعة لعميد الكلية' : 'Offices Reporting to the Dean'}
              </p>
              <div className="site-md:grid-cols-2 grid grid-cols-1 gap-2.5">
                {[...START_OFFICES, ...END_OFFICES].map((office) => (
                  <OfficeNode key={office.en} label={tr(office)} />
                ))}
              </div>
            </div>
          </div>

          {/* Bus connector: Desktop only (connects Dean center down to each of the 4 directorate headers) */}
          <div className="site-lg:block hidden" aria-hidden="true">
            <div className="flex justify-center">
              <span className="bg-ink/35 block h-7 w-[1.5px]" />
            </div>
            <div className="grid grid-cols-4 gap-4">
              {DIRECTORATES.map((group, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === DIRECTORATES.length - 1;
                return (
                  <div key={group.id} className="relative flex h-7 flex-col items-center">
                    <span
                      className={cn('bg-ink/35 absolute top-0 h-[1.5px]', isFirst ? 'start-1/2 -end-2' : isLast ? '-start-2 end-1/2' : '-inset-x-2')}
                    />
                    <span className="bg-ink/35 block h-full w-[1.5px]" />
                    <DownArrowHead className="text-ink/45 -mt-px" />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Vertical spacer on mobile/tablet */}
          <div className="site-lg:hidden flex flex-col items-center py-1" aria-hidden="true">
            <span className="bg-ink/30 block h-5 w-px" />
            <DownArrowHead className="text-ink/40 -mt-px" />
          </div>

          {/* Tier 3: 4 Directorates & Offices */}
          <div className="site-md:grid-cols-2 site-lg:grid-cols-4 grid grid-cols-1 items-stretch gap-4">
            {DIRECTORATES.map((group) => (
              <article key={group.id} className={cn('flex flex-col overflow-hidden rounded-[2px] border', group.borderColor, group.surfaceBg)}>
                <header className={cn('px-3 py-2.5 text-center text-white', group.headerBg)}>
                  <h4 className="m-0 text-[13.5px] leading-[1.45] font-bold">{tr(group.title)}</h4>
                </header>

                <div className="flex flex-1 flex-col p-3 pt-3.5">
                  {/* Directorate head node */}
                  <div
                    className={cn(
                      'bg-paper text-ink mx-auto w-full rounded-[2px] border px-2.5 py-2.5 text-center text-[12px] leading-[1.45] font-bold',
                      group.headBorder,
                    )}
                  >
                    {tr(group.head)}
                  </div>

                  {/* Stem from head into sub-unit tree */}
                  <div className="flex justify-center" aria-hidden="true">
                    <span className={cn('block h-3.5 w-[1.5px]', group.accentLine)} />
                  </div>

                  {/* Sub-unit pairs connected to central vertical spine */}
                  <div className="flex flex-col gap-2.5">
                    {group.rows.map(([first, second], rowIndex) => {
                      const isLastRow = rowIndex === group.rows.length - 1;
                      return (
                        <div key={first.en} className="grid grid-cols-[1fr_16px_1fr] items-stretch">
                          <div
                            className={cn(
                              'bg-paper border-line text-ink flex min-h-[50px] items-center justify-center rounded-[2px] border px-2 py-2 text-center text-[11px] leading-[1.4] font-semibold transition-colors',
                              group.unitHoverBorder,
                            )}
                          >
                            {tr(first)}
                          </div>

                          <div className="relative flex items-center justify-center" aria-hidden="true">
                            {/* Vertical spine extending upward between rows */}
                            <span
                              className={cn(
                                'absolute left-1/2 w-[1.5px] -translate-x-1/2',
                                group.accentLine,
                                isLastRow ? 'top-0 bottom-1/2' : 'top-0 -bottom-2.5',
                              )}
                            />
                            {/* Horizontal connector bar linking both unit cards */}
                            <span className={cn('h-[1.5px] w-full', group.accentLine)} />
                          </div>

                          <div
                            className={cn(
                              'bg-paper border-line text-ink flex min-h-[50px] items-center justify-center rounded-[2px] border px-2 py-2 text-center text-[11px] leading-[1.4] font-semibold transition-colors',
                              group.unitHoverBorder,
                            )}
                          >
                            {tr(second)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </Reveal>

        {/* Official Leadership Directory */}
        <Reveal delay="delay" className="site-md:mt-16 mt-12">
          <div className="mb-8 text-center">
            <span className="text-coral ltr:font-site-latin text-[11px] font-bold ltr:tracking-[0.13em] ltr:uppercase rtl:tracking-normal">
              {isAr ? 'القيادة الأكاديمية والإدارية' : 'Academic & Executive Leadership'}
            </span>
            <h3 className="m-0 mt-2 text-[clamp(1.45rem,3vw,2rem)] font-semibold">
              {isAr ? 'إدارة الكلية ورؤساء الأقسام' : 'College Leadership & Department Heads'}
            </h3>
          </div>

          <div className="site-md:grid-cols-2 site-lg:grid-cols-3 grid grid-cols-1 gap-3.5">
            {LEADERSHIP_DIRECTORY.map((person) => (
              <article key={person.role.en} className="site-card flex items-center gap-3.5 p-4">
                <span
                  className={cn(
                    'grid size-10 shrink-0 place-items-center rounded-xl text-sm font-bold',
                    person.group === 'exec' ? 'bg-ink text-white' : 'bg-coral/12 text-coral',
                  )}
                >
                  {tr(person.name).trim().charAt(0)}
                </span>
                <div className="min-w-0">
                  <p className="text-ink m-0 truncate text-[14px] leading-snug font-bold">{tr(person.name)}</p>
                  <p className="text-ink-muted m-0 mt-0.5 truncate text-[12px] font-medium">{tr(person.role)}</p>
                </div>
              </article>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
