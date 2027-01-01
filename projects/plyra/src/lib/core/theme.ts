import {
  CSP_NONCE,
  DOCUMENT,
  EnvironmentProviders,
  Injectable,
  InjectionToken,
  computed,
  effect,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
  signal,
  DestroyRef,
} from '@angular/core';
import { PlBrandColors, createBrand } from './color';
import { PL_PRESETS, PlPreset } from './presets';

export type PlThemeMode = 'light' | 'dark' | 'system';
export type PlContrast = 'standard' | 'high' | 'system';
/** What fills the main button: near black, or the primary colour. */
export type PlAction = 'ink' | 'brand';
export type PlDensity = 'comfortable' | 'compact' | 'spacious';

export interface PlThemeConfig {
  /** A ready-made look to start from. Anything else you set here wins over it. */
  preset?: PlPreset;
  mode?: PlThemeMode;
  contrast?: PlContrast;
  density?: PlDensity;
  /** Brand colours as #rrggbb. Each builds every shade it needs; `neutral` tints the greys. */
  colors?: PlBrandColors;
  /** Main buttons are near black (`ink`) unless this is `brand`. */
  action?: PlAction;
  /** Any token to override, without the `--pl-` prefix, such as `{ 'radius-md': '8px' }`. */
  tokens?: Record<string, string>;
  /** localStorage key for the user's choices, or `null` to not remember them. */
  storageKey?: string | null;
}
export const PL_THEME_CONFIG = new InjectionToken<PlThemeConfig>('PL_THEME_CONFIG', {
  providedIn: 'root',
  factory: () => ({}),
});

const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

/* Colours and tokens merge one by one, so an app can keep a preset and change a single value. */
function withPreset(config: PlThemeConfig): PlThemeConfig {
  const preset = config.preset && PL_PRESETS[config.preset];
  if (!preset) return config;
  return {
    ...config,
    density: config.density ?? preset.density,
    action: config.action ?? preset.action,
    colors: { ...preset.colors, ...config.colors },
    tokens: { ...preset.tokens, ...config.tokens },
  };
}

/** Switches theme, contrast, density, brand colours and tokens at runtime. */
@Injectable({ providedIn: 'root' })
export class PlTheme {
  private readonly config = withPreset(inject(PL_THEME_CONFIG));
  private readonly document = inject(DOCUMENT);
  private readonly key = this.config.storageKey === undefined ? 'pl-theme' : this.config.storageKey;
  private readonly nonce = inject(CSP_NONCE, { optional: true });
  private readonly systemDark = signal(false);
  private readonly systemHigh = signal(false);
  private readonly saved = this.read();

  readonly mode = signal<PlThemeMode>(
    pick(this.saved['mode'], ['light', 'dark', 'system'], this.config.mode ?? 'system'),
  );
  readonly contrast = signal<PlContrast>(
    pick(this.saved['contrast'], ['standard', 'high', 'system'], this.config.contrast ?? 'system'),
  );
  readonly density = signal<PlDensity>(
    pick(
      this.saved['density'],
      ['comfortable', 'compact', 'spacious'],
      this.config.density ?? 'comfortable',
    ),
  );
  readonly action = signal<PlAction>(this.config.action ?? 'ink');
  readonly colors = signal<PlBrandColors>(this.config.colors ?? {});
  readonly tokens = signal<Record<string, string>>(this.config.tokens ?? {});
  /** The theme on screen once `system` is resolved. */
  readonly resolvedMode = computed<'light' | 'dark'>(() => {
    const mode = this.mode();
    return mode === 'system' ? (this.systemDark() ? 'dark' : 'light') : mode;
  });
  private readonly tokenVars = computed(() =>
    Object.fromEntries(Object.entries(this.tokens()).map(([k, v]) => [`--pl-${k}`, v])),
  );
  /** Every CSS variable that `colors` and `tokens` change in the theme on screen. */
  readonly overrides = computed<Record<string, string>>(() => ({
    ...this.brand(
      this.resolvedMode() === 'dark',
      this.contrast() === 'high' || (this.contrast() === 'system' && this.systemHigh()),
    ),
    ...this.tokenVars(),
  }));

