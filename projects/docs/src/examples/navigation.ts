import { Component, signal } from '@angular/core';
import {
  KlAppShell,
  KlBreadcrumbs,
  KlHorizontalNav,
  KlIconButton,
  KlMegaMenu,
  KlMegaSection,
  KlMenu,
  KlMenuItem,
  KlMenuTrigger,
  KlButton,
  KlNavItem,
  KlNavbar,
  KlNavigationRail,
  KlPagination,
  KlSidebar,
  KlStep,
  KlStepper,
  KlTab,
  KlTabs,
  KlTreeNav,
  KlVerticalNav,
  KlSkipLink,
} from '@keel/ui';

const MAIN: KlNavItem[] = [
  { id: 'home', label: 'Home', icon: 'home', active: true },
  { id: 'jobs', label: 'Jobs', icon: 'list', badge: 4 },
  { id: 'plan', label: 'Schedule', icon: 'calendar' },
  { id: 'people', label: 'People', icon: 'users' },
];
const activate = (items: KlNavItem[], id?: string): KlNavItem[] =>
  items.map((item) => ({
    ...item,
    active: item.id === id,
    children: item.children && activate(item.children, id),
  }));

@Component({
  selector: 'ex-navbar',
  imports: [KlNavbar, KlHorizontalNav, KlIconButton],
  template: `<kl-navbar>
    <span klBrand>Drydock</span>
    <kl-horizontal-nav label="Product" [items]="items()" (selected)="go($event)" />
    <button klNavbarActions klIconButton icon="help" label="Help"></button>
  </kl-navbar>`,
})
export class ExNavbar {
  items = signal(MAIN.map(({ icon, ...item }) => item));
  go = (item: KlNavItem) => this.items.update((all) => activate(all, item.id) as never);
}

@Component({
  selector: 'ex-sidebar',
  imports: [KlSidebar],
  template: `<div style="block-size: 20rem">
    <kl-sidebar label="Yard" [items]="items()" collapsible (selected)="go($event)"
      ><strong klSidebarHeader>Yard 4</strong></kl-sidebar
    >
  </div>`,
})
export class ExSidebar {
  items = signal(MAIN);
  go = (item: KlNavItem) => this.items.update((all) => activate(all, item.id));
}

const SECTIONS: KlNavItem[] = [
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
  imports: [KlVerticalNav],
  template: `<div style="max-inline-size: 15rem">
    <kl-vertical-nav label="Settings" [items]="items()" (selected)="go($event)" />
  </div>`,
})
export class ExVerticalNav {
  items = signal(SECTIONS);
  go = (item: KlNavItem) => this.items.update((all) => activate(all, item.id));
}

@Component({
  selector: 'ex-horizontal-nav',
  imports: [KlHorizontalNav],
  template: `<kl-horizontal-nav label="Project" [items]="items()" (selected)="go($event)" />`,
})
export class ExHorizontalNav {
  items = signal<KlNavItem[]>([
    { id: 'summary', label: 'Summary', active: true },
    { id: 'files', label: 'Files' },
    { id: 'history', label: 'History' },
  ]);
  go = (item: KlNavItem) => this.items.update((all) => activate(all, item.id));
}

@Component({
  selector: 'ex-tabs',
  imports: [KlTabs, KlTab],
  template: `<kl-tabs label="Vessel" [(index)]="index">
    <kl-tab label="Overview">Built in 2009, last docked in March.</kl-tab>
    <kl-tab label="Work orders" [badge]="3">Three orders are open.</kl-tab>
    <kl-tab label="Documents">Class certificate and tonnage survey.</kl-tab>
    <kl-tab label="Archive" disabled>Nothing yet.</kl-tab>
  </kl-tabs>`,
})
export class ExTabs {
  index = signal(0);
}

