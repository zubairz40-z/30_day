import { useLiveQuery } from 'dexie-react-hooks';
import { Check } from 'lucide-react';
import { PHASES } from '../lib/content';
import { db } from '../lib/db';
import { dateForDay, formatShort, programmeDay } from '../lib/date';
import { dayProgress, programmeProgress } from '../lib/progress';
import { navigate } from '../lib/hooks';
import { Card, ProgressBar, ScreenHeader, SectionLabel, cx } from '../components/ui';

export function Program({ startDate, today }: { startDate: string; today: string }) {
  const days = useLiveQuery(() => db.days.toArray(), []) ?? [];
  const byDate = new Map(days.map((d) => [d.date, d]));
  const current = programmeDay(startDate, today);
  const overall = programmeProgress(days, startDate, dateForDay);
  const fullDays = Array.from({ length: 30 }, (_, i) => dayProgress(byDate.get(dateForDay(startDate, i + 1)))).filter((p) => p.percent === 100).length;

  return (
    <div className="pb-40">
      <ScreenHeader
        title="30 Days"
        subtitle={`${formatShort(startDate)} – ${formatShort(dateForDay(startDate, 30))} · ${current <= 30 ? `today is Day ${current}` : 'programme complete — keep going'}`}
      />
      <div className="space-y-6 px-4">
        <Card className="p-5">
          <div className="mb-2 flex items-baseline justify-between">
            <span className="text-[15px] font-medium">Overall completion</span>
            <span className="text-[22px] font-semibold tabular-nums">{overall.percent}%</span>
          </div>
          <ProgressBar percent={overall.percent} />
          <p className="mt-3 text-[13px] text-muted">
            {overall.completed} of {overall.total} tasks · {fullDays} {fullDays === 1 ? 'day' : 'days'} fully completed.
            Missed days never reset your journey.
          </p>
        </Card>

        {PHASES.map((phase) => {
          const active = current >= phase.firstDay && current <= phase.lastDay;
          return (
            <section key={phase.week} aria-label={`Week ${phase.week}: ${phase.title}`}>
              <SectionLabel>
                Week {phase.week} — {phase.title} · Days {phase.firstDay}–{phase.lastDay}
              </SectionLabel>
              <Card className={cx('p-4', active && 'border-accent/50')}>
                <ul className="mb-4 space-y-1.5">
                  {phase.focus.map((f) => (
                    <li key={f} className="flex gap-2.5 text-[15px] leading-snug">
                      <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                      {f}
                    </li>
                  ))}
                </ul>
                <div className="grid grid-cols-5 gap-2">
                  {Array.from({ length: phase.lastDay - phase.firstDay + 1 }, (_, i) => {
                    const n = phase.firstDay + i;
                    const date = dateForDay(startDate, n);
                    const p = dayProgress(byDate.get(date));
                    const isCurrent = n === current;
                    const upcoming = n > current;
                    const complete = p.percent === 100;
                    return (
                      <button
                        key={n}
                        onClick={() => navigate(`/day/${date}`)}
                        aria-label={`Day ${n}, ${formatShort(date)}, ${upcoming ? 'upcoming' : `${p.percent}% complete`}${isCurrent ? ', today' : ''}`}
                        className={cx(
                          'relative flex aspect-square flex-col items-center justify-center rounded-2xl border text-center transition active:scale-95',
                          complete ? 'border-accent bg-accent text-white'
                            : isCurrent ? 'border-accent border-2 bg-surface'
                            : upcoming ? 'border-dashed border-line bg-transparent text-faint'
                            : 'border-line bg-sunken',
                        )}
                      >
                        {complete ? <Check size={18} strokeWidth={2.6} /> : <span className="text-[17px] font-semibold tabular-nums">{n}</span>}
                        <span className={cx('text-[10px] tabular-nums', complete ? 'text-white/85' : 'text-muted')}>
                          {complete ? `Day ${n}` : upcoming ? formatShort(date) : `${p.percent}%`}
                        </span>
                        {!complete && !upcoming && p.percent > 0 && (
                          <span className="absolute inset-x-2 bottom-1.5 h-[3px] overflow-hidden rounded-full bg-line">
                            <span className="block h-full bg-accent" style={{ width: `${p.percent}%` }} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </Card>
            </section>
          );
        })}

        <div className="flex flex-wrap gap-x-5 gap-y-2 px-1 text-[13px] text-muted">
          <Legend className="border-accent bg-accent" label="Completed" />
          <Legend className="border-2 border-accent" label="Today" />
          <Legend className="border-line bg-sunken" label="In progress" />
          <Legend className="border-dashed border-line" label="Upcoming" />
        </div>
      </div>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cx('h-3.5 w-3.5 rounded-md border', className)} />
      {label}
    </span>
  );
}
