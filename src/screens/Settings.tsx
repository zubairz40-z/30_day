import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bell, CalendarPlus, Download, FileText, HardDrive, Lock, RotateCcw, Share, Smartphone, SquarePlus, Trash2, Upload } from 'lucide-react';
import { db, requestPersistentStorage, setMeta } from '../lib/db';
import { buildBackup, eraseAllData, journalMarkdown, restoreBackup, validateBackup, type BackupFile } from '../lib/backup';
import { dateForDay, formatLong, formatShort, todayDhaka } from '../lib/date';
import { notificationStatus, remindersICS, requestNotificationPermission, showNotification, type NotifyStatus } from '../lib/reminders';
import { isIOS, isStandalone, saveTextFile } from '../lib/platform';
import { updateSettings, useSettings } from '../lib/hooks';
import { Button, Card, ConfirmSheet, ScreenHeader, SectionLabel, Segmented, Toggle } from '../components/ui';

function Row({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`flex min-h-[56px] items-center gap-3 px-4 py-3 ${className}`}>{children}</div>;
}

export function Settings({ startDate }: { startDate: string }) {
  const settings = useSettings();
  const [notify, setNotify] = useState<NotifyStatus>(notificationStatus());
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pendingRestore, setPendingRestore] = useState<BackupFile | null>(null);
  const [confirm, setConfirm] = useState<null | 'cycle' | 'erase'>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const lastBackup = useLiveQuery(async () => (await db.meta.get('lastBackupAt'))?.value as string | undefined, []);
  const counts = useLiveQuery(async () => ({ days: await db.days.count(), weekly: await db.weekly.count() }), []);

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
  }, []);

  const flash = (m: string) => {
    setMessage(m);
    setTimeout(() => setMessage(null), 4000);
  };

  const stamp = todayDhaka();

  const exportJSON = async () => {
    const data = await buildBackup();
    await saveTextFile(`30-day-reset-backup-${stamp}.json`, JSON.stringify(data, null, 2), 'application/json');
    await setMeta('lastBackupAt', new Date().toISOString());
    flash('Backup file created.');
  };

  const exportJournal = async () => {
    const days = await db.days.toArray();
    await saveTextFile(`30-day-reset-journal-${stamp}.md`, journalMarkdown(days, startDate), 'text/markdown');
    flash('Journal exported.');
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = validateBackup(JSON.parse(await file.text()));
      setPendingRestore(parsed);
    } catch (e) {
      flash(e instanceof SyntaxError ? 'That file could not be read as a backup.' : (e as Error).message);
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const doRestore = async () => {
    if (!pendingRestore) return;
    await restoreBackup(pendingRestore);
    setPendingRestore(null);
    window.location.hash = '/today';
    window.location.reload();
  };

  const newCycle = async () => {
    await setMeta('startDate', todayDhaka());
    setConfirm(null);
    window.location.hash = '/today';
  };

  const erase = async () => {
    await eraseAllData();
    localStorage.removeItem('theme-hint');
    setConfirm(null);
    window.location.hash = '/';
    window.location.reload();
  };

  const enableReminders = async (on: boolean) => {
    if (on && notify === 'default') setNotify(await requestNotificationPermission());
    await updateSettings({ reminders: { ...settings.reminders, enabled: on } });
  };

  const addToCalendar = async () => {
    const start = todayDhaka() > startDate ? todayDhaka() : startDate;
    const ics = remindersICS(settings.reminders, start);
    // iOS opens .ics files directly in Calendar ("Add All"), so a plain download is best here.
    const blob = new Blob([ics], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '30-day-reset-reminders.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const notifyText: Record<NotifyStatus, string> = {
    granted: 'Notifications are allowed.',
    default: 'Notifications have not been allowed yet.',
    denied: 'Notifications are blocked. You can allow them in your device settings.',
    unsupported: "This browser doesn't support web notifications.",
    'ios-needs-install': 'On iPhone, notifications are only available after adding the app to your Home Screen (iOS 16.4 or later).',
  };

  return (
    <div className="pb-40">
      <ScreenHeader title="Settings" />
      <div className="space-y-7 px-4">
        <section>
          <SectionLabel>Appearance</SectionLabel>
          <Segmented
            label="Theme"
            value={settings.theme}
            onChange={(theme) => updateSettings({ theme })}
            options={[{ value: 'system', label: 'Automatic' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]}
          />
        </section>

        <section>
          <SectionLabel>Daily reminders</SectionLabel>
          <Card className="divide-y divide-line">
            <Row>
              <Bell size={20} className="text-muted" />
              <span className="flex-1 text-[16px]">Reminder notifications</span>
              <Toggle label="Reminder notifications" checked={settings.reminders.enabled} onChange={enableReminders} />
            </Row>
            <Row>
              <label htmlFor="morning-time" className="flex-1 text-[16px]">Morning</label>
              <input id="morning-time" type="time" value={settings.reminders.morning}
                onChange={(e) => e.target.value && updateSettings({ reminders: { ...settings.reminders, morning: e.target.value } })}
                className="rounded-xl bg-sunken px-3 py-2" />
            </Row>
            <Row>
              <label htmlFor="night-time" className="flex-1 text-[16px]">Night reflection</label>
              <input id="night-time" type="time" value={settings.reminders.night}
                onChange={(e) => e.target.value && updateSettings({ reminders: { ...settings.reminders, night: e.target.value } })}
                className="rounded-xl bg-sunken px-3 py-2" />
            </Row>
            <div className="space-y-3 px-4 py-4 text-[14px] leading-relaxed text-muted">
              <p><strong className="font-semibold text-ink">Status:</strong> {notifyText[notify]}</p>
              <p>
                Honest note: web apps can't schedule notifications in the background without a server. Reminder
                notifications appear only when the app is open (or was just open) at or after your chosen time. On
                iPhone that limitation is strict.
              </p>
              <p>
                For reminders that always arrive, add them to your iPhone Calendar — two daily events with alerts
                for the next 30 days, at the times above (Bangladesh time).
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <Button variant="secondary" onClick={addToCalendar}><CalendarPlus size={18} /> Add reminders to Calendar</Button>
                {notify === 'default' && (
                  <Button variant="secondary" onClick={async () => setNotify(await requestNotificationPermission())}>
                    <Bell size={18} /> Allow notifications
                  </Button>
                )}
                {notify === 'granted' && (
                  <Button variant="ghost" onClick={async () => flash((await showNotification('My 30-Day Reset', 'Notifications are working.')) ? 'Test notification sent.' : 'The notification could not be shown.')}>
                    Send a test notification
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </section>

        <section>
          <SectionLabel>Your data</SectionLabel>
          <Card className="divide-y divide-line">
            <button onClick={exportJSON} className="w-full text-left active:bg-sunken"><Row><Download size={20} className="text-muted" /><span className="flex-1 text-[16px]">Back up all data (JSON)</span></Row></button>
            <button onClick={exportJournal} className="w-full text-left active:bg-sunken"><Row><FileText size={20} className="text-muted" /><span className="flex-1 text-[16px]">Export journal (Markdown)</span></Row></button>
            <button onClick={() => fileInput.current?.click()} className="w-full text-left active:bg-sunken"><Row><Upload size={20} className="text-muted" /><span className="flex-1 text-[16px]">Restore from backup</span></Row></button>
            <input ref={fileInput} type="file" accept="application/json,.json" className="hidden" aria-label="Backup file" onChange={(e) => onFile(e.target.files?.[0])} />
            <div className="space-y-1 px-4 py-3 text-[13px] text-muted">
              <p>{counts ? `${counts.days} day records · ${counts.weekly} weekly check-ins stored on this device.` : ''}</p>
              <p>{lastBackup ? `Last backup: ${new Date(lastBackup).toLocaleString()}` : 'No backup made yet. A weekly backup to Files or iCloud Drive is a good habit.'}</p>
              <p className="flex items-center gap-1.5">
                <HardDrive size={14} />
                {persisted ? 'Storage is protected from automatic clean-up.' : (
                  <>
                    Storage may be cleared by the browser if space runs low.{' '}
                    <button className="font-medium text-accent-ink underline" onClick={async () => setPersisted(await requestPersistentStorage())}>Ask to keep it</button>
                  </>
                )}
              </p>
            </div>
          </Card>
          {message && <p role="status" className="fade-in mt-3 rounded-2xl bg-accent-soft px-4 py-3 text-[14px] text-accent-ink">{message}</p>}
        </section>

        <section>
          <SectionLabel>Programme</SectionLabel>
          <Card className="divide-y divide-line">
            <Row>
              <span className="flex-1 text-[16px]">Started</span>
              <span className="text-[15px] text-muted">{formatLong(startDate)}</span>
            </Row>
            <Row>
              <span className="flex-1 text-[16px]">Day 30</span>
              <span className="text-[15px] text-muted">{formatShort(dateForDay(startDate, 30))}</span>
            </Row>
            <button onClick={() => setConfirm('cycle')} className="w-full text-left active:bg-sunken">
              <Row><RotateCcw size={20} className="text-muted" /><span className="flex-1 text-[16px]">Start a new 30-day cycle</span></Row>
            </button>
            <button onClick={() => setConfirm('erase')} className="w-full text-left active:bg-sunken">
              <Row><Trash2 size={20} className="text-[#a5523f] dark:text-[#e0917c]" /><span className="flex-1 text-[16px] text-[#a5523f] dark:text-[#e0917c]">Erase all data</span></Row>
            </button>
          </Card>
        </section>

        <section>
          <SectionLabel>Install on iPhone</SectionLabel>
          <Card className="p-4 text-[15px] leading-relaxed">
            {isStandalone() ? (
              <p className="text-muted">The app is installed on your Home Screen. It works offline.</p>
            ) : (
              <ol className="space-y-3">
                <li className="flex gap-3"><Smartphone size={20} className="mt-0.5 shrink-0 text-accent-ink" /><span>Open this page in <strong>Safari</strong>{isIOS() ? '' : ' on your iPhone'}.</span></li>
                <li className="flex gap-3"><Share size={20} className="mt-0.5 shrink-0 text-accent-ink" /><span>Tap the <strong>Share</strong> button (square with an arrow).</span></li>
                <li className="flex gap-3"><SquarePlus size={20} className="mt-0.5 shrink-0 text-accent-ink" /><span>Choose <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</span></li>
              </ol>
            )}
            <p className="mt-3 text-[13px] text-muted">
              Note: Safari and the Home Screen app keep separate storage. Choose one place to use it — the Home Screen
              app is best. To move data between them, use Back up and Restore.
            </p>
          </Card>
        </section>

        <section>
          <SectionLabel>Privacy</SectionLabel>
          <Card className="flex gap-3 p-4 text-[15px] leading-relaxed text-muted">
            <Lock size={20} className="mt-0.5 shrink-0 text-accent-ink" />
            <div className="space-y-2">
              <p>Everything you write stays on this device, in the browser's private database (IndexedDB). There are no accounts, no servers, no analytics and no tracking.</p>
              <p>Nothing is uploaded unless you export a file yourself. If you delete the app or clear Safari's website data, your entries are removed — keep a backup.</p>
            </div>
          </Card>
        </section>

        <p className="pb-4 text-center text-[12px] text-faint">My 30-Day Reset · All dates use Bangladesh time (Asia/Dhaka)</p>
      </div>

      <ConfirmSheet
        open={!!pendingRestore}
        title="Restore this backup?"
        body={pendingRestore && (
          <>This replaces everything currently on this device with the backup from {pendingRestore.exportedAt ? new Date(pendingRestore.exportedAt).toLocaleString() : 'the file'} ({pendingRestore.days.length} day records, {pendingRestore.weekly.length} weekly check-ins).</>
        )}
        confirmLabel="Restore"
        onConfirm={doRestore}
        onCancel={() => setPendingRestore(null)}
      />
      <ConfirmSheet
        open={confirm === 'cycle'}
        title="Start a new 30-day cycle?"
        body="Day 1 becomes today. Your journal and all previous daily records are kept. Weekly check-ins start fresh for the new cycle."
        confirmLabel="Start new cycle"
        onConfirm={newCycle}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmSheet
        open={confirm === 'erase'}
        title="Erase all data?"
        body="This permanently deletes your checklists, journal, weekly check-ins and settings from this device. Consider making a backup first."
        confirmLabel="Erase"
        requireText="ERASE"
        onConfirm={erase}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
