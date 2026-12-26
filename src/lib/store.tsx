import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useNetworkState } from 'expo-network';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { cloud } from './cloud';
import { addDays, dayKey, today } from './dates';
import { seed } from './seed';
import type { Entry, Habit, Op, SyncState } from './types';
import { pushWidget } from './widget';

/**
 * Offline-first: every change is written locally first and added to an outbox.
 * The sync engine drains the outbox when there is a connection, then pulls
 * whatever changed on the server since the last cursor.
 */
const LOCAL = 'tally:local:v1';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

type Local = {
  habits: Record<string, Habit>;
  entries: Record<string, Entry>;
  outbox: Op[];
  cursor: number;
  lastSyncedAt?: number;
};

type Store = {
  ready: boolean;
  habits: Habit[];
  entries: Record<string, Entry>;
  sync: SyncState;
  online: boolean;
  simulateOffline: boolean;
  setSimulateOffline: (v: boolean) => void;
  toast: string;
  log: (habit: Habit, value: number, date?: string) => void;
  saveHabit: (h: Partial<Habit> & { name: string }) => string;
  deleteHabit: (id: string) => void;
  syncNow: () => Promise<void>;
  otherDevice: () => Promise<void>;
  reset: () => Promise<void>;
};

const Ctx = createContext<Store | null>(null);

export function TallyProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [local, setLocal] = useState<Local>({ habits: {}, entries: {}, outbox: [], cursor: 0 });
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [toast, setToast] = useState('');
  const net = useNetworkState();
  const online = !simulateOffline && net.isConnected !== false && net.isInternetReachable !== false;
  const ref = useRef(local);
  ref.current = local;
  const syncingRef = useRef(false);

  const say = useCallback((t: string) => {
    setToast(t);
    setTimeout(() => setToast(''), 2600);
  }, []);

  // ---- load (first run: seed local + server so both devices start equal) ----
  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem(LOCAL);
      if (raw) setLocal(JSON.parse(raw));
      else {
        const s = seed();
        const habits = Object.fromEntries(s.habits.map((h) => [h.id, h]));
        const entries = Object.fromEntries(s.entries.map((e) => [e.id, e]));
        await cloud.reset();
        await cloud.push([
          ...s.habits.map((h) => ({ opId: uid(), kind: 'habit' as const, record: h })),
          ...s.entries.map((e) => ({ opId: uid(), kind: 'entry' as const, record: e })),
        ]);
        const { version } = await cloud.pull(Number.MAX_SAFE_INTEGER);
        setLocal({ habits, entries, outbox: [], cursor: version, lastSyncedAt: Date.now() });
      }
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(LOCAL, JSON.stringify(local)).catch(() => {});
  }, [ready, local]);

  // ---- sync engine ----
  const syncNow = useCallback(async () => {
    if (syncingRef.current || !online) return;
    syncingRef.current = true;
    setSyncing(true);
    setError('');
    try {
      const outbox = ref.current.outbox;
      let conflicts = 0;
      if (outbox.length) conflicts = (await cloud.push(outbox)).conflicts;
      const pulled = await cloud.pull(ref.current.cursor);
      let incoming = 0;
      setLocal((cur) => {
        const habits = { ...cur.habits };
        const entries = { ...cur.entries };
        for (const h of pulled.habits)
          if (!habits[h.id] || habits[h.id].updatedAt < h.updatedAt) {
            habits[h.id] = h;
            incoming++;
          }
        for (const e of pulled.entries)
          if (!entries[e.id] || entries[e.id].updatedAt < e.updatedAt) {
            entries[e.id] = e;
            incoming++;
          }
        const sent = new Set(outbox.map((o) => o.opId));
        return {
          habits,
          entries,
          outbox: cur.outbox.filter((o) => !sent.has(o.opId)),
          cursor: pulled.version,
          lastSyncedAt: Date.now(),
        };
      });
      if (incoming) say(`Synced ${incoming} change${incoming > 1 ? 's' : ''} from your other device`);
      else if (conflicts) say(`${conflicts} newer edit${conflicts > 1 ? 's' : ''} kept from your other device`);
    } catch {
      setError('Sync failed, will retry');
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  }, [online, say]);

  // sync when we come online, when there is something to send, and every 30 s
  useEffect(() => {
    if (ready && online) syncNow();
  }, [ready, online]);
  useEffect(() => {
    if (!ready || !online || !local.outbox.length) return;
    const t = setTimeout(syncNow, 800); // batch quick taps into one push
    return () => clearTimeout(t);
  }, [ready, online, local.outbox.length, syncNow]);
  useEffect(() => {
    if (!ready) return;
    const t = setInterval(() => {
      if (online) syncNow();
    }, 30000);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active' && online) syncNow();
    });
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, [ready, online, syncNow]);

  // ---- derived ----
  const habits = useMemo(
    () =>
      Object.values(local.habits)
        .filter((h) => !h.deleted)
        .sort((a, b) => a.createdAt - b.createdAt),
    [local.habits],
  );

  // keep the home-screen widget current
  useEffect(() => {
    if (!ready) return;
    const t = today();
    const dow = new Date().getDay();
    const due = habits.filter((h) => h.days.includes(dow));
    const done = due.filter((h) => (local.entries[`${h.id}:${t}`]?.value || 0) >= h.target).length;
    const best = Math.max(0, ...habits.map((h) => streakOf(h, local.entries)));
    pushWidget({
      done,
      total: due.length,
      streak: best,
      next: due.find((h) => (local.entries[`${h.id}:${t}`]?.value || 0) < h.target)?.name || 'All done for today',
    });
  }, [ready, habits, local.entries]);

  // ---- actions (local first, then outbox) ----
  const log = useCallback((habit: Habit, value: number, date = today()) => {
    const v = Math.max(0, Math.min(habit.type === 'count' ? habit.target * 3 : 1, value));
    const entry: Entry = { id: `${habit.id}:${date}`, habitId: habit.id, date, value: v, updatedAt: Date.now() };
    const prev = ref.current.entries[entry.id]?.value || 0;
    if (prev < habit.target && v >= habit.target)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    else Haptics.selectionAsync().catch(() => {});
    setLocal((cur) => ({
      ...cur,
      entries: { ...cur.entries, [entry.id]: entry },
      outbox: [...cur.outbox.filter((o) => o.record.id !== entry.id), { opId: uid(), kind: 'entry', record: entry }],
    }));
  }, []);

  const saveHabit = useCallback((h: Partial<Habit> & { name: string }) => {
    const now = Date.now();
    const existing = h.id ? ref.current.habits[h.id] : undefined;
    const habit: Habit = {
      id: existing?.id || 'h-' + uid(),
      icon: 'star',
      color: '#38BDF8',
      type: 'check',
      target: 1,
      unit: '',
      days: [0, 1, 2, 3, 4, 5, 6],
      createdAt: now,
      ...existing,
      ...h,
      updatedAt: now,
    } as Habit;
    if (habit.type === 'check') {
      habit.target = 1;
      habit.unit = '';
    }
    setLocal((cur) => ({
      ...cur,
      habits: { ...cur.habits, [habit.id]: habit },
      outbox: [...cur.outbox, { opId: uid(), kind: 'habit', record: habit }],
    }));
    return habit.id;
  }, []);

  const deleteHabit = useCallback((id: string) => {
    const h = ref.current.habits[id];
    if (!h) return;
    const tomb = { ...h, deleted: true, updatedAt: Date.now() };
    setLocal((cur) => ({
      ...cur,
      habits: { ...cur.habits, [id]: tomb },
      outbox: [...cur.outbox, { opId: uid(), kind: 'habit', record: tomb }],
    }));
  }, []);

  const otherDevice = useCallback(async () => {
    const name = await cloud.simulateOtherDevice();
    say(
      name
        ? `Your tablet logged "${name}". ${online ? 'Syncing…' : 'It will arrive when you are back online.'}`
        : 'Nothing to change',
    );
    if (online) setTimeout(syncNow, 300);
  }, [online, syncNow, say]);

  const reset = useCallback(async () => {
    await AsyncStorage.removeItem(LOCAL);
    await cloud.reset();
    setReady(false);
    const s = seed();
    await cloud.push([
      ...s.habits.map((h) => ({ opId: uid(), kind: 'habit' as const, record: h })),
      ...s.entries.map((e) => ({ opId: uid(), kind: 'entry' as const, record: e })),
    ]);
    const { version } = await cloud.pull(Number.MAX_SAFE_INTEGER);
    setLocal({
      habits: Object.fromEntries(s.habits.map((h) => [h.id, h])),
      entries: Object.fromEntries(s.entries.map((e) => [e.id, e])),
      outbox: [],
      cursor: version,
      lastSyncedAt: Date.now(),
    });
    setReady(true);
  }, []);

  const sync: SyncState = {
    status: !online ? 'offline' : syncing ? 'syncing' : error ? 'error' : local.outbox.length ? 'pending' : 'synced',
    pending: local.outbox.length,
    lastSyncedAt: local.lastSyncedAt,
    message: error || undefined,
  };

  const value: Store = {
    ready,
    habits,
    entries: local.entries,
    sync,
    online,
    simulateOffline,
    setSimulateOffline,
    toast,
    log,
    saveHabit,
    deleteHabit,
    syncNow,
    otherDevice,
    reset,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTally() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTally outside provider');
  return v;
}

