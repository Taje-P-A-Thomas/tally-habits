import { addDays, dayKey } from './dates';
import type { Entry, Habit } from './types';

const DAY = 86400000;

export function seed(now = Date.now()): { habits: Habit[]; entries: Entry[] } {
  const created = now - 115 * DAY;
  const habits: Habit[] = [
    {
      id: 'h-water',
      name: 'Drink water',
      icon: 'water',
      color: '#38BDF8',
      type: 'count',
      target: 8,
      unit: 'glasses',
      days: [0, 1, 2, 3, 4, 5, 6],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'h-walk',
      name: 'Walk 8,000 steps',
      icon: 'walk',
      color: '#34D399',
      type: 'check',
      target: 1,
      unit: '',
      days: [0, 1, 2, 3, 4, 5, 6],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'h-read',
      name: 'Read 20 minutes',
      icon: 'book',
      color: '#A78BFA',
      type: 'check',
      target: 1,
      unit: '',
      days: [0, 1, 2, 3, 4, 5, 6],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'h-workout',
      name: 'Workout',
      icon: 'barbell',
      color: '#FB923C',
      type: 'check',
      target: 1,
      unit: '',
      days: [1, 3, 5],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'h-meditate',
      name: 'Meditate',
      icon: 'leaf',
      color: '#F472B6',
      type: 'count',
      target: 10,
      unit: 'minutes',
      days: [0, 1, 2, 3, 4, 5, 6],
      createdAt: created,
      updatedAt: created,
    },
  ];

  // deterministic history: good weeks, a few misses, current streaks that look earned
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const rate: Record<string, number> = {
    'h-water': 0.85,
    'h-walk': 0.75,
    'h-read': 0.8,
    'h-workout': 0.9,
    'h-meditate': 0.65,
  };
  const entries: Entry[] = [];
  for (let d = 112; d >= 1; d--) {
    const date = addDays(new Date(now), -d);
    for (const h of habits) {
      if (!h.days.includes(date.getDay())) continue;
      const recent = d <= 9; // keep recent streaks intact
      if (!recent && r() > rate[h.id]) continue;
      const value = h.type === 'count' ? (r() > 0.2 || recent ? h.target : Math.ceil(h.target * 0.6)) : 1;
      entries.push({
        id: `${h.id}:${dayKey(date)}`,
        habitId: h.id,
        date: dayKey(date),
        value,
        updatedAt: date.getTime(),
      });
    }
  }
  // a little progress already today
  const t = dayKey(new Date(now));
  entries.push({ id: `h-water:${t}`, habitId: 'h-water', date: t, value: 3, updatedAt: now - 3600000 });
  entries.push({ id: `h-read:${t}`, habitId: 'h-read', date: t, value: 1, updatedAt: now - 1800000 });
  return { habits, entries };
}
