import AcademicFlowBar from '@/components/cms/academic-flow-bar';
import CmsErrorBanner from '@/components/cms/cms-error-banner';
import CmsPagination from '@/components/cms/cms-pagination';
import ConfirmationDialog from '@/components/confirmation-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCms } from '@/hooks/use-cms';
import AppLayout from '@/layouts/app-layout';
import { cmsBreadcrumbs } from '@/lib/cms-helpers';
import { cn } from '@/lib/utils';
import { BreadcrumbItem, PaginatedData } from '@/types';
import { CmsDepartment, CmsLevel, CmsProgram } from '@/types/cms';
import { Head, Link, router } from '@inertiajs/react';
import { AlertCircle, Building2, Edit, Layers, Plus, Printer, Search, Trash2, Users, X } from 'lucide-react';
import { FormEventHandler, useMemo, useState } from 'react';

interface Filters {
  search?: string;
  department_id?: string;
  program_id?: string;
}

interface ProgramGroup {
  key: string;
  program: CmsProgram | null;
  semesters: Array<{ semesterNumber: number; items: CmsLevel[] }>;
  groupCount: number;
  totalStudents: number;
  totalCapacity: number;
}

interface DepartmentGroup {
  key: string;
  department: CmsDepartment | null;
  programs: ProgramGroup[];
  groupCount: number;
  totalStudents: number;
  totalCapacity: number;
}

