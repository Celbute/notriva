import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { TourHost } from '@/components/Tour';
import { buildTheme, DEFAULT_ACCENT, DISPLAY } from '@/constants/theme';
import { AppProvider, NotificationResponder, useApp } from '@/store/AppProvider';

export { ErrorBoundary } from 'expo-router';

/** Sem isto, o Android abre no primeiro grupo em ordem alfabética, (auth). */
export const unstable_settings = { anchor: '(tabs)' };

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, fontError] = useFonts({ BricolageGrotesque_700Bold });
  if (!loaded && !fontError) return null;
  return <AppProvider fallback={(error, retry) => (error ? <StartupError error={error} retry={retry} /> : null)}><Navigation /></AppProvider>;
}

function Navigation() {
  const { theme: t, dark } = useApp();
  useEffect(() => { void SplashScreen.hideAsync(); }, []);
  useEffect(() => { void SystemUI.setBackgroundColorAsync(t.bg); }, [t.bg]);
  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <TourHost>
        <Stack screenOptions={{
          headerStyle: { backgroundColor: t.bg }, headerTintColor: t.ink, headerShadowVisible: false,
          headerTitleStyle: { fontFamily: DISPLAY }, headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: t.bg },
        }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack>
      </TourHost>
      <NotificationResponder />
    </>
  );
}

function StartupError({ error, retry }: { error: Error; retry: () => void }) {
  const t = buildTheme(false, DEFAULT_ACCENT);
  useEffect(() => { void SplashScreen.hideAsync(); }, []);
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16, backgroundColor: t.bg }}>
      <Text style={{ fontSize: 20, fontWeight: '700', color: t.ink }}>Não foi possível abrir seus dados</Text>
      <Text style={{ color: t.muted }}>Nada foi apagado. Detalhe: {error.message}</Text>
      <Pressable accessibilityRole="button" onPress={retry} style={{ backgroundColor: t.accent, padding: 14, borderRadius: 12 }}>
        <Text style={{ color: t.onAccent, fontWeight: '600', textAlign: 'center' }}>Tentar de novo</Text>
      </Pressable>
    </View>
  );
}
