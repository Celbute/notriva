import { Stack } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextProps, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DISPLAY, radius, space, tabBar } from '@/constants/theme';
import { useTheme } from '@/store/AppProvider';

type Variant = 'display' | 'title' | 'body' | 'strong' | 'small';

export function Txt({ variant = 'body', tone = 'ink', color, style, ...props }: TextProps & {
  variant?: Variant; tone?: 'ink' | 'muted' | 'accent' | 'danger'; color?: string;
}) {
  const t = useTheme();
  return <Text {...props} style={[styles[variant], { color: color ?? t[tone] }, style]} />;
}

/** Tela com título na barra nativa, conteúdo rolável e botão fixo opcional. */
export function Screen({ title, children, footer, right, tab = false }: {
  title?: string; children: ReactNode; footer?: ReactNode; right?: ReactNode; tab?: boolean;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: t.bg }}
      // O Android já redimensiona a janela; compensar de novo esconderia os campos.
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={tab ? 0 : insets.top + 44}>
      {!tab && <Stack.Screen options={{ title, headerRight: right ? () => right : undefined }} />}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingTop: tab ? insets.top + space.lg : space.lg, paddingBottom: footer ? space.xl : insets.bottom + (tab ? tabBar.height + tabBar.gap + space.xl : 96) },
        ]}>
        {tab && title && (
          <View style={styles.between}>
            <Txt variant="display" accessibilityRole="header" style={{ flexShrink: 1 }}>{title}</Txt>
            {right}
          </View>
        )}
        {children}
      </ScrollView>
      {footer && (
        <View style={[styles.footer, { borderColor: t.line, backgroundColor: t.bg, paddingBottom: (tab ? 0 : insets.bottom) + space.md }]}>
          <View style={styles.footerInner}>{footer}</View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

export function Button({ label, onPress, icon: Icon, variant = 'primary', disabled, style, color }: {
  label: string; onPress: () => void; icon?: LucideIcon; disabled?: boolean; style?: StyleProp<ViewStyle>; color?: string;
  variant?: 'primary' | 'soft' | 'plain' | 'danger';
}) {
  const t = useTheme();
  const bg = { primary: t.accent, soft: t.accentSoft, plain: 'transparent', danger: 'transparent' }[variant];
  const fg = color ?? { primary: t.onAccent, soft: t.accent, plain: t.accent, danger: t.danger }[variant];
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.75 : 1 }, style]}>
      {Icon && <Icon size={18} color={fg} />}
      <Text style={[styles.strong, { color: fg, textAlign: 'center', flexShrink: 1 }]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({ icon: Icon, label, onPress, color, filled }: {
  icon: LucideIcon; label: string; onPress: () => void; color?: string; filled?: boolean;
}) {
  const t = useTheme();
  const c = color ?? t.ink;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [styles.icon, pressed && { opacity: 0.5 }]}>
      <Icon size={22} color={c} fill={filled ? c : 'transparent'} />
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[styles.card, { backgroundColor: t.surface }, style]}>{children}</View>;
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      <View style={styles.between}>
        <Txt variant="title" accessibilityRole="header">{title}</Txt>
        {action}
      </View>
      {children}
    </View>
  );
}

export function Row({ title, subtitle, left, right, onPress, done, tint }: {
  title: string; subtitle?: string; left?: ReactNode; right?: ReactNode; onPress?: () => void; done?: boolean; tint?: string;
}) {
  const t = useTheme();
  return (
    <View style={[styles.row, { backgroundColor: t.surface }]}>
      {left}
      <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress}
        style={({ pressed }) => [styles.rowMain, pressed && { opacity: 0.6 }]}>
        <Txt variant="strong" numberOfLines={2} tone={done ? 'muted' : 'ink'}
          style={done && { textDecorationLine: 'line-through' }}>{title}</Txt>
        {!!subtitle && <Txt variant="small" tone="muted" color={tint} numberOfLines={2}>{subtitle}</Txt>}
      </Pressable>
      {right}
    </View>
  );
}

export function CheckCircle({ checked, onPress, label, color }: {
  checked: boolean; onPress: () => void; label: string; color?: string;
}) {
  const t = useTheme();
  const c = color ?? t.accent;
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} aria-checked={checked}
      accessibilityLabel={label} onPress={onPress} style={styles.icon}>
      <View style={[styles.check, { borderColor: c, backgroundColor: checked ? c : 'transparent' }]}>
        {checked && <Check size={16} strokeWidth={3} color={t.surface} />}
      </View>
    </Pressable>
  );
}

export function Field({ label, error, hint, style, ...props }: TextInputProps & {
  label: string; error?: string | false; hint?: string;
}) {
  const t = useTheme();
  return (
    <Labeled label={label} error={error} hint={hint}>
      <TextInput
        accessibilityLabel={label} placeholderTextColor={t.muted} {...props}
        style={[styles.input, { backgroundColor: t.surface, color: t.ink, borderColor: error ? t.danger : t.line },
          props.multiline && { minHeight: 96, textAlignVertical: 'top' }, style]} />
    </Labeled>
  );
}

