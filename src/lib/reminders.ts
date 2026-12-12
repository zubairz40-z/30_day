import { getMeta, setMeta, type ReminderSettings } from './db';
import { timeDhaka, todayDhaka } from './date';
import { isIOS, isStandalone } from './platform';

export type NotifyStatus = 'unsupported' | 'ios-needs-install' | 'default' | 'granted' | 'denied';

export function notificationStatus(): NotifyStatus {
  if (!('Notification' in window) || !('serviceWorker' in navigator)) {
    return isIOS() && !isStandalone() ? 'ios-needs-install' : 'unsupported';
  }
  return Notification.permission as NotifyStatus;
}

export async function requestNotificationPermission(): Promise<NotifyStatus> {
  if (!('Notification' in window)) return notificationStatus();
  await Notification.requestPermission();
  return notificationStatus();
}

export async function showNotification(title: string, body: string): Promise<boolean> {
  if (notificationStatus() !== 'granted') return false;
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(title, { body, icon: '/pwa-192.png', badge: '/pwa-192.png', tag: title });
    return true;
  } catch {
    try {
      new Notification(title, { body, icon: '/pwa-192.png' });
      return true;
    } catch {
      return false;
    }
  }
}

const MESSAGES = {
  morning: { title: 'Good morning', body: 'Your morning reminders are ready — ten calm minutes to start your day.' },
  night: { title: 'Time to reflect', body: 'A few quiet minutes to look back on today, whenever you are ready.' },
} as const;

/** Minutes since midnight for "HH:MM". */
const mins = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/**
 * Fires a reminder if its time has passed today (within a 3-hour window) and it hasn't fired yet.
 * Web apps cannot wake themselves up, so this only runs while the app is open.
 */
export async function checkReminders(settings: ReminderSettings, now = new Date()): Promise<void> {
  if (!settings.enabled || notificationStatus() !== 'granted') return;
  const today = todayDhaka(now);
  const nowMin = mins(timeDhaka(now));
  const fired = (await getMeta<Record<string, string>>('remindersFired')) ?? {};
  for (const kind of ['morning', 'night'] as const) {
    const at = mins(settings[kind]);
    if (fired[kind] !== today && nowMin >= at && nowMin - at <= 180) {
      fired[kind] = today;
      await setMeta('remindersFired', fired);
      await showNotification(MESSAGES[kind].title, MESSAGES[kind].body);
    }
  }
}

/** Daily repeating calendar events with alerts — works reliably on iPhone. */
export function remindersICS(settings: ReminderSettings, startDate: string): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const d = startDate.replace(/-/g, '');
  const ev = (kind: 'morning' | 'night', summary: string, desc: string) => {
    const [h, m] = settings[kind].split(':');
    return [
      'BEGIN:VEVENT',
      `UID:${kind}-${d}@my-30-day-reset.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Asia/Dhaka:${d}T${h}${m}00`,
      'DURATION:PT10M',
      'RRULE:FREQ=DAILY;COUNT=30',
      `SUMMARY:${summary}`,
      `DESCRIPTION:${desc}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${summary}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
    ].join('\r\n');
  };
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//My 30-Day Reset//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Dhaka',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0600',
    'TZOFFSETTO:+0600',
    'TZNAME:+06',
    'END:STANDARD',
    'END:VTIMEZONE',
    ev('morning', 'My 30-Day Reset · Morning', 'Read my five daily reminders aloud.'),
    ev('night', 'My 30-Day Reset · Night reflection', 'Ten quiet minutes to reflect on today.'),
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
