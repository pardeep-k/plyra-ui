import { Component, inject, signal } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';
import {
  KlAlert,
  KlButton,
  KlCluster,
  KlContextMenu,
  KlDescriptionList,
  KlDialog,
  KlDialogs,
  KlDrawer,
  KlField,
  KlInput,
  KlLoading,
  KlMenu,
  KlMenuItem,
  KlMenuTrigger,
  KlNotification,
  KlNotificationCenter,
  KlProgressSteps,
  KlSidePanel,
  KlStack,
  KlTaskStep,
  KlToasts,
} from '@keel/ui';

@Component({
  selector: 'ex-alert',
  imports: [KlAlert, KlButton, KlStack],
  template: `<div klStack gap="3">
    <kl-alert tone="warning" heading="Gale warning for tonight"
      >Check mooring lines before 18:00.<button klAlertActions klButton size="sm">
        See forecast
      </button></kl-alert
    >
    <kl-alert tone="success" dismissible>Survey report sent.</kl-alert>
    <kl-alert tone="error">The crane log could not be saved.</kl-alert>
  </div>`,
})
export class ExAlert {}

@Component({
  selector: 'ex-toast',
  imports: [KlButton, KlCluster],
  template: `<div klCluster>
    <button klButton (click)="toasts.show({ message: 'Work order saved.', tone: 'success' })">
      Save
    </button>
    <button
      klButton
      (click)="
        toasts.show({
          heading: 'Upload failed',
          message: 'The file is larger than 5 MB.',
          tone: 'error',
        })
      "
    >
      Upload
    </button>
  </div>`,
})
export class ExToast {
  toasts = inject(KlToasts);
}

@Component({
  selector: 'ex-snackbar',
  imports: [KlButton],
  template: `<button klButton (click)="archive()">Archive order</button>
    <p role="status">{{ archived() ? 'Archived' : 'Active' }}</p>`,
})
export class ExSnackbar {
  toasts = inject(KlToasts);
  archived = signal(false);
  archive() {
    this.archived.set(true);
    this.toasts.snackbar({
      message: 'Order archived',
      action: { label: 'Undo', run: () => this.archived.set(false) },
    });
  }
}

@Component({
  selector: 'ex-dialog',
  imports: [KlButton, KlDialog, KlField, KlInput],
  template: `<button klButton (click)="open.set(true)">Assign crew</button>
    <kl-dialog
      heading="Assign crew"
      description="They will see this order on their next shift."
      [(open)]="open"
    >
      <kl-field label="Crew lead"><input klInput /></kl-field>
      <ng-container klDialogFooter>
        <button klButton (click)="open.set(false)">Cancel</button>
        <button klButton variant="solid" tone="primary" (click)="open.set(false)">Assign</button>
      </ng-container>
    </kl-dialog>`,
})
export class ExDialog {
  open = signal(false);
}

@Component({
  selector: 'ex-modal-body',
  imports: [KlButton],
  template: `<div class="kl-dialog-body" style="padding-block-start: 1.25rem">
    <h2 class="kl-dialog-title">Keyboard shortcuts</h2>
    <p>Ctrl+K opens the command palette.</p>
    <button klButton (click)="ref.close()">Close</button>
  </div>`,
})
export class ExModalBody {
  ref = inject(DialogRef);
}
@Component({
  selector: 'ex-modal',
  imports: [KlButton],
  template: `<button klButton (click)="show()">Show shortcuts</button>`,
})
export class ExModal {
  dialogs = inject(KlDialogs);
  show = () => this.dialogs.open(ExModalBody, { label: 'Keyboard shortcuts', size: 'sm' });
}

@Component({
  selector: 'ex-drawer',
  imports: [KlButton, KlDrawer, KlDescriptionList],
  template: `<button klButton (click)="open.set(true)">Open order</button>
    <kl-drawer heading="WO-1184" [(open)]="open"
      ><kl-description-list [items]="items" /><button
        klDialogFooter
        klButton
        (click)="open.set(false)"
      >
        Close
      </button></kl-drawer
    >`,
})
export class ExDrawer {
  open = signal(false);
  items = [
    { term: 'Vessel', detail: 'Calypso' },
    { term: 'Dock', detail: 'Dock 2' },
    { term: 'Hours', detail: '146' },
  ];
}

