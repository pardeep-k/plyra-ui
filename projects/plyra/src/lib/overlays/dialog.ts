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
import type { OverlayRef } from '@angular/cdk/overlay';
import { firstValueFrom } from 'rxjs';
import { plId } from '../core/a11y';
import { PlIconButton, PlButton } from '../actions/actions';
import { PL_MESSAGES } from '../core/messages';
import { plLeave } from '../core/motion';

const PANEL = `<ng-template #panel>
  <header class="pl-dialog-header">
    <div>
      <h2 class="pl-dialog-title" [id]="titleId">{{ heading() }}</h2>
      @if (description()) { <p class="pl-dialog-description" [id]="descriptionId">{{ description() }}</p> }
    </div>
    @if (dismissible()) { <button type="button" plIconButton icon="close" [label]="messages.close" (click)="open.set(false)"></button> }
  </header>
  <div class="pl-dialog-body" [attr.tabindex]="scrollFocus() ? 0 : null"><ng-content /></div>
  <footer class="pl-dialog-footer"><ng-content select="[plDialogFooter]" /></footer>
</ng-template>`;

/** Runs just before a dialog closes, while it is still on screen. */
const leave = (ref: { overlayRef: OverlayRef }): boolean => {
  if (ref.overlayRef.hostElement) plLeave(ref.overlayRef.hostElement);
  return true;
};

/** Shared open, close and focus behaviour of every modal panel. */
@Directive()
export abstract class PlModalBase {
  readonly open = model(false);
  readonly heading = input.required<string>();
  readonly description = input('');
  /** Whether Escape, the backdrop and the close button work. Turn off only while saving. */
  readonly dismissible = input(true, { transform: booleanAttribute });
  /** Makes the body focusable, so long text without controls can be scrolled by keyboard. */
  readonly scrollFocus = input(false, { transform: booleanAttribute });
  readonly closed = output<void>();
  protected readonly titleId = plId('pl-title');
  protected readonly descriptionId = plId('pl-desc');
  protected readonly messages = inject(PL_MESSAGES);
  protected readonly panel = viewChild.required<TemplateRef<unknown>>('panel');
  private readonly dialog = inject(Dialog);
  private ref?: DialogRef<unknown, unknown>;
  protected abstract panelClass(): string[];
  protected role: 'dialog' | 'alertdialog' = 'dialog';

  constructor() {
    effect((onCleanup) => {
      if (!this.open()) return;
      const ref: DialogRef<unknown, unknown> = untracked(() =>
        this.dialog.open(this.panel(), {
          panelClass: ['pl-dialog-pane', ...this.panelClass()],
          backdropClass: 'pl-scrim',
          disableClose: true,
          closePredicate: () => leave(ref),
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
  selector: 'pl-dialog',
  imports: [PlIconButton],
  template: PANEL,
  host: { class: 'pl-contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlDialog extends PlModalBase {
  readonly size = input<'sm' | 'md' | 'lg' | 'full'>('md');
  protected override panelClass() {
    return ['pl-dialog', `pl-dialog-${this.size()}`];
  }
}

/** A modal panel from the edge of the screen, for longer forms and details. */
@Component({
  selector: 'pl-drawer',
  imports: [PlIconButton],
  template: PANEL,
  host: { class: 'pl-contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlDrawer extends PlModalBase {
  readonly side = input<'end' | 'start' | 'bottom'>('end');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  protected override panelClass() {
    return ['pl-drawer', `pl-drawer-${this.side()}`, `pl-drawer-${this.size()}`];
  }
}

/** A panel beside the page that does not block it. */
@Component({
  selector: 'pl-side-panel',
  imports: [PlIconButton],
  template: `@if (open()) {
    <aside
      class="pl-side-panel"
      [attr.aria-labelledby]="titleId"
      (keydown.escape)="open.set(false)"
    >
      <header class="pl-dialog-header">
        <h2 class="pl-dialog-title" [id]="titleId">{{ heading() }}</h2>
        <button
          type="button"
          plIconButton
          icon="close"
          [label]="messages.close"
          (click)="open.set(false)"
        ></button>
      </header>
      <div class="pl-dialog-body"><ng-content /></div>
    </aside>
  }`,
  host: { class: 'pl-contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlSidePanel {
  readonly open = model(true);
  readonly heading = input.required<string>();
  protected readonly titleId = plId('pl-title');
  protected readonly messages = inject(PL_MESSAGES);
}

export interface PlConfirmOptions {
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
  selector: 'pl-confirm-panel',
  imports: [PlButton],
  template: `<header class="pl-dialog-header">
      <h2 class="pl-dialog-title" id="pl-confirm-title">{{ data.title }}</h2>
    </header>
    <div class="pl-dialog-body">
      <p id="pl-confirm-message">{{ data.message }}</p>
      @if (data.typeToConfirm) {
        <label class="pl-label" for="pl-confirm-type"
          >Type {{ data.typeToConfirm }} to confirm</label
        >
        <input
          id="pl-confirm-type"
          class="pl-input"
          autocomplete="off"
          [value]="typed()"
          (input)="typed.set($any($event.target).value)"
        />
      }
    </div>
    <footer class="pl-dialog-footer">
      <button type="button" plButton (click)="ref.close(false)">
        {{ data.cancelLabel ?? messages.cancel }}
      </button>
      <button
        type="button"
        plButton
        variant="solid"
        [tone]="data.tone ?? 'primary'"
        [disabled]="!!data.typeToConfirm && typed() !== data.typeToConfirm"
        (click)="ref.close(true)"
      >
        {{ data.confirmLabel ?? messages.confirm }}
      </button>
    </footer>`,
  host: { class: 'pl-contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
class PlConfirmPanel {
  protected readonly data = inject<PlConfirmOptions>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  protected readonly messages = inject(PL_MESSAGES);
  protected readonly typed = signal('');
}

/** Opens dialogs from code. */
@Injectable({ providedIn: 'root' })
export class PlDialogs {
  private readonly dialog = inject(Dialog);
  /** Asks a yes or no question. Resolves to false when dismissed. */
  async confirm(options: PlConfirmOptions): Promise<boolean> {
    const ref: DialogRef<boolean, unknown> = this.dialog.open<boolean>(PlConfirmPanel, {
      closePredicate: () => leave(ref),
      data: options,
      role: 'alertdialog',
      panelClass: ['pl-dialog-pane', 'pl-dialog', 'pl-dialog-sm'],
      backdropClass: 'pl-scrim',
      ariaLabelledBy: 'pl-confirm-title',
      ariaDescribedBy: 'pl-confirm-message',
      autoFocus: 'first-tabbable',
    });
    return (await firstValueFrom(ref.closed)) ?? false;
  }
  /** Opens your component in a modal. It can inject `DialogRef` and `DIALOG_DATA` from `@angular/cdk/dialog`. */
  async open<R, D = unknown>(
    component: Type<unknown>,
    options: { label: string; data?: D; size?: 'sm' | 'md' | 'lg' | 'full'; injector?: Injector },
  ): Promise<R | undefined> {
    const ref: DialogRef<R, unknown> = this.dialog.open<R, D>(component, {
      closePredicate: () => leave(ref),
      data: options.data,
      injector: options.injector,
      ariaLabel: options.label,
      panelClass: ['pl-dialog-pane', 'pl-dialog', `pl-dialog-${options.size ?? 'md'}`],
      backdropClass: 'pl-scrim',
    });
    return firstValueFrom(ref.closed);
  }
}
