import { describe, expect, it } from 'vitest';
import { ACCENTS, buildTheme, DEFAULT_ACCENT } from '@/constants/theme';
import { colorToHue, contrast, hueToColor, isColor } from '@/domain/colors';

const hues = Array.from({ length: 72 }, (_, i) => hueToColor(i * 5));
const extremes = ['#FFFFFF', '#000000', '#FFFF00', '#808080'];

describe('cor do app', () => {
  it.each([false, true])('qualquer cor escolhida continua legível (escuro: %s)', (dark) => {
    for (const color of [...ACCENTS.map((a) => a.color), ...hues, ...extremes]) {
      const t = buildTheme(dark, color);
      for (const background of [t.bg, t.surface, t.accentSoft]) {
        expect(contrast(t.accent, background), `${color} em ${background}`).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast(t.onAccent, t.accent), `texto do botão em ${color}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('mantém o azul do logo sem alteração no tema claro', () => {
    expect(buildTheme(false, DEFAULT_ACCENT).accent).toBe(DEFAULT_ACCENT);
  });

  it('converte matiz em cor e de volta', () => {
    for (const h of [0, 45, 120, 200, 300, 355]) expect(colorToHue(hueToColor(h))).toBeCloseTo(h, -0.5);
  });

  it('recusa valores que não são cor', () => {
    expect([isColor('#1F3FE0'), isColor('azul'), isColor(null), isColor('#FFF')]).toEqual([true, false, false, false]);
  });
});
