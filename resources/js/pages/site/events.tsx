import { SeoHead } from '@/components/seo-head';
import { InnerHero } from '@/components/site/primitives/inner-hero';
import { InnerSection } from '@/components/site/primitives/inner-section';
import { CtaBand } from '@/components/site/sections/cta-band';
import { SiteLayout } from '@/components/site/site-layout';
import { useSite } from '@/context/site-context';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { CalendarDays, Clock3, MapPin } from 'lucide-react';
import { useMemo, useState } from 'react';

interface ActivityItem {
  id: number;
  title: string;
  type: string;
  description?: string | null;
  location?: string | null;
  starts_at: string;
  ends_at?: string | null;
  department?: { id: number; name: string; name_en?: string | null; slug?: string | null } | null;
}

interface AcademicCalendar {
  academic_year?: string | null;
  current_semester?: string | null;
  admission_is_open?: boolean;
  admission_opens_at?: string | null;
  admission_closes_at?: string | null;
  registration_starts_at?: string | null;
  registration_ends_at?: string | null;
  add_drop_deadline?: string | null;
  classes_start_at?: string | null;
  classes_end_at?: string | null;
  midterm_starts_at?: string | null;
  final_exams_start_at?: string | null;
  grades_due_at?: string | null;
}

interface Props {
  activities?: ActivityItem[];
  calendar?: AcademicCalendar;
}

const typeLabels: Record<string, { ar: string; en: string }> = {
  all: { ar: 'الكل', en: 'All' },
  competition: { ar: 'مسابقات', en: 'Competitions' },
  workshop: { ar: 'ورش عمل', en: 'Workshops' },
  seminar: { ar: 'ندوات', en: 'Seminars' },
  trip: { ar: 'رحلات علمية', en: 'Field Trips' },
  other: { ar: 'أخرى', en: 'Other' },
};

const semesterNames: Record<string, { ar: string; en: string }> = {
  first: { ar: 'الفصل الأول', en: 'First Semester' },
  second: { ar: 'الفصل الثاني', en: 'Second Semester' },
  summer: { ar: 'الفصل الصيفي', en: 'Summer Semester' },
};

