import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlCodeBlock, PlLink, PlPage, PlSearchField } from '@plyra/ui';
import { ExUtilitySpace, ExUtilityState } from '../examples/utilities';
import { SOURCES } from '../generated/sources';
import { STATES, UTILITIES } from '../generated/utilities';

const VARIANTS: Record<string, string> = {
  r: 'pl-md: for the screen, pl-in-md: for the container',
  s: 'pl-when-saving: and the other states',
  h: 'pl-hover:',
};

@Component({
  selector: 'docs-utilities',
  imports: [PlPage, PlSearchField, PlCodeBlock, PlLink, RouterLink, ExUtilityState, ExUtilitySpace],
  template: `<pl-page
    heading="Utility classes"
    description="Small classes that each do one thing, built from the design tokens."
    width="wide"
  >
    <p class="pl-m-0 pl-mb-8">
      Learn how they fit together in <a plLink routerLink="/guide/utilities">Using classes</a>.
    </p>
    <section class="docs-section">
      <h2 class="pl-h3">Classes that respond to state</h2>
      <p>Set one attribute, and the box, its colour and its message all follow.</p>
      <div class="docs-stage"><ex-utility-state /></div>
      <pl-code-block [code]="state" language="typescript" label="State example" />
    </section>
    <section class="docs-section">
      <h2 class="pl-h3">Classes that respond to their space</h2>
      <p>The columns depend on the width of the box around them, not on the screen.</p>
      <div class="docs-stage"><ex-utility-space /></div>
      <pl-code-block [code]="space" language="typescript" label="Space example" />
    </section>
    <section class="docs-section">
      <h2 class="pl-h3">States</h2>
      <dl class="pl-m-0 pl-grid pl-cols-fit pl-gap-4">
        @for (s of states; track s.name) {
          <div>
            <dt>
              <code>pl-when-{{ s.name }}:</code>
            </dt>
            <dd class="pl-m-0 pl-text-muted">{{ s.meaning }}</dd>
          </div>
        }
      </dl>
    </section>
    <h2 class="pl-h3 pl-mt-10">All classes</h2>
    <div class="docs-filter">
      <pl-search-field label="Find a class" placeholder="Find a class" [(value)]="query" />
      <p role="status">{{ total() }} classes</p>
    </div>
    @for (g of groups(); track g.title) {
      <section class="docs-section">
        <h3 class="pl-h4">{{ g.title }}</h3>
        @if (g.note) {
          <p>{{ g.note }}</p>
        }
        @if (g.variants) {
          <p class="pl-text-muted">Also with {{ also(g.variants) }}.</p>
        }
        <dl class="docs-classes">
          @for (c of g.classes; track c[0]) {
            <div>
              <dt>
                <code>pl-{{ c[0] }}</code>
              </dt>
              <dd>{{ c[1] }}</dd>
            </div>
          }
        </dl>
      </section>
    }
  </pl-page>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UtilitiesPage {
  protected readonly state = SOURCES['ExUtilityState'];
  protected readonly space = SOURCES['ExUtilitySpace'];
  protected readonly states = STATES;
  protected readonly query = signal('');
  protected readonly groups = computed(() => {
    const words = this.query().toLowerCase().trim().split(/\s+/);
    return UTILITIES.map((g) => ({
      ...g,
      classes: g.classes.filter((c) => {
        const text = `${g.title} pl-${c[0]} ${c[1]}`.toLowerCase();
        return words.every((w) => text.includes(w));
      }),
    })).filter((g) => g.classes.length);
  });
  protected readonly total = computed(() =>
    this.groups().reduce((n, g) => n + g.classes.length, 0),
  );
  protected also(variants: string): string {
    return [...variants].map((v) => VARIANTS[v]).join('; ');
  }
}
