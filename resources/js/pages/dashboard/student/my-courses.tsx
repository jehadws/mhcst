import { PendingApprovalBanner, StudentNotLinkedCard, StudentProfileHeader, type StudentProfile } from '@/components/dashboard/student';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useSite } from '@/context/site-context';
import AppLayout from '@/layouts/app-layout';
import { enrollmentStatusLabel, semesterLabel, termLabel } from '@/lib/cms-helpers';
import { BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { BookOpen, ClipboardList, Download, ExternalLink, FileText, Info, Megaphone } from 'lucide-react';

interface CourseSubject {
  id: number;
  code: string;
  name: string;
  credits: number;
  has_lab: boolean;
}

interface CourseEnrollment {
  id: number;
  status: string;
  academic_year: string;
  semester: string;
  subject: CourseSubject | null;
}

interface SubjectMaterialItem {
  id: number;
  subject_id: number;
  title: string;
  description?: string | null;
  type: 'file' | 'link';
  file_name?: string | null;
  file_size?: number | null;
  external_url?: string | null;
  created_at: string;
}

interface SubjectAnnouncementItem {
  id: number;
  subject_id: number;
  title: string;
  body: string;
  priority: 'normal' | 'important';
  pinned: boolean;
  created_at: string;
  author?: { id: number; name: string } | null;
}

interface MyCoursesProps {
  student: StudentProfile | null;
  enrollments: CourseEnrollment[];
  materialsBySubject?: Record<number, SubjectMaterialItem[]>;
  announcementsBySubject?: Record<number, SubjectAnnouncementItem[]>;
  term: { academic_year: string | null; semester: string | null };
  registration_window: { open: boolean; student_active: boolean };
}

export default function MyCourses({
  student,
  enrollments,
  materialsBySubject = {},
  announcementsBySubject = {},
  term,
  registration_window: registrationWindow,
}: MyCoursesProps) {
  const { t, locale } = useSite();
  const c = t.cms;
  const reg = c.registration;
  const ar = locale === 'ar';

  const termConfigured = term.academic_year !== null && term.semester !== null;
  const canRegister = termConfigured && registrationWindow.open && registrationWindow.student_active;

  const termGroups = new Map<string, CourseEnrollment[]>();
  for (const enrollment of enrollments) {
    const key = `${enrollment.academic_year} · ${semesterLabel(c, enrollment.semester)}`;
    termGroups.set(key, [...(termGroups.get(key) ?? []), enrollment]);
  }

  const breadcrumbs: BreadcrumbItem[] = [
    { title: t.dashboard.sidebar.items.dashboard, href: '/dashboard' },
    { title: c.myStudies.courses, href: '/dashboard/my-courses' },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.myStudies.courses} />
      <div className="space-y-6 px-4 py-6">
        {student === null ? (
          <StudentNotLinkedCard locale={locale} />
        ) : (
          <div className="space-y-6">
            {student.status === 'pending' && <PendingApprovalBanner locale={locale} />}
            <StudentProfileHeader locale={locale} student={student} transcriptUrl={route('dashboard.my-transcript')} />

            <Card>
              <CardHeader>
                <CardTitle className="text-base">{c.myStudies.currentTerm}</CardTitle>
                <CardDescription>{termLabel(c, term)}</CardDescription>
              </CardHeader>
              <CardContent>
                {canRegister ? (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-muted-foreground text-sm">{c.myStudies.pickSubjects}</p>
                    <Button asChild className="shrink-0 gap-2">
                      <Link href={route('dashboard.subject-registration.index')}>
                        <ClipboardList className="h-4 w-4" />
                        {reg.title}
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <p className="text-muted-foreground flex items-center gap-2 text-sm">
                    <Info className="h-4 w-4 shrink-0" />
                    {termConfigured ? reg.noWindow : reg.blockedNoTerm}
                  </p>
                )}
              </CardContent>
            </Card>

            {termGroups.size === 0 ? (
              <Card>
                <CardContent className="text-muted-foreground flex flex-col items-center gap-2 p-8 text-center">
                  <BookOpen className="h-8 w-8 opacity-50" />
                  {c.common.noRecords}
                </CardContent>
              </Card>
            ) : (
              [...termGroups.entries()].map(([termKey, termEnrollments]) => (
                <Card key={termKey}>
                  <CardHeader>
                    <CardTitle className="text-base">{termKey}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="divide-y">
                      {termEnrollments.map((enrollment) => {
                        const subjectId = enrollment.subject?.id;
                        const subjectMaterials = subjectId ? (materialsBySubject[subjectId] ?? []) : [];
                        const subjectAnnouncements = subjectId ? (announcementsBySubject[subjectId] ?? []) : [];

                        return (
                          <li key={enrollment.id} className="space-y-3 py-4 first:pt-0 last:pb-0">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium">{enrollment.subject?.name ?? c.common.notSpecified}</p>
                                <p className="text-muted-foreground text-xs">
                                  {enrollment.subject?.code}
                                  {enrollment.subject ? ` · ${enrollment.subject.credits} ${reg.credits}` : ''}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
                                {enrollment.subject?.has_lab && <Badge variant="outline">{reg.lab}</Badge>}
                                <Badge variant={enrollment.status === 'active' ? 'default' : 'secondary'}>
                                  {enrollmentStatusLabel(c, enrollment.status)}
                                </Badge>
                              </div>
                            </div>

                            {subjectAnnouncements.length > 0 && (
                              <div className="bg-muted/40 space-y-2 rounded-lg border p-3">
                                <p className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold">
                                  <Megaphone className="h-3.5 w-3.5" />
                                  {ar ? 'إعلانات المادة' : 'Course announcements'}
                                </p>
                                {subjectAnnouncements.map((ann) => (
                                  <div key={ann.id} className="border-b pb-2 text-xs last:border-b-0 last:pb-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-semibold">{ann.title}</span>
                                      {ann.priority === 'important' && <Badge variant="destructive">{ar ? 'مهم' : 'Important'}</Badge>}
                                      <span className="text-muted-foreground">{ann.created_at.slice(0, 10)}</span>
                                    </div>
                                    <p className="text-muted-foreground mt-1 whitespace-pre-line">{ann.body}</p>
                                  </div>
                                ))}
                              </div>
                            )}

                            {subjectMaterials.length > 0 && (
                              <div className="space-y-2 rounded-lg border p-3">
                                <p className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold">
                                  <FileText className="h-3.5 w-3.5" />
                                  {ar ? `المواد العلمية (${subjectMaterials.length})` : `Lecture materials (${subjectMaterials.length})`}
                                </p>
                                <ul className="space-y-1.5">
                                  {subjectMaterials.map((mat) => (
                                    <li key={mat.id} className="flex items-center justify-between gap-3 text-xs">
                                      <div className="min-w-0">
                                        <span className="font-medium">{mat.title}</span>
                                        {mat.description && <span className="text-muted-foreground"> — {mat.description}</span>}
                                      </div>
                                      {mat.type === 'file' ? (
                                        <Button variant="outline" size="sm" asChild className="h-7 shrink-0 gap-1.5 text-xs">
                                          <a href={`/dashboard/materials/${mat.id}/download`}>
                                            <Download className="h-3.5 w-3.5" />
                                            {ar ? 'تحميل' : 'Download'}
                                          </a>
                                        </Button>
                                      ) : mat.external_url ? (
                                        <Button variant="outline" size="sm" asChild className="h-7 shrink-0 gap-1.5 text-xs">
                                          <a href={mat.external_url} target="_blank" rel="noopener noreferrer">
                                            <ExternalLink className="h-3.5 w-3.5" />
                                            {ar ? 'فتح' : 'Open'}
                                          </a>
                                        </Button>
                                      ) : null}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
