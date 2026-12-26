import { Ionicons } from '@expo/vector-icons';
import { goBack } from '../../lib/nav';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Heatmap } from '../../components/Heatmap';
import { addDays, dayKey, weekdayShort } from '../../lib/dates';
import { bestStreak, completionRate, streakOf, useTally } from '../../lib/store';
import { colors } from '../../lib/theme';

export default function HabitDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { habits, entries, log, deleteHabit } = useTally();
  const habit = habits.find((h) => h.id === id);

  if (!habit) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <Text style={{ color: colors.textDim }}>This habit was removed.</Text>
        <Pressable
          onPress={() => goBack()}
          accessibilityRole="button"
          style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }}
        >
          <Text style={{ color: colors.accent, fontWeight: '700' }}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const streak = streakOf(habit, entries);
  const best = bestStreak(habit, entries);
  const rate = completionRate(habit, entries, 30);
  const total = Object.values(entries).filter((e) => e.habitId === habit.id && e.value >= habit.target).length;

  // last 7 days, editable (offline edits sync later)
  const week = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 6));

  const confirmDelete = () => {
    const go = () => {
      deleteHabit(habit.id);
      goBack();
    };
    if (Platform.OS === 'web') {
      if (window.confirm(`Delete "${habit.name}"? Its history goes too.`)) go();
      return;
    }
    Alert.alert('Delete habit?', `"${habit.name}" and its history will be removed on all your devices.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: go },
    ]);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 18, paddingBottom: 60 }}
    >
      <View style={styles.top}>
        <Pressable onPress={() => goBack()} style={styles.iconBtn} accessibilityLabel="Back">
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <Pressable
          onPress={() => router.push({ pathname: '/edit', params: { id: habit.id } })}
          style={styles.iconBtn}
          accessibilityLabel="Edit habit"
        >
          <Ionicons name="create-outline" size={20} color={colors.text} />
        </Pressable>
      </View>

      <View style={{ alignItems: 'center', marginTop: 4 }}>
        <View style={[styles.bigIcon, { backgroundColor: habit.color + '22' }]}>
          <Ionicons name={habit.icon as keyof typeof Ionicons.glyphMap} size={36} color={habit.color} />
        </View>
        <Text style={styles.name}>{habit.name}</Text>
        <Text style={styles.sub}>
          {habit.type === 'count' ? `${habit.target} ${habit.unit} a day` : 'Once a day'} ·{' '}
          {habit.days.length === 7
            ? 'every day'
            : habit.days.map((d) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]).join(', ')}
        </Text>
      </View>

      <View style={styles.stats}>
        <Stat icon="flame" color={colors.warning} label="Current streak" value={`${streak}`} />
        <Stat icon="trophy" color={colors.accent2} label="Best streak" value={`${best}`} />
        <Stat icon="pie-chart" color={habit.color} label="Last 30 days" value={`${Math.round(rate * 100)}%`} />
        <Stat icon="checkmark-done" color={colors.accent} label="Times done" value={`${total}`} />
      </View>

      <Text style={styles.section}>This week</Text>
      <View style={styles.week}>
        {week.map((d) => {
          const key = dayKey(d);
          const v = entries[`${habit.id}:${key}`]?.value || 0;
          const scheduled = habit.days.includes(d.getDay());
          const done = v >= habit.target;
          return (
            <Pressable
              key={key}
              onPress={() =>
                habit.type === 'check' ? log(habit, done ? 0 : 1, key) : log(habit, done ? 0 : habit.target, key)
              }
              style={styles.day}
              accessibilityLabel={`${key} ${done ? 'done' : 'not done'}`}
            >
              <Text style={styles.dayLabel}>{weekdayShort[d.getDay()]}</Text>
              <View
                style={[
                  styles.dayDot,
                  { borderColor: scheduled ? habit.color : colors.border },
                  done && { backgroundColor: habit.color },
                ]}
              >
                {done ? (
                  <Ionicons name="checkmark" size={16} color={colors.bg} />
                ) : (
                  <Text style={styles.dayNum}>{d.getDate()}</Text>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.hint}>Missed a log? Tap a day to fix it. It works offline too.</Text>

      <Text style={styles.section}>Last 12 weeks</Text>
      <View style={styles.card}>
        <Heatmap
          weeks={12}
          color={habit.color}

          level={(key, d) => {
            if (d.getTime() < habit.createdAt - 86400000 || !habit.days.includes(d.getDay())) return null;
            return Math.min(1, (entries[`${habit.id}:${key}`]?.value || 0) / habit.target);
          }}
        />
      </View>

      <Pressable onPress={confirmDelete} style={styles.delete}>
        <Ionicons name="trash-outline" size={18} color={colors.danger} />
        <Text style={{ color: colors.danger, fontWeight: '700' }}>Delete habit</Text>
      </Pressable>
    </ScrollView>
  );
}

function Stat({
  icon,
  color,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between' },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  bigIcon: { width: 76, height: 76, borderRadius: 31, alignItems: 'center', justifyContent: 'center' },
  name: { color: colors.text, fontSize: 26, fontWeight: '800', marginTop: 12 },
  sub: { color: colors.textDim, fontSize: 13, marginTop: 4, textAlign: 'center' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 22 },
  stat: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: 23,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  statValue: { color: colors.text, fontSize: 24, fontWeight: '800' },
  statLabel: { color: colors.textDim, fontSize: 12, fontWeight: '600' },
  section: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 26, marginBottom: 10 },
  week: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 23,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  day: { alignItems: 'center', gap: 6 },
  dayLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },
  dayDot: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  dayNum: { color: colors.textDim, fontSize: 12, fontWeight: '700' },
  hint: { color: colors.textMuted, fontSize: 12, marginTop: 8 },
  card: { backgroundColor: colors.surface, borderRadius: 23, padding: 12, borderWidth: 1, borderColor: colors.border },
  delete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 30,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F8717140',
  },
});
