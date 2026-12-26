import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HabitRow } from '../../components/HabitRow';
import { Ring } from '../../components/Ring';
import { SyncPill } from '../../components/SyncPill';
import { greetingFor, today, weekdayName } from '../../lib/dates';
import { streakOf, useTally } from '../../lib/store';
import { colors } from '../../lib/theme';
import { Image as RNImage } from 'react-native';

export default function Today() {
  const insets = useSafeAreaInsets();
  const { habits, entries } = useTally();
  const now = new Date();
  const dow = now.getDay();
  const t = today();
  const due = habits.filter((h) => h.days.includes(dow));
  const rest = habits.filter((h) => !h.days.includes(dow));
  const done = due.filter((h) => (entries[`${h.id}:${t}`]?.value || 0) >= h.target).length;
  const best = Math.max(0, ...habits.map((h) => streakOf(h, entries)));
  const hour = now.getHours();
  const greet = greetingFor(hour);
  const pct = due.length ? done / due.length : 0;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 18, paddingBottom: 120 }}
    >
      <View style={styles.header}>
        <RNImage
          source={require('../../../assets/logo.png')}
          style={{ width: 30, height: 30, borderRadius: 9, marginRight: 10 }}
          accessibilityLabel="Tally logo"
        />
        <Text style={[styles.date, { flex: 1 }]} numberOfLines={1}>
          {weekdayName[dow]}, {now.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}
        </Text>
        <SyncPill />
      </View>
      <Text style={styles.title}>{greet}</Text>

      <View style={styles.hero}>
        <Ring value={pct} size={128} stroke={13}>
          <Text style={styles.ringBig}>
            {done}/{due.length}
          </Text>
          <Text style={styles.ringSmall}>today</Text>
        </Ring>
        <View style={{ flex: 1, gap: 12 }}>
          <View>
            <Text style={styles.heroLabel}>Best active streak</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="flame" size={22} color={colors.warning} />
              <Text style={styles.heroValue}>
                {best} {best === 1 ? 'day' : 'days'}
              </Text>
            </View>
          </View>
          <Text style={styles.heroHint}>
            {due.length === 0
              ? 'Nothing scheduled today. Enjoy the rest.'
              : done === due.length
                ? 'Everything done. Nice work.'
                : `${due.length - done} left. Tap the circle to log one.`}
          </Text>
        </View>
      </View>

      <View style={styles.sectionRow}>
        <Text style={styles.section}>Today</Text>
        <Pressable onPress={() => router.push('/edit')} style={styles.add} accessibilityLabel="New habit">
          <Ionicons name="add" size={18} color={colors.bg} />
          <Text style={styles.addText}>New habit</Text>
        </Pressable>
      </View>
      <View style={{ gap: 10 }}>
        {due.map((h, i) => (
          <HabitRow index={i} key={h.id} habit={h} />
        ))}
        {due.length === 0 ? <Text style={styles.empty}>No habits scheduled for today.</Text> : null}
      </View>

      {rest.length ? (
        <>
          <Text style={[styles.section, { marginTop: 26, marginBottom: 10 }]}>Not today</Text>
          <View style={{ gap: 10, opacity: 0.85 }}>
            {rest.map((h, i) => (
              <HabitRow index={i} key={h.id} habit={h} />
            ))}
          </View>
        </>
      ) : null}

      <View style={styles.offlineNote}>
        <Ionicons name="phone-portrait-outline" size={16} color={colors.textDim} />
        <Text style={styles.offlineText}>
          Everything saves on your phone first, so Tally works with no signal. It syncs the moment you are back online.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  date: { color: colors.textDim, fontSize: 13, fontWeight: '600' },
  title: { color: colors.text, fontSize: 30, fontWeight: '800', marginTop: 6, marginBottom: 18 },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    backgroundColor: colors.surface,
    borderRadius: 31,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  ringBig: { color: colors.text, fontSize: 28, fontWeight: '800' },
  ringSmall: { color: colors.textDim, fontSize: 12, fontWeight: '600' },
  heroLabel: { color: colors.textDim, fontSize: 12, fontWeight: '600', marginBottom: 2 },
  heroValue: { color: colors.text, fontSize: 22, fontWeight: '800' },
  heroHint: { color: colors.textDim, fontSize: 13, lineHeight: 18 },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 26,
    marginBottom: 10,
  },
  section: { color: colors.text, fontSize: 18, fontWeight: '800' },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accent,
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: 18,
  },
  addText: { color: colors.bg, fontWeight: '800', fontSize: 13 },
  empty: { color: colors.textDim, textAlign: 'center', paddingVertical: 20 },
  offlineNote: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 28,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  offlineText: { flex: 1, color: colors.textDim, fontSize: 12, lineHeight: 17 },
});
