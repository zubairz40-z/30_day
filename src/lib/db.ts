import Dexie, { type Table } from 'dexie';

export interface DayRecord {
  date: string; // YYYY-MM-DD (Asia/Dhaka)
  tasks: Record<string, boolean>; // checkbox task id -> done
  reflections: Record<string, string>; // E1..E6 -> answer
  freeWriting: string;
  updatedAt: number;
}

export interface WeeklyRecord {
  id: string; // `${startDate}:w${week}`
  startDate: string; // programme cycle this belongs to
  week: number; // 1-4
  scores: Record<string, number>; // category id -> 1..10
  reflection: Record<string, string>;
  updatedAt: number;
}

export interface ReminderSettings {
  enabled: boolean;
  morning: string; // HH:MM
  night: string; // HH:MM
}

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  reminders: ReminderSettings;
}

export interface MetaRow {
  key: string;
  value: unknown;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  reminders: { enabled: false, morning: '08:00', night: '21:30' },
};

class ResetDB extends Dexie {
  days!: Table<DayRecord, string>;
  weekly!: Table<WeeklyRecord, string>;
  meta!: Table<MetaRow, string>;

  constructor() {
    super('my-30-day-reset');
    this.version(1).stores({
      days: 'date, updatedAt',
      weekly: 'id, startDate, week',
      meta: 'key',
    });
  }
}

export const db = new ResetDB();

export function emptyDay(date: string): DayRecord {
  return { date, tasks: {}, reflections: {}, freeWriting: '', updatedAt: 0 };
}

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value });
}

/** Atomically update a day's record (creates it if missing). */
export async function updateDay(date: string, fn: (d: DayRecord) => void): Promise<void> {
  await db.transaction('rw', db.days, async () => {
    const rec = (await db.days.get(date)) ?? emptyDay(date);
    fn(rec);
    rec.updatedAt = Date.now();
    await db.days.put(rec);
  });
}

export async function setTask(date: string, taskId: string, done: boolean) {
  await updateDay(date, (d) => {
    d.tasks = { ...d.tasks, [taskId]: done };
  });
}

export async function setReflection(date: string, qId: string, text: string) {
  await updateDay(date, (d) => {
    d.reflections = { ...d.reflections, [qId]: text };
  });
}

export async function setFreeWriting(date: string, text: string) {
  await updateDay(date, (d) => {
    d.freeWriting = text;
  });
}

export function weeklyId(startDate: string, week: number) {
  return `${startDate}:w${week}`;
}

export async function saveWeekly(rec: Omit<WeeklyRecord, 'updatedAt' | 'id'>) {
  await db.weekly.put({ ...rec, id: weeklyId(rec.startDate, rec.week), updatedAt: Date.now() });
}

/** Ask the browser not to evict our data under storage pressure. */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
