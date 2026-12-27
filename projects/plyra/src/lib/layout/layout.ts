import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  Injector,
  ViewEncapsulation,
  afterNextRender,
  effect,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  viewChild,
  DestroyRef,
} from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PL_BREAKPOINTS, PlBreakpoint } from '../core/tokens';
import { PlSpace, space } from '../core/util';

export type PlAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';
export type PlJustify = 'start' | 'center' | 'end' | 'between' | 'around';

/** Centres content and limits its width. */
@Directive({
  selector: '[plContainer]',
  host: { class: 'pl-container', '[attr.data-size]': 'size()' },
})
export class PlContainer {
  readonly size = input<'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'>('xl');
}

/** A box with token padding, surface, border and radius. */
@Directive({
  selector: '[plBox]',
  host: {
    class: 'pl-box',
    '[style.padding]': 'pad()',
    '[attr.data-surface]': 'surface()',
    '[attr.data-border]': 'border() || null',
    '[attr.data-radius]': 'radius()',
  },
})
export class PlBox {
  readonly padding = input<PlSpace>();
  readonly surface = input<'none' | 'default' | 'sunken' | 'raised'>('none');
  readonly border = input(false, { transform: booleanAttribute });
  readonly radius = input<'none' | 'md' | 'lg'>('none');
  protected readonly pad = computed(() => space(this.padding()));
}

/** Stacks children vertically with an even gap. */
@Directive({
  selector: '[plStack]',
  host: { class: 'pl-stack', '[style.gap]': 'space()', '[attr.data-align]': 'align()' },
})
export class PlStack {
  readonly gap = input<PlSpace>('4');
  readonly align = input<PlAlign>('stretch');
  protected readonly space = computed(() => space(this.gap()));
}

/** A flex row or column with token gaps. */
@Directive({
  selector: '[plFlex]',
  host: {
    class: 'pl-flex',
    '[style.gap]': 'space()',
    '[style.flex-direction]': 'direction()',
    '[style.flex-wrap]': 'wrap() ? "wrap" : null',
    '[attr.data-align]': 'align()',
    '[attr.data-justify]': 'justify()',
  },
})
export class PlFlex {
  readonly direction = input<'row' | 'column' | 'row-reverse' | 'column-reverse'>('row');
  readonly gap = input<PlSpace>('3');
  readonly align = input<PlAlign>('center');
  readonly justify = input<PlJustify>('start');
  readonly wrap = input(false, { transform: booleanAttribute });
  protected readonly space = computed(() => space(this.gap()));
}

/** Wrapping row for tags, filters and buttons of mixed width. */
@Directive({
  selector: '[plCluster]',
  host: { class: 'pl-cluster', '[style.gap]': 'space()', '[attr.data-justify]': 'justify()' },
})
export class PlCluster {
  readonly gap = input<PlSpace>('2');
  readonly justify = input<PlJustify>('start');
  protected readonly space = computed(() => space(this.gap()));
}

/** Centres its content in both directions. */
@Directive({
  selector: '[plCenter]',
  host: { class: 'pl-center', '[style.min-block-size]': 'minHeight() || null' },
})
export class PlCenter {
  /** Any CSS length, such as `50vh`. */
  readonly minHeight = input('');
}

