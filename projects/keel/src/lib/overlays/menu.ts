import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  TemplateRef,
  ViewEncapsulation,
  effect,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import {
  CdkContextMenuTrigger,
  CdkMenu,
  CdkMenuItem,
  CdkMenuItemCheckbox,
  CdkMenuTrigger,
} from '@angular/cdk/menu';
import { KlIcon, KlIconName } from '../core/icons';

export interface KlMenuItem {
  id: string;
  label: string;
  icon?: KlIconName;
  /** Shown at the end of the row. The app must handle the key itself. */
  shortcut?: string;
  disabled?: boolean;
  /** Marks a destructive action. */
  danger?: boolean;
  /** Set to make this a checkbox item. */
  checked?: boolean;
  /** Draws a line above this item. */
  separator?: boolean;
  children?: KlMenuItem[];
}

/** A menu of actions with submenus and type-ahead. Open it with `[klMenuFor]` or `[klContextMenuFor]`. */
@Component({
  selector: 'kl-menu',
  imports: [CdkMenu, CdkMenuItem, CdkMenuItemCheckbox, CdkMenuTrigger, KlIcon, NgTemplateOutlet],
  template: `<ng-template #menu let-children="children">
      <div cdkMenu class="kl-menu" [attr.aria-label]="label()">
        @for (item of children ?? items(); track item.id) {
          @if (item.separator) {
            <div class="kl-menu-separator" role="separator"></div>
          }
          @if (item.children?.length) {
            <button
              type="button"
              cdkMenuItem
              class="kl-menu-item"
              [cdkMenuItemDisabled]="!!item.disabled"
              [cdkMenuTriggerFor]="menu"
              [cdkMenuTriggerData]="{ children: item.children }"
            >
              <ng-container
                [ngTemplateOutlet]="content"
                [ngTemplateOutletContext]="{ $implicit: item }"
              />
            </button>
          } @else if (item.checked !== undefined) {
            <button
              type="button"
              cdkMenuItemCheckbox
              class="kl-menu-item"
              [cdkMenuItemChecked]="item.checked"
              [cdkMenuItemDisabled]="!!item.disabled"
              (cdkMenuItemTriggered)="selected.emit(item)"
            >
              <ng-container
                [ngTemplateOutlet]="content"
                [ngTemplateOutletContext]="{ $implicit: item }"
              />
            </button>
          } @else {
            <button
              type="button"
              cdkMenuItem
              class="kl-menu-item"
              [attr.data-danger]="item.danger || null"
              [cdkMenuItemDisabled]="!!item.disabled"
              (cdkMenuItemTriggered)="selected.emit(item)"
            >
              <ng-container
                [ngTemplateOutlet]="content"
                [ngTemplateOutletContext]="{ $implicit: item }"
              />
            </button>
          }
        }
      </div>
    </ng-template>
    <ng-template #content let-item>
      <span class="kl-menu-icon">
        @if (item.checked) {
          <kl-icon name="check" />
        } @else if (item.icon) {
          <kl-icon [name]="item.icon" />
        }
      </span>
      <span class="kl-menu-label">{{ item.label }}</span>
      @if (item.shortcut) {
        <kbd class="kl-menu-shortcut" aria-hidden="true">{{ item.shortcut }}</kbd>
      }
      @if (item.children?.length) {
        <kl-icon name="chevron-right" />
      }
    </ng-template>`,
  host: { class: 'kl-contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlMenu {
  readonly items = input.required<KlMenuItem[]>();
  readonly label = input('Actions');
  readonly selected = output<KlMenuItem>();
  /** The menu's template, for `cdkMenuTriggerFor`. */
  readonly template = viewChild.required<TemplateRef<unknown>>('menu');
}

/** Opens a `kl-menu` from any button. */
@Directive({ selector: '[klMenuFor]', hostDirectives: [CdkMenuTrigger] })
export class KlMenuTrigger {
  readonly menu = input.required<KlMenu>({ alias: 'klMenuFor' });
  constructor() {
    const trigger = inject(CdkMenuTrigger);
    effect(() => (trigger.menuTemplateRef = this.menu().template()));
  }
}

/** Opens a `kl-menu` on right click, or with Shift+F10 and the Menu key. */
@Directive({
  selector: '[klContextMenuFor]',
  hostDirectives: [CdkContextMenuTrigger],
  host: { '(keydown)': 'onKey($event)' },
})
export class KlContextMenu {
  readonly menu = input.required<KlMenu>({ alias: 'klContextMenuFor' });
  private readonly trigger = inject(CdkContextMenuTrigger);
  constructor() {
    effect(() => (this.trigger.menuTemplateRef = this.menu().template()));
  }
  protected onKey(event: KeyboardEvent): void {
    if (event.key !== 'ContextMenu' && !(event.key === 'F10' && event.shiftKey)) return;
    event.preventDefault();
    const box = (event.target as HTMLElement).getBoundingClientRect();
    this.trigger.open({ x: box.left + 8, y: box.top + Math.min(box.height, 24) });
    // CDK focuses the menu only for pointer events.
    setTimeout(() =>
      Array.from(document.querySelectorAll('.cdk-overlay-container .kl-menu'))
        .at(-1)
        ?.querySelector<HTMLElement>('.kl-menu-item:not([aria-disabled="true"])')
        ?.focus(),
    );
  }
}
