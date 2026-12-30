import { Bell, CalendarDays, CircleCheck, NotebookPen, Pill, Plane, Settings, ShoppingCart, Sun, type LucideIcon } from 'lucide-react-native';
import type { TopicId } from '@/constants/manual';
import { useTheme } from '@/store/AppProvider';

const ICONS: Record<TopicId, LucideIcon> = {
  today: Sun, agenda: CalendarDays, notes: NotebookPen, tasks: CircleCheck, reminders: Bell,
  health: Pill, shopping: ShoppingCart, trips: Plane, settings: Settings,
};

export function TopicIcon({ id, size = 24 }: { id: TopicId; size?: number }) {
  const t = useTheme();
  const color = {
    today: t.now, agenda: t.kinds.event, notes: t.ink, tasks: t.kinds.task, reminders: t.kinds.reminder,
    health: t.kinds.medication, shopping: t.shopping, trips: t.kinds.trip, settings: t.muted,
  }[id];
  const Icon = ICONS[id];
  return <Icon size={size} color={color} />;
}
