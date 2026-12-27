import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
  untracked,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive } from '@angular/router';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { klId, KlRovingFocus } from '../core/a11y';
import { KlIcon, KlIconName } from '../core/icons';
import { KL_MESSAGES } from '../core/messages';
import { KL_LIST_POSITIONS } from '../overlays/popover';

export interface KlNavItem {
  label: string;
  /** An Angular route. The active item is marked for you. */
  route?: string | unknown[];
  /** A plain link. Set `active` yourself. */
  href?: string;
  /** Used with neither `route` nor `href`: the item becomes a button and emits `selected`. */
  id?: string;
  icon?: KlIconName;
  badge?: string | number;
  active?: boolean;
  disabled?: boolean;
  /** Match the route exactly. */
  exact?: boolean;
  description?: string;
  children?: KlNavItem[];
}

/** One navigation entry as a router link, plain link or button. Used by every navigation component. */
@Component({
  selector: 'kl-nav-link',
  imports: [RouterLink, RouterLinkActive, KlIcon, NgTemplateOutlet],
  template: `@if (item().route && !item().disabled) {
      <a
        class="kl-nav-link"
        [routerLink]="$any(item().route)"
        routerLinkActive="kl-active"
        ariaCurrentWhenActive="page"
        [routerLinkActiveOptions]="match()"
        ><ng-container [ngTemplateOutlet]="body"
      /></a>
    } @else if (item().href && !item().disabled) {
      <a
        class="kl-nav-link"
        [href]="item().href"
        [class.kl-active]="item().active"
        [attr.aria-current]="item().active ? 'page' : null"
        ><ng-container [ngTemplateOutlet]="body"
      /></a>
    } @else {
      <button
        type="button"
        class="kl-nav-link"
        [class.kl-active]="item().active"
        [disabled]="item().disabled"
        [attr.aria-current]="item().active ? 'page' : null"
        (click)="selected.emit(item())"
      >
        <ng-container [ngTemplateOutlet]="body" />
      </button>
    }
    <ng-template #body>
      @if (item().icon) {
        <kl-icon [name]="item().icon!" [size]="iconSize()" />
      }
      <span class="kl-nav-label"
        >{{ item().label }}
        @if (item().description) {
          <span class="kl-nav-description">{{ item().description }}</span>
        }
      </span>
      @if (item().badge !== undefined) {
        <span class="kl-nav-badge">{{ item().badge }}</span>
      }
    </ng-template>`,
  host: { class: 'kl-contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlNavLink {
  readonly item = input.required<KlNavItem>();
  readonly iconSize = input<'sm' | 'md'>('sm');
  readonly selected = output<KlNavItem>();
  protected readonly match = computed<IsActiveMatchOptions>(() => ({
    paths: this.item().exact ? 'exact' : 'subset',
    queryParams: 'ignored',
    fragment: 'ignored',
    matrixParams: 'ignored',
  }));
}

/** The bar across the top of an application: brand, links and account actions. */
@Component({
  selector: 'kl-navbar',
  imports: [KlIcon],
  template: `<header class="kl-navbar">
    @if (menuButton()) {
      <button
        type="button"
        class="kl-button kl-icon-button kl-navbar-menu"
        data-variant="ghost"
        [attr.aria-label]="'Navigation'"
        [attr.aria-expanded]="menuOpen()"
        (click)="menuToggle.emit()"
      >
        <kl-icon name="menu" size="md" />
      </button>
    }
    <div class="kl-navbar-brand"><ng-content select="[klBrand]" /></div>
    <div class="kl-navbar-content"><ng-content /></div>
    <div class="kl-navbar-actions"><ng-content select="[klNavbarActions]" /></div>
  </header>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlNavbar {
  readonly menuButton = input(false, { transform: booleanAttribute });
  readonly menuOpen = input(false);
  readonly menuToggle = output<void>();
}

/** A row of links under or inside the top bar. */
@Component({
  selector: 'kl-horizontal-nav',
  imports: [KlNavLink],
  template: `<nav class="kl-horizontal-nav" [attr.aria-label]="label()">
    <ul>
      @for (item of items(); track item.label) {
        <li><kl-nav-link [item]="item" (selected)="selected.emit($event)" /></li>
      }
    </ul>
  </nav>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlHorizontalNav {
  readonly items = input.required<KlNavItem[]>();
  readonly label = input('Main');
  readonly selected = output<KlNavItem>();
}

/** A vertical list of links, with sections that expand. */
@Component({
  selector: 'kl-vertical-nav',
  imports: [KlNavLink, KlIcon],
  template: `<nav class="kl-vertical-nav" [attr.aria-label]="label()">
    <ul>
      @for (item of items(); track item.label; let i = $index) {
        <li>
          @if (item.children; as children) {
            <button
              type="button"
              class="kl-nav-link kl-nav-parent"
              [attr.aria-expanded]="isOpen(i)"
              [attr.aria-controls]="id + '-' + i"
              (click)="toggle(i)"
            >
              @if (item.icon) {
                <kl-icon [name]="item.icon" />
              }
              <span class="kl-nav-label">{{ item.label }}</span
              ><kl-icon name="chevron-right" />
            </button>
            <ul [id]="id + '-' + i" [hidden]="!isOpen(i)">
              @for (child of children; track child.label) {
                <li><kl-nav-link [item]="child" (selected)="selected.emit($event)" /></li>
              }
            </ul>
          } @else {
            <kl-nav-link [item]="item" (selected)="selected.emit($event)" />
          }
        </li>
      }
    </ul>
  </nav>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlVerticalNav {
  readonly items = input.required<KlNavItem[]>();
  readonly label = input('Section');
  /** Opens every section at first. */
  readonly expanded = input(false, { transform: booleanAttribute });
  readonly selected = output<KlNavItem>();
  protected readonly id = klId('kl-nav');
  private readonly toggled = signal<Record<number, boolean>>({});
  protected isOpen(index: number): boolean {
    return (
      this.toggled()[index] ??
      (this.expanded() || !!this.items()[index].children?.some((child) => child.active))
    );
  }
  protected toggle(index: number): void {
    const open = this.isOpen(index);
    this.toggled.update((all) => ({ ...all, [index]: !open }));
  }
}

/** A narrow column of icons with short labels, for three to seven destinations. */
@Component({
  selector: 'kl-navigation-rail',
  imports: [KlNavLink],
  template: `<nav class="kl-rail" [attr.data-placement]="placement()" [attr.aria-label]="label()">
    <ul>
      @for (item of flat(); track item.label) {
        <li><kl-nav-link [item]="item" iconSize="md" (selected)="selected.emit($event)" /></li>
      }
    </ul>
  </nav>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlNavigationRail {
  readonly items = input.required<KlNavItem[]>();
  readonly label = input('Main');
  /** `bottom` lays it out as a phone tab bar. */
  readonly placement = input<'side' | 'bottom'>('side');
  readonly selected = output<KlNavItem>();
  /** Groups are flattened: a rail has one level. */
  protected readonly flat = computed(() =>
    this.items().flatMap((item) =>
      item.children ? item.children.map((child) => ({ icon: item.icon, ...child })) : [item],
    ),
  );
}

/** The application's side navigation: header, links and footer, with an icon-only collapsed form. */
@Component({
  selector: 'kl-sidebar',
  imports: [KlVerticalNav, KlNavigationRail, KlIcon],
  template: `<div class="kl-sidebar" [attr.data-collapsed]="collapsed() || null">
    <div class="kl-sidebar-header"><ng-content select="[klSidebarHeader]" /></div>
    <div class="kl-sidebar-scroll">
      @if (collapsed()) {
        <kl-navigation-rail
          [items]="items()"
          [label]="label()"
          (selected)="selected.emit($event)"
        />
      } @else {
        <kl-vertical-nav [items]="items()" [label]="label()" (selected)="selected.emit($event)" />
      }
    </div>
    <div class="kl-sidebar-footer">
      <ng-content select="[klSidebarFooter]" />
      @if (collapsible()) {
        <button
          type="button"
          class="kl-button kl-icon-button"
          data-variant="ghost"
          data-size="sm"
          [attr.aria-label]="collapsed() ? 'Expand navigation' : 'Collapse navigation'"
          [attr.aria-expanded]="!collapsed()"
          (click)="collapsed.set(!collapsed())"
        >
          <kl-icon [name]="collapsed() ? 'chevron-right' : 'chevron-left'" />
        </button>
      }
    </div>
  </div>`,
  host: { class: 'kl-block kl-sidebar-host' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlSidebar {
  readonly items = input.required<KlNavItem[]>();
  readonly label = input('Main');
  readonly collapsible = input(false, { transform: booleanAttribute });
  readonly collapsed = model(false);
  readonly selected = output<KlNavItem>();
}

/** Navigation of any depth, such as documentation or categories. */
@Component({
  selector: 'kl-tree-nav',
  imports: [KlNavLink, KlIcon, NgTemplateOutlet],
  template: `<nav class="kl-tree-nav" [attr.aria-label]="label()">
      <ng-container
        [ngTemplateOutlet]="level"
        [ngTemplateOutletContext]="{ $implicit: items(), path: '' }"
      />
    </nav>
    <ng-template #level let-nodes let-path="path"
      ><ul>
        @for (node of nodes; track node.label) {
          <li>
            <div class="kl-tree-nav-row">
              @if (node.children?.length) {
                <button
                  type="button"
                  class="kl-tree-nav-toggle"
                  [attr.aria-label]="node.label"
                  [attr.aria-expanded]="isOpen(path + '/' + node.label, node)"
                  (click)="toggle(path + '/' + node.label, node)"
                >
                  <kl-icon name="chevron-right" />
                </button>
              }
              <kl-nav-link [item]="node" (selected)="selected.emit($event)" />
            </div>
            @if (node.children?.length && isOpen(path + '/' + node.label, node)) {
              <ng-container
                [ngTemplateOutlet]="level"
                [ngTemplateOutletContext]="{
                  $implicit: node.children,
                  path: path + '/' + node.label,
                }"
              />
            }
          </li>
        }</ul
    ></ng-template>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlTreeNav {
  readonly items = input.required<KlNavItem[]>();
  readonly label = input('Contents');
  readonly selected = output<KlNavItem>();
  private readonly toggled = signal<Record<string, boolean>>({});
  private hasActive(node: KlNavItem): boolean {
    return !!node.children?.some((child) => child.active || this.hasActive(child));
  }
  protected isOpen(key: string, node: KlNavItem): boolean {
    return this.toggled()[key] ?? this.hasActive(node);
  }
  protected toggle(key: string, node: KlNavItem): void {
    const open = this.isOpen(key, node);
    this.toggled.update((all) => ({ ...all, [key]: !open }));
  }
}

/** One panel inside `kl-tabs`. Its content is created the first time it opens. */
@Component({
  selector: 'kl-tab',
  template: `<ng-template #content><ng-content /></ng-template>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlTab {
  readonly label = input.required<string>();
  readonly icon = input<KlIconName>('');
  readonly badge = input<string | number>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly content = viewChild.required<TemplateRef<unknown>>('content');
}

/** Sections of one page that share its context. */
@Component({
  selector: 'kl-tabs',
  imports: [KlRovingFocus, KlIcon, NgTemplateOutlet],
  template: `<div
      class="kl-tablist"
      role="tablist"
      [attr.data-variant]="variant()"
      [attr.aria-label]="label()"
      [attr.aria-orientation]="orientation()"
      [klRovingFocus]="orientation()"
    >
      @for (tab of tabs(); track tab; let i = $index) {
        <button
          type="button"
          role="tab"
          class="kl-tab"
          data-kl-item
          [id]="id + '-tab-' + i"
          [attr.aria-selected]="i === index()"
          [attr.aria-controls]="id + '-panel-' + i"
          [disabled]="tab.disabled()"
          [tabindex]="i === index() ? 0 : -1"
          (click)="index.set(i)"
          (focus)="activation() === 'auto' && index.set(i)"
        >
          @if (tab.icon()) {
            <kl-icon [name]="tab.icon()" />
          }
          {{ tab.label() }}
          @if (tab.badge() !== undefined) {
            <span class="kl-nav-badge">{{ tab.badge() }}</span>
          }
        </button>
      }
    </div>
    @for (tab of tabs(); track tab; let i = $index) {
      <div
        class="kl-tabpanel"
        role="tabpanel"
        tabindex="0"
        [id]="id + '-panel-' + i"
        [attr.aria-labelledby]="id + '-tab-' + i"
        [hidden]="i !== index()"
      >
        @if (seen().has(i)) {
          <ng-container [ngTemplateOutlet]="tab.content()" />
        }
      </div>
    }`,
  host: { class: 'kl-tabs', '[attr.data-orientation]': 'orientation()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlTabs {
  readonly index = model(0);
  readonly label = input('Sections');
  readonly variant = input<'line' | 'contained'>('line');
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** `manual` opens a tab on Enter instead of as focus moves. Use it when a panel is slow to load. */
  readonly activation = input<'auto' | 'manual'>('auto');
  protected readonly id = klId('kl-tabs');
  protected readonly tabs = contentChildren(KlTab);
  protected readonly seen = signal<ReadonlySet<number>>(new Set());
  constructor() {
    effect(() => {
      const index = this.index();
      untracked(() =>
        this.seen.update((seen) => (seen.has(index) ? seen : new Set(seen).add(index))),
      );
    });
  }
}

/** The path from the top of the product to this page. Long paths fold their middle. */
@Component({
  selector: 'kl-breadcrumbs',
  imports: [KlNavLink],
  template: `<nav class="kl-breadcrumbs" aria-label="Breadcrumb">
    <ol>
      @for (item of shown(); track $index; let last = $last) {
        <li>
          @if (!item) {
            <button
              type="button"
              class="kl-nav-link"
              aria-label="Show the full path"
              (click)="all.set(true)"
            >
              …
            </button>
          } @else if (last) {
            <span aria-current="page">{{ item.label }}</span>
          } @else {
            <kl-nav-link [item]="item" (selected)="selected.emit($event)" />
          }
        </li>
      }
    </ol>
  </nav>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlBreadcrumbs {
  readonly items = input.required<KlNavItem[]>();
  /** Fold the middle when there are more items than this. */
  readonly max = input(4, { transform: numberAttribute });
  readonly selected = output<KlNavItem>();
  protected readonly all = signal(false);
  protected readonly shown = computed<(KlNavItem | null)[]>(() => {
    const items = this.items();
    return this.all() || items.length <= this.max()
      ? items
      : [items[0], null, ...items.slice(-Math.max(1, this.max() - 2))];
  });
}

/** Moves between pages of results. */
@Component({
  selector: 'kl-pagination',
  imports: [KlIcon],
  template: `<nav class="kl-pagination" [attr.aria-label]="label()">
    <p class="kl-pagination-summary" role="status">
      {{ total() ? first() + '–' + lastItem() + ' of ' + total() : 'No results' }}
    </p>
    @if (pageSizes().length) {
      <label class="kl-pagination-size"
        >Per page
        <select class="kl-input" data-size="sm" (change)="resize(+$any($event.target).value)">
          @for (size of pageSizes(); track size) {
            <option [value]="size" [selected]="size === pageSize()">{{ size }}</option>
          }
        </select></label
      >
    }
    <ul>
      <li>
        <button
          type="button"
          class="kl-button kl-icon-button"
          data-variant="ghost"
          data-size="sm"
          [attr.aria-label]="messages.previous"
          [disabled]="page() <= 1"
          (click)="go(page() - 1)"
        >
          <kl-icon name="chevron-left" />
        </button>
      </li>
      @for (entry of entries(); track $index) {
        <li>
          @if (entry) {
            <button
              type="button"
              class="kl-page-button"
              [attr.aria-label]="'Page ' + entry"
              [attr.aria-current]="entry === page() ? 'page' : null"
              (click)="go(entry)"
            >
              {{ entry }}
            </button>
          } @else {
            <span aria-hidden="true">…</span>
          }
        </li>
      }
      <li>
        <button
          type="button"
          class="kl-button kl-icon-button"
          data-variant="ghost"
          data-size="sm"
          [attr.aria-label]="messages.next"
          [disabled]="page() >= pages()"
          (click)="go(page() + 1)"
        >
          <kl-icon name="chevron-right" />
        </button>
      </li>
    </ul>
  </nav>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlPagination {
  /** Number of items, not pages. */
  readonly total = input.required({ transform: numberAttribute });
  readonly page = model(1);
  readonly pageSize = model(20);
  /** Page sizes to offer. Leave empty to hide the choice. */
  readonly pageSizes = input<number[]>([]);
  readonly label = input('Pages');
  protected readonly messages = inject(KL_MESSAGES);
  protected readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  protected readonly first = computed(() => (this.page() - 1) * this.pageSize() + 1);
  protected readonly lastItem = computed(() =>
    Math.min(this.total(), this.page() * this.pageSize()),
  );
  /** Page numbers, with 0 for a gap. */
  protected readonly entries = computed(() => {
    const pages = this.pages();
    if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
    const start = Math.min(Math.max(2, this.page() - 1), pages - 4);
    const middle =
      this.page() <= 4
        ? [2, 3, 4, 5]
        : this.page() >= pages - 3
          ? [pages - 4, pages - 3, pages - 2, pages - 1]
          : [start, start + 1, start + 2];
    return [
      1,
      ...(middle[0] > 2 ? [0] : []),
      ...middle,
      ...(middle.at(-1)! < pages - 1 ? [0] : []),
      pages,
    ];
  });
  protected go(page: number): void {
    this.page.set(Math.min(this.pages(), Math.max(1, page)));
  }
  protected resize(size: number): void {
    const item = this.first();
    this.pageSize.set(size);
    // Stay near the item that was first on screen.
    this.page.set(Math.ceil(item / size));
  }
}

export interface KlStep {
  label: string;
  description?: string;
  optional?: boolean;
  error?: boolean;
}
/** Where someone is in a task with ordered steps. */
@Component({
  selector: 'kl-stepper',
  imports: [KlIcon],
  template: `<nav [attr.aria-label]="label()">
    <ol class="kl-stepper" [attr.data-orientation]="orientation()">
      @for (step of steps(); track step.label; let i = $index) {
        <li [attr.data-state]="state(i)" [attr.aria-current]="i === index() ? 'step' : null">
          <button type="button" [disabled]="!canGo(i)" (click)="index.set(i)">
            <span class="kl-step-mark" aria-hidden="true">
              @if (step.error) {
                <kl-icon name="warning" />
              } @else if (i < index()) {
                <kl-icon name="check" />
              } @else {
                {{ i + 1 }}
              }
            </span>
            <span class="kl-step-text"
              ><span class="kl-visually-hidden">{{
                step.error ? 'Needs attention: ' : i < index() ? 'Done: ' : ''
              }}</span
              ><span class="kl-step-label">{{ step.label }}</span>
              @if (step.description || step.optional) {
                <span class="kl-hint">{{ step.description ?? 'Optional' }}</span>
              }
            </span>
          </button>
        </li>
      }
    </ol>
  </nav>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlStepper {
  readonly steps = input.required<KlStep[]>();
  readonly index = model(0);
  readonly label = input('Progress');
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** Lets people open steps they have not reached. */
  readonly free = input(false, { transform: booleanAttribute });
  /** The furthest step reached so far, so people can go back and return. */
  protected readonly reached = linkedSignal<number, number>({
    source: this.index,
    computation: (index, previous) => Math.max(index, previous?.value ?? 0),
  });
  protected canGo(index: number): boolean {
    return this.free() || index <= this.reached();
  }
  protected state(index: number): string {
    return this.steps()[index].error
      ? 'error'
      : index === this.index()
        ? 'current'
        : index < this.index()
          ? 'done'
          : 'next';
  }
}

export interface KlMegaSection {
  label: string;
  /** Columns of links shown when this section opens. */
  groups: { heading: string; items: KlNavItem[] }[];
}
/** Top-level sections that open wide panels of grouped links. For large sites only. */
@Component({
  selector: 'kl-mega-menu',
  imports: [KlNavLink, KlIcon, CdkConnectedOverlay, CdkOverlayOrigin],
  template: `<nav
      class="kl-mega"
      cdkOverlayOrigin
      #origin="cdkOverlayOrigin"
      [attr.aria-label]="label()"
    >
      <ul>
        @for (section of sections(); track section.label; let i = $index) {
          <li>
            <button
              type="button"
              class="kl-nav-link"
              [attr.data-section]="i"
              [attr.aria-expanded]="open() === i"
              [attr.aria-controls]="open() === i ? id : null"
              (click)="toggle(i)"
              (keydown.arrowdown)="enter($event, i)"
            >
              {{ section.label }}<kl-icon name="chevron-down" />
            </button>
          </li>
        }
      </ul>
    </nav>
    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="open() >= 0"
      [cdkConnectedOverlayPositions]="positions"
      (overlayOutsideClick)="outside($event)"
      (overlayKeydown)="$event.key === 'Escape' && close()"
      (detach)="open.set(-1)"
    >
      <div class="kl-mega-panel" [id]="id" (focusout)="leave($event)">
        @for (group of sections()[open()]?.groups; track group.heading) {
          <section>
            <h3>{{ group.heading }}</h3>
            <ul>
              @for (item of group.items; track item.label) {
                <li>
                  <kl-nav-link [item]="item" (selected)="choose($event)" (click)="close(false)" />
                </li>
              }
            </ul>
          </section>
        }
      </div>
    </ng-template>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlMegaMenu {
  readonly sections = input.required<KlMegaSection[]>();
  readonly label = input('Main');
  readonly selected = output<KlNavItem>();
  protected readonly open = signal(-1);
  protected readonly id = klId('kl-mega');
  protected readonly positions = KL_LIST_POSITIONS;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected toggle(index: number): void {
    this.open.update((open) => (open === index ? -1 : index));
  }
  protected enter(event: Event, index: number): void {
    event.preventDefault();
    this.open.set(index);
    setTimeout(() =>
      document.getElementById(this.id)?.querySelector<HTMLElement>('a, button')?.focus(),
    );
  }
  protected close(restore = true): void {
    const index = this.open();
    this.open.set(-1);
    if (restore) this.host.querySelector<HTMLElement>(`[data-section="${index}"]`)?.focus();
  }
  protected choose(item: KlNavItem): void {
    this.selected.emit(item);
  }
  protected leave(event: FocusEvent): void {
    const to = event.relatedTarget as Node | null;
    if (to && !(event.currentTarget as HTMLElement).contains(to)) this.close();
  }
  protected outside(event: MouseEvent): void {
    if (!this.host.contains(event.target as Node)) this.open.set(-1);
  }
}
