export type Habit = {
  id: string;
  name: string;
  icon: string; // Ionicons name
  color: string;
  type: 'check' | 'count';
  target: number; // 1 for check habits
  unit: string;
  days: number[]; // 0 = Sunday … 6 = Saturday
  createdAt: number;
  updatedAt: number;
  deleted?: boolean;
};

export type Entry = {
  id: string; // `${habitId}:${date}`
  habitId: string;
  date: string; // YYYY-MM-DD (local)
  value: number;
  updatedAt: number;
};

export type Op = { opId: string; kind: 'habit' | 'entry'; record: Habit | Entry };

export type SyncState = {
  status: 'synced' | 'syncing' | 'pending' | 'offline' | 'error';
  pending: number;
  lastSyncedAt?: number;
  message?: string;
};
