import { SeoHead } from '@/components/seo-head';
import { buttonVariants } from '@/components/site/primitives/button';
import { InnerHero } from '@/components/site/primitives/inner-hero';
import { InnerSection } from '@/components/site/primitives/inner-section';
import { CtaBand } from '@/components/site/sections/cta-band';
import { SiteLayout } from '@/components/site/site-layout';
import { useSite } from '@/context/site-context';
import { useSiteSettings } from '@/hooks/use-site-settings';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { ArrowLeft, ArrowUpRight, Building2, GraduationCap, Layers, Mail, MapPin, Phone, Users } from 'lucide-react';

interface CmsLevel {
  id: number;
  year: number;
  section: string;
  capacity: number;
}

interface CmsTeacher {
  id: number;
  name?: string;
  academic_rank?: string | null;
  specialization?: string | null;
  qualification?: string | null;
  email?: string | null;
}

interface CmsPlanSubject {
  id: number;
  code: string;
  name: string;
  name_en?: string | null;
  credits: number;
  theory_hours?: number;
  practical_hours?: number;
  has_lab?: boolean;
  semester?: string | null;
  instruction_language?: string | null;
  description?: string | null;
  pivot?: {
    type?: 'required' | 'elective';
    category?: string | null;
    study_year?: number | null;
  };
}

interface CmsProgramItem {
  id: number;
  name: string;
  name_en?: string | null;
  degree_title: string;
  degree_title_en?: string | null;
  duration_years: number;
  semesters_count: number;
  total_units?: number | null;
  field_training_units?: number | null;
  graduation_project_units?: number | null;
  careers?: string[] | null;
  subjects?: CmsPlanSubject[];
}

interface CmsFacilityItem {
  id: number;
  name: string;
  type: string;
  capacity?: number | null;
  description?: string | null;
}

interface CmsPartnerItem {
  id: number;
  name: string;
  name_en?: string | null;
  pivot?: { scope?: string | null };
}

interface DepartmentDetail {
  id: number;
  name: string;
  name_en?: string | null;
  slug?: string | null;
  image?: string | null;
  description?: string | null;
  vision?: string | null;
  mission?: string | null;
  objectives?: string[] | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  head?: CmsTeacher | null;
  programs?: CmsProgramItem[];
  facilities?: CmsFacilityItem[];
  partners?: CmsPartnerItem[];
  levels?: CmsLevel[];
  students_count?: number;
  subjects_count?: number;
}

interface OtherDepartment {
  id: number;
  name: string;
  name_en?: string | null;
  slug?: string | null;
  image?: string | null;
  description?: string | null;
  vision?: string | null;
  subjects_count?: number;
  programs?: Array<{ id: number; name: string; name_en?: string | null }>;
}

interface Props {
  department: DepartmentDetail;
  faculty?: CmsTeacher[];
  otherDepartments?: OtherDepartment[];
}

const pad = (value: number) => String(value).padStart(2, '0');

const semesterLabelMap: Record<string, { ar: string; en: string }> = {
  first: { ar: 'الفصل الأول', en: 'Semester 1' },
  second: { ar: 'الفصل الثاني', en: 'Semester 2' },
  summer: { ar: 'الفصل الصيفي', en: 'Summer' },
};

const facilityTypeLabels: Record<string, { ar: string; en: string }> = {
  lab: { ar: 'معمل', en: 'Lab' },
  laboratory: { ar: 'معمل', en: 'Laboratory' },
  classroom: { ar: 'قاعة دراسية', en: 'Classroom' },
  library: { ar: 'مكتبة', en: 'Library' },
  workshop: { ar: 'ورشة', en: 'Workshop' },
  training: { ar: 'ميدان تدريب', en: 'Training area' },
};

