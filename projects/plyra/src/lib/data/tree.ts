import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  output,
} from '@angular/core';
import { PlIcon, PlIconName } from '../core/icons';
import { inlineKey } from '../core/util';

export interface PlTreeNode {
  id: string;
  label: string;
  icon?: PlIconName;
  children?: PlTreeNode[];
}
interface Row {
  node: PlTreeNode;
  level: number;
  position: number;
  size: number;
  parent: string | null;
}

/** A hierarchy people expand, move through and select from. */
@Component({
  selector: 'pl-tree-view',
  imports: [PlIcon],
  template: `<ul
    class="pl-tree"
    role="tree"
    [attr.aria-label]="label()"
    [attr.aria-multiselectable]="multiple() || null"
    (keydown)="onKey($event)"
  >
    @for (row of rows(); track row.node.id) {
      <li
        role="treeitem"
        [attr.data-id]="row.node.id"
        [attr.aria-level]="row.level"
        [attr.aria-posinset]="row.position"
        [attr.aria-setsize]="row.size"
        [attr.aria-expanded]="row.node.children ? expanded().includes(row.node.id) : null"
        [attr.aria-selected]="selected().includes(row.node.id)"
        [tabindex]="row.node.id === current() ? 0 : -1"
        [style.--pl-level]="row.level - 1"
        (click)="onClick(row)"
        (focus)="current.set(row.node.id)"
      >
        <span
          class="pl-tree-toggle"
          aria-hidden="true"
          (click)="toggle(row.node); $event.stopPropagation()"
        >
          @if (row.node.children) {
            <pl-icon name="chevron-right" />
          }
        </span>
        @if (row.node.icon) {
          <pl-icon [name]="row.node.icon" />
        }
        <span>{{ row.node.label }}</span>
      </li>
    }
  </ul>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlTreeView {
  readonly nodes = input.required<PlTreeNode[]>();
  readonly label = input.required<string>();
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly expanded = model<string[]>([]);
  readonly selected = model<string[]>([]);
  readonly activated = output<PlTreeNode>();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly rows = computed(() => {
    const open = new Set(this.expanded());
    const walk = (nodes: PlTreeNode[], level: number, parent: string | null): Row[] =>
      nodes.flatMap((node, i) => [
        { node, level, position: i + 1, size: nodes.length, parent },
        ...(node.children && open.has(node.id) ? walk(node.children, level + 1, node.id) : []),
      ]);
    return walk(this.nodes(), 1, null);
  });
  /** The row that Tab lands on. */
  protected readonly current = linkedSignal<Row[], string | undefined>({
    source: this.rows,
    computation: (rows, previous) =>
      rows.find((row) => row.node.id === previous?.value)?.node.id ??
      rows.find((row) => this.selected().includes(row.node.id))?.node.id ??
      rows[0]?.node.id,
  });
  private typed = '';
  private typedAt = 0;
  protected toggle(node: PlTreeNode): void {
    if (!node.children) return;
    this.expanded.update((open) =>
      open.includes(node.id) ? open.filter((id) => id !== node.id) : [...open, node.id],
    );
  }
  protected onClick(row: Row): void {
    this.focus(row.node.id);
    this.choose(row.node);
  }
  private choose(node: PlTreeNode): void {
    this.selected.update((ids) =>
      !this.multiple()
        ? [node.id]
        : ids.includes(node.id)
          ? ids.filter((id) => id !== node.id)
          : [...ids, node.id],
    );
    this.activated.emit(node);
  }
  private focus(id: string): void {
    this.current.set(id);
    afterNextRender(
      () => this.host.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.focus(),
      { injector: this.injector },
    );
  }
  protected onKey(event: KeyboardEvent): void {
    const rows = this.rows();
    const index = rows.findIndex((row) => row.node.id === this.current());
    const row = rows[index];
    if (!row || event.ctrlKey || event.metaKey || event.altKey) return;
    const open = this.expanded().includes(row.node.id);
    let to: string | undefined;
    switch (inlineKey(event, this.host)) {
      case 'ArrowDown':
        to = rows[index + 1]?.node.id;
        break;
      case 'ArrowUp':
        to = rows[index - 1]?.node.id;
        break;
      case 'Home':
        to = rows[0].node.id;
        break;
      case 'End':
        to = rows.at(-1)!.node.id;
        break;
      case 'ArrowRight':
        if (row.node.children && !open) this.toggle(row.node);
        else if (open) to = row.node.children?.[0]?.id;
        break;
      case 'ArrowLeft':
        if (row.node.children && open) this.toggle(row.node);
        else to = row.parent ?? undefined;
        break;
      case 'Enter':
      case ' ':
        this.choose(row.node);
        break;
      default: {
        if (event.key.length !== 1) return;
        this.typed = event.timeStamp - this.typedAt > 600 ? event.key : this.typed + event.key;
        this.typedAt = event.timeStamp;
        const start = this.typed.length > 1 ? index : index + 1;
        to = [...rows.slice(start), ...rows.slice(0, start)].find((r) =>
          r.node.label.toLowerCase().startsWith(this.typed.toLowerCase()),
        )?.node.id;
      }
    }
    event.preventDefault();
    if (to) this.focus(to);
  }
}
