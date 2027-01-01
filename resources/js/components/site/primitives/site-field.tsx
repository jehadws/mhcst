import { useSite } from '@/context/site-context';
import { cn } from '@/lib/utils';
import { Eye, EyeOff } from 'lucide-react';
import { useState, type ReactNode } from 'react';

const fieldClass =
  'w-full rounded-[10px] border border-line bg-paper px-3.5 py-[11px] text-[14px] text-ink outline-none transition-[border-color,box-shadow,background-color] placeholder:text-ink-muted/65 focus:border-coral focus:bg-white focus:ring-3 focus:ring-coral/15 disabled:opacity-50';

interface FieldShellProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}

function FieldShell({ id, label, required, error, hint, className, children }: FieldShellProps) {
  return (
    <div className={cn('min-w-0', className)}>
      <label htmlFor={id} className="text-ink-muted mb-2 block text-[12px]">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-coral">
            {' '}
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p className="text-coral m-0 mt-2 text-[11px] font-semibold">{error}</p>
      ) : hint ? (
        <p className="text-ink-muted m-0 mt-2 text-[11px]">{hint}</p>
      ) : null}
    </div>
  );
}

interface SiteFieldProps extends Omit<React.ComponentProps<'input'>, 'className'> {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  wrapClass?: string;
}

export function SiteField({ id, label, required, error, hint, wrapClass, ...props }: SiteFieldProps) {
  return (
    <FieldShell id={id} label={label} required={required} error={error} hint={hint} className={wrapClass}>
      <input id={id} required={required} className={fieldClass} {...props} />
    </FieldShell>
  );
}

export function SitePassword({ id, label, required, error, hint, wrapClass, ...props }: SiteFieldProps) {
  const { t } = useSite();
  const [visible, setVisible] = useState(false);

  return (
    <FieldShell id={id} label={label} required={required} error={error} hint={hint} className={wrapClass}>
      <div className="relative">
        <input id={id} required={required} type={visible ? 'text' : 'password'} className={cn(fieldClass, 'pe-10')} {...props} />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? t.auth.hidePassword : t.auth.showPassword}
          aria-pressed={visible}
          className="text-ink-muted hover:text-coral absolute inset-y-0 end-0 grid w-9 place-items-center transition-colors"
        >
          {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        </button>
      </div>
    </FieldShell>
  );
}

interface SiteSelectProps extends Omit<React.ComponentProps<'select'>, 'className'> {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: ReactNode;
  wrapClass?: string;
}

export function SiteSelect({ id, label, required, error, hint, wrapClass, children, ...props }: SiteSelectProps) {
  return (
    <FieldShell id={id} label={label} required={required} error={error} hint={hint} className={wrapClass}>
      <select id={id} required={required} className={cn(fieldClass, 'cursor-pointer appearance-none')} {...props}>
        {children}
      </select>
    </FieldShell>
  );
}

interface SiteTextareaProps extends Omit<React.ComponentProps<'textarea'>, 'className'> {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: ReactNode;
  wrapClass?: string;
}

export function SiteTextarea({ id, label, required, error, hint, wrapClass, ...props }: SiteTextareaProps) {
  return (
    <FieldShell id={id} label={label} required={required} error={error} hint={hint} className={wrapClass}>
      <textarea id={id} required={required} className={cn(fieldClass, 'resize-y')} {...props} />
    </FieldShell>
  );
}

interface SiteRadioGroupProps {
  legend: string;
  name: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  wrapClass?: string;
}

export function SiteRadioGroup({ legend, name, options, value, onChange, error, required, wrapClass }: SiteRadioGroupProps) {
  return (
    <fieldset className={cn('min-w-0 border-0 p-0', wrapClass)}>
      <legend className="text-ink-muted mb-2 text-[12px]">
        {legend}
        {required ? (
          <span aria-hidden="true" className="text-coral">
            {' '}
            *
          </span>
        ) : null}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = value === option.value;
          return (
            <label
              key={option.value}
              className={cn(
                'cursor-pointer rounded-full border px-4 py-[9px] text-[12px] font-semibold transition-colors',
                checked ? 'border-ink bg-ink text-white shadow-xs' : 'border-line bg-paper text-ink-muted hover:border-coral hover:text-ink',
              )}
            >
              <input type="radio" name={name} value={option.value} checked={checked} onChange={() => onChange(option.value)} className="sr-only" />
              {option.label}
            </label>
          );
        })}
      </div>
      {error ? <p className="text-coral m-0 mt-2 text-[11px] font-semibold">{error}</p> : null}
    </fieldset>
  );
}

/** Fieldset heading inside a long public form. */
export function FormSection({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <fieldset className={cn('border-line border-b pb-8', className)}>
      <legend className="text-ink pb-4 text-[20px] font-semibold tracking-[-0.03em]">{title}</legend>
      {children}
    </fieldset>
  );
}
