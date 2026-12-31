import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  effect,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { CdkMenuTrigger } from '@angular/cdk/menu';
import { PlIcon, PlIconName } from '../core/icons';
import { PlAnnouncer } from '../core/a11y';
import { PL_MESSAGES } from '../core/messages';
import { PlSize } from '../core/util';
import { PlMenu, PlMenuItem } from '../overlays/menu';

export type PlButtonVariant = 'solid' | 'soft' | 'outline' | 'ghost';
export type PlButtonTone = 'primary' | 'neutral' | 'danger';

/** A button, or a link that looks like one. */
@Directive({
  selector: 'button[plButton], a[plButton]',
  host: {
    class: 'pl-button',
    '[attr.data-variant]': 'variant()',
    '[attr.data-tone]': 'tone()',
    '[attr.data-size]': 'size()',
    '[attr.data-full]': 'full() || null',
    '[attr.aria-busy]': 'loading() || null',
    '[attr.aria-disabled]': 'loading() || null',
    '[attr.data-outcome]': 'loading() ? null : outcome()',
  },
})
export class PlButton {
  readonly variant = input<PlButtonVariant>('outline');
  readonly tone = input<PlButtonTone>('neutral');
  readonly size = input<PlSize>('md');
  /** Fills the width of its container. */
  readonly full = input(false, { transform: booleanAttribute });
  /** Shows a spinner and ignores clicks, while keeping focus. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Shows a tick or a cross once the work ends, and reads the result out. Change the label with it, and set it back to `null` after a moment. */
  readonly outcome = input<'done' | 'failed' | null>(null);
  constructor() {
    const announcer = inject(PlAnnouncer);
    const messages = inject(PL_MESSAGES);
    effect(() => {
      const outcome = this.loading() ? null : this.outcome();
      if (outcome) announcer.announce(messages[outcome], outcome === 'failed');
    });
    // Capture runs before the click handler in the application's template, which a host listener does not.
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.addEventListener(
      'click',
      (event) => {
        if (!this.loading()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      { capture: true },
    );
  }
}

/** A square button with an icon and a required accessible name. */
@Component({
  selector: 'button[plIconButton], a[plIconButton]',
  imports: [PlIcon],
  template: `<pl-icon [name]="icon()" [size]="size() === 'lg' ? 'md' : 'sm'" /><ng-content />`,
  host: {
    class: 'pl-button pl-icon-button',
    '[attr.data-variant]': 'variant()',
    '[attr.data-tone]': 'tone()',
    '[attr.data-size]': 'size()',
    '[attr.aria-label]': 'label()',
    '[attr.title]': 'label()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlIconButton {
  readonly icon = input.required<PlIconName>();
  /** Accessible name, also shown as the native tooltip. */
  readonly label = input.required<string>();
  readonly variant = input<PlButtonVariant>('ghost');
  readonly tone = input<PlButtonTone>('neutral');
  readonly size = input<PlSize>('md');
}

/** Joins related buttons into one control. */
@Directive({
  selector: '[plButtonGroup]',
  host: {
    class: 'pl-button-group',
    role: 'group',
    '[attr.aria-label]': 'label()',
    '[attr.data-orientation]': 'orientation()',
  },
})
export class PlButtonGroup {
  readonly label = input.required<string>({ alias: 'plButtonGroup' });
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
}

/** The page's single main action, fixed to a corner. */
@Component({
  selector: 'button[plFab], a[plFab]',
  imports: [PlIcon],
  template: `<pl-icon [name]="icon()" size="md" />
    @if (extended()) {
      <span>{{ label() }}</span>
    }`,
  host: {
    class: 'pl-fab',
    '[attr.data-position]': 'position()',
    '[attr.aria-label]': 'extended() ? null : label()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlFab {
  readonly icon = input.required<PlIconName>();
  readonly label = input.required<string>();
  /** Shows the label beside the icon. */
  readonly extended = input(false, { transform: booleanAttribute });
  readonly position = input<'bottom-end' | 'bottom-start' | 'inline'>('bottom-end');
}

/** A button that stays on or off. */
@Directive({
  selector: 'button[plToggleButton]',
  host: {
    class: 'pl-button pl-toggle-button',
    type: 'button',
    'data-variant': 'outline',
    '[attr.data-size]': 'size()',
    '[attr.aria-pressed]': 'pressed()',
    '(click)': 'pressed.set(!pressed())',
  },
})
export class PlToggleButton {
  readonly pressed = model(false);
  readonly size = input<PlSize>('md');
}

/** Inline or standalone text link. */
@Directive({
  selector: 'a[plLink]',
  host: { class: 'pl-link', '[attr.data-variant]': 'variant()' },
})
export class PlLink {
  /** `quiet` shows its underline only on hover. Use it in lists, never inside a paragraph. */
  readonly variant = input<'default' | 'quiet'>('default');
}

/** A button that opens a menu of actions. */
@Component({
  selector: 'pl-menu-button',
  imports: [CdkMenuTrigger, PlMenu, PlIcon],
  template: `<pl-menu
      #menu
      [items]="items()"
      [label]="label()"
      (selected)="selected.emit($event)"
    />
    <button
      type="button"
      class="pl-button"
      [attr.data-variant]="variant()"
      [attr.data-tone]="tone()"
      [attr.data-size]="size()"
      [disabled]="disabled()"
      [cdkMenuTriggerFor]="menu.template()"
    >
      @if (icon()) {
        <pl-icon [name]="icon()" />
      }
      {{ label() }}<pl-icon name="chevron-down" />
    </button>`,
  host: { class: 'pl-inline' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlMenuButton {
  readonly label = input.required<string>();
  readonly items = input.required<PlMenuItem[]>();
  readonly icon = input<PlIconName>('');
  readonly variant = input<PlButtonVariant>('outline');
  readonly tone = input<PlButtonTone>('neutral');
  readonly size = input<PlSize>('md');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly selected = output<PlMenuItem>();
}

/** A main action with related alternatives in a menu. */
@Component({
  selector: 'pl-split-button',
  imports: [CdkMenuTrigger, PlMenu, PlIcon],
  template: `<pl-menu
      #menu
      [items]="items()"
      [label]="menuLabel()"
      (selected)="selected.emit($event)"
    />
    <div class="pl-button-group pl-split-button" role="group" [attr.aria-label]="label()">
      <button
        type="button"
        class="pl-button"
        [attr.data-variant]="variant()"
        [attr.data-tone]="tone()"
        [attr.data-size]="size()"
        [disabled]="disabled()"
        (click)="action.emit()"
      >
        {{ label() }}
      </button>
      <button
        type="button"
        class="pl-button pl-icon-button"
        [attr.data-variant]="variant()"
        [attr.data-tone]="tone()"
        [attr.data-size]="size()"
        [disabled]="disabled()"
        [attr.aria-label]="menuLabel()"
        [cdkMenuTriggerFor]="menu.template()"
      >
        <pl-icon name="chevron-down" />
      </button>
    </div>`,
  host: { class: 'pl-inline' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlSplitButton {
  readonly label = input.required<string>();
  readonly items = input.required<PlMenuItem[]>();
  readonly menuLabel = input('More options');
  readonly variant = input<PlButtonVariant>('solid');
  readonly tone = input<PlButtonTone>('primary');
  readonly size = input<PlSize>('md');
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The main part was pressed. */
  readonly action = output<void>();
  /** An item in the menu was chosen. */
  readonly selected = output<PlMenuItem>();
}
