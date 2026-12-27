import { Component, computed, signal } from '@angular/core';
import {
  PlBarChart,
  PlButton,
  PlChartContainer,
  PlCodeBlock,
  PlCodeEditor,
  PlCommand,
  PlCommandPalette,
  PlDashboardWidget,
  PlDonutChart,
  PlFileExplorer,
  PlFileNode,
  PlFilterBuilder,
  PlGrid,
  PlInfiniteScroll,
  PlKanbanBoard,
  PlKanbanColumn,
  PlLineChart,
  PlList,
  PlPanel,
  PlQueryBuilder,
  PlQueryField,
  PlResizablePanels,
  PlRichTextEditor,
  PlRuleGroup,
  PlSeries,
  PlSortableList,
  PlSparkline,
  PlSplitPane,
  PlStack,
  PlStat,
  PlVirtualScroll,
  plMatchesRules,
} from '@plyra/ui';

@Component({
  selector: 'ex-rich-text',
  imports: [PlRichTextEditor],
  template: `<pl-rich-text-editor
    label="Survey report"
    placeholder="Describe what you found"
    [(value)]="html"
  />`,
})
export class ExRichText {
  html = signal('<h2>Hull survey</h2><p>Plating is <strong>sound</strong> except at frame 14.</p>');
}

const CONFIG = `// Dock limits
export const dock = {
  name: 'Dock 2',
  maxLength: 60,
  tidal: true,
};
`;
@Component({
  selector: 'ex-code-editor',
  imports: [PlCodeEditor],
  template: `<pl-code-editor label="Dock settings" language="typescript" [(value)]="code" />`,
})
export class ExCodeEditor {
  code = signal(CONFIG);
}
@Component({
  selector: 'ex-code-block',
  imports: [PlCodeBlock],
  template: `<pl-code-block language="typescript" [code]="code" />`,
})
export class ExCodeBlock {
  code = CONFIG;
}

const COMMANDS: PlCommand[] = [
  { id: 'new', label: 'New work order', group: 'Create', icon: 'add', shortcut: 'N' },
  { id: 'vessel', label: 'Add vessel', group: 'Create', icon: 'add' },
  { id: 'docks', label: 'Go to docks', group: 'Go to', keywords: 'berths slipway' },
  { id: 'people', label: 'Go to people', group: 'Go to', icon: 'users' },
];
@Component({
  selector: 'ex-command-palette',
  imports: [PlCommandPalette, PlButton],
  template: `<button plButton (click)="open.set(true)">Search commands</button>
    <pl-command-palette
      heading="Commands"
      [shortcut]="false"
      [commands]="commands"
      [(open)]="open"
      (ran)="last.set($event.label)"
    />
    <p role="status">{{ last() }}</p>`,
})
export class ExCommandPalette {
  commands = COMMANDS;
  open = signal(false);
  last = signal('Nothing run yet');
}

const FILES: PlFileNode = {
  id: 'root',
  name: 'Calypso',
  kind: 'folder',
  children: [
    {
      id: 'drawings',
      name: 'Drawings',
      kind: 'folder',
      children: [
        {
          id: 'ga',
          name: 'General arrangement.pdf',
          kind: 'file',
          size: 2_400_000,
          modified: '2026-02-11',
        },
        {
          id: 'lines',
          name: 'Lines plan.dxf',
          kind: 'file',
          size: 860_000,
          modified: '2026-01-30',
        },
      ],
    },
    { id: 'photos', name: 'Photos', kind: 'folder', children: [] },
    {
      id: 'cert',
      name: 'Class certificate.pdf',
      kind: 'file',
      size: 310_000,
      modified: '2025-11-04',
    },
  ],
};
@Component({
  selector: 'ex-file-explorer',
  imports: [PlFileExplorer],
  template: `<pl-file-explorer [root]="root" />`,
})
export class ExFileExplorer {
  root = FILES;
}

