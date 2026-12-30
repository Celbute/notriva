import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '@/store/AppProvider';
import type { DateStr } from '@/types/models';
import { addDays, addMonths, formatLong, formatMonth, weekday, WEEKDAYS_SHORT } from '@/utils/dates';
import { IconButton, styles as ui, Txt } from './ui';

export const monthStart = (d: DateStr): DateStr => `${d.slice(0, 7)}-01`;
/** Primeiro e último dia visíveis: 6 semanas a partir de domingo. */
export function monthRange(month: DateStr): [DateStr, DateStr] {
  const first = monthStart(month);
  const from = addDays(first, -weekday(first));
  return [from, addDays(from, 41)];
}

export function MonthGrid({ month, selected, today, min, marks, onMonth, onSelect }: {
  month: DateStr; selected: DateStr | null; today: DateStr; min?: DateStr; marks?: Map<DateStr, string[]>;
  onMonth: (m: DateStr) => void; onSelect: (d: DateStr) => void;
}) {
  const t = useTheme();
  const [from] = monthRange(month);
  const days = Array.from({ length: 42 }, (_, i) => addDays(from, i));
  return (
    <View>
      <View style={ui.between}>
        <IconButton icon={ChevronLeft} label="Mês anterior" onPress={() => onMonth(addMonths(monthStart(month), -1))} />
        <Txt variant="title">{formatMonth(month)}</Txt>
        <IconButton icon={ChevronRight} label="Próximo mês" onPress={() => onMonth(addMonths(monthStart(month), 1))} />
      </View>
      <View style={s.grid} importantForAccessibility="no-hide-descendants">
        {WEEKDAYS_SHORT.map((w) => (
          <Txt key={w} variant="small" tone="muted" style={[s.cell, { textAlign: 'center' }]}>{w}</Txt>
        ))}
      </View>
      <View style={s.grid}>
        {days.map((d) => {
          const on = d === selected;
          const off = !!min && d < min;
          const dots = marks?.get(d) ?? [];
          return (
            <Pressable key={d} accessibilityRole="button" disabled={off} accessibilityState={{ selected: on, disabled: off }} aria-selected={on}
              accessibilityLabel={`${formatLong(d)}${dots.length ? ', com atividades' : ''}`}
              onPress={() => onSelect(d)} style={s.cell}>
              <View style={[s.day, on && { backgroundColor: t.accent }, d === today && !on && { borderWidth: 2, borderColor: t.now }]}>
                <Txt color={on ? t.onAccent : d.slice(0, 7) === month.slice(0, 7) ? t.ink : t.muted}
                  style={{ fontVariant: ['tabular-nums'], opacity: off ? 0.3 : d.slice(0, 7) === month.slice(0, 7) || on ? 1 : 0.6 }}>
                  {Number(d.slice(8))}
                </Txt>
              </View>
              <View style={s.dots}>
                {dots.slice(0, 4).map((c) => <View key={c} style={[s.dot, { backgroundColor: c }]} />)}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 2 },
  day: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 3, height: 6 },
  dot: { width: 5, height: 5, borderRadius: 3 },
});
