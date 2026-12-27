import { Component, computed, signal } from '@angular/core';
import {
  PlAccordion,
  PlAccordionItem,
  PlAvatar,
  PlAvatarGroup,
  PlBadge,
  PlBulkActions,
  PlButton,
  PlCalendar,
  PlCard,
  PlCell,
  PlChip,
  PlCircularProgress,
  PlCluster,
  PlColumn,
  PlCount,
  PlDataGrid,
  PlDescriptionList,
  PlDivider,
  PlEmptyState,
  PlFilterBar,
  PlGrid,
  PlIcon,
  PlIconButton,
  PlInput,
  PlList,
  PlPopover,
  PlPopoverTrigger,
  PlProgressBar,
  PlSkeleton,
  PlSort,
  PlStack,
  PlStat,
  PlTable,
  PlTableContainer,
  PlTag,
  PlTimeline,
  PlTimelineEvent,
  PlTooltip,
  PlTreeNode,
  PlTreeView,
  PlVirtualTable,
  plDate,
} from '@plyra/ui';

interface Job {
  id: string;
  vessel: string;
  dock: string;
  status: 'Planned' | 'In dock' | 'Done';
  hours: number;
  due: string;
}
const NAMES = [
  'Aurelia',
  'Brisa',
  'Calypso',
  'Dagny',
  'Esperanza',
  'Fulmar',
  'Galene',
  'Halcyon',
  'Isolde',
  'Juno',
  'Kestrel',
  'Larus',
];
const JOBS: Job[] = Array.from({ length: 36 }, (_, i) => ({
  id: 'WO-' + (1180 + i),
  vessel: NAMES[i % 12],
  dock: 'Dock ' + ((i % 3) + 1),
  status: (['Planned', 'In dock', 'Done'] as const)[(i * 7) % 3],
  hours: 40 + ((i * 53) % 260),
  due: plDate.addDays('2026-03-02', (i * 11) % 90),
}));
const COLUMNS: PlColumn<Job>[] = [
  { key: 'vessel', header: 'Vessel', sortable: true, resizable: true, width: 160 },
  { key: 'id', header: 'Order' },
  { key: 'dock', header: 'Dock', sortable: true },
  { key: 'status', header: 'Status', sortable: true },
  { key: 'hours', header: 'Hours', align: 'end', sortable: true },
];
const TONES = { Planned: 'neutral', 'In dock': 'primary', Done: 'success' } as const;

@Component({
  selector: 'ex-table',
  imports: [PlTable, PlTableContainer],
  template: `<pl-table-container label="Tides">
    <table plTable>
      <thead>
        <tr>
          <th scope="col">Tide</th>
          <th scope="col">Time</th>
          <th scope="col" data-align="end">Height</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Low</th>
          <td>04:12</td>
          <td data-align="end">0.8 m</td>
        </tr>
        <tr>
          <th scope="row">High</th>
          <td>10:31</td>
          <td data-align="end">4.6 m</td>
        </tr>
        <tr>
          <th scope="row">Low</th>
          <td>16:40</td>
          <td data-align="end">1.1 m</td>
        </tr>
      </tbody>
    </table>
  </pl-table-container>`,
})
export class ExTable {}

@Component({
  selector: 'ex-data-grid',
  imports: [PlDataGrid, PlCell, PlBadge],
  template: `<pl-data-grid
    label="Work orders"
    [rows]="rows"
    [columns]="columns"
    [rowId]="id"
    selectable
    [(selection)]="selection"
    [(sort)]="sort"
    [pageSize]="8"
    [pageSizes]="[8, 16]"
  >
    <ng-template plCell="status" let-row
      ><span [plBadge]="tone[$any(row).status]">{{ $any(row).status }}</span></ng-template
    >
  </pl-data-grid>`,
})
export class ExDataGrid {
  rows = JOBS;
  columns = COLUMNS;
  tone: Record<string, 'neutral' | 'primary' | 'success'> = TONES;
  id = (row: Job) => row.id;
  selection = signal<string[]>([]);
  sort = signal<PlSort | null>({ key: 'vessel', direction: 'asc' });
}

