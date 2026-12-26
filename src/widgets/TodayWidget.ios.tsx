import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type TodayProps = { done: number; total: number; streak: number; next: string };

const TodayWidget = (props: TodayProps, env: WidgetEnvironment) => {
  'widget';
  const pct = props.total ? Math.round((props.done / props.total) * 100) : 0;
  return (
    <VStack alignment="leading" modifiers={[containerBackground('#0B1220', 'widget'), padding({ all: 4 })]}>
      <HStack>
        <Text modifiers={[font({ weight: 'bold', size: 13 }), foregroundStyle('#34D399')]}>TALLY</Text>
        <Spacer />
        <Text modifiers={[font({ size: 13 }), foregroundStyle('#FBBF24')]}>{`🔥 ${props.streak}`}</Text>
      </HStack>
      <Spacer />
      <Text
        modifiers={[font({ weight: 'heavy', size: 34 }), foregroundStyle('#FFFFFF')]}
      >{`${props.done}/${props.total}`}</Text>
      <Text modifiers={[font({ size: 12 }), foregroundStyle('#94A3B8')]}>{`${pct}% of today done`}</Text>
      {env.widgetFamily !== 'systemSmall' ? (
        <Text modifiers={[font({ size: 13 }), foregroundStyle('#E2E8F0')]}>{`Next: ${props.next}`}</Text>
      ) : null}
    </VStack>
  );
};

export default createWidget('TodayWidget', TodayWidget, { done: 0, total: 0, streak: 0, next: 'Open Tally' });
