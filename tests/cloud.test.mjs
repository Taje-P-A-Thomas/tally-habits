import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cloud } from '../src/lib/cloud.ts';
import { today } from '../src/lib/dates.ts';

const habit = (over = {}) => ({
  id: 'h-1',
  name: 'Read',
  icon: 'book',
  color: '#A78BFA',
  type: 'check',
  target: 1,
  unit: '',
  days: [0, 1, 2, 3, 4, 5, 6],
  createdAt: 1,
  updatedAt: 10,
  ...over,
});

describe('cloud sync stand-in', () => {
  beforeEach(() => {
    AsyncStorage.__reset();
    mock.method(Math, 'random', () => 0); // shortest simulated latency
  });
  afterEach(() => mock.restoreAll());

  it('accepts new records and returns them on pull with a version cursor', async () => {
    const res = await cloud.push([{ opId: 'a', kind: 'habit', record: habit() }]);
    assert.deepEqual(res, { accepted: 1, conflicts: 0 });
    const all = await cloud.pull(0);
    assert.equal(all.version, 1);
    assert.deepEqual(
      all.habits.map((h) => h.id),
      ['h-1'],
    );
    assert.deepEqual(all.entries, []);
    const none = await cloud.pull(all.version);
    assert.deepEqual(none.habits, []);
  });

  it('keeps the newer copy on conflicts (last write wins)', async () => {
    await cloud.push([{ opId: 'a', kind: 'habit', record: habit({ name: 'Newer', updatedAt: 50 }) }]);
    const res = await cloud.push([{ opId: 'b', kind: 'habit', record: habit({ name: 'Older', updatedAt: 20 }) }]);
    assert.deepEqual(res, { accepted: 0, conflicts: 1 });
    const { habits } = await cloud.pull(0);
    assert.equal(habits[0].name, 'Newer');
  });

  it('simulates another device logging a habit today', async () => {
    assert.equal(await cloud.simulateOtherDevice(), null);
    await cloud.push([{ opId: 'a', kind: 'habit', record: habit() }]);
    assert.equal(await cloud.simulateOtherDevice(), 'Read');
    const { entries } = await cloud.pull(1);
    assert.equal(entries.length, 1);
    assert.equal(entries[0].id, `h-1:${today()}`);
    assert.equal(entries[0].value, 1);
  });

  it('skips deleted habits and resets cleanly', async () => {
    await cloud.push([{ opId: 'a', kind: 'habit', record: habit({ deleted: true }) }]);
    assert.equal(await cloud.simulateOtherDevice(), null);
    await cloud.reset();
    assert.equal((await cloud.pull(0)).version, 0);
  });
});
