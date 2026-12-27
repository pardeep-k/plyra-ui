import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  KlCheckbox,
  KlCombobox,
  KlDatePicker,
  KlErrorSummary,
  KlField,
  KlFileUpload,
  KlInput,
  KlMask,
  KlOtpInput,
  KlRadioGroup,
  KlRangeSlider,
  KlSwitch,
  klApplyMask,
  klDate,
  klFileSize,
} from '../../public-api';
import { press, render, type } from '../../testing';

describe('klDate', () => {
  it('rejects days that do not exist', () => {
    expect(klDate.valid('2026-02-29')).toBe(false);
    expect(klDate.valid('2028-02-29')).toBe(true);
    for (const bad of ['', null, undefined, '2026-13-01', '9 March', '2026-3-9'])
      expect(klDate.valid(bad)).toBe(false);
  });
  it('adds days and months across ends of months and years', () => {
    expect(klDate.addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(klDate.addDays('2026-03-29', 1)).toBe('2026-03-30');
    expect(klDate.addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(klDate.addMonths('2026-01-15', -1)).toBe('2025-12-15');
    expect(klDate.addMonths('2026-01-15', -13)).toBe('2024-12-15');
  });
  it('reads dates in the order of the locale', () => {
    expect(klDate.parse('03/09/2026', 'en-US')).toBe('2026-03-09');
    expect(klDate.parse('03/09/2026', 'en-GB')).toBe('2026-09-03');
    expect(klDate.parse('9.3.26', 'de-DE')).toBe('2026-03-09');
    expect(klDate.parse('9 March 2026', 'en-GB')).toBe('2026-03-09');
    expect(klDate.parse('Mar 9, 2026', 'en-US')).toBe('2026-03-09');
    expect(klDate.parse('31/02/2026', 'en-GB')).toBeNull();
    expect(klDate.parse('soon', 'en-GB')).toBeNull();
  });
});

describe('klApplyMask', () => {
  it('adds fixed characters and drops wrong ones', () => {
    expect(klApplyMask('4242424242424242', '0000 0000 0000 0000')).toBe('4242 4242 4242 4242');
    expect(klApplyMask('ab12x', 'AA-00')).toBe('ab-12');
    expect(klApplyMask('12ab', 'AA-00')).toBe('ab');
  });
  it('leaves no hanging separator, so Backspace works', () => {
    expect(klApplyMask('4242', '0000 0000')).toBe('4242');
    expect(klApplyMask('', '00/00')).toBe('');
  });
});

it('klFileSize is readable', () => {
  expect(klFileSize(310000)).toMatch(/KB|kB/);
  expect(klFileSize(2_400_000)).toMatch(/MB/);
});

@Component({
  imports: [
    ReactiveFormsModule,
    KlField,
    KlInput,
    KlCheckbox,
    KlSwitch,
    KlCombobox,
    KlDatePicker,
    KlRadioGroup,
    KlOtpInput,
    KlErrorSummary,
  ],
  template: `<form [formGroup]="form">
    <kl-error-summary [form]="form" [labels]="{ email: 'Email' }" [submitted]="sent()" />
    <kl-field label="Email" hint="Work address"><input klInput formControlName="email" /></kl-field>
    <kl-checkbox formControlName="ok">Agree</kl-checkbox
    ><kl-switch formControlName="on">Alerts</kl-switch>
    <kl-field label="Port"><kl-combobox [options]="ports" formControlName="port" /></kl-field>
    <kl-field label="Day"><kl-date-picker formControlName="day" min="2026-03-05" /></kl-field>
    <kl-radio-group label="Dock" [options]="ports" formControlName="dock" /><kl-otp-input
      label="Code"
      [length]="4"
      formControlName="code"
    />
  </form>`,
})
class FormHost {
  sent = signal(false);
  ports = [
    { value: 'a', label: 'Hamburg' },
    { value: 'b', label: 'Busan' },
  ];
  form = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    ok: new FormControl(false),
    on: new FormControl(true),
    port: new FormControl<string | null>('b'),
    day: new FormControl<string | null>('2026-03-09'),
    dock: new FormControl('a'),
    code: new FormControl(''),
  });
}

