# Getting started

Keel gives an Angular team one set of tokens, components and patterns. This page takes you from an empty application to a working screen.

## 1. Install

Follow [Installation](/guide/installation) to add the package, the stylesheet and the provider.

## 2. Frame the application

`kl-app-shell` holds the top bar, the navigation and the main area. On narrow screens the navigation becomes a drawer.

```typescript
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { KlAppShell, KlNavItem, KlNavbar, KlSidebar, KlToastOutlet } from '@keel/ui';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, KlAppShell, KlNavbar, KlSidebar, KlToastOutlet],
  template: `
    <kl-app-shell #shell>
      <kl-navbar
        klShellTop
        [menuButton]="shell.narrow()"
        [menuOpen]="shell.navOpen()"
        (menuToggle)="shell.toggleNav()"
      >
        <span klBrand>Drydock</span>
      </kl-navbar>
      <kl-sidebar klShellNav [items]="nav" collapsible />
      <router-outlet />
    </kl-app-shell>
    <kl-toast-outlet />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly nav: KlNavItem[] = [
    { label: 'Orders', route: '/orders', icon: 'list' },
    { label: 'Settings', route: '/settings', icon: 'settings' },
  ];
}
```

## 3. Build a form

Form controls work with Angular's reactive forms. `kl-field` adds the label, the hint and the error message.

```typescript
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { KlButton, KlDatePicker, KlField, KlInput, KlPage, KlStack, KlToasts } from '@keel/ui';

@Component({
  selector: 'app-new-order',
  imports: [ReactiveFormsModule, KlPage, KlStack, KlField, KlInput, KlDatePicker, KlButton],
  template: `
    <kl-page heading="New order" width="narrow">
      <form klStack [formGroup]="form" (ngSubmit)="save()">
        <kl-field label="Vessel" required><input klInput formControlName="vessel" /></kl-field>
        <kl-field label="Arrival" required><kl-date-picker formControlName="arrival" /></kl-field>
        <button klButton variant="solid" tone="primary">Create order</button>
      </form>
    </kl-page>
  `,
})
export class NewOrder {
  private readonly toasts = inject(KlToasts);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    vessel: ['', Validators.required],
    arrival: ['', Validators.required],
  });
  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.valid) this.toasts.show({ message: 'Order created', tone: 'success' });
  }
}
```

## 4. Start from a pattern

Before building a list, a wizard or a sign-in page, look at the [patterns](/category/patterns). Most of them are one component with your data.

## Next

- Set your colours in the [theme builder](/theme-builder).
- Try inputs in the [playground](/playground/button).
- Read what stays your job in [Accessibility](/guide/accessibility).
