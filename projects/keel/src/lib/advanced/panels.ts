import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import {
  CdkFixedSizeVirtualScroll,
  CdkVirtualForOf,
  CdkVirtualScrollViewport,
} from '@angular/cdk/scrolling';
import { clamp, inlineKey, isRtl } from '../core/util';

/** Marks one panel of `kl-resizable-panels`. */
@Directive({ selector: 'ng-template[klPanel]' })
export class KlPanel {
  readonly label = input.required<string>({ alias: 'klPanel' });
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/** Two panes with a handle between them. Drag it, or use the arrow keys, Home and End. */
@Component({
  selector: 'kl-split-pane',
  template: `<div class="kl-pane" [style.flex-basis.%]="size()">
      <ng-content select="[klPaneStart]" />
    </div>
    <div
      class="kl-pane-handle"
      role="separator"
      tabindex="0"
      [attr.aria-label]="label()"
      [attr.aria-orientation]="orientation() === 'horizontal' ? 'vertical' : 'horizontal'"
      [attr.aria-valuenow]="round(size())"
      [attr.aria-valuemin]="min()"
      [attr.aria-valuemax]="max()"
      (pointerdown)="onDown($event)"
      (keydown)="onKey($event)"
      (dblclick)="size.set(50)"
    ></div>
    <div class="kl-pane kl-pane-rest"><ng-content select="[klPaneEnd]" /></div>`,
  host: { class: 'kl-split-pane', '[attr.data-orientation]': 'orientation()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlSplitPane {
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** Size of the first pane in percent. */
  readonly size = model(50);
  readonly min = input(15, { transform: numberAttribute });
  readonly max = input(85, { transform: numberAttribute });
  readonly label = input('Resize panes');
  protected readonly round = Math.round;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected onDown(event: PointerEvent): void {
    event.preventDefault();
    const handle = event.target as HTMLElement;
    handle.focus();
    handle.setPointerCapture(event.pointerId);
    const box = this.host.getBoundingClientRect();
    const rtl = isRtl(this.host);
    const move = (e: PointerEvent) => {
      const part =
        this.orientation() === 'horizontal'
          ? (e.clientX - box.left) / box.width
          : (e.clientY - box.top) / box.height;
      this.size.set(
        clamp(
          (rtl && this.orientation() === 'horizontal' ? 1 - part : part) * 100,
          this.min(),
          this.max(),
        ),
      );
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener(
      'lostpointercapture',
      () => handle.removeEventListener('pointermove', move),
      { once: true },
    );
  }
  protected onKey(event: KeyboardEvent): void {
    const key = inlineKey(event, this.host);
    const step = event.shiftKey ? 10 : 2;
    const [less, more] =
      this.orientation() === 'horizontal' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
    const to: Record<string, number> = {
      [less]: this.size() - step,
      [more]: this.size() + step,
      Home: this.min(),
      End: this.max(),
    };
    if (!(key in to)) return;
    event.preventDefault();
    this.size.set(clamp(to[key], this.min(), this.max()));
  }
}

/** Any number of panels in a row or column, each boundary resizable. */
@Component({
  selector: 'kl-resizable-panels',
  imports: [NgTemplateOutlet],
  template: `@for (panel of panels(); track panel; let i = $index; let last = $last) {
    <div
      class="kl-pane"
      role="group"
      [attr.aria-label]="panel.label()"
      [style.flex-basis.%]="shares()[i]"
    >
      <ng-container [ngTemplateOutlet]="panel.template" />
    </div>
    @if (!last) {
      <div
        class="kl-pane-handle"
        role="separator"
        tabindex="0"
        [attr.aria-label]="'Resize ' + panel.label()"
        [attr.aria-orientation]="orientation() === 'horizontal' ? 'vertical' : 'horizontal'"
        [attr.aria-valuenow]="round(shares()[i])"
        [attr.aria-valuemin]="min()"
        aria-valuemax="100"
        (pointerdown)="onDown($event, i)"
        (keydown)="onKey($event, i)"
      ></div>
    }
  }`,
  host: { class: 'kl-split-pane', '[attr.data-orientation]': 'orientation()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlResizablePanels {
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** Starting sizes in percent. Equal when empty. */
  readonly sizes = input<number[]>([]);
  /** Smallest size of a panel in percent. */
  readonly min = input(10, { transform: numberAttribute });
  readonly sizesChange = output<number[]>();
  protected readonly round = Math.round;
  protected readonly panels = contentChildren(KlPanel);
  protected readonly shares = linkedSignal(() =>
    this.sizes().length === this.panels().length
      ? this.sizes()
      : this.panels().map(() => 100 / this.panels().length),
  );
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private shift(index: number, start: number[], by: number): void {
    const total = start[index] + start[index + 1];
    const size = clamp(start[index] + by, this.min(), total - this.min());
    this.shares.set(start.map((s, i) => (i === index ? size : i === index + 1 ? total - size : s)));
    this.sizesChange.emit(this.shares());
  }
  protected onDown(event: PointerEvent, index: number): void {
    event.preventDefault();
    const handle = event.target as HTMLElement;
    handle.focus();
    handle.setPointerCapture(event.pointerId);
    const row = this.orientation() === 'horizontal';
    const length = row ? this.host.clientWidth : this.host.clientHeight;
    const from = row ? event.clientX : event.clientY;
    const direction = row && isRtl(this.host) ? -1 : 1;
    const start = this.shares();
    const move = (e: PointerEvent) =>
      this.shift(index, start, (((row ? e.clientX : e.clientY) - from) / length) * 100 * direction);
    handle.addEventListener('pointermove', move);
    handle.addEventListener(
      'lostpointercapture',
      () => handle.removeEventListener('pointermove', move),
      { once: true },
    );
  }
  protected onKey(event: KeyboardEvent, index: number): void {
    const key = inlineKey(event, this.host);
    const step = event.shiftKey ? 10 : 2;
    const [less, more] =
      this.orientation() === 'horizontal' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
    const by =
      key === less ? -step : key === more ? step : key === 'Home' ? -100 : key === 'End' ? 100 : 0;
    if (!by) return;
    event.preventDefault();
    this.shift(index, this.shares(), by);
  }
}

/** A long list that keeps only visible rows in the page. */
@Component({
  selector: 'kl-virtual-scroll',
  imports: [CdkVirtualScrollViewport, CdkFixedSizeVirtualScroll, CdkVirtualForOf, NgTemplateOutlet],
  template: `<cdk-virtual-scroll-viewport
    class="kl-virtual-scroll"
    tabindex="0"
    role="list"
    [attr.aria-label]="label()"
    [itemSize]="itemHeight()"
    [style.block-size.px]="height()"
  >
    <div
      *cdkVirtualFor="let item of items(); let i = index"
      role="listitem"
      [attr.aria-posinset]="i + 1"
      [attr.aria-setsize]="items().length"
      [style.block-size.px]="itemHeight()"
    >
      <ng-container
        [ngTemplateOutlet]="template()"
        [ngTemplateOutletContext]="{ $implicit: item, index: i }"
      />
    </div>
  </cdk-virtual-scroll-viewport>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlVirtualScroll<T> {
  readonly items = input.required<T[]>();
  readonly label = input.required<string>();
  readonly itemHeight = input(40, { transform: numberAttribute });
  readonly height = input(320, { transform: numberAttribute });
  protected readonly template =
    contentChild.required<TemplateRef<{ $implicit: T; index: number }>>(TemplateRef);
}

/** Loads more as the end comes near. It keeps a button, so keyboard users can reach what follows. */
@Component({
  selector: 'kl-infinite-scroll',
  template: `<ng-content />
    <div class="kl-infinite-end">
      @if (loading()) {
        <span class="kl-loading" role="status"
          ><span class="kl-spinner" aria-hidden="true"></span> {{ loadingText() }}</span
        >
      } @else if (done()) {
        <p class="kl-hint" role="status">{{ doneText() }}</p>
      } @else {
        <button
          type="button"
          class="kl-button"
          data-variant="outline"
          data-size="sm"
          (click)="more.emit()"
        >
          Load more
        </button>
      }
    </div>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlInfiniteScroll {
  readonly loading = input(false, { transform: booleanAttribute });
  readonly done = input(false, { transform: booleanAttribute });
  readonly loadingText = input('Loading more');
  readonly doneText = input('That is everything.');
  /** Turn off to load only when the button is pressed. */
  readonly auto = input(true, { transform: booleanAttribute });
  readonly more = output<void>();
  protected readonly idle = computed(() => !this.loading() && !this.done());
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      const observer = new IntersectionObserver(
        ([entry]) => entry.isIntersecting && this.auto() && this.idle() && this.more.emit(),
        { rootMargin: '160px' },
      );
      observer.observe(host.querySelector('.kl-infinite-end')!);
      destroy.onDestroy(() => observer.disconnect());
    });
  }
}
