import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  Injectable,
  Injector,
  TemplateRef,
  Type,
  ViewEncapsulation,
  booleanAttribute,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Dialog, DialogRef, DIALOG_DATA } from '@angular/cdk/dialog';
import { firstValueFrom } from 'rxjs';
import { klId } from '../core/a11y';
import { KlIconButton, KlButton } from '../actions/actions';
import { KL_MESSAGES } from '../core/messages';

const PANEL = `<ng-template #panel>
  <header class="kl-dialog-header">
    <div>
      <h2 class="kl-dialog-title" [id]="titleId">{{ heading() }}</h2>
      @if (description()) { <p class="kl-dialog-description" [id]="descriptionId">{{ description() }}</p> }
    </div>
    @if (dismissible()) { <button type="button" klIconButton icon="close" [label]="messages.close" (click)="open.set(false)"></button> }
  </header>
  <div class="kl-dialog-body" [attr.tabindex]="scrollFocus() ? 0 : null"><ng-content /></div>
  <footer class="kl-dialog-footer"><ng-content select="[klDialogFooter]" /></footer>
</ng-template>`;

/** Shared open, close and focus behaviour of every modal panel. */
@Directive()
export abstract class KlModalBase {
  readonly open = model(false);
  readonly heading = input.required<string>();
  readonly description = input('');
  /** Whether Escape, the backdrop and the close button work. Turn off only while saving. */
  readonly dismissible = input(true, { transform: booleanAttribute });
  /** Makes the body focusable, so long text without controls can be scrolled by keyboard. */
  readonly scrollFocus = input(false, { transform: booleanAttribute });
  readonly closed = output<void>();
  protected readonly titleId = klId('kl-title');
  protected readonly descriptionId = klId('kl-desc');
  protected readonly messages = inject(KL_MESSAGES);
  protected readonly panel = viewChild.required<TemplateRef<unknown>>('panel');
  private readonly dialog = inject(Dialog);
  private ref?: DialogRef<unknown, unknown>;
  protected abstract panelClass(): string[];
  protected role: 'dialog' | 'alertdialog' = 'dialog';

  constructor() {
    effect((onCleanup) => {
      if (!this.open()) return;
      const ref = untracked(() =>
        this.dialog.open(this.panel(), {
          panelClass: ['kl-dialog-pane', ...this.panelClass()],
          backdropClass: 'kl-scrim',
          disableClose: true,
          role: this.role,
          ariaLabelledBy: this.titleId,
          ariaDescribedBy: this.description() ? this.descriptionId : null,
          autoFocus: 'first-tabbable',
        }),
      );
      this.ref = ref;
      const dismiss = () => this.dismissible() && this.open.set(false);
      ref.closed.subscribe(() => this.open.set(false));
      ref.backdropClick.subscribe(dismiss);
      ref.keydownEvents.subscribe((event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault();
          dismiss();
        }
      });
      onCleanup(() => {
        ref.close();
        this.ref = undefined;
        this.closed.emit();
      });
    });
  }
}

