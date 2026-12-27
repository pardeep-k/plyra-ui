import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  PlAlert,
  PlAsyncState,
  PlAuthLayout,
  PlBadge,
  PlBarChart,
  PlBulkActions,
  PlButton,
  PlCard,
  PlChartContainer,
  PlCluster,
  PlColumn,
  PlCrud,
  PlCrudForm,
  PlDashboardWidget,
  PlDescriptionList,
  PlDialogs,
  PlField,
  PlFileManager,
  PlFileNode,
  PlFilterBar,
  PlGrid,
  PlInput,
  PlLink,
  PlList,
  PlNotification,
  PlNotificationCenter,
  PlPage,
  PlPasswordField,
  PlProfile,
  PlProfileForm,
  PlRecoveryForm,
  PlRegisterForm,
  PlSettingsSection,
  PlSignInForm,
  PlSplitLayout,
  PlStack,
  PlStat,
  PlSwitch,
  PlTimeline,
  PlToasts,
  PlToggle,
  PlWizard,
  PlWizardStep,
  PlEmptyState,
  PlTab,
  PlTabs,
} from '@plyra/ui';

@Component({
  selector: 'ex-authentication',
  imports: [PlAuthLayout, PlSignInForm, PlLink],
  template: `<div style="--pl-auth-height: auto">
    <pl-auth-layout heading="Sign in">
      <strong plBrand>Drydock</strong>
      <pl-sign-in-form [busy]="busy()" [error]="error()" (submitted)="signIn()"
        ><a plLink href="#recover">Forgot your password?</a></pl-sign-in-form
      >
      <span plAuthFooter>New here? <a plLink href="#register">Create an account</a></span>
    </pl-auth-layout>
  </div>`,
})
export class ExAuthentication {
  busy = signal(false);
  error = signal('');
  signIn() {
    this.busy.set(true);
    this.error.set('');
    setTimeout(() => {
      this.busy.set(false);
      this.error.set('Email or password is not right. Try again.');
    }, 800);
  }
}

@Component({
  selector: 'ex-registration',
  imports: [PlAuthLayout, PlRegisterForm, PlAlert],
  template: `<div style="--pl-auth-height: auto">
    <pl-auth-layout heading="Create your account">
      @if (name()) {
        <pl-alert tone="success" live
          >Welcome, {{ name() }}. Check your email to confirm it.</pl-alert
        >
      } @else {
        <pl-register-form (submitted)="name.set($event.name)" />
      }
    </pl-auth-layout>
  </div>`,
})
export class ExRegistration {
  name = signal('');
}

@Component({
  selector: 'ex-password-field',
  imports: [PlField, PlPasswordField],
  template: `<pl-field label="New password" hint="At least 12 characters"
    ><pl-password-field create [(value)]="password"
  /></pl-field>`,
})
export class ExPasswordField {
  password = signal('');
}

@Component({
  selector: 'ex-recovery',
  imports: [PlAuthLayout, PlRecoveryForm],
  template: `<div style="--pl-auth-height: auto">
    <pl-auth-layout heading="Reset your password"
      ><pl-recovery-form
        [step]="step()"
        (codeRequested)="step.set('code')"
        (submitted)="step.set('done')"
    /></pl-auth-layout>
  </div>`,
})
export class ExRecovery {
  step = signal<'email' | 'code' | 'done'>('email');
}

@Component({
  selector: 'ex-profile',
  imports: [PlProfileForm],
  template: `<pl-profile-form [profile]="profile()" [saving]="saving()" (saved)="save($event)" />`,
})
export class ExProfile {
  profile = signal<PlProfile>({
    name: 'Noor Haddad',
    email: 'noor@drydock.example',
    title: 'Welding lead',
  });
  saving = signal(false);
  toasts = inject(PlToasts);
  save(next: PlProfile) {
    this.saving.set(true);
    setTimeout(() => {
      this.profile.set(next);
      this.saving.set(false);
      this.toasts.show({ message: 'Profile saved.', tone: 'success' });
    }, 700);
  }
}

@Component({
  selector: 'ex-settings',
  imports: [PlSettingsSection, PlSwitch],
  template: `<pl-settings-section
    heading="Alerts"
    description="Choose what reaches your phone."
    [dirty]="now() !== was()"
    (saved)="was.set(now())"
    (discarded)="now.set(was())"
  >
    <pl-switch reverse [(value)]="now" hint="Wind above 25 knots">Gale warnings</pl-switch>
  </pl-settings-section>`,
})
export class ExSettings {
  was = signal(true);
  now = signal(false);
}

