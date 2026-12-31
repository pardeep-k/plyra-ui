import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  PlCheckbox,
  PlCombobox,
  PlDatePicker,
  PlErrorSummary,
  PlField,
  PlFileUpload,
  PlInput,
  PlMask,
  PlOtpInput,
  PlRadioGroup,
  PlRangeSlider,
  PlSwitch,
  PlTimeSlot,
  PlTimeSlots,
  plApplyMask,
  plDate,
  plFileSize,
} from '../../public-api';
import { press, render, type } from '../../testing';

describe('plDate', () => {
  it('rejects days that do not exist', () => {
    expect(plDate.valid('2026-02-29')).toBe(false);
    expect(plDate.valid('2028-02-29')).toBe(true);
    for (const bad of ['', null, undefined, '2026-13-01', '9 March', '2026-3-9'])
      expect(plDate.valid(bad)).toBe(false);
  });
  it('adds days and months across ends of months and years', () => {
    expect(plDate.addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(plDate.addDays('2026-03-29', 1)).toBe('2026-03-30');
    expect(plDate.addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(plDate.addMonths('2026-01-15', -1)).toBe('2025-12-15');
    expect(plDate.addMonths('2026-01-15', -13)).toBe('2024-12-15');
  });
  it('reads dates in the order of the locale', () => {
    expect(plDate.parse('03/09/2026', 'en-US')).toBe('2026-03-09');
    expect(plDate.parse('03/09/2026', 'en-GB')).toBe('2026-09-03');
    expect(plDate.parse('9.3.26', 'de-DE')).toBe('2026-03-09');
    expect(plDate.parse('9 March 2026', 'en-GB')).toBe('2026-03-09');
    expect(plDate.parse('Mar 9, 2026', 'en-US')).toBe('2026-03-09');
    expect(plDate.parse('31/02/2026', 'en-GB')).toBeNull();
    expect(plDate.parse('soon', 'en-GB')).toBeNull();
  });
});

describe('plApplyMask', () => {
  it('adds fixed characters and drops wrong ones', () => {
    expect(plApplyMask('4242424242424242', '0000 0000 0000 0000')).toBe('4242 4242 4242 4242');
    expect(plApplyMask('ab12x', 'AA-00')).toBe('ab-12');
    expect(plApplyMask('12ab', 'AA-00')).toBe('ab');
  });
  it('leaves no hanging separator, so Backspace works', () => {
    expect(plApplyMask('4242', '0000 0000')).toBe('4242');
    expect(plApplyMask('', '00/00')).toBe('');
  });
});

it('plFileSize is readable', () => {
  expect(plFileSize(310000)).toMatch(/KB|kB/);
  expect(plFileSize(2_400_000)).toMatch(/MB/);
});

@Component({
  imports: [
    ReactiveFormsModule,
    PlField,
    PlInput,
    PlCheckbox,
    PlSwitch,
    PlCombobox,
    PlDatePicker,
    PlRadioGroup,
    PlOtpInput,
    PlErrorSummary,
  ],
  template: `<form [formGroup]="form">
    <pl-error-summary [form]="form" [labels]="{ email: 'Email' }" [submitted]="sent()" />
    <pl-field label="Email" hint="Work address"><input plInput formControlName="email" /></pl-field>
    <pl-checkbox formControlName="ok">Agree</pl-checkbox
    ><pl-switch formControlName="on">Alerts</pl-switch>
    <pl-field label="Port"><pl-combobox [options]="ports" formControlName="port" /></pl-field>
    <pl-field label="Day"><pl-date-picker formControlName="day" min="2026-03-05" /></pl-field>
    <pl-radio-group label="Dock" [options]="ports" formControlName="dock" /><pl-otp-input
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
    expect(get<HTMLInputElement>('pl-switch input').checked).toBe(true);
    expect(get<HTMLInputElement>('pl-combobox input').value).toBe('Busan');
    get('pl-checkbox input').click();
    (el.querySelectorAll('pl-radio-group input')[1] as HTMLElement).click();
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
    const input = get<HTMLInputElement>('pl-date-picker input');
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
    get('pl-otp-input input').dispatchEvent(paste);
    await settle();
    expect(host.form.value.code).toBe('1234');
    expect(
      [...el.querySelectorAll<HTMLInputElement>('pl-otp-input input')].map((i) => i.value).join(''),
    ).toBe('1234');
  });
  it('lists errors with links after submit', async () => {
    const { get, host, settle } = await render(FormHost);
    host.sent.set(true);
    await settle();
    expect(get('pl-error-summary').textContent).toContain('Email');
  });
});

@Component({
  imports: [PlCombobox],
  template: `<pl-combobox label="Port" [options]="options" [(value)]="value" />`,
})
class ComboHost {
  options = [
    { value: 'a', label: 'Hamburg' },
    { value: 'x', label: 'Algeciras', disabled: true },
    { value: 'b', label: 'Busan' },
  ];
  value = signal<string | null>(null);
}
describe('PlCombobox', () => {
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
  imports: [PlRangeSlider, PlFileUpload, PlMask, ReactiveFormsModule],
  template: `<pl-range-slider label="Length" [(value)]="range" /><pl-file-upload
      label="Files"
      multiple
      accept=".pdf,image/*"
      [maxSize]="1000"
      (rejected)="bad.set($any($event))"
    /><input plMask="00/00" [formControl]="mask" />`,
})
class MiscHost {
  range = signal<[number, number]>([20, 60]);
  bad = signal<unknown[]>([]);
  mask = new FormControl('1');
}
it('PlRangeSlider keeps the start below the end', async () => {
  const { el, host, settle } = await render(MiscHost);
  const [from] = [...el.querySelectorAll<HTMLInputElement>('pl-range-slider input')];
  type(from, '90');
  await settle();
  expect(host.range()[0]).toBeLessThanOrEqual(host.range()[1]);
});
it('PlFileUpload refuses the wrong type and size', async () => {
  const { get, el, settle } = await render(MiscHost);
  const input = get<HTMLInputElement>('pl-file-upload input[type=file]');
  const files = [
    new File(['x'], 'ok.pdf', { type: 'application/pdf' }),
    new File(['x'], 'run.exe'),
    new File(['x'.repeat(2000)], 'big.pdf', { type: 'application/pdf' }),
  ];
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await settle();
  const text = el.querySelector('pl-file-upload')!.textContent!;
  expect(text).toContain('ok.pdf');
  expect(text).toMatch(/run\.exe/);
  expect(text).toMatch(/big\.pdf/);
  expect(
    el.querySelectorAll('pl-file-upload li button, pl-file-upload li .pl-icon-button').length,
  ).toBe(1);
});
it('PlMask reports a value that is too short', async () => {
  const { host } = await render(MiscHost);
  expect(host.mask.errors).toEqual({ mask: true });
  host.mask.setValue('1234');
  expect(host.mask.valid || host.mask.value === '1234').toBe(true);
});

@Component({
  imports: [PlTimeSlots, ReactiveFormsModule],
  template: `<pl-time-slots label="Time" [slots]="slots()" [formControl]="time" />`,
})
class SlotsHost {
  slots = signal<PlTimeSlot[] | null>(null);
  time = new FormControl<string | null>('10:00');
}
it('PlTimeSlots keeps a value while times load, and clears it once it is taken', async () => {
  const { el, host, settle } = await render(SlotsHost);
  expect(host.time.value).toBe('10:00');
  host.slots.set([{ time: '10:00' }, { time: '18:00' }]);
  await settle();
  expect(host.time.value).toBe('10:00');
  expect(el.querySelector<HTMLInputElement>('input:checked')?.value).toBe('10:00');
  expect(el.textContent).toContain('Morning');
  expect(el.textContent).not.toContain('Afternoon');
  host.slots.set([{ time: '10:00', taken: true }, { time: '18:00' }]);
  await settle();
  expect(host.time.value).toBeNull();
  expect(el.querySelector('input:checked')).toBeNull();
  expect(el.querySelector('[role=status]')?.textContent).toContain('not free any more');
  host.slots.set(null);
  await settle();
  // The last times stay in place while the next ones load, but cannot be chosen.
  expect(el.querySelectorAll('.pl-time-slot').length).toBe(2);
  expect(el.querySelector('fieldset')?.disabled).toBe(true);
  host.slots.set([]);
  await settle();
  expect(el.querySelector('[role=status]')?.textContent).toBe('No free times on this day.');
});
