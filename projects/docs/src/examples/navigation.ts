import { Component, signal } from '@angular/core';
import {
  PlAppShell,
  PlBreadcrumbs,
  PlHorizontalNav,
  PlIconButton,
  PlMegaMenu,
  PlMegaSection,
  PlMenu,
  PlMenuItem,
  PlMenuTrigger,
  PlButton,
  PlNavItem,
  PlNavbar,
  PlNavigationRail,
  PlPagination,
  PlSidebar,
  PlStep,
  PlStepper,
  PlTab,
  PlTabs,
  PlTreeNav,
  PlVerticalNav,
  PlSkipLink,
} from '@plyra/ui';

const MAIN: PlNavItem[] = [
  { id: 'home', label: 'Home', icon: 'home', active: true },
  { id: 'jobs', label: 'Jobs', icon: 'list', badge: 4 },
  { id: 'plan', label: 'Schedule', icon: 'calendar' },
  { id: 'people', label: 'People', icon: 'users' },
];
const activate = (items: PlNavItem[], id?: string): PlNavItem[] =>
  items.map((item) => ({
    ...item,
    active: item.id === id,
    children: item.children && activate(item.children, id),
  }));

@Component({
  selector: 'ex-navbar',
  imports: [PlNavbar, PlHorizontalNav, PlIconButton],
  template: `<pl-navbar>
    <span plBrand>Drydock</span>
    <pl-horizontal-nav label="Product" [items]="items()" (selected)="go($event)" />
    <button plNavbarActions plIconButton icon="help" label="Help"></button>
  </pl-navbar>`,
})
export class ExNavbar {
  items = signal(MAIN.map(({ icon, ...item }) => item));
  go = (item: PlNavItem) => this.items.update((all) => activate(all, item.id) as never);
}

@Component({
  selector: 'ex-sidebar',
  imports: [PlSidebar],
  template: `<div style="block-size: 20rem">
    <pl-sidebar label="Yard" [items]="items()" collapsible (selected)="go($event)"
      ><strong plSidebarHeader>Yard 4</strong></pl-sidebar
    >
  </div>`,
})
export class ExSidebar {
  items = signal(MAIN);
  go = (item: PlNavItem) => this.items.update((all) => activate(all, item.id));
}

const SECTIONS: PlNavItem[] = [
  { id: 'general', label: 'General' },
  {
    label: 'Access',
    children: [
      { id: 'members', label: 'Members', active: true },
      { id: 'roles', label: 'Roles' },
    ],
  },
  {
    label: 'Billing',
    children: [
      { id: 'plan', label: 'Plan' },
      { id: 'invoices', label: 'Invoices' },
    ],
  },
];
@Component({
  selector: 'ex-vertical-nav',
  imports: [PlVerticalNav],
  template: `<div style="max-inline-size: 15rem">
    <pl-vertical-nav label="Settings" [items]="items()" (selected)="go($event)" />
  </div>`,
})
export class ExVerticalNav {
  items = signal(SECTIONS);
  go = (item: PlNavItem) => this.items.update((all) => activate(all, item.id));
}

@Component({
  selector: 'ex-horizontal-nav',
  imports: [PlHorizontalNav],
  template: `<pl-horizontal-nav label="Project" [items]="items()" (selected)="go($event)" />`,
})
export class ExHorizontalNav {
  items = signal<PlNavItem[]>([
    { id: 'summary', label: 'Summary', active: true },
    { id: 'files', label: 'Files' },
    { id: 'history', label: 'History' },
  ]);
  go = (item: PlNavItem) => this.items.update((all) => activate(all, item.id));
}

@Component({
  selector: 'ex-tabs',
  imports: [PlTabs, PlTab],
  template: `<pl-tabs label="Vessel" [(index)]="index">
    <pl-tab label="Overview">Built in 2009, last docked in March.</pl-tab>
    <pl-tab label="Work orders" [badge]="3">Three orders are open.</pl-tab>
    <pl-tab label="Documents">Class certificate and tonnage survey.</pl-tab>
    <pl-tab label="Archive" disabled>Nothing yet.</pl-tab>
  </pl-tabs>`,
})
export class ExTabs {
  index = signal(0);
}

@Component({
  selector: 'ex-breadcrumbs',
  imports: [PlBreadcrumbs],
  template: `<pl-breadcrumbs [items]="path" />`,
})
export class ExBreadcrumbs {
  path: PlNavItem[] = [
    { label: 'Yard', href: '#yard' },
    { label: 'Docks', href: '#docks' },
    { label: 'Dock 2', href: '#dock' },
    { label: 'Work orders', href: '#orders' },
    { label: 'WO-1184' },
  ];
}

@Component({
  selector: 'ex-pagination',
  imports: [PlPagination],
  template: `<pl-pagination
    [total]="248"
    [(page)]="page"
    [(pageSize)]="size"
    [pageSizes]="[10, 20, 50]"
  />`,
})
export class ExPagination {
  page = signal(4);
  size = signal(20);
}

