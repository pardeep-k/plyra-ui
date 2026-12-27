import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  KlAlert,
  KlAsyncState,
  KlAuthLayout,
  KlBadge,
  KlBarChart,
  KlBulkActions,
  KlButton,
  KlCard,
  KlChartContainer,
  KlCluster,
  KlColumn,
  KlCrud,
  KlCrudForm,
  KlDashboardWidget,
  KlDescriptionList,
  KlDialogs,
  KlField,
  KlFileManager,
  KlFileNode,
  KlFilterBar,
  KlGrid,
  KlInput,
  KlLink,
  KlList,
  KlNotification,
  KlNotificationCenter,
  KlPage,
  KlPasswordField,
  KlProfile,
  KlProfileForm,
  KlRecoveryForm,
  KlRegisterForm,
  KlSettingsSection,
  KlSignInForm,
  KlSplitLayout,
  KlStack,
  KlStat,
  KlSwitch,
  KlTimeline,
  KlToasts,
  KlToggle,
  KlWizard,
  KlWizardStep,
  KlEmptyState,
  KlTab,
  KlTabs,
} from '@keel/ui';

@Component({
  selector: 'ex-authentication',
  imports: [KlAuthLayout, KlSignInForm, KlLink],
  template: `<div style="--kl-auth-height: auto">
    <kl-auth-layout heading="Sign in">
      <strong klBrand>Drydock</strong>
      <kl-sign-in-form [busy]="busy()" [error]="error()" (submitted)="signIn()"
        ><a klLink href="#recover">Forgot your password?</a></kl-sign-in-form
      >
      <span klAuthFooter>New here? <a klLink href="#register">Create an account</a></span>
    </kl-auth-layout>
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
  imports: [KlAuthLayout, KlRegisterForm, KlAlert],
  template: `<div style="--kl-auth-height: auto">
    <kl-auth-layout heading="Create your account">
      @if (name()) {
        <kl-alert tone="success" live
          >Welcome, {{ name() }}. Check your email to confirm it.</kl-alert
        >
      } @else {
        <kl-register-form (submitted)="name.set($event.name)" />
      }
    </kl-auth-layout>
  </div>`,
})
export class ExRegistration {
  name = signal('');
}

@Component({
  selector: 'ex-password-field',
  imports: [KlField, KlPasswordField],
  template: `<kl-field label="New password" hint="At least 12 characters"
    ><kl-password-field create [(value)]="password"
  /></kl-field>`,
})
export class ExPasswordField {
  password = signal('');
}

@Component({
  selector: 'ex-recovery',
  imports: [KlAuthLayout, KlRecoveryForm],
  template: `<div style="--kl-auth-height: auto">
    <kl-auth-layout heading="Reset your password"
      ><kl-recovery-form
        [step]="step()"
        (codeRequested)="step.set('code')"
        (submitted)="step.set('done')"
    /></kl-auth-layout>
  </div>`,
})
export class ExRecovery {
  step = signal<'email' | 'code' | 'done'>('email');
}

@Component({
  selector: 'ex-profile',
  imports: [KlProfileForm],
  template: `<kl-profile-form [profile]="profile()" [saving]="saving()" (saved)="save($event)" />`,
})
export class ExProfile {
  profile = signal<KlProfile>({
    name: 'Noor Haddad',
    email: 'noor@drydock.example',
    title: 'Welding lead',
  });
  saving = signal(false);
  toasts = inject(KlToasts);
  save(next: KlProfile) {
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
  imports: [KlSettingsSection, KlSwitch],
  template: `<kl-settings-section
    heading="Alerts"
    description="Choose what reaches your phone."
    [dirty]="now() !== was()"
    (saved)="was.set(now())"
    (discarded)="now.set(was())"
  >
    <kl-switch reverse [(value)]="now" hint="Wind above 25 knots">Gale warnings</kl-switch>
  </kl-settings-section>`,
})
export class ExSettings {
  was = signal(true);
  now = signal(false);
}

@Component({
  selector: 'ex-search-filter',
  imports: [KlFilterBar, KlInput, KlList, KlStack],
  template: `<div klStack gap="2">
    <kl-filter-bar
      searchLabel="Search parts"
      [(query)]="query"
      [count]="found().length"
      [active]="bay() ? [{ key: 'bay', label: 'Bay ' + bay() }] : []"
      (removed)="bay.set('')"
      (cleared)="bay.set('')"
    >
      <select
        klInput
        style="inline-size: auto"
        aria-label="Bay"
        [value]="bay()"
        (change)="bay.set($any($event.target).value)"
      >
        <option value="">Any bay</option>
        <option value="1">Bay 1</option>
        <option value="2">Bay 2</option>
      </select>
    </kl-filter-bar>
    <kl-list label="Parts" [items]="found()" />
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
  imports: [KlBulkActions, KlButton, KlStack],
  template: `<div klStack>
    <button klButton (click)="count.set(3)">Select three rows</button
    ><kl-bulk-actions [count]="count()" (cleared)="count.set(0)"
      ><button klButton size="sm">Assign</button
      ><button klButton size="sm" tone="danger">Delete</button></kl-bulk-actions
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
    KlWizard,
    KlWizardStep,
    KlField,
    KlInput,
    KlDescriptionList,
    KlAlert,
  ],
  template: `@if (done()) {
      <kl-alert tone="success" live>Dock booked for {{ form.value.vessel }}.</kl-alert>
    } @else {
      <kl-wizard label="Book a dock" finishLabel="Book dock" (finished)="done.set(true)">
        <ng-template klWizardStep="Vessel" [control]="form.controls.vessel"
          ><kl-field label="Vessel name"
            ><input klInput [formControl]="form.controls.vessel" /></kl-field
        ></ng-template>
        <ng-template klWizardStep="Notes" optional
          ><kl-field label="Notes for the yard" optional>
            <textarea klInput [formControl]="form.controls.notes"></textarea></kl-field
        ></ng-template>
        <ng-template klWizardStep="Review"
          ><kl-description-list
            [items]="[
              { term: 'Vessel', detail: form.value.vessel ?? '' },
              { term: 'Notes', detail: form.value.notes ?? '' },
            ]"
        /></ng-template>
      </kl-wizard>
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
  imports: [KlDashboardWidget, KlStat, KlGrid, KlStack, KlToggle, KlBarChart, KlChartContainer],
  template: `<div klStack>
    <kl-toggle
      label="Period"
      [options]="[
        { value: 'week', label: 'Week' },
        { value: 'month', label: 'Month' },
      ]"
      [(value)]="period"
    />
    <div klGrid minColumn="11rem">
      <kl-dashboard-widget heading="Docks"
        ><kl-stat label="In use" [value]="5" unit="of 6"
      /></kl-dashboard-widget>
      <kl-dashboard-widget heading="Hours"
        ><kl-stat label="Worked" [value]="period() === 'week' ? 412 : 1684"
      /></kl-dashboard-widget>
      <kl-dashboard-widget heading="Late orders"
        ><kl-stat label="Past due" [value]="2" change="1 fewer" direction="down" tone="success"
      /></kl-dashboard-widget>
    </div>
    <kl-dashboard-widget heading="Workload"
      ><kl-chart-container
        heading="Hours by day"
        categoryLabel="Day"
        [categories]="days"
        [series]="series"
        ><kl-bar-chart
          label="Hours by day"
          [height]="180"
          [categories]="days"
          [series]="series" /></kl-chart-container
    ></kl-dashboard-widget>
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
    KlPage,
    KlButton,
    KlBadge,
    KlTabs,
    KlTab,
    KlSplitLayout,
    KlDescriptionList,
    KlTimeline,
    KlCard,
  ],
  template: `<kl-page heading="WO-1184" description="Calypso, Dock 2" width="full">
    <ng-container klPageActions
      ><button klButton>Edit</button
      ><button klButton variant="solid" tone="primary">Complete</button></ng-container
    >
    <kl-split-layout side="end" asideWidth="14rem">
      <kl-card klAside heading="Details"
        ><kl-description-list
          layout="stacked"
          [items]="[
            { term: 'Hours', detail: '146' },
            { term: 'Lead', detail: 'Noor Haddad' },
          ]"
        /><span klBadge="primary">In dock</span></kl-card
      >
      <kl-tabs label="Order"
        ><kl-tab label="Scope">Blast, prime and recoat below the waterline.</kl-tab
        ><kl-tab label="Activity"
          ><kl-timeline
            [events]="[
              { title: 'Priming started', at: '9 March' },
              { title: 'Hauled out', at: '2 March' },
            ]" /></kl-tab
      ></kl-tabs>
    </kl-split-layout>
  </kl-page>`,
})
export class ExDetailPage {}

interface Vessel {
  id: string;
  name: string;
  length: number;
}
@Component({
  selector: 'ex-crud',
  imports: [ReactiveFormsModule, KlCrud, KlCrudForm, KlField, KlInput],
  template: `<kl-crud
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
    <ng-template klCrudForm
      ><form class="kl-form" [formGroup]="form">
        <kl-field label="Name"><input klInput formControlName="name" /></kl-field
        ><kl-field label="Length in metres"
          ><input klInput type="number" formControlName="length"
        /></kl-field></form
    ></ng-template>
  </kl-crud>`,
})
export class ExCrud {
  rows = signal<Vessel[]>(
    ['Aurelia', 'Brisa', 'Calypso', 'Dagny', 'Fulmar', 'Galene'].map((name, i) => ({
      id: String(i),
      name,
      length: 18 + i * 7,
    })),
  );
  columns: KlColumn<Vessel>[] = [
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
  imports: [KlNotificationCenter, KlButton, KlCluster],
  template: `<div klCluster>
    <kl-notification-center [(items)]="items" /><button klButton (click)="arrive()">
      Simulate a message
    </button>
  </div>`,
})
export class ExNotifications {
  toasts = inject(KlToasts);
  items = signal<KlNotification[]>([]);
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
  imports: [KlEmptyState, KlButton, KlGrid],
  template: `<div klGrid minColumn="15rem">
    <kl-empty-state heading="No vessels yet" message="Add the first one to start planning."
      ><button klButton variant="solid" tone="primary">Add vessel</button></kl-empty-state
    >
    <kl-empty-state icon="search" heading="No vessels match" message="Try fewer filters."
      ><button klButton>Clear filters</button></kl-empty-state
    >
  </div>`,
})
export class ExEmptyStates {}

@Component({
  selector: 'ex-error-states',
  imports: [KlAsyncState, KlList],
  template: `<kl-async-state
    [state]="state()"
    errorHeading="Tides could not be loaded"
    (retry)="retry()"
    ><kl-list label="Tides" [items]="[{ id: '1', title: 'High water 10:31' }]"
  /></kl-async-state>`,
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
  imports: [KlAsyncState, KlButton, KlStack, KlDescriptionList],
  template: `<div klStack>
    <button klButton (click)="load()">Reload</button
    ><kl-async-state [state]="state()" loadingText="Loading vessel"
      ><kl-description-list
        [items]="[
          { term: 'Vessel', detail: 'Calypso' },
          { term: 'Dock', detail: 'Dock 2' },
        ]"
    /></kl-async-state>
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
  imports: [KlButton, KlCluster],
  template: `<div klCluster>
      <button klButton (click)="archive()">Archive</button
      ><button klButton tone="danger" (click)="remove()">Delete</button>
    </div>
    <p role="status">{{ result() }}</p>`,
})
export class ExConfirmation {
  dialogs = inject(KlDialogs);
  toasts = inject(KlToasts);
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
  imports: [KlFileManager],
  template: `<kl-file-manager [root]="root()" accept=".pdf,image/*" (added)="add($event)" />`,
})
export class ExFileManagement {
  root = signal<KlFileNode>({
    id: 'root',
    name: 'Calypso',
    kind: 'folder',
    children: [
      { id: 'photos', name: 'Photos', kind: 'folder', children: [] },
      { id: 'cert', name: 'Certificate.pdf', kind: 'file', size: 310000 },
    ],
  });
  add({ folderId, files }: { folderId: string; files: File[] }) {
    const put = (node: KlFileNode): KlFileNode => ({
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
  imports: [ReactiveFormsModule, KlWizard, KlWizardStep, KlField, KlInput, KlAlert],
  template: `<kl-wizard label="Register a yard" finishLabel="Register" (finished)="sent.set(true)">
      <ng-template klWizardStep="Yard" description="Name and place" [control]="yard"
        ><form class="kl-form" [formGroup]="yard">
          <kl-field label="Yard name"><input klInput formControlName="name" /></kl-field
          ><kl-field label="Town"><input klInput formControlName="town" /></kl-field></form
      ></ng-template>
      <ng-template klWizardStep="Contact" [control]="contact"
        ><kl-field label="Email"><input klInput type="email" [formControl]="contact" /></kl-field
      ></ng-template>
    </kl-wizard>
    @if (sent()) {
      <kl-alert tone="success" live>{{ yard.value.name }} is registered.</kl-alert>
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
