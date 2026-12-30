import { Tabs } from 'expo-router';
import { CalendarDays, CircleCheck, LayoutGrid, NotebookPen, Sun } from 'lucide-react-native';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, space, tabBar } from '@/constants/theme';
import { useTheme } from '@/store/AppProvider';

export default function TabsLayout() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const side = Math.max(space.lg, (width - tabBar.maxWidth) / 2);
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: t.accent, tabBarInactiveTintColor: t.muted,
      tabBarStyle: {
        position: 'absolute', start: side, end: side, bottom: insets.bottom + tabBar.gap, height: tabBar.height,
        paddingTop: 6, paddingBottom: 6, paddingHorizontal: space.sm,
        backgroundColor: t.surface, borderRadius: radius.full, borderWidth: 1, borderTopWidth: 1, borderColor: t.line, borderTopColor: t.line,
        boxShadow: '0 6px 20px rgba(10, 20, 30, 0.18)',
      },
      // Flutuando, ela subiria junto com o teclado e cobriria o que se digita.
      tabBarHideOnKeyboard: true, sceneStyle: { backgroundColor: t.bg },
      tabBarLabelPosition: 'below-icon',
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Hoje', tabBarIcon: ({ color }) => <Sun color={color} size={22} /> }} />
      <Tabs.Screen name="agenda" options={{ title: 'Agenda', tabBarIcon: ({ color }) => <CalendarDays color={color} size={22} /> }} />
      <Tabs.Screen name="notes" options={{ title: 'Notas', tabBarIcon: ({ color }) => <NotebookPen color={color} size={22} /> }} />
      <Tabs.Screen name="tasks" options={{ title: 'Tarefas', tabBarIcon: ({ color }) => <CircleCheck color={color} size={22} /> }} />
      <Tabs.Screen name="more" options={{ title: 'Mais', tabBarIcon: ({ color }) => <LayoutGrid color={color} size={22} /> }} />
    </Tabs>
  );
}
