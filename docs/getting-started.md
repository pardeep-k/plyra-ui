# Getting started

Plyra gives an Angular team one set of tokens, components and patterns. This page takes you from an empty application to a working screen.

## 1. Install

Follow [Installation](/guide/installation) to add the package, the stylesheet and the provider.

## 2. Frame the application

`pl-app-shell` holds the top bar, the navigation and the main area. On narrow screens the navigation becomes a drawer.

```typescript
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PlAppShell, PlNavItem, PlNavbar, PlSidebar, PlToastOutlet } from '@plyra/ui';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, PlAppShell, PlNavbar, PlSidebar, PlToastOutlet],
  template: `
    <pl-app-shell #shell>
      <pl-navbar
        plShellTop
        [menuButton]="shell.narrow()"
        [menuOpen]="shell.navOpen()"
        (menuToggle)="shell.toggleNav()"
      >
        <span plBrand>Drydock</span>
      </pl-navbar>
      <pl-sidebar plShellNav [items]="nav" collapsible />
      <router-outlet />
    </pl-app-shell>
    <pl-toast-outlet />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly nav: PlNavItem[] = [
    { label: 'Orders', route: '/orders', icon: 'list' },
    { label: 'Settings', route: '/settings', icon: 'settings' },
  ];
}
```

## 3. Build a form

Form controls work with Angular's reactive forms. `pl-field` adds the label, the hint and the error message.

```typescript
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PlButton, PlDatePicker, PlField, PlInput, PlPage, PlStack, PlToasts } from '@plyra/ui';

@Component({
  selector: 'app-new-order',
  imports: [ReactiveFormsModule, PlPage, PlStack, PlField, PlInput, PlDatePicker, PlButton],
  template: `
    <pl-page heading="New order" width="narrow">
      <form plStack [formGroup]="form" (ngSubmit)="save()">
        <pl-field label="Vessel" required><input plInput formControlName="vessel" /></pl-field>
        <pl-field label="Arrival" required><pl-date-picker formControlName="arrival" /></pl-field>
        <button plButton variant="solid" tone="primary">Create order</button>
      </form>
    </pl-page>
  `,
})
export class NewOrder {
  private readonly toasts = inject(PlToasts);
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
