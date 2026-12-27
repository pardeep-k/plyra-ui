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
import { KL_BREAKPOINTS, KlBreakpoint } from '../core/tokens';
import { KlSpace, space } from '../core/util';

export type KlAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';
export type KlJustify = 'start' | 'center' | 'end' | 'between' | 'around';

/** Centres content and limits its width. */
@Directive({
  selector: '[klContainer]',
  host: { class: 'kl-container', '[attr.data-size]': 'size()' },
})
export class KlContainer {
  readonly size = input<'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'>('xl');
}

/** A box with token padding, surface, border and radius. */
@Directive({
  selector: '[klBox]',
  host: {
    class: 'kl-box',
    '[style.padding]': 'pad()',
    '[attr.data-surface]': 'surface()',
    '[attr.data-border]': 'border() || null',
    '[attr.data-radius]': 'radius()',
  },
})
export class KlBox {
  readonly padding = input<KlSpace>();
  readonly surface = input<'none' | 'default' | 'sunken' | 'raised'>('none');
  readonly border = input(false, { transform: booleanAttribute });
  readonly radius = input<'none' | 'md' | 'lg'>('none');
  protected readonly pad = computed(() => space(this.padding()));
}

/** Stacks children vertically with an even gap. */
@Directive({
  selector: '[klStack]',
  host: { class: 'kl-stack', '[style.gap]': 'space()', '[attr.data-align]': 'align()' },
})
export class KlStack {
  readonly gap = input<KlSpace>('4');
  readonly align = input<KlAlign>('stretch');
  protected readonly space = computed(() => space(this.gap()));
}

/** A flex row or column with token gaps. */
@Directive({
  selector: '[klFlex]',
  host: {
    class: 'kl-flex',
    '[style.gap]': 'space()',
    '[style.flex-direction]': 'direction()',
    '[style.flex-wrap]': 'wrap() ? "wrap" : null',
    '[attr.data-align]': 'align()',
    '[attr.data-justify]': 'justify()',
  },
})
export class KlFlex {
  readonly direction = input<'row' | 'column' | 'row-reverse' | 'column-reverse'>('row');
  readonly gap = input<KlSpace>('3');
  readonly align = input<KlAlign>('center');
  readonly justify = input<KlJustify>('start');
  readonly wrap = input(false, { transform: booleanAttribute });
  protected readonly space = computed(() => space(this.gap()));
}

/** Wrapping row for tags, filters and buttons of mixed width. */
@Directive({
  selector: '[klCluster]',
  host: { class: 'kl-cluster', '[style.gap]': 'space()', '[attr.data-justify]': 'justify()' },
})
export class KlCluster {
  readonly gap = input<KlSpace>('2');
  readonly justify = input<KlJustify>('start');
  protected readonly space = computed(() => space(this.gap()));
}

/** Centres its content in both directions. */
@Directive({
  selector: '[klCenter]',
  host: { class: 'kl-center', '[style.min-block-size]': 'minHeight() || null' },
})
export class KlCenter {
  /** Any CSS length, such as `50vh`. */
  readonly minHeight = input('');
}

