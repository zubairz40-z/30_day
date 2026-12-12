import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen, CircleCheck, Leaf } from 'lucide-react';
import { CHECKLIST_SECTIONS, COMPLETION_MESSAGE, REFLECTION_QUESTIONS, phaseForDay } from '../lib/content';
import { db, setReflection, setTask, type DayRecord } from '../lib/db';
import { dateForDay, formatLong, formatShort, programmeDay } from '../lib/date';
import { dayProgress, programmeProgress } from '../lib/progress';
import { navigate } from '../lib/hooks';
import { AutoSaveTextarea, Card, CheckRow as Row, Collapsible, ProgressBar, ProgressRing, ScreenHeader, SectionLabel, cx } from '../components/ui';

interface Props {
  date: string;
  today: string;
  startDate: string;
  isTodayTab: boolean;
}

export function DayView({ date, today, startDate, isTodayTab }: Props) {
  const record = useLiveQuery(async () => (await db.days.get(date)) ?? null, [date]);
  const allDays = useLiveQuery(() => db.days.toArray(), []);
  const dayNo = programmeDay(startDate, date);
  const isFuture = date > today;
  const isPast = date < today;
  const progress = dayProgress(record ?? undefined);
  const overall = allDays ? programmeProgress(allDays, startDate, dateForDay) : null;
  const phase = phaseForDay(dayNo);

  const dayLabel =
    dayNo < 1 ? 'Before your programme' : dayNo <= 30 ? `Day ${dayNo} of 30` : `Day ${dayNo} · beyond the 30 days`;

  return (
    <div className="pb-40">
      {isTodayTab ? (
        <header className="px-5 pt-6 pb-2">
          <h1 className="font-serif text-[26px] font-semibold tracking-[0.02em]">MY 30-DAY RESET</h1>
          <p className="mt-1 text-[15px] leading-snug text-muted italic">Become the person I wish I had growing up.</p>
        </header>
      ) : (
        <ScreenHeader
          title={dayNo >= 1 ? `Day ${dayNo}` : formatShort(date)}
          subtitle={formatLong(date)}
          back={() => (window.history.length > 1 ? window.history.back() : navigate('/program'))}
        />
      )}

      <div className="space-y-4 px-4">
        {/* Summary */}
        <Card className="p-5">
          <div className="flex items-center gap-5">
            <ProgressRing percent={progress.percent} size={112} stroke={10} label={`Today ${progress.percent}% complete`}>
              <span className="text-[26px] font-semibold tabular-nums">{progress.percent}%</span>
              <span className="text-[12px] text-muted">{isTodayTab ? 'today' : 'this day'}</span>
            </ProgressRing>
            <div className="min-w-0 flex-1">
              <div className="text-[19px] font-semibold">{dayLabel}</div>
              <div className="text-[14px] text-muted">{isTodayTab ? formatLong(date) : phase ? `Week ${phase.week} · ${phase.title}` : ''}</div>
              {overall && (
                <div className="mt-3">
                  <div className="mb-1.5 flex justify-between text-[13px] text-muted">
                    <span>30-day journey</span>
                    <span className="tabular-nums">{overall.percent}%</span>
                  </div>
                  <ProgressBar percent={overall.percent} />
                </div>
              )}
            </div>
          </div>
        </Card>

        {isFuture && (
          <Card className="p-4 text-[15px] leading-relaxed text-muted">
            This day hasn't arrived yet. You can look at what's ahead; the checklist opens on {formatShort(date)}.
          </Card>
        )}
        {isPast && !isTodayTab && (
          <p className="px-1 text-[14px] leading-relaxed text-muted">
            You can still update this day — it's your record to keep honestly.
          </p>
        )}

        {isTodayTab && phase && (
          <button onClick={() => navigate('/program')} className="block w-full text-left">
            <Card className="flex items-start gap-3 bg-accent-soft/60 p-4">
              <Leaf size={20} className="mt-0.5 shrink-0 text-accent-ink" />
              <div>
                <div className="text-[13px] font-semibold tracking-wide text-accent-ink uppercase">
                  Week {phase.week} focus · {phase.title}
                </div>
                <div className="mt-1 text-[15px] leading-snug">{phase.focus[(dayNo - phase.firstDay) % phase.focus.length]}</div>
              </div>
            </Card>
          </button>
        )}

        {record === undefined ? null : <Sections date={date} record={record} disabled={isFuture} />}

        {/* Daily progress */}
        <div className="pt-2">
          <SectionLabel>Daily progress</SectionLabel>
          <Card className="p-5">
            <div className="grid grid-cols-3 text-center">
              <Stat value={progress.completed} label="Completed" />
              <Stat value={progress.remaining} label="Remaining" />
              <Stat value={`${progress.percent}%`} label="Complete" />
            </div>
            <ProgressBar percent={progress.percent} className="mt-4" />
            {progress.completed === progress.total ? (
              <div className="fade-in mt-5 flex items-start gap-3 rounded-2xl bg-accent-soft p-4">
                <CircleCheck size={22} className="mt-0.5 shrink-0 text-accent-ink" />
                <p className="font-serif text-[17px] leading-snug">{COMPLETION_MESSAGE}</p>
              </div>
            ) : (
              <p className="mt-4 text-center text-[14px] text-muted">Every step you take today counts.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div>
      <div className="text-[24px] font-semibold tabular-nums">{value}</div>
      <div className="text-[12px] text-muted">{label}</div>
    </div>
  );
}

function Sections({ date, record, disabled }: { date: string; record: DayRecord | null; disabled: boolean }) {
  const tasks = record?.tasks ?? {};
  const reflections = record?.reflections ?? {};
  const answered = REFLECTION_QUESTIONS.filter((q) => (reflections[q.id] ?? '').trim()).length;

  return (
    <div className="space-y-3">
      {CHECKLIST_SECTIONS.map((s) => {
        const done = s.tasks.filter((t) => tasks[t.id]).length;
        return (
          <Collapsible
            key={s.id}
            id={`section-${s.id}`}
            title={<>{s.title} <span className="font-normal text-muted">— {s.subtitle}</span></>}
            meta={s.time}
            right={<Count done={done} total={s.tasks.length} />}
          >
            <div className="divide-y divide-line">
              {s.tasks.map((t) => (
                <CheckRow key={t.id} id={t.id} text={t.text} checked={!!tasks[t.id]} disabled={disabled} date={date} />
              ))}
            </div>
          </Collapsible>
        );
      })}

      <Collapsible
        id="section-E"
        title={<>Night <span className="font-normal text-muted">— Reflect and improve</span></>}
        meta="10 minutes"
        right={<Count done={answered} total={REFLECTION_QUESTIONS.length} />}
      >
        <div className="space-y-1 px-4 pt-4 pb-3">
          {REFLECTION_QUESTIONS.map((q, i) => (
            <div key={`${date}-${q.id}`}>
              <label className="mb-2 block text-[15px] font-medium" htmlFor={`${date}-${q.id}`}>
                <span className="mr-1.5 font-serif text-accent-ink">{i + 1}.</span>
                {q.text}
              </label>
              <AutoSaveTextarea
                label={q.text}
                initial={reflections[q.id] ?? ''}
                disabled={disabled}
                onSave={(v) => setReflection(date, q.id, v)}
                placeholder="Write honestly, without judgement…"
              />
            </div>
          ))}
          <p className="pb-2 text-[13px] leading-relaxed text-faint">
            Your answers save automatically and appear in your journal.
          </p>
          <button
            onClick={() => navigate(`/journal/${date}`)}
            className="mb-1 flex w-full items-center justify-center gap-2 rounded-2xl border border-line py-3 text-[15px] font-medium text-accent-ink active:bg-sunken"
          >
            <BookOpen size={17} /> Open in journal & free writing
          </button>
        </div>
      </Collapsible>
    </div>
  );
}

function Count({ done, total }: { done: number; total: number }) {
  return (
    <span className={cx('rounded-full px-2.5 py-1 text-[13px] font-medium tabular-nums', done === total ? 'bg-accent-soft text-accent-ink' : 'bg-sunken text-muted')}>
      {done}/{total}
    </span>
  );
}

function CheckRow({ id, text, checked, disabled, date }: { id: string; text: string; checked: boolean; disabled: boolean; date: string }) {
  return (
    <Row checked={checked} disabled={disabled} onChange={(v) => void setTask(date, id, v)}>
      {text}
    </Row>
  );
}
