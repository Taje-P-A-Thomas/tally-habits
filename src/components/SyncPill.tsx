import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text } from 'react-native';
import { ago } from '../lib/dates';
import { useTally } from '../lib/store';
import { colors } from '../lib/theme';

export function SyncPill() {
  const { sync, syncNow } = useTally();
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (sync.status !== 'syncing') return;
    const loop = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => {
      loop.stop();
      spin.setValue(0);
    };
  }, [sync.status]);

  const map = {
    synced: { icon: 'cloud-done', color: colors.accent, text: `Synced ${ago(sync.lastSyncedAt)}` },
    syncing: { icon: 'sync', color: colors.accent2, text: 'Syncing…' },
    pending: { icon: 'cloud-upload', color: colors.warning, text: `${sync.pending} to sync` },
    offline: {
      icon: 'cloud-offline',
      color: colors.textDim,
      text: sync.pending ? `Offline · ${sync.pending} saved on phone` : 'Offline · all saved on phone',
    },
    error: { icon: 'alert-circle', color: colors.danger, text: sync.message || 'Sync failed' },
  } as const;
  const m = map[sync.status];
  return (
    <Pressable onPress={syncNow} style={[styles.pill, { borderColor: m.color + '55' }]} accessibilityLabel="Sync now">
      <Animated.View
        style={
          sync.status === 'syncing'
            ? { transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }
            : undefined
        }
      >
        <Ionicons name={m.icon} size={14} color={m.color} />
      </Animated.View>
      <Text style={[styles.text, { color: m.color }]} numberOfLines={1}>
        {m.text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 1,
    backgroundColor: colors.surface,
    maxWidth: 230,
  },
  text: { fontSize: 12, fontWeight: '700' },
});