@Component({
  selector: 'ex-virtual-table',
  imports: [PlVirtualTable],
  template: `<pl-virtual-table
    label="Sensor readings"
    [rows]="rows"
    [columns]="columns"
    [height]="280"
  />`,
})
export class ExVirtualTable {
  rows = Array.from({ length: 20000 }, (_, i) => ({
    id: i + 1,
    sensor: 'Strain gauge ' + ((i % 24) + 1),
    value: ((i * 37) % 900) / 10,
  }));
  columns: PlColumn<{ id: number; sensor: string; value: number }>[] = [
    { key: 'id', header: 'Reading', width: 120 },
    { key: 'sensor', header: 'Sensor' },
    { key: 'value', header: 'MPa', align: 'end' },
  ];
}

@Component({
  selector: 'ex-list',
  imports: [PlList],
  template: `<pl-list label="Tools" selectable [items]="items" [(selected)]="selected" />`,
})
export class ExList {
  items = [
    { id: '1', title: 'Torque wrench', detail: 'Bay 3', meta: 'Free' },
    { id: '2', title: 'Ultrasonic gauge', detail: 'Bay 1', meta: 'In use' },
    { id: '3', title: 'Chain hoist', detail: 'Out for repair', disabled: true },
  ];
  selected = signal<string | null>('1');
}

@Component({
  selector: 'ex-description-list',
  imports: [PlDescriptionList],
  template: `<pl-description-list [items]="items" />`,
})
export class ExDescriptionList {
  items = [
    { term: 'Length', detail: '42.6 m' },
    { term: 'Beam', detail: '9.1 m' },
    { term: 'Flag', detail: 'Portugal' },
  ];
}

@Component({
  selector: 'ex-card',
  imports: [PlCard, PlGrid, PlButton, PlIconButton],
  template: `<div plGrid minColumn="14rem">
    <pl-card heading="Dock 1" description="Free from Tuesday"
      ><button plCardActions plIconButton icon="more" label="Dock 1 actions" size="sm"></button>
      <p>Takes vessels up to 60 m.</p>
      <button plButton size="sm">Reserve</button></pl-card
    >
    <pl-card interactive
      ><h3 class="pl-card-title"><a class="pl-card-link" href="#dock-2">Dock 2</a></h3>
      <p>The whole card opens the dock.</p></pl-card
    >
  </div>`,
})
export class ExCard {}

@Component({
  selector: 'ex-avatar',
  imports: [PlAvatar, PlCluster],
  template: `<div plCluster gap="3">
    <pl-avatar name="Noor Haddad" status="online" /><pl-avatar
      name="Ines Calvo"
      size="lg"
    /><pl-avatar name="Yard Four" square />
  </div>`,
})
export class ExAvatar {}

@Component({
  selector: 'ex-avatar-group',
  imports: [PlAvatarGroup],
  template: `<pl-avatar-group label="On shift" [names]="names" [max]="3" />`,
})
export class ExAvatarGroup {
  names = ['Noor Haddad', 'Ines Calvo', 'Tomasz Wilk', 'Mei Tan', 'Ola Berg'];
}

@Component({
  selector: 'ex-badge',
  imports: [PlBadge, PlCluster, PlCount],
  template: `<div plCluster>
    <span plBadge="success">Paid</span><span plBadge="warning">Due soon</span
    ><span plBadge="error" variant="solid">Overdue</span
    ><span plBadge="info" variant="dot">Syncing</span
    ><span>Messages <pl-count [value]="7" label="unread messages" /></span>
  </div>`,
})
export class ExBadge {}

@Component({
  selector: 'ex-chip',
  imports: [PlChip, PlCluster],
  template: `<div plCluster>
    <pl-chip label="Overdue" selectable [(selected)]="overdue" />
    @for (name of people(); track name) {
      <pl-chip [label]="name" removable (removed)="remove(name)" />
    }
  </div>`,
})
export class ExChip {
  overdue = signal(true);
  people = signal(['Ines', 'Tomasz']);
  remove = (name: string) => this.people.update((all) => all.filter((x) => x !== name));
}

