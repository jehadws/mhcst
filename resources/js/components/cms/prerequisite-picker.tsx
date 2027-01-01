import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';

export interface PrerequisiteOption {
  id: number;
  code: string;
  name: string;
  name_en?: string | null;
}

interface PrerequisitePickerProps {
  locale: string;
  options: PrerequisiteOption[];
  selectedIds: number[];
  onChange: (nextIds: number[]) => void;
  error?: string;
}

export function PrerequisitePicker({ locale, options, selectedIds, onChange, error }: PrerequisitePickerProps) {
  const ar = locale === 'ar';
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => [opt.code, opt.name, opt.name_en].filter(Boolean).some((v) => String(v).toLowerCase().includes(q)));
  }, [options, query]);

  const selectedOptions = useMemo(() => options.filter((opt) => selectedIds.includes(opt.id)), [options, selectedIds]);

  const toggle = (id: number) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Label className="text-sm font-bold">{ar ? 'المتطلبات السابقة للمادة' : 'Prerequisites'}</Label>
          <p className="text-muted-foreground text-xs">
            {ar
              ? 'اختر المقررات التي يجب على الطالب اجتيازها قبل تسجيل هذه المادة.'
              : 'Select courses a student must pass before registering for this subject.'}
          </p>
        </div>
        <Badge variant="outline" className="text-xs tabular-nums">
          {selectedIds.length}
        </Badge>
      </div>

      {selectedOptions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => toggle(opt.id)}
              className="bg-primary/10 text-primary hover:bg-primary/20 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors"
            >
              <span dir="ltr" className="font-mono">
                {opt.code}
              </span>
              <span>{ar ? opt.name : opt.name_en || opt.name}</span>
              <X className="h-3 w-3" />
            </button>
          ))}
        </div>
      )}

      <div className="relative">
        <Search className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={ar ? 'ابحث برمز المادة أو اسمها...' : 'Search by code or name...'}
          className="ps-9"
        />
      </div>

      <div className="max-h-52 space-y-1 overflow-y-auto rounded-lg border p-2">
        {filtered.length === 0 ? (
          <p className="text-muted-foreground py-4 text-center text-xs">{ar ? 'لا توجد مواد مطابقة.' : 'No matching subjects.'}</p>
        ) : (
          filtered.map((opt) => {
            const checked = selectedIds.includes(opt.id);
            return (
              <label
                key={opt.id}
                className="hover:bg-muted/60 flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors"
              >
                <Checkbox checked={checked} onCheckedChange={() => toggle(opt.id)} />
                <span dir="ltr" className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold">
                  {opt.code}
                </span>
                <span className="truncate">{ar ? opt.name : opt.name_en || opt.name}</span>
              </label>
            );
          })
        )}
      </div>

      {error && <p className="text-destructive text-xs font-medium">{error}</p>}
    </div>
  );
}
