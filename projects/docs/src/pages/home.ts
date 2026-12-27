import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  KL_FOUNDATIONS,
  KL_THEMES,
  KlButton,
  KlCard,
  KlChartContainer,
  KlCheckbox,
  KlCodeBlock,
  KlDatePicker,
  KlField,
  KlGrid,
  KlInput,
  KlStat,
  KlSwitch,
  KlBadge,
  KlProgressBar,
} from '@keel/ui';
import { DOCS } from '../content';

@Component({
  selector: 'docs-home',
  imports: [
    RouterLink,
    KlButton,
    KlCard,
    KlGrid,
    KlCodeBlock,
    KlStat,
    KlField,
    KlInput,
    KlDatePicker,
    KlCheckbox,
    KlSwitch,
    KlBadge,
    KlProgressBar,
    KlChartContainer,
  ],
  template: `<div class="docs-hero">
      <div class="docs-hero-text">
        <h1 class="kl-display-1">Keep every screen on an even keel.</h1>
        <p class="kl-body-lg">
          Keel is an Angular design system for products people work in all day: tokens, accessible
          components and whole patterns, with no other UI library underneath.
        </p>
        <p class="docs-hero-actions">
          <a klButton variant="solid" tone="primary" size="lg" routerLink="/guide/getting-started"
            >Get started</a
          ><a klButton size="lg" routerLink="/playground/button">Open the playground</a>
        </p>
      </div>
      <div class="docs-hero-demo">
        <kl-card heading="Dock booking" description="Dock 2, high water 09:30"
          ><span klCardActions klBadge="warning">Awaiting deposit</span>
          <div class="docs-form">
            <kl-field label="Vessel"><input klInput value="Calypso" /></kl-field
            ><kl-field label="Arrival"><kl-date-picker [value]="'2026-03-09'" /></kl-field>
            <kl-checkbox [value]="true">Hull survey on arrival</kl-checkbox
            ><kl-switch [value]="true">Send wind alerts</kl-switch
            ><kl-progress-bar label="Deposit received" [value]="40" /></div
        ></kl-card>
      </div>
    </div>
    <div class="docs-home-body">
      <section>
        <h2 class="kl-h2">What is inside</h2>
        <dl class="docs-facts">
          <div>
            <dt>{{ components }}</dt>
            <dd>components and layouts, each with guidance, API and keyboard notes</dd>
          </div>
          <div>
            <dt>{{ patterns }}</dt>
            <dd>patterns, from sign-in to file management</dd>
          </div>
          <div>
            <dt>{{ tokens }}</dt>
            <dd>tokens, with contrast checked in four themes</dd>
          </div>
        </dl>
      </section>
      <section>
        <h2 class="kl-h2">Made for dense, daily work</h2>
        <div klGrid minColumn="17rem" gap="4">
          <kl-stat
            label="Turnaround"
            value="6.2"
            unit="days"
            change="0.8 on last month"
            direction="down"
            tone="success"
          />
          <kl-stat
            label="Open orders"
            value="38"
            change="5 on last week"
            direction="up"
            tone="error"
          />
          <kl-stat
            label="Dock use"
            value="82"
            unit="%"
            change="3 points on last month"
            direction="up"
            tone="success"
          />
        </div>
        <kl-chart-container
          heading="Yard hours"
          description="Planned and worked, by month"
          [categories]="months"
          [series]="series"
        />
      </section>
      <section>
        <h2 class="kl-h2">Install and use</h2>
        <kl-code-block [code]="code" language="typescript" label="First component" />
      </section>
      <section>
        <h2 class="kl-h2">Where to go next</h2>
        <div klGrid minColumn="17rem" gap="4">
          @for (n of next; track n[0]) {
            <kl-card interactive
              ><h3 class="kl-h5">
                <a class="kl-card-link" [routerLink]="n[1]">{{ n[0] }}</a>
              </h3>
              <p>{{ n[2] }}</p></kl-card
            >
          }
        </div>
      </section>
    </div>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  protected readonly components = DOCS.filter((d) => d.category !== 'Patterns').length;
  protected readonly patterns = DOCS.length - this.components;
  protected readonly tokens =
    Object.keys(KL_THEMES.light).length +
    Object.values(KL_FOUNDATIONS).reduce((n, group) => n + Object.keys(group).length, 0);
  protected readonly months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  protected readonly series = [
    { name: 'Planned', values: [320, 300, 410, 460, 430, 500] },
    { name: 'Worked', values: [290, 340, 390, 510, 470, 480] },
  ];
  protected readonly next = [
    ['Components', '/components', 'Browse everything by purpose.'],
    ['Theme builder', '/theme-builder', 'Try your brand colour and copy the settings.'],
    ['Patterns', '/category/patterns', 'Start from a finished flow.'],
    ['Accessibility', '/guide/accessibility', 'What Keel handles, and what stays with you.'],
  ];
  protected readonly code = `import { bootstrapApplication } from '@angular/platform-browser';
import { KlButton, provideKeel } from '@keel/ui';

bootstrapApplication(App, { providers: [provideKeel()] });

@Component({
  selector: 'app-root',
  imports: [KlButton],
  template: \`<button klButton variant="solid" tone="primary">Save changes</button>\`,
})
export class App {}`;
}
