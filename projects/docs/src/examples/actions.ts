import { Component, signal } from '@angular/core';
import {
  PlButton,
  PlButtonGroup,
  PlCluster,
  PlFab,
  PlIcon,
  PlIconButton,
  PlLink,
  PlMenuButton,
  PlMenuItem,
  PlSplitButton,
  PlToggleButton,
} from '@plyra/ui';

@Component({
  selector: 'ex-button',
  imports: [PlButton, PlIcon, PlCluster],
  template: `<div plCluster>
    <button
      plButton
      variant="solid"
      tone="primary"
      [loading]="saving()"
      [outcome]="saved() ? 'done' : null"
      (click)="save()"
    >
      {{ saved() ? 'Saved' : 'Save changes' }}
    </button>
    <button plButton><pl-icon name="download" />Export</button>
    <button plButton tone="danger">Delete</button>
  </div>`,
})
export class ExButton {
  saving = signal(false);
  saved = signal(false);
  save() {
    this.saving.set(true);
    setTimeout(() => {
      this.saving.set(false);
      this.saved.set(true);
      setTimeout(() => this.saved.set(false), 2000);
    }, 1500);
  }
}

@Component({
  selector: 'ex-icon-button',
  imports: [PlIconButton, PlCluster],
  template: `<div plCluster>
    <button plIconButton icon="edit" label="Edit row"></button>
    <button plIconButton icon="refresh" label="Refresh" variant="outline"></button>
  </div>`,
})
export class ExIconButton {}

@Component({
  selector: 'ex-button-group',
  imports: [PlButton, PlButtonGroup],
  template: `<div plButtonGroup="Zoom">
    <button plButton (click)="zoom.set(zoom() - 10)">Out</button>
    <button plButton (click)="zoom.set(100)">{{ zoom() }}%</button>
    <button plButton (click)="zoom.set(zoom() + 10)">In</button>
  </div>`,
})
export class ExButtonGroup {
  zoom = signal(100);
}

@Component({
  selector: 'ex-fab',
  imports: [PlFab, PlCluster],
  template: `<div plCluster>
    <button plFab icon="add" label="New job" position="inline"></button>
    <button plFab icon="add" label="New job" position="inline" extended></button>
  </div>`,
})
export class ExFab {}

const PUBLISH: PlMenuItem[] = [
  { id: 'schedule', label: 'Schedule for later', icon: 'clock' },
  { id: 'draft', label: 'Save as draft', icon: 'file' },
];
@Component({
  selector: 'ex-split-button',
  imports: [PlSplitButton],
  template: `<pl-split-button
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
  imports: [PlToggleButton, PlIcon],
  template: `<button plToggleButton [(pressed)]="starred"><pl-icon name="star" />Star</button>`,
})
export class ExToggleButton {
  starred = signal(false);
}

@Component({
  selector: 'ex-link',
  imports: [PlLink],
  template: `<p>Read the <a plLink href="#guide">survey guide</a> before you book a slip.</p>`,
})
export class ExLink {}

const ROW_ACTIONS: PlMenuItem[] = [
  { id: 'rename', label: 'Rename', icon: 'edit' },
  { id: 'copy', label: 'Make a copy', icon: 'copy' },
  { id: 'delete', label: 'Delete', icon: 'delete', danger: true, separator: true },
];
@Component({
  selector: 'ex-menu-button',
  imports: [PlMenuButton],
  template: `<pl-menu-button label="Actions" [items]="items" (selected)="last.set($event.label)" />
    <p role="status">{{ last() }}</p>`,
})
export class ExMenuButton {
  items = ROW_ACTIONS;
  last = signal('Nothing chosen yet');
}
