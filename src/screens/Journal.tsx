import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, PenLine, Search, X } from 'lucide-react';
import { REFLECTION_QUESTIONS } from '../lib/content';
import { db, setFreeWriting, setReflection, type DayRecord } from '../lib/db';
import { formatLong, formatShort, monthGrid, monthLabel, programmeDay } from '../lib/date';
import { hasJournalContent } from '../lib/progress';
import { navigate } from '../lib/hooks';
import { AutoSaveTextarea, Card, ScreenHeader, SectionLabel, cx } from '../components/ui';

const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function entryText(d: DayRecord) {
  return [...REFLECTION_QUESTIONS.map((q) => d.reflections[q.id] ?? ''), d.freeWriting].filter((s) => s.trim()).join(' · ');
}

export function JournalList({ today, startDate }: { today: string; startDate: string }) {
  const days = useLiveQuery(() => db.days.toArray(), []) ?? [];
  const [query, setQuery] = useState('');
  const [y, m] = today.split('-').map(Number);
  const [view, setView] = useState({ year: y, month0: m - 1 });

  const entries = useMemo(
    () => days.filter(hasJournalContent).sort((a, b) => b.date.localeCompare(a.date)),
    [days],
  );
  const withEntry = new Set(entries.map((e) => e.date));
  const q = query.trim().toLowerCase();
  const results = q
    ? entries.filter((e) =>
        (entryText(e) + ' ' + formatLong(e.date)).toLowerCase().includes(q) ||
        REFLECTION_QUESTIONS.some((rq) => (e.reflections[rq.id] ?? '').trim() && rq.text.toLowerCase().includes(q)),
      )
    : entries;

  const shift = (n: number) => {
    const d = new Date(Date.UTC(view.year, view.month0 + n, 1));
    setView({ year: d.getUTCFullYear(), month0: d.getUTCMonth() });
  };

  return (
    <div className="pb-40">
      <ScreenHeader title="Journal" subtitle="Private, peaceful, and only on this device." />
      <div className="space-y-5 px-4">
        <button
          onClick={() => navigate(`/journal/${today}`)}
          className="flex w-full items-center gap-3 rounded-3xl bg-accent px-5 py-4 text-left text-white active:opacity-90"
        >
          <PenLine size={22} />
          <div>
            <div className="text-[17px] font-semibold">Write today's entry</div>
            <div className="text-[14px] text-white/85">{formatLong(today)}</div>
          </div>
        </button>

        <label className="flex items-center gap-2 rounded-2xl border border-line bg-surface px-4">
          <Search size={18} className="text-faint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your entries"
            aria-label="Search journal entries"
            className="min-h-[48px] flex-1 bg-transparent focus:outline-none"
          />
          {query && (
            <button onClick={() => setQuery('')} aria-label="Clear search" className="text-faint">
              <X size={18} />
            </button>
          )}
        </label>

        {!q && (
          <Card className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <button onClick={() => shift(-1)} aria-label="Previous month" className="flex h-10 w-10 items-center justify-center rounded-full text-muted active:bg-sunken">
                <ChevronLeft size={20} />
              </button>
              <div className="text-[16px] font-semibold">{monthLabel(view.year, view.month0)}</div>
              <button onClick={() => shift(1)} aria-label="Next month" className="flex h-10 w-10 items-center justify-center rounded-full text-muted active:bg-sunken">
                <ChevronRight size={20} />
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEK.map((w, i) => (
                <div key={i} className="pb-1 text-[12px] font-medium text-faint">{w}</div>
              ))}
              {monthGrid(view.year, view.month0).map((d, i) => {
                if (!d) return <div key={i} />;
                const future = d > today;
                const has = withEntry.has(d);
                const inProgramme = programmeDay(startDate, d) >= 1 && programmeDay(startDate, d) <= 30;
                return (
                  <button
                    key={d}
                    disabled={future}
                    onClick={() => navigate(`/journal/${d}`)}
                    aria-label={`${formatLong(d)}${has ? ', has entry' : ''}`}
                    className={cx(
                      'relative flex aspect-square flex-col items-center justify-center rounded-xl text-[15px] tabular-nums',
                      d === today ? 'bg-accent font-semibold text-white' : future ? 'text-faint/60' : 'active:bg-sunken',
                      inProgramme && d !== today && !future && 'bg-sunken',
                    )}
                  >
                    {Number(d.slice(8))}
                    {has && <span className={cx('absolute bottom-1 h-1.5 w-1.5 rounded-full', d === today ? 'bg-white' : 'bg-accent')} />}
                  </button>
                );
              })}
            </div>
          </Card>
        )}

        <section>
          <SectionLabel>{q ? `${results.length} ${results.length === 1 ? 'result' : 'results'}` : 'Entries'}</SectionLabel>
          {results.length === 0 ? (
            <Card className="p-5 text-center text-[15px] text-muted">
              {q ? 'Nothing matches that search.' : 'Your entries will appear here once you start writing.'}
            </Card>
          ) : (
            <div className="space-y-2">
              {results.map((e) => {
                const n = programmeDay(startDate, e.date);
                return (
                  <button key={e.date} onClick={() => navigate(`/journal/${e.date}`)} className="block w-full text-left">
                    <Card className="p-4 active:bg-sunken">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[16px] font-semibold">{formatLong(e.date)}</span>
                        {n >= 1 && n <= 30 && <span className="shrink-0 text-[13px] text-muted">Day {n}</span>}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[14px] leading-snug text-muted">
                        <Highlight text={entryText(e)} q={q} />
                      </p>
                    </Card>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return <>{text}</>;
  const start = Math.max(0, i - 40);
  return (
    <>
      {start > 0 && '…'}
      {text.slice(start, i)}
      <mark className="rounded bg-accent-soft px-0.5 text-ink">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

export function JournalEntry({ date, today, startDate }: { date: string; today: string; startDate: string }) {
  const record = useLiveQuery(async () => (await db.days.get(date)) ?? null, [date]);
  const n = programmeDay(startDate, date);
  const future = date > today;

  return (
    <div className="pb-40">
      <ScreenHeader
        title={date === today ? 'Today' : formatShort(date)}
        subtitle={`${formatLong(date)}${n >= 1 ? ` · Day ${n}` : ''}`}
        back={() => (window.history.length > 1 ? window.history.back() : navigate('/journal'))}
      />
      {record === undefined ? null : future ? (
        <div className="px-4">
          <Card className="p-5 text-[15px] text-muted">This day hasn't arrived yet.</Card>
        </div>
      ) : (
        <div className="space-y-6 px-4">
          <section>
            <SectionLabel>What is on my mind today?</SectionLabel>
            <AutoSaveTextarea
              key={`${date}-free`}
              label="What is on my mind today?"
              initial={record?.freeWriting ?? ''}
              rows={6}
              onSave={(v) => setFreeWriting(date, v)}
              placeholder="Write freely. No one else will read this."
            />
          </section>
          <section>
            <SectionLabel>Night reflection</SectionLabel>
            <Card className="space-y-1 p-4">
              {REFLECTION_QUESTIONS.map((q, i) => (
                <div key={`${date}-${q.id}`}>
                  <div className="mb-2 text-[15px] font-medium">
                    <span className="mr-1.5 font-serif text-accent-ink">{i + 1}.</span>
                    {q.text}
                  </div>
                  <AutoSaveTextarea
                    label={q.text}
                    initial={record?.reflections[q.id] ?? ''}
                    onSave={(v) => setReflection(date, q.id, v)}
                  />
                </div>
              ))}
            </Card>
            <p className="mt-2 px-1 text-[13px] text-faint">Everything saves automatically as you write.</p>
          </section>
        </div>
      )}
    </div>
  );
}
