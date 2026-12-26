import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { today } from '../lib/dates';
import { streakOf, useTally } from '../lib/store';
import { colors } from '../lib/theme';
import type { Habit } from '../lib/types';
import { FadeIn } from './Motion';

export function HabitRow({ habit, index = 0 }: { habit: Habit; index?: number }) {
  const { entries, log } = useTally();
  const t = today();
  const value = entries[`${habit.id}:${t}`]?.value || 0;
  const done = value >= habit.target;
  const streak = streakOf(habit, entries);
  const pct = Math.min(1, value / habit.target);

  const onTap = () => {
    if (habit.type === 'check') log(habit, done ? 0 : 1);
    else log(habit, value + 1);
  };

  return (
    <FadeIn index={index}>
      <Pressable
        onPress={() => router.push(`/habit/${habit.id}`)}
        style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}
      >
        <View style={[styles.icon, { backgroundColor: habit.color + '22' }]}>
          <Ionicons name={habit.icon as keyof typeof Ionicons.glyphMap} size={22} color={habit.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, done && { color: colors.textDim }]} numberOfLines={1}>
            {habit.name}
          </Text>
          <View style={styles.meta}>
            {habit.type === 'count' ? (
              <Text style={styles.metaText}>
                {value} / {habit.target} {habit.unit}
              </Text>
            ) : (
              <Text style={styles.metaText}>{done ? 'Done today' : 'Not yet today'}</Text>
            )}
            {streak > 0 ? (
              <View style={styles.streak}>
                <Ionicons name="flame" size={12} color={colors.warning} />
                <Text style={styles.streakText}>{streak}</Text>
              </View>
            ) : null}
          </View>
          {habit.type === 'count' ? (
            <View style={styles.bar}>
              <View style={[styles.barFill, { width: `${pct * 100}%`, backgroundColor: habit.color }]} />
            </View>
          ) : null}
        </View>
        {habit.type === 'count' && value > 0 && !done ? (
          <Pressable
            hitSlop={8}
            onPress={() => log(habit, value - 1)}
            style={styles.minus}
            accessibilityLabel={`Remove one from ${habit.name}`}
          >
            <Ionicons name="remove" size={18} color={colors.textDim} />
          </Pressable>
        ) : null}
        <Pressable
          hitSlop={8}
          onPress={onTap}
          onLongPress={() => habit.type === 'count' && log(habit, 0)}
          accessibilityLabel={habit.type === 'check' ? `Mark ${habit.name}` : `Add one to ${habit.name}`}
          style={[styles.check, { borderColor: habit.color }, done && { backgroundColor: habit.color }]}
        >
          <Ionicons
            name={done ? 'checkmark' : habit.type === 'count' ? 'add' : 'checkmark'}
            size={22}
            color={done ? colors.bg : habit.type === 'count' ? habit.color : colors.textMuted}
          />
        </Pressable>
      </Pressable>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 23,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  icon: { width: 44, height: 44, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 },
  metaText: { color: colors.textDim, fontSize: 13 },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#FBBF2418',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
  },
  streakText: { color: colors.warning, fontSize: 12, fontWeight: '800' },
  bar: { height: 4, borderRadius: 2, backgroundColor: colors.surface2, marginTop: 8, overflow: 'hidden' },
  barFill: { height: 4, borderRadius: 2 },
  minus: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface2,
  },
  check: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
