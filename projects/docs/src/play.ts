/* Host components for directives, so the playground can create them like any component. */
import { Component, Type, input } from '@angular/core';
import * as K from '@keel/ui';

@Component({
  selector: 'button[playButton]',
  template: '<ng-content />',
  hostDirectives: [
    { directive: K.KlButton, inputs: ['variant', 'tone', 'size', 'full', 'loading'] },
  ],
})
class PlayButton {}
@Component({
  selector: 'button[playToggle]',
  template: '<ng-content />',
  hostDirectives: [{ directive: K.KlToggleButton, inputs: ['pressed', 'size'] }],
})
class PlayToggleButton {}
@Component({
  selector: 'a[playLink]',
  template: '<ng-content />',
  hostDirectives: [{ directive: K.KlLink, inputs: ['variant'] }],
})
class PlayLink {}
@Component({
  selector: 'span[playBadge]',
  template: '<ng-content />',
  hostDirectives: [{ directive: K.KlBadge, inputs: ['klBadge', 'variant'] }],
})
class PlayBadge {}
@Component({
  selector: 'input[playInput]',
  template: '',
  hostDirectives: [{ directive: K.KlInput, inputs: ['size', 'invalid'] }],
})
class PlayInput {}
@Component({
  selector: 'textarea[playTextarea]',
  template: '',
  hostDirectives: [{ directive: K.KlInput, inputs: ['size', 'invalid'] }],
})
class PlayTextarea {}
@Component({
  selector: 'select[playSelect]',
  template: '<option>Dock 1</option><option>Dock 2</option><option>Slipway</option>',
  hostDirectives: [{ directive: K.KlInput, inputs: ['size', 'invalid'] }],
})
class PlaySelect {}
@Component({
  selector: 'div[playBox]',
  template: '<ng-content />',
  hostDirectives: [{ directive: K.KlBox, inputs: ['padding', 'surface', 'border', 'radius'] }],
})
class PlayBox {}
const tiles =
  '<div class="docs-tile">One</div><div class="docs-tile">Two</div><div class="docs-tile">Three</div>';
@Component({
  selector: 'div[playStack]',
  template: tiles,
  hostDirectives: [{ directive: K.KlStack, inputs: ['gap', 'align'] }],
})
class PlayStack {}
@Component({
  selector: 'div[playFlex]',
  template: tiles,
  hostDirectives: [
    { directive: K.KlFlex, inputs: ['direction', 'gap', 'align', 'justify', 'wrap'] },
  ],
})
class PlayFlex {}
@Component({
  selector: 'div[playCluster]',
  template: tiles,
  hostDirectives: [{ directive: K.KlCluster, inputs: ['gap', 'justify'] }],
})
class PlayCluster {}
@Component({
  selector: 'div[playGrid]',
  template: tiles,
  hostDirectives: [{ directive: K.KlGrid, inputs: ['columns', 'minColumn', 'gap'] }],
})
class PlayGrid {}

