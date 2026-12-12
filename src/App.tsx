import { useEffect, useState } from 'react';
import { BottomNav, type Tab } from './components/BottomNav';
import { EmergencyButton, EmergencyScreen } from './components/Emergency';
import { DayView } from './screens/DayView';
import { Program } from './screens/Program';
import { JournalEntry, JournalList } from './screens/Journal';
import { Progress, WeeklyAssessment } from './screens/Progress';
import { Settings } from './screens/Settings';
import { Onboarding } from './screens/Onboarding';
import { useRoute, useSettings, useStartDate, useToday } from './lib/hooks';
import { isValidYmd } from './lib/date';
import { checkReminders } from './lib/reminders';

function useTheme(theme: 'system' | 'light' | 'dark') {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#141514' : '#FAF8F4');
      try { localStorage.setItem('theme-hint', theme); } catch { /* ignore */ }
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
}

export default function App() {
  const startDate = useStartDate();
  const settings = useSettings();
  const today = useToday();
  const route = useRoute();
  const [emergency, setEmergency] = useState(false);
  useTheme(settings.theme);

  // In-app reminders (only while the app is open — see Settings for details).
  useEffect(() => {
    if (!settings.reminders.enabled) return;
    const run = () => void checkReminders(settings.reminders);
    run();
    const id = setInterval(run, 60_000);
    document.addEventListener('visibilitychange', run);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', run); };
  }, [settings.reminders.enabled, settings.reminders.morning, settings.reminders.night]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { window.scrollTo(0, 0); }, [route.join('/')]);

  if (startDate === undefined) return null; // loading from IndexedDB (a few ms)
  if (startDate === null) return <Onboarding />;

  const [section, param, param2] = route;
  let tab: Tab = 'today';
  let screen;
  switch (section) {
    case 'day':
      if (param && isValidYmd(param)) {
        tab = 'program';
        screen = <DayView key={param} date={param} today={today} startDate={startDate} isTodayTab={param === today} />;
      }
      break;
    case 'program':
      tab = 'program';
      screen = <Program startDate={startDate} today={today} />;
      break;
    case 'journal':
      tab = 'journal';
      screen = param && isValidYmd(param)
        ? <JournalEntry key={param} date={param} today={today} startDate={startDate} />
        : <JournalList today={today} startDate={startDate} />;
      break;
    case 'progress':
      tab = 'progress';
      screen = param === 'week' && ['1', '2', '3', '4'].includes(param2)
        ? <WeeklyAssessment key={param2} week={Number(param2)} startDate={startDate} today={today} />
        : <Progress startDate={startDate} today={today} />;
      break;
    case 'settings':
      tab = 'settings';
      screen = <Settings startDate={startDate} />;
      break;
  }
  if (!screen) screen = <DayView key={today} date={today} today={today} startDate={startDate} isTodayTab />;

  return (
    <div className="pt-safe mx-auto min-h-dvh max-w-lg">
      <main>{screen}</main>
      {!emergency && <EmergencyButton onOpen={() => setEmergency(true)} />}
      <BottomNav active={tab} />
      {emergency && <EmergencyScreen onClose={() => setEmergency(false)} />}
    </div>
  );
}