const BOARD: PlKanbanColumn[] = [
  {
    id: 'todo',
    title: 'To do',
    cards: [
      { id: '1', title: 'Replace anodes', tag: 'Hull' },
      { id: '2', title: 'Grease rudder stock', detail: 'Tomasz' },
    ],
  },
  {
    id: 'doing',
    title: 'In dock',
    limit: 1,
    cards: [{ id: '3', title: 'Blast and prime', tag: 'Coating' }],
  },
  { id: 'done', title: 'Done', cards: [] },
];
@Component({
  selector: 'ex-kanban',
  imports: [PlKanbanBoard],
  template: `<pl-kanban-board label="Calypso refit" [(columns)]="columns" />`,
})
export class ExKanban {
  columns = signal(BOARD);
}

@Component({
  selector: 'ex-sortable',
  imports: [PlSortableList],
  template: `<pl-sortable-list
    label="Launch checklist"
    [(items)]="items"
    [itemId]="text"
    [itemLabel]="text"
  />`,
})
export class ExSortable {
  items = signal(['Check sea cocks', 'Clear the slip', 'Open the gate', 'Start the pumps']);
  text = (item: string) => item;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];
const HOURS: PlSeries[] = [
  { name: 'Planned', values: [320, 300, 410, 460, 430, 500, 540, 510] },
  { name: 'Worked', values: [290, 335, 390, 505, 470, 485, 610, 560] },
];
const hours = (value: number) => value.toLocaleString('en') + ' h';
@Component({
  selector: 'ex-chart-container',
  imports: [PlChartContainer, PlLineChart],
  template: `<pl-chart-container
    heading="Yard hours"
    description="Planned against worked"
    categoryLabel="Month"
    [categories]="months"
    [series]="series"
    [format]="format"
    ><pl-line-chart label="Yard hours by month" [categories]="months" [series]="series"
  /></pl-chart-container>`,
})
export class ExChartContainer {
  months = MONTHS;
  series = HOURS;
  format = hours;
}

@Component({
  selector: 'ex-data-visualization',
  imports: [PlBarChart, PlDonutChart, PlChartContainer, PlGrid, PlSparkline],
  template: `<div plGrid minColumn="18rem">
      <pl-chart-container
        heading="Hours by dock"
        categoryLabel="Month"
        [categories]="months"
        [series]="series"
        ><pl-bar-chart
          stack
          label="Hours by dock"
          [categories]="months"
          [series]="series"
          [height]="200"
      /></pl-chart-container>
      <pl-chart-container heading="Work by type"
        ><pl-donut-chart label="Work by type" totalLabel="Orders" [data]="types"
      /></pl-chart-container>
    </div>
    <p>
      Turnaround
      <pl-sparkline
        label="Falling over eight months"
        [values]="[9, 8.4, 8.8, 7.9, 7.2, 7.4, 6.6, 6.2]"
      />
    </p>`,
})
export class ExDataVisualization {
  months = MONTHS.slice(0, 5);
  series: PlSeries[] = [
    { name: 'Dock 1', values: [120, 140, 160, 180, 150] },
    { name: 'Dock 2', values: [90, 60, 130, 170, 160] },
    { name: 'Slipway', values: [40, 70, 50, 80, 90] },
  ];
  types = [
    { name: 'Coating', value: 42 },
    { name: 'Steelwork', value: 27 },
    { name: 'Machinery', value: 18 },
    { name: 'Electrical', value: 9 },
  ];
}

@Component({
  selector: 'ex-dashboard-widget',
  imports: [PlDashboardWidget, PlStat, PlButton, PlGrid],
  template: `<div plGrid minColumn="14rem">
    <pl-dashboard-widget heading="Docks"
      ><pl-stat label="In use" [value]="5" unit="of 6"
    /></pl-dashboard-widget>
    <pl-dashboard-widget heading="Weather" state="loading" />
    <pl-dashboard-widget heading="Crane log" [state]="state()"
      ><button plWidgetRetry plButton size="sm" (click)="state.set('ready')">Try again</button>
      <p>No open faults.</p></pl-dashboard-widget
    >
  </div>`,
})
export class ExDashboardWidget {
  state = signal<'ready' | 'error'>('error');
}

