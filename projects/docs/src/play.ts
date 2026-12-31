/* Host components for directives, so the playground can create them like any component. */
import { Component, Type, input } from '@angular/core';
import * as K from '@plyra/ui';

@Component({
  selector: 'button[playButton]',
  template: '<ng-content />',
  hostDirectives: [
    { directive: K.PlButton, inputs: ['variant', 'tone', 'size', 'full', 'loading', 'outcome'] },
  ],
})
class PlayButton {}
@Component({
  selector: 'button[playToggle]',
  template: '<ng-content />',
  hostDirectives: [{ directive: K.PlToggleButton, inputs: ['pressed', 'size'] }],
})
class PlayToggleButton {}
@Component({
  selector: 'a[playLink]',
  template: '<ng-content />',
  hostDirectives: [{ directive: K.PlLink, inputs: ['variant'] }],
})
class PlayLink {}
@Component({
  selector: 'span[playBadge]',
  template: '<ng-content />',
  hostDirectives: [{ directive: K.PlBadge, inputs: ['plBadge', 'variant'] }],
})
class PlayBadge {}
@Component({
  selector: 'input[playInput]',
  template: '',
  hostDirectives: [{ directive: K.PlInput, inputs: ['size', 'invalid'] }],
})
class PlayInput {}
@Component({
  selector: 'textarea[playTextarea]',
  template: '',
  hostDirectives: [{ directive: K.PlInput, inputs: ['size', 'invalid'] }],
})
class PlayTextarea {}
@Component({
  selector: 'select[playSelect]',
  template: '<option>Dock 1</option><option>Dock 2</option><option>Slipway</option>',
  hostDirectives: [{ directive: K.PlInput, inputs: ['size', 'invalid'] }],
})
class PlaySelect {}
@Component({
  selector: 'div[playBox]',
  template: '<ng-content />',
  hostDirectives: [{ directive: K.PlBox, inputs: ['padding', 'surface', 'border', 'radius'] }],
})
class PlayBox {}
const tiles =
  '<div class="docs-tile">One</div><div class="docs-tile">Two</div><div class="docs-tile">Three</div>';
@Component({
  selector: 'div[playStack]',
  template: tiles,
  hostDirectives: [{ directive: K.PlStack, inputs: ['gap', 'align'] }],
})
class PlayStack {}
@Component({
  selector: 'div[playFlex]',
  template: tiles,
  hostDirectives: [
    { directive: K.PlFlex, inputs: ['direction', 'gap', 'align', 'justify', 'wrap'] },
  ],
})
class PlayFlex {}
@Component({
  selector: 'div[playCluster]',
  template: tiles,
  hostDirectives: [{ directive: K.PlCluster, inputs: ['gap', 'justify'] }],
})
class PlayCluster {}
@Component({
  selector: 'div[playGrid]',
  template: tiles,
  hostDirectives: [{ directive: K.PlGrid, inputs: ['columns', 'minColumn', 'gap'] }],
})
class PlayGrid {}

