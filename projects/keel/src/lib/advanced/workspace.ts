import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDragPlaceholder,
  CdkDropList,
  CdkDropListGroup,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { KlAnnouncer, klId } from '../core/a11y';
import { KlIcon, KlIconName } from '../core/icons';
import { inlineKey } from '../core/util';
import { klFileSize } from '../forms/file-upload';
import { KlModalBase } from '../overlays/dialog';
import { KlTreeNode, KlTreeView } from '../data/tree';
import { KlBreadcrumbs, KlNavItem } from '../navigation/navigation';

export interface KlCommand {
  id: string;
  label: string;
  group?: string;
  icon?: KlIconName;
  shortcut?: string;
  /** Other words that should find this command. */
  keywords?: string;
}
/** Ranks a match: start of the label first, then start of a word, then anywhere, then letters in order. */
export function klMatchScore(text: string, query: string): number {
  const [t, q] = [text.toLowerCase(), query.trim().toLowerCase()];
  if (!q) return 1;
  const at = t.indexOf(q);
  if (at === 0) return 4;
  if (at > 0) return /\W/.test(t[at - 1]) ? 3 : 2;
  let i = 0;
  for (const char of t) if (char === q[i]) i++;
  return i === q.length ? 1 : 0;
}
/** Search every action from one box. Opens with Ctrl+K, or Command+K on a Mac. */
@Component({
  selector: 'kl-command-palette',
  imports: [KlIcon],
  template: `<ng-template #panel>
    <h2 class="kl-visually-hidden" [id]="titleId">{{ heading() }}</h2>
    <div class="kl-command-search">
      <kl-icon name="search" size="md" />
      <input
        #box
        type="text"
        role="combobox"
        autocomplete="off"
        spellcheck="false"
        aria-expanded="true"
        aria-autocomplete="list"
        [attr.aria-label]="placeholder()"
        [placeholder]="placeholder()"
        [attr.aria-controls]="listId"
        [attr.aria-activedescendant]="found().length ? listId + '-' + active() : null"
        (input)="query.set(box.value); active.set(0)"
        (keydown)="onKey($event)"
      />
    </div>
    <div class="kl-command-list" role="listbox" aria-label="Commands" [id]="listId">
      @for (command of found(); track command.id; let i = $index) {
        @if (command.group && command.group !== found()[i - 1]?.group) {
          <div class="kl-listbox-group" role="presentation">{{ command.group }}</div>
        }
        <div
          class="kl-option"
          role="option"
          [id]="listId + '-' + i"
          [attr.aria-selected]="i === active()"
          [attr.data-active]="i === active() || null"
          (mousemove)="active.set(i)"
          (click)="run(command)"
        >
          <kl-icon [name]="command.icon ?? 'arrow-right'" /><span>{{ command.label }}</span>
          @if (command.shortcut) {
            <kbd class="kl-menu-shortcut">{{ command.shortcut }}</kbd>
          }
        </div>
      } @empty {
        <p class="kl-listbox-empty">No commands match “{{ query() }}”</p>
      }
    </div>
    <p class="kl-visually-hidden" role="status">{{ found().length }} results</p>
  </ng-template>`,
  host: { class: 'kl-contents', '(document:keydown)': 'onShortcut($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlCommandPalette extends KlModalBase {
  readonly commands = input.required<KlCommand[]>();
  readonly placeholder = input('Search commands');
  /** Turn off to open it only from your own button. */
  readonly shortcut = input(true, { transform: booleanAttribute });
  readonly ran = output<KlCommand>();
  protected readonly query = signal('');
  protected readonly active = signal(0);
  protected readonly listId = klId('kl-commands');
  protected readonly found = computed(() => {
    const query = this.query();
    const scored = this.commands()
      .map((command) => ({
        command,
        score: Math.max(
          klMatchScore(command.label, query),
          command.keywords && query.trim() ? Math.min(2, klMatchScore(command.keywords, query)) : 0,
        ),
      }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.command);
    const groups = [...new Set(scored.map((command) => command.group))];
    return groups.flatMap((group) => scored.filter((command) => command.group === group));
  });
  protected override panelClass() {
    return ['kl-dialog', 'kl-command'];
  }
  protected onShortcut(event: KeyboardEvent): void {
    if (
      !this.shortcut() ||
      event.key?.toLowerCase() !== 'k' ||
      !(event.ctrlKey || event.metaKey) ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    this.query.set('');
    this.active.set(0);
    this.open.update((open) => !open);
  }
  protected onKey(event: KeyboardEvent): void {
    const count = this.found().length;
    if (event.key === 'Enter') {
      event.preventDefault();
      if (count) this.run(this.found()[this.active()]);
      return;
    }
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (!step || !count) return;
    event.preventDefault();
    this.active.update((at) => (at + step + count) % count);
    setTimeout(() =>
      document
        .getElementById(`${this.listId}-${this.active()}`)
        ?.scrollIntoView({ block: 'nearest' }),
    );
  }
  protected run(command: KlCommand): void {
    this.open.set(false);
    this.query.set('');
    this.active.set(0);
    this.ran.emit(command);
  }
}

export interface KlFileNode {
  id: string;
  name: string;
  kind: 'folder' | 'file';
  size?: number;
  modified?: Date | string;
  children?: KlFileNode[];
}
/** Folders beside the contents of the open folder. */
@Component({
  selector: 'kl-file-explorer',
  imports: [KlTreeView, KlBreadcrumbs, KlIcon, DatePipe],
  template: `<div class="kl-explorer">
    <div class="kl-explorer-tree">
      <kl-tree-view
        [nodes]="folders()"
        label="Folders"
        [(expanded)]="expanded"
        [selected]="[folderId()]"
        (activated)="folderId.set($event.id)"
      />
    </div>
    <div class="kl-explorer-main">
      <kl-breadcrumbs [items]="path()" (selected)="folderId.set($event.id!)" />
      <div
        class="kl-table-container"
        tabindex="0"
        role="region"
        [attr.aria-label]="'Contents of ' + (folder()?.name ?? '')"
      >
        <table class="kl-table">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Modified</th>
              <th scope="col" data-align="end">Size</th>
            </tr>
          </thead>
          <tbody>
            @for (node of contents(); track node.id) {
              <tr [attr.aria-selected]="node.id === selected() || null">
                <td>
                  <button type="button" class="kl-explorer-name" (click)="open(node)">
                    <kl-icon [name]="node.kind === 'folder' ? 'folder' : 'file'" />{{ node.name }}
                  </button>
                </td>
                <td>{{ node.modified ? (node.modified | date: 'd MMM y') : '—' }}</td>
                <td data-align="end">
                  {{
                    node.kind === 'file'
                      ? size(node.size ?? 0)
                      : (node.children?.length ?? 0) + ' items'
                  }}
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="3" class="kl-table-empty">This folder is empty</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  </div>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlFileExplorer {
  readonly root = input.required<KlFileNode>();
  readonly folderId = model('');
  readonly selected = model<string | null>(null);
  readonly fileOpened = output<KlFileNode>();
  protected readonly expanded = signal<string[]>([]);
  protected readonly size = klFileSize;
  private readonly trail = computed(() => {
    const find = (node: KlFileNode, before: KlFileNode[]): KlFileNode[] | null => {
      const here = [...before, node];
      if (node.id === this.folderId()) return here;
      for (const child of node.children ?? []) {
        const found = child.kind === 'folder' ? find(child, here) : null;
        if (found) return found;
      }
      return null;
    };
    return find(this.root(), []) ?? [this.root()];
  });
  protected readonly folder = computed(() => this.trail().at(-1));
  protected readonly path = computed<KlNavItem[]>(() =>
    this.trail().map((node) => ({ id: node.id, label: node.name })),
  );
  protected readonly contents = computed(() =>
    [...(this.folder()?.children ?? [])].sort((a, b) =>
      a.kind === b.kind
        ? a.name.localeCompare(b.name, undefined, { numeric: true })
        : a.kind === 'folder'
          ? -1
          : 1,
    ),
  );
  protected readonly folders = computed<KlTreeNode[]>(() => {
    const map = (node: KlFileNode): KlTreeNode => {
      const children = (node.children ?? []).filter((child) => child.kind === 'folder').map(map);
      return {
        id: node.id,
        label: node.name,
        icon: 'folder',
        ...(children.length ? { children } : {}),
      };
    };
    return [map(this.root())];
  });
  protected open(node: KlFileNode): void {
    if (node.kind === 'folder') {
      this.expanded.update((ids) => [...new Set([...ids, ...this.trail().map((n) => n.id)])]);
      this.folderId.set(node.id);
      return;
    }
    this.selected.set(node.id);
    this.fileOpened.emit(node);
  }
}

/** A list people reorder by dragging, or by keyboard: Space to lift, arrows to move, Space to drop. */
@Component({
  selector: 'kl-sortable-list',
  imports: [CdkDropList, CdkDrag, CdkDragHandle, KlIcon, NgTemplateOutlet],
  template: `<ul
      class="kl-sortable"
      cdkDropList
      [attr.aria-label]="label()"
      (cdkDropListDropped)="move($event.previousIndex, $event.currentIndex)"
    >
      @for (item of items(); track itemId()(item); let i = $index) {
        <li cdkDrag cdkDragLockAxis="y" [attr.data-lifted]="lifted() === i || null">
          <button
            type="button"
            cdkDragHandle
            class="kl-drag-handle"
            [attr.aria-label]="'Reorder ' + itemLabel()(item)"
            [attr.aria-pressed]="lifted() === i"
            [attr.aria-describedby]="helpId"
            (keydown)="onKey($event, i)"
            (blur)="onBlur()"
          >
            <kl-icon name="drag" />
          </button>
          <div>
            @if (template(); as t) {
              <ng-container
                [ngTemplateOutlet]="t"
                [ngTemplateOutletContext]="{ $implicit: item }"
              />
            } @else {
              {{ itemLabel()(item) }}
            }
          </div>
        </li>
      }
    </ul>
    <p class="kl-visually-hidden" [id]="helpId">
      Press Space to lift, the arrow keys to move, Space to drop and Escape to cancel.
    </p>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlSortableList<T> {
  readonly items = model.required<T[]>();
  readonly label = input.required<string>();
  readonly itemId = input.required<(item: T) => string>();
  readonly itemLabel = input.required<(item: T) => string>();
  protected readonly template = contentChild<TemplateRef<{ $implicit: T }>>(TemplateRef);
  protected readonly lifted = signal<number | null>(null);
  protected readonly helpId = klId('kl-help');
  private before: T[] = [];
  private moving = false;
  private readonly announcer = inject(KlAnnouncer);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected move(from: number, to: number): void {
    if (from === to) return;
    const items = [...this.items()];
    moveItemInArray(items, from, to);
    this.items.set(items);
  }
  protected onBlur(): void {
    // Moving the row in the page blurs its handle; that is not the person leaving.
    if (!this.moving) this.lifted.set(null);
  }
  protected onKey(event: KeyboardEvent, index: number): void {
    const name = this.itemLabel()(this.items()[index]);
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (this.lifted() === null) {
        this.before = this.items();
        this.lifted.set(index);
        this.announcer.announce(`${name} lifted. Position ${index + 1} of ${this.items().length}.`);
      } else {
        this.lifted.set(null);
        this.announcer.announce(`${name} dropped at position ${index + 1}.`);
      }
      return;
    }
    if (this.lifted() === null) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.lifted.set(null);
      this.items.set(this.before);
      this.announcer.announce(`Move cancelled. ${name} is back where it was.`);
      return;
    }
    const to = index + (event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0);
    if (to === index) return;
    event.preventDefault();
    if (to < 0 || to >= this.items().length) return;
    this.moving = true;
    this.move(index, to);
    this.lifted.set(to);
    this.announcer.announce(`${name}, position ${to + 1} of ${this.items().length}.`);
    afterNextRender(
      () => {
        this.host.querySelectorAll<HTMLElement>('.kl-drag-handle')[to]?.focus();
        this.moving = false;
      },
      { injector: this.injector },
    );
  }
}

export interface KlKanbanCard {
  id: string;
  title: string;
  detail?: string;
  tag?: string;
}
export interface KlKanbanColumn {
  id: string;
  title: string;
  cards: KlKanbanCard[];
  /** Warns when the column holds more than this. */
  limit?: number;
}
export interface KlKanbanMove {
  card: KlKanbanCard;
  from: string;
  to: string;
  index: number;
}
/** Work in columns by stage. Drag a card, or focus it and hold Alt with the arrow keys. */
@Component({
  selector: 'kl-kanban-board',
  imports: [CdkDropListGroup, CdkDropList, CdkDrag, CdkDragPlaceholder],
  template: `<div class="kl-kanban" cdkDropListGroup role="group" [attr.aria-label]="label()">
    @for (column of columns(); track column.id; let c = $index) {
      <section [attr.aria-labelledby]="id + column.id">
        <header>
          <h3 [id]="id + column.id">{{ column.title }}</h3>
          <span
            class="kl-nav-badge"
            [attr.data-over]="(column.limit && column.cards.length > column.limit) || null"
            >{{ column.cards.length }}
            @if (column.limit) {
              / {{ column.limit }}
            }
            <span class="kl-visually-hidden"> cards</span></span
          >
        </header>
        <ul cdkDropList [cdkDropListData]="column.id" (cdkDropListDropped)="dropped($event)">
          @for (card of column.cards; track card.id; let i = $index) {
            <li
              cdkDrag
              class="kl-kanban-card"
              tabindex="0"
              [attr.data-card]="card.id"
              [attr.aria-describedby]="id + 'help'"
              (keydown)="onKey($event, c, i)"
            >
              <p>{{ card.title }}</p>
              @if (card.detail) {
                <p class="kl-hint">{{ card.detail }}</p>
              }
              @if (card.tag) {
                <span class="kl-tag">{{ card.tag }}</span>
              }
              <div *cdkDragPlaceholder class="kl-kanban-placeholder"></div>
            </li>
          } @empty {
            <li class="kl-kanban-empty">No cards</li>
          }
        </ul>
      </section>
    }
    <p class="kl-visually-hidden" [id]="id + 'help'">
      Hold Alt and press an arrow key to move this card.
    </p>
  </div>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlKanbanBoard {
  readonly columns = model.required<KlKanbanColumn[]>();
  readonly label = input('Board');
  readonly moved = output<KlKanbanMove>();
  protected readonly id = klId('kl-kanban');
  private readonly announcer = inject(KlAnnouncer);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected dropped(event: CdkDragDrop<string>): void {
    this.move(
      event.previousContainer.data,
      event.previousIndex,
      event.container.data,
      event.currentIndex,
    );
  }
  private move(from: string, fromIndex: number, to: string, index: number): void {
    if (from === to && fromIndex === index) return;
    const card = this.columns().find((column) => column.id === from)?.cards[fromIndex];
    if (!card) return;
    this.columns.update((columns) =>
      columns.map((column) => {
        let cards = column.cards;
        if (column.id === from) cards = cards.filter((x) => x !== card);
        if (column.id === to) cards = [...cards.slice(0, index), card, ...cards.slice(index)];
        return cards === column.cards ? column : { ...column, cards };
      }),
    );
    this.moved.emit({ card, from, to, index });
  }
  protected onKey(event: KeyboardEvent, c: number, i: number): void {
    if (!event.altKey) return;
    const columns = this.columns();
    const [dc, di] = (
      { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<
        string,
        number[]
      >
    )[inlineKey(event, this.host)] ?? [0, 0];
    if (!dc && !di) return;
    event.preventDefault();
    const target = columns[c + dc];
    if (!target) return;
    const index = dc ? Math.min(i, target.cards.length) : i + di;
    if (index < 0 || (!dc && index >= target.cards.length)) return;
    const card = columns[c].cards[i];
    this.move(columns[c].id, i, target.id, index);
    this.announcer.announce(`${card.title} moved to ${target.title}, position ${index + 1}.`);
    afterNextRender(
      () => this.host.querySelector<HTMLElement>(`[data-card="${CSS.escape(card.id)}"]`)?.focus(),
      { injector: this.injector },
    );
  }
}
