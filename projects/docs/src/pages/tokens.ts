import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  KL_BREAKPOINTS,
  KL_DENSITIES,
  KL_FOUNDATIONS,
  KL_ICONS,
  KL_PALETTE,
  KL_THEMES,
  KlIcon,
  KlLink,
  KlPage,
  KlSearchField,
  KlTheme,
  KlToasts,
} from '@keel/ui';
import { RouterLink } from '@angular/router';

const LABELS: Record<string, string> = {
  typography: 'Typography',
  spacing: 'Spacing',
  sizing: 'Sizing',
  icons: 'Icon sizes',
  radius: 'Radius',
  borders: 'Borders and focus',
  elevation: 'Elevation',
  layers: 'Z-index',
  containers: 'Containers',
  grid: 'Grid',
  motion: 'Motion',
  opacity: 'Opacity',
};
type Demo = (name: string, value: string) => Record<string, string>;
const DEMO: Record<string, Demo> = {
  spacing: (n) => ({ width: `var(--kl-${n})`, height: '0.75rem', background: 'var(--kl-primary)' }),
  radius: (n) => ({
    width: '2.5rem',
    height: '2.5rem',
    border: '2px solid var(--kl-primary)',
    'border-radius': `var(--kl-${n})`,
  }),
  elevation: (n) => ({
    width: '3.5rem',
    height: '2.5rem',
    background: 'var(--kl-surface-raised)',
    'box-shadow': `var(--kl-${n})`,
  }),
  opacity: (n) => ({
    width: '2.5rem',
    height: '1.5rem',
    background: 'var(--kl-primary)',
    opacity: `var(--kl-${n})`,
  }),
};
const copy = (toasts: KlToasts, text: string) =>
  navigator.clipboard.writeText(text).then(
    () => toasts.show({ message: `Copied ${text}`, tone: 'success' }),
    () =>
      toasts.show({
        message: 'The browser blocked copying. Select the text instead.',
        tone: 'error',
      }),
  );

