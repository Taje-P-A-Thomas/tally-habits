import { Ionicons } from '@expo/vector-icons';
import { goBack } from '../lib/nav';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTally } from '../lib/store';
import { colors, habitColors, habitIcons } from '../lib/theme';

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function EditHabit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const insets = useSafeAreaInsets();
  const { habits, saveHabit } = useTally();
  const existing = habits.find((h) => h.id === id);

  const [name, setName] = useState(existing?.name || '');
  const [icon, setIcon] = useState(existing?.icon || 'star');
  const [color, setColor] = useState(existing?.color || habitColors[0]);
  const [type, setType] = useState<'check' | 'count'>(existing?.type || 'check');
  const [target, setTarget] = useState(String(existing && existing.type === 'count' ? existing.target : 5));
  const [unit, setUnit] = useState(existing?.unit || 'times');
  const [days, setDays] = useState<number[]>(existing?.days || [0, 1, 2, 3, 4, 5, 6]);

  const n = Math.max(1, Math.min(99, parseInt(target, 10) || 0));
  const valid = name.trim().length > 0 && days.length > 0;

  const save = () => {
    if (!valid) return;
    saveHabit({
      id: existing?.id,
      name: name.trim(),
      icon,
      color,
      type,
      target: type === 'count' ? n : 1,
      unit: type === 'count' ? unit.trim() || 'times' : '',
      days: [...days].sort(),
    });
    goBack();
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.top, { paddingTop: Platform.OS === 'ios' ? 16 : insets.top + 12 }]}>
        <Pressable
          style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
          onPress={() => goBack()}
        >
          <Text style={styles.cancel}>Cancel</Text>
        </Pressable>
        <Text style={styles.title}>{existing ? 'Edit habit' : 'New habit'}</Text>
        <Pressable
          style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
          onPress={save}
          disabled={!valid}
        >
          <Text style={[styles.save, !valid && { opacity: 0.4 }]}>Save</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <View style={[styles.preview, { borderColor: color + '55' }]}>
          <View style={[styles.previewIcon, { backgroundColor: color + '22' }]}>
            <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={28} color={color} />
          </View>
          <TextInput
            accessibilityLabel="Habit name"
            value={name}
            onChangeText={setName}
            placeholder="Habit name, like Stretch"
            placeholderTextColor={colors.textMuted}
            style={[styles.nameInput, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]}
            autoFocus={!existing}
            maxLength={40}
            returnKeyType="done"
          />
        </View>

        <Text style={styles.label}>Type</Text>
        <View style={styles.segment}>
          {(['check', 'count'] as const).map((t) => (
            <Pressable
              key={t}
              onPress={() => setType(t)}
              style={[styles.segBtn, type === t && { backgroundColor: colors.surface2 }]}
            >
              <Ionicons
                name={t === 'check' ? 'checkmark-circle-outline' : 'add-circle-outline'}
                size={18}
                color={type === t ? colors.text : colors.textDim}
              />
              <Text style={[styles.segText, type === t && { color: colors.text }]}>
                {t === 'check' ? 'Yes or no' : 'Count up'}
              </Text>
            </Pressable>
          ))}
        </View>

        {type === 'count' ? (
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.smallLabel}>Daily goal</Text>
              <View style={styles.stepper}>
                <Pressable
                  onPress={() => setTarget(String(Math.max(1, n - 1)))}
                  style={styles.stepBtn}
                  accessibilityLabel="Lower the daily target"
                >
                  <Ionicons name="remove" size={18} color={colors.text} />
                </Pressable>
                <TextInput
                  accessibilityLabel="Daily target"
                  value={target}
                  onChangeText={(v) => setTarget(v.replace(/[^0-9]/g, ''))}
                  keyboardType="number-pad"
                  style={[styles.stepInput, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]}
                  maxLength={2}
                />
                <Pressable
                  onPress={() => setTarget(String(Math.min(99, n + 1)))}
                  style={styles.stepBtn}
                  accessibilityLabel="Raise the daily target"
                >
                  <Ionicons name="add" size={18} color={colors.text} />
                </Pressable>
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.smallLabel}>Unit</Text>
              <TextInput
                accessibilityLabel="Unit, like glasses"
                value={unit}
                onChangeText={setUnit}
                placeholder="glasses"
                placeholderTextColor={colors.textMuted}
                style={[styles.unit, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]}
                maxLength={14}
              />
            </View>
          </View>
        ) : null}

        <Text style={styles.label}>Days</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {DAYS.map((d, i) => {
            const on = days.includes(i);
            return (
              <Pressable
                key={i}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i]}
                onPress={() => setDays(on ? days.filter((x) => x !== i) : [...days, i])}
                style={[styles.dayBtn, on && { backgroundColor: color, borderColor: color }]}
              >
                <Text style={[styles.dayText, on && { color: colors.bg }]}>{d}</Text>
              </Pressable>
            );
          })}
        </View>
        {days.length === 0 ? <Text style={styles.warn}>Pick at least one day.</Text> : null}

        <Text style={styles.label}>Colour</Text>
        <View style={styles.grid}>
          {habitColors.map((c) => (
            <Pressable
              key={c}
              accessibilityRole="radio"
              accessibilityState={{ selected: color === c }}
              accessibilityLabel={`Colour ${c}`}
              onPress={() => setColor(c)}
              style={[styles.swatch, { backgroundColor: c }, color === c && styles.swatchOn]}
            >
              {color === c ? <Ionicons name="checkmark" size={18} color={colors.bg} /> : null}
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Icon</Text>
        <View style={styles.grid}>
          {habitIcons.map((ic) => (
            <Pressable
              key={ic}
              onPress={() => setIcon(ic)}
              style={[styles.iconPick, icon === ic && { backgroundColor: color + '33', borderColor: color }]}
            >
              <Ionicons
                name={ic as keyof typeof Ionicons.glyphMap}
                size={22}
                color={icon === ic ? color : colors.textDim}
              />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  cancel: { color: colors.textDim, fontSize: 16 },
  title: { color: colors.text, fontSize: 17, fontWeight: '800' },
  save: { color: colors.accent, fontSize: 16, fontWeight: '800' },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 23,
    padding: 14,
    borderWidth: 1,
  },
  previewIcon: { width: 52, height: 52, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  nameInput: { flex: 1, color: colors.text, fontSize: 18, fontWeight: '700', paddingVertical: 8 },
  label: {
    color: colors.textDim,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 24,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  smallLabel: { color: colors.textDim, fontSize: 12, fontWeight: '600', marginBottom: 6 },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 13,
  },
  segText: { color: colors.textDim, fontWeight: '700' },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  stepBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  stepInput: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    width: 0,
    minWidth: 0,
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    paddingVertical: 10,
  },
  unit: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dayBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  dayText: { color: colors.textDim, fontWeight: '800' },
  warn: { color: colors.warning, fontSize: 12, marginTop: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  swatchOn: { borderWidth: 3, borderColor: colors.text },
  iconPick: {
    width: 48,
    height: 48,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
