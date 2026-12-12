import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight, CircleCheck } from 'lucide-react';
import { ASSESSMENT_CATEGORIES, PHASES, WEEKLY_REFLECTION_QUESTIONS, assessmentDueDay } from '../lib/content';
import { db, saveWeekly, weeklyId, type WeeklyRecord } from '../lib/db';
import { dateForDay, formatShort, programmeDay } from '../lib/date';
import { dayProgress } from '../lib/progress';
import { navigate } from '../lib/hooks';
import { Button, Card, ScreenHeader, SectionLabel, cx } from '../components/ui';

const avg = (w?: WeeklyRecord) => {
  if (!w) return undefined;
  const vals = ASSESSMENT_CATEGORIES.map((c) => w.scores[c.id]).filter((v): v is number => typeof v === 'number');
  return vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : undefined;
};

export function Progress({ startDate, today }: { startDate: string; today: string }) {
  const weekly = useLiveQuery(() => db.weekly.where('startDate').equals(startDate).toArray(), [startDate]) ?? [];
  const days = useLiveQuery(() => db.days.toArray(), []) ?? [];
  const byWeek = new Map(weekly.map((w) => [w.week, w]));
  const current = programmeDay(startDate, today);
  const [series, setSeries] = useState('average');

  const valueFor = (week: number) => {
    const w = byWeek.get(week);
    return series === 'average' ? avg(w) : w?.scores[series];
  };
  const points = [1, 2, 3, 4].map((wk) => ({ week: wk, value: valueFor(wk) }));
  const seriesLabel = series === 'average' ? 'Average of all six' : ASSESSMENT_CATEGORIES.find((c) => c.id === series)!.text;

  const byDate = new Map(days.map((d) => [d.date, d]));
  const daily = Array.from({ length: 30 }, (_, i) => {
    const date = dateForDay(startDate, i + 1);
    return { day: i + 1, date, percent: dayProgress(byDate.get(date)).percent, future: i + 1 > current };
  });

  return (
    <div className="pb-40">
      <ScreenHeader title="Progress" subtitle="Honest numbers are information, never a verdict." />
      <div className="space-y-6 px-4">
        <section>
          <SectionLabel>Weekly self-assessment</SectionLabel>
          <div className="space-y-2">
            {PHASES.map((p) => {
              const rec = byWeek.get(p.week);
              const due = assessmentDueDay(p.week);
              const started = current >= p.firstDay;
              const ready = current >= due;
              return (
                <button
                  key={p.week}
                  disabled={!started}
                  onClick={() => navigate(`/progress/week/${p.week}`)}
                  className="block w-full text-left disabled:opacity-60"
                >
                  <Card className="flex items-center gap-3 p-4">
                    <div className={cx('flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-serif text-[18px] font-semibold', rec ? 'bg-accent text-white' : 'bg-sunken text-muted')}>
                      {rec ? <CircleCheck size={22} /> : p.week}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[16px] font-semibold">Week {p.week} · {p.title}</div>
                      <div className="text-[13px] text-muted">
                        {rec
                          ? `Saved · average ${avg(rec) ?? '–'} / 10`
                          : ready
                            ? 'Ready when you are'
                            : started
                              ? `Best done on Day ${due} (${formatShort(dateForDay(startDate, due))}) — you can start any time`
                              : `Opens on Day ${p.firstDay} (${formatShort(dateForDay(startDate, p.firstDay))})`}
                      </div>
                    </div>
                    {started && <ChevronRight size={20} className="text-faint" />}
                  </Card>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <SectionLabel>Across the four weeks</SectionLabel>
          <Card className="p-4">
            <div className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1" role="radiogroup" aria-label="Score shown">
              {[{ id: 'average', text: 'Average' }, ...ASSESSMENT_CATEGORIES].map((c) => (
                <button
                  key={c.id}
                  role="radio"
                  aria-checked={series === c.id}
                  onClick={() => setSeries(c.id)}
                  className={cx('shrink-0 rounded-full border px-3.5 py-1.5 text-[14px] whitespace-nowrap', series === c.id ? 'border-accent bg-accent-soft font-medium text-accent-ink' : 'border-line text-muted')}
                >
                  {c.text}
                </button>
              ))}
            </div>
            <div className="mb-1 text-[14px] font-medium">{seriesLabel}</div>
            <LineChart points={points} />
            <WeekDiffTable byWeek={byWeek} />
          </Card>
        </section>

        <section>
          <SectionLabel>Daily completion</SectionLabel>
          <Card className="p-4">
            <BarChart data={daily} />
          </Card>
        </section>
      </div>
    </div>
  );
}

/* ---------- charts ---------- */

function LineChart({ points }: { points: { week: number; value?: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 340, H = 190, L = 40, R = 30, T = 14, B = 30;
  const x = (wk: number) => L + ((wk - 1) / 3) * (W - L - R);
  const y = (v: number) => T + (1 - (v - 1) / 9) * (H - T - B);
  const has = points.filter((p) => p.value !== undefined) as { week: number; value: number }[];
  const path = has.map((p, i) => `${i ? 'L' : 'M'}${x(p.week)},${y(p.value)}`).join(' ');

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const wk = Math.max(1, Math.min(4, Math.round(((px - L) / (W - L - R)) * 3 + 1)));
    setHover(wk);
  };
  const hp = hover ? points[hover - 1] : null;

  return (
    <div className="relative">
      {has.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center px-8 text-center text-[14px] text-muted">
          Your weekly scores will appear here after your first self-assessment.
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)}
        role="img" aria-label={`Weekly scores: ${points.map((p) => `week ${p.week} ${p.value ?? 'no score'}`).join(', ')}`}>
        {[1, 4, 7, 10].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeWidth={1} />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize={11} fill="var(--faint)">{v}</text>
          </g>
        ))}
        {[1, 2, 3, 4].map((wk) => (
          <text key={wk} x={x(wk)} y={H - 8} textAnchor="middle" fontSize={12} fill="var(--muted)">Week {wk}</text>
        ))}
        {hover && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="var(--faint)" strokeWidth={1} strokeDasharray="3 3" />}
        {has.length > 1 && <path d={path} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}
        {has.map((p) => (
          <g key={p.week}>
            <circle cx={x(p.week)} cy={y(p.value)} r={hover === p.week ? 6 : 4.5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
            {(has.length <= 4 && hover !== p.week) && (
              <text x={x(p.week)} y={y(p.value) - 11} textAnchor="middle" fontSize={12} fontWeight={600} fill="var(--ink)">{p.value}</text>
            )}
          </g>
        ))}
      </svg>
      {hp && (
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-xl border border-line bg-surface px-3 py-1.5 text-[13px] shadow-sm"
          style={{ left: `${(x(hp.week) / W) * 100}%` }}
        >
          <span className="font-semibold">Week {hp.week}</span> · {hp.value ?? 'not rated yet'}
          {hp.value !== undefined && hp.week > 1 && points[hp.week - 2].value !== undefined && (
            <span className="text-muted"> ({fmtDelta(hp.value - points[hp.week - 2].value!)} vs week {hp.week - 1})</span>
          )}
        </div>
      )}
    </div>
  );
}

const fmtDelta = (d: number) => {
  const r = Math.round(d * 10) / 10;
  return r > 0 ? `+${r}` : r === 0 ? '±0' : `−${Math.abs(r)}`;
};

function WeekDiffTable({ byWeek }: { byWeek: Map<number, WeeklyRecord> }) {
  const rows = [{ id: 'average', text: 'Average' }, ...ASSESSMENT_CATEGORIES];
  const get = (id: string, wk: number) => (id === 'average' ? avg(byWeek.get(wk)) : byWeek.get(wk)?.scores[id]);
  if (byWeek.size === 0) return null;
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full text-[13px]">
        <caption className="sr-only">Weekly scores and change from the previous week</caption>
        <thead>
          <tr className="text-faint">
            <th className="py-1.5 text-left font-medium">Category</th>
            {[1, 2, 3, 4].map((w) => <th key={w} className="py-1.5 text-right font-medium">W{w}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={cx('border-t border-line', r.id === 'average' && 'font-semibold')}>
              <td className="py-2 pr-2">{r.text}</td>
              {[1, 2, 3, 4].map((w) => {
                const v = get(r.id, w);
                const prev = w > 1 ? get(r.id, w - 1) : undefined;
                return (
                  <td key={w} className="py-2 text-right tabular-nums">
                    {v ?? <span className="text-faint">–</span>}
                    {v !== undefined && prev !== undefined && (
                      <div className="text-[11px] font-normal text-muted">{fmtDelta(v - prev)}</div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BarChart({ data }: { data: { day: number; date: string; percent: number; future: boolean }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 340, H = 140, L = 34, R = 4, T = 10, B = 22;
  const slot = (W - L - R) / 30;
  const bw = slot - 2; // 2px gap between bars
  const y = (p: number) => T + (1 - p / 100) * (H - T - B);
  const h = hover ? data[hover - 1] : null;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setHover(Math.max(1, Math.min(30, Math.floor((px - L) / slot) + 1)));
  };

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)}
        role="img" aria-label="Daily task completion for each of the 30 days">
        {[0, 50, 100].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeWidth={1} />
            <text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize={10} fill="var(--faint)">{v}%</text>
          </g>
        ))}
        {data.map((d, i) => {
          const bx = L + i * slot + 1;
          const top = y(d.percent);
          const hgt = H - B - top;
          return (
            <g key={d.day} opacity={hover && hover !== d.day ? 0.55 : 1}>
              {d.percent > 0 ? (
                <path
                  d={`M${bx},${H - B} V${top + Math.min(3, hgt)} q0,-3 3,-3 h${bw - 6} q3,0 3,3 V${H - B} Z`}
                  fill="var(--accent)"
                />
              ) : (
                <rect x={bx} y={H - B - 2} width={bw} height={2} rx={1} fill={d.future ? 'var(--line)' : 'var(--faint)'} />
              )}
            </g>
          );
        })}
        {[1, 7, 14, 21, 30].map((n) => (
          <text key={n} x={L + (n - 0.5) * slot} y={H - 6} textAnchor="middle" fontSize={10} fill="var(--muted)">{n}</text>
        ))}
      </svg>
      {h && (
        <div
          className="pointer-events-none absolute -top-2 -translate-x-1/2 rounded-xl border border-line bg-surface px-3 py-1.5 text-[13px] whitespace-nowrap shadow-sm"
          style={{ left: `${Math.min(80, Math.max(20, ((L + (h.day - 0.5) * slot) / W) * 100))}%` }}
        >
          <span className="font-semibold">Day {h.day}</span> · {formatShort(h.date)} · {h.future ? 'upcoming' : `${h.percent}%`}
        </div>
      )}
      <p className="mt-1 text-[12px] text-faint">Day of programme · tap a bar for details</p>
    </div>
  );
}

/* ---------- weekly editor ---------- */

export function WeeklyAssessment({ week, startDate, today }: { week: number; startDate: string; today: string }) {
  const id = weeklyId(startDate, week);
  const existing = useLiveQuery(async () => (await db.weekly.get(id)) ?? null, [id]);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [reflection, setReflection] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [loaded, setLoaded] = useState(false);
  const [dirty, setDirty] = useState(false);
  const phase = PHASES[week - 1];
  const current = programmeDay(startDate, today);

  useEffect(() => {
    if (existing !== undefined && !loaded) {
      setScores(existing?.scores ?? {});
      setReflection(existing?.reflection ?? {});
      setLoaded(true);
    }
  }, [existing, loaded]);

  // Autosave shortly after any change, so nothing is lost if you leave the screen.
  useEffect(() => {
    if (!dirty) return;
    setStatus('saving');
    const t = setTimeout(async () => {
      await saveWeekly({ startDate, week, scores, reflection });
      setDirty(false);
      setStatus('saved');
    }, 600);
    return () => clearTimeout(t);
  }, [dirty, scores, reflection, startDate, week]);

  if (!phase) return null;
  const allScored = ASSESSMENT_CATEGORIES.every((c) => scores[c.id]);

  const save = async () => {
    await saveWeekly({ startDate, week, scores, reflection });
    setDirty(false);
    setStatus('saved');
  };

  return (
    <div className="pb-40">
      <ScreenHeader
        title={`Week ${week} check-in`}
        subtitle={`${phase.title} · Days ${phase.firstDay}–${phase.lastDay}`}
        back={() => (window.history.length > 1 ? window.history.back() : navigate('/progress'))}
      />
      {!loaded ? null : current < phase.firstDay ? (
        <div className="px-4"><Card className="p-5 text-muted">This week hasn't started yet.</Card></div>
      ) : (
        <div className="space-y-6 px-4">
          <p className="px-1 text-[15px] leading-relaxed text-muted">
            Rate yourself from 1 to 10. A low score isn't failure — it's an honest place to start from.
          </p>
          <section className="space-y-3">
            {ASSESSMENT_CATEGORIES.map((c) => (
              <Card key={c.id} className="p-4">
                <div className="mb-3 flex items-baseline justify-between">
                  <span id={`lbl-${c.id}`} className="text-[16px] font-semibold">{c.text}</span>
                  <span className="text-[15px] text-muted tabular-nums">{scores[c.id] ?? '–'} / 10</span>
                </div>
                <div role="radiogroup" aria-labelledby={`lbl-${c.id}`} className="grid grid-cols-10 gap-1">
                  {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      role="radio"
                      aria-checked={scores[c.id] === n}
                      aria-label={`${n}`}
                      onClick={async () => {
                        const next = { ...scores, [c.id]: n };
                        setScores(next);
                        await saveWeekly({ startDate, week, scores: next, reflection });
                        setStatus('saved');
                      }}
                      className={cx(
                        'h-10 rounded-lg text-[14px] font-medium tabular-nums transition',
                        scores[c.id] === n ? 'bg-accent text-white'
                          : scores[c.id] && n < scores[c.id] ? 'bg-accent-soft text-accent-ink'
                          : 'bg-sunken text-muted',
                      )}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </Card>
            ))}
          </section>

          <section>
            <SectionLabel>Reflection</SectionLabel>
            <Card className="space-y-4 p-4">
              {WEEKLY_REFLECTION_QUESTIONS.map((q) => (
                <div key={q.id}>
                  <label htmlFor={`wr-${q.id}`} className="mb-2 block text-[15px] font-medium">{q.text}</label>
                  <textarea
                    id={`wr-${q.id}`}
                    rows={3}
                    value={reflection[q.id] ?? ''}
                    onChange={(e) => { setReflection({ ...reflection, [q.id]: e.target.value }); setDirty(true); }}
                    onBlur={() => { if (dirty) void save(); }}
                    className="block min-h-[84px] w-full resize-none rounded-2xl border border-line bg-sunken px-4 py-3 leading-relaxed focus:border-accent focus:bg-surface focus:outline-none"
                  />
                </div>
              ))}
            </Card>
          </section>

          <div className="space-y-2">
            <Button className="w-full" onClick={async () => { await save(); navigate('/progress'); }}>Save and finish</Button>
            <p className="text-center text-[13px] text-muted" aria-live="polite">
              {status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved. Thank you for being honest with yourself.' : !allScored ? 'Changes save automatically. You can finish the remaining ratings later.' : ''}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