@Component({
  selector: 'ex-search-filter',
  imports: [PlFilterBar, PlInput, PlList, PlStack],
  template: `<div plStack gap="2">
    <pl-filter-bar
      searchLabel="Search parts"
      [(query)]="query"
      [count]="found().length"
      [active]="bay() ? [{ key: 'bay', label: 'Bay ' + bay() }] : []"
      (removed)="bay.set('')"
      (cleared)="bay.set('')"
    >
      <select
        plInput
        style="inline-size: auto"
        aria-label="Bay"
        [value]="bay()"
        (change)="bay.set($any($event.target).value)"
      >
        <option value="">Any bay</option>
        <option value="1">Bay 1</option>
        <option value="2">Bay 2</option>
      </select>
    </pl-filter-bar>
    <pl-list label="Parts" [items]="found()" />
  </div>`,
})
export class ExSearchFilter {
  query = signal('');
  bay = signal('');
  parts = [
    { id: '1', title: 'Zinc anode', detail: 'Bay 1' },
    { id: '2', title: 'Cutless bearing', detail: 'Bay 2' },
    { id: '3', title: 'Shaft seal', detail: 'Bay 2' },
  ];
  found = () =>
    this.parts.filter(
      (p) =>
        p.title.toLowerCase().includes(this.query().toLowerCase()) &&
        (!this.bay() || p.detail === 'Bay ' + this.bay()),
    );
}

@Component({
  selector: 'ex-bulk-actions',
  imports: [PlBulkActions, PlButton, PlStack],
  template: `<div plStack>
    <button plButton (click)="count.set(3)">Select three rows</button
    ><pl-bulk-actions [count]="count()" (cleared)="count.set(0)"
      ><button plButton size="sm">Assign</button
      ><button plButton size="sm" tone="danger">Delete</button></pl-bulk-actions
    >
  </div>`,
})
export class ExBulkActions {
  count = signal(2);
}

@Component({
  selector: 'ex-wizard',
  imports: [
    ReactiveFormsModule,
    PlWizard,
    PlWizardStep,
    PlField,
    PlInput,
    PlDescriptionList,
    PlAlert,
  ],
  template: `@if (done()) {
      <pl-alert tone="success" live>Dock booked for {{ form.value.vessel }}.</pl-alert>
    } @else {
      <pl-wizard label="Book a dock" finishLabel="Book dock" (finished)="done.set(true)">
        <ng-template plWizardStep="Vessel" [control]="form.controls.vessel"
          ><pl-field label="Vessel name"
            ><input plInput [formControl]="form.controls.vessel" /></pl-field
        ></ng-template>
        <ng-template plWizardStep="Notes" optional
          ><pl-field label="Notes for the yard" optional>
            <textarea plInput [formControl]="form.controls.notes"></textarea></pl-field
        ></ng-template>
        <ng-template plWizardStep="Review"
          ><pl-description-list
            [items]="[
              { term: 'Vessel', detail: form.value.vessel ?? '' },
              { term: 'Notes', detail: form.value.notes ?? '' },
            ]"
        /></ng-template>
      </pl-wizard>
    }`,
})
export class ExWizard {
  done = signal(false);
  form = new FormGroup({
    vessel: new FormControl('', Validators.required),
    notes: new FormControl(''),
  });
}

@Component({
  selector: 'ex-dashboard',
  imports: [PlDashboardWidget, PlStat, PlGrid, PlStack, PlToggle, PlBarChart, PlChartContainer],
  template: `<div plStack>
    <pl-toggle
      label="Period"
      [options]="[
        { value: 'week', label: 'Week' },
        { value: 'month', label: 'Month' },
      ]"
      [(value)]="period"
    />
    <div plGrid minColumn="11rem">
      <pl-dashboard-widget heading="Docks"
        ><pl-stat label="In use" [value]="5" unit="of 6"
      /></pl-dashboard-widget>
      <pl-dashboard-widget heading="Hours"
        ><pl-stat label="Worked" [value]="period() === 'week' ? 412 : 1684"
      /></pl-dashboard-widget>
      <pl-dashboard-widget heading="Late orders"
        ><pl-stat label="Past due" [value]="2" change="1 fewer" direction="down" tone="success"
      /></pl-dashboard-widget>
    </div>
    <pl-dashboard-widget heading="Workload"
      ><pl-chart-container
        heading="Hours by day"
        categoryLabel="Day"
        [categories]="days"
        [series]="series"
        ><pl-bar-chart
          label="Hours by day"
          [height]="180"
          [categories]="days"
          [series]="series" /></pl-chart-container
    ></pl-dashboard-widget>
  </div>`,
})
export class ExDashboard {
  period = signal<string | null>('week');
  days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  series = [{ name: 'Hours', values: [82, 91, 77, 95, 67] }];
}

