import { useRouter, type Href } from 'expo-router';
import { Bell, BookOpen, ChevronRight, Pill, Plane, Settings, ShoppingCart, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { Row, Screen, Txt } from '@/components/ui';
import { DISPLAY, space } from '@/constants/theme';
import { useTheme } from '@/store/AppProvider';

export default function More() {
  const t = useTheme();
  const router = useRouter();
  const links: { title: string; subtitle: string; icon: LucideIcon; color: string; href: Href }[] = [
    { title: 'Lembretes', subtitle: 'Avisos únicos e recorrentes', icon: Bell, color: t.kinds.reminder, href: '/reminders' },
    { title: 'Saúde', subtitle: 'Medicamentos e suplementos', icon: Pill, color: t.kinds.medication, href: '/health' },
    { title: 'Viagens', subtitle: 'Planejamento e listas do que levar', icon: Plane, color: t.kinds.trip, href: '/trips' },
    { title: 'Compras', subtitle: 'Listas para levar ao mercado', icon: ShoppingCart, color: t.shopping, href: '/shopping' },
    { title: 'Manual', subtitle: 'Como usar o app e passeio guiado', icon: BookOpen, color: t.accent, href: '/help' },
    { title: 'Configurações', subtitle: 'Conta, aparência e notificações', icon: Settings, color: t.muted, href: '/settings' },
  ];
  return (
    <Screen tab title="Mais">
      <View style={{ gap: space.sm }}>
        {links.map(({ title, subtitle, icon: Icon, color, href }) => (
          <Row key={title} title={title} subtitle={subtitle} onPress={() => router.push(href)}
            left={<View style={{ padding: space.sm }}><Icon size={24} color={color} /></View>} right={<ChevronRight size={20} color={t.muted} />} />
        ))}
      </View>
      <View style={{ alignItems: 'center' }}>
        <Txt style={{ fontFamily: DISPLAY }}>NOTRIVA</Txt>
        <Txt variant="small" tone="muted">Organize. Lembre. Realize.</Txt>
      </View>
    </Screen>
  );
}
