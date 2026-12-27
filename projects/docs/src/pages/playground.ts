import { NgComponentOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import {
  PlButton,
  PlCodeBlock,
  PlCombobox,
  PlDensity,
  PlField,
  PlInput,
  PlLink,
  PlPage,
  PlSwitch,
  PlTheme,
  PlToggle,
  createIntent,
  isHexColor,
} from '@plyra/ui';
import { DOCS, bySlug } from '../content';
import { SOURCES } from '../generated/sources';
import { PLAY } from '../play';
import { Control, Mount, apiOf, codeFor, controlsOf, defaultOf } from './shared';
import { reflectComponentType } from '@angular/core';

interface Used {
  name: string;
  value: string;
  where: string;
}
/** Every --pl-* variable used by rules that match something inside `root`. */
function usedTokens(root: HTMLElement): Used[] {
  const found = new Map<string, Set<string>>();
  const visit = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSStyleRule) {
        if (!rule.cssText.includes('var(--pl-') || /^\*/.test(rule.selectorText)) continue;
        const selector = rule.selectorText.replace(
          /::?(hover|active|focus-visible|focus-within|focus|before|after|placeholder|marker|-webkit-[\w-]+|-moz-[\w-]+)/g,
          '',
        );
        let hit = false;
        try {
          hit = !!root.querySelector(selector);
        } catch {
          // A selector this browser cannot test on its own is skipped.
        }
        if (!hit) continue;
        for (const m of rule.cssText.matchAll(/([\w-]+):\s*([^;{}]*var\(--pl-[^;{}]*)/g))
          for (const v of m[2].matchAll(/var\((--pl-[\w-]+)/g))
            found.set(v[1], (found.get(v[1]) ?? new Set()).add(m[1]));
      } else if ('cssRules' in rule) visit((rule as CSSGroupingRule).cssRules);
    }
  };
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      visit(sheet.cssRules);
    } catch {
      // Sheets from another origin cannot be read.
    }
  }
  const style = getComputedStyle(root);
  return [...found]
    .map(([name, where]) => ({
      name,
      value: style.getPropertyValue(name).trim(),
      where: [...where].join(', '),
    }))
    .filter((t) => t.value)
    .sort((a, b) => a.name.localeCompare(b.name));
}

