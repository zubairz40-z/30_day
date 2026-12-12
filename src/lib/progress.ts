import { CHECKBOX_TASK_IDS, REFLECTION_IDS, TOTAL_TASKS } from './content';
import type { DayRecord } from './db';

export interface DayProgress {
  completed: number;
  total: number;
  remaining: number;
  percent: number; // 0..100, rounded
}

export function dayProgress(rec: Pick<DayRecord, 'tasks' | 'reflections'> | undefined): DayProgress {
  let completed = 0;
  if (rec) {
    for (const id of CHECKBOX_TASK_IDS) if (rec.tasks?.[id]) completed++;
    for (const id of REFLECTION_IDS) if ((rec.reflections?.[id] ?? '').trim().length > 0) completed++;
  }
  return {
    completed,
    total: TOTAL_TASKS,
    remaining: TOTAL_TASKS - completed,
    percent: Math.round((completed / TOTAL_TASKS) * 100),
  };
}

/** Overall programme completion: tasks done across all 30 days / (30 × 29). */
export function programmeProgress(records: DayRecord[], startDate: string, dateForDay: (s: string, d: number) => string) {
  const byDate = new Map(records.map((r) => [r.date, r]));
  let done = 0;
  for (let d = 1; d <= 30; d++) done += dayProgress(byDate.get(dateForDay(startDate, d))).completed;
  const total = 30 * TOTAL_TASKS;
  return { completed: done, total, percent: Math.round((done / total) * 100) };
}

export function hasJournalContent(rec: DayRecord | undefined): boolean {
  if (!rec) return false;
  return rec.freeWriting.trim().length > 0 || Object.values(rec.reflections ?? {}).some((v) => v.trim().length > 0);
}
