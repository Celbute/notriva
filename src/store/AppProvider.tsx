import type { User } from '@supabase/supabase-js';
import { useRouter } from 'expo-router';
import Storage from 'expo-sqlite/kv-store';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { AppState, useColorScheme } from 'react-native';
import { buildTheme, type Theme } from '@/constants/theme';
import { openDatabaseFor } from '@/database/client';
import { onChange } from '@/database/core';
import {
  ACTION_DONE, ACTION_SNOOZE, Notifications, scheduleSync, setupNotifications, SNOOZE_MINUTES,
} from '@/notifications';
import { setDone, snooze } from '@/repositories';
import { DEFAULT_SETTINGS, loadSettings, type Settings } from '@/repositories/settings';
import { supabase } from '@/services/supabase';
import type { Snooze } from '@/types/models';
import { itemHref } from '@/utils/routes';

interface AppState_ { theme: Theme; dark: boolean; settings: Settings; user: User | null; }
const Context = createContext<AppState_ | null>(null);

export function useApp(): AppState_ {
  const value = use(Context);
  if (!value) throw new Error('useApp fora do AppProvider');
  return value;
}
export const useTheme = () => useApp().theme;

const LAST_USER = 'last-user-id';

export function AppProvider({ children, fallback }: {
  children: ReactNode;
  fallback: (error: Error | null, retry: () => void) => ReactNode;
}) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [user, setUser] = useState<User | null>(null);
  const system = useColorScheme();

  useEffect(() => {
    let active = true;
    const refresh = () => {
      loadSettings().then((s) => active && setSettings(s), (e) => console.warn('Preferências indisponíveis', e));
      scheduleSync();
    };
    const offChange = onChange(refresh);
    const appState = AppState.addEventListener('change', (s) => {
      if (s === 'active') { scheduleSync(); supabase?.auth.startAutoRefresh(); }
      else supabase?.auth.stopAutoRefresh();
    });
    let unsubscribe = () => {};

    (async () => {
      // Abre os dados da última conta sem esperar a rede: o app funciona offline.
      await openDatabaseFor((await Storage.getItemAsync(LAST_USER)) || null);
      const initial = await loadSettings();
      if (!active) return;
      setSettings(initial);
      setReady(true);
      setupNotifications().then(scheduleSync, (e) => console.warn('Notificações indisponíveis', e));

      const sub = supabase?.auth.onAuthStateChange((event, session) => {
        if (!active) return;
        setUser(session?.user ?? null);
        const id = session?.user.id ?? null;
        // Só uma saída de verdade troca o banco; ficar sem rede, não.
        if (id || event === 'SIGNED_OUT') {
          Storage.setItemAsync(LAST_USER, id ?? '')
            .then(() => openDatabaseFor(id))
            .catch((e) => active && setError(e));
        }
      });
      if (sub) unsubscribe = () => sub.data.subscription.unsubscribe();
    })().catch((e) => active && setError(e));

    return () => { active = false; offChange(); appState.remove(); unsubscribe(); };
  }, [attempt]);

  const retry = () => { setError(null); setAttempt((n) => n + 1); };
  if (!ready || error) return fallback(error, retry);

  const dark = settings.theme === 'auto' ? system === 'dark' : settings.theme === 'dark';
  const theme = buildTheme(dark, dark ? settings.accentDark : settings.accentLight);
  return (
    <Context value={{ theme, dark, settings, user }}>
      {children}
    </Context>
  );
}

/** Trata toques e botões das notificações. Fica dentro da navegação. */
export function NotificationResponder() {
  const router = useRouter();
  useEffect(() => {
    if (process.env.EXPO_OS === 'web') return;
    const handle = async (response: Notifications.NotificationResponse) => {
      const { identifier, content } = response.notification.request;
      const data = content.data as Partial<{ kind: Snooze['kind'] | 'refresh'; refId: string; date: string; time: string | null }>;
      Notifications.clearLastNotificationResponse();
      if (!data.kind || data.kind === 'refresh' || !data.refId || !data.date) return;
      const item = { kind: data.kind, refId: data.refId, date: data.date, time: data.time ?? null };

      if (response.actionIdentifier === ACTION_DONE) await setDone(item, true);
      else if (response.actionIdentifier === ACTION_SNOOZE) {
        await snooze({ kind: item.kind, ref_id: item.refId, date: item.date, time: item.time }, SNOOZE_MINUTES);
      } else {
        // Abrir a notificação só mostra o item; nunca confirma o consumo.
        router.push(itemHref(item.kind, item.refId, item.date));
        return;
      }
      await Notifications.dismissNotificationAsync(identifier);
    };
    const run = (r: Notifications.NotificationResponse) =>
      void handle(r).catch((e) => console.warn('Falha ao tratar a notificação', e));

    const last = Notifications.getLastNotificationResponse();
    if (last) run(last);
    const sub = Notifications.addNotificationResponseReceivedListener(run);
    return () => sub.remove();
  }, [router]);
  return null;
}
