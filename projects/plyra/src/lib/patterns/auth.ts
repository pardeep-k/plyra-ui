import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { PlButton } from '../actions/actions';
import { PL_MESSAGES } from '../core/messages';
import { PlIcon } from '../core/icons';
import { PlCheckbox } from '../forms/choices';
import { PlControl } from '../forms/control';
import { PlErrorSummary, PlField, PlInput } from '../forms/field';
import { PlAlert } from '../overlays/feedback';

/** The frame for sign-in, registration and recovery screens. */
@Component({
  selector: 'pl-auth-layout',
  template: `<div class="pl-auth">
    <div class="pl-auth-brand"><ng-content select="[plBrand]" /></div>
    <div class="pl-auth-panel">
      <h1 class="pl-page-title">{{ heading() }}</h1>
      @if (description()) {
        <p class="pl-page-description">{{ description() }}</p>
      }
      <ng-content />
    </div>
    <div class="pl-auth-footer"><ng-content select="[plAuthFooter]" /></div>
  </div>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlAuthLayout {
  readonly heading = input.required<string>();
  readonly description = input('');
}

/** A password with a show button and, for new passwords, a length meter. */
@Component({
  selector: 'pl-password-field',
  imports: [PlIcon],
  template: `<div class="pl-input-group">
      <input
        #box
        class="pl-input"
        [id]="controlId"
        [type]="shown() ? 'text' : 'password'"
        [value]="value()"
        [disabled]="isDisabled()"
        [attr.autocomplete]="create() ? 'new-password' : 'current-password'"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-describedby]="describedBy()"
        [attr.aria-invalid]="invalid() || null"
        (input)="commit(box.value)"
        (blur)="touched()"
      />
      <span class="pl-input-suffix"
        ><button
          type="button"
          class="pl-input-button"
          [attr.aria-label]="shown() ? messages.hidePassword : messages.showPassword"
          [disabled]="isDisabled()"
          (click)="shown.set(!shown())"
        >
          <pl-icon [name]="shown() ? 'eye-off' : 'eye'" /></button
      ></span>
    </div>
    @if (create() && value()) {
      <p class="pl-hint pl-strength" role="status" [attr.data-level]="level()">
        <span aria-hidden="true"></span>{{ words[level()] }}
      </p>
    }`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlPasswordField extends PlControl<string> {
  /** Use when someone chooses a new password. */
  readonly create = input(false, { transform: booleanAttribute });
  protected readonly shown = signal(false);
  protected readonly messages = inject(PL_MESSAGES);
  protected readonly words = [
    'Too short. Use 12 characters or more.',
    'Easy to guess. Add more words or avoid repeats.',
    'Good length.',
    'Strong.',
  ];
  /** Length and variety only. The server should also check known leaked passwords. */
  protected readonly level = computed(() => {
    const value = this.value();
    if (value.length < 12) return 0;
    if (new Set(value).size < 7) return 1;
    return value.length >= 16 ? 3 : 2;
  });
  protected override emptyValue() {
    return '';
  }
}

/** Email and password sign-in. Emits the values; your app sends them. */
@Component({
  selector: 'pl-sign-in-form',
  imports: [ReactiveFormsModule, PlField, PlInput, PlPasswordField, PlCheckbox, PlButton, PlAlert],
  template: `<form class="pl-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
    @if (error()) {
      <pl-alert tone="error" live>{{ error() }}</pl-alert>
    }
    <pl-field label="Email"
      ><input plInput type="email" autocomplete="username" formControlName="email"
    /></pl-field>
    <pl-field label="Password"><pl-password-field formControlName="password" /></pl-field>
    @if (offerRemember()) {
      <pl-checkbox formControlName="remember">Keep me signed in</pl-checkbox>
    }
    <button plButton variant="solid" tone="primary" type="submit" full [loading]="busy()">
      Sign in
    </button>
    <ng-content />
  </form>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlSignInForm {
  readonly busy = input(false, { transform: booleanAttribute });
  /** An error from the server. Do not say which of the two fields was wrong. */
  readonly error = input('');
  readonly offerRemember = input(true, { transform: booleanAttribute });
  readonly submitted = output<{ email: string; password: string; remember: boolean }>();
  protected readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', { nonNullable: true, validators: Validators.required }),
    remember: new FormControl(false, { nonNullable: true }),
  });
  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.valid) this.submitted.emit(this.form.getRawValue());
  }
}

const accepted = (control: AbstractControl): ValidationErrors | null =>
  control.value ? null : { terms: 'Accept the terms to continue.' };
