import { Component, inject, signal } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';
import {
  PlAlert,
  PlButton,
  PlCluster,
  PlContextMenu,
  PlDescriptionList,
  PlDialog,
  PlDialogs,
  PlDrawer,
  PlField,
  PlInput,
  PlLoading,
  PlMenu,
  PlMenuItem,
  PlMenuTrigger,
  PlNotification,
  PlNotificationCenter,
  PlProgressSteps,
  PlSidePanel,
  PlStack,
  PlTaskStep,
  PlToasts,
} from '@plyra/ui';

@Component({
  selector: 'ex-alert',
  imports: [PlAlert, PlButton, PlStack],
  template: `<div plStack gap="3">
    <pl-alert tone="warning" heading="Gale warning for tonight"
      >Check mooring lines before 18:00.<button plAlertActions plButton size="sm">
        See forecast
      </button></pl-alert
    >
    <pl-alert tone="success" dismissible>Survey report sent.</pl-alert>
    <pl-alert tone="error">The crane log could not be saved.</pl-alert>
  </div>`,
})
export class ExAlert {}

@Component({
  selector: 'ex-toast',
  imports: [PlButton, PlCluster],
  template: `<div plCluster>
    <button plButton (click)="toasts.show({ message: 'Work order saved.', tone: 'success' })">
      Save
    </button>
    <button
      plButton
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
  toasts = inject(PlToasts);
}

@Component({
  selector: 'ex-snackbar',
  imports: [PlButton],
  template: `<button plButton (click)="archive()">Archive order</button>
    <p role="status">{{ archived() ? 'Archived' : 'Active' }}</p>`,
})
export class ExSnackbar {
  toasts = inject(PlToasts);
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
  imports: [PlButton, PlDialog, PlField, PlInput],
  template: `<button plButton (click)="open.set(true)">Assign crew</button>
    <pl-dialog
      heading="Assign crew"
      description="They will see this order on their next shift."
      [(open)]="open"
    >
      <pl-field label="Crew lead"><input plInput /></pl-field>
      <ng-container plDialogFooter>
        <button plButton (click)="open.set(false)">Cancel</button>
        <button plButton variant="solid" tone="primary" (click)="open.set(false)">Assign</button>
      </ng-container>
    </pl-dialog>`,
})
export class ExDialog {
  open = signal(false);
}

@Component({
  selector: 'ex-modal-body',
  imports: [PlButton],
  template: `<div class="pl-dialog-body" style="padding-block-start: 1.25rem">
    <h2 class="pl-dialog-title">Keyboard shortcuts</h2>
    <p>Ctrl+K opens the command palette.</p>
    <button plButton (click)="ref.close()">Close</button>
  </div>`,
})
export class ExModalBody {
  ref = inject(DialogRef);
}
@Component({
  selector: 'ex-modal',
  imports: [PlButton],
  template: `<button plButton (click)="show()">Show shortcuts</button>`,
})
export class ExModal {
  dialogs = inject(PlDialogs);
  show = () => this.dialogs.open(ExModalBody, { label: 'Keyboard shortcuts', size: 'sm' });
}

@Component({
  selector: 'ex-drawer',
  imports: [PlButton, PlDrawer, PlDescriptionList],
  template: `<button plButton (click)="open.set(true)">Open order</button>
    <pl-drawer heading="WO-1184" [(open)]="open"
      ><pl-description-list [items]="items" /><button
        plDialogFooter
        plButton
        (click)="open.set(false)"
      >
        Close
      </button></pl-drawer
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
  imports: [PlButton, PlSidePanel],
  template: `<div style="display: flex; block-size: 14rem">
    <div style="flex: 1; padding: 1rem">
      <button plButton (click)="open.set(!open())">Notes</button>
      <p>The page stays usable.</p>
    </div>
    <pl-side-panel heading="Notes" [(open)]="open"
      >Bring the spare anodes from Bay 3.</pl-side-panel
    >
  </div>`,
})
export class ExSidePanel {
  open = signal(true);
}

@Component({
  selector: 'ex-confirm',
  imports: [PlButton, PlCluster],
  template: `<div plCluster>
      <button plButton tone="danger" (click)="remove()">Delete vessel</button>
      <button plButton (click)="send()">Send invoice</button>
    </div>
    <p role="status">{{ result() }}</p>`,
})
export class ExConfirm {
  dialogs = inject(PlDialogs);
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
  tries = 0;
  async send() {
    const sent = await this.dialogs.confirm({
      title: 'Send invoice 2041?',
      message: 'The owner gets it by email.',
      confirmLabel: 'Send invoice',
      failure: 'The mail server did not answer. Try again.',
      // Fails the first time, to show both ends.
      action: () =>
        new Promise<void>((done, fail) =>
          setTimeout(() => (this.tries++ % 2 ? done() : fail()), 1200),
        ),
    });
    this.result.set(sent ? 'Sent' : 'Not sent');
  }
}

@Component({
  selector: 'ex-loading',
  imports: [PlLoading, PlCluster],
  template: `<div plCluster gap="5">
    <pl-loading label="Loading tides" showLabel /><pl-loading label="Loading" size="lg" />
  </div>`,
})
export class ExLoading {}

@Component({
  selector: 'ex-progress-steps',
  imports: [PlProgressSteps, PlButton, PlStack],
  template: `<div plStack>
    <pl-progress-steps label="Import" [steps]="steps()" />
    <div><button plButton size="sm" (click)="next()">Next step</button></div>
  </div>`,
})
export class ExProgressSteps {
  at = signal(1);
  labels = ['Upload the file', 'Check 1,204 rows', 'Create work orders'];
  steps = (): PlTaskStep[] =>
    this.labels.map((label, i) => ({
      label,
      state: i < this.at() ? 'done' : i === this.at() ? 'running' : 'waiting',
    }));
  next = () => this.at.update((at) => (at + 1) % 4);
}

const NOTES: PlNotification[] = [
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
  imports: [PlNotificationCenter],
  template: `<pl-notification-center [(items)]="items" />`,
})
export class ExNotificationCenter {
  items = signal(NOTES);
}

const CONTEXT: PlMenuItem[] = [
  { id: 'open', label: 'Open' },
  { id: 'copy', label: 'Copy link', icon: 'link' },
  { id: 'delete', label: 'Delete', icon: 'delete', danger: true, separator: true },
];
@Component({
  selector: 'ex-context-menu',
  imports: [PlMenu, PlContextMenu],
  template: `<pl-menu #menu [items]="items" (selected)="last.set($event.label)" />
    <button class="pl-button" [plContextMenuFor]="menu">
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
  imports: [PlMenu, PlMenuTrigger, PlButton],
  template: `<pl-menu
      #account
      label="Account"
      [items]="items"
      (selected)="last.set($event.label)"
    />
    <button plButton variant="ghost" [plMenuFor]="account">Noor Haddad</button>
    <p role="status">{{ last() }}</p>`,
})
export class ExDropdownMenu {
  items: PlMenuItem[] = [
    { id: 'profile', label: 'Your profile', icon: 'user' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
    { id: 'out', label: 'Sign out', icon: 'logout', separator: true },
  ];
  last = signal('Nothing chosen yet');
}
