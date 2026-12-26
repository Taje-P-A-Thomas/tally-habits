import { Column, LinearProgressIndicator, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

export type TodayProps = { done: number; total: number; streak: number; next: string };

const TodayWidget = (props: TodayProps) => {
  'widget';
  return (
    <Column modifiers={[fillMaxSize(), background('#0B1220'), cornerRadius(20), paddingAll(14)]}>
      <Row modifiers={[fillMaxWidth()]}>
        <Text color="#34D399" style={{ fontSize: 13, fontWeight: 'bold' }}>
          TALLY
        </Text>
        <Spacer modifiers={[fillMaxWidth(0.5)]} />
        <Text color="#FBBF24" style={{ fontSize: 13 }}>{`🔥 ${props.streak} day streak`}</Text>
      </Row>
      <Text color="#FFFFFF" style={{ fontSize: 32, fontWeight: 'bold' }}>{`${props.done}/${props.total} today`}</Text>
      <LinearProgressIndicator
        progress={props.total ? props.done / props.total : 0}
        color="#34D399"
        trackColor="#1E293B"
        modifiers={[fillMaxWidth()]}
      />
      <Text color="#CBD5E1" style={{ fontSize: 13 }}>{`Next: ${props.next}`}</Text>
    </Column>
  );
};

export default createWidget('TodayWidget', TodayWidget, { done: 0, total: 0, streak: 0, next: 'Open Tally' });
