import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  inject,
  contentChildren,
} from '@angular/core';
import { plId } from '../core/a11y';
import { PlIcon, PlIconName } from '../core/icons';
import { PL_MESSAGES } from '../core/messages';
import { PlTone, clamp } from '../core/util';

/** A group of related content with an optional header and footer. */
@Component({
  selector: 'pl-card',
  template: `@if (heading()) {
      <header class="pl-card-header">
        <div>
          <h3 class="pl-card-title">{{ heading() }}</h3>
          @if (description()) {
            <p class="pl-hint">{{ description() }}</p>
          }
        </div>
        <ng-content select="[plCardActions]" />
      </header>
    }
    <ng-content select="[plCardMedia]" />
    <div class="pl-card-body"><ng-content /></div>
    <ng-content select="[plCardFooter]" />`,
  host: {
    class: 'pl-card',
    '[attr.data-variant]': 'variant()',
    '[attr.data-interactive]': 'interactive() || null',
    '[attr.data-selected]': 'selected() || null',
    '[attr.data-flush]': 'flush() || null',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlCard {
  readonly heading = input('');
  readonly description = input('');
  readonly variant = input<'outline' | 'raised' | 'sunken'>('outline');
  /** Hover styles for a card whose title holds a link with the `pl-card-link` class. */
  readonly interactive = input(false, { transform: booleanAttribute });
  readonly selected = input(false, { transform: booleanAttribute });
  /** Removes body padding, for tables and lists. */
  readonly flush = input(false, { transform: booleanAttribute });
}

/** A person or team, as a photo or initials. */
@Component({
  selector: 'pl-avatar',
  template: `@if (src() && !failed()) {
      <img [src]="src()" alt="" (error)="failed.set(true)" />
    } @else {
      <span aria-hidden="true">{{ initials() }}</span>
    }
    @if (status()) {
      <span class="pl-avatar-status" [attr.data-status]="status()"></span>
    }`,
  host: {
    class: 'pl-avatar',
    role: 'img',
    '[attr.data-size]': 'size()',
    '[attr.data-hue]': 'hue()',
    '[attr.data-square]': 'square() || null',
    '[attr.aria-label]': 'status() ? name() + ", " + status() : name()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlAvatar {
  readonly name = input.required<string>();
  readonly src = input('');
  readonly size = input<'xs' | 'sm' | 'md' | 'lg'>('md');
  readonly square = input(false, { transform: booleanAttribute });
  readonly status = input<'online' | 'away' | 'offline' | ''>('');
  protected readonly failed = linkedSignal({ source: this.src, computation: () => false });
  protected readonly initials = computed(() => {
    const words = this.name().trim().split(/\s+/);
    return ((words[0]?.[0] ?? '') + (words.length > 1 ? words.at(-1)![0] : '')).toUpperCase();
  });
  /** The same name always gets the same colour. */
  protected readonly hue = computed(
    () => [...this.name()].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 5,
  );
}

/** A few overlapping avatars and a count of the rest. */
@Component({
  selector: 'pl-avatar-group',
  imports: [PlAvatar],
  template: `<ul class="pl-avatar-group" [attr.aria-label]="label()">
    @for (name of names().slice(0, max()); track name) {
      <li><pl-avatar [name]="name" [size]="size()" /></li>
    }
    @if (names().length > max()) {
      <li>
        <span
          class="pl-avatar"
          role="img"
          [attr.data-size]="size()"
          [attr.aria-label]="names().slice(max()).join(', ')"
          >+{{ names().length - max() }}</span
        >
      </li>
    }
  </ul>`,
  host: { class: 'pl-inline' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlAvatarGroup {
  readonly names = input.required<string[]>();
  readonly max = input(4, { transform: numberAttribute });
  readonly size = input<'xs' | 'sm' | 'md' | 'lg'>('sm');
  readonly label = input('People');
}

/** The status of something, always in words. */
@Directive({
  selector: '[plBadge]',
  host: { class: 'pl-badge', '[attr.data-tone]': 'tone()', '[attr.data-variant]': 'variant()' },
})
export class PlBadge {
  readonly tone = input<PlTone, PlTone | ''>('neutral', {
    alias: 'plBadge',
    transform: (tone) => tone || 'neutral',
  });
  readonly variant = input<'soft' | 'solid' | 'dot'>('soft');
}

/** A small count over a button or icon. */
@Component({
  selector: 'pl-count',
  template: `@if (value() > 0) {
    <span class="pl-count"
      >{{ value() > max() ? max() + '+' : value()
      }}<span class="pl-visually-hidden"> {{ label() }}</span></span
    >
  }`,
  host: { class: 'pl-count-host' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlCount {
  readonly value = input.required({ transform: numberAttribute });
  readonly max = input(99, { transform: numberAttribute });
  readonly label = input('new');
}

/** A category or keyword. Static, so it has no actions. */
@Component({
  selector: 'pl-tag',
  imports: [PlIcon],
  template: `@if (icon()) {
      <pl-icon [name]="icon()" size="xs" />
    }
    <ng-content />`,
  host: { class: 'pl-tag', '[attr.data-tone]': 'tone()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlTag {
  readonly tone = input<PlTone>('neutral');
  readonly icon = input<PlIconName>('');
}

/** An interactive token: a filter that turns on and off, or a value that can be removed. */
@Component({
  selector: 'pl-chip',
  imports: [PlIcon],
  template: `@if (selectable()) {
      <button
        type="button"
        class="pl-chip"
        data-selectable="true"
        [attr.data-size]="size()"
        [attr.aria-pressed]="selected()"
        [disabled]="disabled()"
        (click)="selected.set(!selected())"
      >
        @if (selected()) {
          <pl-icon name="check" size="xs" />
        } @else if (icon()) {
          <pl-icon [name]="icon()" size="xs" />
        }
        {{ label() }}
      </button>
    } @else {
      <span class="pl-chip" [attr.data-size]="size()">
        @if (icon()) {
          <pl-icon [name]="icon()" size="xs" />
        }
        {{ label() }}
        @if (removable()) {
          <button
            type="button"
            [disabled]="disabled()"
            [attr.aria-label]="messages.remove + ' ' + label()"
            (click)="removed.emit()"
          >
            <pl-icon name="close" size="xs" />
          </button>
        }
      </span>
    }`,
  host: { class: 'pl-inline' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlChip {
  readonly label = input.required<string>();
  readonly icon = input<PlIconName>('');
  readonly size = input<'sm' | 'md'>('md');
  readonly selectable = input(false, { transform: booleanAttribute });
  readonly selected = model(false);
  readonly removable = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly removed = output<void>();
  protected readonly messages = inject(PL_MESSAGES);
}

/** How much of a task is done. Leave `value` unset when the amount is unknown. */
@Component({
  selector: 'pl-progress-bar',
  template: `<div class="pl-progress-top">
      <span [id]="id">{{ label() }}</span>
      @if (showValue() && value() !== undefined) {
        <span aria-hidden="true">{{ percent() }}%</span>
      }
    </div>
    <div
      class="pl-progress"
      role="progressbar"
      aria-valuemin="0"
      [attr.aria-valuemax]="max()"
      [attr.aria-valuenow]="value() ?? null"
      [attr.aria-labelledby]="id"
      [attr.data-tone]="tone()"
      [attr.data-indeterminate]="value() === undefined || null"
    >
      <span [style.inline-size.%]="value() === undefined ? null : percent()"></span>
    </div>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlProgressBar {
  readonly label = input.required<string>();
  readonly value = input<number>();
  readonly max = input(100, { transform: numberAttribute });
  readonly tone = input<'primary' | 'success' | 'warning' | 'error'>('primary');
  readonly showValue = input(true, { transform: booleanAttribute });
  protected readonly id = plId('pl-progress');
  protected readonly percent = computed(() =>
    Math.round((clamp(this.value() ?? 0, 0, this.max()) / this.max()) * 100),
  );
}

/** Progress as a ring, for small spaces. */
@Component({
  selector: 'pl-circular-progress',
  template: `<svg viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r="15.9155" />
      <circle
        cx="18"
        cy="18"
        r="15.9155"
        [attr.stroke-dasharray]="(value() === undefined ? 25 : percent()) + ' 100'"
      />
    </svg>
    @if (value() !== undefined && size() !== 'sm') {
      <span aria-hidden="true">{{ percent() }}%</span>
    }`,
  host: {
    class: 'pl-circular',
    role: 'progressbar',
    'aria-valuemin': '0',
    'aria-valuemax': '100',
    '[attr.aria-valuenow]': 'value() === undefined ? null : percent()',
    '[attr.aria-label]': 'label()',
    '[attr.data-size]': 'size()',
    '[attr.data-indeterminate]': 'value() === undefined || null',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlCircularProgress {
  readonly label = input.required<string>();
  /** 0 to 100. */
  readonly value = input<number>();
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  protected readonly percent = computed(() => Math.round(clamp(this.value() ?? 0, 0, 100)));
}

/** The shape of content while it loads. */
@Component({
  selector: 'pl-skeleton',
  template: `@for (line of rows(); track $index) {
    <span
      class="pl-skeleton"
      [attr.data-shape]="shape()"
      [style.block-size]="height() || null"
      [style.inline-size]="width() || (lines() > 1 && $last ? '60%' : null)"
    ></span>
  }`,
  host: { class: 'pl-block', 'aria-hidden': 'true' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlSkeleton {
  readonly shape = input<'text' | 'block' | 'circle'>('text');
  readonly lines = input(1, { transform: numberAttribute });
  readonly width = input('');
  readonly height = input('');
  protected readonly rows = computed(() => Array.from({ length: this.lines() }));
}

/** A line between groups, with an optional label. */
@Component({
  selector: 'pl-divider',
  template: `@if (label()) {
    <span>{{ label() }}</span>
  }`,
  host: {
    class: 'pl-divider',
    role: 'separator',
    '[attr.aria-orientation]': 'orientation()',
    '[attr.aria-label]': 'label() || null',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlDivider {
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  readonly label = input('');
}

/** One section of `pl-accordion`. */
@Component({
  selector: 'pl-accordion-item',
  imports: [PlIcon],
  template: `<h3 class="pl-accordion-heading">
      <button
        type="button"
        [id]="id + '-button'"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="id"
        [disabled]="disabled()"
        (click)="open.set(!open())"
      >
        <span
          >{{ heading() }}
          @if (summary()) {
            <span class="pl-hint">{{ summary() }}</span>
          }</span
        ><pl-icon name="chevron-down" />
      </button>
    </h3>
    <div
      class="pl-accordion-panel"
      role="region"
      [id]="id"
      [attr.aria-labelledby]="id + '-button'"
      [attr.data-open]="open() || null"
    >
      <div><ng-content /></div>
    </div>`,
  host: { class: 'pl-accordion-item' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlAccordionItem {
  readonly heading = input.required<string>();
  readonly summary = input('');
  readonly open = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });
  protected readonly id = plId('pl-accordion');
  /** Whether a click on `target` was on this section. */
  contains(target: EventTarget | null): boolean {
    return this.host.contains(target as Node);
  }
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

/** Sections people open one at a time or together. */
@Component({
  selector: 'pl-accordion',
  template: `<ng-content />`,
  host: { class: 'pl-accordion', '(click)': 'onClick($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlAccordion {
  /** Closes the others when one opens. */
  readonly single = input(false, { transform: booleanAttribute });
  private readonly items = contentChildren(PlAccordionItem);
  protected onClick(event: Event): void {
    const clicked = this.items().find((item) => item.contains(event.target));
    if (!this.single() || !clicked?.open()) return;
    for (const item of this.items()) if (item !== clicked && item.open()) item.open.set(false);
  }
}

export interface PlTimelineEvent {
  title: string;
  at: string;
  body?: string;
  icon?: PlIconName;
  tone?: PlTone;
}
/** Events in the order they happened. */
@Component({
  selector: 'pl-timeline',
  imports: [PlIcon],
  template: `<ol class="pl-timeline">
    @for (event of events(); track $index) {
      <li [attr.data-tone]="event.tone ?? 'neutral'">
        <span class="pl-timeline-mark" aria-hidden="true">
          @if (event.icon) {
            <pl-icon [name]="event.icon" size="xs" />
          }
        </span>
        <div>
          <p class="pl-timeline-title">{{ event.title }}</p>
          <p class="pl-hint">{{ event.at }}</p>
          @if (event.body) {
            <p>{{ event.body }}</p>
          }
        </div>
      </li>
    }
  </ol>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlTimeline {
  readonly events = input.required<PlTimelineEvent[]>();
}

/** One headline number with its change. */
@Component({
  selector: 'pl-stat',
  imports: [PlIcon],
  template: `<dl class="pl-stat">
      <dt>{{ label() }}</dt>
      <dd class="pl-stat-value">
        {{ value() }}
        @if (unit()) {
          <span>{{ unit() }}</span>
        }
      </dd>
      @if (change()) {
        <dd class="pl-stat-change" [attr.data-tone]="tone()">
          <pl-icon
            [name]="
              direction() === 'up' ? 'arrow-up' : direction() === 'down' ? 'arrow-down' : 'minus'
            "
            size="xs"
          /><span class="pl-visually-hidden"
            >{{
              direction() === 'up' ? 'Up' : direction() === 'down' ? 'Down' : 'No change'
            }} </span
          >{{ change() }}
        </dd>
      }
    </dl>
    <ng-content />`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlStat {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly unit = input('');
  /** The change in words, such as "12% on last week". */
  readonly change = input('');
  readonly direction = input<'up' | 'down' | 'flat'>('flat');
  /** Whether the change is good. Up is not always good. */
  readonly tone = input<'neutral' | 'success' | 'error'>('neutral');
}

/** Shown when there is nothing yet, or nothing matches. */
@Component({
  selector: 'pl-empty-state',
  imports: [PlIcon],
  template: `<pl-icon [name]="icon()" size="xl" />
    <h3 class="pl-empty-title">{{ heading() }}</h3>
    <p>{{ message() }}</p>
    <div class="pl-empty-actions"><ng-content /></div>`,
  host: { class: 'pl-empty', '[attr.data-compact]': 'compact() || null' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlEmptyState {
  readonly heading = input.required<string>();
  readonly message = input('');
  readonly icon = input<PlIconName>('folder');
  readonly compact = input(false, { transform: booleanAttribute });
}

/** Names and values, such as the details of an order. */
@Component({
  selector: 'pl-description-list',
  template: `<dl class="pl-description-list" [attr.data-layout]="layout()">
    @for (item of items(); track item.term) {
      <div>
        <dt>{{ item.term }}</dt>
        <dd>{{ item.detail || '—' }}</dd>
      </div>
    }
  </dl>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlDescriptionList {
  readonly items = input.required<{ term: string; detail: string }[]>();
  readonly layout = input<'rows' | 'stacked' | 'grid'>('rows');
}

export interface PlListItem {
  id: string;
  title: string;
  detail?: string;
  meta?: string;
  icon?: PlIconName;
  disabled?: boolean;
}
/** A column of similar items, plain or selectable. */
@Component({
  selector: 'pl-list',
  imports: [PlIcon],
  template: `<ul
    class="pl-list"
    [attr.aria-label]="label()"
    [attr.data-divided]="divided() || null"
  >
    @for (item of items(); track item.id) {
      <li>
        @if (selectable()) {
          <button
            type="button"
            class="pl-list-row"
            [disabled]="item.disabled"
            [attr.aria-current]="item.id === selected() ? 'true' : null"
            (click)="selected.set(item.id)"
          >
            @if (item.icon) {
              <pl-icon [name]="item.icon" />
            }
            <span class="pl-list-text"
              ><span>{{ item.title }}</span>
              @if (item.detail) {
                <span class="pl-hint">{{ item.detail }}</span>
              }
            </span>
            @if (item.meta) {
              <span class="pl-hint">{{ item.meta }}</span>
            }
          </button>
        } @else {
          <div class="pl-list-row">
            @if (item.icon) {
              <pl-icon [name]="item.icon" />
            }
            <span class="pl-list-text"
              ><span>{{ item.title }}</span>
              @if (item.detail) {
                <span class="pl-hint">{{ item.detail }}</span>
              }
            </span>
            @if (item.meta) {
              <span class="pl-hint">{{ item.meta }}</span>
            }
          </div>
        }
      </li>
    }
  </ul>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlList {
  readonly items = input.required<PlListItem[]>();
  readonly label = input('Items');
  readonly divided = input(true, { transform: booleanAttribute });
  readonly selectable = input(false, { transform: booleanAttribute });
  readonly selected = model<string | null>(null);
}
