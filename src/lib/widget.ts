import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import type { TodayProps } from '../widgets/TodayWidget';

let last = '';

/** Sends today's progress to the home-screen widget (development and store builds only; Expo Go has no widgets). */
export function pushWidget(props: TodayProps) {
  if (Platform.OS === 'web' || Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return;
  const key = JSON.stringify(props);
  if (key === last) return;
  last = key;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const widget = require('../widgets/TodayWidget').default as { updateSnapshot: (p: TodayProps) => void };
    widget.updateSnapshot(props);
  } catch {
    /* widget extension not installed in this build */
  }
}
