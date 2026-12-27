import { KL_NEUTRALS } from './tokens';

/** Colour maths used by brand theming. All colours are #rrggbb. */
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

export function isHexColor(value: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(value);
}
function channels(hex: string): [number, number, number] {
  if (!isHexColor(hex)) throw new Error(`Expected a #rrggbb colour, got "${hex}"`);
  return [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255)) as [
    number,
    number,
    number,
  ];
}
export function luminance(hex: string): number {
  const [r, g, b] = channels(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** WCAG contrast ratio, 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

interface Oklch {
  l: number;
  c: number;
  h: number;
}
function toOklch(hex: string): Oklch {
  const [r, g, b] = channels(hex);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    c: Math.hypot(A, B),
    h: Math.atan2(B, A),
  };
}
function fromOklch({ l, c, h }: Oklch): string {
  for (let chroma = c; ; chroma *= 0.92) {
    const a = chroma * Math.cos(h);
    const b = chroma * Math.sin(h);
    const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const rgb = [
      4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
      -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
      -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
    ];
    // Reduce chroma until the colour fits in sRGB, so hue and lightness are kept.
    if (chroma < 0.001 || rgb.every((v) => v >= -0.0005 && v <= 1.0005))
      return `#${rgb
        .map((v) =>
          Math.round(toGamma(Math.min(1, Math.max(0, v))) * 255)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')}`;
  }
}

export type KlScale = Record<
  50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950,
  string
>;
const LIGHTNESS: Record<keyof KlScale, number> = {
  50: 0.965,
  100: 0.92,
  200: 0.835,
  300: 0.73,
  400: 0.62,
  500: 0.52,
  600: 0.44,
  700: 0.37,
  800: 0.32,
  900: 0.27,
  950: 0.2,
};
/** An 11-step tonal scale with the hue of `hex`. */
export function createScale(hex: string): KlScale {
  const base = toOklch(hex);
  return Object.fromEntries(
    Object.entries(LIGHTNESS).map(([step, l]) => {
      const taper =
        l > 0.9 ? 0.25 : l > 0.8 ? 0.55 : l < 0.25 ? 0.35 : l < 0.3 ? 0.4 : l < 0.35 ? 0.65 : 1;
      return [step, fromOklch({ l, c: base.c * taper, h: base.h })];
    }),
  ) as unknown as KlScale;
}

export type KlIntent =
  'primary' | 'secondary' | 'tertiary' | 'success' | 'warning' | 'error' | 'info';
/** A `neutral` colour tints the greys and the page background. */
export type KlBrandColors = Partial<Record<KlIntent | 'neutral', string>>;

/* The given colour itself when it shows on the page, otherwise the nearest lightness that does. */
function solid(hex: string, dark: boolean, dim: string): [string, string, string, string] {
  const page = dark ? KL_NEUTRALS.dark.surface : KL_NEUTRALS.light.surface;
  const color = toOklch(hex);
  let base = hex.toLowerCase();
  while (contrastRatio(base, page) < 3) {
    color.l += dark ? 0.01 : -0.01;
    base = fromOklch(color);
  }
  const on = ['#ffffff', dim, '#000000'].find((text) => contrastRatio(text, base) >= 4.5)!;
  // Moving away from the text colour keeps it readable on hover and press.
  const step = on === '#ffffff' ? -0.05 : 0.05;
  const move = (by: number) => fromOklch({ ...color, l: Math.min(1, Math.max(0, color.l + by)) });
  return [base, move(step), move(2 * step), on];
}
/** The CSS variables of one intent, built from any colour. Text on it keeps 4.5:1. */
export function createIntent(name: KlIntent, hex: string, dark: boolean): Record<string, string> {
  const s = createScale(hex);
  const [base, hover, active, on] = solid(hex, dark, s[950]);
  return {
    [`--kl-${name}`]: base,
    [`--kl-${name}-hover`]: hover,
    [`--kl-${name}-active`]: active,
    [`--kl-on-${name}`]: on,
    [`--kl-${name}-soft`]: s[dark ? 900 : 50],
    [`--kl-${name}-soft-hover`]: s[dark ? 800 : 100],
    [`--kl-${name}-fg`]: s[dark ? 200 : 600],
    [`--kl-${name}-border`]: s[dark ? 600 : 300],
  };
}
/** Greys with the hue of `hex` and their usual lightness. */
function tint(hex: string, dark: boolean): Record<string, string> {
  const { c, h } = toOklch(hex);
  return Object.fromEntries(
    Object.entries(dark ? KL_NEUTRALS.dark : KL_NEUTRALS.light).map(([role, grey]) => {
      const l = role === 'bg' && !dark ? 0.98 : toOklch(grey).l;
      return [`--kl-${role}`, l > 0.999 ? grey : fromOklch({ l, c: Math.min(c * 0.3, 0.025), h })];
    }),
  );
}
/** Every CSS variable that a set of brand colours changes. Colours that are not #rrggbb are skipped. */
export function createBrand(
  colors: KlBrandColors,
  { dark = false, high = false } = {},
): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [name, hex] of Object.entries(colors)) {
    if (!hex || !isHexColor(hex)) continue;
    if (name === 'neutral') {
      // High contrast stays black on white.
      if (!high) Object.assign(vars, tint(hex, dark));
      continue;
    }
    const intent = createIntent(name as KlIntent, hex, dark);
    const scale = createScale(hex);
    if (high) {
      delete intent[`--kl-${name}-border`];
      intent[`--kl-${name}`] = scale[dark ? 200 : 800];
      intent[`--kl-${name}-hover`] = scale[dark ? 100 : 950];
      intent[`--kl-${name}-active`] = scale[dark ? 100 : 950];
      intent[`--kl-on-${name}`] = dark ? scale[950] : '#ffffff';
      intent[`--kl-${name}-fg`] = scale[dark ? 100 : 800];
    }
    Object.assign(vars, intent);
    if (name === 'primary') {
      if (!high) vars['--kl-focus'] = scale[dark ? 300 : 500];
      vars['--kl-state-selected'] = scale[dark ? 900 : 50];
      vars['--kl-state-selected-fg'] = scale[dark ? 200 : 700];
    }
  }
  return vars;
}