/** Creates an account, with an error summary after a failed submit. */
@Component({
  selector: 'pl-register-form',
  imports: [
    ReactiveFormsModule,
    PlField,
    PlInput,
    PlPasswordField,
    PlCheckbox,
    PlButton,
    PlAlert,
    PlErrorSummary,
  ],
  template: `<form class="pl-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
    <pl-error-summary
      [form]="form"
      [submitted]="tried()"
      [labels]="{ name: 'Full name', email: 'Email', password: 'Password', terms: 'Terms' }"
    />
    @if (error()) {
      <pl-alert tone="error" live>{{ error() }}</pl-alert>
    }
    <pl-field label="Full name"
      ><input plInput autocomplete="name" formControlName="name"
    /></pl-field>
    <pl-field label="Work email"
      ><input plInput type="email" autocomplete="email" formControlName="email"
    /></pl-field>
    <pl-field label="Password" hint="At least 12 characters. A few unrelated words work well."
      ><pl-password-field create formControlName="password"
    /></pl-field>
    <pl-checkbox formControlName="terms"
      ><ng-content select="[plTerms]" />I accept the terms of service</pl-checkbox
    >
    <button plButton variant="solid" tone="primary" type="submit" full [loading]="busy()">
      Create account
    </button>
    <ng-content />
  </form>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlRegisterForm {
  readonly busy = input(false, { transform: booleanAttribute });
  readonly error = input('');
  readonly submitted = output<{ name: string; email: string; password: string }>();
  protected readonly tried = signal(false);
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: Validators.required }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(12)],
    }),
    terms: new FormControl(false, { nonNullable: true, validators: accepted }),
  });
  protected submit(): void {
    this.form.markAllAsTouched();
    this.tried.set(true);
    if (!this.form.valid) return;
    const { name, email, password } = this.form.getRawValue();
    this.submitted.emit({ name, email, password });
  }
}

/** Password recovery in three steps: ask for a code, enter it, choose a new password. */
@Component({
  selector: 'pl-recovery-form',
  imports: [ReactiveFormsModule, PlField, PlInput, PlPasswordField, PlButton, PlAlert],
  template: `@if (error()) {
      <pl-alert tone="error" live>{{ error() }}</pl-alert>
    }
    @switch (step()) {
      @case ('email') {
        <form class="pl-form" (ngSubmit)="send()" novalidate>
          <pl-field label="Email" hint="We'll send a code if an account uses this address."
            ><input plInput type="email" autocomplete="username" [formControl]="email" /></pl-field
          ><button plButton variant="solid" tone="primary" type="submit" full [loading]="busy()">
            Send code
          </button>
        </form>
      }
      @case ('code') {
        <form class="pl-form" (ngSubmit)="reset()" novalidate>
          <pl-alert tone="info"
            >If an account uses {{ email.value }}, a code is on its way. It can take a few
            minutes.</pl-alert
          ><pl-field label="Code"
            ><input
              plInput
              autocomplete="one-time-code"
              inputmode="numeric"
              [formControl]="code" /></pl-field
          ><pl-field label="New password" hint="At least 12 characters."
            ><pl-password-field create [formControl]="password" /></pl-field
          ><button plButton variant="solid" tone="primary" type="submit" full [loading]="busy()">
            Set new password</button
          ><button
            plButton
            variant="ghost"
            type="button"
            full
            (click)="codeRequested.emit(email.value)"
          >
            Send another code
          </button>
        </form>
      }
      @case ('done') {
        <pl-alert tone="success" heading="Password changed" live
          >Sign in with your new password.</pl-alert
        >
        <ng-content />
      }
    }`,
  host: { class: 'pl-form' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlRecoveryForm {
  /** Your app moves this on once the server has answered. */
  readonly step = input<'email' | 'code' | 'done'>('email');
  readonly busy = input(false, { transform: booleanAttribute });
  readonly error = input('');
  readonly codeRequested = output<string>();
  readonly submitted = output<{ email: string; code: string; password: string }>();
  protected readonly email = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });
  protected readonly code = new FormControl('', {
    nonNullable: true,
    validators: Validators.required,
  });
  protected readonly password = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(12)],
  });
  protected send(): void {
    this.email.markAsTouched();
    if (this.email.valid) this.codeRequested.emit(this.email.value);
  }
  protected reset(): void {
    this.code.markAsTouched();
    this.password.markAsTouched();
    if (this.code.valid && this.password.valid)
      this.submitted.emit({
        email: this.email.value,
        code: this.code.value,
        password: this.password.value,
      });
  }
}
