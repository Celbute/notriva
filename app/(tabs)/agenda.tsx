import { useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { AgendaList } from '@/components/AgendaList';
import { MonthGrid, monthRange } from '@/components/MonthGrid';
import { Button, Card, Choice, Empty, IconButton, Screen, Section, styles as ui, Txt } from '@/components/ui';
import { space } from '@/constants/theme';
import { buildAgenda, type AgendaItem } from '@/domain/agenda';
import { useLive, useNow } from '@/hooks/useLive';
import { loadAgendaSource } from '@/repositories';
import { useTheme } from '@/store/AppProvider';
import { addDays, formatLong, formatShort, weekday } from '@/utils/dates';

type View_ = 'month' | 'week' | 'day' | 'list';
const VIEWS: { value: View_; label: string }[] = [
  { value: 'month', label: 'Mês' }, { value: 'week', label: 'Semana' }, { value: 'day', label: 'Dia' }, { value: 'list', label: 'Próximos' },
];

function groupByDate(items: AgendaItem[]): [string, AgendaItem[]][] {
  const map = new Map<string, AgendaItem[]>();
  for (const i of items) map.set(i.date, [...(map.get(i.date) ?? []), i]);
  return [...map];
}

export default function Agenda() {
  const t = useTheme();
  const router = useRouter();
  const { today } = useNow();
  const [view, setView] = useState<View_>('month');
  const [date, setDate] = useState(today);
  const [month, setMonth] = useState(today);
  const src = useLive(loadAgendaSource);

  const weekStart = addDays(date, -weekday(date));
  const range = { month: monthRange(month), week: [weekStart, addDays(weekStart, 6)], day: [date, date], list: [today, addDays(today, 30)] }[view];
  const items = src ? buildAgenda(src, range[0], range[1]) : [];
  const step = view === 'week' ? 7 : 1;
  const go = (d: string) => { setDate(d); setMonth(d); };

  const marks = new Map<string, string[]>();
  for (const i of items) {
    const list = marks.get(i.date) ?? [];
    const color = t.kinds[i.kind];
    if (!list.includes(color)) marks.set(i.date, [...list, color]);
  }
  const dayItems = items.filter((i) => i.date === date);
  const free = <Txt tone="muted" style={{ paddingVertical: space.md }}>Nada programado.</Txt>;

  return (
    <Screen tab title="Agenda" right={
      <Button icon={Plus} label="Novo" onPress={() => router.push({ pathname: '/calendar/[id]', params: { id: 'new', date: view === 'list' ? today : date } })} />
    }>
      <View style={ui.between}>
        <View style={{ flex: 1 }}><Choice options={VIEWS} value={view} onChange={setView} /></View>
      </View>
      {(view === 'week' || view === 'day') && (
        <View style={ui.between}>
          <IconButton icon={ChevronLeft} label={view === 'week' ? 'Semana anterior' : 'Dia anterior'} onPress={() => go(addDays(date, -step))} />
          <Txt variant="title" style={{ flexShrink: 1, textAlign: 'center' }}>{view === 'week' ? `${formatShort(weekStart).slice(0, 5)} a ${formatShort(addDays(weekStart, 6)).slice(0, 5)}` : formatLong(date)}</Txt>
          <IconButton icon={ChevronRight} label={view === 'week' ? 'Próxima semana' : 'Próximo dia'} onPress={() => go(addDays(date, step))} />
        </View>
      )}
      {view === 'month' && (
        <>
          <Card style={{ padding: space.sm }}>
            <MonthGrid month={month} selected={date} today={today} marks={marks} onMonth={setMonth} onSelect={go} />
          </Card>
          <Section title={formatLong(date)}>{dayItems.length ? <AgendaList items={dayItems} showNow={date === today} /> : free}</Section>
        </>
      )}
      {view === 'day' && (dayItems.length ? <AgendaList items={dayItems} showNow={date === today} /> : free)}
      {view === 'week' && Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).map((d) => {
        const list = items.filter((i) => i.date === d);
        return <Section key={d} title={formatLong(d)}>{list.length ? <AgendaList items={list} showNow={d === today} /> : free}</Section>;
      })}
      {view === 'list' && (items.length
        ? groupByDate(items).map(([d, list]) => <Section key={d} title={formatLong(d)}><AgendaList items={list} showNow={d === today} /></Section>)
        : src && <Empty title="Próximos 30 dias livres" text="Compromissos, lembretes, tarefas, doses e viagens aparecem aqui." />)}
    </Screen>
  );
}