@Component({
  selector: 'ex-detail-page',
  imports: [
    PlPage,
    PlButton,
    PlBadge,
    PlTabs,
    PlTab,
    PlSplitLayout,
    PlDescriptionList,
    PlTimeline,
    PlCard,
  ],
  template: `<pl-page heading="WO-1184" description="Calypso, Dock 2" width="full">
    <ng-container plPageActions
      ><button plButton>Edit</button
      ><button plButton variant="solid" tone="primary">Complete</button></ng-container
    >
    <pl-split-layout side="end" asideWidth="14rem">
      <pl-card plAside heading="Details"
        ><pl-description-list
          layout="stacked"
          [items]="[
            { term: 'Hours', detail: '146' },
            { term: 'Lead', detail: 'Noor Haddad' },
          ]"
        /><span plBadge="primary">In dock</span></pl-card
      >
      <pl-tabs label="Order"
        ><pl-tab label="Scope">Blast, prime and recoat below the waterline.</pl-tab
        ><pl-tab label="Activity"
          ><pl-timeline
            [events]="[
              { title: 'Priming started', at: '9 March' },
              { title: 'Hauled out', at: '2 March' },
            ]" /></pl-tab
      ></pl-tabs>
    </pl-split-layout>
  </pl-page>`,
})
export class ExDetailPage {}

interface Vessel {
  id: string;
  name: string;
  length: number;
}
@Component({
  selector: 'ex-crud',
  imports: [ReactiveFormsModule, PlCrud, PlCrudForm, PlField, PlInput],
  template: `<pl-crud
    noun="vessel"
    plural="vessels"
    [rows]="rows()"
    [columns]="columns"
    [rowId]="id"
    [rowName]="name"
    [pageSize]="5"
    [(open)]="open"
    (editStarted)="start($event)"
    (saved)="save($event)"
    (deleted)="remove($event)"
  >
    <ng-template plCrudForm
      ><form class="pl-form" [formGroup]="form">
        <pl-field label="Name"><input plInput formControlName="name" /></pl-field
        ><pl-field label="Length in metres"
          ><input plInput type="number" formControlName="length"
        /></pl-field></form
    ></ng-template>
  </pl-crud>`,
})
export class ExCrud {
  rows = signal<Vessel[]>(
    ['Aurelia', 'Brisa', 'Calypso', 'Dagny', 'Fulmar', 'Galene'].map((name, i) => ({
      id: String(i),
      name,
      length: 18 + i * 7,
    })),
  );
  columns: PlColumn<Vessel>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'length', header: 'Length', align: 'end', sortable: true },
  ];
  open = signal(false);
  form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: Validators.required }),
    length: new FormControl(0, { nonNullable: true, validators: Validators.min(1) }),
  });
  id = (row: Vessel) => row.id;
  name = (row: Vessel) => row.name;
  start(row: Vessel | null) {
    this.form.reset(row ?? { name: '', length: 0 });
  }
  save(row: Vessel | null) {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    this.rows.update((rows) =>
      row
        ? rows.map((r) => (r.id === row.id ? { ...r, ...value } : r))
        : [...rows, { id: String(Date.now()), ...value }],
    );
    this.open.set(false);
  }
  remove(gone: Vessel[]) {
    this.rows.update((rows) => rows.filter((row) => !gone.includes(row)));
  }
}

@Component({
  selector: 'ex-notifications',
  imports: [PlNotificationCenter, PlButton, PlCluster],
  template: `<div plCluster>
    <pl-notification-center [(items)]="items" /><button plButton (click)="arrive()">
      Simulate a message
    </button>
  </div>`,
})
export class ExNotifications {
  toasts = inject(PlToasts);
  items = signal<PlNotification[]>([]);
  arrive() {
    this.items.update((all) => [
      { id: String(all.length), title: 'Dock 2 is free', at: new Date(), tone: 'success' },
      ...all,
    ]);
    this.toasts.show({ message: 'Dock 2 is free', tone: 'success' });
  }
}

@Component({
  selector: 'ex-empty-states',
  imports: [PlEmptyState, PlButton, PlGrid],
  template: `<div plGrid minColumn="15rem">
    <pl-empty-state heading="No vessels yet" message="Add the first one to start planning."
      ><button plButton variant="solid" tone="primary">Add vessel</button></pl-empty-state
    >
    <pl-empty-state icon="search" heading="No vessels match" message="Try fewer filters."
      ><button plButton>Clear filters</button></pl-empty-state
    >
  </div>`,
})
export class ExEmptyStates {}