  constructor() {
    const destroy = inject(DestroyRef);
    for (const [query, state] of [
      ['(prefers-color-scheme: dark)', this.systemDark],
      ['(prefers-contrast: more)', this.systemHigh],
    ] as const) {
      const media = this.document.defaultView?.matchMedia?.(query);
      if (!media) continue;
      const update = () => state.set(media.matches);
      update();
      media.addEventListener('change', update);
      destroy.onDestroy(() => media.removeEventListener('change', update));
    }
    const root = this.document.documentElement;
    let applied: string[] = [];
    effect(() => {
      root.setAttribute('data-pl-theme', this.mode());
      root.setAttribute('data-pl-contrast', this.contrast());
      root.setAttribute('data-pl-density', this.density());
      root.setAttribute('data-pl-action', this.action());
      const vars = this.tokenVars();
      for (const name of applied) if (!(name in vars)) root.style.removeProperty(name);
      for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
      applied = Object.keys(vars);
    });
    // A style sheet, not inline styles, so parts of the page with their own theme get the brand too.
    const sheet = this.document.createElement('style');
    if (this.nonce) sheet.setAttribute('nonce', this.nonce);
    sheet.dataset['pl'] = 'brand';
    this.document.head.append(sheet);
    destroy.onDestroy(() => sheet.remove());
    effect(() => (sheet.textContent = this.brandCss()));
    let stored = '';
    const save = () => {
      const value = JSON.stringify({
        mode: this.mode(),
        contrast: this.contrast(),
        density: this.density(),
      });
      if (!this.key || value === stored) return;
      stored = value;
      try {
        this.document.defaultView?.localStorage.setItem(this.key, value);
      } catch {
        // Storage can be blocked; the choice then lasts for this visit only.
      }
    };
    effect(save);
    // An effect runs a moment after the choice. Leaving the page in that moment must not lose it.
    const view = this.document.defaultView;
    view?.addEventListener('pagehide', save);
    destroy.onDestroy(() => view?.removeEventListener('pagehide', save));
  }

  setColor(intent: keyof PlBrandColors, hex: string | null): void {
    this.colors.update(({ [intent]: _, ...rest }) => (hex ? { ...rest, [intent]: hex } : rest));
  }
  setToken(name: string, value: string | null): void {
    this.tokens.update(({ [name]: _, ...rest }) => (value ? { ...rest, [name]: value } : rest));
  }
  /** Goes back to the configured colours and tokens. */
  reset(): void {
    this.colors.set(this.config.colors ?? {});
    this.tokens.set(this.config.tokens ?? {});
    this.action.set(this.config.action ?? 'ink');
  }

  private brand(dark: boolean, high: boolean): Record<string, string> {
    const vars = createBrand(this.colors(), { dark, high });
    // Tinted greys also colour the near black main button. With `brand` it takes the primary colour instead.
    if (this.action() === 'brand')
      for (const name of ['action', 'action-hover', 'action-active', 'on-action'])
        delete vars[`--pl-${name}`];
    return vars;
  }
  private brandCss(): string {
    const mode = (name: string, system: boolean) =>
      `[data-pl-theme='${name}']${system ? ",[data-pl-theme='system']" : ''}`;
    const more = `[data-pl-contrast='high']${this.systemHigh() ? ",[data-pl-contrast='system']" : ''}`;
    const rules = [false, true].flatMap((dark) =>
      [false, true].map((high) => {
        const vars = Object.entries(this.brand(dark, high));
        if (!vars.length) return '';
        const theme = mode(dark ? 'dark' : 'light', dark === this.systemDark());
        return `:is(${theme})${high ? ':is' : ':not'}(${more}){${vars.map((v) => v.join(':')).join(';')}}`;
      }),
    );
    return rules.some(Boolean)
      ? `@layer pl.tokens,pl.brand;@layer pl.brand{${rules.join('')}}`
      : '';
  }

  private read(): Record<string, unknown> {
    if (!this.key) return {};
    try {
      const saved = JSON.parse(this.document.defaultView?.localStorage.getItem(this.key) ?? '{}');
      return saved && typeof saved === 'object' ? saved : {};
    } catch {
      return {};
    }
  }
}

/** Starts Plyra's theme engine. Add it to the application providers. */
export function providePlyra(config: PlThemeConfig = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: PL_THEME_CONFIG, useValue: config },
    provideEnvironmentInitializer(() => void inject(PlTheme)),
  ]);
}
