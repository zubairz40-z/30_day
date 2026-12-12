import { BookOpen, CalendarDays, ChartLine, Settings, Sun } from 'lucide-react';
import { cx } from './ui';
import { navigate } from '../lib/hooks';

export type Tab = 'today' | 'program' | 'journal' | 'progress' | 'settings';

const TABS: { id: Tab; label: string; icon: typeof Sun; path: string }[] = [
  { id: 'today', label: 'Today', icon: Sun, path: '/today' },
  { id: 'program', label: '30 Days', icon: CalendarDays, path: '/program' },
  { id: 'journal', label: 'Journal', icon: BookOpen, path: '/journal' },
  { id: 'progress', label: 'Progress', icon: ChartLine, path: '/progress' },
  { id: 'settings', label: 'Settings', icon: Settings, path: '/settings' },
];

export function BottomNav({ active }: { active: Tab }) {
  return (
    <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/90 backdrop-blur-xl">
      <ul className="mx-auto flex max-w-lg">
        {TABS.map(({ id, label, icon: Icon, path }) => (
          <li key={id} className="flex-1">
            <button
              onClick={() => { navigate(path); window.scrollTo(0, 0); }}
              aria-current={active === id ? 'page' : undefined}
              className={cx('flex h-[60px] w-full flex-col items-center justify-center gap-1 text-[11px] font-medium', active === id ? 'text-accent-ink' : 'text-faint')}
            >
              <Icon size={23} strokeWidth={active === id ? 2.2 : 1.8} />
              {label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