@Component({
  selector: 'ex-error-states',
  imports: [PlAsyncState, PlList],
  template: `<pl-async-state
    [state]="state()"
    errorHeading="Tides could not be loaded"
    (retry)="retry()"
    ><pl-list label="Tides" [items]="[{ id: '1', title: 'High water 10:31' }]"
  /></pl-async-state>`,
})
export class ExErrorStates {
  state = signal<'error' | 'loading' | 'ready'>('error');
  retry() {
    this.state.set('loading');
    setTimeout(() => this.state.set('ready'), 900);
  }
}

@Component({
  selector: 'ex-loading-states',
  imports: [PlAsyncState, PlButton, PlStack, PlDescriptionList],
  template: `<div plStack>
    <button plButton (click)="load()">Reload</button
    ><pl-async-state [state]="state()" loadingText="Loading vessel"
      ><pl-description-list
        [items]="[
          { term: 'Vessel', detail: 'Calypso' },
          { term: 'Dock', detail: 'Dock 2' },
        ]"
    /></pl-async-state>
  </div>`,
})
export class ExLoadingStates {
  state = signal<'loading' | 'ready'>('loading');
  load() {
    this.state.set('loading');
    setTimeout(() => this.state.set('ready'), 1200);
  }
}

@Component({
  selector: 'ex-confirmation',
  imports: [PlButton, PlCluster],
  template: `<div plCluster>
      <button plButton (click)="archive()">Archive</button
      ><button plButton tone="danger" (click)="remove()">Delete</button>
    </div>
    <p role="status">{{ result() }}</p>`,
})
export class ExConfirmation {
  dialogs = inject(PlDialogs);
  toasts = inject(PlToasts);
  result = signal('');
  archive() {
    this.result.set('Archived');
    this.toasts.snackbar({
      message: 'Order archived',
      action: { label: 'Undo', run: () => this.result.set('Restored') },
    });
  }
  async remove() {
    const sure = await this.dialogs.confirm({
      title: 'Delete this order?',
      message: 'Its photos are deleted too. This cannot be undone.',
      confirmLabel: 'Delete order',
      cancelLabel: 'Keep order',
      tone: 'danger',
    });
    this.result.set(sure ? 'Deleted' : 'Kept');
  }
}

@Component({
  selector: 'ex-file-management',
  imports: [PlFileManager],
  template: `<pl-file-manager [root]="root()" accept=".pdf,image/*" (added)="add($event)" />`,
})
export class ExFileManagement {
  root = signal<PlFileNode>({
    id: 'root',
    name: 'Calypso',
    kind: 'folder',
    children: [
      { id: 'photos', name: 'Photos', kind: 'folder', children: [] },
      { id: 'cert', name: 'Certificate.pdf', kind: 'file', size: 310000 },
    ],
  });
  add({ folderId, files }: { folderId: string; files: File[] }) {
    const put = (node: PlFileNode): PlFileNode => ({
      ...node,
      children: node.children && [
        ...node.children.map(put),
        ...(node.id === folderId
          ? files.map((f) => ({
              id: f.name + f.lastModified,
              name: f.name,
              kind: 'file' as const,
              size: f.size,
              modified: new Date(),
            }))
          : []),
      ],
    });
    this.root.update(put);
  }
}

@Component({
  selector: 'ex-multi-step',
  imports: [ReactiveFormsModule, PlWizard, PlWizardStep, PlField, PlInput, PlAlert],
  template: `<pl-wizard label="Register a yard" finishLabel="Register" (finished)="sent.set(true)">
      <ng-template plWizardStep="Yard" description="Name and place" [control]="yard"
        ><form class="pl-form" [formGroup]="yard">
          <pl-field label="Yard name"><input plInput formControlName="name" /></pl-field
          ><pl-field label="Town"><input plInput formControlName="town" /></pl-field></form
      ></ng-template>
      <ng-template plWizardStep="Contact" [control]="contact"
        ><pl-field label="Email"><input plInput type="email" [formControl]="contact" /></pl-field
      ></ng-template>
    </pl-wizard>
    @if (sent()) {
      <pl-alert tone="success" live>{{ yard.value.name }} is registered.</pl-alert>
    }`,
})
export class ExMultiStep {
  sent = signal(false);
  yard = new FormGroup({
    name: new FormControl('', Validators.required),
    town: new FormControl('', Validators.required),
  });
  contact = new FormControl('', [Validators.required, Validators.email]);
}
