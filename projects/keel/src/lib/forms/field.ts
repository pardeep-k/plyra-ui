import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  DoCheck,
  ElementRef,
  InjectionToken,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { AbstractControl, FormGroup, NgControl, ValidationErrors } from '@angular/forms';
import { klId } from '../core/a11y';
import { KlIcon } from '../core/icons';
import { KL_MESSAGES } from '../core/messages';
import { KL_FIELD, KlFieldContext } from './control';

export type KlErrorMessages = Record<string, (detail: never) => string>;
const plural = (n: number) => `${n} character${n === 1 ? '' : 's'}`;
/** Text for each validator. Provide your own object to translate or add validators. */
export const KL_ERROR_MESSAGES = new InjectionToken<KlErrorMessages>('KL_ERROR_MESSAGES', {
  providedIn: 'root',
  factory: () => KL_DEFAULT_ERRORS,
});
export const KL_DEFAULT_ERRORS: KlErrorMessages = {
  required: () => 'Enter a value.',
  email: () => 'Enter an email address, like name@example.com.',
  min: (e: { min: number }) => `Enter ${e.min} or more.`,
  max: (e: { max: number }) => `Enter ${e.max} or less.`,
  minlength: (e: { requiredLength: number }) => `Use at least ${plural(e.requiredLength)}.`,
  maxlength: (e: { requiredLength: number }) => `Use ${plural(e.requiredLength)} or fewer.`,
  pattern: () => 'Check the format.',
  mask: () => 'Fill in every character.',
  date: () => 'Enter a valid date.',
};
export function klErrorText(errors: ValidationErrors | null, messages: KlErrorMessages): string {
  // Unreadable text comes first: "Enter a value" would be wrong while there is text in the box.
  const first =
    errors &&
    (Object.entries(errors).find(([name]) => name === 'date') ?? Object.entries(errors)[0]);
  if (!first) return '';
  if (typeof first[1] === 'string') return first[1];
  return messages[first[0]]?.(first[1] as never) ?? 'Check this value.';
}

