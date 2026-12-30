import { useRouter, type Href } from 'expo-router';
import { Bell, CalendarPlus, CircleCheck, NotebookPen, Pill, Plane, ShoppingCart, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { AgendaList } from '@/components/AgendaList';
import { NotificationNotice } from '@/components/NotificationNotice';
import { Button, Card, Empty, Progress, Row, Screen, Section, styles as ui, Txt } from '@/components/ui';
import { radius, space } from '@/constants/theme';
import { buildAgenda, overdueBefore } from '@/domain/agenda';
import { useLive, useNow } from '@/hooks/useLive';
import { listActive, loadAgendaSource } from '@/repositories';
import { useApp } from '@/store/AppProvider';
import { addDays, diffDays, formatLong } from '@/utils/dates';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function Dashboard() {
  const { theme: t, settings, user } = useApp();
  const router = useRouter();
  const { today, time } = useNow();
  const src = useLive(loadAgendaSource);
  const tripItems = useLive(() => listActive('trip_items')) ?? [];
  const shoppingLists = useLive(() => listActive('shopping_lists', 'created_at DESC')) ?? [];
  const shoppingItems = useLive(() => listActive('shopping_items')) ?? [];

  const hour = Number(time.slice(0, 2));
  const hello = hour < 5 ? 'Boa noite' : hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  const name = (settings.name || String(user?.user_metadata.name ?? '')).split(' ')[0];

  const actions: { label: string; icon: LucideIcon; color: string; href: Href }[] = [
    { label: 'Anotação', icon: NotebookPen, color: t.ink, href: { pathname: '/notes/[id]', params: { id: 'new' } } },
    { label: 'Lembrete', icon: Bell, color: t.kinds.reminder, href: { pathname: '/reminders/[id]', params: { id: 'new' } } },
    { label: 'Tarefa', icon: CircleCheck, color: t.kinds.task, href: { pathname: '/tasks/[id]', params: { id: 'new' } } },
    { label: 'Compromisso', icon: CalendarPlus, color: t.kinds.event, href: { pathname: '/calendar/[id]', params: { id: 'new' } } },
    { label: 'Medicamento', icon: Pill, color: t.kinds.medication, href: { pathname: '/health/[id]', params: { id: 'new' } } },
    { label: 'Viagem', icon: Plane, color: t.kinds.trip, href: '/trips/edit' },
    { label: 'Lista de compras', icon: ShoppingCart, color: t.shopping, href: '/shopping/edit' },
  ];

  const items = src ? buildAgenda(src, today, today) : [];
  const actionable = items.filter((i) => i.kind !== 'trip' && i.status !== 'cancelled');
  const done = actionable.filter((i) => i.status === 'done').length;
  const pending = actionable.filter((i) => i.status === 'pending').length;
  const late = src ? overdueBefore(src, today) : [];
  const tomorrow = src ? buildAgenda(src, addDays(today, 1), addDays(today, 1)) : [];
  const undated = src?.tasks.filter((x) => !x.completed_at && !x.due_date).length ?? 0;
  const trips = src?.trips.filter((x) => x.end_date >= today).sort((a, b) => a.start_date.localeCompare(b.start_date)).slice(0, 2) ?? [];
  const shopping = shoppingLists
    .map((list) => ({ list, left: shoppingItems.filter((i) => i.list_id === list.id && !i.bought).length }))
    .filter((x) => x.left > 0);

  return (
    <Screen tab title={name ? `${hello}, ${name}` : hello}>
      <View style={{ gap: space.xs, marginTop: -space.lg }}>
        <Txt tone="muted">{formatLong(today)}</Txt>
      </View>
      <NotificationNotice />
      <View style={[ui.wrap, { rowGap: space.sm }]}>
        {actions.map(({ label, icon: Icon, color, href }) => (
          <Pressable key={label} accessibilityRole="button" accessibilityLabel={`Criar ${label.toLowerCase()}`} onPress={() => router.push(href)}
            style={({ pressed }) => ({ flexBasis: '30%', flexGrow: 1, minHeight: 72, borderRadius: radius.md, backgroundColor: t.surface, paddingVertical: space.md, paddingHorizontal: 10, gap: 6, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
            <Icon size={20} color={color} />
            <Txt variant="small" numberOfLines={1} adjustsFontSizeToFit style={{ fontWeight: '600', fontSize: 13 }}>{label}</Txt>
          </Pressable>
        ))}
      </View>

      {late.length > 0 && <Section title="Ficou para trás"><AgendaList items={late} showDate /></Section>}

      {src && (
        <Section title="Seu dia">
          {actionable.length > 0 && (
            <Progress value={done / actionable.length} label={pending ? `${plural(pending, 'item pendente', 'itens pendentes')}, ${plural(done, 'concluído', 'concluídos')}` : 'Nada mais pendente hoje'} />
          )}
          {items.length > 0 ? <AgendaList items={items} showNow />
            : <Empty title="Dia livre" text="Nada programado para hoje. Use os atalhos acima para registrar algo que não quer esquecer." />}
          {undated > 0 && <Button variant="plain" label={`${plural(undated, 'tarefa sem prazo', 'tarefas sem prazo')}`} onPress={() => router.push('/tasks')} />}
        </Section>
      )}

      {shopping.length > 0 && (
        <Section title="Compras" action={shopping.length > 2 && <Button variant="plain" label="Ver todas" onPress={() => router.push('/shopping')} />}>
          {shopping.slice(0, 2).map(({ list, left }) => (
            <Row key={list.id} title={list.name} subtitle={left === 1 ? 'Falta 1 item' : `Faltam ${left} itens`}
              onPress={() => router.push({ pathname: '/shopping/[id]', params: { id: list.id } })} />
          ))}
        </Section>
      )}

      {trips.length > 0 && (
        <Section title="Próximas viagens">
          {trips.map((trip) => {
            const list = tripItems.filter((i) => i.trip_id === trip.id);
            const days = diffDays(today, trip.start_date);
            return (
              <Card key={trip.id} style={{ paddingHorizontal: space.sm }}>
                <Row title={trip.name} subtitle={[trip.destination, days > 1 ? `faltam ${days} dias` : days === 1 ? 'é amanhã' : days === 0 ? 'é hoje' : 'em andamento'].filter(Boolean).join(' · ')}
                  onPress={() => router.push({ pathname: '/trips/[id]', params: { id: trip.id } })} />
                {list.length > 0 && <View style={{ paddingHorizontal: space.sm }}><Progress value={list.filter((i) => i.packed).length / list.length} label="Na mala" /></View>}
              </Card>
            );
          })}
        </Section>
      )}

      {tomorrow.length > 0 && <Section title="Amanhã"><AgendaList items={tomorrow} /></Section>}
    </Screen>
  );
}
