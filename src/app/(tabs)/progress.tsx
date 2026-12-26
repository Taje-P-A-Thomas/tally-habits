import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Heatmap } from '../../components/Heatmap';
import { addDays, dayKey, weekdayShort } from '../../lib/dates';
import { bestStreak, completionRate, streakOf, useTally } from '../../lib/store';
import { colors } from '../../lib/theme';

export default function Progress() {
  const insets = useSafeAreaInsets();
  const { habits, entries } = useTally();

  const dayScore = (key: string, d: Date) => {
    const due = habits.filter((h) => h.days.includes(d.getDay()) && d.getTime() >= h.createdAt - 86400000);
    if (!due.length) return null;
    const done = due.filter((h) => (entries[`${h.id}:${key}`]?.value || 0) >= h.target).length;
    return done / due.length;
  };

  const last7 = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 6));
  const weekScores = last7.map((d) => dayScore(dayKey(d), d) ?? 0);
  const weekAvg = weekScores.reduce((a, b) => a + b, 0) / 7;
  const prev7 = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 13));
  const prevAvg = prev7.map((d) => dayScore(dayKey(d), d) ?? 0).reduce((a, b) => a + b, 0) / 7;
  const diff = Math.round((weekAvg - prevAvg) * 100);
  const perfectDays = Array.from({ length: 30 }, (_, i) => addDays(new Date(), -i - 1)).filter(
    (d) => dayScore(dayKey(d), d) === 1,
  ).length;

  const ranked = [...habits].sort((a, b) => completionRate(b, entries) - completionRate(a, entries));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 18, paddingBottom: 120 }}
    >
      <Text style={styles.title}>Progress</Text>

      <View style={styles.cards}>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>This week</Text>
          <Text style={styles.cardValue}>{Math.round(weekAvg * 100)}%</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons
              name={diff >= 0 ? 'trending-up' : 'trending-down'}
              size={14}
              color={diff >= 0 ? colors.accent : colors.danger}
            />
            <Text style={{ color: diff >= 0 ? colors.accent : colors.danger, fontSize: 12, fontWeight: '700' }}>
              {diff >= 0 ? '+' : ''}
              {diff} pts vs last week
            </Text>
          </View>
        </View>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Perfect days</Text>
          <Text style={styles.cardValue}>{perfectDays}</Text>
          <Text style={{ color: colors.textDim, fontSize: 12 }}>in the last 30 days</Text>
        </View>
      </View>

      <Text style={styles.section}>Last 7 days</Text>
      <View
        style={[
          styles.panel,
          { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 170 },
        ]}
      >
        {last7.map((d, i) => (
          <View key={i} style={{ alignItems: 'center', flex: 1, gap: 6 }}>
            <Text style={styles.barPct}>{Math.round(weekScores[i] * 100)}</Text>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  {
                    height: `${Math.max(4, weekScores[i] * 100)}%`,
                    backgroundColor: weekScores[i] === 1 ? colors.accent : colors.accent2,
                  },
                ]}
              />
            </View>
            <Text style={[styles.barLabel, i === 6 && { color: colors.text }]}>{weekdayShort[d.getDay()]}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.section}>All habits, 14 weeks</Text>
      <View style={styles.panel}>
        <Heatmap weeks={13} level={dayScore} />
        <View style={styles.legend}>
          <Text style={styles.legendText}>Less</Text>
          {[0, 0.3, 0.6, 1].map((v) => (
            <View
              key={v}
              style={{
                width: 12,
                height: 12,
                borderRadius: 3,
                backgroundColor: v === 0 ? colors.surface2 : colors.accent,
                opacity: v && v < 1 ? 0.35 + v * 0.5 : 1,
              }}
            />
          ))}
          <Text style={styles.legendText}>More</Text>
        </View>
      </View>

      <Text style={styles.section}>Habits, last 30 days</Text>
      <View style={{ gap: 10 }}>
        {ranked.map((h) => {
          const r = completionRate(h, entries);
          return (
            <Pressable key={h.id} onPress={() => router.push(`/habit/${h.id}`)} style={styles.rank}>
              <Ionicons name={h.icon as keyof typeof Ionicons.glyphMap} size={20} color={h.color} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={styles.rankName}>{h.name}</Text>
                  <Text style={styles.rankPct}>{Math.round(r * 100)}%</Text>
                </View>
                <View style={styles.rankTrack}>
                  <View style={[styles.rankFill, { width: `${r * 100}%`, backgroundColor: h.color }]} />
                </View>
                <Text style={styles.rankMeta}>
                  Streak {streakOf(h, entries)} · best {bestStreak(h, entries)}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: 28, fontWeight: '800', marginBottom: 16 },
  cards: { flexDirection: 'row', gap: 10 },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 23,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  cardLabel: { color: colors.textDim, fontSize: 12, fontWeight: '700' },
  cardValue: { color: colors.text, fontSize: 30, fontWeight: '800' },
  section: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 26, marginBottom: 10 },
  panel: { backgroundColor: colors.surface, borderRadius: 23, padding: 14, borderWidth: 1, borderColor: colors.border },
  barPct: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },
  barTrack: {
    width: 22,
    height: 100,
    borderRadius: 8,
    backgroundColor: colors.surface2,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: { width: '100%', borderRadius: 8 },
  barLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 10 },
  legendText: { color: colors.textMuted, fontSize: 11 },
  rank: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 21,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rankName: { color: colors.text, fontWeight: '700' },
  rankPct: { color: colors.text, fontWeight: '800' },
  rankTrack: { height: 6, borderRadius: 3, backgroundColor: colors.surface2, marginTop: 6, overflow: 'hidden' },
  rankFill: { height: 6, borderRadius: 3 },
  rankMeta: { color: colors.textMuted, fontSize: 11, marginTop: 5 },
});