export default function LevelsIndex({
  levels,
  departments,
  programs = [],
  filters,
}: {
  levels: PaginatedData<CmsLevel>;
  departments: CmsDepartment[];
  programs?: CmsProgram[];
  filters: Filters;
}) {
  const { c, locale } = useCms();
  const ar = locale === 'ar';

  const visiblePrograms = filters.department_id
    ? programs.filter((program) => String(program.department_id) === String(filters.department_id))
    : programs;

  const breadcrumbs: BreadcrumbItem[] = cmsBreadcrumbs(c, [{ label: c.nav.levels, href: '/cms/levels' }]);

  const [deleteItem, setDeleteItem] = useState<CmsLevel | null>(null);

  const hasFilters = !!(filters.search || filters.department_id || filters.program_id);

  const applyFilter = (key: string, value: string) => {
    const next: Filters = { ...filters, [key]: value || undefined };
    if (key === 'department_id') {
      next.program_id = undefined;
    }
    router.get('/cms/levels', next, { preserveState: true });
  };

  const search: FormEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    router.get('/cms/levels', { ...filters, search: (e.target as HTMLFormElement).search.value });
  };

  const handleDelete = () => {
    if (!deleteItem) return;
    router.delete(`/cms/levels/${deleteItem.id}`, {
      onFinish: () => setDeleteItem(null),
    });
  };

  const { deptGroups, pageSummary } = useMemo(() => {
    const deptMap = new Map<string, DepartmentGroup>();
    let enrolled = 0;
    let capacitySum = 0;
    let fullCount = 0;

    for (const lvl of levels.data) {
      const deptKey = String(lvl.department_id ?? 'none');
      let deptGroup = deptMap.get(deptKey);
      if (!deptGroup) {
        deptGroup = {
          key: deptKey,
          department: lvl.department ?? null,
          programs: [],
          groupCount: 0,
          totalStudents: 0,
          totalCapacity: 0,
        };
        deptMap.set(deptKey, deptGroup);
      }

      const students = lvl.students_count ?? 0;
      const capacity = Math.max(0, lvl.capacity ?? 0);
      enrolled += students;
      capacitySum += capacity;
      if (capacity > 0 && students >= capacity) {
        fullCount += 1;
      }

      deptGroup.groupCount += 1;
      deptGroup.totalStudents += students;
      deptGroup.totalCapacity += capacity;

      const progKey = lvl.program_id ? String(lvl.program_id) : 'unassigned';
      let progGroup = deptGroup.programs.find((p) => p.key === progKey);
      if (!progGroup) {
        progGroup = {
          key: progKey,
          program: lvl.program ?? null,
          semesters: [],
          groupCount: 0,
          totalStudents: 0,
          totalCapacity: 0,
        };
        deptGroup.programs.push(progGroup);
      }

      progGroup.groupCount += 1;
      progGroup.totalStudents += students;
      progGroup.totalCapacity += capacity;

      const semesterNumber = lvl.semester_number ?? (lvl.year - 1) * 2 + 1;
      let semesterBucket = progGroup.semesters.find((s) => s.semesterNumber === semesterNumber);
      if (!semesterBucket) {
        semesterBucket = { semesterNumber, items: [] };
        progGroup.semesters.push(semesterBucket);
      }
      semesterBucket.items.push(lvl);
    }

    for (const d of deptMap.values()) {
      for (const p of d.programs) {
        p.semesters.sort((a, b) => a.semesterNumber - b.semesterNumber);
        for (const s of p.semesters) {
          s.items.sort((a, b) => a.section.localeCompare(b.section));
        }
      }
      d.programs.sort((a, b) => {
        if (!a.program && b.program) return 1;
        if (a.program && !b.program) return -1;
        return (a.program?.name ?? '').localeCompare(b.program?.name ?? '');
      });
    }

    return {
      deptGroups: Array.from(deptMap.values()),
      pageSummary: {
        groups: levels.total,
        enrolled,
        capacity: capacitySum,
        fullCount,
      },
    };
  }, [levels.data, levels.total]);

  const displayName = (item?: { name: string; name_en?: string | null } | null) => (item ? (ar ? item.name : item.name_en || item.name) : '—');

  const summaryPct = pageSummary.capacity > 0 ? Math.min(100, Math.round((pageSummary.enrolled / pageSummary.capacity) * 100)) : 0;

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={c.nav.levels} />
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <CmsErrorBanner />

        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl leading-snug font-extrabold sm:text-3xl ltr:tracking-tight rtl:tracking-normal">{c.levels.title}</h1>
            <p className="text-muted-foreground text-sm">{c.levels.subtitle}</p>
          </div>
          <Button asChild className="gap-2 rounded-lg shadow-sm">
            <Link href={filters.program_id ? `/cms/levels/create?program_id=${filters.program_id}` : '/cms/levels/create'}>
              <Plus className="h-4 w-4" /> {c.levels.add}
            </Link>
          </Button>
        </div>

        <AcademicFlowBar current="levels" />

        {/* Compact Summary Strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="bg-card flex items-center gap-3.5 rounded-xl border px-4 py-3.5">
            <div className="bg-primary/10 text-primary grid h-10 w-10 shrink-0 place-items-center rounded-lg">
              <Layers className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-muted-foreground text-xs font-medium">{ar ? 'إجمالي المجموعات' : 'Total groups'}</p>
              <p className="font-display text-xl leading-tight font-extrabold tabular-nums">{pageSummary.groups}</p>
            </div>
          </div>

          <div className="bg-card flex items-center gap-3.5 rounded-xl border px-4 py-3.5">
            <div className="bg-info/10 text-info grid h-10 w-10 shrink-0 place-items-center rounded-lg">
              <Users className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-muted-foreground text-xs font-medium">{ar ? 'طلاب هذه الصفحة' : 'Enrolled (page)'}</p>
              <p className="font-display text-xl leading-tight font-extrabold tabular-nums">{pageSummary.enrolled}</p>
            </div>
          </div>

          <div className="bg-card flex items-center gap-3.5 rounded-xl border px-4 py-3.5">
            <div className="bg-success/10 text-success grid h-10 w-10 shrink-0 place-items-center rounded-lg">
              <Building2 className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-muted-foreground text-xs font-medium">{ar ? 'نسبة الإشغال' : 'Occupancy'}</p>
                <span className="text-xs font-bold tabular-nums">{summaryPct}%</span>
              </div>
              <div className="bg-muted mt-2 h-1.5 w-full overflow-hidden rounded-full">
                <div className="bg-success h-full rounded-full transition-all" style={{ width: `${summaryPct}%` }} />
              </div>
            </div>
          </div>

          <div className="bg-card flex items-center gap-3.5 rounded-xl border px-4 py-3.5">
            <div
              className={cn(
                'grid h-10 w-10 shrink-0 place-items-center rounded-lg',
                pageSummary.fullCount > 0 ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground',
              )}
            >
              <AlertCircle className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-muted-foreground text-xs font-medium">{ar ? 'مجموعات مكتملة' : 'At capacity'}</p>
              <p className="font-display text-xl leading-tight font-extrabold tabular-nums">{pageSummary.fullCount}</p>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-card flex flex-wrap items-center gap-2.5 rounded-xl border p-2.5">
          <form onSubmit={search} className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2" />
            <Input
              name="search"
              defaultValue={filters.search}
              placeholder={c.levels.search}
              className="bg-muted/50 border-0 ps-9 shadow-none focus-visible:ring-1"
            />
          </form>

          <select
            className="bg-muted/50 hover:bg-muted focus:ring-primary h-9 rounded-lg border-0 px-3 text-sm font-medium transition-colors outline-none focus:ring-1"
            value={filters.department_id ?? ''}
            onChange={(e) => applyFilter('department_id', e.target.value)}
          >
            <option value="">{c.levels.allDepartments}</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {displayName(dept)}
              </option>
            ))}
          </select>

          <select
            className="bg-muted/50 hover:bg-muted focus:ring-primary h-9 rounded-lg border-0 px-3 text-sm font-medium transition-colors outline-none focus:ring-1"
            value={filters.program_id ?? ''}
            onChange={(e) => applyFilter('program_id', e.target.value)}
          >
            <option value="">{c.levels.allPrograms}</option>
            {visiblePrograms.map((program) => (
              <option key={program.id} value={program.id}>
                {displayName(program)}
              </option>
            ))}
          </select>

          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.get('/cms/levels', {}, { preserveState: true })}
              className="h-9 gap-1 px-2.5 text-xs"
            >
              <X className="h-3.5 w-3.5" /> {ar ? 'مسح' : 'Clear'}
            </Button>
          )}
        </div>

        {/* Grouped Hierarchy (Single Border Layer) */}
        {levels.data.length === 0 ? (
          <div className="bg-card flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-16 text-center">
            <div className="bg-primary/10 text-primary mb-4 grid h-12 w-12 place-items-center rounded-full">
              <Layers className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold">{c.levels.empty}</h2>
            <p className="text-muted-foreground mt-1 max-w-sm text-xs">
              {ar ? 'أنشئ مجموعة جديدة لبدء توزيع الطلاب وطباعة كشوف الحضور.' : 'Add a group to start assigning students and printing class rosters.'}
            </p>
            <Button asChild size="sm" className="mt-5 gap-1.5">
              <Link href="/cms/levels/create">
                <Plus className="h-4 w-4" /> {c.levels.add}
              </Link>
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-8">
            {deptGroups.map((deptGroup) => {
              const deptPct = deptGroup.totalCapacity > 0 ? Math.min(100, Math.round((deptGroup.totalStudents / deptGroup.totalCapacity) * 100)) : 0;

              return (
                <section key={deptGroup.key} className="flex flex-col gap-3">
                  {/* Department Heading — open air, no outer border */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                    <div className="flex items-center gap-2.5">
                      <span className="bg-primary h-5 w-1 rounded-full" aria-hidden="true" />
                      <h2 className="font-display text-lg leading-snug font-extrabold">
                        {deptGroup.department ? (
                          <Link href={`/cms/programs?department_id=${deptGroup.department.id}`} className="hover:text-primary transition-colors">
                            {displayName(deptGroup.department)}
                          </Link>
                        ) : (
                          '—'
                        )}
                      </h2>
                      <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums">
                        {ar ? `${deptGroup.groupCount} مجموعات` : `${deptGroup.groupCount} groups`}
                      </span>
                    </div>
                    <div className="text-muted-foreground flex items-center gap-2.5 text-xs tabular-nums">
                      <span>
                        {deptGroup.totalStudents} / {deptGroup.totalCapacity} {c.levels.studentsUnit}
                      </span>
                      <div className="bg-muted hidden h-1.5 w-20 overflow-hidden rounded-full sm:block">
                        <div className="bg-primary h-full rounded-full" style={{ width: `${deptPct}%` }} />
                      </div>
                    </div>
                  </div>

                  {/* One clean card per Program — hairline rows inside, zero nested borders */}
                  <div className="flex flex-col gap-3">
                    {deptGroup.programs.map((progGroup) => (
                      <div key={progGroup.key} className="bg-card overflow-hidden rounded-2xl border shadow-xs">
                        {/* Program Card Header */}
                        <div className="bg-muted/25 flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="bg-primary/10 text-primary grid h-8 w-8 shrink-0 place-items-center rounded-lg">
                              <Layers className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              {progGroup.program ? (
                                <Link
                                  href={`/cms/programs/${progGroup.program.id}?tab=sections`}
                                  className="hover:text-primary text-sm font-bold transition-colors"
                                >
                                  {displayName(progGroup.program)}
                                </Link>
                              ) : (
                                <span className="text-muted-foreground text-sm font-semibold">{c.levels.unassignedProgram}</span>
                              )}
                              <p className="text-muted-foreground text-xs tabular-nums">
                                {ar
                                  ? `${progGroup.totalStudents} طالب من أصل ${progGroup.totalCapacity} مقعد`
                                  : `${progGroup.totalStudents} of ${progGroup.totalCapacity} seats filled`}
                              </p>
                            </div>
                          </div>

                          {progGroup.program && (
                            <Button variant="outline" size="sm" asChild className="bg-background h-8 gap-1.5 rounded-lg px-3 text-xs">
                              <Link href={`/cms/levels/create?program_id=${progGroup.program.id}`}>
                                <Plus className="h-3.5 w-3.5" /> {ar ? 'إضافة مجموعة' : 'Add group'}
                              </Link>
                            </Button>
                          )}
                        </div>

                        {/* Hairline-divided Semester Rows */}
                        <div className="divide-border/70 divide-y">
                          {progGroup.semesters.map((semesterBucket) => (
                            <div key={semesterBucket.semesterNumber} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-start sm:gap-5">
                              {/* Semester Label Pill */}
                              <div className="shrink-0 sm:w-28 sm:pt-2">
                                <span className="text-muted-foreground bg-muted/70 inline-flex items-center rounded-md px-2.5 py-1 text-xs font-bold">
                                  {ar ? `الفصل ${semesterBucket.semesterNumber}` : `Semester ${semesterBucket.semesterNumber}`}
                                </span>
                              </div>

                              {/* Sleek borderless-tinted Group Rows */}
                              <div className="divide-border/50 flex flex-1 flex-col divide-y">
                                {semesterBucket.items.map((lvl) => {
                                  const students = lvl.students_count ?? 0;
                                  const capacity = Math.max(0, lvl.capacity ?? 0);
                                  const pct = capacity > 0 ? Math.min(100, Math.round((students / capacity) * 100)) : 0;
                                  const isFull = capacity > 0 && students >= capacity;
                                  const isNearFull = capacity > 0 && !isFull && pct >= 85;

                                  return (
                                    <div
                                      key={lvl.id}
                                      className="hover:bg-muted/35 -mx-2 flex flex-wrap items-center justify-between gap-3 rounded-lg px-2 py-2.5 transition-colors first:pt-1 last:pb-1 sm:flex-nowrap"
                                    >
                                      {/* Monogram + Group Name */}
                                      <div className="flex min-w-[140px] items-center gap-3">
                                        <span
                                          className={cn(
                                            'grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-extrabold',
                                            isFull
                                              ? 'bg-destructive/10 text-destructive'
                                              : isNearFull
                                                ? 'bg-warning/15 text-warning'
                                                : 'bg-primary/10 text-primary',
                                          )}
                                          dir="ltr"
                                        >
                                          {lvl.section}
                                        </span>
                                        <div className="flex items-center gap-2">
                                          <span className="text-sm font-semibold">{c.levels.sectionLabel.replace('{section}', lvl.section)}</span>
                                          {isFull && (
                                            <span className="bg-destructive/10 text-destructive rounded-full px-2 py-0.5 text-[11px] font-bold">
                                              {ar ? 'مكتملة' : 'Full'}
                                            </span>
                                          )}
                                          {isNearFull && (
                                            <span className="bg-warning/15 text-warning rounded-full px-2 py-0.5 text-[11px] font-bold">
                                              {ar ? 'شبه مكتملة' : 'Almost full'}
                                            </span>
                                          )}
                                        </div>
                                      </div>

                                      {/* Inline Capacity Bar + Student Link */}
                                      <div className="flex flex-1 items-center justify-start gap-3 sm:justify-center">
                                        <div className="bg-muted h-1.5 w-24 overflow-hidden rounded-full sm:w-36 md:w-44">
                                          <div
                                            className={cn(
                                              'h-full rounded-full transition-all',
                                              isFull ? 'bg-destructive' : isNearFull ? 'bg-warning' : 'bg-primary',
                                            )}
                                            style={{ width: `${pct}%` }}
                                          />
                                        </div>
                                        <Link
                                          href={`/cms/students?level_id=${lvl.id}`}
                                          className="hover:text-primary inline-flex min-w-[76px] items-center gap-1 text-xs font-semibold tabular-nums transition-colors"
                                        >
                                          <span className="text-foreground">{students}</span>
                                          <span className="text-muted-foreground">/ {capacity}</span>
                                        </Link>
                                      </div>

                                      {/* Quiet Actions */}
                                      <div className="flex shrink-0 items-center gap-0.5">
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="text-muted-foreground hover:text-foreground h-8 w-8 rounded-lg"
                                          asChild
                                          title={c.levels.printList}
                                        >
                                          <a href={`/cms/levels/${lvl.id}/students-print`} target="_blank" rel="noopener noreferrer">
                                            <Printer className="h-4 w-4" />
                                          </a>
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="text-muted-foreground hover:text-foreground h-8 w-8 rounded-lg"
                                          asChild
                                          title={c.common.edit}
                                        >
                                          <Link href={`/cms/levels/${lvl.id}/edit`}>
                                            <Edit className="h-4 w-4" />
                                          </Link>
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive h-8 w-8 rounded-lg"
                                          onClick={() => setDeleteItem(lvl)}
                                          title={c.common.delete}
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </Button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        <CmsPagination paginator={levels} />

        <ConfirmationDialog
          isOpen={!!deleteItem}
          onClose={() => setDeleteItem(null)}
          onConfirm={handleDelete}
          title={c.levels.deleteTitle}
          description={c.levels.deleteDescription}
        />
      </div>
    </AppLayout>
  );
}
