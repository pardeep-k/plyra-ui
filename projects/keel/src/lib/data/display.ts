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
import { klId } from '../core/a11y';
import { KlIcon, KlIconName } from '../core/icons';
import { KL_MESSAGES } from '../core/messages';
import { KlTone, clamp } from '../core/util';

/** A group of related content with an optional header and footer. */
@Component({
  selector: 'kl-card',
  template: `@if (heading()) {
      <header class="kl-card-header">
        <div>
          <h3 class="kl-card-title">{{ heading() }}</h3>
          @if (description()) {
            <p class="kl-hint">{{ description() }}</p>
          }
        </div>
        <ng-content select="[klCardActions]" />
      </header>
    }
    <ng-content select="[klCardMedia]" />
    <div class="kl-card-body"><ng-content /></div>
    <ng-content select="[klCardFooter]" />`,
  host: {
    class: 'kl-card',
    '[attr.data-variant]': 'variant()',
    '[attr.data-interactive]': 'interactive() || null',
    '[attr.data-selected]': 'selected() || null',
    '[attr.data-flush]': 'flush() || null',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlCard {
  readonly heading = input('');
  readonly description = input('');
  readonly variant = input<'outline' | 'raised' | 'sunken'>('outline');
  /** Hover styles for a card whose title holds a link with the `kl-card-link` class. */
  readonly interactive = input(false, { transform: booleanAttribute });
  readonly selected = input(false, { transform: booleanAttribute });
  /** Removes body padding, for tables and lists. */
  readonly flush = input(false, { transform: booleanAttribute });
}

/** A person or team, as a photo or initials. */
@Component({
  selector: 'kl-avatar',
  template: `@if (src() && !failed()) {
      <img [src]="src()" alt="" (error)="failed.set(true)" />
    } @else {
      <span aria-hidden="true">{{ initials() }}</span>
    }
    @if (status()) {
      <span class="kl-avatar-status" [attr.data-status]="status()"></span>
    }`,
  host: {
    class: 'kl-avatar',
    role: 'img',
    '[attr.data-size]': 'size()',
    '[attr.data-hue]': 'hue()',
    '[attr.data-square]': 'square() || null',
    '[attr.aria-label]': 'status() ? name() + ", " + status() : name()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlAvatar {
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
  selector: 'kl-avatar-group',
  imports: [KlAvatar],
  template: `<ul class="kl-avatar-group" [attr.aria-label]="label()">
    @for (name of names().slice(0, max()); track name) {
      <li><kl-avatar [name]="name" [size]="size()" /></li>
    }
    @if (names().length > max()) {
      <li>
        <span
          class="kl-avatar"
          role="img"
          [attr.data-size]="size()"
          [attr.aria-label]="names().slice(max()).join(', ')"
          >+{{ names().length - max() }}</span
        >
      </li>
    }
  </ul>`,
  host: { class: 'kl-inline' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlAvatarGroup {
  readonly names = input.required<string[]>();
  readonly max = input(4, { transform: numberAttribute });
  readonly size = input<'xs' | 'sm' | 'md' | 'lg'>('sm');
  readonly label = input('People');
}

/** The status of something, always in words. */
@Directive({
  selector: '[klBadge]',
  host: { class: 'kl-badge', '[attr.data-tone]': 'tone()', '[attr.data-variant]': 'variant()' },
})
export class KlBadge {
  readonly tone = input<KlTone, KlTone | ''>('neutral', {
    alias: 'klBadge',
    transform: (tone) => tone || 'neutral',
  });
  readonly variant = input<'soft' | 'solid' | 'dot'>('soft');
}

/** A small count over a button or icon. */
@Component({
  selector: 'kl-count',
  template: `@if (value() > 0) {
    <span class="kl-count"
      >{{ value() > max() ? max() + '+' : value()
      }}<span class="kl-visually-hidden"> {{ label() }}</span></span
    >
  }`,
  host: { class: 'kl-count-host' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlCount {
  readonly value = input.required({ transform: numberAttribute });
  readonly max = input(99, { transform: numberAttribute });
  readonly label = input('new');
}

/** A category or keyword. Static, so it has no actions. */
@Component({
  selector: 'kl-tag',
  imports: [KlIcon],
  template: `@if (icon()) {
      <kl-icon [name]="icon()" size="xs" />
    }
    <ng-content />`,
  host: { class: 'kl-tag', '[attr.data-tone]': 'tone()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlTag {
  readonly tone = input<KlTone>('neutral');
  readonly icon = input<KlIconName>('');
}

/** An interactive token: a filter that turns on and off, or a value that can be removed. */
@Component({
  selector: 'kl-chip',
  imports: [KlIcon],
  template: `@if (selectable()) {
      <button
        type="button"
        class="kl-chip"
        data-selectable="true"
        [attr.data-size]="size()"
        [attr.aria-pressed]="selected()"
        [disabled]="disabled()"
        (click)="selected.set(!selected())"
      >
        @if (selected()) {
          <kl-icon name="check" size="xs" />
        } @else if (icon()) {
          <kl-icon [name]="icon()" size="xs" />
        }
        {{ label() }}
      </button>
    } @else {
      <span class="kl-chip" [attr.data-size]="size()">
        @if (icon()) {
          <kl-icon [name]="icon()" size="xs" />
        }
        {{ label() }}
        @if (removable()) {
          <button
            type="button"
            [disabled]="disabled()"
            [attr.aria-label]="messages.remove + ' ' + label()"
            (click)="removed.emit()"
          >
            <kl-icon name="close" size="xs" />
          </button>
        }
      </span>
    }`,
  host: { class: 'kl-inline' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlChip {
  readonly label = input.required<string>();
  readonly icon = input<KlIconName>('');
  readonly size = input<'sm' | 'md'>('md');
  readonly selectable = input(false, { transform: booleanAttribute });
  readonly selected = model(false);
  readonly removable = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly removed = output<void>();
  protected readonly messages = inject(KL_MESSAGES);
}

/** How much of a task is done. Leave `value` unset when the amount is unknown. */
@Component({
  selector: 'kl-progress-bar',
  template: `<div class="kl-progress-top">
      <span [id]="id">{{ label() }}</span>
      @if (showValue() && value() !== undefined) {
        <span aria-hidden="true">{{ percent() }}%</span>
      }
    </div>
    <div
      class="kl-progress"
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
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlProgressBar {
  readonly label = input.required<string>();
  readonly value = input<number>();
  readonly max = input(100, { transform: numberAttribute });
  readonly tone = input<'primary' | 'success' | 'warning' | 'error'>('primary');
  readonly showValue = input(true, { transform: booleanAttribute });
  protected readonly id = klId('kl-progress');
  protected readonly percent = computed(() =>
    Math.round((clamp(this.value() ?? 0, 0, this.max()) / this.max()) * 100),
  );
}

/** Progress as a ring, for small spaces. */
@Component({
  selector: 'kl-circular-progress',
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
    class: 'kl-circular',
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
export class KlCircularProgress {
  readonly label = input.required<string>();
  /** 0 to 100. */
  readonly value = input<number>();
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  protected readonly percent = computed(() => Math.round(clamp(this.value() ?? 0, 0, 100)));
}

/** The shape of content while it loads. */
@Component({
  selector: 'kl-skeleton',
  template: `@for (line of rows(); track $index) {
    <span
      class="kl-skeleton"
      [attr.data-shape]="shape()"
      [style.block-size]="height() || null"
      [style.inline-size]="width() || (lines() > 1 && $last ? '60%' : null)"
    ></span>
  }`,
  host: { class: 'kl-block', 'aria-hidden': 'true' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlSkeleton {
  readonly shape = input<'text' | 'block' | 'circle'>('text');
  readonly lines = input(1, { transform: numberAttribute });
  readonly width = input('');
  readonly height = input('');
  protected readonly rows = computed(() => Array.from({ length: this.lines() }));
}

/** A line between groups, with an optional label. */
@Component({
  selector: 'kl-divider',
  template: `@if (label()) {
    <span>{{ label() }}</span>
  }`,
  host: {
    class: 'kl-divider',
    role: 'separator',
    '[attr.aria-orientation]': 'orientation()',
    '[attr.aria-label]': 'label() || null',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlDivider {
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  readonly label = input('');
}

/** One section of `kl-accordion`. */
@Component({
  selector: 'kl-accordion-item',
  imports: [KlIcon],
  template: `<h3 class="kl-accordion-heading">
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
            <span class="kl-hint">{{ summary() }}</span>
          }</span
        ><kl-icon name="chevron-down" />
      </button>
    </h3>
    <div
      class="kl-accordion-panel"
      role="region"
      [id]="id"
      [attr.aria-labelledby]="id + '-button'"
      [hidden]="!open()"
    >
      <ng-content />
    </div>`,
  host: { class: 'kl-accordion-item' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlAccordionItem {
  readonly heading = input.required<string>();
  readonly summary = input('');
  readonly open = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });
  protected readonly id = klId('kl-accordion');
  /** Whether a click on `target` was on this section. */
  contains(target: EventTarget | null): boolean {
    return this.host.contains(target as Node);
  }
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

/** Sections people open one at a time or together. */
@Component({
  selector: 'kl-accordion',
  template: `<ng-content />`,
  host: { class: 'kl-accordion', '(click)': 'onClick($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlAccordion {
  /** Closes the others when one opens. */
  readonly single = input(false, { transform: booleanAttribute });
  private readonly items = contentChildren(KlAccordionItem);
  protected onClick(event: Event): void {
    const clicked = this.items().find((item) => item.contains(event.target));
    if (!this.single() || !clicked?.open()) return;
    for (const item of this.items()) if (item !== clicked && item.open()) item.open.set(false);
  }
}

export interface KlTimelineEvent {
  title: string;
  at: string;
  body?: string;
  icon?: KlIconName;
  tone?: KlTone;
}
/** Events in the order they happened. */
@Component({
  selector: 'kl-timeline',
  imports: [KlIcon],
  template: `<ol class="kl-timeline">
    @for (event of events(); track $index) {
      <li [attr.data-tone]="event.tone ?? 'neutral'">
        <span class="kl-timeline-mark" aria-hidden="true">
          @if (event.icon) {
            <kl-icon [name]="event.icon" size="xs" />
          }
        </span>
        <div>
          <p class="kl-timeline-title">{{ event.title }}</p>
          <p class="kl-hint">{{ event.at }}</p>
          @if (event.body) {
            <p>{{ event.body }}</p>
          }
        </div>
      </li>
    }
  </ol>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlTimeline {
  readonly events = input.required<KlTimelineEvent[]>();
}

/** One headline number with its change. */
@Component({
  selector: 'kl-stat',
  imports: [KlIcon],
  template: `<dl class="kl-stat">
      <dt>{{ label() }}</dt>
      <dd class="kl-stat-value">
        {{ value() }}
        @if (unit()) {
          <span>{{ unit() }}</span>
        }
      </dd>
      @if (change()) {
        <dd class="kl-stat-change" [attr.data-tone]="tone()">
          <kl-icon
            [name]="
              direction() === 'up' ? 'arrow-up' : direction() === 'down' ? 'arrow-down' : 'minus'
            "
            size="xs"
          /><span class="kl-visually-hidden"
            >{{
              direction() === 'up' ? 'Up' : direction() === 'down' ? 'Down' : 'No change'
            }} </span
          >{{ change() }}
        </dd>
      }
    </dl>
    <ng-content />`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlStat {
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
  selector: 'kl-empty-state',
  imports: [KlIcon],
  template: `<kl-icon [name]="icon()" size="xl" />
    <h3 class="kl-empty-title">{{ heading() }}</h3>
    <p>{{ message() }}</p>
    <div class="kl-empty-actions"><ng-content /></div>`,
  host: { class: 'kl-empty', '[attr.data-compact]': 'compact() || null' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlEmptyState {
  readonly heading = input.required<string>();
  readonly message = input('');
  readonly icon = input<KlIconName>('folder');
  readonly compact = input(false, { transform: booleanAttribute });
}

/** Names and values, such as the details of an order. */
@Component({
  selector: 'kl-description-list',
  template: `<dl class="kl-description-list" [attr.data-layout]="layout()">
    @for (item of items(); track item.term) {
      <div>
        <dt>{{ item.term }}</dt>
        <dd>{{ item.detail || '—' }}</dd>
      </div>
    }
  </dl>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlDescriptionList {
  readonly items = input.required<{ term: string; detail: string }[]>();
  readonly layout = input<'rows' | 'stacked' | 'grid'>('rows');
}

export interface KlListItem {
  id: string;
  title: string;
  detail?: string;
  meta?: string;
  icon?: KlIconName;
  disabled?: boolean;
}
/** A column of similar items, plain or selectable. */
@Component({
  selector: 'kl-list',
  imports: [KlIcon],
  template: `<ul
    class="kl-list"
    [attr.aria-label]="label()"
    [attr.data-divided]="divided() || null"
  >
    @for (item of items(); track item.id) {
      <li>
        @if (selectable()) {
          <button
            type="button"
            class="kl-list-row"
            [disabled]="item.disabled"
            [attr.aria-current]="item.id === selected() ? 'true' : null"
            (click)="selected.set(item.id)"
          >
            @if (item.icon) {
              <kl-icon [name]="item.icon" />
            }
            <span class="kl-list-text"
              ><span>{{ item.title }}</span>
              @if (item.detail) {
                <span class="kl-hint">{{ item.detail }}</span>
              }
            </span>
            @if (item.meta) {
              <span class="kl-hint">{{ item.meta }}</span>
            }
          </button>
        } @else {
          <div class="kl-list-row">
            @if (item.icon) {
              <kl-icon [name]="item.icon" />
            }
            <span class="kl-list-text"
              ><span>{{ item.title }}</span>
              @if (item.detail) {
                <span class="kl-hint">{{ item.detail }}</span>
              }
            </span>
            @if (item.meta) {
              <span class="kl-hint">{{ item.meta }}</span>
            }
          </div>
        }
      </li>
    }
  </ul>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlList {
  readonly items = input.required<KlListItem[]>();
  readonly label = input('Items');
  readonly divided = input(true, { transform: booleanAttribute });
  readonly selectable = input(false, { transform: booleanAttribute });
  readonly selected = model<string | null>(null);
}