@Component({
  selector: 'docs-tokens',
  imports: [KlPage, KlSearchField, KlLink, RouterLink],
  template: `<kl-page
    heading="Design tokens"
    description="Every value the components use. Choose a name to copy its CSS variable."
    width="wide"
  >
    <div class="docs-filter">
      <kl-search-field label="Find a token" placeholder="Find a token" [(value)]="query" />
      <p role="status">{{ total() }} tokens</p>
    </div>
    @if (roles().length) {
      <section class="docs-section">
        <h2 class="kl-h3">Colour roles</h2>
        <p>
          Values for the {{ theme.resolvedMode() }} theme. Change the theme in display settings to
          see the others.
        </p>
        <ul class="docs-swatches">
          @for (r of roles(); track r[0]) {
            <li>
              <button type="button" (click)="copy('var(--kl-' + r[0] + ')')">
                <span class="docs-swatch" [style.background]="'var(--kl-' + r[0] + ')'"></span
                ><code>{{ r[0] }}</code
                ><span class="kl-caption">{{ r[1] }}</span>
              </button>
            </li>
          }
        </ul>
      </section>
    }
    @for (g of groups(); track g.name) {
      <section class="docs-section" [id]="g.name">
        <h2 class="kl-h3">{{ g.label }}</h2>
        <div class="docs-scroll" tabindex="0" role="region" [attr.aria-label]="g.label">
          <table class="kl-table">
            <thead>
              <tr>
                <th scope="col">Token</th>
                <th scope="col">Value</th>
                @if (!!g.demo) {
                  <th scope="col">Shown</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (t of g.items; track t[0]) {
                <tr>
                  <th scope="row">
                    <button
                      type="button"
                      class="docs-copy"
                      (click)="copy('var(--kl-' + t[0] + ')')"
                    >
                      --kl-{{ t[0] }}
                    </button>
                  </th>
                  <td>
                    <code>{{ t[1] }}</code>
                  </td>
                  @if (!!g.demo) {
                    <td>
                      <span class="docs-shown" [style]="g.demo(t[0], t[1])">{{
                        g.name === 'typography' ? 'Keel' : ''
                      }}</span>
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    }
    @if (!query()) {
      <section class="docs-section">
        <h2 class="kl-h3">Density</h2>
        <div class="docs-scroll" tabindex="0" role="region" aria-label="Density">
          <table class="kl-table">
            <thead>
              <tr>
                <th scope="col">Token</th>
                <th scope="col">Compact</th>
                <th scope="col">Comfortable</th>
                <th scope="col">Spacious</th>
              </tr>
            </thead>
            <tbody>
              @for (d of density; track d[0]) {
                <tr>
                  <th scope="row">
                    <code>--kl-{{ d[0] }}</code>
                  </th>
                  <td>{{ d[1] }}</td>
                  <td>{{ d[2] }}</td>
                  <td>{{ d[3] }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
      <section class="docs-section">
        <h2 class="kl-h3">Breakpoints</h2>
        <p>
          CSS cannot read variables in media queries, so these are also exported as
          <code class="kl-code">KL_BREAKPOINTS</code>.
        </p>
        <ul>
          @for (b of breakpoints; track b[0]) {
            <li>
              <strong>{{ b[0] }}</strong> from {{ b[1] }}px
            </li>
          }
        </ul>
      </section>
      <section class="docs-section">
        <h2 class="kl-h3">Palette</h2>
        <p>
          The raw colours behind the roles. Use roles in components; see
          <a klLink routerLink="/guide/theming">Theming</a>.
        </p>
        @for (p of palette; track p.name) {
          <h3 class="kl-h5">{{ p.name }}</h3>
          <div class="docs-scale">
            @for (s of p.steps; track s[0]) {
              <div>
                <span class="docs-swatch" [style.background]="s[1]"></span
                ><span class="kl-caption">{{ s[0] }}</span>
              </div>
            }
          </div>
        }
      </section>
    }
    @if (!total()) {
      <p>No token matches “{{ query() }}”.</p>
    }
  </kl-page>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TokensPage {
  private readonly toasts = inject(KlToasts);
  protected readonly theme = inject(KlTheme);
  protected readonly query = signal<string>('');
  private readonly match = (name: string) =>
    name.includes(
      this.query()
        .trim()
        .toLowerCase()
        .replace(/^--kl-/, ''),
    );
  protected readonly roles = computed(
    () =>
      Object.entries(KL_THEMES[this.theme.resolvedMode()]).filter(([n]) => this.match(n)) as [
        string,
        string,
      ][],
  );
  protected readonly groups = computed(() =>
    Object.entries(KL_FOUNDATIONS)
      .map(([name, values]) => ({
        name,
        label: LABELS[name] ?? name,
        items: Object.entries(values).filter(([n]) => this.match(n)) as [string, string][],
        demo: (name === 'typography' ? this.type : DEMO[name]) as Demo | undefined,
      }))
      .filter((g) => g.items.length),
  );
  protected readonly total = computed(
    () => this.roles().length + this.groups().reduce((n, g) => n + g.items.length, 0),
  );
  protected readonly density = Object.keys(KL_DENSITIES.comfortable).map((k) => [
    k,
    ...(['compact', 'comfortable', 'spacious'] as const).map(
      (d) => (KL_DENSITIES[d] as Record<string, string>)[k],
    ),
  ]);
  protected readonly breakpoints = Object.entries(KL_BREAKPOINTS);
  protected readonly palette = Object.entries(KL_PALETTE).map(([name, steps]) => ({
    name,
    steps: Object.entries(steps),
  }));
  protected copy = (text: string) => copy(this.toasts, text);
  private readonly type = (n: string): Record<string, string> => {
    const v = `var(--kl-${n})`;
    if (n.startsWith('font')) return { 'font-family': v };
    if (n.startsWith('weight')) return { 'font-weight': v };
    if (n.startsWith('leading')) return { 'line-height': v };
    if (n.startsWith('tracking')) return { 'letter-spacing': v };
    return n === 'display-stretch' ? { 'font-stretch': v } : { 'font-size': v };
  };
}

@Component({
  selector: 'docs-icons',
  imports: [KlPage, KlSearchField, KlIcon],
  template: `<kl-page
    heading="Icons"
    description="Square-ended line icons on a 24px grid. Choose one to copy its tag."
    width="wide"
  >
    <div class="docs-filter">
      <kl-search-field label="Find an icon" placeholder="Find an icon" [(value)]="query" />
      <p role="status">{{ icons().length }} icons</p>
    </div>
    <ul class="docs-icons">
      @for (i of icons(); track i) {
        <li>
          <button type="button" (click)="copy(i)">
            <kl-icon [name]="i" size="lg" /><span>{{ i }}</span>
          </button>
        </li>
      }
    </ul>
    @if (!icons().length) {
      <p>No icon matches “{{ query() }}”.</p>
    }
  </kl-page>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconsPage {
  private readonly toasts = inject(KlToasts);
  protected readonly query = signal<string>('');
  protected readonly icons = computed(() =>
    Object.keys(KL_ICONS).filter((i) => i.includes(this.query().trim().toLowerCase())),
  );
  protected copy = (name: string) => copy(this.toasts, `<kl-icon name="${name}" />`);
}
