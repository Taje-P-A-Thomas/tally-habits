import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { addDays, dayKey } from '../src/lib/dates.ts';
import { bestStreak, completionRate, streakOf } from '../src/lib/store.tsx';

// Wednesday 16 Dec 2026, mid-morning local time.
const NOW = new Date(2026, 11, 16, 10, 0).getTime();
const DAY = 86400000;

const habit = (over = {}) => ({
  id: 'h',
  name: 'Habit',
  icon: 'star',
  color: '#38BDF8',
  type: 'check',
  target: 1,
  unit: '',
  days: [0, 1, 2, 3, 4, 5, 6],
  createdAt: NOW - 60 * DAY,
  updatedAt: NOW,
  ...over,
});

/** Entries for the given day offsets (0 = today, 1 = yesterday …). */
function log(h, offsets, value = h.target) {
  const out = {};
  for (const o of offsets) {
    const key = dayKey(addDays(new Date(NOW), -o));
    out[`${h.id}:${key}`] = { id: `${h.id}:${key}`, habitId: h.id, date: key, value, updatedAt: NOW };
  }
  return out;
}

describe('streaks and completion', () => {
  beforeEach(() => mock.timers.enable({ apis: ['Date'], now: NOW }));
  afterEach(() => mock.timers.reset());

  it('counts back from yesterday while today is still open', () => {
    const h = habit();
    assert.equal(streakOf(h, log(h, [1, 2, 3])), 3);
    assert.equal(streakOf(h, log(h, [0, 1, 2, 3])), 4);
    assert.equal(streakOf(h, log(h, [1, 2, 4, 5])), 2);
    assert.equal(streakOf(h, {}), 0);
  });

  it('skips days the habit is not scheduled', () => {
    const h = habit({ days: [1, 3, 5] }); // Mon/Wed/Fri; today is Wednesday
    // yesterday (Tue) unscheduled; Mon = 2 days ago, Fri = 5, Wed = 7
    assert.equal(streakOf(h, log(h, [2, 5, 7])), 3);
    assert.equal(streakOf(h, log(h, [0, 2, 5])), 3);
  });

  it('needs the full target on count habits', () => {
    const h = habit({ type: 'count', target: 8, unit: 'glasses' });
    assert.equal(streakOf(h, log(h, [1, 2], 8)), 2);
    assert.equal(streakOf(h, log(h, [1, 2], 5)), 0);
  });

  it('finds the best run in the history', () => {
    const h = habit({ createdAt: NOW - 20 * DAY });
    assert.equal(bestStreak(h, log(h, [15, 14, 13, 12, 10, 9])), 4);
    // an unfinished today does not break the current run
    assert.equal(bestStreak(h, log(h, [3, 2, 1])), 3);
  });

  it('rates completion over the last N scheduled days, excluding today', () => {
    const h = habit();
    assert.equal(completionRate(h, log(h, [1, 2, 3, 4, 5]), 10), 0.5);
    assert.equal(completionRate(h, log(h, [0]), 10), 0);
    const fresh = habit({ createdAt: NOW - 4.5 * DAY });
    assert.equal(completionRate(fresh, log(fresh, [1, 2]), 30), 0.5);
    assert.equal(completionRate(habit({ createdAt: NOW }), {}, 30), 0);
  });
});
