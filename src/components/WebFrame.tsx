import type { ReactNode } from 'react';
import { Platform, View } from 'react-native';

/**
 * On a computer screen the web version would otherwise stretch edge to edge.
 * This keeps the app in a centred, phone-width column; on phones (and in the
 * installed app) it does nothing.
 */
export function WebFrame({
  children,
  bg,
  edge,
  maxWidth = 600,
}: {
  children: ReactNode;
  bg: string;
  edge?: string;
  maxWidth?: number;
}) {
  if (Platform.OS !== 'web') return <>{children}</>;
  return (
    <View style={{ flex: 1, backgroundColor: edge ?? bg, alignItems: 'center' }}>
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth,
          backgroundColor: bg,
          overflow: 'hidden',
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: 'rgba(127,127,127,0.18)',
        }}
      >
        {children}
      </View>
    </View>
  );
}