@Component({
  selector: 'ex-tag',
  imports: [PlTag, PlCluster],
  template: `<div plCluster>
    <pl-tag>Steel</pl-tag><pl-tag tone="primary" icon="tag">Class A</pl-tag
    ><pl-tag tone="tertiary">Refit</pl-tag>
  </div>`,
})
export class ExTag {}

@Component({
  selector: 'ex-tooltip',
  imports: [PlTooltip, PlIconButton],
  template: `<button
    plIconButton
    icon="refresh"
    label="Refresh"
    plTooltip="Checks for new readings"
    placement="end"
  ></button>`,
})
export class ExTooltip {}

@Component({
  selector: 'ex-popover',
  imports: [PlPopover, PlPopoverTrigger, PlButton, PlInput],
  template: `<pl-popover label="Rename dock" [(open)]="open">
      <button plPopoverTrigger plButton>Rename</button>
      <label class="pl-label"
        >Dock name<input plInput [value]="name()" (input)="name.set($any($event.target).value)"
      /></label>
      <p>
        <button plButton size="sm" variant="solid" tone="primary" (click)="open.set(false)">
          Done
        </button>
      </p>
    </pl-popover>
    {{ name() }}`,
})
export class ExPopover {
  open = signal(false);
  name = signal('Dock 2');
}

@Component({
  selector: 'ex-progress-bar',
  imports: [PlProgressBar, PlStack],
  template: `<div plStack>
    <pl-progress-bar label="Pumping out" [value]="64" /><pl-progress-bar
      label="Contacting the pump"
    />
  </div>`,
})
export class ExProgressBar {}

@Component({
  selector: 'ex-circular-progress',
  imports: [PlCircularProgress, PlCluster],
  template: `<div plCluster gap="4">
    <pl-circular-progress label="Paint cured" [value]="72" size="lg" /><pl-circular-progress
      label="Loading"
    />
  </div>`,
})
export class ExCircularProgress {}

@Component({
  selector: 'ex-skeleton',
  imports: [PlSkeleton, PlStack],
  template: `<div plStack gap="2"><pl-skeleton shape="circle" /><pl-skeleton [lines]="3" /></div>`,
})
export class ExSkeleton {}

@Component({
  selector: 'ex-divider',
  imports: [PlDivider, PlStack],
  template: `<div plStack>
    <p>Sign in with your badge</p>
    <pl-divider label="or" />
    <p>Use your email</p>
  </div>`,
})
export class ExDivider {}

@Component({
  selector: 'ex-accordion',
  imports: [PlAccordion, PlAccordionItem],
  template: `<pl-accordion single>
    <pl-accordion-item heading="What does haul-out include?" [open]="true"
      >Lifting, blocking and a pressure wash.</pl-accordion-item
    >
    <pl-accordion-item heading="Can I work on my own boat?" summary="Yes, with a permit"
      >Ask the yard office for a hot-work permit first.</pl-accordion-item
    >
    <pl-accordion-item heading="How long can I stay?"
      >Up to 28 days, then storage rates apply.</pl-accordion-item
    >
  </pl-accordion>`,
})
export class ExAccordion {}

const EVENTS: PlTimelineEvent[] = [
  { title: 'Launched', at: '14 March, 10:20', icon: 'check', tone: 'success' },
  {
    title: 'Coating failed inspection',
    at: '11 March, 15:05',
    body: 'Two areas below 250 microns, recoated the same day.',
    icon: 'warning',
    tone: 'warning',
  },
  { title: 'Hauled out', at: '2 March, 08:40' },
];
@Component({
  selector: 'ex-timeline',
  imports: [PlTimeline],
  template: `<pl-timeline [events]="events" />`,
})
export class ExTimeline {
  events = EVENTS;
}

@Component({
  selector: 'ex-calendar',
  imports: [PlCalendar],
  template: `<pl-calendar [(value)]="date" [marked]="marked" />
    <p role="status">{{ date() ?? 'No date chosen' }}</p>`,
})
export class ExCalendar {
  date = signal<string | null>(null);
  marked = [plDate.addDays(plDate.today(), 2), plDate.addDays(plDate.today(), 5)];
}

