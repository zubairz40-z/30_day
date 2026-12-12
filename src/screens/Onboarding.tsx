import { useState } from 'react';
import { COMMITMENT_TEXT } from '../lib/content';
import { db, requestPersistentStorage } from '../lib/db';
import { addDays, formatLong, todayDhaka } from '../lib/date';
import { Button } from '../components/ui';

export function Onboarding() {
  const today = todayDhaka();
  const [start, setStart] = useState(today);
  const [busy, setBusy] = useState(false);

  const begin = async () => {
    setBusy(true);
    window.location.hash = '/today';
    await db.meta.bulkPut([
      { key: 'commitmentAt', value: new Date().toISOString() },
      { key: 'startDate', value: start },
    ]);
    void requestPersistentStorage();
  };

  return (
    <div className="pt-safe pb-safe flex min-h-dvh flex-col bg-bg px-6">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
        <p className="text-[13px] font-semibold tracking-[0.18em] text-accent-ink uppercase">My 30-Day Reset</p>
        <h1 className="mt-4 font-serif text-[34px] leading-[1.15] font-semibold tracking-tight">
          Become the person I wish I had growing up.
        </h1>
        <blockquote className="mt-8 border-l-2 border-accent pl-5 font-serif text-[19px] leading-relaxed text-ink/90">
          {COMMITMENT_TEXT}
        </blockquote>
        <p className="mt-8 text-[15px] leading-relaxed text-muted">
          Thirty days, a few calm minutes each morning and night. Missing a day never resets your journey —
          you simply continue. Everything stays private on this device.
        </p>

        <div className="mt-8 rounded-3xl border border-line bg-surface p-4">
          <label htmlFor="start" className="text-[14px] text-muted">Day 1 of my journey</label>
          <input
            id="start"
            type="date"
            value={start}
            min={addDays(today, -29)}
            max={today}
            onChange={(e) => e.target.value && setStart(e.target.value)}
            className="mt-1 block w-full bg-transparent text-[17px] font-medium focus:outline-none"
          />
          <p className="mt-1 text-[13px] text-faint">{start === today ? 'Today' : formatLong(start)}</p>
        </div>

        <Button className="mt-6 w-full text-[17px]" onClick={begin} disabled={busy}>
          I commit to starting my 30-day journey
        </Button>
      </div>
    </div>
  );
}
