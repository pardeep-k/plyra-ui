import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  viewChild,
  Injector,
} from '@angular/core';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { plId } from '../core/a11y';
import { PlIcon } from '../core/icons';
import { PL_MESSAGES } from '../core/messages';
import { PL_LIST_POSITIONS } from '../overlays/popover';
import { PlIconButton } from '../actions/actions';
import { PlControl } from './control';
import { PlDate, plDate } from './date';

export interface PlDateRange {
  start: PlDate | null;
  end: PlDate | null;
}

/** A month of days. Arrow keys move by day and week, Page Up and Page Down by month, with Shift by year. */
@Component({
  selector: 'pl-calendar',
  imports: [PlIconButton],
  template: `<div class="pl-calendar">
    <header>
      <button
        type="button"
        plIconButton
        icon="chevron-left"
        size="sm"
        [label]="messages.previousMonth"
        (click)="moveMonth(-1)"
      ></button>
      <h3 [id]="headingId" aria-live="polite">{{ heading() }}</h3>
      <button
        type="button"
        plIconButton
        icon="chevron-right"
        size="sm"
        [label]="messages.nextMonth"
        (click)="moveMonth(1)"
      ></button>
    </header>
    <table role="grid" [attr.aria-labelledby]="headingId" (keydown)="onKey($event)">
      <thead>
        <tr>
          @for (day of weekdays(); track day.long) {
            <th scope="col" [attr.abbr]="day.long">{{ day.short }}</th>
          }
        </tr>
      </thead>
      <tbody>
        @for (week of weeks(); track $index) {
          <tr>
            @for (day of week; track $index) {
              @if (day) {
                <td
                  role="gridcell"
                  [attr.aria-selected]="isSelected(day)"
                  [attr.data-range]="inRange(day) || null"
                >
                  <button
                    type="button"
                    [attr.data-date]="day"
                    [tabindex]="day === cursor() ? 0 : -1"
                    [attr.aria-label]="full(day)"
                    [attr.aria-current]="day === today ? 'date' : null"
                    [attr.aria-disabled]="blocked(day) || null"
                    [attr.data-marked]="marked().includes(day) || null"
                    (click)="pick(day)"
                    (mouseenter)="hover.set(day)"
                  >
                    {{ +day.slice(8) }}
                  </button>
                </td>
              } @else {
                <td role="gridcell"></td>
              }
            }
          </tr>
        }
      </tbody>
    </table>
  </div>`,
  host: { class: 'pl-inline' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlCalendar {
  readonly value = model<PlDate | null>(null);
  /** Highlights a range instead of one day. Set by the range picker. */
  readonly range = input<PlDateRange>();
  readonly min = input<PlDate>();
  readonly max = input<PlDate>();
  /** Returns true for days that cannot be chosen. */
  readonly isBlocked = input<(date: PlDate) => boolean>(() => false);
  /** Days to mark with a dot. */
  readonly marked = input<PlDate[]>([]);
  /** 0 is Sunday, 1 is Monday. */
  readonly weekStart = input(1);
  readonly picked = output<PlDate>();
  protected readonly messages = inject(PL_MESSAGES);
  protected readonly today = plDate.today();
  protected readonly headingId = plId('pl-month');
  protected readonly hover = signal<PlDate | null>(null);
  private readonly locale = inject(LOCALE_ID);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  /** The day that holds keyboard focus. */
  protected readonly cursor = linkedSignal<PlDate>(() => {
    const start = this.value() ?? this.range()?.start ?? this.today;
    const min = this.min();
    const max = this.max();
    return min && start < min ? min : max && start > max ? max : start;
  });
  protected readonly heading = computed(() =>
    plDate.format(this.cursor(), this.locale, { month: 'long', year: 'numeric' }),
  );
  protected readonly weekdays = computed(() =>
    Array.from({ length: 7 }, (_, i) => {
      // 4 January 2026 was a Sunday.
      const day = plDate.addDays('2026-01-04', this.weekStart() + i);
      return {
        short: plDate.format(day, this.locale, { weekday: 'short' }).slice(0, 2),
        long: plDate.format(day, this.locale, { weekday: 'long' }),
      };
    }),
  );
  protected readonly weeks = computed(() => {
    const [year, month] = this.cursor().split('-').map(Number);
    const lead = (plDate.weekday(plDate.of(year, month, 1)) - this.weekStart() + 7) % 7;
    const cells: (PlDate | null)[] = [
      ...Array<null>(lead).fill(null),
      ...Array.from({ length: plDate.daysIn(year, month) }, (_, i) =>
        plDate.of(year, month, i + 1),
      ),
    ];
    // Always six rows, so the panel keeps its height from month to month.
    while (cells.length < 42) cells.push(null);
    return Array.from({ length: 6 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  });
  protected full(day: PlDate): string {
    return plDate.format(day, this.locale, { dateStyle: 'full' });
  }
  protected blocked(day: PlDate): boolean {
    return (
      (!!this.min() && day < this.min()!) ||
      (!!this.max() && day > this.max()!) ||
      this.isBlocked()(day)
    );
  }
  protected isSelected(day: PlDate): boolean {
    const range = this.range();
    return range ? day === range.start || day === range.end : day === this.value();
  }
  protected inRange(day: PlDate): boolean {
    const range = this.range();
    if (!range?.start) return false;
    const end = range.end ?? this.hover();
    return !!end && day > range.start && day < end;
  }
  protected pick(day: PlDate): void {
    if (this.blocked(day)) return;
    this.cursor.set(day);
    if (!this.range()) this.value.set(day);
    this.picked.emit(day);
  }
  protected moveMonth(by: number): void {
    this.cursor.update((day) => plDate.addMonths(day, by));
  }
  /** Moves keyboard focus to the current day. */
  focus(): void {
    afterNextRender(
      () => this.host.querySelector<HTMLElement>(`[data-date="${this.cursor()}"]`)?.focus(),
      { injector: this.injector },
    );
  }
  protected onKey(event: KeyboardEvent): void {
    const day = this.cursor();
    const column = (plDate.weekday(day) - this.weekStart() + 7) % 7;
    const rtl = getComputedStyle(this.host).direction === 'rtl' ? -1 : 1;
    const to: Record<string, () => PlDate> = {
      ArrowLeft: () => plDate.addDays(day, -rtl),
      ArrowRight: () => plDate.addDays(day, rtl),
      ArrowUp: () => plDate.addDays(day, -7),
      ArrowDown: () => plDate.addDays(day, 7),
      Home: () => plDate.addDays(day, -column),
      End: () => plDate.addDays(day, 6 - column),
      PageUp: () => plDate.addMonths(day, event.shiftKey ? -12 : -1),
      PageDown: () => plDate.addMonths(day, event.shiftKey ? 12 : 1),
    };
    if (!to[event.key]) return;
    event.preventDefault();
    this.cursor.set(to[event.key]());
    this.hover.set(this.cursor());
    this.focus();
  }
}

@Directive()
abstract class PickerBase<T> extends PlControl<T> {
  readonly min = input<PlDate>();
  readonly max = input<PlDate>();
  readonly isBlocked = input<(date: PlDate) => boolean>(() => false);
  readonly weekStart = input(1);
  readonly open = signal(false);
  protected readonly locale = inject(LOCALE_ID);
  protected readonly messages = inject(PL_MESSAGES);
  protected readonly positions = PL_LIST_POSITIONS;
  protected readonly calendar = viewChild(PlCalendar);
  protected readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');
  /** Typed text that is not an allowed date. It stays in the box until the value changes. */
  protected readonly invalidText = linkedSignal({
    source: () => this.value(),
    computation: () => '',
  });
  private readonly root = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected show(): void {
    this.open.set(true);
    setTimeout(() => this.calendar()?.focus());
  }
  protected hide(restore = true): void {
    this.open.set(false);
    if (restore) this.button().nativeElement.focus();
  }
  protected outside(event: MouseEvent): void {
    if (!this.root.contains(event.target as Node)) this.hide(false);
  }
  protected shown(date: PlDate | null | undefined): string {
    return date && plDate.valid(date) ? plDate.format(date, this.locale) : '';
  }
  protected allowed(date: PlDate): boolean {
    return (
      !(this.min() && date < this.min()!) &&
      !(this.max() && date > this.max()!) &&
      !this.isBlocked()(date)
    );
  }
  protected readonly example = computed(() => plDate.format('2026-03-09', this.locale));
}

/** A date you can type or pick from a calendar. */
@Component({
  selector: 'pl-date-picker',
  imports: [PlCalendar, PlIcon, CdkConnectedOverlay, CdkOverlayOrigin, CdkTrapFocus],
  template: `<div class="pl-input-group" cdkOverlayOrigin #origin="cdkOverlayOrigin">
      <input
        #box
        class="pl-input"
        type="text"
        autocomplete="off"
        [id]="controlId"
        [value]="invalidText() || shown(value())"
        [placeholder]="placeholder() || example()"
        [disabled]="isDisabled()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-describedby]="describedBy()"
        [attr.aria-invalid]="invalid() || !!invalidText() || null"
        (change)="typed(box)"
        (blur)="touched()"
        (keydown.arrowdown)="$event.preventDefault(); show()"
      />
      <span class="pl-input-suffix"
        ><button
          #button
          type="button"
          class="pl-input-button"
          aria-haspopup="dialog"
          [attr.aria-expanded]="open()"
          [disabled]="isDisabled()"
          [attr.aria-label]="messages.openCalendar"
          (click)="open() ? hide() : show()"
        >
          <pl-icon name="calendar" /></button
      ></span>
    </div>
    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="open()"
      [cdkConnectedOverlayPositions]="positions"
      (overlayOutsideClick)="outside($event)"
      (overlayKeydown)="$event.key === 'Escape' && hide()"
      (detach)="open.set(false)"
    >
      <div
        class="pl-popover"
        animate.leave="pl-leaving"
        data-padded="true"
        role="dialog"
        cdkTrapFocus
        [attr.aria-label]="messages.openCalendar"
      >
        <pl-calendar
          [value]="value()"
          [min]="min()"
          [max]="max()"
          [isBlocked]="isBlocked()"
          [weekStart]="weekStart()"
          (picked)="picked($event)"
        />
      </div>
    </ng-template>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlDatePicker extends PickerBase<PlDate | null> {
  readonly placeholder = input('');
  protected override emptyValue() {
    return null;
  }
  protected typed(box: HTMLInputElement): void {
    const text = box.value.trim();
    const date = text ? plDate.parse(text, this.locale) : null;
    if (text && (!date || !this.allowed(date))) {
      const control = this.formControl?.control;
      if (control && !control.hasValidator(this.readable)) control.addValidators(this.readable);
      // The old date must not be submitted while the box shows something else.
      this.value.set(null);
      this.invalidText.set(text);
      this.commit(null);
      return;
    }
    this.invalidText.set('');
    this.commit(date);
    box.value = this.shown(date);
  }
  private readonly readable = () => (this.invalidText() ? { date: true } : null);
  protected picked(date: PlDate): void {
    this.invalidText.set('');
    this.commit(date);
    this.hide();
  }
}

/** A start and end date, with optional shortcuts such as "Last 7 days". */
@Component({
  selector: 'pl-date-range-picker',
  imports: [PlCalendar, PlIcon, CdkConnectedOverlay, CdkOverlayOrigin, CdkTrapFocus],
  template: `<button
      #button
      type="button"
      class="pl-input pl-range-button"
      cdkOverlayOrigin
      #origin="cdkOverlayOrigin"
      aria-haspopup="dialog"
      [id]="controlId"
      [attr.aria-expanded]="open()"
      [disabled]="isDisabled()"
      [attr.aria-label]="buttonLabel()"
      [attr.aria-describedby]="describedBy()"
      (click)="open() ? hide() : show()"
      (blur)="touched()"
    >
      <span [class.pl-placeholder]="!value().start">{{ text() }}</span
      ><pl-icon name="calendar" />
    </button>
    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="open()"
      [cdkConnectedOverlayPositions]="positions"
      (overlayOutsideClick)="outside($event)"
      (overlayKeydown)="$event.key === 'Escape' && hide()"
      (detach)="open.set(false)"
    >
      <div
        class="pl-popover pl-range-panel"
        animate.leave="pl-leaving"
        data-padded="true"
        role="dialog"
        cdkTrapFocus
        [attr.aria-label]="messages.openCalendar"
      >
        @if (presets().length) {
          <ul class="pl-range-presets">
            @for (preset of presets(); track preset.label) {
              <li>
                <button
                  type="button"
                  class="pl-button"
                  data-variant="ghost"
                  data-size="sm"
                  (click)="usePreset(preset.range())"
                >
                  {{ preset.label }}
                </button>
              </li>
            }
          </ul>
        }
        <div>
          <pl-calendar
            [range]="draft() ?? value()"
            [min]="min()"
            [max]="max()"
            [isBlocked]="isBlocked()"
            [weekStart]="weekStart()"
            (picked)="picked($event)"
          />
          <p class="pl-hint" role="status">
            {{ draft() ? 'Now choose the end date' : 'Choose the start date' }}
          </p>
        </div>
      </div>
    </ng-template>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlDateRangePicker extends PickerBase<PlDateRange> {
  readonly placeholder = input('Choose dates');
  readonly presets = input<{ label: string; range: () => PlDateRange }[]>([]);
  protected readonly draft = signal<PlDateRange | null>(null);
  protected readonly text = computed(() => {
    const { start, end } = this.value();
    return start ? `${this.shown(start)} – ${this.shown(end)}` : this.placeholder();
  });
  protected readonly buttonLabel = computed(() =>
    this.label() ? `${this.label()}: ${this.text()}` : null,
  );
  protected override emptyValue(): PlDateRange {
    return { start: null, end: null };
  }
  protected override show(): void {
    this.draft.set(null);
    super.show();
  }
  protected picked(date: PlDate): void {
    const start = this.draft()?.start;
    if (!start) {
      this.draft.set({ start: date, end: null });
      return;
    }
    this.usePreset(date < start ? { start: date, end: start } : { start, end: date });
  }
  protected usePreset(range: PlDateRange): void {
    this.commit(range);
    this.draft.set(null);
    this.hide();
  }
}

/** A time from a list with even steps, or typed. The value is `HH:mm`. */
@Component({
  selector: 'pl-time-picker',
  imports: [PlIcon],
  template: `<div class="pl-input-group">
    <input
      #box
      class="pl-input"
      type="time"
      [id]="controlId"
      [value]="value() ?? ''"
      [min]="min()"
      [max]="max()"
      [step]="step() * 60"
      [disabled]="isDisabled()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-describedby]="describedBy()"
      [attr.aria-invalid]="invalid() || null"
      (input)="commit(box.value || null)"
      (keydown)="onKey($event)"
      (blur)="touched()"
    />
    <span class="pl-input-suffix"
      ><select
        class="pl-time-list"
        [attr.aria-label]="'Choose a time'"
        [disabled]="isDisabled()"
        [value]="value() ?? ''"
        (change)="commit($any($event.target).value)"
      >
        <option value="" disabled></option>
        @for (time of times(); track time) {
          <option [value]="time" [selected]="time === value()">{{ time }}</option>
        }</select
      ><pl-icon name="clock"
    /></span>
  </div>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlTimePicker extends PlControl<string | null> {
  readonly min = input('00:00');
  readonly max = input('23:59');
  /** Minutes between times in the list. */
  readonly step = input(30);
  protected readonly times = computed(() => {
    const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
    const out: string[] = [];
    for (let at = minutes(this.min()); at <= minutes(this.max()); at += Math.max(1, this.step()))
      out.push(
        `${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`,
      );
    return out;
  });
  protected override emptyValue() {
    return null;
  }
  protected onKey(event: KeyboardEvent): void {
    // Some browsers open their own clock on Space, which would cover this list.
    if (event.key === ' ') event.preventDefault();
  }
}
