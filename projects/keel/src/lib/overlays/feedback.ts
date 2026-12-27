import {
  ChangeDetectionStrategy,
  Component,
  Injectable,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { KlAnnouncer } from '../core/a11y';
import { KlIcon, KlIconName } from '../core/icons';
import { KL_MESSAGES } from '../core/messages';
import { KlButton, KlIconButton } from '../actions/actions';
import { KlPopover, KlPopoverTrigger } from './popover';

export type KlFeedbackTone = 'info' | 'success' | 'warning' | 'error';
const ICONS: Record<KlFeedbackTone, KlIconName> = {
  info: 'info',
  success: 'success',
  warning: 'warning',
  error: 'error',
};

/** A message that stays in the page, near what it is about. */
@Component({
  selector: 'kl-alert',
  imports: [KlIcon, KlIconButton],
  template: `@if (visible()) {
    <div
      class="kl-alert"
      [attr.data-tone]="tone()"
      [attr.data-variant]="variant()"
      [attr.role]="live() ? (tone() === 'error' ? 'alert' : 'status') : null"
    >
      <kl-icon [name]="icon()" size="md" />
      <div class="kl-alert-content">
        @if (heading()) {
          <p class="kl-alert-title">{{ heading() }}</p>
        }
        <div class="kl-alert-body"><ng-content /></div>
        <div class="kl-alert-actions"><ng-content select="[klAlertActions]" /></div>
      </div>
      @if (dismissible()) {
        <button
          type="button"
          klIconButton
          icon="close"
          size="sm"
          [label]="messages.dismiss"
          (click)="visible.set(false)"
        ></button>
      }
    </div>
  }`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlAlert {
  readonly tone = input<KlFeedbackTone>('info');
  readonly variant = input<'inline' | 'banner'>('inline');
  readonly heading = input('');
  readonly dismissible = input(false, { transform: booleanAttribute });
  /** Announces the message. Use it when the alert appears after an action, not when the page loads with it. */
  readonly live = input(false, { transform: booleanAttribute });
  readonly visible = model(true);
  protected readonly messages = inject(KL_MESSAGES);
  protected readonly icon = computed(() => ICONS[this.tone()]);
}

export interface KlToastOptions {
  message: string;
  heading?: string;
  tone?: KlFeedbackTone;
  /** Milliseconds on screen. 0 keeps it until dismissed. Errors and toasts with an action default to 0. */
  duration?: number;
  action?: { label: string; run: () => void };
}
export interface KlToastRef extends KlToastOptions {
  id: number;
  tone: KlFeedbackTone;
}

/** Shows short messages that do not interrupt. Add one `<kl-toast-outlet>` to the app. */
@Injectable({ providedIn: 'root' })
export class KlToasts {
  private readonly announcer = inject(KlAnnouncer);
  private next = 0;
  private readonly timers = new Map<
    number,
    { left: number; started: number; handle?: ReturnType<typeof setTimeout> }
  >();
  readonly items = signal<KlToastRef[]>([]);
  readonly snack = signal<KlToastRef | null>(null);

  show(options: KlToastOptions | string): number {
    const toast = this.create(options);
    this.items.update((items) => [...items.slice(-4), toast]);
    return toast.id;
  }
  /** One message at the bottom of the screen; a new one replaces it. */
  snackbar(options: KlToastOptions | string): number {
    const previous = this.snack();
    if (previous) this.dismiss(previous.id);
    const toast = this.create(options);
    this.snack.set(toast);
    return toast.id;
  }
  dismiss(id: number): void {
    clearTimeout(this.timers.get(id)?.handle);
    this.timers.delete(id);
    this.items.update((items) => items.filter((item) => item.id !== id));
    if (this.snack()?.id === id) this.snack.set(null);
  }
  /** Stops every countdown, so messages stay while someone reads or reaches them. */
  pause(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer.handle);
      if (timer.handle) timer.left -= Date.now() - timer.started;
      timer.handle = undefined;
    }
  }
  resume(): void {
    for (const [id, timer] of this.timers) {
      if (timer.handle) continue;
      timer.started = Date.now();
      timer.handle = setTimeout(() => this.dismiss(id), Math.max(1000, timer.left));
    }
  }
  private create(options: KlToastOptions | string): KlToastRef {
    const given = typeof options === 'string' ? { message: options } : options;
    const toast: KlToastRef = { tone: 'info', ...given, id: ++this.next };
    this.announcer.announce(
      [toast.heading, toast.message].filter(Boolean).join('. '),
      toast.tone === 'error',
    );
    const duration = toast.duration ?? (toast.action || toast.tone === 'error' ? 0 : 6000);
    if (duration) {
      this.timers.set(toast.id, {
        left: duration,
        started: Date.now(),
        handle: setTimeout(() => this.dismiss(toast.id), duration),
      });
    }
    return toast;
  }
}

/** Where toasts and snackbars appear. Add it once, at the end of the app component. */
@Component({
  selector: 'kl-toast-outlet',
  imports: [KlIcon, KlIconButton, KlButton],
  template: `<section
      class="kl-toasts"
      aria-label="Messages"
      (mouseenter)="toasts.pause()"
      (mouseleave)="toasts.resume()"
      (focusin)="toasts.pause()"
      (focusout)="toasts.resume()"
    >
      @for (toast of toasts.items(); track toast.id) {
        <div class="kl-toast" [attr.data-tone]="toast.tone">
          <kl-icon [name]="icons[toast.tone]" size="md" />
          <div class="kl-toast-content">
            @if (toast.heading) {
              <p class="kl-alert-title">{{ toast.heading }}</p>
            }
            <p>{{ toast.message }}</p>
            @if (toast.action; as action) {
              <button type="button" klButton size="sm" (click)="run(toast)">
                {{ action.label }}
              </button>
            }
          </div>
          <button
            type="button"
            klIconButton
            icon="close"
            size="sm"
            [label]="messages.dismiss"
            (click)="toasts.dismiss(toast.id)"
          ></button>
        </div>
      }
    </section>
    @if (toasts.snack(); as snack) {
      <section
        class="kl-snackbar"
        aria-label="Message"
        (mouseenter)="toasts.pause()"
        (mouseleave)="toasts.resume()"
        (focusin)="toasts.pause()"
        (focusout)="toasts.resume()"
      >
        <p>{{ snack.message }}</p>
        @if (snack.action; as action) {
          <button type="button" class="kl-snackbar-action" (click)="run(snack)">
            {{ action.label }}
          </button>
        }
        <button
          type="button"
          class="kl-snackbar-close"
          [attr.aria-label]="messages.dismiss"
          (click)="toasts.dismiss(snack.id)"
        >
          <kl-icon name="close" />
        </button>
      </section>
    }`,
  host: { class: 'kl-contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlToastOutlet {
  protected readonly toasts = inject(KlToasts);
  protected readonly messages = inject(KL_MESSAGES);
  protected readonly icons = ICONS;
  protected run(toast: KlToastRef): void {
    toast.action?.run();
    this.toasts.dismiss(toast.id);
  }
}

/** A spinner with a text label. */
@Component({
  selector: 'kl-loading',
  template: `<span class="kl-spinner" aria-hidden="true"></span
    ><span [class.kl-visually-hidden]="!showLabel()">{{ label() }}</span>`,
  host: {
    class: 'kl-loading',
    role: 'status',
    '[attr.data-size]': 'size()',
    '[attr.data-overlay]': 'overlay() || null',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlLoading {
  readonly label = input('Loading');
  readonly showLabel = input(false, { transform: booleanAttribute });
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  /** Covers its nearest positioned parent. */
  readonly overlay = input(false, { transform: booleanAttribute });
}

export interface KlTaskStep {
  label: string;
  state: 'waiting' | 'running' | 'done' | 'failed';
  detail?: string;
}
const STATE_TEXT = {
  waiting: 'Waiting',
  running: 'In progress',
  done: 'Done',
  failed: 'Failed',
} as const;
/** Progress of a background job made of named steps. */
@Component({
  selector: 'kl-progress-steps',
  imports: [KlIcon],
  template: `<ol class="kl-task-steps" [attr.aria-label]="label()">
      @for (step of steps(); track step.label) {
        <li [attr.data-state]="step.state">
          <span class="kl-task-mark" aria-hidden="true">
            @switch (step.state) {
              @case ('running') {
                <span class="kl-spinner"></span>
              }
              @case ('done') {
                <kl-icon name="check" />
              }
              @case ('failed') {
                <kl-icon name="close" />
              }
            }
          </span>
          <span
            ><span class="kl-task-label">{{ step.label }}</span
            ><span class="kl-visually-hidden"> – {{ text[step.state] }}</span>
            @if (step.detail) {
              <span class="kl-task-detail">{{ step.detail }}</span>
            }
          </span>
        </li>
      }
    </ol>
    <p class="kl-visually-hidden" role="status">{{ summary() }}</p>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlProgressSteps {
  readonly steps = input.required<KlTaskStep[]>();
  readonly label = input('Progress');
  protected readonly text = STATE_TEXT;
  protected readonly summary = computed(() => {
    const steps = this.steps();
    const failed = steps.find((step) => step.state === 'failed');
    if (failed) return `${failed.label} failed`;
    const done = steps.filter((step) => step.state === 'done').length;
    return done === steps.length ? 'All steps done' : `${done} of ${steps.length} steps done`;
  });
}

export interface KlNotification {
  id: string;
  title: string;
  body?: string;
  at: Date | string;
  read?: boolean;
  tone?: KlFeedbackTone;
}
/** A bell with an unread count and a list of recent notifications. */
@Component({
  selector: 'kl-notification-center',
  imports: [KlPopover, KlPopoverTrigger, KlIcon, KlButton, DatePipe],
  template: `<kl-popover label="Notifications" [padded]="false" [(open)]="open">
    <button
      klPopoverTrigger
      type="button"
      class="kl-button kl-icon-button"
      data-variant="ghost"
      data-size="md"
      [attr.aria-label]="unread() ? 'Notifications, ' + unread() + ' unread' : 'Notifications'"
    >
      <kl-icon name="bell" size="md" />
      @if (unread()) {
        <span class="kl-count" aria-hidden="true">{{ unread() > 99 ? '99+' : unread() }}</span>
      }
    </button>
    <div class="kl-notifications">
      <header>
        <h2>Notifications</h2>
        <button
          type="button"
          klButton
          variant="ghost"
          size="sm"
          [disabled]="!unread()"
          (click)="markAll()"
        >
          Mark all as read
        </button>
      </header>
      @if (items().length) {
        <ul>
          @for (item of items(); track item.id) {
            <li>
              <button
                type="button"
                class="kl-notification"
                [attr.data-unread]="!item.read || null"
                (click)="choose(item)"
              >
                <kl-icon
                  [name]="icons[item.tone ?? 'info']"
                  [attr.data-tone]="item.tone ?? 'info'"
                />
                <span
                  ><strong>{{ item.title }}</strong>
                  @if (!item.read) {
                    <span class="kl-visually-hidden"> (unread)</span>
                  }
                  @if (item.body) {
                    <span class="kl-notification-body">{{ item.body }}</span>
                  }
                  <time>{{ item.at | date: 'd MMM, HH:mm' }}</time></span
                >
              </button>
            </li>
          }
        </ul>
      } @else {
        <p class="kl-notifications-empty">You're all caught up.</p>
      }
    </div>
  </kl-popover>`,
  host: { class: 'kl-inline' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlNotificationCenter {
  readonly items = model.required<KlNotification[]>();
  readonly open = model(false);
  readonly chosen = output<KlNotification>();
  protected readonly icons = ICONS;
  protected readonly unread = computed(() => this.items().filter((item) => !item.read).length);
  protected markAll(): void {
    this.items.update((items) => items.map((item) => ({ ...item, read: true })));
  }
  protected choose(item: KlNotification): void {
    this.items.update((items) => items.map((x) => (x.id === item.id ? { ...x, read: true } : x)));
    this.chosen.emit(item);
  }
}