/** A modal dialog for a short task or decision. */
@Component({
  selector: 'kl-dialog',
  imports: [KlIconButton],
  template: PANEL,
  host: { class: 'kl-contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlDialog extends KlModalBase {
  readonly size = input<'sm' | 'md' | 'lg' | 'full'>('md');
  protected override panelClass() {
    return ['kl-dialog', `kl-dialog-${this.size()}`];
  }
}

/** A modal panel from the edge of the screen, for longer forms and details. */
@Component({
  selector: 'kl-drawer',
  imports: [KlIconButton],
  template: PANEL,
  host: { class: 'kl-contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlDrawer extends KlModalBase {
  readonly side = input<'end' | 'start' | 'bottom'>('end');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  protected override panelClass() {
    return ['kl-drawer', `kl-drawer-${this.side()}`, `kl-drawer-${this.size()}`];
  }
}

/** A panel beside the page that does not block it. */
@Component({
  selector: 'kl-side-panel',
  imports: [KlIconButton],
  template: `@if (open()) {
    <aside
      class="kl-side-panel"
      [attr.aria-labelledby]="titleId"
      (keydown.escape)="open.set(false)"
    >
      <header class="kl-dialog-header">
        <h2 class="kl-dialog-title" [id]="titleId">{{ heading() }}</h2>
        <button
          type="button"
          klIconButton
          icon="close"
          [label]="messages.close"
          (click)="open.set(false)"
        ></button>
      </header>
      <div class="kl-dialog-body"><ng-content /></div>
    </aside>
  }`,
  host: { class: 'kl-contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlSidePanel {
  readonly open = model(true);
  readonly heading = input.required<string>();
  protected readonly titleId = klId('kl-title');
  protected readonly messages = inject(KL_MESSAGES);
}

export interface KlConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** `danger` styles the final button and puts first focus on Cancel. */
  tone?: 'primary' | 'danger';
  /** Text the person must type before confirming. For actions that cannot be undone. */
  typeToConfirm?: string;
}

@Component({
  selector: 'kl-confirm-panel',
  imports: [KlButton],
  template: `<header class="kl-dialog-header">
      <h2 class="kl-dialog-title" id="kl-confirm-title">{{ data.title }}</h2>
    </header>
    <div class="kl-dialog-body">
      <p id="kl-confirm-message">{{ data.message }}</p>
      @if (data.typeToConfirm) {
        <label class="kl-label" for="kl-confirm-type"
          >Type {{ data.typeToConfirm }} to confirm</label
        >
        <input
          id="kl-confirm-type"
          class="kl-input"
          autocomplete="off"
          [value]="typed()"
          (input)="typed.set($any($event.target).value)"
        />
      }
    </div>
    <footer class="kl-dialog-footer">
      <button type="button" klButton (click)="ref.close(false)">
        {{ data.cancelLabel ?? messages.cancel }}
      </button>
      <button
        type="button"
        klButton
        variant="solid"
        [tone]="data.tone ?? 'primary'"
        [disabled]="!!data.typeToConfirm && typed() !== data.typeToConfirm"
        (click)="ref.close(true)"
      >
        {{ data.confirmLabel ?? messages.confirm }}
      </button>
    </footer>`,
  host: { class: 'kl-contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
class KlConfirmPanel {
  protected readonly data = inject<KlConfirmOptions>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  protected readonly messages = inject(KL_MESSAGES);
  protected readonly typed = signal('');
}

/** Opens dialogs from code. */
@Injectable({ providedIn: 'root' })
export class KlDialogs {
  private readonly dialog = inject(Dialog);
  /** Asks a yes or no question. Resolves to false when dismissed. */
  async confirm(options: KlConfirmOptions): Promise<boolean> {
    const ref = this.dialog.open<boolean>(KlConfirmPanel, {
      data: options,
      role: 'alertdialog',
      panelClass: ['kl-dialog-pane', 'kl-dialog', 'kl-dialog-sm'],
      backdropClass: 'kl-scrim',
      ariaLabelledBy: 'kl-confirm-title',
      ariaDescribedBy: 'kl-confirm-message',
      autoFocus: 'first-tabbable',
    });
    return (await firstValueFrom(ref.closed)) ?? false;
  }
  /** Opens your component in a modal. It can inject `DialogRef` and `DIALOG_DATA` from `@angular/cdk/dialog`. */
  async open<R, D = unknown>(
    component: Type<unknown>,
    options: { label: string; data?: D; size?: 'sm' | 'md' | 'lg' | 'full'; injector?: Injector },
  ): Promise<R | undefined> {
    const ref = this.dialog.open<R, D>(component, {
      data: options.data,
      injector: options.injector,
      ariaLabel: options.label,
      panelClass: ['kl-dialog-pane', 'kl-dialog', `kl-dialog-${options.size ?? 'md'}`],
      backdropClass: 'kl-scrim',
    });
    return firstValueFrom(ref.closed);
  }
}
