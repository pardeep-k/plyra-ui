import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  PL_FOUNDATIONS,
  PL_THEMES,
  PlBadge,
  PlButton,
  PlCard,
  PlCell,
  PlChartContainer,
  PlCodeBlock,
  PlColumn,
  PlDataGrid,
  PlDonutChart,
  PlGrid,
  PlIcon,
  PlKanbanBoard,
  PlKanbanColumn,
  PlLineChart,
  PlStat,
} from '@plyra/ui';
import { DOCS } from '../content';
import { BookingDemo, MakeYours, Wake, calm } from './home-demo';

interface Job {
  id: string;
  vessel: string;
  work: string;
  hours: number;
  status: 'Planned' | 'In dock' | 'Done';
}

@Component({
  selector: 'docs-home',
  imports: [
    RouterLink,
    PlButton,
    PlCard,
    PlGrid,
    PlIcon,
    PlCodeBlock,
    PlStat,
    PlBadge,
    PlChartContainer,
    PlLineChart,
    PlDonutChart,
    PlDataGrid,
    PlCell,
    PlKanbanBoard,
    BookingDemo,
    MakeYours,
    Wake,
  ],
  template: `<div class="docs-hero" (pointermove)="tilt($event)" (pointerleave)="tilt(null)">
      <div class="docs-hero-text">
        <h1 class="pl-display-1">Build every screen from the same layers.</h1>
        <p class="pl-body-lg">
          Plyra is an Angular design system for products people work in all day: tokens, accessible
          components and whole patterns, with no other UI library underneath.
        </p>
        <p class="docs-hero-actions">
          <a plButton variant="solid" tone="primary" size="lg" routerLink="/guide/getting-started"
            >Get started</a
          ><a plButton size="lg" class="docs-star" href="https://github.com/pardeep-k/plyra-ui"
            ><pl-icon name="star" />Star on GitHub</a
          >
        </p>
        <pl-code-block [code]="install" language="text" label="Install" />
      </div>
      <docs-booking class="docs-hero-demo" />
    </div>
    <section class="docs-yours">
      <div>
        <h2 class="pl-h1">Make it yours</h2>
        <p>
          Pick a colour and the whole site changes, not only a preview. Text keeps its contrast in
          every one.
        </p>
      </div>
      <docs-make-yours />
    </section>
    <div class="docs-home-body">
      <section>
        <h2 class="pl-h1">Made for dense, daily work</h2>
        <div class="docs-wall">
          <div class="docs-wall-wide docs-wall-stats" docsWake (awake)="count()">
            <pl-stat
              label="Turnaround"
              [value]="at(6.2, 1)"
              unit="days"
              change="0.8 on last month"
              direction="down"
              tone="success"
            /><pl-stat
              label="Open orders"
              [value]="at(38)"
              change="5 on last week"
              direction="up"
              tone="error"
            /><pl-stat
              label="Dock use"
              [value]="at(82)"
              unit="%"
              change="3 points on last month"
              direction="up"
              tone="success"
            />
          </div>
          <div docsWake>
            <pl-data-grid
              label="Work orders"
              selectable
              [rows]="jobs"
              [columns]="columns"
              [rowId]="id"
              [pageSize]="6"
              [(selection)]="selection"
              ><ng-template plCell="status" let-row
                ><span [plBadge]="tones[$any(row).status]">{{
                  $any(row).status
                }}</span></ng-template
              ></pl-data-grid
            >
          </div>
          <div docsWake class="docs-draw">
            <pl-chart-container
              heading="Yard hours"
              description="Planned and worked, by month"
              categoryLabel="Month"
              [categories]="months"
              [series]="series"
              ><pl-line-chart label="Yard hours" [categories]="months" [series]="series"
            /></pl-chart-container>
          </div>
          <div docsWake>
            <pl-kanban-board label="Calypso refit" [(columns)]="board" />
          </div>
          <div docsWake>
            <pl-chart-container heading="Hours by trade" description="This week"
              ><pl-donut-chart label="Hours by trade" totalLabel="Hours" [data]="trades"
            /></pl-chart-container>
          </div>
        </div>
      </section>
      <section docsWake>
        <h2 class="pl-h1">What is inside</h2>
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
      <section docsWake>
        <h2 class="pl-h1">Install and use</h2>
        <pl-code-block [code]="code" language="typescript" label="First component" />
      </section>
      <section docsWake>
        <h2 class="pl-h1">Where to go next</h2>
        <div plGrid minColumn="15rem" gap="4">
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
  /** The lower layers lean a little away from the pointer. The form itself stays still. */
  protected tilt(event: PointerEvent | null): void {
    if (event && (event.pointerType !== 'mouse' || calm())) return;
    const style = document.documentElement.style;
    style.setProperty('--docs-x', event ? `${(0.5 - event.clientX / innerWidth) * 28}px` : '0px');
    style.setProperty('--docs-y', event ? `${(0.5 - event.clientY / innerHeight) * 20}px` : '0px');
  }
  protected readonly components = DOCS.filter((d) => d.category !== 'Patterns').length;
  protected readonly patterns = DOCS.length - this.components;
  protected readonly tokens =
    Object.keys(PL_THEMES.light).length +
    Object.values(PL_FOUNDATIONS).reduce((n, group) => n + Object.keys(group).length, 0);
  protected readonly install = 'npm install @plyra/ui @angular/cdk@22';

  /** How far the numbers have counted, from 0 to 1. */
  private readonly counted = signal(1);
  protected at(value: number, digits = 0): string {
    return (value * this.counted()).toFixed(digits);
  }
  protected count(): void {
    if (calm()) return;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, now - start) / 900);
      this.counted.set(1 - (1 - t) ** 3);
      if (t < 1) requestAnimationFrame(step);
    };
    step(start);
  }

  protected readonly months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  protected readonly series = [
    { name: 'Planned', values: [320, 300, 410, 460, 430, 500] },
    { name: 'Worked', values: [290, 340, 390, 510, 470, 480] },
  ];
  protected readonly trades = [
    { name: 'Hull', value: 148 },
    { name: 'Engine', value: 96 },
    { name: 'Coating', value: 72 },
    { name: 'Electrics', value: 41 },
  ];
  protected readonly jobs: Job[] = [
    { id: '1', vessel: 'Calypso', work: 'Hull survey', hours: 12, status: 'In dock' },
    { id: '2', vessel: 'Mistral', work: 'Replace anodes', hours: 6, status: 'Planned' },
    { id: '3', vessel: 'Selkie', work: 'Blast and prime', hours: 38, status: 'In dock' },
    { id: '4', vessel: 'Juno', work: 'Rudder bearing', hours: 21, status: 'Done' },
    { id: '5', vessel: 'Petrel', work: 'Engine service', hours: 16, status: 'Planned' },
    { id: '6', vessel: 'Aurora', work: 'Shaft alignment', hours: 27, status: 'Done' },
  ];
  protected readonly columns: PlColumn<Job>[] = [
    { key: 'vessel', header: 'Vessel', sortable: true },
    { key: 'work', header: 'Work', sortable: true },
    { key: 'hours', header: 'Hours', align: 'end', sortable: true, width: 90 },
    { key: 'status', header: 'Status', sortable: true, width: 120 },
  ];
  protected readonly tones = {
    Planned: 'neutral',
    'In dock': 'primary',
    Done: 'success',
  } as Record<string, 'neutral' | 'primary' | 'success'>;
  protected readonly id = (job: Job) => job.id;
  protected readonly selection = signal<string[]>(['3']);
  protected readonly board = signal<PlKanbanColumn[]>([
    {
      id: 'todo',
      title: 'To do',
      cards: [
        { id: '1', title: 'Replace anodes', tag: 'Hull' },
        { id: '2', title: 'Grease rudder stock', detail: 'Tomasz' },
      ],
    },
    {
      id: 'doing',
      title: 'In dock',
      cards: [{ id: '3', title: 'Blast and prime', tag: 'Coating' }],
    },
    { id: 'done', title: 'Done', cards: [{ id: '4', title: 'Pressure wash', detail: 'Ines' }] },
  ]);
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
