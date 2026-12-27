import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import {
  PlBreadcrumbs,
  PlButton,
  PlCard,
  PlCodeBlock,
  PlGrid,
  PlIcon,
  PlLink,
  PlPage,
} from '@plyra/ui';
import { CATEGORIES, DOCS, bySlug } from '../content';
import { PLAY } from '../play';
import { ApiTable, Example, Mount, apiOf, controlsOf } from './shared';
import { NotFound } from './guide';

const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '-');
const INTRO: Record<string, string> = {
  Actions: 'Controls that make something happen.',
  Forms: 'Everything needed to collect and check answers.',
  Navigation: 'Ways to move around a product.',
  'Data display': 'Ways to show records, values and status.',
  'Feedback and overlays': 'Messages, dialogs and panels above the page.',
  Advanced: 'Editors, charts, boards and other tools for heavy work.',
  Layout: 'The building blocks of a page.',
  Patterns: 'Complete answers to common tasks, built from the components.',
};

@Component({
  selector: 'docs-list',
  imports: [PlPage, PlCard, PlGrid, RouterLink],
  template: `<pl-page [heading]="heading()" [description]="intro()" width="wide">
    @for (group of groups(); track group.name) {
      <section class="docs-section">
        @if (groups().length > 1) {
          <h2 class="pl-h3">{{ group.name }}</h2>
        }
        <div plGrid minColumn="16rem" gap="4">
          @for (d of group.items; track d.slug) {
            <pl-card interactive
              ><h3 class="pl-h5">
                <a class="pl-card-link" [routerLink]="'/components/' + d.slug">{{ d.name }}</a>
              </h3>
              <p>{{ d.summary }}</p></pl-card
            >
          }
        </div>
      </section>
    }
  </pl-page>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListPage {
  readonly category = input('');
  private readonly name = computed(() => CATEGORIES.find((c) => slugOf(c) === this.category()));
  protected readonly heading = computed(() =>
    this.name() === 'Layout' ? 'Layouts' : (this.name() ?? 'Components'),
  );
  protected readonly intro = computed(
    () =>
      INTRO[this.name() ?? ''] ??
      'Every component works with a keyboard, a screen reader and any theme.',
  );
  protected readonly groups = computed(() =>
    (this.name() ? [this.name()!] : CATEGORIES.filter((c) => c !== 'Patterns')).map((name) => ({
      name,
      items: DOCS.filter((d) => d.category === name),
    })),
  );
  constructor() {
    const title = inject(Title);
    effect(() => title.setTitle(`${this.heading()} · Plyra`));
  }
}

@Component({
  selector: 'docs-component',
  imports: [
    PlPage,
    PlBreadcrumbs,
    PlButton,
    PlIcon,
    PlLink,
    PlCodeBlock,
    RouterLink,
    Example,
    ApiTable,
    Mount,
    NotFound,
  ],
  template: `@if (doc(); as d) {
      <pl-page [heading]="d.name" [description]="d.summary" width="wide">
        <pl-breadcrumbs plPageBreadcrumbs [items]="trail()" />
        <ng-container plPageActions
          ><a plButton [routerLink]="'/playground/' + d.slug"
            ><pl-icon name="settings" />Open in playground</a
          ></ng-container
        >
        <div class="docs-columns">
          <div class="docs-article">
            <section id="examples">
              <h2 class="pl-h3">Example</h2>
              @for (e of d.examples; track e) {
                <docs-example [example]="e" />
              }
            </section>
            <section id="usage" class="docs-pair">
              <div>
                <h2 class="pl-h4">When to use</h2>
                <ul>
                  @for (t of d.use; track t) {
                    <li>{{ t }}</li>
                  }
                </ul>
              </div>
              <div>
                <h2 class="pl-h4">When not to use</h2>
                <ul>
                  @for (t of d.avoid; track t) {
                    <li>{{ t }}</li>
                  }
                </ul>
              </div>
            </section>
            <section id="anatomy">
              <h2 class="pl-h3">Anatomy</h2>
              <ol class="docs-anatomy">
                @for (t of d.anatomy; track t) {
                  <li>{{ t }}</li>
                }
              </ol>
            </section>
            <section id="variants">
              <h2 class="pl-h3">Variants and sizes</h2>
              @for (v of variants(); track v.name) {
                <h3 class="pl-h5">{{ v.name }}</h3>
                <div class="docs-gallery">
                  @for (value of v.values; track value) {
                    <div class="docs-specimen">
                      <span class="pl-caption">{{ value }}</span
                      ><docs-mount [play]="play()!" [inputs]="one(v.name, value)" />
                    </div>
                  }
                </div>
              } @empty {
                <p>It has no visual variants of its own. Its inputs are in the API below.</p>
              }
            </section>
            <section id="states">
              <h2 class="pl-h3">States</h2>
              <p>Hover, focus and pressed states show on the examples as you use them.</p>
              @if (states().length || nativeDisabled()) {
                <div class="docs-gallery">
                  @for (s of states(); track s.name) {
                    <div class="docs-specimen">
                      <span class="pl-caption">{{ s.name }}: {{ s.value }}</span
                      ><docs-mount [play]="play()!" [inputs]="one(s.name, s.value)" />
                    </div>
                  }
                  @if (nativeDisabled()) {
                    <div class="docs-specimen">
                      <span class="pl-caption">disabled</span
                      ><docs-mount [play]="play()!" [disabled]="true" />
                    </div>
                  }
                </div>
              }
            </section>
            <section id="api">
              <h2 class="pl-h3">API</h2>
              @if (api().length) {
                <pl-code-block [code]="importLine()" language="typescript" label="Import" />
              }
              @for (e of api(); track e.name) {
                <docs-api [entry]="e" />
              } @empty {
                <p>
                  This is used from code with the <code class="pl-code">PlDialogs</code> service.
                  The example shows every call. Options are described in the
                  <a plLink routerLink="/guide/developer-guidelines">developer guidelines</a>.
                </p>
              }
            </section>
            <section id="accessibility">
              <h2 class="pl-h3">Accessibility</h2>
              <ul>
                @for (t of d.a11y; track t) {
                  <li>{{ t }}</li>
                }
              </ul>
              @if (d.keys.length) {
                <div class="docs-scroll" tabindex="0" role="region" aria-label="Keyboard">
                  <table class="pl-table">
                    <thead>
                      <tr>
                        <th scope="col">Key</th>
                        <th scope="col">What it does</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (k of d.keys; track k[0]) {
                        <tr>
                          <th scope="row">{{ k[0] }}</th>
                          <td>{{ k[1] }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              } @else {
                <p>It has no keyboard behaviour of its own.</p>
              }
            </section>
            <section id="guidance" class="docs-pair">
              <div class="docs-do">
                <h2 class="pl-h4"><pl-icon name="check" />Do</h2>
                <ul>
                  @for (t of d.dos; track t) {
                    <li>{{ t }}</li>
                  }
                </ul>
              </div>
              <div class="docs-dont">
                <h2 class="pl-h4"><pl-icon name="close" />Don’t</h2>
                <ul>
                  @for (t of d.donts; track t) {
                    <li>{{ t }}</li>
                  }
                </ul>
              </div>
            </section>
          </div>
          <nav class="docs-toc" aria-label="On this page">
            <p class="pl-overline">On this page</p>
            @for (t of toc; track t[0]) {
              <a [routerLink]="[]" [fragment]="t[0]">{{ t[1] }}</a>
            }
          </nav>
        </div>
      </pl-page>
    } @else {
      <docs-not-found />
    }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComponentPage {
  readonly slug = input.required<string>();
  protected readonly toc = [
    ['examples', 'Example'],
    ['usage', 'When to use'],
    ['anatomy', 'Anatomy'],
    ['variants', 'Variants and sizes'],
    ['states', 'States'],
    ['api', 'API'],
    ['accessibility', 'Accessibility'],
    ['guidance', 'Do and don’t'],
  ];
  protected readonly doc = computed(() => bySlug(this.slug()));
  protected readonly api = computed(() => apiOf(this.doc()?.api ?? []));
  // Patterns show whole flows, so galleries of their parts would only repeat other pages.
  protected readonly play = computed(() =>
    this.doc()?.category === 'Patterns'
      ? undefined
      : (PLAY[this.slug()] ?? PLAY[this.doc()?.api[0] ?? '']),
  );
  private readonly controls = computed(() => controlsOf(this.api()[0], this.play()));
  protected readonly variants = computed(() =>
    this.controls()
      .filter((c) => c.values && c.type !== 'PlIconName' && c.name !== 'position')
      .map((c) => ({
        name: c.name,
        values:
          c.values!.length > 8
            ? c.values!.filter((v) => ['0', '2', '4', '8'].includes(v))
            : c.values!,
      })),
  );
  protected readonly states = computed(() =>
    this.controls()
      .filter(
        (c) =>
          c.control === 'switch' &&
          !(c.name === 'open' && this.doc()?.category === 'Feedback and overlays'),
      )
      .map((c) => ({
        name: c.name,
        value: !(this.play()?.inputs?.[c.name] ?? c.default === 'true'),
      })),
  );
  protected readonly nativeDisabled = computed(() =>
    ['button', 'input', 'select', 'textarea'].includes(this.play()?.tag ?? ''),
  );
  protected readonly importLine = computed(
    () =>
      `import { ${this.api()
        .map((e) => e.name)
        .join(', ')} } from '@plyra/ui';`,
  );
  protected readonly trail = computed(() => {
    const d = this.doc()!;
    return [{ label: d.category, route: `/category/${slugOf(d.category)}` }, { label: d.name }];
  });
  protected one = (name: string, value: unknown): Record<string, unknown> => ({ [name]: value });
  constructor() {
    const title = inject(Title);
    effect(() => title.setTitle(`${this.doc()?.name ?? 'Page not found'} · Plyra`));
  }
}
