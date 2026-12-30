import { Redirect, Stack } from 'expo-router';
import { DISPLAY } from '@/constants/theme';
import { supabase } from '@/services/supabase';
import { useTheme } from '@/store/AppProvider';

export default function AuthLayout() {
  const t = useTheme();
  if (!supabase) return <Redirect href="/settings" />;
  return (
    <Stack screenOptions={{
      headerStyle: { backgroundColor: t.bg }, headerTintColor: t.ink, headerShadowVisible: false,
      headerTitleStyle: { fontFamily: DISPLAY }, headerBackButtonDisplayMode: 'minimal', contentStyle: { backgroundColor: t.bg },
    }} />
  );
}
