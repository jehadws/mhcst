import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { router } from '@inertiajs/react';
import { Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

export interface GradingComponentRow {
  department_id?: number | null;
  code: string;
  name: string;
  weight_percent: number;
  max_score: number;
}

export interface GradingScaleRow {
  department_id?: number | null;
  letter: string;
  min_score: number;
  max_score: number;
  gpa_points: number;
  is_passing: boolean;
}

interface DepartmentOption {
  id: number;
  name: string;
}

interface GradingRulesPanelProps {
  locale: string;
  departments: DepartmentOption[];
  components: GradingComponentRow[];
  scales: GradingScaleRow[];
}

export function GradingRulesPanel({ locale, departments, components: initialComponents, scales: initialScales }: GradingRulesPanelProps) {
  const ar = locale === 'ar';
  const [selectedScope, setSelectedScope] = useState<string>('default');
  const departmentId = selectedScope === 'default' ? null : Number(selectedScope);

  const defaultComponents = useMemo(
    () =>
      initialComponents
        .filter((r) => r.department_id == null)
        .map(({ code, name, weight_percent, max_score }) => ({ code, name, weight_percent, max_score })),
    [initialComponents],
  );
  const defaultScales = useMemo(
    () =>
      initialScales
        .filter((r) => r.department_id == null)
        .map(({ letter, min_score, max_score, gpa_points, is_passing }) => ({ letter, min_score, max_score, gpa_points, is_passing })),
    [initialScales],
  );

  const scopeHasCustomComponents = useMemo(
    () => departmentId !== null && initialComponents.some((r) => r.department_id === departmentId),
    [departmentId, initialComponents],
  );
  const scopeHasCustomScales = useMemo(
    () => departmentId !== null && initialScales.some((r) => r.department_id === departmentId),
    [departmentId, initialScales],
  );

  const [components, setComponents] = useState<GradingComponentRow[]>(defaultComponents);
  const [scales, setScales] = useState<GradingScaleRow[]>(defaultScales);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const switchScope = (nextScope: string) => {
    setSelectedScope(nextScope);
    setErrorMsg(null);
    const nextDeptId = nextScope === 'default' ? null : Number(nextScope);

    const customComp = nextDeptId !== null ? initialComponents.filter((r) => r.department_id === nextDeptId) : [];
    const customScale = nextDeptId !== null ? initialScales.filter((r) => r.department_id === nextDeptId) : [];

    setComponents(
      (customComp.length > 0 ? customComp : defaultComponents).map(({ code, name, weight_percent, max_score }) => ({
        code,
        name,
        weight_percent,
        max_score,
      })),
    );
    setScales(
      (customScale.length > 0 ? customScale : defaultScales).map(({ letter, min_score, max_score, gpa_points, is_passing }) => ({
        letter,
        min_score,
        max_score,
        gpa_points,
        is_passing,
      })),
    );
  };

  const weightSum = components.reduce((acc, row) => acc + (Number(row.weight_percent) || 0), 0);

  const handleSave = () => {
    if (weightSum !== 100) {
      setErrorMsg(ar ? `يجب أن يكون مجموع الأوزان 100% (المجموع الحالي: ${weightSum}%).` : `Weights must total 100% (currently ${weightSum}%).`);
      return;
    }

    setErrorMsg(null);
    setSaving(true);
    router.put(
      '/cms/grading-rules',
      {
        department_id: departmentId,
        components: components.map((row) => ({
          code: row.code.trim(),
          name: row.name.trim(),
          weight_percent: Number(row.weight_percent) || 0,
          max_score: Number(row.max_score) || 100,
        })),
        scales: scales.map((row) => ({
          letter: row.letter.trim().toUpperCase(),
          min_score: Number(row.min_score) || 0,
          max_score: Number(row.max_score) || 0,
          gpa_points: Number(row.gpa_points) || 0,
          is_passing: !!row.is_passing,
        })),
      },
      {
        preserveScroll: true,
        onError: (errors) => {
          const first = Object.values(errors)[0];
          setErrorMsg(first ? String(first) : ar ? 'تعذر حفظ القواعد.' : 'Failed to save grading rules.');
        },
        onFinish: () => setSaving(false),
      },
    );
  };

  const handleResetDept = () => {
    if (departmentId === null) return;
    setSaving(true);
    router.delete(`/cms/grading-rules/${departmentId}`, {
      preserveScroll: true,
      onSuccess: () => {
        setComponents(defaultComponents.map((r) => ({ ...r })));
        setScales(defaultScales.map((r) => ({ ...r })));
        setErrorMsg(null);
      },
      onFinish: () => setSaving(false),
    });
  };

  return (
    <section className="bg-card space-y-6 rounded-xl border p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl leading-snug font-extrabold ltr:tracking-tight rtl:tracking-normal">
            {ar ? 'أوزان التقييم وسلم التقديرات لكل قسم' : 'Per-Department Grading Weights & Scales'}
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {ar
              ? 'خصص أوزان الاختبارات وسلم التقديرات لكل قسم علمي، أو عدّل القاعدة الافتراضية على مستوى الكلية.'
              : 'Override assessment weights and letter-grade scales per department, or edit the college-wide default.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className="bg-background h-9 rounded-lg border px-3 text-sm font-medium"
            value={selectedScope}
            onChange={(e) => switchScope(e.target.value)}
          >
            <option value="default">{ar ? 'الافتراضي العام للكلية' : 'College-wide Default'}</option>
            {departments.map((dept) => {
              const isCustom = initialComponents.some((r) => r.department_id === dept.id) || initialScales.some((r) => r.department_id === dept.id);
              return (
                <option key={dept.id} value={String(dept.id)}>
                  {dept.name}
                  {isCustom ? (ar ? ' (مخصص)' : ' (custom)') : ''}
                </option>
              );
            })}
          </select>
          {departmentId !== null && (
            <Badge variant={scopeHasCustomComponents || scopeHasCustomScales ? 'default' : 'outline'}>
              {scopeHasCustomComponents || scopeHasCustomScales
                ? ar
                  ? 'قاعدة مخصصة'
                  : 'Custom override'
                : ar
                  ? 'يرث الافتراضي'
                  : 'Inherits default'}
            </Badge>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border px-4 py-3 text-sm font-medium">{errorMsg}</div>
      )}

      {/* Assessment Components */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold">{ar ? 'عناصر التقييم (الأوزان %)' : 'Assessment Components'}</h3>
            <Badge
              variant="outline"
              className={cn(
                'tabular-nums',
                weightSum === 100 ? 'border-success/40 bg-success/10 text-success' : 'border-destructive/40 bg-destructive/10 text-destructive',
              )}
            >
              {weightSum}% / 100%
            </Badge>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => setComponents((prev) => [...prev, { code: `item_${prev.length + 1}`, name: '', weight_percent: 0, max_score: 100 }])}
          >
            <Plus className="h-3.5 w-3.5" /> {ar ? 'إضافة عنصر' : 'Add component'}
          </Button>
        </div>

        <div className="divide-y rounded-xl border">
          {components.map((row, idx) => (
            <div key={idx} className="grid gap-3 p-3 sm:grid-cols-[140px_1fr_110px_40px] sm:items-end">
              <div>
                <Label className="text-xs">{ar ? 'الرمز' : 'Code'}</Label>
                <Input
                  dir="ltr"
                  className="mt-1 h-9 font-mono text-xs"
                  value={row.code}
                  onChange={(e) => setComponents((prev) => prev.map((r, i) => (i === idx ? { ...r, code: e.target.value } : r)))}
                />
              </div>
              <div>
                <Label className="text-xs">{ar ? 'اسم العنصر' : 'Name'}</Label>
                <Input
                  className="mt-1 h-9 text-sm"
                  value={row.name}
                  onChange={(e) => setComponents((prev) => prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r)))}
                />
              </div>
              <div>
                <Label className="text-xs">{ar ? 'الوزن (%)' : 'Weight (%)'}</Label>
                <Input
                  dir="ltr"
                  type="number"
                  min={0}
                  max={100}
                  className="mt-1 h-9 tabular-nums"
                  value={row.weight_percent}
                  onChange={(e) => setComponents((prev) => prev.map((r, i) => (i === idx ? { ...r, weight_percent: Number(e.target.value) } : r)))}
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-destructive h-9 w-9"
                disabled={components.length <= 1}
                onClick={() => setComponents((prev) => prev.filter((_, i) => i !== idx))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* Letter Grade Scale */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold">{ar ? 'سلم التقديرات والنقاط' : 'Letter Grade Scale'}</h3>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => setScales((prev) => [...prev, { letter: 'D', min_score: 0, max_score: 49.99, gpa_points: 0, is_passing: false }])}
          >
            <Plus className="h-3.5 w-3.5" /> {ar ? 'إضافة تقدير' : 'Add grade'}
          </Button>
        </div>

        <div className="divide-y rounded-xl border">
          {scales.map((row, idx) => (
            <div key={idx} className="grid gap-3 p-3 sm:grid-cols-[90px_1fr_1fr_1fr_110px_40px] sm:items-end">
              <div>
                <Label className="text-xs">{ar ? 'التقدير' : 'Letter'}</Label>
                <Input
                  dir="ltr"
                  className="mt-1 h-9 font-mono text-sm font-bold"
                  value={row.letter}
                  onChange={(e) => setScales((prev) => prev.map((r, i) => (i === idx ? { ...r, letter: e.target.value } : r)))}
                />
              </div>
              <div>
                <Label className="text-xs">{ar ? 'من' : 'Min'}</Label>
                <Input
                  dir="ltr"
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  className="mt-1 h-9 tabular-nums"
                  value={row.min_score}
                  onChange={(e) => setScales((prev) => prev.map((r, i) => (i === idx ? { ...r, min_score: Number(e.target.value) } : r)))}
                />
              </div>
              <div>
                <Label className="text-xs">{ar ? 'إلى' : 'Max'}</Label>
                <Input
                  dir="ltr"
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  className="mt-1 h-9 tabular-nums"
                  value={row.max_score}
                  onChange={(e) => setScales((prev) => prev.map((r, i) => (i === idx ? { ...r, max_score: Number(e.target.value) } : r)))}
                />
              </div>
              <div>
                <Label className="text-xs">{ar ? 'النقاط (4.0)' : 'GPA (4.0)'}</Label>
                <Input
                  dir="ltr"
                  type="number"
                  step="0.01"
                  min={0}
                  max={4}
                  className="mt-1 h-9 tabular-nums"
                  value={row.gpa_points}
                  onChange={(e) => setScales((prev) => prev.map((r, i) => (i === idx ? { ...r, gpa_points: Number(e.target.value) } : r)))}
                />
              </div>
              <div className="flex h-9 items-center gap-2">
                <Checkbox
                  id={`pass-${idx}`}
                  checked={row.is_passing}
                  onCheckedChange={(v) => setScales((prev) => prev.map((r, i) => (i === idx ? { ...r, is_passing: !!v } : r)))}
                />
                <Label htmlFor={`pass-${idx}`} className="cursor-pointer text-xs font-medium">
                  {ar ? 'ناجح' : 'Pass'}
                </Label>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-destructive h-9 w-9"
                disabled={scales.length <= 1}
                onClick={() => setScales((prev) => prev.filter((_, i) => i !== idx))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <div>
          {departmentId !== null && (scopeHasCustomComponents || scopeHasCustomScales) && (
            <Button type="button" variant="outline" size="sm" className="gap-1.5" disabled={saving} onClick={handleResetDept}>
              <RotateCcw className="h-3.5 w-3.5" />
              {ar ? 'إعادة للافتراضي العام' : 'Reset to college default'}
            </Button>
          )}
        </div>
        <Button type="button" className="gap-1.5" disabled={saving || weightSum !== 100} onClick={handleSave}>
          <Save className="h-4 w-4" />
          {saving ? (ar ? 'جاري الحفظ...' : 'Saving...') : ar ? 'حفظ قواعد التقييم' : 'Save grading rules'}
        </Button>
      </div>
    </section>
  );
}
