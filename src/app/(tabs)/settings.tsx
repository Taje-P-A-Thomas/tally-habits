import { Ionicons } from '@expo/vector-icons';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SyncPill } from '../../components/SyncPill';
import { ago } from '../../lib/dates';
import { useTally } from '../../lib/store';
import { colors } from '../../lib/theme';

export default function SyncScreen() {
  const insets = useSafeAreaInsets();
  const { sync, online, simulateOffline, setSimulateOffline, syncNow, otherDevice, reset } = useTally();

  const confirmReset = () => {
    const go = () => {
      reset();
    };
    if (Platform.OS === 'web') {
      if (window.confirm('Reset the demo? Your changes go and the sample habits come back.')) go();
      return;
    }
    Alert.alert('Reset demo data?', 'Your changes go and the sample habits come back.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: go },
    ]);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 18, paddingBottom: 120 }}
    >
      <Text style={styles.title}>Sync</Text>

      <View style={styles.status}>
        <Ionicons
          name={online ? 'cloud-done' : 'cloud-offline'}
          size={40}
          color={online ? colors.accent : colors.textDim}
        />
        <Text style={styles.statusTitle}>{online ? 'Online' : 'Offline'}</Text>
        <Text style={styles.statusSub}>
          {sync.pending
            ? `${sync.pending} change${sync.pending === 1 ? '' : 's'} waiting to upload`
            : 'Phone and cloud match'}{' '}
          · last sync {ago(sync.lastSyncedAt)}
        </Text>
        <View style={{ marginTop: 10 }}>
          <SyncPill />
        </View>
        <Pressable onPress={syncNow} disabled={!online} style={[styles.primary, !online && { opacity: 0.4 }]}>
          <Ionicons name="sync" size={18} color={colors.bg} />
          <Text style={styles.primaryText}>Sync now</Text>
        </Pressable>
      </View>

      <Text style={styles.section}>Try it</Text>
      <View style={styles.group}>
        <View style={styles.item}>
          <Ionicons name="airplane" size={20} color={colors.warning} />
          <View style={{ flex: 1 }}>
            <Text style={styles.itemTitle}>Airplane mode (demo)</Text>
            <Text style={styles.itemSub}>
              Cuts the app off from the cloud. Keep logging, then switch it off to watch the changes upload.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Simulate being offline"
            value={simulateOffline}
            onValueChange={setSimulateOffline}
            trackColor={{ true: colors.warning, false: colors.surface2 }}
            thumbColor={colors.text}
            {...({ activeThumbColor: colors.text } as object)}
          />
        </View>
        <View style={styles.sep} />
        <Pressable onPress={otherDevice} style={styles.item}>
          <Ionicons name="tablet-portrait" size={20} color={colors.accent2} />
          <View style={{ flex: 1 }}>
            <Text style={styles.itemTitle}>Log from another device</Text>
            <Text style={styles.itemSub}>
              Pretends your tablet ticked off a habit, so you can see it arrive here on the next sync.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>
      </View>

      <Text style={styles.section}>How sync works</Text>
      <View style={[styles.group, { padding: 16, gap: 12 }]}>
        <Step n="1" text="Every tap is saved on the phone straight away and added to an outbox." />
        <Step n="2" text="When there is a connection, the outbox uploads in one batch." />
        <Step n="3" text="Then Tally downloads anything changed on your other devices since the last sync." />
        <Step n="4" text="If the same day was edited in two places, the newest edit wins." />
      </View>

      <Text style={styles.section}>Home-screen widget</Text>
      <View style={[styles.group, { padding: 16, flexDirection: 'row', gap: 14, alignItems: 'center' }]}>
        <View style={styles.widgetMock}>
          <Text style={{ color: colors.accent, fontSize: 11, fontWeight: '800' }}>TALLY</Text>
          <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800' }}>3/5</Text>
          <Text style={{ color: colors.textDim, fontSize: 11 }}>🔥 9 days</Text>
        </View>
        <Text style={[styles.itemSub, { flex: 1 }]}>
          Install the app, then add the Tally widget from your home screen (long-press, Widgets). It shows today's
          progress and your best streak, and updates as you log. Widgets need the installed app, not Expo Go or the web.
        </Text>
      </View>

      <Pressable onPress={confirmReset} style={styles.reset}>
        <Ionicons name="refresh" size={18} color={colors.danger} />
        <Text style={{ color: colors.danger, fontWeight: '700' }}>Reset demo data</Text>
      </Pressable>
      <Text style={styles.footer}>
        Tally is a portfolio concept app. The cloud here is a mock server stored on your device, so no account is
        needed.
      </Text>
    </ScrollView>
  );
}

function Step({ n, text }: { n: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={styles.stepNum}>
        <Text style={{ color: colors.bg, fontWeight: '800', fontSize: 12 }}>{n}</Text>
      </View>
      <Text style={[styles.itemSub, { flex: 1, fontSize: 13 }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: 28, fontWeight: '800', marginBottom: 16 },
  status: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 31,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusTitle: { color: colors.text, fontSize: 22, fontWeight: '800', marginTop: 8 },
  statusSub: { color: colors.textDim, fontSize: 13, marginTop: 4, textAlign: 'center' },
  primary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 16,
  },
  primaryText: { color: colors.bg, fontWeight: '800', fontSize: 15 },
  section: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 26, marginBottom: 10 },
  group: { backgroundColor: colors.surface, borderRadius: 23, borderWidth: 1, borderColor: colors.border },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  itemTitle: { color: colors.text, fontWeight: '700', fontSize: 15 },
  itemSub: { color: colors.textDim, fontSize: 12, lineHeight: 17, marginTop: 2 },
  sep: { height: 1, backgroundColor: colors.border, marginLeft: 48 },
  stepNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  widgetMock: {
    width: 86,
    height: 86,
    borderRadius: 26,
    backgroundColor: colors.surface2,
    padding: 10,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
  },
  reset: {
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
  footer: { color: colors.textMuted, fontSize: 11, textAlign: 'center', marginTop: 16, lineHeight: 16 },
});