/** Label, hint and error around any control. Reads errors from the form control inside it. */
@Component({
  selector: 'kl-field',
  imports: [KlIcon],
  template: `<label
      class="kl-label"
      [id]="labelId"
      [attr.for]="controlId"
      [class.kl-visually-hidden]="hideLabel()"
    >
      {{ label() }}
      @if (required() && !hideLabel()) {
        <span class="kl-required">({{ messages.required }})</span>
      } @else if (optional()) {
        <span class="kl-required">({{ messages.optional }})</span>
      }
    </label>
    <ng-content />
    @if (hint()) {
      <p class="kl-hint" [id]="hintId">{{ hint() }}</p>
    }
    <p class="kl-error" [id]="errorId" aria-live="polite">
      @if (message(); as text) {
        <kl-icon name="error" />{{ text }}
      }
    </p>`,
  providers: [{ provide: KL_FIELD, useExisting: KlField }],
  host: { class: 'kl-field', '[attr.data-invalid]': 'invalid() || null' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlField implements KlFieldContext, DoCheck {
  readonly label = input.required<string>();
  readonly hint = input('');
  /** Shown instead of validator messages. Use it for errors from the server. */
  readonly error = input('');
  readonly required = input(false, { transform: booleanAttribute });
  readonly optional = input(false, { transform: booleanAttribute });
  /** Keeps the label for screen readers only. */
  readonly hideLabel = input(false, { transform: booleanAttribute });
  protected readonly messages = inject(KL_MESSAGES);
  private readonly errors = inject(KL_ERROR_MESSAGES);
  readonly controlId = klId('kl-control');
  readonly labelId = `${this.controlId}-label`;
  protected readonly hintId = `${this.controlId}-hint`;
  protected readonly errorId = `${this.controlId}-error`;
  private control?: NgControl;
  private readonly controlError = signal('');
  protected readonly message = computed(() => this.error() || this.controlError());
  readonly invalid = computed(() => !!this.message());
  readonly describedBy = computed(
    () =>
      [this.hint() && this.hintId, this.message() && this.errorId].filter(Boolean).join(' ') ||
      null,
  );

  registerControl(control: NgControl): void {
    this.control = control;
  }
  ngDoCheck(): void {
    // Form state has no signal for `touched`, so it is read on each check, as Angular's own directives do.
    const c = this.control;
    this.controlError.set(c?.invalid && c.touched ? klErrorText(c.errors, this.errors) : '');
  }
}

/** Styles a native input, textarea or select and connects it to its `kl-field`. */
@Directive({
  selector: 'input[klInput], textarea[klInput], select[klInput]',
  host: {
    class: 'kl-input',
    '[id]': 'id()',
    '[attr.data-size]': 'size()',
    '[attr.aria-describedby]': 'field?.describedBy() ?? null',
    '[attr.aria-invalid]': 'field?.invalid() || invalid() || null',
    '[attr.aria-required]': 'field?.required() || null',
  },
})
export class KlInput {
  protected readonly field = inject(KL_FIELD, { optional: true });
  readonly id = input<string>(this.field?.controlId ?? klId('kl-input'));
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  /** Marks the control as wrong when it is not inside a `kl-field`. */
  readonly invalid = input(false, { transform: booleanAttribute });
  constructor() {
    const control = inject(NgControl, { optional: true, self: true });
    if (control) this.field?.registerControl(control);
  }
}

/** Grows a textarea with its text, up to `maxRows`. */
@Directive({
  selector: 'textarea[klAutosize]',
  host: { '(input)': 'fit()', '[style.resize]': '"none"' },
})
export class KlAutosize {
  readonly maxRows = input(12);
  private readonly host = inject<ElementRef<HTMLTextAreaElement>>(ElementRef).nativeElement;
  constructor() {
    afterNextRender(() => this.fit());
  }
  fit(): void {
    const style = getComputedStyle(this.host);
    const extra = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    const max = (parseFloat(style.lineHeight) || 20) * this.maxRows() + extra;
    this.host.style.height = 'auto';
    this.host.style.height = `${Math.min(this.host.scrollHeight + 2, max)}px`;
  }
}

/** Puts an icon, prefix or button inside the edge of an input. */
@Component({
  selector: 'kl-input-group',
  template: `<span class="kl-input-prefix"><ng-content select="[klPrefix]" /></span
    ><ng-content /><span class="kl-input-suffix"><ng-content select="[klSuffix]" /></span>`,
  host: { class: 'kl-input-group' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlInputGroup {}

export interface KlFormError {
  /** Id of the control to focus, or its form control name. */
  target: string;
  message: string;
}
/** A list of what is wrong, shown at the top after a failed submit. Moves focus to itself. */
@Component({
  selector: 'kl-error-summary',
  imports: [KlIcon],
  template: `@if (list().length) {
    <div
      class="kl-alert"
      data-tone="error"
      tabindex="-1"
      role="alert"
      aria-labelledby="{{ headingId }}"
    >
      <kl-icon name="error" size="md" />
      <div class="kl-alert-content">
        <h2 class="kl-alert-title" [id]="headingId">{{ heading() }}</h2>
        <ul class="kl-error-list">
          @for (error of list(); track error.target) {
            <li>
              <a class="kl-link" href="#{{ error.target }}" (click)="go($event, error.target)">{{
                error.message
              }}</a>
            </li>
          }
        </ul>
      </div>
    </div>
  }`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlErrorSummary {
  readonly heading = input('Fix these to continue');
  readonly errors = input<KlFormError[]>([]);
  /** Builds the list from a form group once `submitted` is true. */
  readonly form = input<FormGroup>();
  readonly submitted = input(false, { transform: booleanAttribute });
  /** Field names for messages built from `form`. */
  readonly labels = input<Record<string, string>>({});
  protected readonly headingId = klId('kl-errors');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly text = inject(KL_ERROR_MESSAGES);
  private readonly version = signal(0);
  protected readonly list = computed<KlFormError[]>(() => {
    this.version();
    const form = this.form();
    if (!form || !this.submitted()) return this.errors();
    return Object.entries(form.controls as Record<string, AbstractControl>)
      .filter(([, control]) => control.invalid)
      .map(([name, control]) => ({
        target: name,
        message: `${this.labels()[name] ?? name}: ${klErrorText(control.errors, this.text)}`,
      }));
  });
  constructor() {
    effect((onCleanup) => {
      const sub = this.form()?.statusChanges.subscribe(() => this.version.update((v) => v + 1));
      onCleanup(() => sub?.unsubscribe());
    });
    let had = false;
    effect(() => {
      const has = this.list().length > 0;
      if (has && !had) setTimeout(() => this.host.querySelector<HTMLElement>('.kl-alert')?.focus());
      had = has;
    });
  }
  protected go(event: Event, target: string): void {
    event.preventDefault();
    const scope = this.host.closest('form') ?? document;
    const element =
      document.getElementById(target) ??
      scope.querySelector<HTMLElement>(
        `[formcontrolname="${CSS.escape(target)}"], [name="${CSS.escape(target)}"]`,
      );
    const focusable = element?.matches('input, select, textarea, button, [tabindex]')
      ? element
      : element?.querySelector<HTMLElement>('input, select, textarea, button, [tabindex="0"]');
    focusable?.focus();
  }
}
