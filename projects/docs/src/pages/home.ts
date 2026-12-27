import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  PL_FOUNDATIONS,
  PL_THEMES,
  PlButton,
  PlCard,
  PlChartContainer,
  PlCheckbox,
  PlCodeBlock,
  PlDatePicker,
  PlField,
  PlGrid,
  PlInput,
  PlStat,
  PlSwitch,
  PlBadge,
  PlProgressBar,
} from '@plyra/ui';
import { DOCS } from '../content';

@Component({
  selector: 'docs-home',
  imports: [
    RouterLink,
    PlButton,
    PlCard,
    PlGrid,
    PlCodeBlock,
    PlStat,
    PlField,
    PlInput,
    PlDatePicker,
    PlCheckbox,
    PlSwitch,
    PlBadge,
    PlProgressBar,
    PlChartContainer,
  ],
  template: `<div class="docs-hero">
      <div class="docs-hero-text">
        <h1 class="pl-display-1">Build every screen from the same layers.</h1>
        <p class="pl-body-lg">
          Plyra is an Angular design system for products people work in all day: tokens, accessible
          components and whole patterns, with no other UI library underneath.
        </p>
        <p class="docs-hero-actions">
          <a plButton variant="solid" tone="primary" size="lg" routerLink="/guide/getting-started"
            >Get started</a
          ><a plButton size="lg" routerLink="/playground/button">Open the playground</a>
        </p>
      </div>
      <div class="docs-hero-demo">
        <pl-card heading="Dock booking" description="Dock 2, high water 09:30"
          ><span plCardActions plBadge="warning">Awaiting deposit</span>
          <div class="docs-form">
            <pl-field label="Vessel"><input plInput value="Calypso" /></pl-field
            ><pl-field label="Arrival"><pl-date-picker [value]="'2026-03-09'" /></pl-field>
            <pl-checkbox [value]="true">Hull survey on arrival</pl-checkbox
            ><pl-switch [value]="true">Send wind alerts</pl-switch
            ><pl-progress-bar label="Deposit received" [value]="40" /></div
        ></pl-card>
      </div>
    </div>
    <div class="docs-home-body">
      <section>
        <h2 class="pl-h2">What is inside</h2>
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
        <h2 class="pl-h2">Made for dense, daily work</h2>
        <div plGrid minColumn="17rem" gap="4">
          <pl-stat
            label="Turnaround"
            value="6.2"
            unit="days"
            change="0.8 on last month"
            direction="down"
            tone="success"
          />
          <pl-stat
            label="Open orders"
            value="38"
            change="5 on last week"
            direction="up"
            tone="error"
          />
          <pl-stat
            label="Dock use"
            value="82"
            unit="%"
            change="3 points on last month"
            direction="up"
            tone="success"
          />
        </div>
        <pl-chart-container
          heading="Yard hours"
          description="Planned and worked, by month"
          [categories]="months"
          [series]="series"
        />
      </section>
      <section>
        <h2 class="pl-h2">Install and use</h2>
        <pl-code-block [code]="code" language="typescript" label="First component" />
      </section>
      <section>
        <h2 class="pl-h2">Where to go next</h2>
        <div plGrid minColumn="17rem" gap="4">
          @for (n of next; track n[0]) {
            <pl-card interactive
              ><h3 class="pl-h5">
                <a class="pl-card-link" [routerLink]="n[1]">{{ n[0] }}</a>
              </h3>
              <p>{{ n[2] }}</p></pl-card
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
    Object.keys(PL_THEMES.light).length +
    Object.values(PL_FOUNDATIONS).reduce((n, group) => n + Object.keys(group).length, 0);
  protected readonly months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  protected readonly series = [
    { name: 'Planned', values: [320, 300, 410, 460, 430, 500] },
    { name: 'Worked', values: [290, 340, 390, 510, 470, 480] },
  ];
  protected readonly next = [
    ['Components', '/components', 'Browse everything by purpose.'],
    ['Theme builder', '/theme-builder', 'Try your brand colour and copy the settings.'],
    ['Patterns', '/category/patterns', 'Start from a finished flow.'],
    ['Accessibility', '/guide/accessibility', 'What Plyra handles, and what stays with you.'],
  ];
  protected readonly code = `import { bootstrapApplication } from '@angular/platform-browser';
import { PlButton, providePlyra } from '@plyra/ui';

bootstrapApplication(App, { providers: [providePlyra()] });

@Component({
  selector: 'app-root',
  imports: [PlButton],
  template: \`<button plButton variant="solid" tone="primary">Save changes</button>\`,
})
export class App {}`;
}