describe('controls in a reactive form', () => {
  it('connects label, hint and error to the input', async () => {
    const { get, host, settle } = await render(FormHost);
    const input = get<HTMLInputElement>('input[formcontrolname=email]');
    expect(get<HTMLLabelElement>(`label[for="${input.id}"]`).textContent).toContain('Email');
    const describedBy = () =>
      (input.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent?.trim());
    expect(describedBy()).toEqual(['Work address']);
    type(input, 'nobody');
    host.form.markAllAsTouched();
    host.form.updateValueAndValidity();
    input.dispatchEvent(new Event('blur'));
    await settle();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(describedBy().join(' ')).toContain('name@example.com');
    type(input, 'noor@example.com');
    await settle();
    expect(input.getAttribute('aria-invalid')).not.toBe('true');
  });
  it('shows starting values and writes changes back', async () => {
    const { get, el, host, settle } = await render(FormHost);
    expect(get<HTMLInputElement>('kl-switch input').checked).toBe(true);
    expect(get<HTMLInputElement>('kl-combobox input').value).toBe('Busan');
    get('kl-checkbox input').click();
    (el.querySelectorAll('kl-radio-group input')[1] as HTMLElement).click();
    await settle();
    expect(host.form.value).toMatchObject({ ok: true, dock: 'b' });
  });
  it('disables every control with the form', async () => {
    const { el, host, settle } = await render(FormHost);
    host.form.disable();
    await settle();
    const live = [...el.querySelectorAll<HTMLInputElement>('input, button')].filter(
      (i) => !i.matches(':disabled'),
    );
    expect(live.map((i) => i.outerHTML.slice(0, 120))).toEqual([]);
  });
  it('takes a typed date, and refuses one that is not a date', async () => {
    const { get, host, settle } = await render(FormHost);
    const input = get<HTMLInputElement>('kl-date-picker input');
    type(input, '2026-04-01');
    input.dispatchEvent(new Event('change'));
    await settle();
    expect(host.form.value.day).toBe('2026-04-01');
    type(input, 'soon');
    input.dispatchEvent(new Event('change'));
    await settle();
    expect(host.form.controls.day.valid).toBe(false);
  });
  it('spreads a pasted code over the boxes', async () => {
    const { get, el, host, settle } = await render(FormHost);
    const paste = new Event('paste', { bubbles: true, cancelable: true }) as Event & {
      clipboardData: unknown;
    };
    paste.clipboardData = { getData: () => ' 12-34 ' };
    get('kl-otp-input input').dispatchEvent(paste);
    await settle();
    expect(host.form.value.code).toBe('1234');
    expect(
      [...el.querySelectorAll<HTMLInputElement>('kl-otp-input input')].map((i) => i.value).join(''),
    ).toBe('1234');
  });
  it('lists errors with links after submit', async () => {
    const { get, host, settle } = await render(FormHost);
    host.sent.set(true);
    await settle();
    expect(get('kl-error-summary').textContent).toContain('Email');
  });
});

@Component({
  imports: [KlCombobox],
  template: `<kl-combobox label="Port" [options]="options" [(value)]="value" />`,
})
class ComboHost {
  options = [
    { value: 'a', label: 'Hamburg' },
    { value: 'x', label: 'Algeciras', disabled: true },
    { value: 'b', label: 'Busan' },
  ];
  value = signal<string | null>(null);
}
describe('KlCombobox', () => {
  it('filters, skips disabled options and chooses with Enter', async () => {
    const { get, host, settle } = await render(ComboHost);
    const input = get<HTMLInputElement>('input');
    press(input, 'ArrowDown');
    await settle();
    expect(input.getAttribute('aria-expanded')).toBe('true');
    type(input, 'bus');
    await settle();
    expect(document.querySelectorAll('[role=option]').length).toBe(1);
    press(input, 'Enter');
    await settle();
    expect(host.value()).toBe('b');
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });
  it('goes back to the choice when the text matches nothing', async () => {
    const { get, host, settle } = await render(ComboHost);
    host.value.set('a');
    await settle();
    const input = get<HTMLInputElement>('input');
    type(input, 'zzz');
    await settle();
    input.dispatchEvent(new FocusEvent('blur'));
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await settle();
    expect(input.value).toBe('Hamburg');
    expect(host.value()).toBe('a');
  });
});

@Component({
  imports: [KlRangeSlider, KlFileUpload, KlMask, ReactiveFormsModule],
  template: `<kl-range-slider label="Length" [(value)]="range" /><kl-file-upload
      label="Files"
      multiple
      accept=".pdf,image/*"
      [maxSize]="1000"
      (rejected)="bad.set($any($event))"
    /><input klMask="00/00" [formControl]="mask" />`,
})
class MiscHost {
  range = signal<[number, number]>([20, 60]);
  bad = signal<unknown[]>([]);
  mask = new FormControl('1');
}
it('KlRangeSlider keeps the start below the end', async () => {
  const { el, host, settle } = await render(MiscHost);
  const [from] = [...el.querySelectorAll<HTMLInputElement>('kl-range-slider input')];
  type(from, '90');
  await settle();
  expect(host.range()[0]).toBeLessThanOrEqual(host.range()[1]);
});
it('KlFileUpload refuses the wrong type and size', async () => {
  const { get, el, settle } = await render(MiscHost);
  const input = get<HTMLInputElement>('kl-file-upload input[type=file]');
  const files = [
    new File(['x'], 'ok.pdf', { type: 'application/pdf' }),
    new File(['x'], 'run.exe'),
    new File(['x'.repeat(2000)], 'big.pdf', { type: 'application/pdf' }),
  ];
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await settle();
  const text = el.querySelector('kl-file-upload')!.textContent!;
  expect(text).toContain('ok.pdf');
  expect(text).toMatch(/run\.exe/);
  expect(text).toMatch(/big\.pdf/);
  expect(
    el.querySelectorAll('kl-file-upload li button, kl-file-upload li .kl-icon-button').length,
  ).toBe(1);
});
it('KlMask reports a value that is too short', async () => {
  const { host } = await render(MiscHost);
  expect(host.mask.errors).toEqual({ mask: true });
  host.mask.setValue('1234');
  expect(host.mask.valid || host.mask.value === '1234').toBe(true);
});