@Component({
  selector: 'ex-breadcrumbs',
  imports: [KlBreadcrumbs],
  template: `<kl-breadcrumbs [items]="path" />`,
})
export class ExBreadcrumbs {
  path: KlNavItem[] = [
    { label: 'Yard', href: '#yard' },
    { label: 'Docks', href: '#docks' },
    { label: 'Dock 2', href: '#dock' },
    { label: 'Work orders', href: '#orders' },
    { label: 'WO-1184' },
  ];
}

@Component({
  selector: 'ex-pagination',
  imports: [KlPagination],
  template: `<kl-pagination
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
  imports: [KlStepper],
  template: `<kl-stepper [steps]="steps" [(index)]="index" label="Booking" free />`,
})
export class ExStepper {
  steps: KlStep[] = [
    { label: 'Vessel' },
    { label: 'Dates' },
    { label: 'Services', optional: true },
    { label: 'Review' },
  ];
  index = signal(1);
}

const FILE_MENU: KlMenuItem[] = [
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
  imports: [KlButton, KlMenu, KlMenuTrigger],
  template: `<kl-menu #file label="File" [items]="items()" (selected)="pick($event)" />
    <button klButton [klMenuFor]="file">File</button>
    <p role="status">{{ last() }}</p>`,
})
export class ExMenu {
  items = signal(FILE_MENU);
  last = signal('Nothing chosen yet');
  pick(item: KlMenuItem) {
    this.last.set(item.label);
    if (item.checked !== undefined)
      this.items.update((all) =>
        all.map((x) => (x.id === item.id ? { ...x, checked: !x.checked } : x)),
      );
  }
}

const MEGA: KlMegaSection[] = [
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
  imports: [KlMegaMenu],
  template: `<kl-mega-menu label="Site" [sections]="sections" />`,
})
export class ExMegaMenu {
  sections = MEGA;
}

@Component({
  selector: 'ex-rail',
  imports: [KlNavigationRail],
  template: `<kl-navigation-rail label="Yard" [items]="items()" (selected)="go($event)" />`,
})
export class ExRail {
  items = signal(MAIN);
  go = (item: KlNavItem) => this.items.update((all) => activate(all, item.id));
}

const TREE: KlNavItem[] = [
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
  imports: [KlTreeNav],
  template: `<div style="max-inline-size: 16rem">
    <kl-tree-nav label="Manual" [items]="items()" (selected)="go($event)" />
  </div>`,
})
export class ExTreeNav {
  items = signal(TREE);
  go = (item: KlNavItem) => this.items.update((all) => activate(all, item.id));
}

@Component({
  selector: 'ex-responsive-nav',
  imports: [KlAppShell, KlNavbar, KlNavigationRail, KlSidebar],
  template: `<div
    style="display: flex; flex-direction: column; inline-size: min(100%, 22rem); block-size: 22rem"
  >
    <kl-app-shell #shell style="flex: 1; min-block-size: 0" framed forceNarrow mainId="phone-main">
      <kl-navbar klShellTop menuButton [menuOpen]="shell.navOpen()" (menuToggle)="shell.toggleNav()"
        ><span klBrand>Drydock</span></kl-navbar
      >
      <kl-sidebar
        klShellNav
        label="All sections"
        [items]="items()"
        (selected)="go($event); shell.navOpen.set(false)"
      />
      <p style="padding: 1rem">
        The top button opens everything. The bar below keeps the main places in reach.
      </p>
    </kl-app-shell>
    <kl-navigation-rail
      placement="bottom"
      label="Main places"
      [items]="items()"
      (selected)="go($event)"
    />
  </div>`,
})
export class ExResponsiveNav {
  items = signal(MAIN);
  go = (item: KlNavItem) => this.items.update((all) => activate(all, item.id));
}

@Component({
  selector: 'ex-skip-link',
  imports: [KlSkipLink],
  template: `<kl-skip-link target="main">Skip to main content</kl-skip-link>
    <p>Press Tab from the top of the page to see it.</p>`,
})
export class ExSkipLink {}
