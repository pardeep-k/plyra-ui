import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  viewChild,
  Directive,
} from '@angular/core';
import { plId, PlRovingFocus } from '../core/a11y';
import { PlIcon, PlIconName } from '../core/icons';
import { plGlide } from '../core/motion';
import { PL_MESSAGES } from '../core/messages';
import { clamp } from '../core/util';
import { PlControl } from './control';

export interface PlOption<T = string> {
  value: T;
  label: string;
  hint?: string;
  icon?: PlIconName;
  disabled?: boolean;
  /** Options with the same group are listed under one heading. */
  group?: string;
}

/** A single yes or no choice, or one item of a list. */
@Component({
  selector: 'pl-checkbox',
  template: `<label class="pl-choice">
    <input
      #box
      type="checkbox"
      class="pl-checkbox"
      [checked]="value()"
      [disabled]="isDisabled()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-describedby]="hint() ? hintId : describedBy()"
      [attr.aria-invalid]="invalid() || null"
      (change)="toggle(box.checked)"
      (blur)="touched()"
    />
    <span class="pl-choice-text"
      ><span><ng-content /></span>
      @if (hint()) {
        <span class="pl-hint" [id]="hintId">{{ hint() }}</span>
      }
    </span>
  </label>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlCheckbox extends PlControl<boolean> {
  /** Shows a dash, for a parent whose items are partly chosen. */
  readonly indeterminate = input(false, { transform: booleanAttribute });
  readonly hint = input('');
  protected readonly hintId = plId('pl-hint');
  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  constructor() {
    super();
    effect(() => {
      this.value();
      this.box().nativeElement.indeterminate = this.indeterminate();
    });
  }
  protected override emptyValue() {
    return false;
  }
  protected toggle(checked: boolean): void {
    this.commit(checked);
    // The browser clears `indeterminate` on click; put it back if the parent still wants it.
    this.box().nativeElement.indeterminate = this.indeterminate();
  }
}

/** An on or off setting that applies at once. */
@Component({
  selector: 'pl-switch',
  template: `<label class="pl-choice" [attr.data-reverse]="reverse() || null">
    <input
      #box
      type="checkbox"
      role="switch"
      class="pl-switch"
      [checked]="value()"
      [disabled]="isDisabled()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-describedby]="hint() ? hintId : describedBy()"
      (change)="commit(box.checked)"
      (blur)="touched()"
    />
    <span class="pl-choice-text"
      ><span><ng-content /></span>
      @if (hint()) {
        <span class="pl-hint" [id]="hintId">{{ hint() }}</span>
      }
    </span>
  </label>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlSwitch extends PlControl<boolean> {
  readonly hint = input('');
  /** Puts the text first and the switch at the end of the row. */
  readonly reverse = input(false, { transform: booleanAttribute });
  protected readonly hintId = plId('pl-hint');
  protected override emptyValue() {
    return false;
  }
}

/** One choice from a short, visible list. */
@Component({
  selector: 'pl-radio-group',
  template: `<fieldset
    class="pl-radio-group"
    role="radiogroup"
    [attr.data-orientation]="orientation()"
    [attr.data-cards]="cards() || null"
    [attr.aria-label]="ariaLabel()"
    [attr.aria-labelledby]="labelledBy()"
    [attr.aria-describedby]="describedBy()"
    [attr.aria-invalid]="invalid() || null"
    [disabled]="isDisabled()"
  >
    @for (option of options(); track option.value) {
      <label class="pl-choice">
        <input
          type="radio"
          class="pl-radio"
          [name]="name"
          [checked]="option.value === value()"
          [disabled]="!!option.disabled"
          (change)="commit(option.value)"
          (blur)="touched()"
        />
        <span class="pl-choice-text"
          ><span>{{ option.label }}</span>
          @if (option.hint) {
            <span class="pl-hint">{{ option.hint }}</span>
          }
        </span>
      </label>
    }
  </fieldset>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlRadioGroup<T = string> extends PlControl<T | null> {
  readonly options = input.required<PlOption<T>[]>();
  readonly orientation = input<'vertical' | 'horizontal'>('vertical');
  /** Gives each choice a border and larger target. */
  readonly cards = input(false, { transform: booleanAttribute });
  protected readonly name = plId('pl-radio');
  protected override emptyValue() {
    return null;
  }
}

/** Switches between a few views or values. */
@Component({
  selector: 'pl-toggle',
  imports: [PlIcon, PlRovingFocus],
  template: `<div
    class="pl-toggle"
    role="radiogroup"
    plRovingFocus
    [attr.data-size]="size()"
    [attr.aria-label]="ariaLabel()"
    [attr.aria-labelledby]="labelledBy()"
  >
    @for (option of options(); track option.value; let first = $first) {
      <button
        type="button"
        role="radio"
        data-pl-item
        [attr.aria-checked]="option.value === value()"
        [attr.aria-label]="iconOnly() ? option.label : null"
        [disabled]="isDisabled() || !!option.disabled"
        [tabindex]="option.value === value() || (first && !hasValue()) ? 0 : -1"
        (click)="commit(option.value)"
        (focus)="onFocus($event, option.value)"
        (blur)="touched()"
      >
        @if (option.icon) {
          <pl-icon [name]="option.icon" />
        }
        @if (!iconOnly()) {
          {{ option.label }}
        }
      </button>
    }
  </div>`,
  host: { class: 'pl-inline' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlToggle<T = string> extends PlControl<T | null> {
  readonly options = input.required<PlOption<T>[]>();
  readonly size = input<'sm' | 'md'>('md');
  /** Shows icons only. Labels are still read out. */
  readonly iconOnly = input(false, { transform: booleanAttribute });
  constructor() {
    super();
    plGlide('[aria-checked="true"]', '::before', this.value);
  }
  protected readonly hasValue = computed(() =>
    this.options().some((option) => option.value === this.value()),
  );
  protected override emptyValue() {
    return null;
  }
  protected onFocus(event: FocusEvent, value: T): void {
    // Radios select as focus moves with the arrow keys, but not when Tab first lands here.
    const from = event.relatedTarget as HTMLElement | null;
    const group = (event.target as HTMLElement).parentElement;
    if (from && group?.contains(from) && value !== this.value()) this.commit(value);
  }
}

@Directive()
abstract class SliderBase<T> extends PlControl<T> {
  readonly min = input(0, { transform: numberAttribute });
  readonly max = input(100, { transform: numberAttribute });
  readonly step = input(1, { transform: numberAttribute });
  /** Turns the number into text, for the value shown and read out. */
  readonly format = input<(value: number) => string>(String);
  readonly showValue = input(true, { transform: booleanAttribute });
  /** The person finished dragging. */
  readonly settled = output<T>();
  protected percent(value: number): number {
    return (
      ((clamp(value, this.min(), this.max()) - this.min()) / (this.max() - this.min() || 1)) * 100
    );
  }
}

/** Picks a number from a range when the exact value matters less than the feel. */
@Component({
  selector: 'pl-slider',
  template: `<div class="pl-slider">
    <input
      #range
      type="range"
      [id]="controlId"
      [min]="min()"
      [max]="max()"
      [step]="step()"
      [value]="value()"
      [disabled]="isDisabled()"
      [style.--pl-slider-end.%]="percent(value())"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-describedby]="describedBy()"
      [attr.aria-valuetext]="format()(value())"
      (input)="commit(+range.value)"
      (change)="settled.emit(value())"
      (blur)="touched()"
    />
    @if (showValue()) {
      <output [attr.for]="controlId">{{ format()(value()) }}</output>
    }
  </div>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlSlider extends SliderBase<number> {
  protected override emptyValue() {
    return 0;
  }
}

/** Picks the lower and upper end of a range. */
@Component({
  selector: 'pl-range-slider',
  template: `<div
    class="pl-slider pl-range-slider"
    role="group"
    [attr.aria-label]="ariaLabel()"
    [attr.aria-labelledby]="labelledBy()"
    [style.--pl-slider-start.%]="percent(value()[0])"
    [style.--pl-slider-end.%]="percent(value()[1])"
  >
    <div class="pl-range-track">
      <input
        #low
        type="range"
        aria-label="From"
        [id]="controlId"
        [min]="min()"
        [max]="max()"
        [step]="step()"
        [value]="value()[0]"
        [disabled]="isDisabled()"
        [attr.aria-valuetext]="format()(value()[0])"
        (input)="setLow(low)"
        (change)="settled.emit(value())"
        (blur)="touched()"
      />
      <input
        #high
        type="range"
        aria-label="To"
        [min]="min()"
        [max]="max()"
        [step]="step()"
        [value]="value()[1]"
        [disabled]="isDisabled()"
        [attr.aria-valuetext]="format()(value()[1])"
        (input)="setHigh(high)"
        (change)="settled.emit(value())"
        (blur)="touched()"
      />
    </div>
    @if (showValue()) {
      <output>{{ format()(value()[0]) }} – {{ format()(value()[1]) }}</output>
    }
  </div>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlRangeSlider extends SliderBase<[number, number]> {
  protected override emptyValue(): [number, number] {
    return [0, 100];
  }
  protected setLow(input: HTMLInputElement): void {
    const low = Math.min(+input.value, this.value()[1]);
    input.value = String(low);
    this.commit([low, this.value()[1]]);
  }
  protected setHigh(input: HTMLInputElement): void {
    const high = Math.max(+input.value, this.value()[0]);
    input.value = String(high);
    this.commit([this.value()[0], high]);
  }
}

/** A search box with a clear button. */
@Component({
  selector: 'pl-search-field',
  imports: [PlIcon],
  template: `<div class="pl-input-group" role="search">
    <span class="pl-input-prefix"><pl-icon name="search" /></span>
    <input
      #box
      type="search"
      class="pl-input"
      [id]="controlId"
      [attr.data-size]="size()"
      [value]="value()"
      [placeholder]="placeholder()"
      [disabled]="isDisabled()"
      [attr.aria-label]="ariaLabel() ?? (field ? null : 'Search')"
      [attr.aria-describedby]="describedBy()"
      (input)="commit(box.value)"
      (keydown.enter)="searched.emit(value())"
      (keydown.escape)="clear(box, $event)"
      (blur)="touched()"
    />
    @if (value() && !isDisabled()) {
      <span class="pl-input-suffix"
        ><button
          type="button"
          class="pl-input-button"
          [attr.aria-label]="messages.clear"
          (click)="clear(box)"
        >
          <pl-icon name="close" /></button
      ></span>
    }
  </div>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlSearchField extends PlControl<string> {
  readonly placeholder = input('Search');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  /** Enter was pressed, or the field was cleared. */
  readonly searched = output<string>();
  protected readonly messages = inject(PL_MESSAGES);
  protected override emptyValue() {
    return '';
  }
  protected clear(box: HTMLInputElement, event?: Event): void {
    if (!this.value()) return;
    event?.preventDefault();
    event?.stopPropagation();
    this.commit('');
    this.searched.emit('');
    box.focus();
  }
}

/** A one-time code, one box per character. Accepts paste and phone autofill. */
@Component({
  selector: 'pl-otp-input',
  template: `<div
    class="pl-otp"
    dir="ltr"
    role="group"
    [attr.aria-label]="ariaLabel()"
    [attr.aria-labelledby]="labelledBy()"
    [attr.aria-describedby]="describedBy()"
  >
    @for (char of cells(); track $index) {
      <input
        class="pl-input"
        [id]="$index ? controlId + '-' + $index : controlId"
        [value]="char"
        [disabled]="isDisabled()"
        [attr.inputmode]="alphanumeric() ? 'text' : 'numeric'"
        [attr.autocomplete]="$index ? 'off' : 'one-time-code'"
        [attr.aria-label]="'Character ' + ($index + 1) + ' of ' + length()"
        [attr.aria-invalid]="invalid() || null"
        (input)="onInput($event, $index)"
        (keydown)="onKey($event, $index)"
        (paste)="onPaste($event, $index)"
        (focus)="$any($event.target).select()"
        (blur)="touched()"
      />
    }
  </div>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlOtpInput extends PlControl<string> {
  readonly length = input(6, { transform: numberAttribute });
  readonly alphanumeric = input(false, { transform: booleanAttribute });
  /** Every box is filled. */
  readonly completed = output<string>();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly cells = computed(() =>
    Array.from({ length: this.length() }, (_, i) => (this.value()[i] ?? '').trim()),
  );
  protected override emptyValue() {
    return '';
  }
  private focus(index: number): void {
    this.host.querySelectorAll('input')[clamp(index, 0, this.length() - 1)]?.focus();
  }
  private put(text: string, at: number): void {
    const chars = [...text.replace(this.alphanumeric() ? /[^a-z0-9]/gi : /\D/g, '')];
    const cells = [...this.cells()];
    chars.slice(0, this.length() - at).forEach((char, i) => (cells[at + i] = char));
    // A space keeps the place of an empty box in the middle.
    const value = cells
      .map((c) => c || ' ')
      .join('')
      .trimEnd();
    this.commit(value);
    if (chars.length) this.focus(at + chars.length);
    if (value.length === this.length() && !value.includes(' ')) this.completed.emit(value);
  }
  protected onInput(event: Event, index: number): void {
    const box = event.target as HTMLInputElement;
    const typed = box.value;
    const before = this.cells()[index];
    // With one character already there, keep only what was added.
    const added = typed.length === 2 && before ? typed.replace(before, '') : typed;
    if (!typed) this.erase(index);
    else this.put(added, index);
    box.value = this.cells()[index];
  }
  private erase(index: number): void {
    this.commit(
      this.cells()
        .map((c, i) => (i === index ? ' ' : c || ' '))
        .join('')
        .trimEnd(),
    );
  }
  protected onKey(event: KeyboardEvent, index: number): void {
    if (event.key === 'ArrowLeft') this.focus(index - 1);
    else if (event.key === 'ArrowRight') this.focus(index + 1);
    else if (event.key === 'Backspace' && !this.cells()[index] && index) {
      this.erase(index - 1);
      this.focus(index - 1);
    } else return;
    event.preventDefault();
  }
  protected onPaste(event: ClipboardEvent, index: number): void {
    event.preventDefault();
    this.put(event.clipboardData?.getData('text') ?? '', index);
  }
}
