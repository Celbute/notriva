import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { diffPlan, planNotifications, type PlannedNotification } from '@/domain/notificationPlan';
import { loadAgendaSource, loadSnoozes } from '@/repositories';
import { loadSettings } from '@/repositories/settings';

/** O iOS guarda no máximo 64 por app; o Android, 500 alarmes. */
const LIMIT = Platform.OS === 'ios' ? 60 : 200;
/** O Android não deixa mudar o som de um canal já criado: trocou o som, use outro id e aposente o antigo. */
const CHANNEL = 'lembretes-2';
const OLD_CHANNEL = 'lembretes';
const GROUP = 'lembretes';
/** Copiado para o app pelo plugin em `app.json`. */
const SOUND = 'notriva.wav';
export const SNOOZE_MINUTES = 10;
export const ACTION_DONE = 'done';
export const ACTION_SNOOZE = 'snooze';

const supported = Platform.OS !== 'web';
/** Só é usado depois de criado: o Android descarta avisos de um canal inexistente. */
let channelId: string | undefined;

export type PermissionState = 'granted' | 'denied' | 'undetermined' | 'unsupported';

export async function setupNotifications(): Promise<void> {
  if (!supported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    try {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Lembretes',
        // eslint-disable-next-line import/namespace -- o lint não reconhece o enum compilado
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 200, 250],
        sound: SOUND,
      });
      channelId = CHANNEL;
      await Notifications.deleteNotificationChannelAsync(OLD_CHANNEL);
    } catch (e) {
      // Acontece no Expo Go 58. Melhor avisar pelo canal padrão da biblioteca do que não avisar.
      console.warn('Canal de lembretes indisponível; usando o padrão', e);
    }
  }
  const snooze = {
    identifier: ACTION_SNOOZE, buttonTitle: `Adiar ${SNOOZE_MINUTES} min`, options: { opensAppToForeground: true },
  };
  const done = (buttonTitle: string) => ({
    identifier: ACTION_DONE, buttonTitle, options: { opensAppToForeground: true },
  });
  await Notifications.setNotificationCategoryAsync('item', [done('Concluir'), snooze]);
  await Notifications.setNotificationCategoryAsync('dose', [done('Já tomei'), snooze]);
}

export async function getPermission(): Promise<PermissionState> {
  if (!supported) return 'unsupported';
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return 'granted';
  return p.canAskAgain ? 'undetermined' : 'denied';
}

export async function requestPermission(): Promise<PermissionState> {
  if (!supported) return 'unsupported';
  await Notifications.requestPermissionsAsync();
  scheduleSync();
  return getPermission();
}

/** Só o Android 12+ exige permissão à parte para alarmes no minuto exato. */
export async function hasExactAlarms(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  return (await Notifications.getExactAlarmPermissionsAsync()).granted;
}
export async function requestExactAlarms(): Promise<boolean> {
  const { granted } = await Notifications.requestExactAlarmPermissionsAsync();
  if (granted && supported) {
    // O que já estava agendado como aproximado precisa ser refeito.
    await Notifications.cancelAllScheduledNotificationsAsync();
    scheduleSync();
  }
  return granted;
}

function trigger(n: PlannedNotification): Notifications.SchedulableNotificationTriggerInput {
  if (Platform.OS === 'ios') {
    // Por componentes de calendário, o iOS acompanha mudanças de fuso sozinho.
    const d = n.fireAt;
    return {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR, repeats: false,
      year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(),
      hour: d.getHours(), minute: d.getMinutes(), second: d.getSeconds(),
    };
  }
  return {
    type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.fireAt, ...(channelId && { channelId }),
    // Sem a permissão de alarme exato, o sistema usa a entrega aproximada.
    delivery: n.kind === 'medication' ? 'alarmClock' : 'bestEffort',
  };
}

/** Deixa o sistema com exatamente o que o banco pede. Pode rodar à vontade. */
async function sync(): Promise<void> {
  if ((await getPermission()) !== 'granted') return;
  const now = new Date();
  const [source, snoozes, settings, scheduled] = await Promise.all([
    loadAgendaSource(), loadSnoozes(now), loadSettings(), Notifications.getAllScheduledNotificationsAsync(),
  ]);
  const plan = planNotifications(source, snoozes, settings.notifications, now, LIMIT);
  const { cancel, schedule } = diffPlan(scheduled.map((s) => s.identifier), plan);

  await Promise.all(cancel.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  for (const n of schedule) {
    await Notifications.scheduleNotificationAsync({
      identifier: n.id,
      content: {
        title: n.title, body: n.body, sound: SOUND,
        // Sem grupo próprio, o Android junta os avisos sozinho e um toque no conjunto descarta todos.
        threadIdentifier: GROUP,
        data: { kind: n.kind, refId: n.refId, date: n.date, time: n.time },
        ...(n.kind !== 'refresh' && { categoryIdentifier: n.kind === 'medication' ? 'dose' : 'item' }),
      },
      trigger: trigger(n),
    });
  }
}

let timer: ReturnType<typeof setTimeout> | null = null;
let running: Promise<void> = Promise.resolve();

/** Junta mudanças seguidas (ex.: digitação) e nunca roda duas vezes ao mesmo tempo. */
export function scheduleSync(): void {
  if (!supported) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    running = running.then(sync).catch((e) => console.warn('Falha ao programar notificações', e));
  }, 600);
}

export { Notifications };
