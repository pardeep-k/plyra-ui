import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  ConnectedPosition,
  Overlay,
  OverlayRef,
} from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { plId } from '../core/a11y';

export type PlPlacement = 'top' | 'bottom' | 'start' | 'end';
const OPPOSITE = { top: 'bottom', bottom: 'top', start: 'end', end: 'start' } as const;
const one = (side: PlPlacement, gap: number): ConnectedPosition =>
  side === 'top'
    ? { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -gap }
    : side === 'bottom'
      ? { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: gap }
      : side === 'start'
        ? {
            originX: 'start',
            originY: 'center',
            overlayX: 'end',
            overlayY: 'center',
            offsetX: -gap,
          }
        : {
            originX: 'end',
            originY: 'center',
            overlayX: 'start',
            overlayY: 'center',
            offsetX: gap,
          };
/** Preferred side first, then the opposite one when there is no room. */
export const plPositions = (side: PlPlacement, gap = 6): ConnectedPosition[] => [
  one(side, gap),
  one(OPPOSITE[side], gap),
];
/** Below the control and aligned to its start, then above it. Used by every list popup. */
export const PL_LIST_POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
  { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 4 },
];

@Component({
  selector: 'pl-tooltip-panel',
  template: `{{ text() }}`,
  host: {
    class: 'pl-tooltip',
    role: 'tooltip',
    '[id]': 'id()',
    'animate.leave': 'pl-leaving',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
class PlTooltipPanel {
  readonly text = signal('');
  readonly id = signal('');
}

/** A short hint on hover and focus. Never the only place for something people need. */
@Directive({
  selector: '[plTooltip]',
  host: {
    '(mouseenter)': 'show(400)',
    '(focusin)': 'show(0)',
    '(mouseleave)': 'hide(120)',
    '(focusout)': 'hide(0)',
    '(click)': 'hide(0)',
    '(document:keydown.escape)': 'hide(0)',
  },
})
export class PlTooltip {
  readonly text = input.required<string>({ alias: 'plTooltip' });
  readonly placement = input<PlPlacement>('top');
  private readonly overlay = inject(Overlay);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly id = plId('pl-tooltip');
  private ref?: OverlayRef;
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.close());
  }
  protected show(delay: number): void {
    clearTimeout(this.timer);
    if (this.ref || !this.text()) return;
    this.timer = setTimeout(() => {
      this.ref = this.overlay.create({
        positionStrategy: this.overlay
          .position()
          .flexibleConnectedTo(this.host)
          .withPositions(plPositions(this.placement())),
        scrollStrategy: this.overlay.scrollStrategies.close(),
      });
      const panel = this.ref.attach(new ComponentPortal(PlTooltipPanel));
      panel.instance.text.set(this.text());
      panel.instance.id.set(this.id);
      // WCAG 1.4.13: the pointer can move onto the tooltip without closing it.
      this.ref.overlayElement.addEventListener('mouseenter', () => clearTimeout(this.timer));
      this.ref.overlayElement.addEventListener('mouseleave', () => this.hide(120));
      const el = this.host.nativeElement;
      const ids = el.getAttribute('aria-describedby');
      el.setAttribute('aria-describedby', ids ? `${ids} ${this.id}` : this.id);
    }, delay);
  }
  protected hide(delay: number): void {
    clearTimeout(this.timer);
    if (delay) this.timer = setTimeout(() => this.close(), delay);
    else this.close();
  }
  private close(): void {
    clearTimeout(this.timer);
    if (!this.ref) return;
    // Detaching keeps the panel until it has faded; the overlay then removes itself.
    this.ref.detach();
    this.ref = undefined;
    const el = this.host.nativeElement;
    const rest = (el.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter((id) => id && id !== this.id);
    if (rest.length) el.setAttribute('aria-describedby', rest.join(' '));
    else el.removeAttribute('aria-describedby');
  }
}

/** Interactive content anchored to a button. */
@Component({
  selector: 'pl-popover',
  imports: [CdkConnectedOverlay, CdkOverlayOrigin, CdkTrapFocus],
  template: `<span cdkOverlayOrigin #origin="cdkOverlayOrigin" class="pl-inline" (click)="toggle()"
      ><ng-content select="[plPopoverTrigger]"
    /></span>
    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="open()"
      [cdkConnectedOverlayPositions]="positions()"
      [cdkConnectedOverlayPush]="true"
      [cdkConnectedOverlayViewportMargin]="8"
      (overlayOutsideClick)="outside($event)"
      (overlayKeydown)="$event.key === 'Escape' && open.set(false)"
      (detach)="open.set(false)"
    >
      <div
        class="pl-popover"
        animate.leave="pl-leaving"
        role="dialog"
        [attr.aria-label]="label()"
        [attr.data-padded]="padded() || null"
        cdkTrapFocus
        cdkTrapFocusAutoCapture
        tabindex="-1"
      >
        <ng-content />
      </div>
    </ng-template>`,
  host: { class: 'pl-inline' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlPopover {
  readonly open = model(false);
  /** Accessible name of the popover. */
  readonly label = input.required<string>();
  readonly placement = input<PlPlacement>('bottom');
  readonly padded = input(true, { transform: booleanAttribute });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected positions() {
    return plPositions(this.placement());
  }
  protected toggle(): void {
    this.open.update((open) => !open);
  }
  protected outside(event: MouseEvent): void {
    // The trigger toggles itself; closing here too would reopen it.
    if (!this.host.contains(event.target as Node)) this.open.set(false);
  }
}

/** Marks the button that opens a `pl-popover`. */
@Directive({
  selector: '[plPopoverTrigger]',
  host: { 'aria-haspopup': 'dialog', '[attr.aria-expanded]': 'popover.open()' },
})
export class PlPopoverTrigger {
  protected readonly popover = inject(PlPopover);
}
