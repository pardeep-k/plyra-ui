import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  PL_PRESETS,
  PL_THEMES,
  PlAction,
  PlAlert,
  PlBadge,
  PlBrandColors,
  PlButton,
  PlCard,
  PlCheckbox,
  PlCodeBlock,
  PlDensity,
  PlField,
  PlInput,
  PlPage,
  PlPreset,
  PlProgressBar,
  PlSlider,
  PlSplitLayout,
  PlStack,
  PlSwitch,
  PlTab,
  PlTabs,
  PlTheme,
  PlToasts,
  PlToggle,
  contrastRatio,
  createBrand,
  createScale,
  isHexColor,
} from '@plyra/ui';

interface Preset {
  name: string;
  /** Its name in the library, when an app can ask for it with `preset`. */
  id?: PlPreset;
  colors: PlBrandColors;
  action: PlAction;
  density: PlDensity;
  radius: number;
  font: string;
}
const DEFAULTS = { primary: '#5236e0', secondary: '#595959', tertiary: '#703362', neutral: '' };
const SHAPE = { density: 'comfortable' as PlDensity, radius: 10, font: '' };
const PRESETS: Preset[] = [
  { name: 'White and ink', colors: {}, action: 'ink', ...SHAPE },
  { name: 'Violet', colors: {}, action: 'brand', ...SHAPE },
  ...(Object.keys(PL_PRESETS) as PlPreset[]).map((id) => {
    const { colors = {}, action = 'ink', density = SHAPE.density, tokens = {} } = PL_PRESETS[id];
    return {
      id,
      name: id[0].toUpperCase() + id.slice(1),
      colors,
      action,
      density,
      radius: parseInt(tokens['radius-md'] ?? `${SHAPE.radius}`),
      font: tokens['font-sans'] ?? SHAPE.font,
    };
  }),
];

