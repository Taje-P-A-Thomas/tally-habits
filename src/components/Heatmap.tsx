import { useState } from 'react';
import { Text, View } from 'react-native';
import { addDays, dayKey, weekdayShort } from '../lib/dates';
import { colors } from '../lib/theme';

/** GitHub-style grid: one column per week, newest on the right. `level(key)` returns 0..1, or null for "not scheduled". Cells size themselves to fill the width. */
export function Heatmap({
  weeks = 12,
  level,
  color = colors.accent,
}: {
  weeks?: number;
  level: (key: string, d: Date) => number | null;
  color?: string;
}) {
  const [width, setWidth] = useState(0);
  const cols = weeks + 1;
  const labelW = 16;
  const cell = width ? Math.max(8, Math.min(26, Math.floor((width - labelW) / cols) - 4)) : 14;
  const end = new Date();
  const start = addDays(end, -(weeks * 7) - end.getDay());
  const columns = [];
  for (let w = 0; w < cols; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      const date = addDays(start, w * 7 + d);
      const future = date > end;
      const v = future ? null : level(dayKey(date), date);
      const bg = future ? 'transparent' : v === null ? colors.bg : v === 0 ? colors.surface2 : color;
      days.push(
        <View
          key={d}
          style={{
            width: cell,
            height: cell,
            borderRadius: Math.round(cell / 4),
            margin: 2,
            backgroundColor: bg,
            opacity: v && v < 1 ? 0.35 + v * 0.5 : 1,
          }}
        />,
      );
    }
    columns.push(<View key={w}>{days}</View>);
  }
  return (
    <View style={{ flexDirection: 'row' }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={{ width: labelW }}>
        {weekdayShort.map((d, i) => (
          <Text key={i} style={{ color: colors.textMuted, fontSize: 11, height: cell + 4, lineHeight: cell + 4 }}>
            {i % 2 ? d : ''}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flex: 1, justifyContent: 'space-between' }}>{columns}</View>
    </View>
  );
}
