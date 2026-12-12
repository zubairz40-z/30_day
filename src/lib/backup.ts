import { db, type DayRecord, type MetaRow, type WeeklyRecord } from './db';
import { REFLECTION_QUESTIONS } from './content';
import { formatLong, isValidYmd, programmeDay } from './date';

export const BACKUP_APP_ID = 'my-30-day-reset';
export const BACKUP_VERSION = 1;

export interface BackupFile {
  app: typeof BACKUP_APP_ID;
  version: number;
  exportedAt: string;
  meta: MetaRow[];
  days: DayRecord[];
  weekly: WeeklyRecord[];
}

export async function buildBackup(): Promise<BackupFile> {
  const [meta, days, weekly] = await Promise.all([db.meta.toArray(), db.days.toArray(), db.weekly.toArray()]);
  return { app: BACKUP_APP_ID, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), meta, days, weekly };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Validate a parsed backup. Throws an Error with a readable message if invalid. */
export function validateBackup(data: unknown): BackupFile {
  if (!isObj(data) || data.app !== BACKUP_APP_ID) throw new Error('This file is not a My 30-Day Reset backup.');
  if (typeof data.version !== 'number' || data.version > BACKUP_VERSION)
    throw new Error('This backup was made by a newer version of the app.');
  if (!Array.isArray(data.meta) || !Array.isArray(data.days) || !Array.isArray(data.weekly))
    throw new Error('The backup file is incomplete.');

  const days: DayRecord[] = data.days.map((d) => {
    if (!isObj(d) || !isValidYmd(d.date)) throw new Error('The backup contains an invalid day record.');
    return {
      date: d.date,
      tasks: isObj(d.tasks) ? Object.fromEntries(Object.entries(d.tasks).map(([k, v]) => [k, v === true])) : {},
      reflections: isObj(d.reflections)
        ? Object.fromEntries(Object.entries(d.reflections).map(([k, v]) => [k, typeof v === 'string' ? v : '']))
        : {},
      freeWriting: typeof d.freeWriting === 'string' ? d.freeWriting : '',
      updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : 0,
    };
  });
  const weekly: WeeklyRecord[] = data.weekly.map((w) => {
    if (!isObj(w) || typeof w.id !== 'string' || !isValidYmd(w.startDate) || typeof w.week !== 'number')
      throw new Error('The backup contains an invalid weekly assessment.');
    return {
      id: w.id,
      startDate: w.startDate,
      week: w.week,
      scores: isObj(w.scores)
        ? Object.fromEntries(
            Object.entries(w.scores)
              .filter(([, v]) => typeof v === 'number' && v >= 1 && v <= 10)
              .map(([k, v]) => [k, v as number]),
          )
        : {},
      reflection: isObj(w.reflection)
        ? Object.fromEntries(Object.entries(w.reflection).map(([k, v]) => [k, typeof v === 'string' ? v : '']))
        : {},
      updatedAt: typeof w.updatedAt === 'number' ? w.updatedAt : 0,
    };
  });
  const meta: MetaRow[] = data.meta.map((m) => {
    if (!isObj(m) || typeof m.key !== 'string') throw new Error('The backup contains invalid settings.');
    return { key: m.key, value: m.value };
  });
  const start = meta.find((m) => m.key === 'startDate');
  if (start && !isValidYmd(start.value)) throw new Error('The backup has an invalid start date.');
  return { app: BACKUP_APP_ID, version: data.version, exportedAt: String(data.exportedAt ?? ''), meta, days, weekly };
}

/** Replace all local data with the backup's contents. */
export async function restoreBackup(backup: BackupFile): Promise<void> {
  await db.transaction('rw', db.meta, db.days, db.weekly, async () => {
    await Promise.all([db.meta.clear(), db.days.clear(), db.weekly.clear()]);
    await db.meta.bulkPut(backup.meta);
    await db.days.bulkPut(backup.days);
    await db.weekly.bulkPut(backup.weekly);
  });
}

export async function eraseAllData(): Promise<void> {
  await db.transaction('rw', db.meta, db.days, db.weekly, async () => {
    await Promise.all([db.meta.clear(), db.days.clear(), db.weekly.clear()]);
  });
}

export function journalMarkdown(days: DayRecord[], startDate: string | null): string {
  const lines: string[] = ['# My 30-Day Reset — Journal', '', `Exported ${new Date().toLocaleString()}`, ''];
  const entries = days
    .filter((d) => d.freeWriting.trim() || Object.values(d.reflections).some((v) => v.trim()))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (entries.length === 0) lines.push('_No journal entries yet._');
  for (const d of entries) {
    const dayNo = startDate ? programmeDay(startDate, d.date) : null;
    lines.push('---', '', `## ${formatLong(d.date)}${dayNo && dayNo >= 1 ? ` · Day ${dayNo}` : ''}`, '');
    for (const q of REFLECTION_QUESTIONS) {
      const a = (d.reflections[q.id] ?? '').trim();
      if (a) lines.push(`**${q.text}**`, '', a, '');
    }
    if (d.freeWriting.trim()) lines.push('**What is on my mind today?**', '', d.freeWriting.trim(), '');
  }
  return lines.join('\n');
}