/** Consecutive scheduled days completed, counting back from today (today may still be open). */
export function streakOf(h: Habit, entries: Record<string, Entry>) {
  let d = new Date();
  let streak = 0;
  const doneOn = (date: Date) => (entries[`${h.id}:${dayKey(date)}`]?.value || 0) >= h.target;
  if (h.days.includes(d.getDay()) && !doneOn(d)) d = addDays(d, -1); // today not finished yet: start from yesterday
  for (let i = 0; i < 400; i++) {
    if (d.getTime() < h.createdAt - 86400000) break;
    if (h.days.includes(d.getDay())) {
      if (doneOn(d)) streak++;
      else break;
    }
    d = addDays(d, -1);
  }
  return streak;
}

export function bestStreak(h: Habit, entries: Record<string, Entry>) {
  let best = 0;
  let run = 0;
  let d = new Date(h.createdAt);
  const end = new Date();
  while (d <= end) {
    if (h.days.includes(d.getDay())) {
      if ((entries[`${h.id}:${dayKey(d)}`]?.value || 0) >= h.target) {
        run++;
        best = Math.max(best, run);
      } else if (dayKey(d) !== today()) run = 0;
    }
    d = addDays(d, 1);
  }
  return best;
}

export function completionRate(h: Habit, entries: Record<string, Entry>, days = 30) {
  let due = 0;
  let done = 0;
  for (let i = 1; i <= days; i++) {
    const d = addDays(new Date(), -i);
    if (d.getTime() < h.createdAt || !h.days.includes(d.getDay())) continue;
    due++;
    if ((entries[`${h.id}:${dayKey(d)}`]?.value || 0) >= h.target) done++;
  }
  return due ? done / due : 0;
}
