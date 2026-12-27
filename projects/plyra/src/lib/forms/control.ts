import {
  Directive,
  InjectionToken,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  signal,
  Signal,
} from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { plId } from '../core/a11y';

/** What a `pl-field` shares with the control inside it. */
export interface PlFieldContext {
  controlId: string;
  labelId: string;
  describedBy: Signal<string | null>;
  invalid: Signal<boolean>;
  required: Signal<boolean>;
  registerControl(control: NgControl): void;
}
export const PL_FIELD = new InjectionToken<PlFieldContext>('PL_FIELD');

/**
 * Base for custom controls. Works with `[(value)]`, `[(ngModel)]` and reactive forms,
 * and takes its id, label, description and error state from the surrounding `pl-field`.
 */
@Directive()
export abstract class PlControl<T> implements ControlValueAccessor {
  readonly value = model<T>(this.emptyValue());
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Accessible name, when there is no `pl-field` label. */
  readonly label = input('');
  protected readonly field = inject(PL_FIELD, { optional: true });
  protected readonly controlId = this.field?.controlId ?? plId('pl-control');
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly ariaLabel = computed(() => this.label() || null);
  protected readonly labelledBy = computed(() =>
    !this.label() && this.field ? this.field.labelId : null,
  );
  protected readonly describedBy = computed(() => this.field?.describedBy() ?? null);
  protected readonly invalid = computed(() => this.field?.invalid() ?? false);
  private onChange: (value: T) => void = () => {};
  protected touched: () => void = () => {};
  protected readonly formControl = inject(NgControl, { optional: true, self: true });

  constructor() {
    if (this.formControl) {
      this.formControl.valueAccessor = this;
      this.field?.registerControl(this.formControl);
    }
  }
  protected abstract emptyValue(): T;
  /** Sets the value from a user action. */
  protected commit(value: T): void {
    this.value.set(value);
    this.onChange(value);
  }
  writeValue(value: T | null): void {
    this.value.set(value ?? this.emptyValue());
  }
  registerOnChange(fn: (value: T) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.touched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}
