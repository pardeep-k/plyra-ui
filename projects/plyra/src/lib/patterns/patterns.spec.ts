import { Component, inject, signal } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import {
  PlButton,
  PlDialogs,
  PlIconButton,
  PlPagination,
  PlRecoveryForm,
  PlRegisterForm,
  PlSignInForm,
  PlTab,
  PlTabs,
  PlToasts,
  PlToastOutlet,
  PlWizard,
  PlWizardStep,
} from '../../public-api';
import { press, render, type } from '../../testing';

@Component({
  imports: [PlWizard, PlWizardStep],
  template: `<pl-wizard label="Setup" (finished)="done.set(true)"
    ><ng-template plWizardStep="One" [control]="name">First</ng-template
    ><ng-template plWizardStep="Two">Second</ng-template></pl-wizard
  >`,
})
class WizardHost {
  name = new FormControl('', Validators.required);
  done = signal(false);
}
it('PlWizard stops at an invalid step and finishes after the last', async () => {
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
  imports: [PlSignInForm, PlRegisterForm, PlRecoveryForm],
  template: `<pl-sign-in-form (submitted)="sent.set($any($event))" /><pl-register-form
      (submitted)="made.set($any($event))"
    /><pl-recovery-form />`,
})
class AuthHost {
  sent = signal<Record<string, unknown> | null>(null);
  made = signal<unknown>(null);
}
it('PlSignInForm sends only complete details and helps password managers', async () => {
  const { el, host, settle } = await render(AuthHost);
  const form = el.querySelector('pl-sign-in-form')!;
  const [email, password] = [
    form.querySelector<HTMLInputElement>('input[type=email]')!,
    form.querySelector<HTMLInputElement>('input[type=password]')!,
  ];
  expect([email.autocomplete, password.autocomplete]).toEqual(['username', 'current-password']);
  const submit = () =>
    form
      .querySelector<HTMLElement>(
        'button[type=submit], form > button, button.pl-button[data-variant=solid]',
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
it('PlRegisterForm asks for a new password and refuses an empty form', async () => {
  const { el, host, settle } = await render(AuthHost);
  const form = el.querySelector('pl-register-form')!;
  expect(form.querySelector<HTMLInputElement>('input[type=password]')!.autocomplete).toBe(
    'new-password',
  );
  form.querySelector<HTMLElement>('button[type=submit], button[data-variant=solid]')!.click();
  await settle();
  expect(host.made()).toBeNull();
  expect(form.querySelectorAll('[aria-invalid=true]').length).toBeGreaterThan(1);
});

@Component({
  imports: [PlTabs, PlTab, PlPagination, PlButton, PlIconButton, PlToastOutlet],
  template: `<pl-tabs label="T"
      ><pl-tab label="A">a</pl-tab><pl-tab label="B" disabled>b</pl-tab
      ><pl-tab label="C">c</pl-tab></pl-tabs
    ><pl-pagination [total]="25" [(page)]="page" [(pageSize)]="size" /><button
      plButton
      id="busy"
      [loading]="true"
      (click)="clicks.set(clicks() + 1)"
    >
      Save</button
    ><button plIconButton icon="edit" label="Edit"></button><pl-toast-outlet />`,
})
class ShellHost {
  page = signal(3);
  size = signal(10);
  clicks = signal(0);
  toasts = inject(PlToasts);
  dialogs = inject(PlDialogs);
}
it('PlTabs skips disabled tabs and wraps', async () => {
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
it('PlPagination shows the range and stops at the last page', async () => {
  const { el } = await render(ShellHost);
  expect(el.querySelector('pl-pagination')!.textContent).toMatch(/21.25 of 25/);
  const next = [...el.querySelectorAll<HTMLButtonElement>('pl-pagination button')].at(-1)!;
  expect(next.disabled).toBe(true);
});
it('PlButton ignores clicks while loading but stays focusable, and PlIconButton has a name', async () => {
  const { get, host } = await render(ShellHost);
  const button = get<HTMLButtonElement>('#busy');
  button.click();
  expect(host.clicks()).toBe(0);
  expect(button.disabled).toBe(false);
  expect(button.getAttribute('aria-busy')).toBe('true');
  expect(get('[plIconButton]').getAttribute('aria-label')).toBe('Edit');
});
it('PlToasts keep errors and actions, and time out the rest', async () => {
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
it('PlDialogs.confirm needs the typed name and resolves to the answer', async () => {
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
  type(get<HTMLInputElement>('#pl-confirm-type'), 'Calypso');
  await settle();
  expect(ok.disabled).toBe(false);
  ok.click();
  expect(await answer).toBe(true);
});
