import { useEffect, useState } from 'react';
import { Hand, X } from 'lucide-react';
import { EMERGENCY_REMINDERS, STOP_STEPS } from '../lib/content';

export function EmergencyButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      aria-label="Stop, think, choose — open calming screen"
      className="fixed right-4 z-30 flex h-12 items-center gap-2 rounded-full border border-line bg-surface/95 pr-4 pl-3.5 text-[15px] font-semibold text-accent-ink shadow-[0_4px_20px_rgba(0,0,0,0.08)] backdrop-blur active:scale-95"
      style={{ bottom: 'calc(env(safe-area-inset-bottom) + 76px)' }}
    >
      <Hand size={18} /> Pause
    </button>
  );
}

function BreathingGuide() {
  const [count, setCount] = useState(0);
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  useEffect(() => {
    // One breath = 4s in + 6s out, matching the CSS animation.
    let t: ReturnType<typeof setTimeout>;
    const cycle = (p: 'in' | 'out') => {
      setPhase(p);
      t = setTimeout(() => {
        if (p === 'out') setCount((c) => c + 1);
        cycle(p === 'in' ? 'out' : 'in');
      }, p === 'in' ? 4000 : 6000);
    };
    cycle('in');
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="flex flex-col items-center py-6">
      <div className="relative flex h-44 w-44 items-center justify-center">
        <div className="breathe absolute inset-0 rounded-full bg-accent/15" />
        <div className="breathe absolute inset-5 rounded-full bg-accent/20" />
        <span className="relative text-[17px] font-medium text-accent-ink">{phase === 'in' ? 'Breathe in' : 'Breathe out'}</span>
      </div>
      <p className="mt-3 text-[14px] text-muted">
        {count < 10 ? `Slow breath ${Math.min(count + 1, 10)} of 10` : 'Ten slow breaths. Take your time.'}
      </p>
    </div>
  );
}

export function EmergencyScreen({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Stop. Think. Choose." className="fade-in fixed inset-0 z-50 overflow-y-auto bg-calm">
      <div className="pt-safe pb-safe mx-auto max-w-lg px-6">
        <div className="flex justify-end pt-3">
          <button onClick={onClose} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-full text-muted active:bg-black/5">
            <X size={22} />
          </button>
        </div>

        <h1 className="mt-2 text-center font-serif text-[32px] leading-tight font-semibold tracking-tight">
          STOP. THINK.
          <br />
          CHOOSE.
        </h1>
        <p className="mx-auto mt-5 max-w-xs text-center text-[18px] leading-snug font-semibold tracking-wide text-accent-ink">
          I WILL NOT REPEAT THE HURT I EXPERIENCED.
        </p>

        <BreathingGuide />

        <ol className="space-y-3">
          {EMERGENCY_REMINDERS.map((r, i) => (
            <li key={i} className="flex gap-3 rounded-2xl bg-surface/80 px-4 py-3.5 text-[16px] leading-snug">
              <span className="font-serif text-accent-ink">{i + 1}</span>
              <span>{r}</span>
            </li>
          ))}
        </ol>

        <p className="mt-8 text-center font-serif text-[20px] leading-snug font-semibold">I AM RESPONSIBLE FOR THE PERSON I BECOME.</p>

        <div className="mt-8 rounded-3xl bg-surface/80 p-5">
          <h2 className="text-[13px] font-semibold tracking-wide text-muted uppercase">The STOP technique</h2>
          <dl className="mt-3 space-y-4">
            {STOP_STEPS.map((s) => (
              <div key={s.letter} className="flex gap-4">
                <dt className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft font-serif text-[20px] font-semibold text-accent-ink">
                  {s.letter}
                </dt>
                <dd>
                  <div className="text-[16px] font-semibold uppercase">{s.title}</div>
                  <div className="text-[15px] leading-snug text-muted">{s.text}</div>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <button onClick={onClose} className="mt-8 mb-8 min-h-[54px] w-full rounded-2xl bg-accent text-[17px] font-semibold text-white active:opacity-85">
          I'm ready to continue
        </button>
      </div>
    </div>
  );
}
