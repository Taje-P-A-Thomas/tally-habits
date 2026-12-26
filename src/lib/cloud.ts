import AsyncStorage from '@react-native-async-storage/async-storage';
import { today } from './dates';
import type { Entry, Habit, Op } from './types';

/**
 * A stand-in for a sync server (think Supabase or a small REST API), kept on the
 * device so the demo works anywhere. It behaves like the real thing: network
 * latency, a version counter for incremental pulls, and last-write-wins on
 * conflicts using each record's updatedAt.
 */
type Row = { record: Habit | Entry; kind: 'habit' | 'entry'; version: number };
type CloudState = { version: number; rows: Record<string, Row> };

const KEY = 'tally:cloud:v1';
const latency = () => new Promise((r) => setTimeout(r, 350 + Math.random() * 450));
const rowKey = (kind: string, id: string) => `${kind}:${id}`;

async function load(): Promise<CloudState> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : { version: 0, rows: {} };
}
async function save(s: CloudState) {
  await AsyncStorage.setItem(KEY, JSON.stringify(s));
}

export const cloud = {
  /** Push local changes. Returns how many were rejected because the server had a newer copy. */
  async push(ops: Op[]): Promise<{ accepted: number; conflicts: number }> {
    await latency();
    const s = await load();
    let accepted = 0;
    let conflicts = 0;
    for (const op of ops) {
      const k = rowKey(op.kind, op.record.id);
      const cur = s.rows[k];
      if (cur && cur.record.updatedAt > op.record.updatedAt) {
        conflicts++;
        continue;
      } // server wins
      s.version += 1;
      s.rows[k] = { record: op.record, kind: op.kind, version: s.version };
      accepted++;
    }
    await save(s);
    return { accepted, conflicts };
  },

  /** Everything that changed after `since`. */
  async pull(since: number): Promise<{ version: number; habits: Habit[]; entries: Entry[] }> {
    await latency();
    const s = await load();
    const changed = Object.values(s.rows).filter((r) => r.version > since);
    return {
      version: s.version,
      habits: changed.filter((r) => r.kind === 'habit').map((r) => r.record as Habit),
      entries: changed.filter((r) => r.kind === 'entry').map((r) => r.record as Entry),
    };
  },

  /** Demo helper: pretend your tablet logged a habit while this phone was away. */
  async simulateOtherDevice(): Promise<string | null> {
    const s = await load();
    const habits = Object.values(s.rows)
      .filter((r) => r.kind === 'habit' && !(r.record as Habit).deleted)
      .map((r) => r.record as Habit);
    if (!habits.length) return null;
    const t = today();
    const pick =
      habits.find(
        (h) =>
          !s.rows[rowKey('entry', `${h.id}:${t}`)] ||
          (s.rows[rowKey('entry', `${h.id}:${t}`)].record as Entry).value < h.target,
      ) || habits[0];
    const entry: Entry = {
      id: `${pick.id}:${t}`,
      habitId: pick.id,
      date: t,
      value: pick.target,
      updatedAt: Date.now(),
    };
    s.version += 1;
    s.rows[rowKey('entry', entry.id)] = { record: entry, kind: 'entry', version: s.version };
    await save(s);
    return pick.name;
  },

  async reset() {
    await AsyncStorage.removeItem(KEY);
  },
};
