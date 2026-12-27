import { Component, signal } from '@angular/core';
import {
  KlButton,
  KlButtonGroup,
  KlCluster,
  KlFab,
  KlIcon,
  KlIconButton,
  KlLink,
  KlMenuButton,
  KlMenuItem,
  KlSplitButton,
  KlToggleButton,
} from '@keel/ui';

@Component({
  selector: 'ex-button',
  imports: [KlButton, KlIcon, KlCluster],
  template: `<div klCluster>
    <button klButton variant="solid" tone="primary" [loading]="saving()" (click)="save()">
      Save changes
    </button>
    <button klButton><kl-icon name="download" />Export</button>
    <button klButton tone="danger">Delete</button>
  </div>`,
})
export class ExButton {
  saving = signal(false);
  save() {
    this.saving.set(true);
    setTimeout(() => this.saving.set(false), 1500);
  }
}

@Component({
  selector: 'ex-icon-button',
  imports: [KlIconButton, KlCluster],
  template: `<div klCluster>
    <button klIconButton icon="edit" label="Edit row"></button>
    <button klIconButton icon="refresh" label="Refresh" variant="outline"></button>
  </div>`,
})
export class ExIconButton {}

@Component({
  selector: 'ex-button-group',
  imports: [KlButton, KlButtonGroup],
  template: `<div klButtonGroup="Zoom">
    <button klButton (click)="zoom.set(zoom() - 10)">Out</button>
    <button klButton (click)="zoom.set(100)">{{ zoom() }}%</button>
    <button klButton (click)="zoom.set(zoom() + 10)">In</button>
  </div>`,
})
export class ExButtonGroup {
  zoom = signal(100);
}

@Component({
  selector: 'ex-fab',
  imports: [KlFab, KlCluster],
  template: `<div klCluster>
    <button klFab icon="add" label="New job" position="inline"></button>
    <button klFab icon="add" label="New job" position="inline" extended></button>
  </div>`,
})
export class ExFab {}

const PUBLISH: KlMenuItem[] = [
  { id: 'schedule', label: 'Schedule for later', icon: 'clock' },
  { id: 'draft', label: 'Save as draft', icon: 'file' },
];
@Component({
  selector: 'ex-split-button',
  imports: [KlSplitButton],
  template: `<kl-split-button
      label="Publish"
      menuLabel="More ways to publish"
      [items]="items"
      (action)="last.set('Published')"
      (selected)="last.set($event.label)"
    />
    <p role="status">{{ last() }}</p>`,
})
export class ExSplitButton {
  items = PUBLISH;
  last = signal('Nothing chosen yet');
}

@Component({
  selector: 'ex-toggle-button',
  imports: [KlToggleButton, KlIcon],
  template: `<button klToggleButton [(pressed)]="starred"><kl-icon name="star" />Star</button>`,
})
export class ExToggleButton {
  starred = signal(false);
}

@Component({
  selector: 'ex-link',
  imports: [KlLink],
  template: `<p>Read the <a klLink href="#guide">survey guide</a> before you book a slip.</p>`,
})
export class ExLink {}

const ROW_ACTIONS: KlMenuItem[] = [
  { id: 'rename', label: 'Rename', icon: 'edit' },
  { id: 'copy', label: 'Make a copy', icon: 'copy' },
  { id: 'delete', label: 'Delete', icon: 'delete', danger: true, separator: true },
];
@Component({
  selector: 'ex-menu-button',
  imports: [KlMenuButton],
  template: `<kl-menu-button label="Actions" [items]="items" (selected)="last.set($event.label)" />
    <p role="status">{{ last() }}</p>`,
})
export class ExMenuButton {
  items = ROW_ACTIONS;
  last = signal('Nothing chosen yet');
}
