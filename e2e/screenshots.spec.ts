import { test, devices } from '@playwright/test';
const OUT = process.env.SHOTS!;
test.use({ ...devices['iPhone 15'] });
test.skip(!process.env.SHOTS, 'Set SHOTS=<dir> to capture screenshots');
test('screens', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-12T21:00:00+06:00'));
  await page.goto('/');
  await page.getByRole('button', { name: 'I commit to starting my 30-day journey' }).waitFor();
  await page.screenshot({ path: `${OUT}/00-onboarding.png` });
  await page.getByRole('button', { name: 'I commit to starting my 30-day journey' }).click();
  await page.getByRole('heading', { name: 'MY 30-DAY RESET' }).waitFor();
  // seed history
  await page.evaluate(async () => {
    const ids = ['A1','A2','A3','A4','A5','A6','B1','B2','B3','B4','B5','B6','B7','C1','C2','C3','C4','C5','C6','D1','D2','D3','D4'];
    const req = indexedDB.open('my-30-day-reset');
    const db: IDBDatabase = await new Promise((r) => (req.onsuccess = () => r(req.result)));
    const tx = db.transaction(['days', 'weekly'], 'readwrite');
    const pct = [1, 0.8, 0.5, 0, 0.9, 1, 0.7];
    pct.forEach((p, i) => {
      const date = `2026-12-${String(12 + i).padStart(2, '0')}`;
      const n = Math.round(ids.length * p);
      tx.objectStore('days').put({ date, tasks: Object.fromEntries(ids.slice(0, n).map((x) => [x, true])),
        reflections: p > 0.6 ? { E1: 'A little, at work.', E5: 'I paused before replying to her.', E2: 'Feeling rushed.', E3: 'No', E4: 'Breathe first', E6: 'Listen more' } : {},
        freeWriting: i === 5 ? 'Today felt lighter. I noticed the comparison thought and let it pass.' : '', updatedAt: Date.now() });
    });
    tx.objectStore('weekly').put({ id: '2026-12-12:w1', startDate: '2026-12-12', week: 1, scores: { comparisons: 4, selfRespect: 5, anger: 4, respectGf: 6, imperfections: 5, consistency: 6 }, reflection: {}, updatedAt: 1 });
    await new Promise((r) => (tx.oncomplete = r));
  });
  await page.clock.setFixedTime(new Date('2026-12-19T21:00:00+06:00'));
  await page.reload();
  await page.getByRole('button', { name: /^Morning/ }).click();
  await page.getByText('Read my five daily reminders aloud.').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/01-today.png`, fullPage: true });
  await page.goto('/#/program'); await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/02-program.png`, fullPage: true });
  await page.goto('/#/journal'); await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/03-journal.png`, fullPage: true });
  await page.goto('/#/progress'); await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/04-progress.png`, fullPage: true });
  await page.goto('/#/progress/week/2'); await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/05-weekly.png` });
  await page.goto('/#/settings'); await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/06-settings.png`, fullPage: true });
  await page.goto('/#/today');
  await page.getByRole('button', { name: /Stop, think, choose/ }).click(); await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/07-emergency.png` });
  await page.getByRole('button', { name: 'Close' }).click();
  await page.goto('/#/settings');
  await page.getByRole('radio', { name: 'Dark' }).click();
  await page.goto('/#/today'); await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/08-today-dark.png` });
  await page.goto('/#/progress'); await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/09-progress-dark.png`, fullPage: true });
});
