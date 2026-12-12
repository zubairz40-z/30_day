import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown, ChevronLeft } from 'lucide-react';

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-3xl border border-line bg-surface', className)}>{children}</div>;
}

export function ScreenHeader({ title, subtitle, back }: { title: string; subtitle?: ReactNode; back?: () => void }) {
  return (
    <header className="px-5 pt-6 pb-4">
      {back && (
        <button onClick={back} className="-ml-2 mb-2 flex items-center gap-1 rounded-full px-2 py-1 text-[15px] text-accent-ink">
          <ChevronLeft size={18} /> Back
        </button>
      )}
      <h1 className="font-serif text-[28px] leading-tight font-semibold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-1 text-[15px] text-muted">{subtitle}</p>}
    </header>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="mb-2 px-1 text-[13px] font-semibold tracking-wide text-muted uppercase">{children}</h2>;
}

export function ProgressRing({
  percent, size = 120, stroke = 10, children, label,
}: { percent: number; size?: number; stroke?: number; children?: ReactNode; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, percent));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label ?? `${p}% complete`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p / 100)}
          style={{ transition: 'stroke-dashoffset 500ms ease', opacity: p === 0 ? 0 : 1 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

export function ProgressBar({ percent, className }: { percent: number; className?: string }) {
  return (
    <div className={cx('h-2 w-full overflow-hidden rounded-full bg-line', className)} role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${Math.max(0, Math.min(100, percent))}%` }} />
    </div>
  );
}

export function CheckRow({ checked, onChange, children, disabled }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; disabled?: boolean }) {
  return (
    <label className={cx('flex min-h-[52px] cursor-pointer items-start gap-3 px-4 py-3 select-none', disabled && 'cursor-default opacity-60')}>
      <input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden
        className={cx(
          'mt-[1px] flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40',
          checked ? 'border-accent bg-accent text-white' : 'border-faint bg-transparent',
        )}
      >
        {checked && <Check size={15} strokeWidth={3} />}
      </span>
      <span className={cx('text-[16px] leading-snug transition-colors', checked ? 'text-muted' : 'text-ink')}>{children}</span>
    </label>
  );
}

export function Collapsible({
  title, meta, right, children, defaultOpen = false, id,
}: { title: ReactNode; meta?: ReactNode; right?: ReactNode; children: ReactNode; defaultOpen?: boolean; id?: string }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Card className="overflow-hidden">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 px-4 py-4 text-left" aria-expanded={open} aria-controls={id}>
        <div className="min-w-0 flex-1">
          <div className="text-[17px] font-semibold">{title}</div>
          {meta && <div className="mt-0.5 text-[13px] text-muted">{meta}</div>}
        </div>
        {right}
        <ChevronDown size={20} className={cx('shrink-0 text-faint transition-transform', open && 'rotate-180')} />
      </button>
      {open && <div id={id} className="fade-in border-t border-line">{children}</div>}
    </Card>
  );
}

/**
 * Textarea that keeps its own text and saves after a short pause, on blur and on unmount,
 * so nothing typed is ever lost.
 */
export function AutoSaveTextarea({
  initial, onSave, placeholder, rows = 3, label, className, disabled,
}: { initial: string; onSave: (v: string) => Promise<void>; placeholder?: string; rows?: number; label?: string; className?: string; disabled?: boolean }) {
  const [value, setValue] = useState(initial);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const latest = useRef(initial);
  const saved = useRef(initial);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveRef = useRef(onSave);
  saveRef.current = onSave;

  const flush = async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (latest.current === saved.current) return;
    const v = latest.current;
    await saveRef.current(v);
    saved.current = v;
    setStatus('saved');
  };

  useEffect(() => () => { void flush(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={className}>
      <textarea
        aria-label={label}
        value={value}
        rows={rows}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => {
          setValue(e.target.value);
          latest.current = e.target.value;
          setStatus('saving');
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(flush, 700);
        }}
        onBlur={flush}
        className="block min-h-[84px] w-full resize-none rounded-2xl border border-line bg-sunken px-4 py-3 leading-relaxed text-ink placeholder:text-faint focus:border-accent focus:bg-surface focus:outline-none disabled:opacity-60"
      />
      <div className="h-5 px-1 pt-1 text-right text-[12px] text-faint" aria-live="polite">
        {status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved' : ''}
      </div>
    </div>
  );
}

export function Button({
  children, onClick, variant = 'primary', className, type = 'button', disabled,
}: { children: ReactNode; onClick?: () => void; variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; className?: string; type?: 'button' | 'submit'; disabled?: boolean }) {
  const styles = {
    primary: 'bg-accent text-white active:opacity-85',
    secondary: 'border border-line bg-surface text-ink active:bg-sunken',
    ghost: 'text-accent-ink active:bg-accent-soft',
    danger: 'border border-line bg-surface text-[#a5523f] dark:text-[#e0917c] active:bg-sunken',
  }[variant];
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={cx('inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl px-5 text-[16px] font-semibold transition disabled:opacity-50', styles, className)}>
      {children}
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-2xl bg-sunken p-1">
      {options.map((o) => (
        <button key={o.value} role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={cx('min-h-[40px] flex-1 rounded-xl text-[15px] font-medium transition', value === o.value ? 'bg-surface text-ink shadow-sm' : 'text-muted')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cx('relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors', checked ? 'bg-accent' : 'bg-line')}>
      <span className={cx('absolute top-[2px] left-[2px] h-[27px] w-[27px] rounded-full bg-white shadow transition-transform', checked && 'translate-x-5')} />
    </button>
  );
}

/** Simple confirmation sheet. */
export function ConfirmSheet({
  open, title, body, confirmLabel, onConfirm, onCancel, requireText,
}: { open: boolean; title: string; body: ReactNode; confirmLabel: string; onConfirm: () => void; onCancel: () => void; requireText?: string }) {
  const [typed, setTyped] = useState('');
  useEffect(() => { if (!open) setTyped(''); }, [open]);
  if (!open) return null;
  const ok = !requireText || typed.trim().toUpperCase() === requireText;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 sm:items-center" onClick={onCancel}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="fade-in pb-safe w-full max-w-md rounded-t-3xl bg-surface p-6 sm:rounded-3xl">
        <h3 className="font-serif text-[22px] font-semibold">{title}</h3>
        <div className="mt-2 text-[15px] leading-relaxed text-muted">{body}</div>
        {requireText && (
          <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={`Type ${requireText} to confirm`}
            aria-label={`Type ${requireText} to confirm`} autoCapitalize="characters"
            className="mt-4 w-full rounded-2xl border border-line bg-sunken px-4 py-3 focus:border-accent focus:outline-none" />
        )}
        <div className="mt-5 mb-2 flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={onCancel}>Cancel</Button>
          <Button className="flex-1" disabled={!ok} onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}