export function Labeled({ label, error, hint, children }: {
  label: string; error?: string | false; hint?: string; children: ReactNode;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="small" tone="muted" style={{ fontWeight: '600' }}>{label}</Txt>
      {children}
      {error ? <Txt variant="small" tone="danger" accessibilityLiveRegion="polite">{error}</Txt>
        : hint ? <Txt variant="small" tone="muted">{hint}</Txt> : null}
    </View>
  );
}

export function Chip({ label, selected, onPress, color, accessibilityLabel }: {
  label: string; selected?: boolean; onPress: () => void; color?: string; accessibilityLabel?: string;
}) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} aria-selected={selected}
      accessibilityLabel={accessibilityLabel ?? label} onPress={onPress}
      style={[styles.chip, { borderColor: selected ? t.accent : t.line, backgroundColor: selected ? t.accent : t.surface }]}>
      {color && <View style={[styles.dot, { backgroundColor: color }]} />}
      <Txt variant="small" color={selected ? t.onAccent : t.ink} style={{ fontWeight: '600' }}>{label}</Txt>
    </Pressable>
  );
}

export function Choice<T extends string | number | null>({ options, value, onChange }: {
  options: { value: T; label: string; color?: string }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <View style={styles.wrap}>
      {options.map((o) => (
        <Chip key={String(o.value)} label={o.label} color={o.color} selected={o.value === value} onPress={() => onChange(o.value)} />
      ))}
    </View>
  );
}

export function Toggle({ label, hint, value, onChange }: {
  label: string; hint?: string; value: boolean; onChange: (v: boolean) => void;
}) {
  const t = useTheme();
  return (
    <View style={[styles.between, { minHeight: 48 }]}>
      <View style={{ flex: 1 }}>
        <Txt>{label}</Txt>
        {hint && <Txt variant="small" tone="muted">{hint}</Txt>}
      </View>
      <Switch accessibilityLabel={label} value={value} onValueChange={onChange}
        trackColor={{ true: t.accent, false: t.line }} thumbColor="#FFFFFF"
        {...(Platform.OS === 'web' && { activeThumbColor: '#FFFFFF' })} />
    </View>
  );
}

export function Empty({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Txt variant="title" style={{ textAlign: 'center' }}>{title}</Txt>
      <Txt tone="muted" style={{ textAlign: 'center' }}>{text}</Txt>
      {action}
    </View>
  );
}

export function Progress({ value, label }: { value: number; label: string }) {
  const t = useTheme();
  const pct = Math.round(value * 100);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: pct }}
      style={{ gap: 6 }}>
      <View style={styles.between}>
        <Txt variant="small" tone="muted">{label}</Txt>
        <Txt variant="small" style={{ fontWeight: '700' }}>{pct}%</Txt>
      </View>
      <View style={[styles.track, { backgroundColor: t.sunken }]}>
        <View style={[styles.track, { width: `${pct}%`, backgroundColor: t.accent }]} />
      </View>
    </View>
  );
}

export const styles = StyleSheet.create({
  display: { fontFamily: DISPLAY, fontSize: 30, lineHeight: 36 },
  title: { fontFamily: DISPLAY, fontSize: 19, lineHeight: 25 },
  body: { fontSize: 16, lineHeight: 23 },
  strong: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  small: { fontSize: 14, lineHeight: 19 },
  content: { paddingHorizontal: space.lg, gap: space.xl, width: '100%', maxWidth: 720, alignSelf: 'center' },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.md, paddingHorizontal: space.lg },
  footerInner: { width: '100%', maxWidth: 688, alignSelf: 'center', flexDirection: 'row', gap: space.sm },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  button: {
    minHeight: 48, borderRadius: radius.md, paddingHorizontal: space.lg, paddingVertical: space.sm,
    flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center',
  },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: radius.lg, padding: space.lg, gap: space.md },
  row: { borderRadius: radius.md, minHeight: 60, paddingHorizontal: space.sm, flexDirection: 'row', alignItems: 'center' },
  rowMain: { flex: 1, minHeight: 60, justifyContent: 'center', paddingVertical: space.sm, paddingHorizontal: space.sm },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  input: { borderWidth: 1, borderRadius: radius.md, minHeight: 48, paddingHorizontal: space.md, paddingVertical: 12, fontSize: 16 },
  chip: {
    minHeight: 40, paddingHorizontal: 14, borderRadius: radius.full, borderWidth: 1,
    flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  empty: { paddingVertical: space.xxl, paddingHorizontal: space.lg, gap: space.md, alignItems: 'center' },
  track: { height: 8, borderRadius: 4 },
});
