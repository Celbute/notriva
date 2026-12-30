type Rgb = [number, number, number];

export const isColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

const toRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const toHex = (c: number[]) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

export function mix(a: string, b: string, amount: number): string {
  const y = toRgb(b);
  return toHex(toRgb(a).map((v, i) => v + (y[i] - v) * amount));
}

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste do WCAG, de 1 a 21. Texto comum precisa de 4,5. */
export function contrast(a: string, b: string): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

const READABLE = 4.6;

/** A partir da cor escolhida, acha o tom mais próximo que continua legível como texto e como botão. */
export function accentTones(color: string, base: { bg: string; surface: string }, dark: boolean) {
  const toward = dark ? '#FFFFFF' : '#000000';
  for (let step = 0; ; step++) {
    const accent = mix(color, toward, Math.min(step * 0.04, 1));
    const accentSoft = mix(base.surface, accent, dark ? 0.2 : 0.13);
    if (step >= 25 || [base.bg, base.surface, accentSoft].every((b) => contrast(accent, b) >= READABLE)) {
      const onAccent = ['#FFFFFF', '#0A1230'].sort((a, b) => contrast(b, accent) - contrast(a, accent))[0];
      return { accent, accentSoft, onAccent };
    }
  }
}

/** Cor viva para um matiz de 0 a 360. */
export function hueToColor(hue: number): string {
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    return 255 * (0.5 - 0.42 * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return toHex([channel(0), channel(8), channel(4)]);
}

export function colorToHue(color: string): number {
  const [r, g, b] = toRgb(color);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d === 0) return 0;
  const h = max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}