/** Empty space: a fixed step, or everything left over in a flex row. */
@Component({
  selector: 'kl-spacer',
  template: '',
  host: {
    class: 'kl-spacer',
    'aria-hidden': 'true',
    '[style.flex]': 'size() ? "0 0 " + basis() : "1 1 auto"',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlSpacer {
  readonly size = input<KlSpace>();
  protected readonly basis = computed(() => space(this.size()));
}

/** Twelve-column grid, or equal columns that wrap when `minColumn` is set. */
@Directive({
  selector: '[klGrid]',
  host: {
    class: 'kl-grid',
    '[style.gap]': 'space()',
    '[style.grid-template-columns]': 'template()',
  },
})
export class KlGrid {
  readonly columns = input(12, { transform: numberAttribute });
  /** Narrowest useful column, such as `16rem`. Columns then wrap by themselves. */
  readonly minColumn = input('');
  readonly gap = input<KlSpace>();
  protected readonly space = computed(() => space(this.gap()));
  protected readonly template = computed(() =>
    this.minColumn()
      ? `repeat(auto-fit, minmax(min(100%, ${this.minColumn()}), 1fr))`
      : `repeat(${this.columns()}, minmax(0, 1fr))`,
  );
}

/** Column span inside `klGrid`. Unset sizes use the next smaller one; phones span everything. */
@Directive({
  selector: '[klCol]',
  host: {
    class: 'kl-col',
    '[style.--kl-col-md]': 'mdSpan()',
    '[style.--kl-col-lg]': 'lgSpan()',
    '[style.--kl-col]': 'span()',
  },
})
export class KlCol {
  readonly span = input(12, { alias: 'klCol', transform: (v: number | string) => Number(v) || 12 });
  readonly md = input<number>();
  readonly lg = input<number>();
  protected readonly mdSpan = computed(() => this.md() ?? this.span());
  protected readonly lgSpan = computed(() => this.lg() ?? this.mdSpan());
}

/** Tells templates which breakpoints currently apply. */
@Directive({ selector: '[klBreakpoint]', exportAs: 'klBreakpoint' })
export class KlBreakpointState {
  private readonly state = signal<Record<string, boolean>>({});
  constructor() {
    const queries = Object.fromEntries(
      Object.entries(KL_BREAKPOINTS).map(([name, px]) => [`(min-width: ${px}px)`, name]),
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
  up(name: KlBreakpoint): boolean {
    return !!this.state()[name];
  }
}

/** Shows its main content beside an aside, and stacks them when there is no room. */
@Component({
  selector: 'kl-split-layout',
  template: `<div class="kl-split-layout-aside"><ng-content select="[klAside]" /></div>
    <div class="kl-split-layout-main"><ng-content /></div>`,
  host: {
    class: 'kl-split-layout',
    '[attr.data-side]': 'side()',
    '[style.--kl-split-aside]': 'asideWidth()',
    '[style.gap]': 'space()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlSplitLayout {
  readonly side = input<'start' | 'end'>('start');
  readonly asideWidth = input('18rem');
  readonly gap = input<KlSpace>('6');
  protected readonly space = computed(() => space(this.gap()));
}

/** A page with heading, actions, content and optional aside. */
@Component({
  selector: 'kl-page',
  template: `<header class="kl-page-header">
      <ng-content select="[klPageBreadcrumbs]" />
      <div class="kl-page-heading">
        <div>
          <h1 class="kl-page-title">{{ heading() }}</h1>
          @if (description()) {
            <p class="kl-page-description">{{ description() }}</p>
          }
        </div>
        <div class="kl-page-actions"><ng-content select="[klPageActions]" /></div>
      </div>
      <ng-content select="[klPageTabs]" />
    </header>
    <div class="kl-page-body"><ng-content /></div>`,
  host: { class: 'kl-page', '[attr.data-width]': 'width()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlPage {
  readonly heading = input.required<string>();
  readonly description = input('');
  readonly width = input<'narrow' | 'wide' | 'full'>('wide');
}

/** Application frame: top bar, navigation and main area. Navigation becomes a drawer on narrow screens. */
@Component({
  selector: 'kl-app-shell',
  imports: [CdkTrapFocus],
  template: `<a class="kl-skip-link" [href]="'#' + mainId()" (click)="skip($event)"
      >Skip to main content</a
    >
    <div class="kl-shell-top"><ng-content select="[klShellTop]" /></div>
    <div class="kl-shell-body">
      @if (narrow() && navOpen()) {
        <div class="kl-scrim" (click)="navOpen.set(false)"></div>
      }
      <div
        #nav
        class="kl-shell-nav"
        [attr.data-open]="navOpen() || null"
        [attr.role]="narrow() ? 'dialog' : null"
        [attr.aria-modal]="narrow() && navOpen() ? true : null"
        [attr.aria-label]="narrow() ? navLabel() : null"
        [inert]="narrow() && !navOpen()"
        [cdkTrapFocus]="narrow() && navOpen()"
        (keydown.escape)="navOpen.set(false)"
        (click)="onNavClick($event)"
      >
        <ng-content select="[klShellNav]" />
      </div>
      <main
        class="kl-shell-main"
        [attr.role]="framed() ? 'group' : null"
        [id]="mainId()"
        tabindex="-1"
        [inert]="narrow() && navOpen()"
      >
        <ng-content />
      </main>
    </div>`,
  host: {
    class: 'kl-shell',
    '[attr.data-narrow]': 'narrow() || null',
    '[attr.data-frame]': 'framed() || null',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlAppShell {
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
      .observe(`(max-width: ${KL_BREAKPOINTS.lg - 1}px)`)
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
  selector: 'kl-master-detail',
  template: `<section class="kl-md-master" [attr.aria-label]="masterLabel()">
      <ng-content select="[klMaster]" />
    </section>
    <section class="kl-md-detail" [attr.aria-label]="detailLabel()">
      <button
        type="button"
        class="kl-button kl-md-back"
        data-variant="ghost"
        data-size="sm"
        (click)="detailOpen.set(false)"
      >
        ← {{ backLabel() }}
      </button>
      <ng-content select="[klDetail]" />
    </section>`,
  host: { class: 'kl-master-detail', '[attr.data-detail]': 'detailOpen() || null' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlMasterDetail {
  /** On narrow screens, whether the detail is showing. */
  readonly detailOpen = model(false);
  readonly masterLabel = input('List');
  readonly detailLabel = input('Details');
  readonly backLabel = input('Back to list');
}