@Component({
  selector: 'docs-theme-builder',
  imports: [
    PlPage,
    PlSplitLayout,
    PlStack,
    PlField,
    PlInput,
    PlSlider,
    PlToggle,
    PlCard,
    PlButton,
    PlBadge,
    PlAlert,
    PlCheckbox,
    PlSwitch,
    PlTabs,
    PlTab,
    PlProgressBar,
    PlCodeBlock,
  ],
  template: `<pl-page
    heading="Theme builder"
    description="Start from a preset or your own colours, see them on real components, then copy the settings."
    width="wide"
  >
    <div class="docs-presets" role="group" aria-label="Presets">
      @for (p of presets; track p.name) {
        <button plButton [attr.aria-pressed]="chosen(p)" (click)="apply(p)">
          <span class="docs-preset-dots" aria-hidden="true" [style]="dots(p)"></span>{{ p.name }}
        </button>
      }
    </div>
    <pl-split-layout asideWidth="18rem">
      <div plAside plStack gap="4">
        @for (c of intents; track c) {
          <pl-field
            [label]="
              c === 'neutral' ? 'Tint of the greys' : c[0].toUpperCase() + c.slice(1) + ' colour'
            "
            [hint]="c === 'neutral' ? 'Leave empty for plain white and grey' : ''"
            [error]="valid(c) ? '' : 'Enter six digits, like #5236e0'"
            ><div class="docs-color">
              <input
                plInput
                [value]="colors()[c]"
                (input)="set(c, $event)"
                spellcheck="false"
              /><input
                type="color"
                [value]="colors()[c] && valid(c) ? colors()[c] : '#808080'"
                (input)="set(c, $event)"
                [attr.aria-label]="'Pick the ' + c + ' colour'"
              /></div
          ></pl-field>
        }
        <pl-field label="Main button"
          ><pl-toggle size="sm" [options]="actions" [(value)]="action"
        /></pl-field>
        <pl-field label="Corner radius, px"
          ><pl-slider [min]="0" [max]="24" [(value)]="radius"
        /></pl-field>
        <pl-field label="Font"
          ><select plInput [value]="font()" (change)="font.set($any($event.target).value)">
            @for (f of fonts; track f[1]) {
              <option [value]="f[1]">{{ f[0] }}</option>
            }
          </select></pl-field
        >
        <pl-field label="Density"
          ><pl-toggle size="sm" [options]="densities" [(value)]="density"
        /></pl-field>
        <pl-field label="Theme"
          ><pl-toggle size="sm" [options]="modes" [(value)]="mode"
        /></pl-field>
      </div>
      <div
        class="docs-canvas"
        [attr.data-pl-theme]="mode()"
        data-pl-contrast="standard"
        [attr.data-pl-density]="density()"
        [style]="style()"
      >
        <div plStack gap="5">
          <div class="docs-row">
            <button plButton variant="solid" tone="primary">Save changes</button
            ><button plButton variant="soft" tone="primary">Preview</button
            ><button plButton>Cancel</button><span plBadge="primary">New</span
            ><span plBadge="success">Paid</span>
          </div>
          <pl-tabs label="Theme preview"
            ><pl-tab label="Order"
              ><pl-field label="Vessel name" hint="As painted on the hull"
                ><input plInput value="Calypso" /></pl-field></pl-tab
            ><pl-tab label="Crew">Two people are assigned.</pl-tab></pl-tabs
          >
          <pl-card heading="Dock 1" description="Free from Tuesday"
            ><div plStack gap="3">
              <pl-checkbox [value]="true">Hull checked</pl-checkbox
              ><pl-switch [value]="true">Wind alerts</pl-switch
              ><pl-progress-bar label="Pumping out" [value]="64" /></div
          ></pl-card>
          <pl-alert tone="info" heading="High water at 09:30"
            >The gate opens an hour earlier.</pl-alert
          >
        </div>
      </div>
    </pl-split-layout>
    <section class="docs-section">
      <h2 class="pl-h3">Contrast</h2>
      <p role="status">
        Text on your primary colour has a contrast of {{ ratio() }}:1. It needs at least 4.5:1.
        Plyra keeps your exact colour when it is easy to see on the page, picks white or dark text
        for it, and builds the other shades itself.
      </p>
      <div class="docs-scale">
        @for (s of scale(); track s[0]) {
          <div>
            <span class="docs-swatch" [style.background]="s[1]"></span
            ><span class="pl-caption">{{ s[0] }}</span>
          </div>
        }
      </div>
    </section>
    <section class="docs-section">
      <h2 class="pl-h3">Your settings</h2>
      <pl-code-block [code]="code()" language="typescript" label="Theme settings" />
      <div class="docs-row">
        <button plButton variant="solid" tone="primary" (click)="useHere()">
          Use on this whole site</button
        ><button plButton (click)="clearHere()">Put the site back</button>
      </div>
    </section>
  </pl-page>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemeBuilder {
  protected readonly intents = ['primary', 'neutral', 'secondary', 'tertiary'] as const;
  protected readonly colors = signal<Record<string, string>>(DEFAULTS);
  protected readonly presets = PRESETS;
  protected readonly action = signal<PlAction>('ink');
  protected readonly actions = [
    { value: 'ink' as const, label: 'Near black' },
    { value: 'brand' as const, label: 'Primary colour' },
  ];
  private readonly theme = inject(PlTheme);
  private readonly toasts = inject(PlToasts);
  protected readonly radius = signal(10);
  protected readonly font = signal('');
  protected readonly density = signal<PlDensity>('comfortable');
  protected readonly mode = signal<'light' | 'dark'>('light');
  protected readonly fonts = [
    ['Poppins (default)', ''],
    ['Archivo', "'Archivo Variable', sans-serif"],
    ['System', 'system-ui, sans-serif'],
    ['Georgia', 'Georgia, serif'],
    ['Verdana', 'Verdana, sans-serif'],
  ];
  protected readonly densities = [
    { value: 'compact' as const, label: 'Compact' },
    { value: 'comfortable' as const, label: 'Default' },
    { value: 'spacious' as const, label: 'Spacious' },
  ];
  protected readonly modes = [
    { value: 'light' as const, label: 'Light' },
    { value: 'dark' as const, label: 'Dark' },
  ];
  protected valid = (name: string) =>
    isHexColor(this.colors()[name]) || (name === 'neutral' && !this.colors()[name]);
  protected chosen(p: Preset): boolean {
    const want: Record<string, string> = { ...DEFAULTS, ...p.colors };
    return (
      this.action() === p.action &&
      this.density() === p.density &&
      this.radius() === p.radius &&
      this.font() === p.font &&
      Object.entries(want).every(([name, hex]) => this.colors()[name] === hex)
    );
  }
  protected apply(p: Preset): void {
    this.colors.set({ ...DEFAULTS, ...p.colors });
    this.action.set(p.action);
    this.density.set(p.density);
    this.radius.set(p.radius);
    this.font.set(p.font);
  }
  protected dots(p: Preset): Record<string, string> {
    const v = this.look(p.colors, p.action, false);
    return { '--a': v['--pl-bg'], '--b': v['--pl-action'], '--c': v['--pl-primary'] };
  }
  /** Every colour is stated, so the preview does not pick up the palette of the site around it. */
  private look(colors: PlBrandColors, action: PlAction, dark: boolean): Record<string, string> {
    const vars: Record<string, string> = {
      ...Object.fromEntries(
        Object.entries(PL_THEMES[dark ? 'dark' : 'light']).map(([k, v]) => [`--pl-${k}`, v]),
      ),
      ...createBrand(colors, { dark }),
    };
    if (action === 'brand')
      for (const end of ['', '-hover', '-active'])
        vars[`--pl-action${end}`] = vars[`--pl-primary${end}`];
    if (action === 'brand') vars['--pl-on-action'] = vars['--pl-on-primary'];
    return vars;
  }
  protected useHere(): void {
    this.theme.colors.set(Object.fromEntries(this.changed()));
    this.theme.action.set(this.action());
    this.theme.tokens.set(this.tokens());
    this.toasts.show({ message: 'The whole site uses your theme now', tone: 'success' });
  }
  protected clearHere(): void {
    this.theme.reset();
  }
  protected set(name: string, event: Event): void {
    const value = (event.target as HTMLInputElement).value.trim();
    this.colors.update((all) => ({ ...all, [name]: value }));
  }
  private readonly tokens = computed<Record<string, string>>(() => ({
    ...(this.radius() !== 10
      ? {
          'radius-sm': `${Math.round(this.radius() * 0.6)}px`,
          'radius-md': `${this.radius()}px`,
          'radius-lg': `${Math.round(this.radius() * 1.4)}px`,
        }
      : {}),
    ...(this.font() ? { 'font-sans': this.font() } : {}),
  }));
  private readonly changed = computed(() =>
    Object.entries(this.colors()).filter(
      ([name, hex]) => isHexColor(hex) && hex !== DEFAULTS[name as keyof typeof DEFAULTS],
    ),
  );
  protected readonly scale = computed(() =>
    this.valid('primary') ? Object.entries(createScale(this.colors()['primary'])) : [],
  );
  private readonly vars = computed(() =>
    this.look(Object.fromEntries(this.changed()), this.action(), this.mode() === 'dark'),
  );
  protected readonly ratio = computed(() =>
    contrastRatio(this.vars()['--pl-on-primary'], this.vars()['--pl-primary']).toFixed(1),
  );
  protected readonly style = computed(() => ({
    ...this.vars(),
    ...Object.fromEntries(Object.entries(this.tokens()).map(([n, v]) => [`--pl-${n}`, v])),
    ...(this.font() ? { 'font-family': this.font() } : {}),
  }));
  protected readonly code = computed(() => {
    const line = (o: [string, unknown][]) =>
      `{ ${o.map(([k, v]) => `${/^\w+$/.test(k) ? k : `'${k}'`}: '${v}'`).join(', ')} }`;
    const preset = PRESETS.find((p) => p.id && this.chosen(p));
    const parts = [`mode: 'system'`];
    if (preset) return this.snippet([...parts, `preset: '${preset.id}'`]);
    parts.push(`density: '${this.density()}'`);
    if (this.changed().length) parts.push(`colors: ${line(this.changed())}`);
    if (this.action() === 'brand') parts.push(`action: 'brand'`);
    if (Object.keys(this.tokens()).length)
      parts.push(`tokens: ${line(Object.entries(this.tokens()))}`);
    return this.snippet(parts);
  });
  private snippet(parts: string[]): string {
    return `import { providePlyra } from '@plyra/ui';\n\nprovidePlyra({\n${parts.map((p) => `  ${p},`).join('\n')}\n});`;
  }
}
