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
import { KlButton } from '../actions/actions';
import { KL_MESSAGES } from '../core/messages';
import { KlIcon } from '../core/icons';
import { KlCheckbox } from '../forms/choices';
import { KlControl } from '../forms/control';
import { KlErrorSummary, KlField, KlInput } from '../forms/field';
import { KlAlert } from '../overlays/feedback';

/** The frame for sign-in, registration and recovery screens. */
@Component({
  selector: 'kl-auth-layout',
  template: `<div class="kl-auth">
    <div class="kl-auth-brand"><ng-content select="[klBrand]" /></div>
    <div class="kl-auth-panel">
      <h1 class="kl-page-title">{{ heading() }}</h1>
      @if (description()) {
        <p class="kl-page-description">{{ description() }}</p>
      }
      <ng-content />
    </div>
    <div class="kl-auth-footer"><ng-content select="[klAuthFooter]" /></div>
  </div>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlAuthLayout {
  readonly heading = input.required<string>();
  readonly description = input('');
}

/** A password with a show button and, for new passwords, a length meter. */
@Component({
  selector: 'kl-password-field',
  imports: [KlIcon],
  template: `<div class="kl-input-group">
      <input
        #box
        class="kl-input"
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
      <span class="kl-input-suffix"
        ><button
          type="button"
          class="kl-input-button"
          [attr.aria-label]="shown() ? messages.hidePassword : messages.showPassword"
          [disabled]="isDisabled()"
          (click)="shown.set(!shown())"
        >
          <kl-icon [name]="shown() ? 'eye-off' : 'eye'" /></button
      ></span>
    </div>
    @if (create() && value()) {
      <p class="kl-hint kl-strength" role="status" [attr.data-level]="level()">
        <span aria-hidden="true"></span>{{ words[level()] }}
      </p>
    }`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlPasswordField extends KlControl<string> {
  /** Use when someone chooses a new password. */
  readonly create = input(false, { transform: booleanAttribute });
  protected readonly shown = signal(false);
  protected readonly messages = inject(KL_MESSAGES);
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
  selector: 'kl-sign-in-form',
  imports: [ReactiveFormsModule, KlField, KlInput, KlPasswordField, KlCheckbox, KlButton, KlAlert],
  template: `<form class="kl-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
    @if (error()) {
      <kl-alert tone="error" live>{{ error() }}</kl-alert>
    }
    <kl-field label="Email"
      ><input klInput type="email" autocomplete="username" formControlName="email"
    /></kl-field>
    <kl-field label="Password"><kl-password-field formControlName="password" /></kl-field>
    @if (offerRemember()) {
      <kl-checkbox formControlName="remember">Keep me signed in</kl-checkbox>
    }
    <button klButton variant="solid" tone="primary" type="submit" full [loading]="busy()">
      Sign in
    </button>
    <ng-content />
  </form>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlSignInForm {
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
  selector: 'kl-register-form',
  imports: [
    ReactiveFormsModule,
    KlField,
    KlInput,
    KlPasswordField,
    KlCheckbox,
    KlButton,
    KlAlert,
    KlErrorSummary,
  ],
  template: `<form class="kl-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
    <kl-error-summary
      [form]="form"
      [submitted]="tried()"
      [labels]="{ name: 'Full name', email: 'Email', password: 'Password', terms: 'Terms' }"
    />
    @if (error()) {
      <kl-alert tone="error" live>{{ error() }}</kl-alert>
    }
    <kl-field label="Full name"
      ><input klInput autocomplete="name" formControlName="name"
    /></kl-field>
    <kl-field label="Work email"
      ><input klInput type="email" autocomplete="email" formControlName="email"
    /></kl-field>
    <kl-field label="Password" hint="At least 12 characters. A few unrelated words work well."
      ><kl-password-field create formControlName="password"
    /></kl-field>
    <kl-checkbox formControlName="terms"
      ><ng-content select="[klTerms]" />I accept the terms of service</kl-checkbox
    >
    <button klButton variant="solid" tone="primary" type="submit" full [loading]="busy()">
      Create account
    </button>
    <ng-content />
  </form>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlRegisterForm {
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
  selector: 'kl-recovery-form',
  imports: [ReactiveFormsModule, KlField, KlInput, KlPasswordField, KlButton, KlAlert],
  template: `@if (error()) {
      <kl-alert tone="error" live>{{ error() }}</kl-alert>
    }
    @switch (step()) {
      @case ('email') {
        <form class="kl-form" (ngSubmit)="send()" novalidate>
          <kl-field label="Email" hint="We'll send a code if an account uses this address."
            ><input klInput type="email" autocomplete="username" [formControl]="email" /></kl-field
          ><button klButton variant="solid" tone="primary" type="submit" full [loading]="busy()">
            Send code
          </button>
        </form>
      }
      @case ('code') {
        <form class="kl-form" (ngSubmit)="reset()" novalidate>
          <kl-alert tone="info"
            >If an account uses {{ email.value }}, a code is on its way. It can take a few
            minutes.</kl-alert
          ><kl-field label="Code"
            ><input
              klInput
              autocomplete="one-time-code"
              inputmode="numeric"
              [formControl]="code" /></kl-field
          ><kl-field label="New password" hint="At least 12 characters."
            ><kl-password-field create [formControl]="password" /></kl-field
          ><button klButton variant="solid" tone="primary" type="submit" full [loading]="busy()">
            Set new password</button
          ><button
            klButton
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
        <kl-alert tone="success" heading="Password changed" live
          >Sign in with your new password.</kl-alert
        >
        <ng-content />
      }
    }`,
  host: { class: 'kl-form' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlRecoveryForm {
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