const FIELDS: PlQueryField[] = [
  { key: 'vessel', label: 'Vessel', type: 'text' },
  { key: 'length', label: 'Length', type: 'number' },
  {
    key: 'flag',
    label: 'Flag',
    type: 'choice',
    options: [
      { value: 'PT', label: 'Portugal' },
      { value: 'NO', label: 'Norway' },
    ],
  },
];
const VESSELS = [
  { id: '1', vessel: 'Aurelia', length: 24, flag: 'PT' },
  { id: '2', vessel: 'Dagny', length: 58, flag: 'NO' },
  { id: '3', vessel: 'Galene', length: 41, flag: 'PT' },
];
@Component({
  selector: 'ex-filter-builder',
  imports: [PlFilterBuilder, PlList, PlStack],
  template: `<div plStack>
    <pl-filter-builder [fields]="fields" [(value)]="rules" /><pl-list
      label="Matching vessels"
      [items]="found()"
    />
  </div>`,
})
export class ExFilterBuilder {
  fields = FIELDS;
  rules = signal<PlRuleGroup>({
    match: 'all',
    rules: [{ field: 'length', operator: 'gt', value: '30' }],
  });
  found = computed(() =>
    VESSELS.filter((v) => plMatchesRules(v, this.rules())).map((v) => ({
      id: v.id,
      title: v.vessel,
      detail: v.length + ' m',
    })),
  );
}

@Component({
  selector: 'ex-query-builder',
  imports: [PlQueryBuilder],
  template: `<pl-query-builder [fields]="fields" [(value)]="rules" />`,
})
export class ExQueryBuilder {
  fields = FIELDS;
  rules = signal<PlRuleGroup>({
    match: 'all',
    rules: [
      { field: 'length', operator: 'gt', value: '30' },
      {
        match: 'any',
        rules: [
          { field: 'flag', operator: 'is', value: 'PT' },
          { field: 'vessel', operator: 'startsWith', value: 'D' },
        ],
      },
    ],
  });
}

@Component({
  selector: 'ex-split-pane',
  imports: [PlSplitPane],
  template: `<div style="block-size: 12rem">
    <pl-split-pane [(size)]="size" label="Resize list"
      ><div plPaneStart style="padding: 1rem">List</div>
      <div plPaneEnd style="padding: 1rem">Preview</div></pl-split-pane
    >
  </div>`,
})
export class ExSplitPane {
  size = signal(35);
}

@Component({
  selector: 'ex-resizable-panels',
  imports: [PlResizablePanels, PlPanel],
  template: `<div style="block-size: 12rem">
    <pl-resizable-panels [sizes]="[25, 50, 25]">
      <ng-template plPanel="Files"><p style="padding: 0 1rem">Files</p></ng-template>
      <ng-template plPanel="Drawing"><p style="padding: 0 1rem">Drawing</p></ng-template>
      <ng-template plPanel="Properties"><p style="padding: 0 1rem">Properties</p></ng-template>
    </pl-resizable-panels>
  </div>`,
})
export class ExResizablePanels {}

@Component({
  selector: 'ex-virtual-scroll',
  imports: [PlVirtualScroll],
  template: `<pl-virtual-scroll label="Log" [items]="items" [height]="220" [itemHeight]="36"
    ><ng-template let-item let-i="index"
      ><span style="padding-inline: 1rem">{{ i + 1 }}. {{ item }}</span></ng-template
    ></pl-virtual-scroll
  >`,
})
export class ExVirtualScroll {
  items = Array.from({ length: 10000 }, (_, i) => 'Pump ' + ((i % 4) + 1) + ' started');
}

@Component({
  selector: 'ex-infinite-scroll',
  imports: [PlInfiniteScroll, PlList],
  template: `<div
    style="max-block-size: 18rem; overflow: auto"
    tabindex="0"
    role="region"
    aria-label="Deliveries"
  >
    <pl-infinite-scroll [loading]="loading()" [done]="items().length >= 40" (more)="load()"
      ><pl-list label="Deliveries" [items]="items()"
    /></pl-infinite-scroll>
  </div>`,
})
export class ExInfiniteScroll {
  loading = signal(false);
  items = signal(
    Array.from({ length: 10 }, (_, i) => ({ id: String(i), title: 'Delivery ' + (i + 1) })),
  );
  load() {
    this.loading.set(true);
    setTimeout(() => {
      this.items.update((all) => [
        ...all,
        ...Array.from({ length: 10 }, (_, i) => ({
          id: String(all.length + i),
          title: 'Delivery ' + (all.length + i + 1),
        })),
      ]);
      this.loading.set(false);
    }, 600);
  }
}
