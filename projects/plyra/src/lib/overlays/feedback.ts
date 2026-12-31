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
import { PlAnnouncer } from '../core/a11y';
import { PlIcon, PlIconName } from '../core/icons';
import { PL_MESSAGES } from '../core/messages';
import { PlButton, PlIconButton } from '../actions/actions';
import { PlPopover, PlPopoverTrigger } from './popover';

export type PlFeedbackTone = 'info' | 'success' | 'warning' | 'error';
const ICONS: Record<PlFeedbackTone, PlIconName> = {
  info: 'info',
  success: 'success',
  warning: 'warning',
  error: 'error',
};

/** A message that stays in the page, near what it is about. */
@Component({
  selector: 'pl-alert',
  imports: [PlIcon, PlIconButton],
  template: `@if (visible()) {
    <div
      class="pl-alert"
      [attr.data-tone]="tone()"
      [attr.data-variant]="variant()"
      [attr.role]="live() ? (tone() === 'error' ? 'alert' : 'status') : null"
    >
      <pl-icon [name]="icon()" size="md" />
      <div class="pl-alert-content">
        @if (heading()) {
          <p class="pl-alert-title">{{ heading() }}</p>
        }
        <div class="pl-alert-body"><ng-content /></div>
        <div class="pl-alert-actions"><ng-content select="[plAlertActions]" /></div>
      </div>
      @if (dismissible()) {
        <button
          type="button"
          plIconButton
          icon="close"
          size="sm"
          [label]="messages.dismiss"
          (click)="visible.set(false)"
        ></button>
      }
    </div>
  }`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlAlert {
  readonly tone = input<PlFeedbackTone>('info');
  readonly variant = input<'inline' | 'banner'>('inline');
  readonly heading = input('');
  readonly dismissible = input(false, { transform: booleanAttribute });
  /** Announces the message. Use it when the alert appears after an action, not when the page loads with it. */
  readonly live = input(false, { transform: booleanAttribute });
  readonly visible = model(true);
  protected readonly messages = inject(PL_MESSAGES);
  protected readonly icon = computed(() => ICONS[this.tone()]);
}

export interface PlToastOptions {
  message: string;
  heading?: string;
  tone?: PlFeedbackTone;
  /** Milliseconds on screen. 0 keeps it until dismissed. Errors and toasts with an action default to 0. */
  duration?: number;
  action?: { label: string; run: () => void };
}
export interface PlToastRef extends PlToastOptions {
  id: number;
  tone: PlFeedbackTone;
}

/** Shows short messages that do not interrupt. Add one `<pl-toast-outlet>` to the app. */
@Injectable({ providedIn: 'root' })
export class PlToasts {
  private readonly announcer = inject(PlAnnouncer);
  private next = 0;
  private readonly timers = new Map<
    number,
    { left: number; started: number; handle?: ReturnType<typeof setTimeout> }
  >();
  readonly items = signal<PlToastRef[]>([]);
  readonly snack = signal<PlToastRef | null>(null);

  show(options: PlToastOptions | string): number {
    const toast = this.create(options);
    this.items.update((items) => [...items.slice(-4), toast]);
    return toast.id;
  }
  /** One message at the bottom of the screen; a new one replaces it. */
  snackbar(options: PlToastOptions | string): number {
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
  private create(options: PlToastOptions | string): PlToastRef {
    const given = typeof options === 'string' ? { message: options } : options;
    const toast: PlToastRef = { tone: 'info', ...given, id: ++this.next };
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
  selector: 'pl-toast-outlet',
  imports: [PlIcon, PlIconButton, PlButton],
  template: `<section
      class="pl-toasts"
      aria-label="Messages"
      (mouseenter)="toasts.pause()"
      (mouseleave)="toasts.resume()"
      (focusin)="toasts.pause()"
      (focusout)="toasts.resume()"
    >
      @for (toast of toasts.items(); track toast.id) {
        <div class="pl-toast" animate.leave="pl-leaving" [attr.data-tone]="toast.tone">
          <pl-icon [name]="icons[toast.tone]" size="md" />
          <div class="pl-toast-content">
            @if (toast.heading) {
              <p class="pl-alert-title">{{ toast.heading }}</p>
            }
            <p>{{ toast.message }}</p>
            @if (toast.action; as action) {
              <button type="button" plButton size="sm" (click)="run(toast)">
                {{ action.label }}
              </button>
            }
          </div>
          <button
            type="button"
            plIconButton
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
        class="pl-snackbar"
        animate.leave="pl-leaving"
        aria-label="Message"
        (mouseenter)="toasts.pause()"
        (mouseleave)="toasts.resume()"
        (focusin)="toasts.pause()"
        (focusout)="toasts.resume()"
      >
        <p>{{ snack.message }}</p>
        @if (snack.action; as action) {
          <button type="button" class="pl-snackbar-action" (click)="run(snack)">
            {{ action.label }}
          </button>
        }
        <button
          type="button"
          class="pl-snackbar-close"
          [attr.aria-label]="messages.dismiss"
          (click)="toasts.dismiss(snack.id)"
        >
          <pl-icon name="close" />
        </button>
      </section>
    }`,
  host: { class: 'pl-contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlToastOutlet {
  protected readonly toasts = inject(PlToasts);
  protected readonly messages = inject(PL_MESSAGES);
  protected readonly icons = ICONS;
  protected run(toast: PlToastRef): void {
    toast.action?.run();
    this.toasts.dismiss(toast.id);
  }
}

/** A spinner with a text label. */
@Component({
  selector: 'pl-loading',
  template: `<span class="pl-spinner" aria-hidden="true"></span
    ><span [class.pl-visually-hidden]="!showLabel()">{{ label() }}</span>`,
  host: {
    class: 'pl-loading',
    role: 'status',
    '[attr.data-size]': 'size()',
    '[attr.data-overlay]': 'overlay() || null',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlLoading {
  readonly label = input('Loading');
  readonly showLabel = input(false, { transform: booleanAttribute });
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  /** Covers its nearest positioned parent. */
  readonly overlay = input(false, { transform: booleanAttribute });
}

export interface PlTaskStep {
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
  selector: 'pl-progress-steps',
  imports: [PlIcon],
  template: `<ol class="pl-task-steps" [attr.aria-label]="label()">
      @for (step of steps(); track step.label) {
        <li [attr.data-state]="step.state">
          <span class="pl-task-mark" aria-hidden="true">
            @switch (step.state) {
              @case ('running') {
                <span class="pl-spinner"></span>
              }
              @case ('done') {
                <pl-icon name="check" />
              }
              @case ('failed') {
                <pl-icon name="close" />
              }
            }
          </span>
          <span
            ><span class="pl-task-label">{{ step.label }}</span
            ><span class="pl-visually-hidden"> – {{ text[step.state] }}</span>
            @if (step.detail) {
              <span class="pl-task-detail">{{ step.detail }}</span>
            }
          </span>
        </li>
      }
    </ol>
    <p class="pl-visually-hidden" role="status">{{ summary() }}</p>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlProgressSteps {
  readonly steps = input.required<PlTaskStep[]>();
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

export interface PlNotification {
  id: string;
  title: string;
  body?: string;
  at: Date | string;
  read?: boolean;
  tone?: PlFeedbackTone;
}
/** A bell with an unread count and a list of recent notifications. */
@Component({
  selector: 'pl-notification-center',
  imports: [PlPopover, PlPopoverTrigger, PlIcon, PlButton, DatePipe],
  template: `<pl-popover label="Notifications" [padded]="false" [(open)]="open">
    <button
      plPopoverTrigger
      type="button"
      class="pl-button pl-icon-button"
      data-variant="ghost"
      data-size="md"
      [attr.aria-label]="unread() ? 'Notifications, ' + unread() + ' unread' : 'Notifications'"
    >
      <pl-icon name="bell" size="md" />
      @if (unread()) {
        <span class="pl-count" aria-hidden="true">{{ unread() > 99 ? '99+' : unread() }}</span>
      }
    </button>
    <div class="pl-notifications">
      <header>
        <h2>Notifications</h2>
        <button
          type="button"
          plButton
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
                class="pl-notification"
                [attr.data-unread]="!item.read || null"
                (click)="choose(item)"
              >
                <pl-icon
                  [name]="icons[item.tone ?? 'info']"
                  [attr.data-tone]="item.tone ?? 'info'"
                />
                <span
                  ><strong>{{ item.title }}</strong>
                  @if (!item.read) {
                    <span class="pl-visually-hidden"> (unread)</span>
                  }
                  @if (item.body) {
                    <span class="pl-notification-body">{{ item.body }}</span>
                  }
                  <time>{{ item.at | date: 'd MMM, HH:mm' }}</time></span
                >
              </button>
            </li>
          }
        </ul>
      } @else {
        <p class="pl-notifications-empty">You're all caught up.</p>
      }
    </div>
  </pl-popover>`,
  host: { class: 'pl-inline' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlNotificationCenter {
  readonly items = model.required<PlNotification[]>();
  readonly open = model(false);
  readonly chosen = output<PlNotification>();
  protected readonly icons = ICONS;
  protected readonly unread = computed(() => this.items().filter((item) => !item.read).length);
  protected markAll(): void {
    this.items.update((items) => items.map((item) => ({ ...item, read: true })));
  }
  protected choose(item: PlNotification): void {
    this.items.update((items) => items.map((x) => (x.id === item.id ? { ...x, read: true } : x)));
    this.chosen.emit(item);
  }
}
