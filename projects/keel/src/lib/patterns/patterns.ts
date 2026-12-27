import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  effect,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { KlButton, KlIconButton } from '../actions/actions';
import { KlAnnouncer, klId } from '../core/a11y';
import { KlIconName } from '../core/icons';
import { KlAvatar, KlChip, KlEmptyState, KlSkeleton } from '../data/display';
import { KlCell, KlColumn, KlDataGrid } from '../data/grid';
import { KlFileExplorer, KlFileNode } from '../advanced/workspace';
import { KlField, KlInput } from '../forms/field';
import { KlFileUpload } from '../forms/file-upload';
import { KlSearchField } from '../forms/choices';
import { KlStep, KlStepper } from '../navigation/navigation';
import { KlDialogs, KlDrawer } from '../overlays/dialog';

/** Loading, empty, error and ready in one place, so no state is forgotten. */
@Component({
  selector: 'kl-async-state',
  imports: [KlSkeleton, KlEmptyState, KlButton],
  template: `@switch (state()) {
    @case ('loading') {
      <div role="status">
        <span class="kl-visually-hidden">{{ loadingText() }}</span
        ><kl-skeleton [lines]="4" height="1.25rem" />
      </div>
    }
    @case ('error') {
      <kl-empty-state
        icon="error"
        role="alert"
        [heading]="errorHeading()"
        [message]="errorMessage()"
        ><button type="button" klButton (click)="retry.emit()">Try again</button></kl-empty-state
      >
    }
    @case ('empty') {
      <kl-empty-state [icon]="emptyIcon()" [heading]="emptyHeading()" [message]="emptyMessage()"
        ><ng-content select="[klEmptyAction]"
      /></kl-empty-state>
    }
    @default {
      <ng-content />
    }
  }`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlAsyncState {
  readonly state = input.required<'loading' | 'error' | 'empty' | 'ready'>();
  readonly loadingText = input('Loading');
  readonly errorHeading = input('This could not be loaded');
  readonly errorMessage = input('Check your connection and try again.');
  readonly emptyHeading = input('Nothing here yet');
  readonly emptyMessage = input('');
  readonly emptyIcon = input<KlIconName>('folder');
  readonly retry = output<void>();
}

export interface KlActiveFilter {
  key: string;
  label: string;
}
/** Search, filter controls, the filters in use and the number of results. */
@Component({
  selector: 'kl-filter-bar',
  imports: [KlSearchField, KlChip, KlButton],
  template: `<div class="kl-filter-bar">
    <div class="kl-filter-controls">
      <kl-search-field
        [label]="searchLabel()"
        [placeholder]="searchLabel()"
        [(value)]="query"
      /><ng-content />
    </div>
    <div class="kl-filter-summary">
      <p role="status">{{ count() === 1 ? '1 result' : count() + ' results' }}</p>
      @for (filter of active(); track filter.key) {
        <kl-chip size="sm" removable [label]="filter.label" (removed)="removed.emit(filter.key)" />
      }
      @if (active().length) {
        <button type="button" klButton variant="ghost" size="sm" (click)="cleared.emit()">
          Clear filters
        </button>
      }
    </div>
  </div>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlFilterBar {
  readonly query = model('');
  readonly searchLabel = input('Search');
  readonly count = input.required<number>();
  readonly active = input<KlActiveFilter[]>([]);
  readonly removed = output<string>();
  readonly cleared = output<void>();
}

/** Actions for the selected rows. Appears once something is selected. */
@Component({
  selector: 'kl-bulk-actions',
  imports: [KlButton],
  template: `<span class="kl-visually-hidden" role="status">{{
      count() ? count() + ' selected' : ''
    }}</span>
    @if (count()) {
      <div class="kl-bulk" role="toolbar" aria-label="Actions for selected items">
        <strong>{{ count() }} selected</strong><ng-content /><button
          type="button"
          klButton
          variant="ghost"
          size="sm"
          (click)="cleared.emit()"
        >
          Clear selection
        </button>
      </div>
    }`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlBulkActions {
  readonly count = input.required<number>();
  readonly cleared = output<void>();
}

/** One step of `kl-wizard`: `<ng-template klWizardStep="Details" [control]="form.controls.details">`. */
@Directive({ selector: 'ng-template[klWizardStep]' })
export class KlWizardStep {
  readonly label = input.required<string>({ alias: 'klWizardStep' });
  readonly description = input<string>();
  readonly optional = input(false, { transform: booleanAttribute });
  /** The form part this step fills in. Next is refused until it is valid. */
  readonly control = input<AbstractControl>();
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}
/** A long task split into steps, with validation at each one. */
@Component({
  selector: 'kl-wizard',
  imports: [KlStepper, KlButton, NgTemplateOutlet],
  template: `<div class="kl-wizard">
    <kl-stepper [steps]="steps()" [index]="index()" (indexChange)="go($event)" [label]="label()" />
    <section
      class="kl-wizard-body"
      tabindex="-1"
      [id]="id"
      [attr.aria-label]="
        'Step ' + (index() + 1) + ' of ' + parts().length + ': ' + current()?.label()
      "
    >
      @if (current(); as step) {
        <ng-container [ngTemplateOutlet]="step.template" />
      }
    </section>
    <footer class="kl-form-footer">
      <button type="button" klButton variant="ghost" (click)="cancelled.emit()">Cancel</button
      ><span class="kl-spacer"></span>
      @if (index()) {
        <button type="button" klButton (click)="go(index() - 1)">Back</button>
      }
      <button
        type="button"
        klButton
        variant="solid"
        tone="primary"
        [loading]="busy()"
        (click)="next()"
      >
        {{ last() ? finishLabel() : 'Continue' }}
      </button>
    </footer>
  </div>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlWizard {
  readonly index = model(0);
  readonly label = input('Progress');
  readonly finishLabel = input('Finish');
  readonly busy = input(false, { transform: booleanAttribute });
  readonly finished = output<void>();
  readonly cancelled = output<void>();
  protected readonly id = klId('kl-wizard');
  protected readonly parts = contentChildren(KlWizardStep);
  protected readonly failed = signal<number | null>(null);
  protected readonly current = computed<KlWizardStep | undefined>(() => this.parts()[this.index()]);
  protected readonly last = computed(() => this.index() === this.parts().length - 1);
  protected readonly steps = computed<KlStep[]>(() =>
    this.parts().map((step, i) => ({
      label: step.label(),
      description: step.description(),
      optional: step.optional(),
      error: this.failed() === i,
    })),
  );
  protected next(): void {
    const control = this.current()?.control();
    control?.markAllAsTouched();
    if (control && !control.valid) {
      this.failed.set(this.index());
      setTimeout(() =>
        document
          .getElementById(this.id)
          ?.querySelector<HTMLElement>(
            '[aria-invalid="true"], .ng-invalid:not(form):not([formGroupName])',
          )
          ?.focus(),
      );
      return;
    }
    this.failed.set(null);
    if (this.last()) this.finished.emit();
    else this.go(this.index() + 1);
  }
  protected go(index: number): void {
    // Going back is always allowed; going on from an invalid step is not.
    if (index > this.index() && this.current()?.control()?.invalid) return this.next();
    this.index.set(index);
    setTimeout(() => document.getElementById(this.id)?.focus());
  }
}

/** A titled group of settings with its own save bar. */
@Component({
  selector: 'kl-settings-section',
  imports: [KlButton],
  template: `<section class="kl-settings" [attr.aria-labelledby]="id">
    <header>
      <h2 [id]="id">{{ heading() }}</h2>
      @if (description()) {
        <p class="kl-hint">{{ description() }}</p>
      }
    </header>
    <div class="kl-settings-body">
      <ng-content />
      @if (dirty()) {
        <div class="kl-form-footer">
          <p role="status">You have unsaved changes</p>
          <span class="kl-spacer"></span
          ><button type="button" klButton (click)="discarded.emit()">Discard</button
          ><button
            type="button"
            klButton
            variant="solid"
            tone="primary"
            [loading]="saving()"
            (click)="saved.emit()"
          >
            Save
          </button>
        </div>
      }
    </div>
  </section>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlSettingsSection {
  readonly heading = input.required<string>();
  readonly description = input('');
  /** Shows the save bar. */
  readonly dirty = input(false, { transform: booleanAttribute });
  readonly saving = input(false, { transform: booleanAttribute });
  readonly saved = output<void>();
  readonly discarded = output<void>();
  protected readonly id = klId('kl-settings');
}

export interface KlProfile {
  name: string;
  email: string;
  title: string;
}
/** Views and edits a person's own details. */
@Component({
  selector: 'kl-profile-form',
  imports: [ReactiveFormsModule, KlAvatar, KlField, KlInput, KlButton],
  template: `<form class="kl-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
    <div class="kl-profile-head">
      <kl-avatar size="lg" [name]="form.value.name || profile().name" />
      <div>
        <strong>{{ form.value.name || 'No name' }}</strong>
        <p class="kl-hint">{{ profile().email }}</p>
      </div>
    </div>
    <kl-field label="Full name"
      ><input klInput autocomplete="name" formControlName="name" /></kl-field
    ><kl-field label="Email"
      ><input klInput type="email" autocomplete="email" formControlName="email" /></kl-field
    ><kl-field label="Job title" optional
      ><input klInput autocomplete="organization-title" formControlName="title"
    /></kl-field>
    <div class="kl-form-footer">
      <button klButton type="button" [disabled]="!form.dirty" (click)="reset()">Discard</button
      ><button
        klButton
        variant="solid"
        tone="primary"
        type="submit"
        [disabled]="!form.dirty"
        [loading]="saving()"
      >
        Save changes
      </button>
    </div>
  </form>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlProfileForm {
  readonly profile = input.required<KlProfile>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly saved = output<KlProfile>();
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: Validators.required }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    title: new FormControl('', { nonNullable: true }),
  });
  constructor() {
    // A saved profile coming back as input makes the form clean again.
    effect(() => this.form.reset(this.profile()));
  }
  protected reset(): void {
    this.form.reset(this.profile());
  }
  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.valid) this.saved.emit(this.form.getRawValue());
  }
}

/** Content of the edit drawer in `kl-crud`: `<ng-template klCrudForm let-row>`. */
@Directive({ selector: 'ng-template[klCrudForm]' })
export class KlCrudForm {
  readonly template = inject<TemplateRef<{ $implicit: unknown }>>(TemplateRef);
}
/** List, search, create, edit and delete for one kind of record. You own the data and the form. */
@Component({
  selector: 'kl-crud',
  imports: [
    KlDataGrid,
    KlCell,
    KlFilterBar,
    KlBulkActions,
    KlButton,
    KlIconButton,
    KlDrawer,
    NgTemplateOutlet,
  ],
  template: `<div class="kl-crud">
    <kl-filter-bar [searchLabel]="'Search ' + plural()" [(query)]="query" [count]="found().length"
      ><button type="button" klButton variant="solid" tone="primary" (click)="edit(null)">
        Add {{ noun() }}
      </button></kl-filter-bar
    >
    <kl-bulk-actions [count]="selection().length" (cleared)="selection.set([])"
      ><button type="button" klButton tone="danger" size="sm" (click)="remove(chosen())">
        Delete
      </button></kl-bulk-actions
    >
    <kl-data-grid
      [label]="plural()"
      [rows]="found()"
      [columns]="allColumns()"
      [rowId]="rowId()"
      selectable
      [(selection)]="selection"
      [pageSize]="pageSize()"
      [emptyText]="query() ? 'No ' + plural() + ' match your search' : 'No ' + plural() + ' yet'"
    >
      <ng-template klCell="kl-actions" let-row
        ><span class="kl-row-actions"
          ><button
            type="button"
            klIconButton
            icon="edit"
            size="sm"
            [label]="'Edit ' + rowName()($any(row))"
            (click)="edit($any(row))"
          ></button
          ><button
            type="button"
            klIconButton
            icon="delete"
            size="sm"
            [label]="'Delete ' + rowName()($any(row))"
            (click)="remove([$any(row)])"
          ></button></span
      ></ng-template>
    </kl-data-grid>
    <kl-drawer
      [heading]="(editing() ? 'Edit ' : 'Add ') + noun()"
      [(open)]="open"
      [dismissible]="!saving()"
    >
      @if (form(); as f) {
        <ng-container
          [ngTemplateOutlet]="f.template"
          [ngTemplateOutletContext]="{ $implicit: editing() }"
        />
      }
      <ng-container klDialogFooter
        ><button type="button" klButton [disabled]="saving()" (click)="open.set(false)">
          Cancel</button
        ><button
          type="button"
          klButton
          variant="solid"
          tone="primary"
          [loading]="saving()"
          (click)="saved.emit(editing())"
        >
          Save
        </button></ng-container
      ></kl-drawer
    >
  </div>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlCrud<T> {
  readonly rows = input.required<T[]>();
  readonly columns = input.required<KlColumn<T>[]>();
  readonly rowId = input.required<(row: T) => string>();
  /** What to call a row in buttons and messages. */
  readonly rowName = input.required<(row: T) => string>();
  /** One record, in lower case: `project`. */
  readonly noun = input.required<string>();
  /** Several records: `projects`. */
  readonly plural = input.required<string>();
  readonly pageSize = input(10);
  readonly saving = input(false, { transform: booleanAttribute });
  /** Whether the edit drawer is open. Close it once your save succeeds. */
  readonly open = model(false);
  /** Save was pressed. The row is null for a new record. */
  readonly saved = output<T | null>();
  readonly editStarted = output<T | null>();
  /** Deletion was confirmed. */
  readonly deleted = output<T[]>();
  protected readonly query = signal('');
  protected readonly editing = signal<T | null>(null);
  protected readonly form = contentChild(KlCrudForm);
  private readonly dialogs = inject(KlDialogs);
  private readonly announcer = inject(KlAnnouncer);
  /** Rows that no longer exist drop out of the selection. */
  protected readonly selection = linkedSignal<T[], string[]>({
    source: this.rows,
    computation: (rows, previous) => {
      const ids = new Set(rows.map(this.rowId()));
      return (previous?.value ?? []).filter((id) => ids.has(id));
    },
  });
  protected readonly allColumns = computed<KlColumn<T>[]>(() => [
    ...this.columns(),
    { key: 'kl-actions', header: 'Actions', width: 104, value: () => '' },
  ]);
  protected readonly found = computed(() => {
    const query = this.query().trim().toLowerCase();
    if (!query) return this.rows();
    return this.rows().filter((row) =>
      this.columns().some((c) =>
        String(c.value ? c.value(row) : ((row as Record<string, unknown>)[c.key] ?? ''))
          .toLowerCase()
          .includes(query),
      ),
    );
  });
  protected readonly chosen = computed(() =>
    this.rows().filter((row) => this.selection().includes(this.rowId()(row))),
  );
  protected edit(row: T | null): void {
    this.editing.set(row);
    this.editStarted.emit(row);
    this.open.set(true);
  }
  protected async remove(rows: T[]): Promise<void> {
    const what = rows.length === 1 ? this.rowName()(rows[0]) : `${rows.length} ${this.plural()}`;
    const sure = await this.dialogs.confirm({
      title: `Delete ${what}?`,
      message: 'This cannot be undone.',
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (!sure) return;
    this.deleted.emit(rows);
    this.announcer.announce(`${what} deleted`);
  }
}

/** Browse folders and add files to the open one. */
@Component({
  selector: 'kl-file-manager',
  imports: [KlFileExplorer, KlFileUpload],
  template: `<div class="kl-stack kl-file-manager">
    <kl-file-explorer
      [root]="root()"
      [(folderId)]="folderId"
      (fileOpened)="fileOpened.emit($event)"
    /><kl-file-upload
      label="Add files"
      multiple
      [accept]="accept()"
      [maxSize]="maxSize()"
      [value]="picked()"
      (valueChange)="add($event)"
    />
  </div>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlFileManager {
  readonly root = input.required<KlFileNode>();
  readonly folderId = model('');
  readonly accept = input('');
  readonly maxSize = input(0);
  readonly fileOpened = output<KlFileNode>();
  /** Files were chosen for this folder. Upload them, then update `root`. */
  readonly added = output<{ folderId: string; files: File[] }>();
  protected readonly picked = signal<File[]>([]);
  protected add(files: File[]): void {
    // A new empty list clears the upload box, since the explorer shows the files from here on.
    this.picked.set([]);
    if (files.length) this.added.emit({ folderId: this.folderId() || this.root().id, files });
  }
}
