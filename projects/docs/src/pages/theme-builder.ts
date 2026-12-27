import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  KL_THEMES,
  KlAction,
  KlAlert,
  KlBadge,
  KlBrandColors,
  KlButton,
  KlCard,
  KlCheckbox,
  KlCodeBlock,
  KlDensity,
  KlField,
  KlInput,
  KlPage,
  KlProgressBar,
  KlSlider,
  KlSplitLayout,
  KlStack,
  KlSwitch,
  KlTab,
  KlTabs,
  KlTheme,
  KlToasts,
  KlToggle,
  contrastRatio,
  createBrand,
  createScale,
  isHexColor,
} from '@keel/ui';

interface Preset {
  name: string;
  colors: KlBrandColors;
  action: KlAction;
}
const DEFAULTS = { primary: '#5236e0', secondary: '#595959', tertiary: '#703362', neutral: '' };
const PRESETS: Preset[] = [
  { name: 'White and ink', colors: {}, action: 'ink' },
  { name: 'Violet', colors: {}, action: 'brand' },
  {
    name: 'Cobalt',
    colors: { primary: '#1f5fd6', neutral: '#5a6b8a' },
    action: 'ink',
  },
  { name: 'Harbour', colors: { primary: '#0a7d94', neutral: '#3f6f80' }, action: 'brand' },
  { name: 'Forest', colors: { primary: '#1d7a46', neutral: '#5f7a4a' }, action: 'brand' },
  { name: 'Berry', colors: { primary: '#b0246b', neutral: '#7a5a70' }, action: 'ink' },
];

