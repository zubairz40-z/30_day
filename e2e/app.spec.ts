import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

// 10:00 in Dhaka (UTC+6) on the given date.
const at = (ymd: string, hhmm = '10:00') => new Date(`${ymd}T${hhmm}:00+06:00`);
const START = '2026-12-12';

async function begin(page: Page, when = at(START)) {
  await page.clock.setFixedTime(when);
  await page.goto('/');
  await page.getByRole('button', { name: 'I commit to starting my 30-day journey' }).click();
  await expect(page.getByRole('heading', { name: 'MY 30-DAY RESET' })).toBeVisible();
}

async function openSection(page: Page, name: RegExp) {
  const btn = page.getByRole('button', { name });
  if ((await btn.getAttribute('aria-expanded')) !== 'true') await btn.click();
}

const summaryPercent = (page: Page) => page.getByRole('img', { name: /^Today \d+% complete$/ });

test('onboarding records start date and shows Day 1', async ({ page }) => {
  await begin(page);
  await expect(page.getByText('Day 1 of 30')).toBeVisible();
  await expect(page.getByText('Saturday, 12 December 2026')).toBeVisible();
  await expect(page.getByText('Become the person I wish I had growing up.')).toBeVisible();
});

test('checking, unchecking, 29-task maths and persistence across reload and reopen', async ({ page, context }) => {
  await begin(page);
  await expect(summaryPercent(page)).toHaveAttribute('aria-label', 'Today 0% complete');
  await openSection(page, /^Morning/);
  const items = ['Read my five daily reminders aloud.', 'I am not competing with anyone.', 'People are allowed to be imperfect.'];
  for (const t of items) await page.getByText(t).click();
  await expect(summaryPercent(page)).toHaveAttribute('aria-label', 'Today 10% complete'); // 3/29
  await page.getByText(items[0]).click(); // uncheck
  await expect(summaryPercent(page)).toHaveAttribute('aria-label', 'Today 7% complete'); // 2/29
  await expect(page.getByRole('checkbox', { name: items[0] })).not.toBeChecked();

  await page.reload();
  await openSection(page, /^Morning/);
  await expect(page.getByRole('checkbox', { name: items[1] })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: items[0] })).not.toBeChecked();
  await expect(summaryPercent(page)).toHaveAttribute('aria-label', 'Today 7% complete');

  // close and reopen (new page in the same browser profile)
  await page.close();
  const p2 = await context.newPage();
  await p2.clock.setFixedTime(at(START));
  await p2.goto('/');
  await expect(p2.getByText('Day 1 of 30')).toBeVisible();
  await expect(p2.getByRole('img', { name: 'Today 7% complete' })).toBeVisible();
});

test('all 29 tasks complete shows the encouragement message', async ({ page }) => {
  await begin(page);
  for (const s of [/^Morning/, /^During the day/, /^Relationship/, /^Myself/]) {
    await openSection(page, s);
  }
  const boxes = page.getByRole('checkbox');
  await expect(boxes).toHaveCount(23);
  for (let i = 0; i < 23; i++) await boxes.nth(i).locator('xpath=..').click();
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(23);
  await expect(summaryPercent(page)).toHaveAttribute('aria-label', 'Today 79% complete'); // 23/29
  await openSection(page, /^Night/);
  const areas = page.getByRole('textbox');
  for (let i = 0; i < 6; i++) await areas.nth(i).fill(`Answer ${i + 1}`);
  await areas.nth(5).blur();
  await expect(summaryPercent(page)).toHaveAttribute('aria-label', 'Today 100% complete');
  await expect(page.getByText('Today you showed up for yourself. Keep going. Progress over perfection.')).toBeVisible();
  await expect(page.getByText('29', { exact: true })).toBeVisible();
});

test('days change, history is kept, missed days do not reset', async ({ page }) => {
  await begin(page);
  await openSection(page, /^Myself/);
  await page.getByText('Walk comfortably for 10–15 minutes.').click();
  await expect(summaryPercent(page)).toHaveAttribute('aria-label', 'Today 3% complete');

  // Skip two days (missed day 2), open on day 3
  await page.clock.setFixedTime(at('2026-12-14'));
  await page.reload();
  await expect(page.getByText('Day 3 of 30')).toBeVisible();
  await expect(summaryPercent(page)).toHaveAttribute('aria-label', 'Today 0% complete');

  // Day 1 history intact on the 30 Days screen
  await page.getByRole('button', { name: '30 Days' }).click();
  await expect(page.getByText('12 Dec – 10 Jan')).toBeVisible();
  await page.getByRole('button', { name: /^Day 1, 12 Dec, 3% complete/ }).click();
  await expect(page.getByRole('heading', { name: 'Day 1' })).toBeVisible();
  await openSection(page, /^Myself/);
  await expect(page.getByRole('checkbox', { name: 'Walk comfortably for 10–15 minutes.' })).toBeChecked();
  // previous days can still be updated
  await page.getByText('Eat properly without punishing myself.').click();
  await expect(page.getByRole('img', { name: 'Today 7% complete' })).toBeVisible();

  // future day is viewable but read-only
  await page.goto('/#/day/2026-12-20');
  await expect(page.getByText("This day hasn't arrived yet.", { exact: false })).toBeVisible();

  // midnight rollover in Dhaka: 23:59 -> 00:01 next day
  await page.clock.setFixedTime(at('2026-12-14', '23:59'));
  await page.goto('/#/today');
  await page.reload();
  await expect(page.getByText('Day 3 of 30')).toBeVisible();
  await page.clock.setFixedTime(at('2026-12-15', '00:01'));
  await page.reload();
  await expect(page.getByText('Day 4 of 30')).toBeVisible();

  // after day 30 the app keeps working
  await page.clock.setFixedTime(at('2027-01-12'));
  await page.reload();
  await expect(page.getByText('Day 32 · beyond the 30 days')).toBeVisible();
});

