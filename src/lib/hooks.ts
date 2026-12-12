import { useEffect, useState, useSyncExternalStore } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, DEFAULT_SETTINGS, type Settings } from './db';
import { todayDhaka } from './date';

/** Today's Dhaka date; updates at midnight, on focus and when the app returns from background. */
export function useToday(): string {
  const [today, setToday] = useState(() => todayDhaka());
  useEffect(() => {
    const tick = () => setToday(todayDhaka());
    const id = setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
    };
  }, []);
  return today;
}

/** undefined while loading, null when the programme hasn't started. */
export function useStartDate(): string | null | undefined {
  return useLiveQuery(async () => ((await db.meta.get('startDate'))?.value as string | undefined) ?? null, []);
}

export function useSettings(): Settings {
  const s = useLiveQuery(async () => (await db.meta.get('settings'))?.value as Partial<Settings> | undefined, []);
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    reminders: { ...DEFAULT_SETTINGS.reminders, ...(s?.reminders ?? {}) },
  };
}

export async function updateSettings(patch: Partial<Settings>) {
  await db.transaction('rw', db.meta, async () => {
    const cur = ((await db.meta.get('settings'))?.value as Settings | undefined) ?? DEFAULT_SETTINGS;
    await db.meta.put({ key: 'settings', value: { ...DEFAULT_SETTINGS, ...cur, ...patch } });
  });
}

function subscribeHash(cb: () => void) {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}

/** Route segments from the URL hash, e.g. "#/day/2026-12-12" -> ["day", "2026-12-12"]. */
export function useRoute(): string[] {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash);
  return hash.replace(/^#\/?/, '').split('/').filter(Boolean);
}

export function navigate(path: string) {
  window.location.hash = path.startsWith('/') ? path : `/${path}`;
}
