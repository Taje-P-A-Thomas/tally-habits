import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dayKey, fromKey } from '../src/lib/dates.ts';
import { seed } from '../src/lib/seed.ts';

const NOW = new Date(2026, 11, 16, 9, 0).getTime(); // a Wednesday morning

describe('seed data', () => {
  const { habits, entries } = seed(NOW);

  it('is deterministic for the same moment', () => {
    assert.deepEqual(seed(NOW), { habits, entries });
  });

  it('creates five valid habits', () => {
    assert.equal(habits.length, 5);
    const ids = new Set(habits.map((h) => h.id));
    assert.equal(ids.size, 5);
    for (const h of habits) {
      assert.ok(h.name.length > 0);
      assert.match(h.color, /^#[0-9A-F]{6}$/i);
      assert.ok(h.days.every((d) => d >= 0 && d <= 6));
      if (h.type === 'check') assert.equal(h.target, 1);
      else assert.ok(h.target > 1 && h.unit.length > 0);
    }
  });

  it('only logs entries on scheduled days and within each target', () => {
    const byId = Object.fromEntries(habits.map((h) => [h.id, h]));
    const seen = new Set();
    for (const e of entries) {
      const h = byId[e.habitId];
      assert.ok(h, `entry for unknown habit ${e.habitId}`);
      assert.equal(e.id, `${e.habitId}:${e.date}`);
      assert.ok(!seen.has(e.id), `duplicate entry ${e.id}`);
      seen.add(e.id);
      assert.ok(e.value > 0 && e.value <= h.target);
      if (e.date !== dayKey(new Date(NOW))) assert.ok(h.days.includes(fromKey(e.date).getDay()));
    }
  });

  it('keeps the last nine days complete so streaks look earned', () => {
    const workout = habits.find((h) => h.id === 'h-workout');
    for (let d = 1; d <= 9; d++) {
      const date = new Date(NOW);
      date.setDate(date.getDate() - d);
      const key = dayKey(date);
      for (const h of habits) {
        if (!h.days.includes(date.getDay())) continue;
        const e = entries.find((x) => x.id === `${h.id}:${key}`);
        assert.ok(e, `${h.id} missing on ${key}`);
        assert.equal(e.value, h.target);
      }
    }
    assert.deepEqual(workout.days, [1, 3, 5]);
  });

  it('starts today with a little progress', () => {
    const t = dayKey(new Date(NOW));
    assert.equal(entries.find((e) => e.id === `h-water:${t}`)?.value, 3);
    assert.equal(entries.find((e) => e.id === `h-read:${t}`)?.value, 1);
  });
});