test('journal: reflections, free writing, calendar, search and persistence', async ({ page }) => {
  await begin(page);
  await openSection(page, /^Night/);
  await page.getByRole('textbox', { name: 'What did I do well today?' }).fill('I listened patiently at dinner.');
  await expect(page.getByText('Saved').first()).toBeVisible();

  await page.getByRole('button', { name: 'Journal', exact: true }).click();
  await expect(page.getByText('I listened patiently at dinner.')).toBeVisible();
  await page.getByRole('button', { name: "Write today's entry" }).click();
  await page.getByRole('textbox', { name: 'What is on my mind today?' }).fill('Feeling calmer than yesterday about work.');
  await expect(page.getByText('Saved').first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'What is on my mind today?' })).toHaveValue('Feeling calmer than yesterday about work.');
  await expect(page.getByRole('textbox', { name: 'What did I do well today?' })).toHaveValue('I listened patiently at dinner.');

  // write an entry for a past day via calendar (next day, then go back)
  await page.clock.setFixedTime(at('2026-12-13'));
  await page.goto('/#/journal');
  await page.reload();
  await page.getByRole('button', { name: 'Saturday, 12 December 2026, has entry' }).click();
  await expect(page.getByRole('textbox', { name: 'What is on my mind today?' })).toHaveValue('Feeling calmer than yesterday about work.');
  await page.getByRole('textbox', { name: 'What is on my mind today?' }).fill('Edited later: feeling calmer.');
  await page.getByRole('textbox', { name: 'What is on my mind today?' }).blur();
  await page.goto('/#/journal');
  await page.getByRole('searchbox', { name: 'Search journal entries' }).fill('patiently');
  await expect(page.getByText('1 result')).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search journal entries' }).fill('nothing-like-this');
  await expect(page.getByText('Nothing matches that search.')).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search journal entries' }).fill('edited later');
  await expect(page.getByText('1 result')).toBeVisible();
});

test('weekly self-assessment saves, persists and charts', async ({ page }) => {
  await begin(page);
  await page.clock.setFixedTime(at('2026-12-18')); // day 7
  await page.goto('/#/progress');
  await page.reload();
  await expect(page.getByText('Ready when you are')).toBeVisible();
  await page.getByRole('button', { name: /Week 1 · Awareness/ }).click();
  const cats = ['Controlling comparisons', 'Self-respect', 'Controlling anger', 'Respecting my girlfriend', 'Accepting imperfections', 'Consistency'];
  for (const [i, c] of cats.entries()) {
    await page.getByRole('radiogroup', { name: c }).getByRole('radio', { name: String(3 + i) }).click();
  }
  await page.getByLabel('What am I proud of?').fill('I walked away instead of shouting.');
  await page.getByRole('button', { name: 'Save and finish' }).click();
  await expect(page.getByText('Saved · average 5.5 / 10')).toBeVisible();

  // week 2
  await page.clock.setFixedTime(at('2026-12-25')); // day 14
  await page.reload();
  await page.getByRole('button', { name: /Week 2 · Self-respect/ }).click();
  for (const c of cats) await page.getByRole('radiogroup', { name: c }).getByRole('radio', { name: '7' }).click();
  await page.getByRole('button', { name: 'Save and finish' }).click();
  await expect(page.getByText('Saved · average 7 / 10')).toBeVisible();
  await expect(page.getByRole('img', { name: /week 1 5.5, week 2 7, week 3 no score/ })).toBeVisible();
  await expect(page.getByRole('cell', { name: '7 +1.5' })).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: /Week 1 · Awareness/ }).click();
  await expect(page.getByLabel('What am I proud of?')).toHaveValue('I walked away instead of shouting.');
  await expect(page.getByRole('radiogroup', { name: 'Consistency' }).getByRole('radio', { name: '8' })).toHaveAttribute('aria-checked', 'true');
});

