import { Component, inject, signal } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import {
  KlButton,
  KlDialogs,
  KlIconButton,
  KlPagination,
  KlRecoveryForm,
  KlRegisterForm,
  KlSignInForm,
  KlTab,
  KlTabs,
  KlToasts,
  KlToastOutlet,
  KlWizard,
  KlWizardStep,
} from '../../public-api';
import { press, render, type } from '../../testing';

@Component({
  imports: [KlWizard, KlWizardStep],
  template: `<kl-wizard label="Setup" (finished)="done.set(true)"
    ><ng-template klWizardStep="One" [control]="name">First</ng-template
    ><ng-template klWizardStep="Two">Second</ng-template></kl-wizard
  >`,
})
class WizardHost {
  name = new FormControl('', Validators.required);
  done = signal(false);
}
it('KlWizard stops at an invalid step and finishes after the last', async () => {
  const { el, host, settle } = await render(WizardHost);
  const button = (name: RegExp) =>
    [...el.querySelectorAll('button')].find((b) => name.test(b.textContent!))!;
  button(/continue|next/i).click();
  await settle();
  expect(el.textContent).toContain('First');
  expect(host.name.touched).toBe(true);
  host.name.setValue('Yard');
  button(/continue|next/i).click();
  await settle();
  expect(el.textContent).toContain('Second');
  button(/finish/i).click();
  expect(host.done()).toBe(true);
});

@Component({
  imports: [KlSignInForm, KlRegisterForm, KlRecoveryForm],
  template: `<kl-sign-in-form (submitted)="sent.set($any($event))" /><kl-register-form
      (submitted)="made.set($any($event))"
    /><kl-recovery-form />`,
})
class AuthHost {
  sent = signal<Record<string, unknown> | null>(null);
  made = signal<unknown>(null);
}
it('KlSignInForm sends only complete details and helps password managers', async () => {
  const { el, host, settle } = await render(AuthHost);
  const form = el.querySelector('kl-sign-in-form')!;
  const [email, password] = [
    form.querySelector<HTMLInputElement>('input[type=email]')!,
    form.querySelector<HTMLInputElement>('input[type=password]')!,
  ];
  expect([email.autocomplete, password.autocomplete]).toEqual(['username', 'current-password']);
  const submit = () =>
    form
      .querySelector<HTMLElement>(
        'button[type=submit], form > button, button.kl-button[data-variant=solid]',
      )!
      .click();
  submit();
  await settle();
  expect(host.sent()).toBeNull();
  type(email, 'noor@example.com');
  type(password, 'harbour-lantern');
  submit();
  await settle();
  expect(host.sent()).toMatchObject({ email: 'noor@example.com', password: 'harbour-lantern' });
});
it('KlRegisterForm asks for a new password and refuses an empty form', async () => {
  const { el, host, settle } = await render(AuthHost);
  const form = el.querySelector('kl-register-form')!;
  expect(form.querySelector<HTMLInputElement>('input[type=password]')!.autocomplete).toBe(
    'new-password',
  );
  form.querySelector<HTMLElement>('button[type=submit], button[data-variant=solid]')!.click();
  await settle();
  expect(host.made()).toBeNull();
  expect(form.querySelectorAll('[aria-invalid=true]').length).toBeGreaterThan(1);
});

@Component({
  imports: [KlTabs, KlTab, KlPagination, KlButton, KlIconButton, KlToastOutlet],
  template: `<kl-tabs label="T"
      ><kl-tab label="A">a</kl-tab><kl-tab label="B" disabled>b</kl-tab
      ><kl-tab label="C">c</kl-tab></kl-tabs
    ><kl-pagination [total]="25" [(page)]="page" [(pageSize)]="size" /><button
      klButton
      id="busy"
      [loading]="true"
      (click)="clicks.set(clicks() + 1)"
    >
      Save</button
    ><button klIconButton icon="edit" label="Edit"></button><kl-toast-outlet />`,
})
class ShellHost {
  page = signal(3);
  size = signal(10);
  clicks = signal(0);
  toasts = inject(KlToasts);
  dialogs = inject(KlDialogs);
}
it('KlTabs skips disabled tabs and wraps', async () => {
  const { el, settle } = await render(ShellHost);
  const tabs = [...el.querySelectorAll<HTMLElement>('[role=tab]')];
  tabs[0].focus();
  press(tabs[0], 'ArrowRight');
  await settle();
  expect(document.activeElement).toBe(tabs[2]);
  expect(tabs[2].getAttribute('aria-selected')).toBe('true');
  press(tabs[2], 'ArrowRight');
  await settle();
  expect(document.activeElement).toBe(tabs[0]);
});
it('KlPagination shows the range and stops at the last page', async () => {
  const { el } = await render(ShellHost);
  expect(el.querySelector('kl-pagination')!.textContent).toMatch(/21.25 of 25/);
  const next = [...el.querySelectorAll<HTMLButtonElement>('kl-pagination button')].at(-1)!;
  expect(next.disabled).toBe(true);
});
it('KlButton ignores clicks while loading but stays focusable, and KlIconButton has a name', async () => {
  const { get, host } = await render(ShellHost);
  const button = get<HTMLButtonElement>('#busy');
  button.click();
  expect(host.clicks()).toBe(0);
  expect(button.disabled).toBe(false);
  expect(button.getAttribute('aria-busy')).toBe('true');
  expect(get('[klIconButton]').getAttribute('aria-label')).toBe('Edit');
});
it('KlToasts keep errors and actions, and time out the rest', async () => {
  vi.useFakeTimers();
  try {
    const { host } = await (async () => {
      vi.useRealTimers();
      const r = await render(ShellHost);
      vi.useFakeTimers();
      return r;
    })();
    host.toasts.show({ message: 'Saved', tone: 'success' });
    const error = host.toasts.show({ message: 'Failed', tone: 'error' });
    vi.advanceTimersByTime(60_000);
    expect(host.toasts.items().map((t) => t.id)).toEqual([error]);
    host.toasts.snackbar({ message: 'Archived', action: { label: 'Undo', run: () => {} } });
    vi.advanceTimersByTime(60_000);
    expect(host.toasts.snack()).not.toBeNull();
  } finally {
    vi.useRealTimers();
  }
});
it('KlDialogs.confirm needs the typed name and resolves to the answer', async () => {
  const { host, get, settle } = await render(ShellHost);
  const answer = host.dialogs.confirm({
    title: 'Delete?',
    message: 'Gone for good.',
    confirmLabel: 'Delete',
    typeToConfirm: 'Calypso',
  });
  await settle();
  const ok = [...document.querySelectorAll<HTMLButtonElement>('[role=alertdialog] button')].find(
    (b) => b.textContent!.trim() === 'Delete',
  )!;
  expect(ok.disabled).toBe(true);
  type(get<HTMLInputElement>('#kl-confirm-type'), 'Calypso');
  await settle();
  expect(ok.disabled).toBe(false);
  ok.click();
  expect(await answer).toBe(true);
});