export default function PublicEventsPage({ activities = [], calendar }: Props) {
  const { locale } = useSite();
  const isAr = locale === 'ar';
  const [selectedType, setSelectedType] = useState<string>('all');

  const today = new Date().toISOString().slice(0, 10);

  const filtered = useMemo(
    () => (selectedType === 'all' ? activities : activities.filter((item) => item.type === selectedType)),
    [activities, selectedType],
  );

  const upcoming = filtered.filter((item) => item.starts_at.slice(0, 10) >= today);
  const past = filtered.filter((item) => item.starts_at.slice(0, 10) < today).reverse();

  const deadlines = [
    { label: isAr ? 'فتح باب القبول' : 'Admission Opens', date: calendar?.admission_opens_at },
    { label: isAr ? 'إغلاق باب القبول' : 'Admission Closes', date: calendar?.admission_closes_at },
    { label: isAr ? 'بداية تسجيل المواد' : 'Subject Registration Starts', date: calendar?.registration_starts_at },
    { label: isAr ? 'نهاية تسجيل المواد' : 'Subject Registration Ends', date: calendar?.registration_ends_at },
    { label: isAr ? 'آخر موعد للإضافة والسحب' : 'Add / Drop Deadline', date: calendar?.add_drop_deadline },
    { label: isAr ? 'بداية الدراسة' : 'Classes Begin', date: calendar?.classes_start_at },
    { label: isAr ? 'الامتحانات النصفية' : 'Midterm Exams', date: calendar?.midterm_starts_at },
    { label: isAr ? 'الامتحانات النهائية' : 'Final Exams', date: calendar?.final_exams_start_at },
    { label: isAr ? 'نهاية الدراسة' : 'Classes End', date: calendar?.classes_end_at },
    { label: isAr ? 'موعد تسليم الدرجات' : 'Grades Due', date: calendar?.grades_due_at },
  ].filter((d): d is { label: string; date: string } => Boolean(d.date));

  const termSubtitle = [
    calendar?.academic_year,
    calendar?.current_semester ? semesterNames[calendar.current_semester]?.[isAr ? 'ar' : 'en'] : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <>
      <SeoHead
        title={isAr ? 'الفعاليات والتقويم الجامعي' : 'Events & Academic Calendar'}
        description={
          isAr
            ? 'تابع الأنشطة العلمية والورش والمسابقات والمواعيد الأكاديمية المهمة في الكلية.'
            : 'Follow upcoming scientific activities, workshops, competitions, and key academic deadlines.'
        }
      />
      <SiteLayout>
        <InnerHero
          index="04"
          eyebrow={isAr ? 'الفعاليات والتقويم' : 'Events & Calendar'}
          title={isAr ? 'الفعاليات والمواعيد الأكاديمية' : 'Events & academic calendar'}
          intro={
            isAr
              ? 'جدول الأنشطة العلمية، المسابقات الطلابية، الورش، والمواعيد الرسمية للفصل الدراسي الحالي.'
              : 'Scientific activities, student competitions, workshops, and official deadlines for the current term.'
          }
        />

        {deadlines.length > 0 && (
          <InnerSection
            tone="paper"
            kicker={isAr ? 'المواعيد الرسمية' : 'Important Deadlines'}
            title={isAr ? 'التقويم الأكاديمي' : 'Academic calendar'}
            lead={termSubtitle || undefined}
          >
            <div
              className={cn(
                'grid gap-4',
                deadlines.length === 1
                  ? 'max-w-md grid-cols-1'
                  : deadlines.length === 2
                    ? 'site-md:grid-cols-2'
                    : deadlines.length === 4
                      ? 'site-md:grid-cols-2 site-lg:grid-cols-4'
                      : 'site-md:grid-cols-2 site-lg:grid-cols-3',
              )}
            >
              {deadlines.map((item) => {
                const isPast = item.date < today;
                return (
                  <div key={item.label} className={cn('border-line border bg-white p-5', isPast && 'opacity-70')}>
                    <span className="font-site-latin text-coral inline-flex items-center gap-1.5 text-[12px] font-bold" dir="ltr">
                      <Clock3 className="size-3.5" aria-hidden="true" />
                      {item.date}
                    </span>
                    <h3 className="text-ink m-0 mt-2.5 text-[16px] font-semibold">{item.label}</h3>
                  </div>
                );
              })}
            </div>
          </InnerSection>
        )}

        <InnerSection
          tone="cream"
          kicker={isAr ? 'الأنشطة الطلابية والعلمية' : 'Activities'}
          title={isAr ? 'الفعاليات القادمة والسابقة' : 'Upcoming & past events'}
        >
          <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label={isAr ? 'تصفية الفعاليات' : 'Filter events'}>
            {Object.entries(typeLabels).map(([key, labels]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedType(key)}
                aria-pressed={selectedType === key}
                className={cn(
                  'border px-[14px] py-[9px] text-[11px] font-bold transition-colors',
                  selectedType === key
                    ? 'border-ink bg-ink text-white'
                    : 'border-line text-ink-muted hover:border-coral hover:text-ink bg-transparent',
                )}
              >
                {labels[isAr ? 'ar' : 'en']}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="border-line border-t py-[60px] text-center">
              <h3 className="m-0 text-[20px] font-semibold">{isAr ? 'لا توجد فعاليات منشورة حالياً' : 'No published events right now'}</h3>
              <p className="text-ink-muted mt-2 text-[14px]">
                {isAr ? 'سيتم نشر الفعاليات والورش القادمة قريباً.' : 'Upcoming workshops and activities will be published here soon.'}
              </p>
            </div>
          ) : (
            <div className="space-y-12">
              {upcoming.length > 0 && (
                <div>
                  <h3 className="text-teal-dark m-0 mb-5 text-[12px] font-bold tracking-[0.12em] uppercase">
                    {isAr ? `القادمة (${upcoming.length})` : `Upcoming (${upcoming.length})`}
                  </h3>
                  <div className="site-md:grid-cols-2 grid gap-4">
                    {upcoming.map((act) => (
                      <EventCard key={act.id} activity={act} isAr={isAr} />
                    ))}
                  </div>
                </div>
              )}

              {past.length > 0 && (
                <div>
                  <h3 className="text-ink-muted m-0 mb-5 text-[12px] font-bold tracking-[0.12em] uppercase">
                    {isAr ? `السابقة (${past.length})` : `Past events (${past.length})`}
                  </h3>
                  <div className="site-md:grid-cols-2 grid gap-4 opacity-85">
                    {past.map((act) => (
                      <EventCard key={act.id} activity={act} isAr={isAr} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </InnerSection>

        <CtaBand />
      </SiteLayout>
    </>
  );
}

function EventCard({ activity, isAr }: { activity: ActivityItem; isAr: boolean }) {
  const deptName = activity.department ? (isAr ? activity.department.name : activity.department.name_en || activity.department.name) : null;
  const label = typeLabels[activity.type]?.[isAr ? 'ar' : 'en'] ?? activity.type;

  return (
    <article className="border-line flex h-full flex-col justify-between border bg-white p-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="border-coral/40 text-coral border px-2 py-0.5 font-bold">{label}</span>
          <span className="font-site-latin text-ink-muted inline-flex items-center gap-1.5" dir="ltr">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            {activity.starts_at.slice(0, 10)}
            {activity.ends_at && activity.ends_at.slice(0, 10) !== activity.starts_at.slice(0, 10) ? ` → ${activity.ends_at.slice(0, 10)}` : ''}
          </span>
        </div>
        <h4 className="text-ink m-0 mt-4 text-[19px] leading-snug font-semibold">{activity.title}</h4>
        {activity.description ? <p className="text-ink-muted m-0 mt-2 text-[13px] leading-[1.9]">{activity.description}</p> : null}
      </div>

      {(activity.location || deptName) && (
        <div className="border-line text-ink-muted mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3 text-[12px]">
          {activity.location ? (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="text-teal size-3.5" aria-hidden="true" />
              {activity.location}
            </span>
          ) : null}
          {deptName && activity.department?.slug ? (
            <Link href={`/departments/${activity.department.slug}`} className="text-teal-dark font-semibold hover:underline">
              {deptName}
            </Link>
          ) : deptName ? (
            <span className="text-teal-dark font-semibold">{deptName}</span>
          ) : null}
        </div>
      )}
    </article>
  );
}