@Component({
  selector: 'play-field',
  imports: [K.KlField, K.KlInput],
  template: `<kl-field
    [label]="label()"
    [hint]="hint()"
    [error]="error()"
    [required]="required()"
    [optional]="optional()"
    [hideLabel]="hideLabel()"
    ><input klInput
  /></kl-field>`,
})
class PlayField {
  label = input('Vessel name');
  hint = input('');
  error = input('');
  required = input(false);
  optional = input(false);
  hideLabel = input(false);
}
@Component({
  selector: 'play-tabs',
  imports: [K.KlTabs, K.KlTab],
  template: `<kl-tabs
    [index]="index()"
    [label]="label()"
    [variant]="variant()"
    [orientation]="orientation()"
    [activation]="activation()"
    ><kl-tab label="Overview">Built in 2009.</kl-tab
    ><kl-tab label="Orders" [badge]="3">Three orders are open.</kl-tab
    ><kl-tab label="Archive" disabled>Nothing yet.</kl-tab></kl-tabs
  >`,
})
class PlayTabs {
  index = input(0);
  label = input('Sections');
  variant = input<'line' | 'contained'>('line');
  orientation = input<'horizontal' | 'vertical'>('horizontal');
  activation = input<'auto' | 'manual'>('auto');
}
@Component({
  selector: 'table[playTable]',
  template: `<thead>
      <tr>
        <th scope="col">Dock</th>
        <th scope="col">Length</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Dock 1</td>
        <td>60 m</td>
      </tr>
      <tr>
        <td>Dock 2</td>
        <td>85 m</td>
      </tr>
      <tr>
        <td>Slipway</td>
        <td>30 m</td>
      </tr>
    </tbody>`,
  hostDirectives: [{ directive: K.KlTable, inputs: ['striped', 'stickyHeader'] }],
})
class PlayTable {}
@Component({
  selector: 'button[playTooltip]',
  template: 'Hover or focus me',
  hostDirectives: [{ directive: K.KlTooltip, inputs: ['klTooltip', 'placement'] }, K.KlButton],
})
class PlayTooltip {}

export interface Play {
  component: Type<unknown>;
  /** The element to create, when the selector is an attribute. */
  tag?: string;
  attrs?: Record<string, string>;
  /** Starting input values. */
  inputs?: Record<string, unknown>;
  /** Text placed inside. */
  text?: string;
}
const options = [
  { value: 'a', label: 'Dock 1' },
  { value: 'b', label: 'Dock 2' },
  { value: 'c', label: 'Slipway' },
];
const nav = [
  { id: '1', label: 'Home', icon: 'home', active: true },
  { id: '2', label: 'Jobs', icon: 'list', badge: 4 },
  { id: '3', label: 'People', icon: 'users' },
];
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const series = [
  { name: 'Planned', values: [32, 30, 41, 46, 43, 50] },
  { name: 'Worked', values: [29, 34, 39, 51, 47, 48] },
];
const menu = [
  { id: '1', label: 'Rename', icon: 'edit' },
  { id: '2', label: 'Delete', icon: 'delete', danger: true },
];
const fields = [
  { key: 'name', label: 'Vessel', type: 'text' },
  { key: 'length', label: 'Length', type: 'number' },
];
const files = {
  id: 'root',
  name: 'Calypso',
  kind: 'folder',
  children: [
    { id: 'p', name: 'Photos', kind: 'folder', children: [] },
    { id: 'c', name: 'Certificate.pdf', kind: 'file', size: 310000 },
  ],
};

