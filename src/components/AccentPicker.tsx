import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { Button, styles as ui, Txt } from '@/components/ui';
import { ACCENTS, buildTheme, DEFAULT_ACCENT, radius, space } from '@/constants/theme';
import { colorToHue, hueToColor } from '@/domain/colors';

const HUES = Array.from({ length: 36 }, (_, i) => hueToColor(i * 10));
const THUMB = 28;

/** Escolha da cor de um dos modos. O cartão usa o tema daquele modo, para mostrar como ficará. */
export function AccentPicker({ title, dark, inUse, value, onChange }: {
  title: string; dark: boolean; inUse: boolean; value: string; onChange: (color: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const color = draft ?? value;
  const t = buildTheme(dark, color);
  return (
    <View style={[ui.card, { backgroundColor: t.surface, borderWidth: 1, borderColor: t.line }]}>
      <View style={ui.between}>
        <View style={{ flex: 1 }}>
          <Txt variant="strong" color={t.ink}>{title}</Txt>
          {inUse && <Txt variant="small" color={t.accent}>Em uso agora</Txt>}
        </View>
        <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden
          style={{ backgroundColor: t.accent, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: 6 }}>
          <Txt variant="small" color={t.onAccent} style={{ fontWeight: '600' }}>Exemplo</Txt>
        </View>
      </View>
      <View style={ui.wrap} accessibilityRole="radiogroup" accessibilityLabel={title}>
        {ACCENTS.map((a) => {
          const tone = buildTheme(dark, a.color);
          const on = a.color === color;
          return (
            <Pressable key={a.color} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on}
              accessibilityLabel={a.name} onPress={() => onChange(a.color)}
              style={[s.swatch, { borderColor: on ? t.ink : 'transparent' }]}>
              <View style={[s.fill, { backgroundColor: tone.accent }]}>
                {on && <Check size={18} strokeWidth={3} color={tone.onAccent} />}
              </View>
            </Pressable>
          );
        })}
      </View>
      <Txt variant="small" color={t.muted} style={{ fontWeight: '600' }}>Outra cor</Txt>
      <HueSlider label={`Outra cor, ${title}`} color={color} tone={t.accent} ring={t.ink} onMove={setDraft}
        onDone={(c) => { setDraft(null); onChange(c); }} />
      {/* Sempre presente: se surgisse só depois, empurraria as opções sob o dedo. */}
      <Button variant="plain" label="Voltar ao padrão" color={t.accent} disabled={value === DEFAULT_ACCENT} onPress={() => onChange(DEFAULT_ACCENT)} />
    </View>
  );
}

function HueSlider({ label, color, tone, ring, onMove, onDone }: {
  label: string; color: string; tone: string; ring: string; onMove: (color: string | null) => void; onDone: (color: string) => void;
}) {
  const [width, setWidth] = useState(0);
  const hue = colorToHue(color);
  const at = (e: GestureResponderEvent) =>
    hueToColor(Math.max(0, Math.min(359, (e.nativeEvent.locationX / Math.max(width, 1)) * 360)));
  const step = (by: number) => onDone(hueToColor((Math.round(hue) + by + 360) % 360));
  return (
    <View
      accessible accessibilityRole="adjustable" accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 359, now: Math.round(hue) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 15 : -15)}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
      // Devolver true impede que a rolagem nativa do Android tome o gesto.
      onResponderGrant={(e) => { onMove(at(e)); return true; }}
      onResponderMove={(e) => onMove(at(e))}
      onResponderRelease={(e) => onDone(at(e))} onResponderTerminate={() => onMove(null)}
      style={s.slider}>
      <View style={[s.rail, { pointerEvents: 'none' }]}>
        {HUES.map((c) => <View key={c} style={{ flex: 1, backgroundColor: c }} />)}
      </View>
      <View style={[s.thumb, {
        pointerEvents: 'none', left: (hue / 360) * Math.max(0, width - THUMB), backgroundColor: tone, borderColor: ring,
      }]} />
    </View>
  );
}

const s = StyleSheet.create({
  swatch: { width: 48, height: 48, borderRadius: 24, borderWidth: 3, padding: 3 },
  fill: { flex: 1, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  slider: { height: 44, justifyContent: 'center' },
  rail: { height: 16, borderRadius: 8, overflow: 'hidden', flexDirection: 'row' },
  thumb: { position: 'absolute', width: THUMB, height: THUMB, borderRadius: THUMB / 2, borderWidth: 3 },
});
