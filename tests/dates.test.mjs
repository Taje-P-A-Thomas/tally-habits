import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { addDays, ago, dayKey, fromKey, greetingFor, pad, weekdayName, weekdayShort } from '../src/lib/dates.ts';

describe('dates', () => {
  afterEach(() => mock.timers.reset());

  it('pads single digits', () => {
    assert.equal(pad(3), '03');
    assert.equal(pad(12), '12');
  });

  it('builds local YYYY-MM-DD keys and reads them back', () => {
    const d = new Date(2026, 0, 5, 23, 59);
    assert.equal(dayKey(d), '2026-01-05');
    const back = fromKey('2026-01-05');
    assert.equal(back.getFullYear(), 2026);
    assert.equal(back.getMonth(), 0);
    assert.equal(back.getDate(), 5);
    assert.equal(dayKey(fromKey('2024-02-29')), '2024-02-29');
  });

  it('adds days across month and year ends without changing the input', () => {
    const d = new Date(2026, 11, 31);
    assert.equal(dayKey(addDays(d, 1)), '2027-01-01');
    assert.equal(dayKey(addDays(d, -31)), '2026-11-30');
    assert.equal(dayKey(d), '2026-12-31');
  });

  it('has seven weekday labels starting on Sunday', () => {
    assert.equal(weekdayShort.length, 7);
    assert.equal(weekdayName[0], 'Sunday');
    assert.equal(weekdayName[6], 'Saturday');
  });

  it('describes how long ago a sync was', () => {
    const now = new Date(2026, 5, 1, 12, 0, 0).getTime();
    mock.timers.enable({ apis: ['Date'], now });
    assert.equal(ago(undefined), 'never');
    assert.equal(ago(now - 3000), 'just now');
    assert.equal(ago(now - 45000), '45s ago');
    assert.equal(ago(now - 5 * 60000), '5 min ago');
    assert.equal(ago(now - 3 * 3600000), '3 h ago');
  });

  it('greets by time band, with night from 10 PM to 5 AM', () => {
    assert.equal(greetingFor(3), 'Good night');
    assert.equal(greetingFor(5), 'Good morning');
    assert.equal(greetingFor(11), 'Good morning');
    assert.equal(greetingFor(12), 'Good afternoon');
    assert.equal(greetingFor(17), 'Good evening');
    assert.equal(greetingFor(21), 'Good evening');
    assert.equal(greetingFor(22), 'Good night');
    assert.equal(greetingFor(0), 'Good night');
  });
});