test('emergency screen opens from every tab and closes', async ({ page }) => {
  await begin(page);
  for (const tab of ['Today', '30 Days', 'Journal', 'Progress', 'Settings']) {
    await page.getByRole('navigation').getByRole('button', { name: tab, exact: true }).click();
    await page.getByRole('button', { name: /Stop, think, choose/ }).click();
    const dlg = page.getByRole('dialog', { name: 'Stop. Think. Choose.' });
    await expect(dlg.getByText('I WILL NOT REPEAT THE HURT I EXPERIENCED.')).toBeVisible();
    await expect(dlg.getByText('My anger does not give me permission to hurt someone.')).toBeVisible();
    await expect(dlg.getByText('I AM RESPONSIBLE FOR THE PERSON I BECOME.')).toBeVisible();
    await expect(dlg.getByText('Proceed mindfully')).toBeVisible();
    await dlg.getByRole('button', { name: "I'm ready to continue" }).click();
    await expect(dlg).toBeHidden();
  }
});

test('export JSON + Markdown, erase, and restore', async ({ page }) => {
  await begin(page);
  await openSection(page, /^Morning/);
  await page.getByText('I am not competing with anyone.').click();
  await openSection(page, /^Night/);
  await page.getByRole('textbox', { name: 'What triggered my anger or frustration?' }).fill('Traffic and feeling late.');
  await page.getByRole('textbox', { name: 'What triggered my anger or frustration?' }).blur();
  await expect(page.getByText('Saved').first()).toBeVisible();

  await page.getByRole('navigation').getByRole('button', { name: 'Settings' }).click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Back up all data (JSON)' }).click()]);
  expect(dl.suggestedFilename()).toBe('30-day-reset-backup-2026-12-12.json');
  const backupPath = test.info().outputPath('backup.json');
  await dl.saveAs(backupPath);
  const json = JSON.parse(readFileSync(backupPath, 'utf8'));
  expect(json.app).toBe('my-30-day-reset');
  expect(json.days[0].tasks.A2).toBe(true);

  const [md] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export journal (Markdown)' }).click()]);
  const mdPath = test.info().outputPath('journal.md');
  await md.saveAs(mdPath);
  expect(readFileSync(mdPath, 'utf8')).toContain('Traffic and feeling late.');

  // erase everything
  await page.getByRole('button', { name: 'Erase all data' }).click();
  const erase = page.getByRole('dialog', { name: 'Erase all data?' });
  await expect(erase.getByRole('button', { name: 'Erase' })).toBeDisabled();
  await erase.getByRole('textbox').fill('ERASE');
  await erase.getByRole('button', { name: 'Erase' }).click();
  await expect(page.getByRole('button', { name: 'I commit to starting my 30-day journey' })).toBeVisible();

  // start again, then restore
  await page.getByRole('button', { name: 'I commit to starting my 30-day journey' }).click();
  await expect(page.getByText('Day 1 of 30')).toBeVisible();
  await page.goto('/#/settings');
  await page.getByLabel('Backup file').setInputFiles(backupPath);
  const dlg = page.getByRole('dialog', { name: 'Restore this backup?' });
  await dlg.getByRole('button', { name: 'Restore' }).click();
  await expect(page.getByText('Day 1 of 30')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Today 7% complete' })).toBeVisible();

  // invalid file is rejected
  await page.goto('/#/settings');
  await page.getByLabel('Backup file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
  await expect(page.getByText('This file is not a My 30-Day Reset backup.')).toBeVisible();
});

test('new cycle keeps history', async ({ page }) => {
  await begin(page);
  await openSection(page, /^Morning/);
  await page.getByText('I am not competing with anyone.').click();
  await expect(page.getByRole('button', { name: /^Morning.*1\/6/ })).toBeVisible();
  await page.clock.setFixedTime(at('2026-12-20'));
  await page.goto('/#/settings');
  await page.reload();
  await page.getByRole('button', { name: 'Start a new 30-day cycle' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Start new cycle' }).click();
  await expect(page.getByText('Day 1 of 30')).toBeVisible();
  await page.goto('/#/day/2026-12-12');
  await openSection(page, /^Morning/);
  await expect(page.getByRole('checkbox', { name: 'I am not competing with anyone.' })).toBeChecked();
});

test('theme switching persists', async ({ page }) => {
  await begin(page);
  await page.goto('/#/settings');
  await page.getByRole('radio', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.getByRole('radio', { name: 'Light' }).click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
});

test('no horizontal overflow on any screen', async ({ page }) => {
  await begin(page);
  for (const path of ['/#/today', '/#/program', '/#/journal', '/#/journal/2026-12-12', '/#/progress', '/#/progress/week/1', '/#/settings', '/#/day/2026-12-12']) {
    await page.goto(path);
    await page.waitForTimeout(150);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
