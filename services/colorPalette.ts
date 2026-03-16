import type { PaletteId } from '../types/Settings';

/* eslint-disable no-bitwise */

// --- Int32 ARGB ↔ HSL 変換 ---

interface HSL {
  h: number; // 0-360
  s: number; // 0-100
  l: number; // 0-100
}

function int32ToRgb(c: number): [number, number, number] {
  return [(c >> 16) & 0xff, (c >> 8) & 0xff, c & 0xff];
}

function rgbToInt32(r: number, g: number, b: number): number {
  return (0xff << 24) | (r << 16) | (g << 8) | b;
}

function rgbToHsl(r: number, g: number, b: number): HSL {
  const rf = r / 255;
  const gf = g / 255;
  const bf = b / 255;
  const max = Math.max(rf, gf, bf);
  const min = Math.min(rf, gf, bf);
  const d = max - min;
  const l = (max + min) / 2;

  if (d === 0) return { h: 0, s: 0, l: l * 100 };

  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rf) h = ((gf - bf) / d + (gf < bf ? 6 : 0)) / 6;
  else if (max === gf) h = ((bf - rf) / d + 2) / 6;
  else h = ((rf - gf) / d + 4) / 6;

  return { h: h * 360, s: s * 100, l: l * 100 };
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sf = s / 100;
  const lf = l / 100;

  if (sf === 0) {
    const v = Math.round(lf * 255);
    return [v, v, v];
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = lf < 0.5 ? lf * (1 + sf) : lf + sf - lf * sf;
  const p = 2 * lf - q;
  const hf = h / 360;

  return [
    Math.round(hue2rgb(p, q, hf + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, hf) * 255),
    Math.round(hue2rgb(p, q, hf - 1 / 3) * 255),
  ];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

// --- パレット変換関数 ---

function transformColor(
  color: number,
  transform: (hsl: HSL) => HSL,
): number {
  const [r, g, b] = int32ToRgb(color);
  const hsl = rgbToHsl(r, g, b);
  const newHsl = transform(hsl);
  const [nr, ng, nb] = hslToRgb(
    ((newHsl.h % 360) + 360) % 360,
    clamp(newHsl.s, 0, 100),
    clamp(newHsl.l, 0, 100),
  );
  return rgbToInt32(nr, ng, nb);
}

const PALETTE_TRANSFORMS: Record<
  Exclude<PaletteId, 'original'>,
  (hsl: HSL) => HSL
> = {
  pastel: (hsl) => ({
    h: hsl.h,
    s: hsl.s * 0.5,
    l: Math.min(hsl.l + 20, 95),
  }),
  neon: (hsl) => ({
    h: hsl.h,
    s: 100,
    l: 50,
  }),
  monochrome: (hsl) => ({
    h: hsl.h,
    s: 0,
    l: hsl.l,
  }),
  warm: (hsl) => ({
    h: hsl.h + 15,
    s: Math.min(hsl.s * 1.2, 100),
    l: hsl.l,
  }),
};

/**
 * カラーパレットを適用して新しい色配列を返す
 * original の場合は元配列のコピーを返す
 */
export function applyPalette(
  originalColors: Int32Array,
  palette: PaletteId,
): Int32Array {
  if (palette === 'original') {
    return new Int32Array(originalColors);
  }

  const transform = PALETTE_TRANSFORMS[palette];
  const result = new Int32Array(originalColors.length);

  for (let i = 0; i < originalColors.length; i++) {
    result[i] = transformColor(originalColors[i], transform);
  }

  return result;
}

/** パレットのプレビュー色（UI 表示用） */
export const PALETTE_PREVIEWS: Record<PaletteId, string[]> = {
  original: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4'],
  pastel: ['#FFB3B3', '#B8E8E4', '#B3DDE9', '#D4EBD8'],
  neon: ['#FF0000', '#00FF80', '#0080FF', '#00FF00'],
  monochrome: ['#808080', '#A0A0A0', '#606060', '#C0C0C0'],
  warm: ['#FF8040', '#60D4A0', '#50C0D8', '#A0D890'],
};

/** パレット表示名（子供向け） */
export const PALETTE_LABELS: Record<PaletteId, string> = {
  original: 'そのまま',
  pastel: 'パステル',
  neon: 'ビビッド',
  monochrome: 'モノクロ',
  warm: 'あったか',
};

/* eslint-enable no-bitwise */