@Component({
  selector: 'docs-theme-builder',
  imports: [
    KlPage,
    KlSplitLayout,
    KlStack,
    KlField,
    KlInput,
    KlSlider,
    KlToggle,
    KlCard,
    KlButton,
    KlBadge,
    KlAlert,
    KlCheckbox,
    KlSwitch,
    KlTabs,
    KlTab,
    KlProgressBar,
    KlCodeBlock,
  ],
  template: `<kl-page
    heading="Theme builder"
    description="Start from a palette or your own colours, see them on real components, then copy the settings."
    width="wide"
  >
    <div class="docs-presets" role="group" aria-label="Palettes">
      @for (p of presets; track p.name) {
        <button klButton [attr.aria-pressed]="chosen(p)" (click)="apply(p)">
          <span class="docs-preset-dots" aria-hidden="true" [style]="dots(p)"></span>{{ p.name }}
        </button>
      }
    </div>
    <kl-split-layout asideWidth="18rem">
      <div klAside klStack gap="4">
        @for (c of intents; track c) {
          <kl-field
            [label]="
              c === 'neutral' ? 'Tint of the greys' : c[0].toUpperCase() + c.slice(1) + ' colour'
            "
            [hint]="c === 'neutral' ? 'Leave empty for plain white and grey' : ''"
            [error]="valid(c) ? '' : 'Enter six digits, like #5236e0'"
            ><div class="docs-color">
              <input
                klInput
                [value]="colors()[c]"
                (input)="set(c, $event)"
                spellcheck="false"
              /><input
                type="color"
                [value]="colors()[c] && valid(c) ? colors()[c] : '#808080'"
                (input)="set(c, $event)"
                [attr.aria-label]="'Pick the ' + c + ' colour'"
              /></div
          ></kl-field>
        }
        <kl-field label="Main button"
          ><kl-toggle size="sm" [options]="actions" [(value)]="action"
        /></kl-field>
        <kl-field label="Corner radius, px"
          ><kl-slider [min]="0" [max]="24" [(value)]="radius"
        /></kl-field>
        <kl-field label="Font"
          ><select klInput [value]="font()" (change)="font.set($any($event.target).value)">
            @for (f of fonts; track f[1]) {
              <option [value]="f[1]">{{ f[0] }}</option>
            }
          </select></kl-field
        >
        <kl-field label="Density"
          ><kl-toggle size="sm" [options]="densities" [(value)]="density"
        /></kl-field>
        <kl-field label="Theme"
          ><kl-toggle size="sm" [options]="modes" [(value)]="mode"
        /></kl-field>
      </div>
      <div
        class="docs-canvas"
        [attr.data-kl-theme]="mode()"
        data-kl-contrast="standard"
        [attr.data-kl-density]="density()"
        [style]="style()"
      >
        <div klStack gap="5">
          <div class="docs-row">
            <button klButton variant="solid" tone="primary">Save changes</button
            ><button klButton variant="soft" tone="primary">Preview</button
            ><button klButton>Cancel</button><span klBadge="primary">New</span
            ><span klBadge="success">Paid</span>
          </div>
          <kl-tabs label="Theme preview"
            ><kl-tab label="Order"
              ><kl-field label="Vessel name" hint="As painted on the hull"
                ><input klInput value="Calypso" /></kl-field></kl-tab
            ><kl-tab label="Crew">Two people are assigned.</kl-tab></kl-tabs
          >
          <kl-card heading="Dock 1" description="Free from Tuesday"
            ><div klStack gap="3">
              <kl-checkbox [value]="true">Hull checked</kl-checkbox
              ><kl-switch [value]="true">Wind alerts</kl-switch
              ><kl-progress-bar label="Pumping out" [value]="64" /></div
          ></kl-card>
          <kl-alert tone="info" heading="High water at 09:30"
            >The gate opens an hour earlier.</kl-alert
          >
        </div>
      </div>
    </kl-split-layout>
    <section class="docs-section">
      <h2 class="kl-h3">Contrast</h2>
      <p role="status">
        Text on your primary colour has a contrast of {{ ratio() }}:1. It needs at least 4.5:1. Keel
        keeps your exact colour when it is easy to see on the page, picks white or dark text for it,
        and builds the other shades itself.
      </p>
      <div class="docs-scale">
        @for (s of scale(); track s[0]) {
          <div>
            <span class="docs-swatch" [style.background]="s[1]"></span
            ><span class="kl-caption">{{ s[0] }}</span>
          </div>
        }
      </div>
    </section>
    <section class="docs-section">
      <h2 class="kl-h3">Your settings</h2>
      <kl-code-block [code]="code()" language="typescript" label="Theme settings" />
      <div class="docs-row">
        <button klButton variant="solid" tone="primary" (click)="useHere()">
          Use on this whole site</button
        ><button klButton (click)="clearHere()">Put the site back</button>
      </div>
    </section>
  </kl-page>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemeBuilder {
  protected readonly intents = ['primary', 'neutral', 'secondary', 'tertiary'] as const;
  protected readonly colors = signal<Record<string, string>>(DEFAULTS);
  protected readonly presets = PRESETS;
  protected readonly action = signal<KlAction>('ink');
  protected readonly actions = [
    { value: 'ink' as const, label: 'Near black' },
    { value: 'brand' as const, label: 'Primary colour' },
  ];
  private readonly theme = inject(KlTheme);
  private readonly toasts = inject(KlToasts);
  protected readonly radius = signal(10);
  protected readonly font = signal('');
  protected readonly density = signal<KlDensity>('comfortable');
  protected readonly mode = signal<'light' | 'dark'>('light');
  protected readonly fonts = [
    ['Archivo (default)', ''],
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
      Object.entries(want).every(([name, hex]) => this.colors()[name] === hex)
    );
  }
  protected apply(p: Preset): void {
    this.colors.set({ ...DEFAULTS, ...p.colors });
    this.action.set(p.action);
  }
  protected dots(p: Preset): Record<string, string> {
    const v = this.look(p.colors, p.action, false);
    return { '--a': v['--kl-bg'], '--b': v['--kl-action'], '--c': v['--kl-primary'] };
  }
  /** Every colour is stated, so the preview does not pick up the palette of the site around it. */
  private look(colors: KlBrandColors, action: KlAction, dark: boolean): Record<string, string> {
    const vars: Record<string, string> = {
      ...Object.fromEntries(
        Object.entries(KL_THEMES[dark ? 'dark' : 'light']).map(([k, v]) => [`--kl-${k}`, v]),
      ),
      ...createBrand(colors, { dark }),
    };
    if (action === 'brand')
      for (const end of ['', '-hover', '-active'])
        vars[`--kl-action${end}`] = vars[`--kl-primary${end}`];
    if (action === 'brand') vars['--kl-on-action'] = vars['--kl-on-primary'];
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
    contrastRatio(this.vars()['--kl-on-primary'], this.vars()['--kl-primary']).toFixed(1),
  );
  protected readonly style = computed(() => ({
    ...this.vars(),
    ...Object.fromEntries(Object.entries(this.tokens()).map(([n, v]) => [`--kl-${n}`, v])),
    ...(this.font() ? { 'font-family': this.font() } : {}),
  }));
  protected readonly code = computed(() => {
    const line = (o: [string, unknown][]) =>
      `{ ${o.map(([k, v]) => `${/^\w+$/.test(k) ? k : `'${k}'`}: '${v}'`).join(', ')} }`;
    const parts = [`mode: 'system'`, `density: '${this.density()}'`];
    if (this.changed().length) parts.push(`colors: ${line(this.changed())}`);
    if (this.action() === 'brand') parts.push(`action: 'brand'`);
    if (Object.keys(this.tokens()).length)
      parts.push(`tokens: ${line(Object.entries(this.tokens()))}`);
    return `import { provideKeel } from '@keel/ui';\n\nprovideKeel({\n${parts.map((p) => `  ${p},`).join('\n')}\n});`;
  });
}
