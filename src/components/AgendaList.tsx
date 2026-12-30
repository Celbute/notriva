import { useRouter } from 'expo-router';
import { Bell, CalendarDays, CircleCheck, Pill, Plane, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { KIND_LABEL } from '@/constants/options';
import { space } from '@/constants/theme';
import { isLate, type AgendaItem, type AgendaKind } from '@/domain/agenda';
import { useNow } from '@/hooks/useLive';
import { setDone } from '@/repositories';
import { useTheme } from '@/store/AppProvider';
import { formatRelative, toTimeStr } from '@/utils/dates';
import { itemHref } from '@/utils/routes';
import { CheckCircle, Row, Txt } from './ui';

export const KIND_ICON: Record<AgendaKind, LucideIcon> = {
  reminder: Bell, event: CalendarDays, medication: Pill, task: CircleCheck, trip: Plane,
};

/** Dia em linha do tempo: horários à esquerda e a marca de "agora" entre os itens. */
export function AgendaList({ items, showDate, showNow }: { items: AgendaItem[]; showDate?: boolean; showNow?: boolean }) {
  const t = useTheme();
  const { today, time } = useNow();
  const nowIndex = showNow ? items.findIndex((i) => i.time !== null && i.time >= time) : -1;
  const now = (
    <View key="now" accessible accessibilityLabel={`Agora, ${time}`} style={s.now}>
      <Txt variant="small" color={t.now} style={s.time}>{time}</Txt>
      <View style={[s.nowDot, { backgroundColor: t.now }]} />
      <View style={{ flex: 1, height: 2, backgroundColor: t.now }} />
    </View>
  );
  return (
    <View style={{ gap: space.sm }}>
      {items.map((item, i) => [
        i === nowIndex && now,
        <View key={item.key} style={s.line}>
          <View style={s.timeCol}>
            <Txt variant="small" tone="muted" style={s.time}>{showDate ? formatRelative(item.date, today) : item.time ?? 'Dia todo'}</Txt>
          </View>
          <View style={{ flex: 1 }}><AgendaRow item={item} late={isLate(item, today, time)} /></View>
        </View>,
      ])}
      {showNow && nowIndex === -1 && items.length > 0 && now}
    </View>
  );
}

function AgendaRow({ item, late }: { item: AgendaItem; late: boolean }) {
  const t = useTheme();
  const router = useRouter();
  const { today } = useNow();
  const color = t.kinds[item.kind];
  const Icon = KIND_ICON[item.kind];
  const done = item.status === 'done';
  // Consumo só se confirma no dia: ninguém tomou a dose de amanhã.
  const future = item.kind === 'medication' && item.date > today;
  const state =
    item.status === 'missed' ? 'Não tomado' : item.status === 'cancelled' ? 'Cancelado'
    : done && item.kind === 'medication' && item.recordedAt ? `Tomado às ${toTimeStr(new Date(item.recordedAt))}`
    : late ? 'Atrasado' : '';
  return (
    <Row
      title={item.title}
      subtitle={[state, item.subtitle || KIND_LABEL[item.kind]].filter(Boolean).join(' · ')}
      tint={late ? t.danger : undefined}
      done={done || item.status === 'cancelled'}
      onPress={() => router.push(itemHref(item.kind, item.refId, item.date))}
      left={<View style={[s.badge, { backgroundColor: `${color}22` }]}><Icon size={18} color={color} /></View>}
      right={item.kind !== 'trip' && item.status !== 'cancelled' && !future && (
        <CheckCircle checked={done} color={color}
          label={item.kind === 'medication' ? `Confirmar consumo de ${item.title}, ${item.time}` : `Concluir ${item.title}`}
          onPress={() => void setDone(item, !done)} />
      )}
    />
  );
}

const s = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center' },
  timeCol: { width: 62 },
  time: { fontVariant: ['tabular-nums'], fontWeight: '600' },
  now: { flexDirection: 'row', alignItems: 'center' },
  nowDot: { width: 10, height: 10, borderRadius: 5, marginLeft: 12 },
  badge: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginLeft: 4 },
});
