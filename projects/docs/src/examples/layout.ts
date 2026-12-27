import { Component, inject, signal } from '@angular/core';
import {
  PlAppShell,
  PlBadge,
  PlBox,
  PlBreakpointState,
  PlButton,
  PlCenter,
  PlCluster,
  PlCol,
  PlContainer,
  PlDescriptionList,
  PlFlex,
  PlGrid,
  PlList,
  PlListItem,
  PlMasterDetail,
  PlNavItem,
  PlNavbar,
  PlPage,
  PlSidebar,
  PlSpacer,
  PlSplitLayout,
  PlStack,
  PlTag,
} from '@plyra/ui';

@Component({
  selector: 'ex-container',
  imports: [PlContainer, PlBox],
  template: `<div plContainer size="sm">
    <div plBox padding="4" surface="sunken">Centred, and never wider than 40rem.</div>
  </div>`,
})
export class ExContainer {}

@Component({
  selector: 'ex-grid',
  imports: [PlGrid, PlCol, PlBox],
  template: `<div plGrid>
    <div [plCol]="12" [md]="8"><div plBox padding="4" surface="sunken">Main, 8 of 12</div></div>
    <div [plCol]="12" [md]="4"><div plBox padding="4" surface="sunken">Aside, 4 of 12</div></div>
  </div>`,
})
export class ExGrid {}

@Component({
  selector: 'ex-grid-auto',
  imports: [PlGrid, PlBox],
  template: `<div plGrid minColumn="10rem">
    @for (name of ['North', 'East', 'South', 'West']; track name) {
      <div plBox padding="4" surface="sunken">{{ name }}</div>
    }
  </div>`,
})
export class ExGridAuto {}

@Component({
  selector: 'ex-stack',
  imports: [PlStack, PlBox],
  template: `<div plStack gap="2">
    <div plBox padding="3" surface="sunken">First</div>
    <div plBox padding="3" surface="sunken">Second</div>
  </div>`,
})
export class ExStack {}

@Component({
  selector: 'ex-flex',
  imports: [PlFlex, PlButton, PlTag],
  template: `<div plFlex justify="between" gap="4" wrap>
    <pl-tag>Draft</pl-tag>
    <button plButton>Publish</button>
  </div>`,
})
export class ExFlex {}

@Component({
  selector: 'ex-box',
  imports: [PlBox],
  template: `<div plBox padding="5" surface="default" border radius="lg">
    Padding, border and radius from tokens.
  </div>`,
})
export class ExBox {}

@Component({
  selector: 'ex-spacer',
  imports: [PlFlex, PlSpacer, PlButton],
  template: `<div plFlex>
    <button plButton variant="ghost">Cancel</button>
    <pl-spacer />
    <button plButton>Back</button>
    <button plButton variant="solid" tone="primary">Continue</button>
  </div>`,
})
export class ExSpacer {}

@Component({
  selector: 'ex-center',
  imports: [PlCenter],
  template: `<div plCenter minHeight="8rem">In the middle, both ways.</div>`,
})
export class ExCenter {}

@Component({
  selector: 'ex-cluster',
  imports: [PlCluster, PlTag],
  template: `<div plCluster>
    @for (tag of tags; track tag) {
      <pl-tag>{{ tag }}</pl-tag>
    }
  </div>`,
})
export class ExCluster {
  tags = ['Hydraulics', 'Welding', 'Survey', 'Electrical', 'Paint', 'Rigging', 'Inspection'];
}

@Component({
  selector: 'ex-page',
  imports: [PlPage, PlButton, PlBox],
  template: `<pl-page
    heading="Vessels"
    description="Everything in service or under repair."
    width="full"
  >
    <ng-container plPageActions
      ><button plButton variant="solid" tone="primary">Add vessel</button></ng-container
    >
    <div plBox padding="5" surface="sunken">Page content</div>
  </pl-page>`,
})
export class ExPage {}

const NAV: PlNavItem[] = [
  { id: 'overview', label: 'Overview', icon: 'dashboard', active: true },
  { id: 'jobs', label: 'Jobs', icon: 'list', badge: 12 },
  { id: 'people', label: 'People', icon: 'users' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];
@Component({
  selector: 'ex-app-shell',
  imports: [PlAppShell, PlNavbar, PlSidebar, PlPage, PlButton],
  template: `<div style="block-size: 24rem">
    <pl-app-shell #shell framed mainId="demo-main" [forceNarrow]="narrow()">
      <pl-navbar
        plShellTop
        [menuButton]="shell.narrow()"
        [menuOpen]="shell.navOpen()"
        (menuToggle)="shell.toggleNav()"
        ><span plBrand>Drydock</span></pl-navbar
      >
      <pl-sidebar plShellNav [items]="nav()" collapsible (selected)="open($event)" />
      <pl-page [heading]="heading()" width="full">
        <button plButton (click)="narrow.set(!narrow())">
          {{ narrow() ? 'Show wide layout' : 'Show narrow layout' }}
        </button>
      </pl-page>
    </pl-app-shell>
  </div>`,
})
export class ExAppShell {
  narrow = signal(false);
  nav = signal(NAV);
  heading = signal('Overview');
  open(item: PlNavItem) {
    this.heading.set(item.label);
    this.nav.update((all) => all.map((x) => ({ ...x, active: x.id === item.id })));
  }
}

@Component({
  selector: 'ex-responsive',
  imports: [PlBadge],
  hostDirectives: [PlBreakpointState],
  template: `<p>
    This window is
    @if (screen.up('lg')) {
      <span plBadge="primary">wide</span>
    } @else if (screen.up('md')) {
      <span plBadge="info">medium</span>
    } @else {
      <span plBadge="warning">narrow</span>
    }
  </p>`,
})
export class ExResponsive {
  screen = inject(PlBreakpointState);
}

@Component({
  selector: 'ex-split-layout',
  imports: [PlSplitLayout, PlBox],
  template: `<pl-split-layout asideWidth="12rem">
    <div plAside plBox padding="4" surface="sunken">Filters</div>
    <div plBox padding="4" surface="sunken">Results. Below about 30rem the two stack.</div>
  </pl-split-layout>`,
})
export class ExSplitLayout {}

const CREW: PlListItem[] = [
  { id: 'a', title: 'Noor Haddad', detail: 'Welding lead' },
  { id: 'b', title: 'Ines Calvo', detail: 'Naval architect' },
  { id: 'c', title: 'Tomasz Wilk', detail: 'Rigging' },
];
@Component({
  selector: 'ex-master-detail',
  imports: [PlMasterDetail, PlList, PlDescriptionList],
  template: `<pl-master-detail [(detailOpen)]="open" masterLabel="Crew" backLabel="All crew">
    <pl-list
      plMaster
      selectable
      label="Crew"
      [items]="crew"
      [(selected)]="selected"
      (selectedChange)="open.set(true)"
    />
    <pl-description-list plDetail [items]="details()" />
  </pl-master-detail>`,
})
export class ExMasterDetail {
  crew = CREW;
  open = signal(false);
  selected = signal<string | null>('a');
  details() {
    const person = this.crew.find((x) => x.id === this.selected())!;
    return [
      { term: 'Name', detail: person.title },
      { term: 'Role', detail: person.detail ?? '' },
      { term: 'Shift', detail: 'Day' },
    ];
  }
}
