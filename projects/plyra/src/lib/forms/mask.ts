import { Directive, ElementRef, forwardRef, inject, input } from '@angular/core';
import { ControlValueAccessor, NG_VALIDATORS, NG_VALUE_ACCESSOR, Validator } from '@angular/forms';

const TOKENS: Record<string, RegExp> = { '0': /\d/, A: /[a-z]/i, '*': /[a-z0-9]/i };
/** Applies a mask: `0` digit, `A` letter, `*` either. Every other character is fixed. */
export function plApplyMask(raw: string, mask: string): string {
  const chars = [...raw].filter((c) => /[a-z0-9]/i.test(c));
  let out = '';
  for (let i = 0; i < mask.length && chars.length; i++) {
    const token = TOKENS[mask[i]];
    if (!token) {
      out += mask[i];
      if (chars[0] === mask[i]) chars.shift();
      continue;
    }
    while (chars.length && !token.test(chars[0])) chars.shift();
    if (chars.length) out += chars.shift();
  }
  // Drop fixed characters left hanging after the last typed one, so Backspace works.
  while (out && !TOKENS['*'].test(out.at(-1)!)) out = out.slice(0, -1);
  return out;
}

/** Formats text as it is typed, such as `0000 0000 0000 0000`. The form value keeps the formatting. */
@Directive({
  selector: 'input[plMask]',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => PlMask), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => PlMask), multi: true },
  ],
  host: {
    '(input)': 'onInput()',
    '(blur)': 'touched()',
    '[attr.placeholder]': 'placeholder() || plMask().replace(anyToken, "_")',
  },
})
export class PlMask implements ControlValueAccessor, Validator {
  readonly plMask = input.required<string>();
  readonly placeholder = input('');
  protected readonly anyToken = /[0A*]/g;
  private readonly host = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private onChange: (value: string) => void = () => {};
  protected touched: () => void = () => {};
  protected onInput(): void {
    const caret = this.host.selectionStart ?? this.host.value.length;
    const typed = this.host.value.slice(0, caret).replace(/[^a-z0-9]/gi, '').length;
    const value = plApplyMask(this.host.value, this.plMask());
    this.host.value = value;
    let position = 0;
    for (let seen = 0; position < value.length && seen < typed; position++)
      if (/[a-z0-9]/i.test(value[position])) seen++;
    this.host.setSelectionRange(position, position);
    this.onChange(value);
  }
  writeValue(value: string | null): void {
    this.host.value = plApplyMask(value ?? '', this.plMask());
  }
  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.touched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.host.disabled = disabled;
  }
  validate(control: { value: string | null }) {
    return control.value && control.value.length < this.plMask().length ? { mask: true } : null;
  }
}
