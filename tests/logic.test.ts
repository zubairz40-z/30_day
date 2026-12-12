import { describe, it, expect } from 'vitest';
import { todayDhaka, addDays, diffDays, programmeDay, dateForDay, monthGrid, isValidYmd, formatLong } from '../src/lib/date';
import { dayProgress, programmeProgress } from '../src/lib/progress';
import { TOTAL_TASKS, CHECKBOX_TASK_IDS, REFLECTION_IDS } from '../src/lib/content';
import type { DayRecord } from '../src/lib/db';

const rec = (tasks: string[], refl: string[] = [], date = '2026-12-12'): DayRecord => ({
  date,
  tasks: Object.fromEntries(tasks.map((t) => [t, true])),
  reflections: Object.fromEntries(refl.map((r) => [r, 'answer'])),
  freeWriting: '',
  updatedAt: 1,
});

describe('Dhaka dates', () => {
  it('uses Asia/Dhaka (UTC+6) for today', () => {
    // 2026-12-11 18:30 UTC is 2026-12-12 00:30 in Dhaka
    expect(todayDhaka(new Date('2026-12-11T18:30:00Z'))).toBe('2026-12-12');
    // 2026-12-11 17:59 UTC is 23:59 on the 11th in Dhaka
    expect(todayDhaka(new Date('2026-12-11T17:59:00Z'))).toBe('2026-12-11');
  });
  it('does arithmetic across months, years and leap days', () => {
    expect(addDays('2026-12-25', 10)).toBe('2027-01-04');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(diffDays('2026-12-12', '2027-01-10')).toBe(29);
  });
  it('computes programme day numbers and dates', () => {
    expect(programmeDay('2026-12-12', '2026-12-12')).toBe(1);
    expect(programmeDay('2026-12-12', '2027-01-10')).toBe(30);
    expect(dateForDay('2026-12-12', 30)).toBe('2027-01-10');
    expect(programmeDay('2026-12-12', '2026-12-20')).toBe(9); // missed days don't reset
  });
  it('builds Monday-first month grids', () => {
    const g = monthGrid(2026, 11); // Dec 2026 starts on a Tuesday
    expect(g[0]).toBeNull();
    expect(g[1]).toBe('2026-12-01');
    expect(g.length % 7).toBe(0);
  });
  it('validates and formats dates', () => {
    expect(isValidYmd('2026-02-30')).toBe(false);
    expect(isValidYmd('2026-12-12')).toBe(true);
    expect(formatLong('2026-12-12')).toBe('Saturday, 12 December 2026');
  });
});

describe('29-task completion', () => {
  it('has exactly 29 tasks', () => {
    expect(TOTAL_TASKS).toBe(29);
    expect(CHECKBOX_TASK_IDS.length).toBe(23);
    expect(REFLECTION_IDS.length).toBe(6);
  });
  it('calculates percentages as specified', () => {
    expect(dayProgress(undefined)).toMatchObject({ completed: 0, remaining: 29, percent: 0 });
    expect(dayProgress(rec(CHECKBOX_TASK_IDS.slice(0, 15))).percent).toBe(52);
    expect(dayProgress(rec(CHECKBOX_TASK_IDS, REFLECTION_IDS))).toMatchObject({ completed: 29, remaining: 0, percent: 100 });
  });
  it('ignores unchecked tasks and blank reflections', () => {
    const r = rec(['A1']);
    r.tasks.A2 = false;
    r.reflections.E1 = '   ';
    expect(dayProgress(r).completed).toBe(1);
  });
  it('computes overall programme completion over 30 days only', () => {
    const start = '2026-12-12';
    const all = rec(CHECKBOX_TASK_IDS, REFLECTION_IDS, start);
    const outside = rec(CHECKBOX_TASK_IDS, REFLECTION_IDS, '2027-01-11'); // day 31
    const p = programmeProgress([all, outside], start, dateForDay);
    expect(p.completed).toBe(29);
    expect(p.percent).toBe(3);
  });
});