export default function DepartmentShowPage({ department, faculty = [], otherDepartments = [] }: Props) {
  const { t, locale } = useSite();
  const { hide_instructor_names: hideInstructorNames } = useSiteSettings();
  const isAr = locale === 'ar';
  const ds = t.departmentsSection;

  const name = isAr ? department.name : department.name_en || department.name;
  const alternativeName = isAr ? department.name_en : department.name !== name ? department.name : null;
  const programs = department.programs ?? [];
  const facilities = department.facilities ?? [];
  const partners = department.partners ?? [];
  const objectives = department.objectives ?? [];
  const image = department.image ? (department.image.startsWith('http') ? department.image : `/storage/${department.image}`) : null;
  const href = `/departments/${department.slug || department.id}`;

  const headName = department.head?.name || (hideInstructorNames && department.head?.id ? (isAr ? 'عضو هيئة التدريس' : 'Faculty member') : null);

  const hasContact = Boolean(department.email || department.phone || department.address);
  const hasAside = Boolean(headName || hasContact);
  const hasObjectivesOrResources = objectives.length > 0 || facilities.length > 0 || partners.length > 0;

  const stats = [
    { label: isAr ? 'البرامج' : 'Programs', value: programs.length, icon: GraduationCap },
    { label: isAr ? 'الطلاب' : 'Students', value: department.students_count ?? 0, icon: Users },
    { label: isAr ? 'المواد' : 'Subjects', value: department.subjects_count ?? 0, icon: Layers },
    { label: isAr ? 'المستويات' : 'Levels', value: department.levels?.length ?? 0, icon: Building2 },
  ];

  const description =
    department.description ||
    (isAr
      ? `تعرّف على برامج ومسارات قسم ${department.name} في ${t.brandFull}.`
      : `Explore the programs, tracks, and learning environment of the ${name} department at ${t.brandFull}.`);

  return (
    <>
      <SeoHead
        title={name}
        description={department.description || department.vision || department.mission || description}
        image={image || undefined}
        url={href}
      />
      <SiteLayout>
        <InnerHero
          index="02"
          eyebrow={ds.label}
          title={name}
          intro={department.vision || department.description || department.mission || undefined}
          aside={
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                href="/departments"
                className="hover:border-coral inline-flex items-center gap-2 border-b border-white/40 pb-1 text-[12px] font-bold text-white/80 transition hover:gap-3 hover:text-white"
              >
                <ArrowLeft className={cn('size-4', isAr && 'rotate-180')} aria-hidden="true" />
                {isAr ? 'كل الأقسام' : 'All departments'}
              </Link>
              {alternativeName ? (
                <span className="text-[12px] text-white/55" dir={isAr ? 'ltr' : 'auto'}>
                  {alternativeName}
                </span>
              ) : null}
            </div>
          }
        />

        <InnerSection
          tone="paper"
          kicker={isAr ? 'نظرة عامة' : 'Overview'}
          title={isAr ? 'عن القسم' : 'About the department'}
          lead={department.description || undefined}
        >
          <div className={cn('grid items-start gap-8', hasAside && 'site-lg:grid-cols-[minmax(0,1fr)_280px]')}>
            <div className="min-w-0 space-y-6">
              {image ? (
                <div className="border-line overflow-hidden rounded-ss-[60px] border">
                  <img src={image} alt={name} className="aspect-[16/9] w-full object-cover" />
                </div>
              ) : null}

              <div className="site-md:grid-cols-2 grid gap-4">
                {stats.length > 0 && (
                  <div className="border-line col-span-full grid grid-cols-2 divide-x divide-y divide-line border bg-white sm:grid-cols-4 sm:divide-y-0 rtl:divide-x-reverse">
                    {stats.map((stat) => (
                      <div key={stat.label} className="p-4">
                        <stat.icon className="text-teal-dark size-4" aria-hidden="true" />
                        <p className="font-site-latin text-ink m-0 mt-3 text-[24px] leading-none font-extrabold tabular-nums" dir="ltr">
                          {stat.value}
                        </p>
                        <p className="text-ink-muted m-0 mt-1.5 text-[11px]">{stat.label}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {department.vision || department.mission ? (
                <div className="site-md:grid-cols-2 grid gap-4">
                  {department.vision ? (
                    <div className="border-line border bg-white p-6">
                      <h3 className="text-teal-dark m-0 text-[10px] font-bold tracking-[0.13em] uppercase">{isAr ? 'الرؤية' : 'Vision'}</h3>
                      <p className="text-ink-muted m-0 mt-3 text-[14px] leading-[2]">{department.vision}</p>
                    </div>
                  ) : null}
                  {department.mission ? (
                    <div className="border-line border bg-white p-6">
                      <h3 className="text-teal-dark m-0 text-[10px] font-bold tracking-[0.13em] uppercase">{isAr ? 'الرسالة' : 'Mission'}</h3>
                      <p className="text-ink-muted m-0 mt-3 text-[14px] leading-[2]">{department.mission}</p>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            {hasAside ? (
              <aside className="border-line bg-cream border p-6 lg:sticky lg:top-24">
                {headName ? (
                  <div className="pb-5">
                    <h3 className="text-teal-dark m-0 text-[10px] font-bold tracking-[0.13em] uppercase">
                      {isAr ? 'رئاسة القسم' : 'Department head'}
                    </h3>
                    <div className="mt-4 flex items-center gap-3">
                      <span className="bg-ink font-site-latin grid size-10 shrink-0 place-items-center rounded-full text-[13px] font-bold text-white">
                        {headName.charAt(0)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-ink m-0 text-[14px] leading-snug font-semibold">{headName}</p>
                        {department.head?.academic_rank ? (
                          <p className="text-ink-muted m-0 mt-0.5 text-[11px]">{department.head.academic_rank}</p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ) : null}

                {hasContact ? (
                  <div className={cn('space-y-3', headName && 'border-line border-t pt-5')}>
                    <h3 className="text-teal-dark m-0 text-[10px] font-bold tracking-[0.13em] uppercase">{isAr ? 'التواصل' : 'Contact'}</h3>
                    {department.email ? (
                      <a
                        href={`mailto:${department.email}`}
                        className="text-ink-muted hover:text-teal-dark flex items-start gap-2.5 text-[12px] leading-[1.8] transition-colors"
                      >
                        <Mail className="text-teal mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        <span className="break-all" dir="ltr">
                          {department.email}
                        </span>
                      </a>
                    ) : null}
                    {department.phone ? (
                      <a
                        href={`tel:${department.phone}`}
                        className="text-ink-muted hover:text-teal-dark flex items-start gap-2.5 text-[12px] leading-[1.8] transition-colors"
                      >
                        <Phone className="text-teal mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        <span dir="ltr">{department.phone}</span>
                      </a>
                    ) : null}
                    {department.address ? (
                      <p className="text-ink-muted m-0 flex items-start gap-2.5 text-[12px] leading-[1.8]">
                        <MapPin className="text-teal mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        <span>{department.address}</span>
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <Link href="/student/register" className={cn(buttonVariants({ variant: 'accent', size: 'small' }), 'mt-6 w-full')}>
                  {isAr ? 'قدّم الآن' : 'Apply now'}
                </Link>
              </aside>
            ) : null}
          </div>
        </InnerSection>

        <InnerSection
          tone="cream"
          kicker={isAr ? 'البرامج الأكاديمية' : 'Academic programs'}
          title={isAr ? 'البرامج والدرجات العلمية' : 'Programs & degrees'}
          lead={
            isAr
              ? 'درجات البكالوريوس التقني المعتمدة داخل القسم مع مدة الدراسة والوحدات المعتمدة والمسار المهني.'
              : 'Accredited Technical B.Sc. tracks offered by the department, including duration, credit units, and career paths.'
          }
        >
          {programs.length > 0 ? (
            <div className="space-y-5">
              {programs.map((program, index) => {
                const programName = isAr ? program.name : program.name_en || program.name;
                const degree = isAr ? program.degree_title : program.degree_title_en || program.degree_title;
                const careers = program.careers ?? [];

                return (
                  <article key={program.id} className="border-line border bg-white p-6">
                    <div className="site-md:flex site-md:items-start site-md:justify-between site-md:gap-6">
                      <div className="min-w-0">
                        <span className="font-site-latin text-coral text-[11px] font-bold tracking-[0.1em]" dir="ltr">
                          {pad(index + 1)}
                        </span>
                        <h3 className="text-ink m-0 mt-2 text-[22px] leading-[1.4] font-semibold tracking-[-0.04em]">{programName}</h3>
                        <p className="text-teal-dark m-0 mt-1.5 text-[12px] font-semibold">{degree}</p>
                      </div>

                      <div className="bg-line border-line mt-5 grid shrink-0 grid-cols-3 gap-px border sm:mt-0">
                        <div className="bg-white px-4 py-3 text-center">
                          <p className="font-site-latin text-ink m-0 text-[20px] leading-none font-extrabold" dir="ltr">
                            {program.duration_years}
                          </p>
                          <p className="text-ink-muted m-0 mt-1.5 text-[10px]">{isAr ? 'سنوات' : 'years'}</p>
                        </div>
                        <div className="bg-white px-4 py-3 text-center">
                          <p className="font-site-latin text-ink m-0 text-[20px] leading-none font-extrabold" dir="ltr">
                            {program.semesters_count}
                          </p>
                          <p className="text-ink-muted m-0 mt-1.5 text-[10px]">{isAr ? 'فصول' : 'semesters'}</p>
                        </div>
                        <div className="bg-white px-4 py-3 text-center">
                          <p className="font-site-latin text-ink m-0 text-[20px] leading-none font-extrabold" dir="ltr">
                            {program.total_units ?? '—'}
                          </p>
                          <p className="text-ink-muted m-0 mt-1.5 text-[10px]">{isAr ? 'وحدة' : 'units'}</p>
                        </div>
                      </div>
                    </div>

                    {program.field_training_units || program.graduation_project_units ? (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {program.field_training_units ? (
                          <span className="border-line bg-cream text-ink-muted border px-2.5 py-1 text-[11px] font-medium">
                            {isAr
                              ? `التدريب الميداني: ${program.field_training_units} وحدة`
                              : `Field training: ${program.field_training_units} units`}
                          </span>
                        ) : null}
                        {program.graduation_project_units ? (
                          <span className="border-line bg-cream text-ink-muted border px-2.5 py-1 text-[11px] font-medium">
                            {isAr
                              ? `مشروع التخرج: ${program.graduation_project_units} وحدة`
                              : `Graduation project: ${program.graduation_project_units} units`}
                          </span>
                        ) : null}
                      </div>
                    ) : null}

                    {careers.length > 0 ? (
                      <div className="border-line mt-5 border-t pt-4">
                        <p className="text-teal-dark m-0 text-[10px] font-bold tracking-[0.13em] uppercase">
                          {isAr ? 'المسارات المهنية' : 'Career paths'}
                        </p>
                        <ul className="text-ink-muted m-0 mt-3 grid list-none gap-2 p-0 text-[12px] leading-[1.8] sm:grid-cols-2">
                          {careers.map((career) => (
                            <li key={career} className="flex items-start gap-2">
                              <span className="text-coral shrink-0 font-bold" aria-hidden="true">
                                ✓
                              </span>
                              <span>{career}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {program.subjects && program.subjects.length > 0 ? (
                      <div className="border-line mt-6 border-t pt-5">
                        <p className="text-teal-dark m-0 mb-3 text-[10px] font-bold tracking-[0.13em] uppercase">
                          {isAr ? `الخطة الدراسية (${program.subjects.length} مادة)` : `Study plan (${program.subjects.length} courses)`}
                        </p>
                        <div className="space-y-4">
                          {Object.entries(
                            program.subjects.reduce<Record<string, CmsPlanSubject[]>>((groups, subj) => {
                              const year = subj.pivot?.study_year ? String(subj.pivot.study_year) : '0';
                              groups[year] = [...(groups[year] ?? []), subj];
                              return groups;
                            }, {}),
                          )
                            .sort(([a], [b]) => Number(a) - Number(b))
                            .map(([year, yearSubjects]) => (
                              <div key={year} className="border-line overflow-hidden border">
                                <div className="bg-cream border-line border-b px-4 py-2 text-[12px] font-bold text-ink">
                                  {year === '0'
                                    ? isAr
                                      ? 'مواد البرنامج'
                                      : 'Program courses'
                                    : isAr
                                      ? `السنة ${year}`
                                      : `Year ${year}`}
                                </div>
                                <div className="divide-line divide-y bg-white">
                                  {yearSubjects.map((subj) => (
                                    <div key={subj.id} className="px-4 py-3">
                                      <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div className="min-w-0">
                                          <span className="font-site-latin text-coral me-2 text-[11px] font-bold" dir="ltr">
                                            {subj.code}
                                          </span>
                                          <span className="text-ink text-[13px] font-semibold">
                                            {isAr ? subj.name : subj.name_en || subj.name}
                                          </span>
                                          {subj.description ? (
                                            <p className="text-ink-muted m-0 mt-1 text-[12px] leading-[1.8]">{subj.description}</p>
                                          ) : null}
                                        </div>
                                        <div className="flex shrink-0 flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                                          {subj.semester ? (
                                            <span className="border-line text-ink-muted border px-2 py-0.5">
                                              {semesterLabelMap[subj.semester]?.[isAr ? 'ar' : 'en'] ?? subj.semester}
                                            </span>
                                          ) : null}
                                          <span className="bg-cream text-teal-dark px-2 py-0.5">
                                            {subj.credits} {isAr ? 'وحدة' : 'cr'}
                                          </span>
                                          {subj.has_lab ? (
                                            <span className="border-teal/40 text-teal-dark border px-2 py-0.5">{isAr ? 'معمل' : 'Lab'}</span>
                                          ) : null}
                                          {subj.pivot?.type === 'elective' ? (
                                            <span className="border-coral/40 text-coral border px-2 py-0.5">{isAr ? 'اختياري' : 'Elective'}</span>
                                          ) : null}
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="border-line border-t py-[50px] text-center">
              <h3 className="m-0 text-[18px] font-semibold">{isAr ? 'لم تُضف برامج لهذا القسم بعد' : 'No programs added yet'}</h3>
              <p className="text-ink-muted mt-2 text-[13px]">
                {isAr ? 'سيتم نشر البرامج الأكاديمية لهذا القسم قريباً.' : 'Academic programs for this department will be published soon.'}
              </p>
            </div>
          )}

          <div className="mt-8">
            <Link href="/student/register" className={cn(buttonVariants({ variant: 'dark' }), 'text-[12px]')}>
              {isAr ? 'ابدأ إجراءات التقديم' : 'Start your application'}
            </Link>
          </div>
        </InnerSection>

        {hasObjectivesOrResources ? (
          <InnerSection
            tone="paper"
            kicker={isAr ? 'الأهداف والمرافق' : 'Objectives & resources'}
            title={isAr ? 'الأهداف وبيئة التعلم' : 'Objectives & learning environment'}
            lead={
              isAr
                ? 'ما يسعى القسم لتحقيقه من أهداف أكاديمية ومهنية، وأبرز المرافق والشركات الشريكة.'
                : 'What the department strives to achieve, alongside its facilities and industry partners.'
            }
          >
            <div className="space-y-8">
              {objectives.length > 0 ? (
                <div className={cn('grid gap-4', objectives.length === 3 ? 'site-md:grid-cols-3' : 'sm:grid-cols-2')}>
                  {objectives.map((objective, index) => (
                    <div key={objective} className="border-line flex items-start gap-4 border bg-white p-5">
                      <span className="font-site-latin text-coral pt-0.5 text-[11px] font-bold" dir="ltr">
                        {pad(index + 1)}
                      </span>
                      <p className="text-ink-muted m-0 text-[14px] leading-[2]">{objective}</p>
                    </div>
                  ))}
                </div>
              ) : null}

              {facilities.length > 0 ? (
                <div>
                  <h3 className="m-0 mb-4 text-[18px] font-semibold tracking-[-0.03em]">{isAr ? 'المرافق والمعامل' : 'Facilities & labs'}</h3>
                  <div className="site-md:grid-cols-2 grid gap-4">
                    {facilities.map((facility) => (
                      <div key={facility.id} className="border-line border bg-white p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <h4 className="text-ink m-0 text-[15px] leading-snug font-semibold">{facility.name}</h4>
                          {facility.capacity ? (
                            <span className="border-line bg-cream text-ink-muted border px-2 py-0.5 text-[10px] font-semibold">
                              {facility.capacity} {isAr ? 'مقعد' : 'seats'}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-teal-dark m-0 mt-1 text-[11px] font-semibold">
                          {facilityTypeLabels[facility.type]?.[isAr ? 'ar' : 'en'] ?? facility.type}
                        </p>
                        {facility.description ? <p className="text-ink-muted m-0 mt-2 text-[12px] leading-[1.9]">{facility.description}</p> : null}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {partners.length > 0 ? (
                <div>
                  <h3 className="m-0 mb-4 text-[18px] font-semibold tracking-[-0.03em]">
                    {isAr ? 'الشركاء والتدريب الميداني' : 'Partners & field training'}
                  </h3>
                  <div className="site-md:grid-cols-2 grid gap-4">
                    {partners.map((partner) => (
                      <div key={partner.id} className="border-teal/30 bg-teal/5 border p-5">
                        <h4 className="text-ink m-0 text-[15px] leading-snug font-semibold">
                          {isAr ? partner.name : partner.name_en || partner.name}
                        </h4>
                        {isAr && partner.name_en ? (
                          <p className="text-ink-muted m-0 mt-1 text-[11px]" dir="ltr">
                            {partner.name_en}
                          </p>
                        ) : null}
                        {partner.pivot?.scope ? <p className="text-teal-dark m-0 mt-2 text-[12px] leading-[1.8]">{partner.pivot.scope}</p> : null}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </InnerSection>
        ) : null}

        {!hideInstructorNames && faculty.length > 0 ? (
          <InnerSection
            tone="cream"
            kicker={isAr ? 'هيئة التدريس' : 'Faculty'}
            title={isAr ? 'أساتذة القسم' : 'Department faculty'}
            lead={isAr ? `${faculty.length} عضو هيئة تدريس في هذا القسم` : `${faculty.length} faculty members in this department`}
          >
            <div className={cn('grid gap-4', faculty.length <= 2 ? 'site-md:grid-cols-2' : faculty.length === 4 ? 'site-md:grid-cols-2' : 'site-md:grid-cols-2 site-lg:grid-cols-3')}>
              {faculty.map((member) => (
                <article key={member.id} className="border-line border bg-white p-5">
                  <div className="flex items-start gap-3">
                    <span className="bg-ink font-site-latin grid size-9 shrink-0 place-items-center rounded-full text-[12px] font-bold text-white">
                      {(member.name || 'F').charAt(0)}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-ink m-0 text-[15px] leading-snug font-semibold">
                        {member.academic_rank ? `${member.academic_rank} ` : ''}
                        {member.name}
                      </h3>
                      {member.specialization ? (
                        <p className="text-teal-dark m-0 mt-1 text-[12px] leading-relaxed font-medium">{member.specialization}</p>
                      ) : null}
                    </div>
                  </div>
                  {member.qualification ? <p className="text-ink-muted m-0 mt-3 text-[11px]">{member.qualification}</p> : null}
                </article>
              ))}
            </div>
          </InnerSection>
        ) : null}

        {otherDepartments.length > 0 ? (
          <InnerSection
            tone="cream"
            kicker={isAr ? 'استكشف المزيد' : 'Explore more'}
            title={isAr ? 'أقسام أكاديمية أخرى' : 'Other academic departments'}
          >
            <div className="site-md:grid-cols-2 site-lg:grid-cols-3 grid gap-4">
              {otherDepartments.map((other) => {
                const otherName = isAr ? other.name : other.name_en || other.name;
                const otherImage = other.image ? (other.image.startsWith('http') ? other.image : `/storage/${other.image}`) : null;
                const otherHref = `/departments/${other.slug || other.id}`;

                return (
                  <Link
                    key={other.id}
                    href={otherHref}
                    className="group border-line hover:border-line-strong hover:shadow-[var(--shadow-card-hover)] border bg-white p-5 shadow-[var(--shadow-card-subtle)] transition-[transform,box-shadow,border-color] duration-300 motion-safe:hover:-translate-y-[3px]"
                  >
                    {otherImage ? <img src={otherImage} alt={otherName} className="border-line mb-4 h-[120px] w-full border object-cover" /> : null}
                    <h3 className="text-ink m-0 text-[17px] leading-snug font-semibold tracking-[-0.03em]">{otherName}</h3>
                    <p className="text-ink-muted m-0 mt-2 line-clamp-2 text-[12px] leading-[1.9]">
                      {other.vision || other.description || (isAr ? 'قسم أكاديمي' : 'Academic department')}
                    </p>
                    <div className="text-ink-muted mt-4 flex items-center justify-between gap-3 text-[11px]">
                      <span>
                        <strong className="text-ink">{other.programs?.length ?? 0}</strong> {isAr ? 'برامج' : 'programs'}
                        {' · '}
                        <strong className="text-ink">{other.subjects_count ?? 0}</strong> {isAr ? 'مادة' : 'subjects'}
                      </span>
                      <span className="bg-coral group-hover:bg-coral-hover grid size-7 shrink-0 place-items-center rounded-full text-white transition-colors">
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </InnerSection>
        ) : null}

        <CtaBand />
      </SiteLayout>
    </>
  );
}
