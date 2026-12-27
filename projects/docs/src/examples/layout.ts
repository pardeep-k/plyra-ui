import { Component, inject, signal } from '@angular/core';
import {
  KlAppShell,
  KlBadge,
  KlBox,
  KlBreakpointState,
  KlButton,
  KlCenter,
  KlCluster,
  KlCol,
  KlContainer,
  KlDescriptionList,
  KlFlex,
  KlGrid,
  KlList,
  KlListItem,
  KlMasterDetail,
  KlNavItem,
  KlNavbar,
  KlPage,
  KlSidebar,
  KlSpacer,
  KlSplitLayout,
  KlStack,
  KlTag,
} from '@keel/ui';

@Component({
  selector: 'ex-container',
  imports: [KlContainer, KlBox],
  template: `<div klContainer size="sm">
    <div klBox padding="4" surface="sunken">Centred, and never wider than 40rem.</div>
  </div>`,
})
export class ExContainer {}

@Component({
  selector: 'ex-grid',
  imports: [KlGrid, KlCol, KlBox],
  template: `<div klGrid>
    <div [klCol]="12" [md]="8"><div klBox padding="4" surface="sunken">Main, 8 of 12</div></div>
    <div [klCol]="12" [md]="4"><div klBox padding="4" surface="sunken">Aside, 4 of 12</div></div>
  </div>`,
})
export class ExGrid {}

@Component({
  selector: 'ex-grid-auto',
  imports: [KlGrid, KlBox],
  template: `<div klGrid minColumn="10rem">
    @for (name of ['North', 'East', 'South', 'West']; track name) {
      <div klBox padding="4" surface="sunken">{{ name }}</div>
    }
  </div>`,
})
export class ExGridAuto {}

@Component({
  selector: 'ex-stack',
  imports: [KlStack, KlBox],
  template: `<div klStack gap="2">
    <div klBox padding="3" surface="sunken">First</div>
    <div klBox padding="3" surface="sunken">Second</div>
  </div>`,
})
export class ExStack {}

@Component({
  selector: 'ex-flex',
  imports: [KlFlex, KlButton, KlTag],
  template: `<div klFlex justify="between" gap="4" wrap>
    <kl-tag>Draft</kl-tag>
    <button klButton>Publish</button>
  </div>`,
})
export class ExFlex {}

@Component({
  selector: 'ex-box',
  imports: [KlBox],
  template: `<div klBox padding="5" surface="default" border radius="lg">
    Padding, border and radius from tokens.
  </div>`,
})
export class ExBox {}

@Component({
  selector: 'ex-spacer',
  imports: [KlFlex, KlSpacer, KlButton],
  template: `<div klFlex>
    <button klButton variant="ghost">Cancel</button>
    <kl-spacer />
    <button klButton>Back</button>
    <button klButton variant="solid" tone="primary">Continue</button>
  </div>`,
})
export class ExSpacer {}

@Component({
  selector: 'ex-center',
  imports: [KlCenter],
  template: `<div klCenter minHeight="8rem">In the middle, both ways.</div>`,
})
export class ExCenter {}

@Component({
  selector: 'ex-cluster',
  imports: [KlCluster, KlTag],
  template: `<div klCluster>
    @for (tag of tags; track tag) {
      <kl-tag>{{ tag }}</kl-tag>
    }
  </div>`,
})
export class ExCluster {
  tags = ['Hydraulics', 'Welding', 'Survey', 'Electrical', 'Paint', 'Rigging', 'Inspection'];
}

@Component({
  selector: 'ex-page',
  imports: [KlPage, KlButton, KlBox],
  template: `<kl-page
    heading="Vessels"
    description="Everything in service or under repair."
    width="full"
  >
    <ng-container klPageActions
      ><button klButton variant="solid" tone="primary">Add vessel</button></ng-container
    >
    <div klBox padding="5" surface="sunken">Page content</div>
  </kl-page>`,
})
export class ExPage {}

const NAV: KlNavItem[] = [
  { id: 'overview', label: 'Overview', icon: 'dashboard', active: true },
  { id: 'jobs', label: 'Jobs', icon: 'list', badge: 12 },
  { id: 'people', label: 'People', icon: 'users' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];
@Component({
  selector: 'ex-app-shell',
  imports: [KlAppShell, KlNavbar, KlSidebar, KlPage, KlButton],
  template: `<div style="block-size: 24rem">
    <kl-app-shell #shell framed mainId="demo-main" [forceNarrow]="narrow()">
      <kl-navbar
        klShellTop
        [menuButton]="shell.narrow()"
        [menuOpen]="shell.navOpen()"
        (menuToggle)="shell.toggleNav()"
        ><span klBrand>Drydock</span></kl-navbar
      >
      <kl-sidebar klShellNav [items]="nav()" collapsible (selected)="open($event)" />
      <kl-page [heading]="heading()" width="full">
        <button klButton (click)="narrow.set(!narrow())">
          {{ narrow() ? 'Show wide layout' : 'Show narrow layout' }}
        </button>
      </kl-page>
    </kl-app-shell>
  </div>`,
})
export class ExAppShell {
  narrow = signal(false);
  nav = signal(NAV);
  heading = signal('Overview');
  open(item: KlNavItem) {
    this.heading.set(item.label);
    this.nav.update((all) => all.map((x) => ({ ...x, active: x.id === item.id })));
  }
}

@Component({
  selector: 'ex-responsive',
  imports: [KlBadge],
  hostDirectives: [KlBreakpointState],
  template: `<p>
    This window is
    @if (screen.up('lg')) {
      <span klBadge="primary">wide</span>
    } @else if (screen.up('md')) {
      <span klBadge="info">medium</span>
    } @else {
      <span klBadge="warning">narrow</span>
    }
  </p>`,
})
export class ExResponsive {
  screen = inject(KlBreakpointState);
}

@Component({
  selector: 'ex-split-layout',
  imports: [KlSplitLayout, KlBox],
  template: `<kl-split-layout asideWidth="12rem">
    <div klAside klBox padding="4" surface="sunken">Filters</div>
    <div klBox padding="4" surface="sunken">Results. Below about 30rem the two stack.</div>
  </kl-split-layout>`,
})
export class ExSplitLayout {}

const CREW: KlListItem[] = [
  { id: 'a', title: 'Noor Haddad', detail: 'Welding lead' },
  { id: 'b', title: 'Ines Calvo', detail: 'Naval architect' },
  { id: 'c', title: 'Tomasz Wilk', detail: 'Rigging' },
];
@Component({
  selector: 'ex-master-detail',
  imports: [KlMasterDetail, KlList, KlDescriptionList],
  template: `<kl-master-detail [(detailOpen)]="open" masterLabel="Crew" backLabel="All crew">
    <kl-list
      klMaster
      selectable
      label="Crew"
      [items]="crew"
      [(selected)]="selected"
      (selectedChange)="open.set(true)"
    />
    <kl-description-list klDetail [items]="details()" />
  </kl-master-detail>`,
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