/** Empty space: a fixed step, or everything left over in a flex row. */
@Component({
  selector: 'pl-spacer',
  template: '',
  host: {
    class: 'pl-spacer',
    'aria-hidden': 'true',
    '[style.flex]': 'size() ? "0 0 " + basis() : "1 1 auto"',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlSpacer {
  readonly size = input<PlSpace>();
  protected readonly basis = computed(() => space(this.size()));
}

/** Twelve-column grid, or equal columns that wrap when `minColumn` is set. */
@Directive({
  selector: '[plGrid]',
  host: {
    class: 'pl-grid',
    '[style.gap]': 'space()',
    '[style.grid-template-columns]': 'template()',
  },
})
export class PlGrid {
  readonly columns = input(12, { transform: numberAttribute });
  /** Narrowest useful column, such as `16rem`. Columns then wrap by themselves. */
  readonly minColumn = input('');
  readonly gap = input<PlSpace>();
  protected readonly space = computed(() => space(this.gap()));
  protected readonly template = computed(() =>
    this.minColumn()
      ? `repeat(auto-fit, minmax(min(100%, ${this.minColumn()}), 1fr))`
      : `repeat(${this.columns()}, minmax(0, 1fr))`,
  );
}

/** Column span inside `plGrid`. Unset sizes use the next smaller one; phones span everything. */
@Directive({
  selector: '[plCol]',
  host: {
    class: 'pl-col',
    '[style.--pl-col-md]': 'mdSpan()',
    '[style.--pl-col-lg]': 'lgSpan()',
    '[style.--pl-col]': 'span()',
  },
})
export class PlCol {
  readonly span = input(12, { alias: 'plCol', transform: (v: number | string) => Number(v) || 12 });
  readonly md = input<number>();
  readonly lg = input<number>();
  protected readonly mdSpan = computed(() => this.md() ?? this.span());
  protected readonly lgSpan = computed(() => this.lg() ?? this.mdSpan());
}

/** Tells templates which breakpoints currently apply. */
@Directive({ selector: '[plBreakpoint]', exportAs: 'plBreakpoint' })
export class PlBreakpointState {
  private readonly state = signal<Record<string, boolean>>({});
  constructor() {
    const queries = Object.fromEntries(
      Object.entries(PL_BREAKPOINTS).map(([name, px]) => [`(min-width: ${px}px)`, name]),
    );
    inject(BreakpointObserver)
      .observe(Object.keys(queries))
      .pipe(takeUntilDestroyed())
      .subscribe(({ breakpoints }) =>
        this.state.set(
          Object.fromEntries(Object.entries(breakpoints).map(([q, on]) => [queries[q], on])),
        ),
      );
  }
  /** True from this width up. */
  up(name: PlBreakpoint): boolean {
    return !!this.state()[name];
  }
}

/** Shows its main content beside an aside, and stacks them when there is no room. */
@Component({
  selector: 'pl-split-layout',
  template: `<div class="pl-split-layout-aside"><ng-content select="[plAside]" /></div>
    <div class="pl-split-layout-main"><ng-content /></div>`,
  host: {
    class: 'pl-split-layout',
    '[attr.data-side]': 'side()',
    '[style.--pl-split-aside]': 'asideWidth()',
    '[style.gap]': 'space()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlSplitLayout {
  readonly side = input<'start' | 'end'>('start');
  readonly asideWidth = input('18rem');
  readonly gap = input<PlSpace>('6');
  protected readonly space = computed(() => space(this.gap()));
}

/** A page with heading, actions, content and optional aside. */
@Component({
  selector: 'pl-page',
  template: `<header class="pl-page-header">
      <ng-content select="[plPageBreadcrumbs]" />
      <div class="pl-page-heading">
        <div>
          <h1 class="pl-page-title">{{ heading() }}</h1>
          @if (description()) {
            <p class="pl-page-description">{{ description() }}</p>
          }
        </div>
        <div class="pl-page-actions"><ng-content select="[plPageActions]" /></div>
      </div>
      <ng-content select="[plPageTabs]" />
    </header>
    <div class="pl-page-body"><ng-content /></div>`,
  host: { class: 'pl-page', '[attr.data-width]': 'width()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlPage {
  readonly heading = input.required<string>();
  readonly description = input('');
  readonly width = input<'narrow' | 'wide' | 'full'>('wide');
}

/** Application frame: top bar, navigation and main area. Navigation becomes a drawer on narrow screens. */
@Component({
  selector: 'pl-app-shell',
  imports: [CdkTrapFocus],
  template: `<a class="pl-skip-link" [href]="'#' + mainId()" (click)="skip($event)"
      >Skip to main content</a
    >
    <div class="pl-shell-top"><ng-content select="[plShellTop]" /></div>
    <div class="pl-shell-body">
      @if (narrow() && navOpen()) {
        <div class="pl-scrim" (click)="navOpen.set(false)"></div>
      }
      <div
        #nav
        class="pl-shell-nav"
        [attr.data-open]="navOpen() || null"
        [attr.role]="narrow() ? 'dialog' : null"
        [attr.aria-modal]="narrow() && navOpen() ? true : null"
        [attr.aria-label]="narrow() ? navLabel() : null"
        [inert]="narrow() && !navOpen()"
        [cdkTrapFocus]="narrow() && navOpen()"
        (keydown.escape)="navOpen.set(false)"
        (click)="onNavClick($event)"
      >
        <ng-content select="[plShellNav]" />
      </div>
      <main
        class="pl-shell-main"
        [attr.role]="framed() ? 'group' : null"
        [id]="mainId()"
        tabindex="-1"
        [inert]="narrow() && navOpen()"
      >
        <ng-content />
      </main>
    </div>`,
  host: {
    class: 'pl-shell',
    '[attr.data-narrow]': 'narrow() || null',
    '[attr.data-frame]': 'framed() || null',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlAppShell {
  /** Whether the navigation drawer is open on narrow screens. */
  readonly navOpen = model(false);
  readonly navLabel = input('Navigation');
  readonly mainId = input('main');
  /** Fills its parent instead of the window. For previews and embedded apps. */
  readonly framed = input(false, { transform: booleanAttribute });
  /** Always use the drawer, whatever the width. */
  readonly forceNarrow = input(false, { transform: booleanAttribute });
  private readonly small = signal(false);
  readonly narrow = computed(() => this.forceNarrow() || this.small());
  private readonly nav = viewChild.required<ElementRef<HTMLElement>>('nav');
  constructor() {
    const injector = inject(Injector);
    let opener: HTMLElement | null = null;
    // The drawer takes focus when it opens and gives it back when it closes.
    effect(() => {
      if (this.narrow() && this.navOpen()) {
        opener = document.activeElement as HTMLElement | null;
        afterNextRender(
          () =>
            this.nav()
              .nativeElement.querySelector<HTMLElement>('a[href], button:not([disabled])')
              ?.focus(),
          { injector },
        );
      } else if (opener) {
        const back = opener;
        opener = null;
        afterNextRender(() => back.isConnected && back.focus(), { injector });
      }
    });
    inject(BreakpointObserver)
      .observe(`(max-width: ${PL_BREAKPOINTS.lg - 1}px)`)
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe((state) => {
        this.small.set(state.matches);
        if (!state.matches) this.navOpen.set(false);
      });
  }
  toggleNav(): void {
    this.navOpen.update((open) => !open);
  }
  protected onNavClick(event: Event): void {
    if (this.narrow() && (event.target as Element).closest('a')) this.navOpen.set(false);
  }
  protected skip(event: Event): void {
    event.preventDefault();
    document.getElementById(this.mainId())?.focus();
  }
}

/** A list beside the selected item. Narrow screens show one at a time with a back button. */
@Component({
  selector: 'pl-master-detail',
  template: `<section class="pl-md-master" [attr.aria-label]="masterLabel()">
      <ng-content select="[plMaster]" />
    </section>
    <section class="pl-md-detail" [attr.aria-label]="detailLabel()">
      <button
        type="button"
        class="pl-button pl-md-back"
        data-variant="ghost"
        data-size="sm"
        (click)="detailOpen.set(false)"
      >
        ← {{ backLabel() }}
      </button>
      <ng-content select="[plDetail]" />
    </section>`,
  host: { class: 'pl-master-detail', '[attr.data-detail]': 'detailOpen() || null' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlMasterDetail {
  /** On narrow screens, whether the detail is showing. */
  readonly detailOpen = model(false);
  readonly masterLabel = input('List');
  readonly detailLabel = input('Details');
  readonly backLabel = input('Back to list');
}
