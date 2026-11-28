import { Habit } from '../types/rpg';

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

export function diffDays(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export function getLastNDays(n: number, endDateKey: string = getTodayKey()): string[] {
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    days.push(addDays(endDateKey, -i));
  }
  return days;
}

export function getWeekdayIndex(dateKey: string): number {
  return parseDateKey(dateKey).getDay();
}

export function getStartOfWeekKey(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  const day = dt.getDay(); // 0=Sun..6=Sat, make Mon start or Sun start (Mon=1)
  const diff = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diff);
  return toDateKey(dt);
}

export function getMonthGridDates(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const startOffset = firstDay.getDay(); // 0=Sun
  const cells: (string | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(toDateKey(new Date(year, monthIndex, d)));
  }
  return cells;
}

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const WEEKDAY_SINGLE = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;
export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function formatShortDate(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[dt.getMonth()]} ${dt.getDate()}`;
}

export function isHabitScheduledOnDate(
  habit: Pick<Habit, 'scheduleType' | 'weekdays' | 'intervalDays' | 'createdDate' | 'createdAt'>,
  dateKey: string
): boolean {
  const origin = habit.createdDate || habit.createdAt.slice(0, 10);
  if (dateKey < origin) return false;

  switch (habit.scheduleType) {
    case 'daily':
      return true;
    case 'weekdays':
      return habit.weekdays.includes(getWeekdayIndex(dateKey));
    case 'weekly_target':
      // Can be checked off any day toward weekly target
      return true;
    case 'interval': {
      const step = Math.max(2, habit.intervalDays || 2);
      const delta = diffDays(origin, dateKey);
      return delta >= 0 && delta % step === 0;
    }
    default:
      return true;
  }
}
