import { SeoHead } from '@/components/seo-head';
import { SiteButton } from '@/components/site/primitives/button';
import { InnerHero } from '@/components/site/primitives/inner-hero';
import { InnerSection, StepList } from '@/components/site/primitives/inner-section';
import { FormSection, SiteField, SitePassword, SiteSelect } from '@/components/site/primitives/site-field';
import { CtaBand } from '@/components/site/sections/cta-band';
import { SiteLayout } from '@/components/site/site-layout';
import { useSite } from '@/context/site-context';
import { useForm } from '@inertiajs/react';
import axios from 'axios';
import { CloudUpload, LoaderCircle, Lock } from 'lucide-react';
import { FormEventHandler, useEffect, useRef, useState } from 'react';

interface DepartmentProgram {
  id: number;
  name: string;
  name_en?: string | null;
  degree_title?: string | null;
  degree_title_en?: string | null;
}

interface RegisterDepartment {
  id: number;
  name: string;
  name_en?: string | null;
  programs: DepartmentProgram[];
}

interface DocumentChecklistItem {
  id: number;
  code: string;
  name: string;
  applies_to: 'all' | 'local' | 'international' | 'transfer';
  is_required: boolean;
  must_be_original: boolean;
  copies_required: number;
  requires_expiry?: boolean;
  notes?: string | null;
}

type StudentRegisterForm = {
  name: string;
  email: string;
  phone: string;
  gender: string;
  birth_date: string;
  city: string;
  address: string;
  applicant_type: 'new' | 'transfer';
  is_international: boolean;
  nationality: string;
  national_id: string;
  passport_no: string;
  previous_qualification: '' | 'secondary_science' | 'technical_diploma' | 'other';
  previous_institution: string;
  qualification_year: string;
  department_id: string;
  program_id: string;
  password: string;
  password_confirmation: string;
  company: string;
};

interface DraftData {
  name?: string;
  email?: string;
  phone?: string;
  gender?: string;
  birth_date?: string;
  city?: string;
  address?: string;
  applicant_type?: 'new' | 'transfer';
  is_international?: boolean;
  nationality?: string;
  national_id?: string;
  passport_no?: string;
  previous_qualification?: '' | 'secondary_science' | 'technical_diploma' | 'other';
  previous_institution?: string;
  qualification_year?: string;
  department_id?: string;
  program_id?: string;
}

interface AdmissionDeadlines {
  academic_year?: string | null;
  current_semester?: string | null;
  admission_opens_at?: string | null;
  admission_closes_at?: string | null;
  registration_starts_at?: string | null;
  registration_ends_at?: string | null;
  add_drop_deadline?: string | null;
  classes_start_at?: string | null;
}

