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
import { PlIcon, PlIconName } from '../core/icons';

export interface PlMenuItem {
  id: string;
  label: string;
  icon?: PlIconName;
  /** Shown at the end of the row. The app must handle the key itself. */
  shortcut?: string;
  disabled?: boolean;
  /** Marks a destructive action. */
  danger?: boolean;
  /** Set to make this a checkbox item. */
  checked?: boolean;
  /** Draws a line above this item. */
  separator?: boolean;
  children?: PlMenuItem[];
}

/** A menu of actions with submenus and type-ahead. Open it with `[plMenuFor]` or `[plContextMenuFor]`. */
@Component({
  selector: 'pl-menu',
  imports: [CdkMenu, CdkMenuItem, CdkMenuItemCheckbox, CdkMenuTrigger, PlIcon, NgTemplateOutlet],
  template: `<ng-template #menu let-children="children">
      <div cdkMenu class="pl-menu" animate.leave="pl-leaving" [attr.aria-label]="label()">
        @for (item of children ?? items(); track item.id) {
          @if (item.separator) {
            <div class="pl-menu-separator" role="separator"></div>
          }
          @if (item.children?.length) {
            <button
              type="button"
              cdkMenuItem
              class="pl-menu-item"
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
              class="pl-menu-item"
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
              class="pl-menu-item"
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
      <span class="pl-menu-icon">
        @if (item.checked) {
          <pl-icon name="check" />
        } @else if (item.icon) {
          <pl-icon [name]="item.icon" />
        }
      </span>
      <span class="pl-menu-label">{{ item.label }}</span>
      @if (item.shortcut) {
        <kbd class="pl-menu-shortcut" aria-hidden="true">{{ item.shortcut }}</kbd>
      }
      @if (item.children?.length) {
        <pl-icon name="chevron-right" />
      }
    </ng-template>`,
  host: { class: 'pl-contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlMenu {
  readonly items = input.required<PlMenuItem[]>();
  readonly label = input('Actions');
  readonly selected = output<PlMenuItem>();
  /** The menu's template, for `cdkMenuTriggerFor`. */
  readonly template = viewChild.required<TemplateRef<unknown>>('menu');
}

/** Opens a `pl-menu` from any button. */
@Directive({ selector: '[plMenuFor]', hostDirectives: [CdkMenuTrigger] })
export class PlMenuTrigger {
  readonly menu = input.required<PlMenu>({ alias: 'plMenuFor' });
  constructor() {
    const trigger = inject(CdkMenuTrigger);
    effect(() => (trigger.menuTemplateRef = this.menu().template()));
  }
}

/** Opens a `pl-menu` on right click, or with Shift+F10 and the Menu key. */
@Directive({
  selector: '[plContextMenuFor]',
  hostDirectives: [CdkContextMenuTrigger],
  host: { '(keydown)': 'onKey($event)' },
})
export class PlContextMenu {
  readonly menu = input.required<PlMenu>({ alias: 'plContextMenuFor' });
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
      Array.from(document.querySelectorAll('.cdk-overlay-container .pl-menu'))
        .at(-1)
        ?.querySelector<HTMLElement>('.pl-menu-item:not([aria-disabled="true"])')
        ?.focus(),
    );
  }
}