@Component({
  selector: 'ex-stepper',
  imports: [PlStepper],
  template: `<pl-stepper [steps]="steps" [(index)]="index" label="Booking" free />`,
})
export class ExStepper {
  steps: PlStep[] = [
    { label: 'Vessel' },
    { label: 'Dates' },
    { label: 'Services', optional: true },
    { label: 'Review' },
  ];
  index = signal(1);
}

const FILE_MENU: PlMenuItem[] = [
  { id: 'new', label: 'New drawing', icon: 'file', shortcut: 'Ctrl+N' },
  {
    id: 'export',
    label: 'Export',
    icon: 'download',
    children: [
      { id: 'pdf', label: 'PDF' },
      { id: 'dxf', label: 'DXF' },
    ],
  },
  { id: 'grid', label: 'Show grid', checked: true, separator: true },
  { id: 'share', label: 'Share', icon: 'link', disabled: true },
];
@Component({
  selector: 'ex-menu',
  imports: [PlButton, PlMenu, PlMenuTrigger],
  template: `<pl-menu #file label="File" [items]="items()" (selected)="pick($event)" />
    <button plButton [plMenuFor]="file">File</button>
    <p role="status">{{ last() }}</p>`,
})
export class ExMenu {
  items = signal(FILE_MENU);
  last = signal('Nothing chosen yet');
  pick(item: PlMenuItem) {
    this.last.set(item.label);
    if (item.checked !== undefined)
      this.items.update((all) =>
        all.map((x) => (x.id === item.id ? { ...x, checked: !x.checked } : x)),
      );
  }
}

const MEGA: PlMegaSection[] = [
  {
    label: 'Services',
    groups: [
      {
        heading: 'Hull',
        items: [
          { label: 'Blasting', href: '#blasting', description: 'Dry and slurry' },
          { label: 'Coating', href: '#coating' },
        ],
      },
      {
        heading: 'Machinery',
        items: [
          { label: 'Shaft alignment', href: '#shaft' },
          { label: 'Engine overhaul', href: '#engine' },
        ],
      },
    ],
  },
  {
    label: 'Yards',
    groups: [
      {
        heading: 'Atlantic',
        items: [
          { label: 'Vigo', href: '#vigo' },
          { label: 'Brest', href: '#brest' },
        ],
      },
    ],
  },
];
@Component({
  selector: 'ex-mega-menu',
  imports: [PlMegaMenu],
  template: `<pl-mega-menu label="Site" [sections]="sections" />`,
})
export class ExMegaMenu {
  sections = MEGA;
}

@Component({
  selector: 'ex-rail',
  imports: [PlNavigationRail],
  template: `<pl-navigation-rail label="Yard" [items]="items()" (selected)="go($event)" />`,
})
export class ExRail {
  items = signal(MAIN);
  go = (item: PlNavItem) => this.items.update((all) => activate(all, item.id));
}

const TREE: PlNavItem[] = [
  { id: 'start', label: 'Start here' },
  {
    id: 'hull',
    label: 'Hull',
    children: [
      {
        id: 'plating',
        label: 'Plating',
        children: [{ id: 'repair', label: 'Repair limits', active: true }],
      },
      { id: 'coating', label: 'Coating' },
    ],
  },
  { id: 'safety', label: 'Safety', children: [{ id: 'permits', label: 'Permits' }] },
];
@Component({
  selector: 'ex-tree-nav',
  imports: [PlTreeNav],
  template: `<div style="max-inline-size: 16rem">
    <pl-tree-nav label="Manual" [items]="items()" (selected)="go($event)" />
  </div>`,
})
export class ExTreeNav {
  items = signal(TREE);
  go = (item: PlNavItem) => this.items.update((all) => activate(all, item.id));
}

@Component({
  selector: 'ex-responsive-nav',
  imports: [PlAppShell, PlNavbar, PlNavigationRail, PlSidebar],
  template: `<div
    style="display: flex; flex-direction: column; inline-size: min(100%, 22rem); block-size: 22rem"
  >
    <pl-app-shell #shell style="flex: 1; min-block-size: 0" framed forceNarrow mainId="phone-main">
      <pl-navbar plShellTop menuButton [menuOpen]="shell.navOpen()" (menuToggle)="shell.toggleNav()"
        ><span plBrand>Drydock</span></pl-navbar
      >
      <pl-sidebar
        plShellNav
        label="All sections"
        [items]="items()"
        (selected)="go($event); shell.navOpen.set(false)"
      />
      <p style="padding: 1rem">
        The top button opens everything. The bar below keeps the main places in reach.
      </p>
    </pl-app-shell>
    <pl-navigation-rail
      placement="bottom"
      label="Main places"
      [items]="items()"
      (selected)="go($event)"
    />
  </div>`,
})
export class ExResponsiveNav {
  items = signal(MAIN);
  go = (item: PlNavItem) => this.items.update((all) => activate(all, item.id));
}

@Component({
  selector: 'ex-skip-link',
  imports: [PlSkipLink],
  template: `<pl-skip-link target="main">Skip to main content</pl-skip-link>
    <p>Press Tab from the top of the page to see it.</p>`,
})
export class ExSkipLink {}