@Component({
  selector: 'ex-side-panel',
  imports: [KlButton, KlSidePanel],
  template: `<div style="display: flex; block-size: 14rem">
    <div style="flex: 1; padding: 1rem">
      <button klButton (click)="open.set(!open())">Notes</button>
      <p>The page stays usable.</p>
    </div>
    <kl-side-panel heading="Notes" [(open)]="open"
      >Bring the spare anodes from Bay 3.</kl-side-panel
    >
  </div>`,
})
export class ExSidePanel {
  open = signal(true);
}

@Component({
  selector: 'ex-confirm',
  imports: [KlButton],
  template: `<button klButton tone="danger" (click)="remove()">Delete vessel</button>
    <p role="status">{{ result() }}</p>`,
})
export class ExConfirm {
  dialogs = inject(KlDialogs);
  result = signal('');
  async remove() {
    const sure = await this.dialogs.confirm({
      title: 'Delete Calypso?',
      message: 'Its 12 work orders are deleted too. This cannot be undone.',
      confirmLabel: 'Delete vessel',
      tone: 'danger',
      typeToConfirm: 'Calypso',
    });
    this.result.set(sure ? 'Deleted' : 'Kept');
  }
}

@Component({
  selector: 'ex-loading',
  imports: [KlLoading, KlCluster],
  template: `<div klCluster gap="5">
    <kl-loading label="Loading tides" showLabel /><kl-loading label="Loading" size="lg" />
  </div>`,
})
export class ExLoading {}

@Component({
  selector: 'ex-progress-steps',
  imports: [KlProgressSteps, KlButton, KlStack],
  template: `<div klStack>
    <kl-progress-steps label="Import" [steps]="steps()" />
    <div><button klButton size="sm" (click)="next()">Next step</button></div>
  </div>`,
})
export class ExProgressSteps {
  at = signal(1);
  labels = ['Upload the file', 'Check 1,204 rows', 'Create work orders'];
  steps = (): KlTaskStep[] =>
    this.labels.map((label, i) => ({
      label,
      state: i < this.at() ? 'done' : i === this.at() ? 'running' : 'waiting',
    }));
  next = () => this.at.update((at) => (at + 1) % 4);
}

const NOTES: KlNotification[] = [
  {
    id: '1',
    title: 'Dock 2 is free',
    body: 'Calypso launched at 10:20.',
    at: '2026-03-14T10:24:00',
    tone: 'success',
  },
  { id: '2', title: 'Crane inspection due', at: '2026-03-13T08:00:00', tone: 'warning' },
  { id: '3', title: 'Ines commented on WO-1184', at: '2026-03-12T16:41:00', read: true },
];
@Component({
  selector: 'ex-notification-center',
  imports: [KlNotificationCenter],
  template: `<kl-notification-center [(items)]="items" />`,
})
export class ExNotificationCenter {
  items = signal(NOTES);
}

const CONTEXT: KlMenuItem[] = [
  { id: 'open', label: 'Open' },
  { id: 'copy', label: 'Copy link', icon: 'link' },
  { id: 'delete', label: 'Delete', icon: 'delete', danger: true, separator: true },
];
@Component({
  selector: 'ex-context-menu',
  imports: [KlMenu, KlContextMenu],
  template: `<kl-menu #menu [items]="items" (selected)="last.set($event.label)" />
    <button class="kl-button" [klContextMenuFor]="menu">
      Right-click here, or press Shift+F10
    </button>
    <p role="status">{{ last() }}</p>`,
})
export class ExContextMenu {
  items = CONTEXT;
  last = signal('Nothing chosen yet');
}

@Component({
  selector: 'ex-dropdown-menu',
  imports: [KlMenu, KlMenuTrigger, KlButton],
  template: `<kl-menu
      #account
      label="Account"
      [items]="items"
      (selected)="last.set($event.label)"
    />
    <button klButton variant="ghost" [klMenuFor]="account">Noor Haddad</button>
    <p role="status">{{ last() }}</p>`,
})
export class ExDropdownMenu {
  items: KlMenuItem[] = [
    { id: 'profile', label: 'Your profile', icon: 'user' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
    { id: 'out', label: 'Sign out', icon: 'logout', separator: true },
  ];
  last = signal('Nothing chosen yet');
}