export default function StudentRegister({
  departments = [],
  documentChecklist = [],
  admission,
  deadlines,
  draft,
}: {
  departments?: RegisterDepartment[];
  documentChecklist?: DocumentChecklistItem[];
  admission: { open: boolean; message?: string | null };
  deadlines?: AdmissionDeadlines | null;
  draft?: DraftData | null;
}) {
  const { t, locale } = useSite();
  const isAr = locale === 'ar';

  const today = new Date().toISOString().slice(0, 10);

  const { data, setData, post, processing, errors } = useForm<StudentRegisterForm>({
    name: draft?.name ?? '',
    email: draft?.email ?? '',
    phone: draft?.phone ?? '',
    gender: draft?.gender ?? '',
    birth_date: draft?.birth_date ?? '',
    city: draft?.city ?? '',
    address: draft?.address ?? '',
    applicant_type: draft?.applicant_type ?? 'new',
    is_international: draft?.is_international ?? false,
    nationality: draft?.nationality ?? '',
    national_id: draft?.national_id ?? '',
    passport_no: draft?.passport_no ?? '',
    previous_qualification: draft?.previous_qualification ?? 'secondary_science',
    previous_institution: draft?.previous_institution ?? '',
    qualification_year: draft?.qualification_year ?? '',
    department_id: draft?.department_id ?? '',
    program_id: draft?.program_id ?? '',
    password: '',
    password_confirmation: '',
    company: '',
  });

  const selectedDepartment = departments.find((d) => String(d.id) === data.department_id);
  const programOptions = (selectedDepartment?.programs ?? []).map((program) => ({
    value: String(program.id),
    label: isAr ? program.name : program.name_en || program.name,
  }));

  const visibleDocs = documentChecklist.filter(
    (doc) =>
      doc.applies_to === 'all' ||
      (data.is_international ? doc.applies_to === 'international' : doc.applies_to === 'local') ||
      (data.applicant_type === 'transfer' && doc.applies_to === 'transfer'),
  );

  // Drop draft department/program choices that admission settings no longer allow.
  useEffect(() => {
    if (data.department_id && !selectedDepartment) {
      setData({ ...data, department_id: '', program_id: '' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit: FormEventHandler = (e) => {
    e.preventDefault();
    post(route('student.register.store'), {
      onFinish: () => setData('password', ''),
    });
  };

  // ─── Draft autosave ──────────────────────────────────────────────────────
  // Debounced server-side autosave of the non-secret fields, so a dropped
  // connection never loses progress; resumed by revisiting the page.
  const [draftSaved, setDraftSaved] = useState(false);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    if (!admission.open) {
      return;
    }

    const payload = {
      name: data.name,
      email: data.email,
      phone: data.phone,
      gender: data.gender,
      birth_date: data.birth_date,
      city: data.city,
      address: data.address,
      applicant_type: data.applicant_type,
      is_international: data.is_international,
      nationality: data.nationality,
      national_id: data.national_id,
      passport_no: data.passport_no,
      previous_qualification: data.previous_qualification,
      previous_institution: data.previous_institution,
      qualification_year: data.qualification_year,
      department_id: data.department_id,
      program_id: data.program_id,
    };

    const isEmpty = Object.values(payload).every((v) => !v);
    if (isEmpty) {
      return;
    }

    // Background request only — never an Inertia visit, so typing can't
    // trigger a page change / look like a form submission.
    const timer = setTimeout(() => {
      axios
        .post(route('student.register.draft'), payload, { headers: { Accept: 'application/json' } })
        .then((response) => {
          if (response.data?.saved) {
            setDraftSaved(true);
          }
        })
        .catch(() => {
          // Draft saving is best-effort; submission still works normally.
        });
    }, 1500);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.name, data.email, data.phone, data.gender, data.birth_date, data.city, data.address, data.department_id, data.program_id]);

  return (
    <>
      <SeoHead
        title={isAr ? 'تسجيل طالب جديد' : 'Student Registration'}
        description={
          isAr
            ? `سجّل طالباً في ${t.brandFull} — أنشئ حسابك واختر قسمك الأكاديمي.`
            : `Register as a student at ${t.brandFull} — create your account and choose your academic department.`
        }
      />
      <SiteLayout>
        <InnerHero
          index="07"
          eyebrow={t.nav.enroll}
          title={isAr ? 'تسجيل طالب جديد' : 'Student registration'}
          intro={
            isAr
              ? 'أنشئ حسابك الأكاديمي، اختر قسمك وبرنامجك، وابدأ رحلتك معنا.'
              : 'Create your academic account, choose your department and program, and start your journey with us.'
          }
        />

        <section className="bg-cream site-md:py-[100px] py-[70px]">
          <div className="site-container">
            {(() => {
              const items = [
                { label: isAr ? 'فتح القبول' : 'Admission opens', value: deadlines?.admission_opens_at },
                { label: isAr ? 'إغلاق القبول' : 'Admission closes', value: deadlines?.admission_closes_at },
                { label: isAr ? 'تسجيل المواد' : 'Course registration', value: deadlines?.registration_starts_at },
                { label: isAr ? 'بداية الدراسة' : 'Classes begin', value: deadlines?.classes_start_at },
              ].filter((d): d is { label: string; value: string } => Boolean(d.value));

              if (items.length === 0) return null;

              return (
                <div className="border-line mx-auto mb-6 max-w-[860px] border bg-white p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-teal-dark m-0 text-[11px] font-bold tracking-[0.12em] uppercase">
                      {isAr ? 'مواعيد القبول والتسجيل' : 'Key Admission Deadlines'}
                    </h2>
                    <a href="/events" className="text-coral text-[12px] font-bold hover:underline">
                      {isAr ? 'التقويم الأكاديمي الكامل ←' : 'Full academic calendar →'}
                    </a>
                  </div>
                  <div className="flex flex-wrap gap-x-10 gap-y-4">
                    {items.map((item) => (
                      <div key={item.label}>
                        <p className="text-ink-muted m-0 text-[11px]">{item.label}</p>
                        <p className="font-site-latin text-ink m-0 mt-1 text-[14px] font-bold" dir="ltr">
                          {item.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div className="site-md:p-[40px] mx-auto max-w-[860px] bg-white p-[24px]">
              {!admission.open ? (
                <div className="py-[30px] text-center">
                  <span className="bg-coral/15 text-coral mx-auto grid size-[54px] place-items-center rounded-full">
                    <Lock className="size-6" aria-hidden="true" />
                  </span>
                  <h2 className="mt-6 mb-3 text-[24px] font-semibold tracking-[-0.04em]">
                    {isAr ? 'باب القبول مغلق حالياً' : 'Admission is currently closed'}
                  </h2>
                  <p className="text-ink-muted mx-auto max-w-[440px] text-[14px] leading-[2]">
                    {admission.message ??
                      (isAr
                        ? 'التسجيل مغلق حالياً — تابعنا لاحقاً لمعرفة موعد فتح باب القبول.'
                        : 'Admission is currently closed; please check back later.')}
                  </p>
                </div>
              ) : (
                <form onSubmit={submit} noValidate>
                  {draftSaved ? (
                    <p className="border-line text-ink-muted mb-7 flex items-start gap-2 border-t pt-4 text-[11px] leading-[1.9]">
                      <CloudUpload className="text-teal-dark mt-px size-4 shrink-0" aria-hidden="true" />
                      {isAr
                        ? 'تم حفظ مسودة تلقائياً — إذا انقطع الاتصال يمكنك العودة لهذه الصفحة لإكمال طلبك.'
                        : 'Draft saved automatically — if you lose connection, come back to this page to resume.'}
                    </p>
                  ) : null}

                  <FormSection title={isAr ? 'البيانات الشخصية' : 'Personal details'}>
                    <div className="site-md:grid-cols-2 grid gap-[26px]">
                      <SiteField
                        id="name"
                        label={isAr ? 'الاسم الكامل' : 'Full name'}
                        type="text"
                        required
                        autoComplete="name"
                        value={data.name}
                        disabled={processing}
                        onChange={(e) => setData('name', e.target.value)}
                        error={errors.name}
                      />
                      <SiteField
                        id="phone"
                        label={isAr ? 'رقم الهاتف' : 'Phone number'}
                        type="tel"
                        required
                        dir="ltr"
                        autoComplete="tel"
                        value={data.phone}
                        disabled={processing}
                        onChange={(e) => setData('phone', e.target.value)}
                        error={errors.phone}
                      />
                      <SiteField
                        id="email"
                        label={t.auth.email}
                        type="email"
                        required
                        dir="ltr"
                        autoComplete="email"
                        value={data.email}
                        disabled={processing}
                        onChange={(e) => setData('email', e.target.value)}
                        error={errors.email}
                      />
                      <SiteField
                        id="birth_date"
                        label={isAr ? 'تاريخ الميلاد' : 'Date of birth'}
                        type="date"
                        required
                        max={today}
                        value={data.birth_date}
                        disabled={processing}
                        onChange={(e) => setData('birth_date', e.target.value)}
                        error={errors.birth_date}
                      />
                      <SiteSelect
                        id="gender"
                        label={isAr ? 'الجنس' : 'Gender'}
                        value={data.gender}
                        onChange={(e) => setData('gender', e.target.value)}
                        error={errors.gender}
                        required
                        disabled={processing}
                      >
                        <option value="">{isAr ? 'اختر...' : 'Select...'}</option>
                        <option value="male">{isAr ? 'ذكر' : 'Male'}</option>
                        <option value="female">{isAr ? 'أنثى' : 'Female'}</option>
                      </SiteSelect>
                      <SiteField
                        id="city"
                        label={isAr ? 'المدينة' : 'City'}
                        type="text"
                        autoComplete="address-level2"
                        value={data.city}
                        disabled={processing}
                        onChange={(e) => setData('city', e.target.value)}
                        error={errors.city}
                      />
                      <SiteField
                        id="address"
                        label={isAr ? 'العنوان' : 'Address'}
                        type="text"
                        autoComplete="street-address"
                        value={data.address}
                        disabled={processing}
                        onChange={(e) => setData('address', e.target.value)}
                        error={errors.address}
                        wrapClass="site-md:col-span-2"
                      />
                    </div>
                  </FormSection>

                  <FormSection title={isAr ? 'القسم والشعبة والمؤهل السابق' : 'Academic placement & eligibility'}>
                    <div className="site-md:grid-cols-2 grid gap-[26px]">
                      <SiteSelect
                        id="applicant_type"
                        label={isAr ? 'فئة القبول' : 'Applicant type'}
                        value={data.applicant_type}
                        onChange={(e) => setData('applicant_type', e.target.value as 'new' | 'transfer')}
                        disabled={processing}
                      >
                        <option value="new">{isAr ? 'طالب مستجد' : 'New student'}</option>
                        <option value="transfer">{isAr ? 'طالب منتقل (معادلة مقررات)' : 'Transfer student'}</option>
                      </SiteSelect>
                      <SiteSelect
                        id="is_international"
                        label={isAr ? 'الجنسية / صفة القيد' : 'Residency status'}
                        value={data.is_international ? '1' : '0'}
                        onChange={(e) => setData('is_international', e.target.value === '1')}
                        disabled={processing}
                      >
                        <option value="0">{isAr ? 'طالب محلي (ليبي)' : 'Local student (Libyan)'}</option>
                        <option value="1">{isAr ? 'طالب دولي (غير ليبي)' : 'International student'}</option>
                      </SiteSelect>
                      <SiteSelect
                        id="previous_qualification"
                        label={isAr ? 'المؤهل العلمي السابق' : 'Previous qualification'}
                        value={data.previous_qualification}
                        onChange={(e) => setData('previous_qualification', e.target.value as typeof data.previous_qualification)}
                        disabled={processing}
                      >
                        <option value="secondary_science">{isAr ? 'الشهادة الثانوية العامة (القسم العلمي)' : 'General Secondary (Science)'}</option>
                        <option value="technical_diploma">{isAr ? 'شهادة المعهد المتوسط الفني' : 'Technical Intermediate Diploma'}</option>
                        <option value="other">{isAr ? 'ما يعادلهما' : 'Equivalent qualification'}</option>
                      </SiteSelect>
                      {data.is_international ? (
                        <SiteField
                          id="passport_no"
                          label={isAr ? 'رقم جواز السفر' : 'Passport number'}
                          type="text"
                          dir="ltr"
                          value={data.passport_no}
                          disabled={processing}
                          onChange={(e) => setData('passport_no', e.target.value)}
                          error={errors.passport_no}
                        />
                      ) : (
                        <SiteField
                          id="national_id"
                          label={isAr ? 'الرقم الوطني' : 'National ID'}
                          type="text"
                          dir="ltr"
                          value={data.national_id}
                          disabled={processing}
                          onChange={(e) => setData('national_id', e.target.value)}
                          error={errors.national_id}
                        />
                      )}
                      <SiteSelect
                        id="department_id"
                        label={isAr ? 'القسم' : 'Department'}
                        value={data.department_id}
                        onChange={(e) => setData({ ...data, department_id: e.target.value, program_id: '' })}
                        error={errors.department_id}
                        required
                        disabled={processing}
                      >
                        <option value="">{isAr ? 'اختر القسم...' : 'Choose a department...'}</option>
                        {departments.map((dept) => (
                          <option key={dept.id} value={String(dept.id)}>
                            {dept.name}
                          </option>
                        ))}
                      </SiteSelect>
                      <SiteSelect
                        id="program_id"
                        label={isAr ? 'البرنامج / التخصص' : 'Program / specialization'}
                        value={data.program_id}
                        onChange={(e) => setData('program_id', e.target.value)}
                        error={errors.program_id}
                        required
                        disabled={processing || !data.department_id}
                      >
                        <option value="">
                          {data.department_id
                            ? isAr
                              ? 'اختر البرنامج...'
                              : 'Choose a program...'
                            : isAr
                              ? 'اختر قسماً أولاً'
                              : 'Pick a department first'}
                        </option>
                        {programOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </SiteSelect>
                    </div>
                  </FormSection>

                  <FormSection title={isAr ? 'كلمة المرور' : 'Account password'} className="border-b-0">
                    <div className="site-md:grid-cols-2 grid gap-[26px]">
                      <SitePassword
                        id="password"
                        label={t.auth.password}
                        required
                        dir="ltr"
                        autoComplete="new-password"
                        value={data.password}
                        disabled={processing}
                        onChange={(e) => setData('password', e.target.value)}
                        error={errors.password}
                      />
                      <SitePassword
                        id="password_confirmation"
                        label={t.auth.confirmPassword}
                        required
                        dir="ltr"
                        autoComplete="new-password"
                        value={data.password_confirmation}
                        disabled={processing}
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                        error={errors.password_confirmation}
                      />
                    </div>
                  </FormSection>

                  {/* Honeypot — must stay empty and invisible */}
                  <input
                    type="text"
                    name="company"
                    id="company"
                    value={data.company}
                    onChange={(e) => setData('company', e.target.value)}
                    className="hidden"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                  />

                  {visibleDocs.length > 0 && (
                    <div className="border-line bg-cream mt-6 border p-5">
                      <p className="text-ink m-0 text-[12px] font-bold">
                        {isAr
                          ? 'المستندات المطلوبة لملف الطالب (مكتب المسجل العام – قسم القبول والتسجيل):'
                          : 'Required documents for your student file (General Registrar Office):'}
                      </p>
                      <ul className="text-ink-muted m-0 mt-3 list-disc space-y-1 ps-5 text-[12px] leading-[1.9]">
                        {visibleDocs.map((doc) => {
                          const meta = [
                            doc.notes,
                            doc.must_be_original ? (isAr ? 'أصل معتمد' : 'Original required') : null,
                            doc.requires_expiry ? (isAr ? 'ساري المفعول' : 'Must be valid') : null,
                          ]
                            .filter(Boolean)
                            .join(' · ');

                          return (
                            <li key={doc.id}>
                              <span className="text-ink font-medium">
                                {doc.name}
                                {doc.is_required ? <span className="text-coral"> *</span> : null}
                              </span>
                              {meta ? ` — ${meta}` : ''}
                            </li>
                          );
                        })}
                      </ul>
                      <p className="border-line text-ink-muted m-0 mt-3 border-t pt-3 text-[11px] leading-[1.9]">
                        {isAr
                          ? 'أحضر هذه المستندات معك عند زيارتك للكلية لتفعيل حسابك. رسوم القبول وفتح الملف: 200 د.ل (تُدفع لمرة واحدة) · الرسوم الدراسية: 4,000 د.ل سنوياً (2,000 د.ل / فصل).'
                          : 'Bring these documents with you when you visit us to activate your account. Registration & file opening fee: 200 LYD (one-time) · Tuition: 4,000 LYD/year (2,000 LYD/semester).'}
                      </p>
                    </div>
                  )}

                  <SiteButton type="submit" variant="accent" disabled={processing} className="mt-8 w-full">
                    {processing ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
                    {isAr ? 'إرسال الطلب للاعتماد' : 'Submit application for review'}
                  </SiteButton>

                  <p className="text-ink-muted mt-5 mb-0 text-center text-[11px] leading-[1.9]">
                    {isAr
                      ? 'يبقى طلبك قيد المراجعة. بعد استلام مستنداتك في الكلية واعتماد الطلب، يُفعّل حسابك ويصلك بريد إلكتروني يتضمن كلمة مرور مؤقتة للدخول واختيار موادك الدراسية.'
                      : 'Your application stays pending review. Once your documents are received at the college and your application is approved, your account is activated and we email you a temporary password to sign in and pick your subjects.'}
                  </p>
                </form>
              )}
            </div>
          </div>
        </section>

        <InnerSection
          tone="paper"
          kicker={t.applicationSteps.label}
          title={t.applicationSteps.title}
          accent={t.applicationSteps.titleAccent}
          lead={t.applicationSteps.description}
        >
          <StepList items={t.applicationSteps.steps.map((step) => ({ title: step.title, body: step.description }))} />
        </InnerSection>

        <CtaBand />
      </SiteLayout>
    </>
  );
}