@Component({
  selector: 'docs-playground',
  imports: [
    NgComponentOutlet,
    RouterLink,
    PlPage,
    PlButton,
    PlCombobox,
    PlField,
    PlInput,
    PlSwitch,
    PlToggle,
    PlCodeBlock,
    PlLink,
    Mount,
  ],
  template: `<pl-page
    [heading]="(doc()?.name ?? 'Unknown component') + ' playground'"
    description="Change the inputs, theme and tokens. The code follows."
    width="full"
  >
    <div class="docs-play">
      <div class="docs-play-side">
        <pl-field label="Component"
          ><pl-combobox [options]="components" [value]="slug()" (valueChange)="open($event)"
        /></pl-field>
        <h2 class="pl-h5">Inputs</h2>
        @for (c of controls(); track c.name) {
          @if (c.control === 'switch') {
            <pl-switch [value]="!!values()[c.name]" (valueChange)="set(c, $event)">{{
              c.name
            }}</pl-switch>
          } @else {
            <pl-field [label]="c.name">
              @if (c.control === 'select') {
                <select
                  plInput
                  size="sm"
                  [value]="values()[c.name] ?? ''"
                  (change)="set(c, $any($event.target).value)"
                >
                  @if (!c.values?.includes($any(values()[c.name]))) {
                    <option value="">none</option>
                  }
                  @for (v of c.values; track v) {
                    <option [value]="v" [selected]="v === values()[c.name]">
                      {{ v || 'none' }}
                    </option>
                  }
                </select>
              } @else {
                <input
                  plInput
                  size="sm"
                  [type]="c.control"
                  [value]="values()[c.name] ?? ''"
                  (input)="set(c, $any($event.target).value)"
                />
              }
            </pl-field>
          }
        } @empty {
          <p class="pl-body-sm">
            The preview is a whole example, so its inputs are set in the code. You can still change
            the theme and tokens.
          </p>
        }
        @if (native()) {
          <pl-switch [(value)]="disabled">disabled</pl-switch>
        }
        @if (fixed().length) {
          <p class="pl-caption">Set in code: {{ fixed().join(', ') }}</p>
        }
        <h2 class="pl-h5">Theme</h2>
        <pl-field label="Mode"><pl-toggle size="sm" [options]="modes" [(value)]="mode" /></pl-field>
        <pl-field label="Contrast"
          ><pl-toggle size="sm" [options]="contrasts" [(value)]="contrast"
        /></pl-field>
        <pl-field label="Density"
          ><pl-toggle size="sm" [options]="densities" [(value)]="density"
        /></pl-field>
        <pl-field
          label="Primary colour"
          [error]="!color() || validColor() ? '' : 'Enter six digits, like #5236e0'"
          ><div class="docs-color">
            <input
              plInput
              size="sm"
              placeholder="Default"
              [value]="color()"
              (input)="color.set($any($event.target).value.trim())"
            /><input
              type="color"
              aria-label="Pick the primary colour"
              [value]="validColor() ? color() : '#5236e0'"
              (input)="color.set($any($event.target).value)"
            /></div
        ></pl-field>
        <pl-field label="Width"
          ><pl-toggle size="sm" [options]="widths" [(value)]="width"
        /></pl-field>
        <pl-switch [(value)]="rtl">Right to left</pl-switch>
        <button plButton size="sm" (click)="reset()">Reset</button>
      </div>
      <div class="docs-play-main">
        <div
          #stage
          class="docs-canvas docs-play-stage"
          [attr.data-pl-theme]="mode()"
          [attr.data-pl-contrast]="contrast()"
          [attr.data-pl-density]="density()"
          [attr.dir]="rtl() ? 'rtl' : 'ltr'"
          [style]="style()"
        >
          <div class="docs-play-frame" [style.max-inline-size]="width()">
            @if (play(); as p) {
              <docs-mount [play]="p" [inputs]="values()" [disabled]="native() && !!disabled()" />
            } @else if (doc(); as d) {
              <ng-container [ngComponentOutlet]="d.examples[0]" />
            }
          </div>
        </div>
        <h2 class="pl-h4">Code</h2>
        <pl-code-block
          [code]="code()"
          [language]="play() ? 'html' : 'typescript'"
          label="Playground code"
        />
        <h2 class="pl-h4">Tokens in use</h2>
        <p>
          Change one to see what it affects. This only touches the preview. Read more in
          <a plLink routerLink="/guide/theming">Theming</a>.
        </p>
        <div class="docs-token-edit">
          <pl-field label="Token"
            ><pl-combobox
              [options]="tokenOptions()"
              [(value)]="token"
              placeholder="Choose a token" /></pl-field
          ><pl-field label="Value"
            ><input
              plInput
              [value]="token() ? shown() : ''"
              [disabled]="!token()"
              (input)="override($any($event.target).value)"
          /></pl-field>
        </div>
        <div class="docs-scroll" tabindex="0" role="region" aria-label="Tokens in use">
          <table class="pl-table">
            <thead>
              <tr>
                <th scope="col">Token</th>
                <th scope="col">Value now</th>
                <th scope="col">Used for</th>
              </tr>
            </thead>
            <tbody>
              @for (t of tokens(); track t.name) {
                <tr>
                  <th scope="row">
                    <code>{{ t.name }}</code>
                  </th>
                  <td>
                    <span class="docs-token-value">
                      @if (isColor(t.value)) {
                        <span class="docs-dot" [style.background]="t.value"></span>
                      }
                      <code>{{ t.value }}</code></span
                    >
                  </td>
                  <td>{{ t.where }}</td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="3">This one uses no tokens of its own.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </pl-page>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlaygroundPage {
  readonly slug = input.required<string>();
  private readonly router = inject(Router);
  private readonly theme = inject(PlTheme);
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  protected readonly components = DOCS.map((d) => ({
    value: d.slug,
    label: d.name,
    group: d.category,
  }));
  protected readonly doc = computed(() => bySlug(this.slug()));
  protected readonly play = computed(() =>
    this.doc()?.category === 'Patterns'
      ? undefined
      : (PLAY[this.slug()] ?? PLAY[this.doc()?.api[0] ?? '']),
  );
  private readonly entry = computed(() => apiOf(this.doc()?.api ?? [])[0]);
  protected readonly controls = computed(() => controlsOf(this.entry(), this.play()));
  protected readonly native = computed(() =>
    ['button', 'input', 'select', 'textarea'].includes(this.play()?.tag ?? ''),
  );
  protected readonly fixed = computed(() => {
    const shown = new Set(this.controls().map((c) => c.name));
    return this.play()
      ? this.entry()
          .members.filter((m) => m.kind !== 'output' && !shown.has(m.name) && m.name !== 'id')
          .map((m) => m.name)
      : [];
  });
  private readonly edits = signal<Record<string, unknown>>({});
  protected readonly values = computed<Record<string, unknown>>(() => ({
    ...Object.fromEntries(
      this.controls()
        .map((c) => [c.name, defaultOf(c)])
        .filter(([, v]) => v !== undefined),
    ),
    ...this.play()?.inputs,
    ...this.edits(),
  }));
  protected readonly mode = signal<'light' | 'dark'>(this.theme.resolvedMode());
  protected readonly contrast = signal<'standard' | 'high'>('standard');
  protected readonly density = signal<PlDensity>(this.theme.density());
  protected readonly color = signal('');
  protected readonly width = signal('none');
  protected readonly rtl = signal(false);
  protected readonly disabled = signal(false);
  protected readonly token = signal<string | null>(null);
  protected readonly overrides = signal<Record<string, string>>({});
  protected readonly tokens = signal<Used[]>([]);
  protected readonly modes = [
    { value: 'light' as const, label: 'Light' },
    { value: 'dark' as const, label: 'Dark' },
  ];
  protected readonly contrasts = [
    { value: 'standard' as const, label: 'Standard' },
    { value: 'high' as const, label: 'High' },
  ];
  protected readonly densities = [
    { value: 'compact' as const, label: 'Compact' },
    { value: 'comfortable' as const, label: 'Default' },
    { value: 'spacious' as const, label: 'Spacious' },
  ];
  protected readonly widths = [
    { value: '20rem', label: 'Phone' },
    { value: '40rem', label: 'Tablet' },
    { value: 'none', label: 'Full' },
  ];
  protected readonly validColor = computed(() => isHexColor(this.color()));
  protected readonly style = computed(() => ({
    ...(this.validColor() ? createIntent('primary', this.color(), this.mode() === 'dark') : {}),
    ...this.overrides(),
  }));
  protected readonly code = computed(() => {
    const play = this.play();
    if (play) return codeFor(this.entry(), play, this.values(), this.native() && this.disabled());
    const example = this.doc()?.examples[0];
    const selector = example && reflectComponentType(example)!.selector;
    return Object.values(SOURCES).find((s) => s.includes(`selector: '${selector}'`)) ?? '';
  });
  protected readonly tokenOptions = computed(() =>
    this.tokens().map((t) => ({ value: t.name, label: t.name })),
  );
  protected readonly current = computed(
    () => this.tokens().find((t) => t.name === this.token())?.value ?? '',
  );
  protected readonly shown = computed(() =>
    this.token()! in this.overrides() ? this.overrides()[this.token()!] : this.current(),
  );
  protected isColor = (value: string) => /^(#|rgb|hsl|color)/.test(value);

  constructor() {
    const title = inject(Title);
    effect(() => {
      title.setTitle(`${this.doc()?.name ?? 'Unknown component'} playground · Plyra`);
      this.edits.set({});
      this.overrides.set({});
      this.token.set(null);
      this.disabled.set(false);
    });
    afterRenderEffect({
      read: () => {
        this.doc();
        this.values();
        this.style();
        this.mode();
        this.contrast();
        this.density();
        const element = this.stage().nativeElement;
        // Let the preview finish drawing first.
        requestAnimationFrame(() => this.tokens.set(usedTokens(element)));
      },
    });
  }
  protected set(c: Control, value: unknown): void {
    this.edits.update((all) => ({
      ...all,
      [c.name]: c.control === 'number' ? Number(value) : value,
    }));
  }
  protected override(value: string): void {
    const name = this.token();
    if (!name) return;
    this.overrides.update(({ [name]: _, ...rest }) =>
      value.trim() ? { ...rest, [name]: value } : rest,
    );
  }
  protected open(slug: unknown): void {
    if (slug && slug !== this.slug()) void this.router.navigate(['/playground', slug]);
  }
  protected reset(): void {
    this.edits.set({});
    this.overrides.set({});
    this.token.set(null);
    this.disabled.set(false);
    this.color.set('');
    this.rtl.set(false);
    this.width.set('none');
    this.contrast.set('standard');
    this.mode.set(this.theme.resolvedMode());
    this.density.set(this.theme.density());
  }
}
