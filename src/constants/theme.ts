import type { AgendaKind } from '@/domain/agenda';
import { accentTones } from '@/domain/colors';

/** Azul do logo. A pessoa pode trocar em Configurações, uma cor para cada modo. */
export const DEFAULT_ACCENT = '#1F3FE0';
export const ACCENTS = [
  { name: 'Azul NOTRIVA', color: DEFAULT_ACCENT }, { name: 'Roxo', color: '#6D28D9' }, { name: 'Laranja', color: '#F97316' },
  { name: 'Dourado', color: '#CA8A04' }, { name: 'Verde', color: '#16A34A' }, { name: 'Turquesa', color: '#0D9488' },
  { name: 'Rosa', color: '#DB2777' }, { name: 'Vermelho', color: '#DC2626' }, { name: 'Grafite', color: '#475569' },
];

// Laranja do logo para o agora e os lembretes, roxo para viagens. As cores por tipo não mudam com a preferência.
const light = {
  bg: '#F2F4FB', surface: '#FFFFFF', sunken: '#E5E9F5', ink: '#0A1633', muted: '#53607A', line: '#D5DBEB',
  now: '#C2410C', danger: '#B3261E', shopping: '#3F6B16',
  kinds: { reminder: '#A84B00', event: '#0369A1', medication: '#B0235A', task: '#0F766E', trip: '#6D28D9' } as Record<AgendaKind, string>,
};
const dark: typeof light = {
  bg: '#0B1020', surface: '#161D33', sunken: '#212A47', ink: '#E9EDF9', muted: '#9DA9C6', line: '#2B3554',
  now: '#FF9A4D', danger: '#FF8A80', shopping: '#A8D070',
  kinds: { reminder: '#F5B04C', event: '#6CC4F5', medication: '#F48FB4', task: '#5CC4BA', trip: '#C3A3F2' },
};
export type Theme = typeof light & ReturnType<typeof accentTones>;
export function buildTheme(isDark: boolean, accent: string): Theme {
  const base = isDark ? dark : light;
  return { ...base, ...accentTones(accent, base, isDark) };
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 8, md: 12, lg: 18, full: 999 };
/** Barra de abas flutuante: altura e distância das bordas. */
export const tabBar = { height: 64, gap: 12, maxWidth: 480 };
export const DISPLAY = 'BricolageGrotesque_700Bold';

export const CATEGORY_COLORS = ['#1F3FE0', '#0F766E', '#6D28D9', '#B0235A', '#C2410C', '#A84B00', '#4B7A1E', '#53607A'];
