import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  signal,
} from '@angular/core';
import { KlIcon } from '../core/icons';
import { klId } from '../core/a11y';

export interface KlSeries {
  name: string;
  values: (number | null)[];
}
const color = (index: number) => `var(--kl-chart-${index + 1})`;
/** Round axis steps: 0, 20, 40 rather than 0, 17, 34. */
export function klTicks(min: number, max: number, count = 4): number[] {
  const span = max - min || Math.abs(max) || 1;
  // Data that is all one value still needs a scale with some height.
  const top = max > min ? max : min + span;
  const raw = span / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= raw)!;
  const start = Math.floor(min / step) * step;
  const out: number[] = [];
  for (let i = 0; start + i * step < top + step * 0.999; i++)
    out.push(+(start + i * step).toFixed(10));
  return out;
}

/** Title, legend and a table view around any chart. */
@Component({
  selector: 'kl-chart-container',
  imports: [KlIcon],
  template: `<figure class="kl-chart-container" [attr.aria-labelledby]="id">
    <figcaption>
      <div>
        <h3 class="kl-card-title" [id]="id">{{ heading() }}</h3>
        @if (description()) {
          <p class="kl-hint">{{ description() }}</p>
        }
      </div>
      @if (series().length) {
        <button
          type="button"
          class="kl-button"
          data-variant="ghost"
          data-size="sm"
          [attr.aria-pressed]="table()"
          (click)="table.set(!table())"
        >
          <kl-icon [name]="table() ? 'chart' : 'table'" />{{
            table() ? 'Show chart' : 'Show table'
          }}
        </button>
      }
    </figcaption>
    @if (table()) {
      <div class="kl-table-container" tabindex="0" role="region" [attr.aria-labelledby]="id">
        <table class="kl-table">
          <thead>
            <tr>
              <th scope="col">{{ categoryLabel() }}</th>
              @for (s of series(); track s.name) {
                <th scope="col" data-align="end">{{ s.name }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (category of categories(); track $index; let i = $index) {
              <tr>
                <th scope="row">{{ category }}</th>
                @for (s of series(); track s.name) {
                  <td data-align="end">{{ show(s.values[i]) }}</td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
    } @else {
      @if (series().length > 1) {
        <ul class="kl-legend">
          @for (s of series(); track s.name; let i = $index) {
            <li><span [style.background]="colorOf(i)"></span>{{ s.name }}</li>
          }
        </ul>
      }
      <ng-content />
    }
  </figure>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlChartContainer {
  readonly heading = input.required<string>();
  readonly description = input('');
  readonly categories = input<string[]>([]);
  readonly categoryLabel = input('Category');
  readonly series = input<KlSeries[]>([]);
  readonly format = input<(value: number) => string>((value) => value.toLocaleString());
  /** Whether the table is showing instead of the chart. */
  readonly table = model(false);
  protected readonly id = klId('kl-chart');
  protected readonly colorOf = color;
  protected show(value: number | null | undefined): string {
    return value == null ? '—' : this.format()(value);
  }
}

const M = { top: 12, right: 12, bottom: 24, left: 44 };
@Directive()
abstract class ChartBase {
  readonly categories = input.required<string[]>();
  /** Up to six series. Colours follow the order here, so keep it fixed. */
  readonly series = input.required<KlSeries[]>();
  /** What the chart shows, for screen readers. */
  readonly label = input.required<string>();
  readonly height = input(240, { transform: numberAttribute });
  readonly format = input<(value: number) => string>((value) => value.toLocaleString());
  protected readonly width = signal(560);
  protected readonly active = signal<number | null>(null);
  protected readonly m = M;
  protected readonly colorOf = color;
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected stacked(): boolean {
    return false;
  }
  protected readonly ticks = computed(() => {
    const series = this.series();
    const totals = this.stacked()
      ? this.categories().map((_, i) => series.reduce((sum, s) => sum + (s.values[i] ?? 0), 0))
      : series.flatMap((s) => s.values.filter((v): v is number => v != null));
    return klTicks(Math.min(0, ...totals), Math.max(0, ...totals));
  });
  protected readonly band = computed(
    () => (this.width() - M.left - M.right) / Math.max(1, this.categories().length),
  );
  protected y(value: number): number {
    const ticks = this.ticks();
    const [low, high] = [ticks[0], ticks.at(-1)!];
    return M.top + (1 - (value - low) / (high - low || 1)) * (this.height() - M.top - M.bottom);
  }
  protected x(index: number): number {
    return M.left + this.band() * (index + 0.5);
  }
  /** Shows every nth label so they never collide. */
  protected readonly every = computed(() => {
    const longest = Math.max(1, ...this.categories().map((c) => c.length));
    return Math.max(1, Math.ceil((longest * 7 + 12) / this.band()));
  });
  protected readonly tip = computed(() => {
    const index = this.active();
    if (index === null || index >= this.categories().length) return null;
    return {
      title: this.categories()[index],
      rows: this.series().map((s, i) => ({
        name: s.name,
        value: s.values[index] == null ? '—' : this.format()(s.values[index]!),
        color: color(i),
      })),
      left: this.x(index),
      flip: this.x(index) > this.width() / 2,
    };
  });
  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(
        ([entry]) => entry.contentRect.width && this.width.set(Math.round(entry.contentRect.width)),
      );
      observer.observe(this.host);
      destroy.onDestroy(() => observer.disconnect());
    });
  }
  protected onMove(event: PointerEvent): void {
    const left = event.clientX - this.host.getBoundingClientRect().left;
    this.active.set(
      Math.min(
        this.categories().length - 1,
        Math.max(0, Math.floor((left - M.left) / this.band())),
      ),
    );
  }
  protected onKey(event: KeyboardEvent): void {
    const last = this.categories().length - 1;
    const at = this.active();
    const to: Record<string, number | null> = {
      ArrowRight: at === null ? 0 : Math.min(last, at + 1),
      ArrowLeft: at === null ? last : Math.max(0, at - 1),
      Home: 0,
      End: last,
      Escape: null,
    };
    if (!(event.key in to)) return;
    event.preventDefault();
    this.active.set(to[event.key]);
  }
}
const AXES = `@for (tick of ticks(); track tick) { <line class="kl-chart-grid" [attr.x1]="m.left" [attr.x2]="width() - m.right" [attr.y1]="y(tick)" [attr.y2]="y(tick)" [attr.data-zero]="tick === 0 || null" /><text class="kl-chart-label" text-anchor="end" [attr.x]="m.left - 8" [attr.y]="y(tick) + 4">{{ format()(tick) }}</text> }
  @for (category of categories(); track $index; let i = $index) { @if (i % every() === 0) { <text class="kl-chart-label" text-anchor="middle" [attr.x]="x(i)" [attr.y]="height() - 6">{{ category }}</text> } }`;
const TIP = `@if (tip(); as t) { <div class="kl-chart-tip" role="status" [style.left.px]="t.left" [attr.data-flip]="t.flip || null"><p>{{ t.title }}</p><ul>@for (row of t.rows; track row.name) { <li><span [style.background]="row.color"></span><strong>{{ row.value }}</strong> {{ row.name }}</li> }</ul></div> }`;
const HOST = {
  class: 'kl-chart',
  tabindex: '0',
  role: 'group',
  '[attr.aria-label]': 'label() + ". Use the arrow keys to read values."',
  '(pointermove)': 'onMove($event)',
  '(pointerleave)': 'active.set(null)',
  '(blur)': 'active.set(null)',
  '(keydown)': 'onKey($event)',
};

/** Change over time for one or more series. */
@Component({
  selector: 'kl-line-chart',
  template: `<svg aria-hidden="true" [attr.width]="width()" [attr.height]="height()">
      ${AXES}
      @if (active() !== null) {
        <line
          class="kl-chart-cross"
          [attr.x1]="x(active()!)"
          [attr.x2]="x(active()!)"
          [attr.y1]="m.top"
          [attr.y2]="height() - m.bottom"
        />
      }
      @for (s of series(); track s.name; let i = $index) {
        @if (area() && series().length === 1) {
          <path class="kl-chart-area" [attr.d]="areaPath(s)" [style.fill]="colorOf(i)" />
        }
        <path class="kl-chart-line" [attr.d]="path(s)" [style.stroke]="colorOf(i)" />
        @if (active() !== null && s.values[active()!] != null) {
          <circle
            class="kl-chart-dot"
            r="4.5"
            [attr.cx]="x(active()!)"
            [attr.cy]="y(s.values[active()!]!)"
            [style.fill]="colorOf(i)"
          />
        }
      }</svg
    >${TIP}`,
  host: HOST,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlLineChart extends ChartBase {
  /** Fills under the line. Only for a single series. */
  readonly area = input(false, { transform: booleanAttribute });
  protected path(series: KlSeries): string {
    // A missing value breaks the line instead of drawing a false slope.
    let pen = false;
    return series.values
      .map((v, i) => {
        if (v == null) {
          pen = false;
          return '';
        }
        const part = `${pen ? 'L' : 'M'}${this.x(i)},${this.y(v)}`;
        pen = true;
        return part;
      })
      .join('');
  }
  protected areaPath(series: KlSeries): string {
    const runs: number[][] = [];
    series.values.forEach((v, i) =>
      v == null ? undefined : runs.at(-1)?.at(-1) === i - 1 ? runs.at(-1)!.push(i) : runs.push([i]),
    );
    return runs
      .map(
        (run) =>
          `M${this.x(run[0])},${this.y(0)}${run.map((i) => `L${this.x(i)},${this.y(series.values[i]!)}`).join('')}L${this.x(run.at(-1)!)},${this.y(0)}Z`,
      )
      .join('');
  }
}

/** Compares amounts between categories, side by side or stacked. */
@Component({
  selector: 'kl-bar-chart',
  template: `<svg aria-hidden="true" [attr.width]="width()" [attr.height]="height()">
      ${AXES}
      @for (bar of bars(); track $index) {
        <path
          class="kl-chart-bar"
          [attr.d]="bar.d"
          [style.fill]="colorOf(bar.series)"
          [attr.data-dim]="(active() !== null && active() !== bar.index) || null"
        />
      }</svg
    >${TIP}`,
  host: HOST,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlBarChart extends ChartBase {
  readonly stack = input(false, { transform: booleanAttribute });
  protected override stacked(): boolean {
    return this.stack();
  }
  protected readonly bars = computed(() => {
    const series = this.series();
    const slots = this.stack() ? 1 : series.length;
    const size = Math.max(2, Math.min(24, (this.band() * 0.76 - 2 * (slots - 1)) / slots));
    const out: { d: string; series: number; index: number }[] = [];
    this.categories().forEach((_, index) => {
      let base = 0;
      const last = series.findLastIndex((s) => (s.values[index] ?? 0) !== 0);
      series.forEach((s, i) => {
        const value = s.values[index];
        if (!value) return;
        const left =
          this.x(index) -
          (slots * size + 2 * (slots - 1)) / 2 +
          (this.stack() ? 0 : i * (size + 2));
        const from = this.y(base);
        const to = this.y(base + value);
        if (this.stack()) base += value;
        const gap = this.stack() && i !== last ? 2 : 0;
        const up = to <= from;
        const height = Math.max(1, Math.abs(from - to) - gap);
        const r = this.stack() && i !== last ? 0 : Math.min(4, height, size / 2);
        const end = up ? from - height : from + height;
        const inner = up ? end + r : end - r;
        out.push({
          series: i,
          index,
          d: `M${left},${from}V${inner}Q${left},${end} ${left + r},${end}H${left + size - r}Q${left + size},${end} ${left + size},${inner}V${from}Z`,
        });
      });
    });
    return out;
  });
}

/** Parts of a whole, for two to six parts. */
@Component({
  selector: 'kl-donut-chart',
  template: `<svg viewBox="0 0 120 120" role="img" [attr.aria-label]="label() + ': ' + summary()">
      @for (slice of slices(); track slice.name; let i = $index) {
        <circle
          cx="60"
          cy="60"
          r="50"
          pathLength="100"
          [style.stroke]="colorOf(i)"
          [attr.stroke-dasharray]="slice.length + ' ' + (100 - slice.length)"
          [attr.stroke-dashoffset]="-slice.start"
          [attr.data-dim]="(active() !== null && active() !== i) || null"
          (pointerenter)="active.set(i)"
          (pointerleave)="active.set(null)"
        />
      }
      <text class="kl-donut-value" x="60" y="62" text-anchor="middle">
        {{ format()(active() === null ? total() : slices()[active()!].value) }}
      </text>
      <text class="kl-donut-label" x="60" y="76" text-anchor="middle">
        {{ active() === null ? totalLabel() : slices()[active()!].name }}
      </text>
    </svg>
    <ul class="kl-donut-legend">
      @for (slice of slices(); track slice.name; let i = $index) {
        <li (pointerenter)="active.set(i)" (pointerleave)="active.set(null)">
          <span [style.background]="colorOf(i)"></span>{{ slice.name
          }}<strong>{{ slice.percent }}%</strong>
        </li>
      }
    </ul>`,
  host: { class: 'kl-donut' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlDonutChart {
  readonly data = input.required<{ name: string; value: number }[]>();
  readonly label = input.required<string>();
  readonly totalLabel = input('Total');
  readonly format = input<(value: number) => string>((value) => value.toLocaleString());
  protected readonly active = signal<number | null>(null);
  protected readonly colorOf = color;
  protected readonly total = computed(() => this.data().reduce((sum, d) => sum + d.value, 0));
  protected readonly slices = computed(() => {
    let at = 0;
    return this.data().map((d) => {
      const share = (d.value / (this.total() || 1)) * 100;
      const slice = {
        ...d,
        percent: Math.round(share),
        start: at,
        length: Math.max(0, share - 0.8),
      };
      at += share;
      return slice;
    });
  });
  protected readonly summary = computed(() =>
    this.slices()
      .map((s) => `${s.name} ${s.percent}%`)
      .join(', '),
  );
}

/** A small trend beside a number. */
@Component({
  selector: 'kl-sparkline',
  template: `<svg
    viewBox="0 0 100 28"
    preserveAspectRatio="none"
    role="img"
    [attr.aria-label]="label()"
  >
    <path [attr.d]="path()" />
  </svg>`,
  host: { class: 'kl-sparkline' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlSparkline {
  readonly values = input.required<number[]>();
  /** The trend in words, such as "Rising over 30 days". */
  readonly label = input.required<string>();
  protected readonly path = computed(() => {
    const values = this.values();
    const low = Math.min(...values);
    const span = Math.max(...values) - low || 1;
    return values
      .map(
        (v, i) =>
          `${i ? 'L' : 'M'}${(i / Math.max(1, values.length - 1)) * 100},${26 - ((v - low) / span) * 24}`,
      )
      .join('');
  });
}

/** A titled tile for a dashboard, with its own loading and error states. */
@Component({
  selector: 'kl-dashboard-widget',
  imports: [KlIcon],
  template: `<section
    class="kl-card kl-widget"
    [attr.aria-labelledby]="id"
    [attr.aria-busy]="state() === 'loading'"
  >
    <header class="kl-card-header">
      <div>
        <h3 class="kl-card-title" [id]="id">{{ heading() }}</h3>
        @if (description()) {
          <p class="kl-hint">{{ description() }}</p>
        }
      </div>
      <ng-content select="[klWidgetActions]" />
    </header>
    <div class="kl-card-body">
      @switch (state()) {
        @case ('loading') {
          <span class="kl-skeleton" data-shape="block"></span
          ><span class="kl-visually-hidden" role="status">Loading {{ heading() }}</span>
        }
        @case ('error') {
          <p class="kl-error" role="alert"><kl-icon name="error" />{{ errorText() }}</p>
          <ng-content select="[klWidgetRetry]" />
        }
        @default {
          <ng-content />
        }
      }
    </div>
  </section>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlDashboardWidget {
  readonly heading = input.required<string>();
  readonly description = input('');
  readonly state = input<'ready' | 'loading' | 'error'>('ready');
  readonly errorText = input('This could not be loaded.');
  protected readonly id = klId('kl-widget');
}