/** By page slug, or by the name of the page's main class. */
export const PLAY: Record<string, Play> = {
  textarea: {
    component: PlayTextarea,
    tag: 'textarea',
    attrs: { 'aria-label': 'Survey notes', rows: '3' },
  },
  select: { component: PlaySelect, tag: 'select', attrs: { 'aria-label': 'Berth' } },
  KlButton: {
    component: PlayButton,
    tag: 'button',
    inputs: { variant: 'solid', tone: 'primary' },
    text: 'Save changes',
  },
  KlIconButton: {
    component: K.KlIconButton,
    tag: 'button',
    inputs: { icon: 'edit', label: 'Edit' },
  },
  KlFab: {
    component: K.KlFab,
    tag: 'button',
    inputs: { icon: 'add', label: 'New job', position: 'inline', extended: true },
  },
  KlToggleButton: {
    component: PlayToggleButton,
    tag: 'button',
    inputs: { pressed: true },
    text: 'Star',
  },
  KlLink: { component: PlayLink, tag: 'a', attrs: { href: '#link' }, text: 'Survey guide' },
  KlMenuButton: { component: K.KlMenuButton, inputs: { label: 'Actions', items: menu } },
  KlSplitButton: { component: K.KlSplitButton, inputs: { label: 'Publish', items: menu } },
  KlInput: {
    component: PlayInput,
    tag: 'input',
    attrs: { 'aria-label': 'Vessel name', value: 'Calypso' },
  },
  KlCheckbox: {
    component: K.KlCheckbox,
    inputs: { value: true, hint: 'Needed before launch' },
    text: 'Hull checked',
  },
  KlSwitch: {
    component: K.KlSwitch,
    inputs: { value: true, hint: 'Sent to your phone' },
    text: 'Wind alerts',
  },
  KlRadioGroup: { component: K.KlRadioGroup, inputs: { label: 'Dock', options, value: 'a' } },
  KlToggle: { component: K.KlToggle, inputs: { label: 'Dock', options, value: 'a' } },
  KlSlider: { component: K.KlSlider, inputs: { label: 'Ballast', value: 40 } },
  KlRangeSlider: { component: K.KlRangeSlider, inputs: { label: 'Length', value: [20, 65] } },
  KlDatePicker: { component: K.KlDatePicker, inputs: { label: 'Arrival', value: '2026-03-09' } },
  KlDateRangePicker: {
    component: K.KlDateRangePicker,
    inputs: { label: 'Dock period', value: { start: '2026-03-09', end: '2026-03-16' } },
  },
  KlTimePicker: { component: K.KlTimePicker, inputs: { label: 'High water', value: '09:30' } },
  KlFileUpload: { component: K.KlFileUpload, inputs: { label: 'Certificates', accept: '.pdf' } },
  KlSearchField: { component: K.KlSearchField, inputs: { label: 'Search parts', value: 'anode' } },
  KlAutocomplete: {
    component: K.KlAutocomplete,
    inputs: { label: 'Supplier', options, value: 'Dock' },
  },
  KlCombobox: { component: K.KlCombobox, inputs: { label: 'Dock', options, value: 'a' } },
  KlMultiSelect: {
    component: K.KlMultiSelect,
    inputs: { label: 'Docks', options, value: ['a', 'b'] },
  },
  KlOtpInput: { component: K.KlOtpInput, inputs: { label: 'Code', value: '204' } },
  KlField: {
    component: PlayField,
    inputs: { label: 'Vessel name', hint: 'As painted on the hull' },
  },
  KlNavbar: { component: K.KlNavbar, inputs: { menuButton: true }, text: '' },
  KlSidebar: { component: K.KlSidebar, inputs: { items: nav, collapsible: true } },
  KlVerticalNav: { component: K.KlVerticalNav, inputs: { items: nav } },
  KlHorizontalNav: { component: K.KlHorizontalNav, inputs: { items: nav } },
  KlNavigationRail: { component: K.KlNavigationRail, inputs: { items: nav } },
  KlTreeNav: {
    component: K.KlTreeNav,
    inputs: {
      items: [{ id: 'a', label: 'Hull', children: [{ id: 'b', label: 'Plating', active: true }] }],
    },
  },
  KlBreadcrumbs: {
    component: K.KlBreadcrumbs,
    inputs: {
      items: ['Yard', 'Docks', 'Dock 2', 'Orders', 'WO-1184'].map((label) => ({
        label,
        href: '#path',
      })),
    },
  },
  KlPagination: { component: K.KlPagination, inputs: { total: 240 } },
  KlStepper: {
    component: K.KlStepper,
    inputs: { steps: [{ label: 'Vessel' }, { label: 'Dates' }, { label: 'Review' }], index: 1 },
  },
  KlMegaMenu: {
    component: K.KlMegaMenu,
    inputs: {
      sections: [
        {
          label: 'Services',
          groups: [{ heading: 'Hull', items: [{ label: 'Coating', href: '#coating' }] }],
        },
      ],
    },
  },
  KlDataGrid: {
    component: K.KlDataGrid,
    inputs: {
      label: 'Vessels',
      rowId: (r: { id: string }) => r.id,
      columns: [
        { key: 'name', header: 'Name', sortable: true },
        { key: 'length', header: 'Length', align: 'end', sortable: true },
      ],
      rows: [
        { id: '1', name: 'Aurelia', length: 24 },
        { id: '2', name: 'Dagny', length: 58 },
      ],
    },
  },
  KlList: {
    component: K.KlList,
    inputs: {
      label: 'Docks',
      selectable: true,
      selected: 'a',
      items: [
        { id: 'a', title: 'Dock 1', detail: 'Free' },
        { id: 'b', title: 'Dock 2', detail: 'In use' },
      ],
    },
  },
  KlDescriptionList: {
    component: K.KlDescriptionList,
    inputs: {
      items: [
        { term: 'Length', detail: '42.6 m' },
        { term: 'Beam', detail: '9.1 m' },
      ],
    },
  },
  KlCard: {
    component: K.KlCard,
    inputs: { heading: 'Dock 1', description: 'Free from Tuesday' },
    text: 'Takes vessels up to 60 m.',
  },
  KlAvatar: { component: K.KlAvatar, inputs: { name: 'Noor Haddad', status: 'online' } },
  KlAvatarGroup: {
    component: K.KlAvatarGroup,
    inputs: { names: ['Noor Haddad', 'Ines Calvo', 'Tomasz Wilk', 'Mei Tan', 'Ola Berg'] },
  },
  KlBadge: { component: PlayBadge, tag: 'span', inputs: { klBadge: 'success' }, text: 'Paid' },
  KlChip: { component: K.KlChip, inputs: { label: 'Overdue', selectable: true, selected: true } },
  KlTag: { component: K.KlTag, inputs: { icon: 'tag' }, text: 'Steel' },
  KlProgressBar: { component: K.KlProgressBar, inputs: { label: 'Pumping out', value: 64 } },
  KlCircularProgress: {
    component: K.KlCircularProgress,
    inputs: { label: 'Paint cured', value: 72 },
  },
  KlSkeleton: { component: K.KlSkeleton, inputs: { lines: 3 } },
  KlDivider: { component: K.KlDivider, inputs: { label: 'or' } },
  KlAccordionItem: {
    component: K.KlAccordionItem,
    inputs: { heading: 'What is included?', open: true },
    text: 'Lifting, blocking and a wash.',
  },
  KlTimeline: {
    component: K.KlTimeline,
    inputs: {
      events: [
        { title: 'Launched', at: '14 March', tone: 'success', icon: 'check' },
        { title: 'Hauled out', at: '2 March' },
      ],
    },
  },
  KlCalendar: { component: K.KlCalendar, inputs: { value: '2026-03-09' } },
  KlTreeView: {
    component: K.KlTreeView,
    inputs: {
      label: 'Parts',
      expanded: ['a'],
      selected: ['b'],
      nodes: [
        {
          id: 'a',
          label: 'Hull',
          children: [
            { id: 'b', label: 'Bow' },
            { id: 'c', label: 'Stern' },
          ],
        },
      ],
    },
  },
  KlStat: {
    component: K.KlStat,
    inputs: {
      label: 'Turnaround',
      value: '6.2',
      unit: 'days',
      change: '0.8 on last month',
      direction: 'down',
      tone: 'success',
    },
  },
  KlEmptyState: {
    component: K.KlEmptyState,
    inputs: { heading: 'No orders yet', message: 'Create one to plan the work.' },
  },
  KlAlert: {
    component: K.KlAlert,
    inputs: { tone: 'warning', heading: 'Gale warning' },
    text: 'Check mooring lines before 18:00.',
  },
  KlLoading: { component: K.KlLoading, inputs: { label: 'Loading tides', showLabel: true } },
  KlProgressSteps: {
    component: K.KlProgressSteps,
    inputs: {
      steps: [
        { label: 'Upload', state: 'done' },
        { label: 'Check rows', state: 'running' },
        { label: 'Create orders', state: 'waiting' },
      ],
    },
  },
  KlSidePanel: {
    component: K.KlSidePanel,
    inputs: { heading: 'Notes' },
    text: 'Bring the spare anodes.',
  },
  KlNotificationCenter: {
    component: K.KlNotificationCenter,
    inputs: { items: [{ id: '1', title: 'Dock 2 is free', at: '2026-03-14T10:24:00' }] },
  },
  KlRichTextEditor: {
    component: K.KlRichTextEditor,
    inputs: { label: 'Report', value: '<p>Plating is <strong>sound</strong>.</p>' },
  },
  KlCodeEditor: {
    component: K.KlCodeEditor,
    inputs: { label: 'Settings', value: "export const dock = 'Dock 2';\n" },
  },
  KlCodeBlock: {
    component: K.KlCodeBlock,
    inputs: { code: "export const dock = 'Dock 2';", language: 'typescript' },
  },
  KlLineChart: {
    component: K.KlLineChart,
    inputs: { label: 'Hours by month', categories: months, series },
  },
  KlBarChart: {
    component: K.KlBarChart,
    inputs: { label: 'Hours by month', categories: months, series },
  },
  KlChartContainer: {
    component: K.KlChartContainer,
    inputs: { heading: 'Yard hours', categories: months, series, table: true },
  },
  KlDashboardWidget: {
    component: K.KlDashboardWidget,
    inputs: { heading: 'Crane log' },
    text: 'No open faults.',
  },
  KlKanbanBoard: {
    component: K.KlKanbanBoard,
    inputs: {
      columns: [
        { id: 'a', title: 'To do', cards: [{ id: '1', title: 'Replace anodes', tag: 'Hull' }] },
        { id: 'b', title: 'Done', cards: [] },
      ],
    },
  },
  KlSortableList: {
    component: K.KlSortableList,
    inputs: {
      label: 'Checklist',
      items: ['Open the gate', 'Start the pumps'],
      itemId: String,
      itemLabel: String,
    },
  },
  KlFileExplorer: { component: K.KlFileExplorer, inputs: { root: files } },
  KlFilterBuilder: {
    component: K.KlFilterBuilder,
    inputs: {
      fields,
      value: { match: 'all', rules: [{ field: 'length', operator: 'gt', value: '30' }] },
    },
  },
  KlQueryBuilder: {
    component: K.KlQueryBuilder,
    inputs: {
      fields,
      value: { match: 'all', rules: [{ field: 'length', operator: 'gt', value: '30' }] },
    },
  },
  KlBox: {
    component: PlayBox,
    tag: 'div',
    inputs: { padding: '5', surface: 'default', border: true },
    text: 'Content',
  },
  KlStack: { component: PlayStack, tag: 'div' },
  KlFlex: { component: PlayFlex, tag: 'div' },
  KlCluster: { component: PlayCluster, tag: 'div' },
  KlGrid: { component: PlayGrid, tag: 'div', inputs: { columns: 3 } },
  KlPage: {
    component: K.KlPage,
    inputs: { heading: 'Vessels', description: 'In service or under repair.', width: 'full' },
    text: 'Page content',
  },
  KlPasswordField: {
    component: K.KlPasswordField,
    inputs: { label: 'New password', create: true, value: 'harbour-lantern' },
  },
  KlAsyncState: {
    component: K.KlAsyncState,
    inputs: { state: 'empty', emptyHeading: 'No orders yet' },
    text: 'Loaded content',
  },
  KlTabs: { component: PlayTabs },
  KlTable: { component: PlayTable, tag: 'table' },
  KlTooltip: {
    component: PlayTooltip,
    tag: 'button',
    inputs: { klTooltip: 'Checks for new readings' },
  },
  KlIcon: { component: K.KlIcon, inputs: { name: 'calendar', size: 'lg' } },
};