const PARTS: PlTreeNode[] = [
  {
    id: 'hull',
    label: 'Hull',
    icon: 'folder',
    children: [
      { id: 'bow', label: 'Bow' },
      {
        id: 'stern',
        label: 'Stern',
        children: [
          { id: 'rudder', label: 'Rudder' },
          { id: 'prop', label: 'Propeller' },
        ],
      },
    ],
  },
  { id: 'deck', label: 'Deck', icon: 'folder', children: [{ id: 'winch', label: 'Winch' }] },
  { id: 'manual', label: 'Manual', icon: 'file' },
];
@Component({
  selector: 'ex-tree-view',
  imports: [PlTreeView],
  template: `<pl-tree-view
    label="Parts"
    [nodes]="nodes"
    [(expanded)]="expanded"
    [(selected)]="selected"
  />`,
})
export class ExTreeView {
  nodes = PARTS;
  expanded = signal(['hull']);
  selected = signal(['bow']);
}

@Component({
  selector: 'ex-stat',
  imports: [PlStat, PlGrid],
  template: `<div plGrid minColumn="10rem">
    <pl-stat label="Docks in use" [value]="5" unit="of 6" /><pl-stat
      label="Turnaround"
      value="6.2"
      unit="days"
      change="0.8 days on last month"
      direction="down"
      tone="success"
    />
  </div>`,
})
export class ExStat {}

@Component({
  selector: 'ex-empty-state',
  imports: [PlEmptyState, PlButton],
  template: `<pl-empty-state
    heading="No work orders yet"
    message="Create one to plan hours, parts and people for a vessel."
    ><button plButton variant="solid" tone="primary">New work order</button></pl-empty-state
  >`,
})
export class ExEmptyState {}

@Component({
  selector: 'ex-advanced-table',
  imports: [PlFilterBar, PlInput, PlDataGrid, PlCell, PlBadge, PlBulkActions, PlButton, PlStack],
  template: `<div plStack gap="3">
    <pl-filter-bar
      searchLabel="Search work orders"
      [(query)]="query"
      [count]="rows().length"
      [active]="active()"
      (removed)="status.set('')"
      (cleared)="status.set('')"
    >
      <select
        plInput
        style="inline-size: auto"
        aria-label="Status"
        [value]="status()"
        (change)="status.set($any($event.target).value)"
      >
        <option value="">Any status</option>
        <option>Planned</option>
        <option>In dock</option>
        <option>Done</option>
      </select>
    </pl-filter-bar>
    <pl-bulk-actions [count]="selection().length" (cleared)="selection.set([])"
      ><button plButton size="sm" (click)="finish()">Mark as done</button></pl-bulk-actions
    >
    <pl-data-grid
      label="Work orders"
      [rows]="rows()"
      [columns]="columns"
      [rowId]="id"
      selectable
      [(selection)]="selection"
      [pageSize]="6"
      emptyText="No work orders match"
    >
      <ng-template plCell="status" let-row
        ><span [plBadge]="tone[$any(row).status]">{{ $any(row).status }}</span></ng-template
      >
    </pl-data-grid>
  </div>`,
})
export class ExAdvancedTable {
  all = signal(JOBS);
  columns = COLUMNS;
  tone: Record<string, 'neutral' | 'primary' | 'success'> = TONES;
  query = signal('');
  status = signal('');
  selection = signal<string[]>([]);
  id = (row: Job) => row.id;
  active = computed(() =>
    this.status() ? [{ key: 'status', label: 'Status: ' + this.status() }] : [],
  );
  rows = computed(() =>
    this.all().filter(
      (job) =>
        (!this.status() || job.status === this.status()) &&
        (job.vessel + job.id).toLowerCase().includes(this.query().toLowerCase()),
    ),
  );
  finish() {
    this.all.update((jobs) =>
      jobs.map((job) =>
        this.selection().includes(job.id) ? { ...job, status: 'Done' as const } : job,
      ),
    );
    this.selection.set([]);
  }
}

@Component({
  selector: 'ex-icon',
  imports: [PlIcon, PlCluster],
  template: `<div plCluster gap="4">
    <pl-icon name="calendar" size="lg" /><pl-icon name="warning" size="lg" label="Warning" />
  </div>`,
})
export class ExIcon {}
