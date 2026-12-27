import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { CdkMenuTrigger } from '@angular/cdk/menu';
import { KlIcon, KlIconName } from '../core/icons';
import { KlSize } from '../core/util';
import { KlMenu, KlMenuItem } from '../overlays/menu';

export type KlButtonVariant = 'solid' | 'soft' | 'outline' | 'ghost';
export type KlButtonTone = 'primary' | 'neutral' | 'danger';

/** A button, or a link that looks like one. */
@Directive({
  selector: 'button[klButton], a[klButton]',
  host: {
    class: 'kl-button',
    '[attr.data-variant]': 'variant()',
    '[attr.data-tone]': 'tone()',
    '[attr.data-size]': 'size()',
    '[attr.data-full]': 'full() || null',
    '[attr.aria-busy]': 'loading() || null',
    '[attr.aria-disabled]': 'loading() || null',
  },
})
export class KlButton {
  readonly variant = input<KlButtonVariant>('outline');
  readonly tone = input<KlButtonTone>('neutral');
  readonly size = input<KlSize>('md');
  /** Fills the width of its container. */
  readonly full = input(false, { transform: booleanAttribute });
  /** Shows a spinner and ignores clicks, while keeping focus. */
  readonly loading = input(false, { transform: booleanAttribute });
  constructor() {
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
  selector: 'button[klIconButton], a[klIconButton]',
  imports: [KlIcon],
  template: `<kl-icon [name]="icon()" [size]="size() === 'lg' ? 'md' : 'sm'" /><ng-content />`,
  host: {
    class: 'kl-button kl-icon-button',
    '[attr.data-variant]': 'variant()',
    '[attr.data-tone]': 'tone()',
    '[attr.data-size]': 'size()',
    '[attr.aria-label]': 'label()',
    '[attr.title]': 'label()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlIconButton {
  readonly icon = input.required<KlIconName>();
  /** Accessible name, also shown as the native tooltip. */
  readonly label = input.required<string>();
  readonly variant = input<KlButtonVariant>('ghost');
  readonly tone = input<KlButtonTone>('neutral');
  readonly size = input<KlSize>('md');
}

/** Joins related buttons into one control. */
@Directive({
  selector: '[klButtonGroup]',
  host: {
    class: 'kl-button-group',
    role: 'group',
    '[attr.aria-label]': 'label()',
    '[attr.data-orientation]': 'orientation()',
  },
})
export class KlButtonGroup {
  readonly label = input.required<string>({ alias: 'klButtonGroup' });
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
}

/** The page's single main action, fixed to a corner. */
@Component({
  selector: 'button[klFab], a[klFab]',
  imports: [KlIcon],
  template: `<kl-icon [name]="icon()" size="md" />
    @if (extended()) {
      <span>{{ label() }}</span>
    }`,
  host: {
    class: 'kl-fab',
    '[attr.data-position]': 'position()',
    '[attr.aria-label]': 'extended() ? null : label()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlFab {
  readonly icon = input.required<KlIconName>();
  readonly label = input.required<string>();
  /** Shows the label beside the icon. */
  readonly extended = input(false, { transform: booleanAttribute });
  readonly position = input<'bottom-end' | 'bottom-start' | 'inline'>('bottom-end');
}

/** A button that stays on or off. */
@Directive({
  selector: 'button[klToggleButton]',
  host: {
    class: 'kl-button kl-toggle-button',
    type: 'button',
    'data-variant': 'outline',
    '[attr.data-size]': 'size()',
    '[attr.aria-pressed]': 'pressed()',
    '(click)': 'pressed.set(!pressed())',
  },
})
export class KlToggleButton {
  readonly pressed = model(false);
  readonly size = input<KlSize>('md');
}

/** Inline or standalone text link. */
@Directive({
  selector: 'a[klLink]',
  host: { class: 'kl-link', '[attr.data-variant]': 'variant()' },
})
export class KlLink {
  /** `quiet` shows its underline only on hover. Use it in lists, never inside a paragraph. */
  readonly variant = input<'default' | 'quiet'>('default');
}

/** A button that opens a menu of actions. */
@Component({
  selector: 'kl-menu-button',
  imports: [CdkMenuTrigger, KlMenu, KlIcon],
  template: `<kl-menu
      #menu
      [items]="items()"
      [label]="label()"
      (selected)="selected.emit($event)"
    />
    <button
      type="button"
      class="kl-button"
      [attr.data-variant]="variant()"
      [attr.data-tone]="tone()"
      [attr.data-size]="size()"
      [disabled]="disabled()"
      [cdkMenuTriggerFor]="menu.template()"
    >
      @if (icon()) {
        <kl-icon [name]="icon()" />
      }
      {{ label() }}<kl-icon name="chevron-down" />
    </button>`,
  host: { class: 'kl-inline' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlMenuButton {
  readonly label = input.required<string>();
  readonly items = input.required<KlMenuItem[]>();
  readonly icon = input<KlIconName>('');
  readonly variant = input<KlButtonVariant>('outline');
  readonly tone = input<KlButtonTone>('neutral');
  readonly size = input<KlSize>('md');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly selected = output<KlMenuItem>();
}

/** A main action with related alternatives in a menu. */
@Component({
  selector: 'kl-split-button',
  imports: [CdkMenuTrigger, KlMenu, KlIcon],
  template: `<kl-menu
      #menu
      [items]="items()"
      [label]="menuLabel()"
      (selected)="selected.emit($event)"
    />
    <div class="kl-button-group kl-split-button" role="group" [attr.aria-label]="label()">
      <button
        type="button"
        class="kl-button"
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
        class="kl-button kl-icon-button"
        [attr.data-variant]="variant()"
        [attr.data-tone]="tone()"
        [attr.data-size]="size()"
        [disabled]="disabled()"
        [attr.aria-label]="menuLabel()"
        [cdkMenuTriggerFor]="menu.template()"
      >
        <kl-icon name="chevron-down" />
      </button>
    </div>`,
  host: { class: 'kl-inline' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlSplitButton {
  readonly label = input.required<string>();
  readonly items = input.required<KlMenuItem[]>();
  readonly menuLabel = input('More options');
  readonly variant = input<KlButtonVariant>('solid');
  readonly tone = input<KlButtonTone>('primary');
  readonly size = input<KlSize>('md');
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The main part was pressed. */
  readonly action = output<void>();
  /** An item in the menu was chosen. */
  readonly selected = output<KlMenuItem>();
}