@Component({
  selector: 'play-field',
  imports: [K.PlField, K.PlInput],
  template: `<pl-field
    [label]="label()"
    [hint]="hint()"
    [error]="error()"
    [required]="required()"
    [optional]="optional()"
    [hideLabel]="hideLabel()"
    ><input plInput
  /></pl-field>`,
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
  imports: [K.PlTabs, K.PlTab],
  template: `<pl-tabs
    [index]="index()"
    [label]="label()"
    [variant]="variant()"
    [orientation]="orientation()"
    [activation]="activation()"
    ><pl-tab label="Overview">Built in 2009.</pl-tab
    ><pl-tab label="Orders" [badge]="3">Three orders are open.</pl-tab
    ><pl-tab label="Archive" disabled>Nothing yet.</pl-tab></pl-tabs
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
  hostDirectives: [{ directive: K.PlTable, inputs: ['striped', 'stickyHeader'] }],
})
class PlayTable {}
@Component({
  selector: 'button[playTooltip]',
  template: 'Hover or focus me',
  hostDirectives: [{ directive: K.PlTooltip, inputs: ['plTooltip', 'placement'] }, K.PlButton],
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
  PlButton: {
    component: PlayButton,
    tag: 'button',
    inputs: { variant: 'solid', tone: 'primary' },
    text: 'Save changes',
  },
  PlIconButton: {
    component: K.PlIconButton,
    tag: 'button',
    inputs: { icon: 'edit', label: 'Edit' },
  },
  PlFab: {
    component: K.PlFab,
    tag: 'button',
    inputs: { icon: 'add', label: 'New job', position: 'inline', extended: true },
  },
  PlToggleButton: {
    component: PlayToggleButton,
    tag: 'button',
    inputs: { pressed: true },
    text: 'Star',
  },
  PlLink: { component: PlayLink, tag: 'a', attrs: { href: '#link' }, text: 'Survey guide' },
  PlMenuButton: { component: K.PlMenuButton, inputs: { label: 'Actions', items: menu } },
  PlSplitButton: { component: K.PlSplitButton, inputs: { label: 'Publish', items: menu } },
  PlInput: {
    component: PlayInput,
    tag: 'input',
    attrs: { 'aria-label': 'Vessel name', value: 'Calypso' },
  },
  PlCheckbox: {
    component: K.PlCheckbox,
    inputs: { value: true, hint: 'Needed before launch' },
    text: 'Hull checked',
  },
  PlSwitch: {
    component: K.PlSwitch,
    inputs: { value: true, hint: 'Sent to your phone' },
    text: 'Wind alerts',
  },
  PlRadioGroup: { component: K.PlRadioGroup, inputs: { label: 'Dock', options, value: 'a' } },
  PlToggle: { component: K.PlToggle, inputs: { label: 'Dock', options, value: 'a' } },
  PlSlider: { component: K.PlSlider, inputs: { label: 'Ballast', value: 40 } },
  PlRangeSlider: { component: K.PlRangeSlider, inputs: { label: 'Length', value: [20, 65] } },
  PlDatePicker: { component: K.PlDatePicker, inputs: { label: 'Arrival', value: '2026-03-09' } },
  PlDateRangePicker: {
    component: K.PlDateRangePicker,
    inputs: { label: 'Dock period', value: { start: '2026-03-09', end: '2026-03-16' } },
  },
  PlTimePicker: { component: K.PlTimePicker, inputs: { label: 'High water', value: '09:30' } },
  PlTimeSlots: {
    component: K.PlTimeSlots,
    inputs: {
      label: 'Lift out',
      value: '10:00',
      slots: [
        { time: '09:00', taken: true },
        { time: '10:00' },
        { time: '13:30', hint: 'Low tide' },
        { time: '17:30' },
      ],
    },
  },
  PlFileUpload: { component: K.PlFileUpload, inputs: { label: 'Certificates', accept: '.pdf' } },
  PlSearchField: { component: K.PlSearchField, inputs: { label: 'Search parts', value: 'anode' } },
  PlAutocomplete: {
    component: K.PlAutocomplete,
    inputs: { label: 'Supplier', options, value: 'Dock' },
  },
  PlCombobox: { component: K.PlCombobox, inputs: { label: 'Dock', options, value: 'a' } },
  PlMultiSelect: {
    component: K.PlMultiSelect,
    inputs: { label: 'Docks', options, value: ['a', 'b'] },
  },
  PlOtpInput: { component: K.PlOtpInput, inputs: { label: 'Code', value: '204' } },
  PlField: {
    component: PlayField,
    inputs: { label: 'Vessel name', hint: 'As painted on the hull' },
  },
  PlNavbar: { component: K.PlNavbar, inputs: { menuButton: true }, text: '' },
  PlSidebar: { component: K.PlSidebar, inputs: { items: nav, collapsible: true } },
  PlVerticalNav: { component: K.PlVerticalNav, inputs: { items: nav } },
  PlHorizontalNav: { component: K.PlHorizontalNav, inputs: { items: nav } },
  PlNavigationRail: { component: K.PlNavigationRail, inputs: { items: nav } },
  PlTreeNav: {
    component: K.PlTreeNav,
    inputs: {
      items: [{ id: 'a', label: 'Hull', children: [{ id: 'b', label: 'Plating', active: true }] }],
    },
  },
  PlBreadcrumbs: {
    component: K.PlBreadcrumbs,
    inputs: {
      items: ['Yard', 'Docks', 'Dock 2', 'Orders', 'WO-1184'].map((label) => ({
        label,
        href: '#path',
      })),
    },
  },
  PlPagination: { component: K.PlPagination, inputs: { total: 240 } },
  PlStepper: {
    component: K.PlStepper,
    inputs: { steps: [{ label: 'Vessel' }, { label: 'Dates' }, { label: 'Review' }], index: 1 },
  },
  PlMegaMenu: {
    component: K.PlMegaMenu,
    inputs: {
      sections: [
        {
          label: 'Services',
          groups: [{ heading: 'Hull', items: [{ label: 'Coating', href: '#coating' }] }],
        },
      ],
    },
  },
  PlDataGrid: {
    component: K.PlDataGrid,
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
  PlList: {
    component: K.PlList,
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
  PlDescriptionList: {
    component: K.PlDescriptionList,
    inputs: {
      items: [
        { term: 'Length', detail: '42.6 m' },
        { term: 'Beam', detail: '9.1 m' },
      ],
    },
  },
  PlCard: {
    component: K.PlCard,
    inputs: { heading: 'Dock 1', description: 'Free from Tuesday' },
    text: 'Takes vessels up to 60 m.',
  },
  PlAvatar: { component: K.PlAvatar, inputs: { name: 'Noor Haddad', status: 'online' } },
  PlAvatarGroup: {
    component: K.PlAvatarGroup,
    inputs: { names: ['Noor Haddad', 'Ines Calvo', 'Tomasz Wilk', 'Mei Tan', 'Ola Berg'] },
  },
  PlBadge: { component: PlayBadge, tag: 'span', inputs: { plBadge: 'success' }, text: 'Paid' },
  PlChip: { component: K.PlChip, inputs: { label: 'Overdue', selectable: true, selected: true } },
  PlTag: { component: K.PlTag, inputs: { icon: 'tag' }, text: 'Steel' },
  PlProgressBar: { component: K.PlProgressBar, inputs: { label: 'Pumping out', value: 64 } },
  PlCircularProgress: {
    component: K.PlCircularProgress,
    inputs: { label: 'Paint cured', value: 72 },
  },
  PlSkeleton: { component: K.PlSkeleton, inputs: { lines: 3 } },
  PlDivider: { component: K.PlDivider, inputs: { label: 'or' } },
  PlAccordionItem: {
    component: K.PlAccordionItem,
    inputs: { heading: 'What is included?', open: true },
    text: 'Lifting, blocking and a wash.',
  },
  PlTimeline: {
    component: K.PlTimeline,
    inputs: {
      events: [
        { title: 'Launched', at: '14 March', tone: 'success', icon: 'check' },
        { title: 'Hauled out', at: '2 March' },
      ],
    },
  },
  PlCalendar: { component: K.PlCalendar, inputs: { value: '2026-03-09' } },
  PlTreeView: {
    component: K.PlTreeView,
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
  PlStat: {
    component: K.PlStat,
    inputs: {
      label: 'Turnaround',
      value: '6.2',
      unit: 'days',
      change: '0.8 on last month',
      direction: 'down',
      tone: 'success',
    },
  },
  PlEmptyState: {
    component: K.PlEmptyState,
    inputs: { heading: 'No orders yet', message: 'Create one to plan the work.' },
  },
  PlAlert: {
    component: K.PlAlert,
    inputs: { tone: 'warning', heading: 'Gale warning' },
    text: 'Check mooring lines before 18:00.',
  },
  PlLoading: { component: K.PlLoading, inputs: { label: 'Loading tides', showLabel: true } },
  PlProgressSteps: {
    component: K.PlProgressSteps,
    inputs: {
      steps: [
        { label: 'Upload', state: 'done' },
        { label: 'Check rows', state: 'running' },
        { label: 'Create orders', state: 'waiting' },
      ],
    },
  },
  PlSidePanel: {
    component: K.PlSidePanel,
    inputs: { heading: 'Notes' },
    text: 'Bring the spare anodes.',
  },
  PlNotificationCenter: {
    component: K.PlNotificationCenter,
    inputs: { items: [{ id: '1', title: 'Dock 2 is free', at: '2026-03-14T10:24:00' }] },
  },
  PlRichTextEditor: {
    component: K.PlRichTextEditor,
    inputs: { label: 'Report', value: '<p>Plating is <strong>sound</strong>.</p>' },
  },
  PlCodeEditor: {
    component: K.PlCodeEditor,
    inputs: { label: 'Settings', value: "export const dock = 'Dock 2';\n" },
  },
  PlCodeBlock: {
    component: K.PlCodeBlock,
    inputs: { code: "export const dock = 'Dock 2';", language: 'typescript' },
  },
  PlLineChart: {
    component: K.PlLineChart,
    inputs: { label: 'Hours by month', categories: months, series },
  },
  PlBarChart: {
    component: K.PlBarChart,
    inputs: { label: 'Hours by month', categories: months, series },
  },
  PlChartContainer: {
    component: K.PlChartContainer,
    inputs: { heading: 'Yard hours', categories: months, series, table: true },
  },
  PlDashboardWidget: {
    component: K.PlDashboardWidget,
    inputs: { heading: 'Crane log' },
    text: 'No open faults.',
  },
  PlKanbanBoard: {
    component: K.PlKanbanBoard,
    inputs: {
      columns: [
        { id: 'a', title: 'To do', cards: [{ id: '1', title: 'Replace anodes', tag: 'Hull' }] },
        { id: 'b', title: 'Done', cards: [] },
      ],
    },
  },
  PlSortableList: {
    component: K.PlSortableList,
    inputs: {
      label: 'Checklist',
      items: ['Open the gate', 'Start the pumps'],
      itemId: String,
      itemLabel: String,
    },
  },
  PlFileExplorer: { component: K.PlFileExplorer, inputs: { root: files } },
  PlFilterBuilder: {
    component: K.PlFilterBuilder,
    inputs: {
      fields,
      value: { match: 'all', rules: [{ field: 'length', operator: 'gt', value: '30' }] },
    },
  },
  PlQueryBuilder: {
    component: K.PlQueryBuilder,
    inputs: {
      fields,
      value: { match: 'all', rules: [{ field: 'length', operator: 'gt', value: '30' }] },
    },
  },
  PlBox: {
    component: PlayBox,
    tag: 'div',
    inputs: { padding: '5', surface: 'default', border: true },
    text: 'Content',
  },
  PlStack: { component: PlayStack, tag: 'div' },
  PlFlex: { component: PlayFlex, tag: 'div' },
  PlCluster: { component: PlayCluster, tag: 'div' },
  PlGrid: { component: PlayGrid, tag: 'div', inputs: { columns: 3 } },
  PlPage: {
    component: K.PlPage,
    inputs: { heading: 'Vessels', description: 'In service or under repair.', width: 'full' },
    text: 'Page content',
  },
  PlPasswordField: {
    component: K.PlPasswordField,
    inputs: { label: 'New password', create: true, value: 'harbour-lantern' },
  },
  PlAsyncState: {
    component: K.PlAsyncState,
    inputs: { state: 'empty', emptyHeading: 'No orders yet' },
    text: 'Loaded content',
  },
  PlTabs: { component: PlayTabs },
  PlTable: { component: PlayTable, tag: 'table' },
  PlTooltip: {
    component: PlayTooltip,
    tag: 'button',
    inputs: { plTooltip: 'Checks for new readings' },
  },
  PlIcon: { component: K.PlIcon, inputs: { name: 'calendar', size: 'lg' } },
};
