import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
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
import { PlIcon } from '../core/icons';
import { PL_MESSAGES } from '../core/messages';
import { inlineKey, isRtl } from '../core/util';
import { PlPagination } from '../navigation/navigation';

/** Styles a native table. Use it for simple tables you write by hand. */
@Directive({
  selector: 'table[plTable]',
  host: {
    class: 'pl-table',
    '[attr.data-striped]': 'striped() || null',
    '[attr.data-sticky]': 'stickyHeader() || null',
  },
})
export class PlTable {
  readonly striped = input(false, { transform: booleanAttribute });
  readonly stickyHeader = input(false, { transform: booleanAttribute });
}
/** Lets a wide table scroll sideways, by keyboard too. */
@Component({
  selector: 'pl-table-container',
  template: `<ng-content />`,
  host: {
    class: 'pl-table-container',
    tabindex: '0',
    role: 'region',
    '[attr.aria-label]': 'label()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlTableContainer {
  readonly label = input.required<string>();
}

export interface PlColumn<T> {
  key: string;
  header: string;
  /** The text or number shown and sorted by. Defaults to `row[key]`. */
  value?: (row: T) => string | number | null | undefined;
  align?: 'start' | 'end' | 'center';
  sortable?: boolean;
  /** Width in px. Columns without one share what is left. */
  width?: number;
  resizable?: boolean;
}
export interface PlSort {
  key: string;
  direction: 'asc' | 'desc';
}
/** Custom content for one column: `<ng-template plCell="status" let-row>`. */
@Directive({ selector: 'ng-template[plCell]' })
export class PlCell {
  readonly key = input.required<string>({ alias: 'plCell' });
  readonly template = inject<TemplateRef<{ $implicit: unknown }>>(TemplateRef);
}
const read = <T>(column: PlColumn<T>, row: T): string | number | null | undefined =>
  column.value
    ? column.value(row)
    : ((row as Record<string, unknown>)[column.key] as string | number | null | undefined);

/**
 * A table with sorting, selection, column resizing and paging. It is one Tab stop:
 * arrow keys move between cells, and Enter reaches the controls inside a cell.
 */
@Component({
  selector: 'pl-data-grid',
  imports: [PlIcon, PlPagination, NgTemplateOutlet],
  template: `<div class="pl-table-container">
      <table
        class="pl-table pl-grid-table"
        role="grid"
        [attr.aria-label]="label()"
        [attr.aria-rowcount]="serverTotal() ?? rows().length"
        [attr.aria-multiselectable]="selectable() || null"
        [attr.aria-busy]="loading()"
        [attr.data-striped]="striped() || null"
        data-sticky="true"
        (keydown)="onKey($event)"
        (focusin)="onFocus($event)"
      >
        <colgroup>
          @if (selectable()) {
            <col class="pl-col-check" />
          }
          @for (column of columns(); track column.key) {
            <col [style.inline-size.px]="widthOf(column)" />
          }
        </colgroup>
        <thead>
          <tr>
            @if (selectable()) {
              <th scope="col">
                <input
                  type="checkbox"
                  class="pl-checkbox"
                  tabindex="-1"
                  [attr.aria-label]="messages.selectAll"
                  [checked]="allSelected()"
                  [indeterminate]="someSelected()"
                  (change)="toggleAll()"
                />
              </th>
            }
            @for (column of columns(); track column.key) {
              <th
                scope="col"
                [attr.data-align]="column.align"
                [attr.aria-sort]="
                  column.sortable
                    ? sort()?.key === column.key
                      ? sort()!.direction === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                    : null
                "
              >
                @if (column.sortable) {
                  <button
                    type="button"
                    class="pl-sort"
                    tabindex="-1"
                    (click)="toggleSort(column.key)"
                  >
                    {{ column.header
                    }}<pl-icon
                      [name]="
                        sort()?.key === column.key
                          ? sort()!.direction === 'asc'
                            ? 'arrow-up'
                            : 'arrow-down'
                          : 'sort'
                      "
                      size="xs"
                    />
                  </button>
                } @else {
                  {{ column.header }}
                }
                @if (column.resizable) {
                  <span
                    class="pl-resizer"
                    aria-hidden="true"
                    (pointerdown)="startResize($event, column)"
                  ></span>
                }
              </th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of page(); track rowId()(row); let i = $index) {
            <tr
              [attr.aria-selected]="selectable() ? isSelected(row) : null"
              [attr.aria-rowindex]="offset() + i + 2"
            >
              @if (selectable()) {
                <td role="gridcell">
                  <input
                    type="checkbox"
                    class="pl-checkbox"
                    tabindex="-1"
                    [attr.aria-label]="messages.selectRow + ' ' + rowLabel(row)"
                    [checked]="isSelected(row)"
                    (change)="toggleRow(row)"
                  />
                </td>
              }
              @for (column of columns(); track column.key; let first = $first) {
                <td role="gridcell" [attr.data-align]="column.align">
                  @if (cells()[column.key]; as template) {
                    <ng-container
                      [ngTemplateOutlet]="template"
                      [ngTemplateOutletContext]="{ $implicit: row }"
                    />
                  } @else {
                    {{ text(column, row) }}
                  }
                </td>
              }
            </tr>
          } @empty {
            <tr>
              <td
                role="gridcell"
                class="pl-table-empty"
                [attr.colspan]="columns().length + (selectable() ? 1 : 0)"
              >
                {{ loading() ? messages.loading : emptyText() }}
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
    @if (pageSize()) {
      <pl-pagination
        [total]="serverTotal() ?? rows().length"
        [(page)]="pageIndex"
        [(pageSize)]="pageSize"
        [pageSizes]="pageSizes()"
      />
    }`,
  host: { class: 'pl-data-grid' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlDataGrid<T> {
  readonly rows = input.required<T[]>();
  readonly columns = input.required<PlColumn<T>[]>();
  readonly label = input.required<string>();
  /** A stable id for each row. */
  readonly rowId = input.required<(row: T) => string>();
  readonly selectable = input(false, { transform: booleanAttribute });
  /** Ids of the selected rows, on any page. */
  readonly selection = model<string[]>([]);
  readonly sort = model<PlSort | null>(null);
  /** Rows per page. 0 shows them all. */
  readonly pageSize = model(0);
  readonly pageSizes = input<number[]>([]);
  readonly pageIndex = model(1);
  /** Total rows on the server. Set it when `rows` is one page that you already sorted. */
  readonly serverTotal = input<number>();
  readonly striped = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly emptyText = input('Nothing to show');
  readonly widthsChange = output<Record<string, number>>();
  protected readonly messages = inject(PL_MESSAGES);
  protected readonly widths = linkedSignal<Record<string, number>>(() => ({}));
  private readonly templates = contentChildren(PlCell);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly cells = computed(() =>
    Object.fromEntries(this.templates().map((cell) => [cell.key(), cell.template])),
  );
  private readonly sorted = computed(() => {
    const sort = this.sort();
    const column = sort && this.columns().find((c) => c.key === sort.key);
    if (!column || this.serverTotal() !== undefined) return this.rows();
    const factor = sort.direction === 'asc' ? 1 : -1;
    return [...this.rows()].sort((a, b) => {
      const [x, y] = [read(column, a), read(column, b)];
      // Empty values go last in both directions.
      if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
      return (
        factor *
        (typeof x === 'number' && typeof y === 'number'
          ? x - y
          : String(x).localeCompare(String(y), undefined, { numeric: true }))
      );
    });
  });
  protected readonly offset = computed(() => {
    if (!this.pageSize()) return 0;
    const total = this.serverTotal() ?? this.rows().length;
    return (
      (Math.min(this.pageIndex(), Math.max(1, Math.ceil(total / this.pageSize()))) - 1) *
      this.pageSize()
    );
  });
  protected readonly page = computed(() =>
    this.pageSize() && this.serverTotal() === undefined
      ? this.sorted().slice(this.offset(), this.offset() + this.pageSize())
      : this.sorted(),
  );
  private readonly chosen = computed(() => new Set(this.selection()));
  protected readonly allSelected = computed(
    () => this.page().length > 0 && this.page().every((row) => this.isSelected(row)),
  );
  protected readonly someSelected = computed(
    () => !this.allSelected() && this.page().some((row) => this.isSelected(row)),
  );

  protected widthOf(column: PlColumn<T>): number | undefined {
    return column.key in this.widths() ? this.widths()[column.key] : column.width;
  }
  protected text(column: PlColumn<T>, row: T): string | number {
    return read(column, row) ?? '—';
  }
  protected rowLabel(row: T): string {
    return String(this.text(this.columns()[0], row));
  }
  protected isSelected(row: T): boolean {
    return this.chosen().has(this.rowId()(row));
  }
  protected toggleRow(row: T): void {
    const id = this.rowId()(row);
    this.selection.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }
  protected toggleAll(): void {
    const ids = this.page().map(this.rowId());
    this.selection.update((chosen) =>
      this.allSelected()
        ? chosen.filter((id) => !ids.includes(id))
        : [...new Set([...chosen, ...ids])],
    );
  }
  protected toggleSort(key: string): void {
    const sort = this.sort();
    this.sort.set(
      sort?.key !== key
        ? { key, direction: 'asc' }
        : sort.direction === 'asc'
          ? { key, direction: 'desc' }
          : null,
    );
    this.pageIndex.set(1);
  }
  protected startResize(event: PointerEvent, column: PlColumn<T>): void {
    event.preventDefault();
    const handle = event.target as HTMLElement;
    const from = handle.closest('th')!.getBoundingClientRect().width;
    const direction = isRtl(handle) ? -1 : 1;
    const start = event.clientX;
    handle.setPointerCapture(event.pointerId);
    const move = (e: PointerEvent) =>
      this.setWidth(column.key, from + (e.clientX - start) * direction);
    const end = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('lostpointercapture', end);
      this.widthsChange.emit(this.widths());
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('lostpointercapture', end);
  }
  private setWidth(key: string, width: number): void {
    this.widths.update((widths) => ({ ...widths, [key]: Math.max(64, Math.round(width)) }));
  }

  /* Keyboard: each cell is reachable; a cell with one control hands focus to it. */
  private grid(): HTMLElement[][] {
    return [...this.host.querySelectorAll('tr')].map((row) => [
      ...row.querySelectorAll<HTMLElement>('th, td'),
    ]);
  }
  private stop(cell: HTMLElement): HTMLElement {
    const inside = cell.querySelectorAll<HTMLElement>('button, a, input, select');
    return inside.length === 1 ? inside[0] : cell;
  }
  private focusCell(cell: HTMLElement | undefined): void {
    if (!cell) return;
    const target = this.stop(cell);
    target.tabIndex = 0;
    target.focus();
  }
  protected onFocus(event: FocusEvent): void {
    const target = event.target as HTMLElement;
    for (const el of this.host.querySelectorAll<HTMLElement>('table [tabindex="0"]'))
      if (el !== target) el.tabIndex = -1;
    target.tabIndex = 0;
  }
  protected onKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    const cell = target.closest<HTMLElement>('th, td');
    if (!cell) return;
    const typing = target.matches('input:not([type=checkbox]), textarea, select');
    if (event.key === 'Escape' && target !== cell && this.stop(cell) === cell) {
      cell.tabIndex = -1;
      cell.focus();
      return;
    }
    if (event.key === 'Enter' && target === cell) {
      const inside = cell.querySelector<HTMLElement>('button, a, input, select');
      if (inside) {
        event.preventDefault();
        inside.focus();
      }
      return;
    }
    if (typing) return;
    const key = inlineKey(event, this.host);
    const grid = this.grid();
    const row = grid.findIndex((cells) => cells.includes(cell));
    const col = grid[row].indexOf(cell);
    const column = this.columns()[col - (this.selectable() ? 1 : 0)];
    if (
      event.shiftKey &&
      row === 0 &&
      column?.resizable &&
      ['ArrowLeft', 'ArrowRight'].includes(key)
    ) {
      event.preventDefault();
      this.setWidth(
        column.key,
        cell.getBoundingClientRect().width + (key === 'ArrowRight' ? 16 : -16),
      );
      this.widthsChange.emit(this.widths());
      return;
    }
    const to: Record<string, HTMLElement | undefined> = {
      ArrowRight: grid[row][col + 1],
      ArrowLeft: grid[row][col - 1],
      ArrowDown: grid[row + 1]?.[Math.min(col, grid[row + 1].length - 1)],
      ArrowUp: grid[row - 1]?.[col],
      Home: grid[event.ctrlKey ? 0 : row][0],
      End: grid[event.ctrlKey ? grid.length - 1 : row].at(-1),
    };
    if (!(key in to)) return;
    event.preventDefault();
    this.focusCell(to[key]);
  }
  constructor() {
    // The first header cell is the way in with Tab until something has been focused.
    const enter = () => {
      if (this.host.querySelector('table [tabindex="0"]')) return;
      const first = this.host.querySelector<HTMLElement>('th');
      if (first) this.stop(first).tabIndex = 0;
    };
    const observer = typeof MutationObserver === 'undefined' ? null : new MutationObserver(enter);
    observer?.observe(this.host, { childList: true, subtree: true });
  }
}

/** Tens of thousands of rows, with only the visible ones in the page. */
@Component({
  selector: 'pl-virtual-table',
  imports: [CdkVirtualScrollViewport, CdkFixedSizeVirtualScroll, CdkVirtualForOf],
  template: `<div
    class="pl-virtual-table"
    role="table"
    [attr.aria-label]="label()"
    [attr.aria-rowcount]="rows().length + 1"
    [style.--pl-columns]="template()"
  >
    <div role="rowgroup">
      <div class="pl-virtual-row pl-virtual-head" role="row" aria-rowindex="1">
        @for (column of columns(); track column.key) {
          <span role="columnheader" [attr.data-align]="column.align">{{ column.header }}</span>
        }
      </div>
    </div>
    <cdk-virtual-scroll-viewport
      role="rowgroup"
      tabindex="0"
      [itemSize]="rowHeight()"
      [style.block-size.px]="height()"
    >
      <div
        *cdkVirtualFor="let row of rows(); let i = index"
        class="pl-virtual-row"
        role="row"
        [attr.aria-rowindex]="i + 2"
        [style.block-size.px]="rowHeight()"
      >
        @for (column of columns(); track column.key) {
          <span role="cell" [attr.data-align]="column.align">{{ text(column, row) }}</span>
        }
      </div>
    </cdk-virtual-scroll-viewport>
  </div>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlVirtualTable<T> {
  readonly rows = input.required<T[]>();
  readonly columns = input.required<PlColumn<T>[]>();
  readonly label = input.required<string>();
  readonly height = input(400, { transform: numberAttribute });
  readonly rowHeight = input(40, { transform: numberAttribute });
  protected readonly template = computed(() =>
    this.columns()
      .map((c) => (c.width ? `${c.width}px` : 'minmax(0, 1fr)'))
      .join(' '),
  );
  protected text(column: PlColumn<T>, row: T): string | number {
    return read(column, row) ?? '—';
  }
}
