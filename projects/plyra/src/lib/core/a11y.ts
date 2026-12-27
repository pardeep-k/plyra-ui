import {
  Directive,
  ElementRef,
  Injectable,
  Component,
  afterNextRender,
  inject,
  input,
  ChangeDetectionStrategy,
  ViewEncapsulation,
} from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';

let next = 0;
/** A page-unique id for wiring labels and descriptions. */
export function plId(prefix = 'pl'): string {
  return `${prefix}-${++next}`;
}

/** Announces changes to screen readers without moving focus. */
@Injectable({ providedIn: 'root' })
export class PlAnnouncer {
  private readonly live = inject(LiveAnnouncer);
  announce(message: string, urgent = false): void {
    void this.live.announce(message, urgent ? 'assertive' : 'polite');
  }
}

/** Focuses the element once it is on screen. */
@Directive({ selector: '[plAutofocus]' })
export class PlAutofocus {
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => host.focus());
  }
}

type Orientation = 'horizontal' | 'vertical' | 'both';
const ITEM = '[data-pl-item]:not([disabled]):not([aria-disabled="true"])';
/**
 * Roving tabindex for toolbars, tabs and segmented controls: one Tab stop, arrow keys inside.
 * Mark each item with `data-pl-item`. The item with `data-pl-current` is the Tab stop.
 */
@Directive({
  selector: '[plRovingFocus]',
  host: { '(keydown)': 'onKey($event)', '(focusin)': 'onFocus($event)' },
})
export class PlRovingFocus {
  /** Which arrow keys move focus. */
  readonly orientation = input<Orientation, Orientation | ''>('horizontal', {
    alias: 'plRovingFocus',
    transform: (value) => value || 'horizontal',
  });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected onKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    if (!target.matches?.('[data-pl-item]') || event.ctrlKey || event.metaKey || event.altKey)
      return;
    const items = [...this.host.querySelectorAll<HTMLElement>(ITEM)];
    const rtl = getComputedStyle(this.host).direction === 'rtl';
    const across = this.orientation() !== 'vertical';
    const down = this.orientation() !== 'horizontal';
    const step =
      (across && event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) ||
      (down && event.key === 'ArrowDown')
        ? 1
        : (across && event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) ||
            (down && event.key === 'ArrowUp')
          ? -1
          : 0;
    const index = items.indexOf(target);
    const to =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? items.length - 1
          : step
            ? (index + step + items.length) % items.length
            : -1;
    if (to < 0) return;
    event.preventDefault();
    items[to]?.focus();
  }
  protected onFocus(event: FocusEvent): void {
    const target = event.target as HTMLElement;
    if (!target.matches?.('[data-pl-item]')) return;
    for (const item of this.host.querySelectorAll<HTMLElement>('[data-pl-item]'))
      item.tabIndex = item === target ? 0 : -1;
  }
}

/** Text for screen readers only. */
@Directive({ selector: '[plVisuallyHidden]', host: { class: 'pl-visually-hidden' } })
export class PlVisuallyHidden {}

/** Lets keyboard users jump past navigation. Put it first in the page. */
@Component({
  selector: 'pl-skip-link',
  template: `<a class="pl-skip-link" href="#{{ target() }}" (click)="go($event)"
    ><ng-content>Skip to main content</ng-content></a
  >`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlSkipLink {
  /** Id of the main content element. */
  readonly target = input('main');
  protected go(event: Event): void {
    const element = document.getElementById(this.target());
    if (!element) return;
    // Handled here because a <base href> would turn "#main" into a page load.
    event.preventDefault();
    if (!element.hasAttribute('tabindex')) element.tabIndex = -1;
    element.focus();
  }
}
