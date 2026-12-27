import { Component, computed, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  KlAutocomplete,
  KlAutosize,
  KlButton,
  KlCheckbox,
  KlCombobox,
  KlDatePicker,
  KlDateRange,
  KlDateRangePicker,
  KlErrorSummary,
  KlField,
  KlFileUpload,
  KlInput,
  KlInputGroup,
  KlMask,
  KlMultiSelect,
  KlOption,
  KlOtpInput,
  KlRadioGroup,
  KlRangeSlider,
  KlSearchField,
  KlSlider,
  KlStack,
  KlSwitch,
  KlTimePicker,
  KlToggle,
  klDate,
} from '@keel/ui';

const PORTS: KlOption[] = [
  { value: 'rtm', label: 'Rotterdam', group: 'Europe' },
  { value: 'ham', label: 'Hamburg', group: 'Europe' },
  {
    value: 'alg',
    label: 'Algeciras',
    group: 'Europe',
    hint: 'Closed for dredging',
    disabled: true,
  },
  { value: 'sin', label: 'Singapore', group: 'Asia' },
  { value: 'bus', label: 'Busan', group: 'Asia' },
  { value: 'mun', label: 'Mundra', group: 'Asia' },
];

@Component({
  selector: 'ex-input',
  imports: [KlField, KlInput, KlInputGroup, KlStack],
  template: `<div klStack>
    <kl-field label="Vessel name" hint="As painted on the hull"><input klInput /></kl-field>
    <kl-field label="Day rate"
      ><kl-input-group><span klPrefix>€</span><input klInput inputmode="decimal" /></kl-input-group
    ></kl-field>
  </div>`,
})
export class ExInput {}

@Component({
  selector: 'ex-textarea',
  imports: [KlField, KlInput, KlAutosize],
  template: `<kl-field label="Survey notes">
    <textarea klInput klAutosize [maxRows]="8" rows="3"></textarea>
  </kl-field>`,
})
export class ExTextarea {}

@Component({
  selector: 'ex-select',
  imports: [KlField, KlInput],
  template: `<kl-field label="Berth"
    ><select klInput>
      <option>Dock 1</option>
      <option>Dock 2</option>
      <option>Slipway</option>
    </select></kl-field
  >`,
})
export class ExSelect {}

@Component({
  selector: 'ex-multi-select',
  imports: [KlField, KlMultiSelect],
  template: `<kl-field label="Ports of call"
    ><kl-multi-select [options]="ports" [(value)]="chosen" placeholder="Add a port" clearable
  /></kl-field>`,
})
export class ExMultiSelect {
  ports = PORTS;
  chosen = signal(['rtm', 'sin']);
}

@Component({
  selector: 'ex-combobox',
  imports: [KlField, KlCombobox],
  template: `<kl-field label="Home port"
    ><kl-combobox [options]="ports" [(value)]="port" placeholder="Choose a port" clearable
  /></kl-field>`,
})
export class ExCombobox {
  ports = PORTS;
  port = signal<string | null>(null);
}

@Component({
  selector: 'ex-autocomplete',
  imports: [KlField, KlAutocomplete],
  template: `<kl-field label="Supplier" hint="Pick a known one or type a new name"
    ><kl-autocomplete [options]="suppliers" [(value)]="supplier"
  /></kl-field>`,
})
export class ExAutocomplete {
  suppliers: KlOption[] = [
    'Atlas Marine',
    'Baltic Steel',
    'Corda Rope Works',
    'Delta Coatings',
  ].map((label) => ({ value: label, label }));
  supplier = signal('');
}

@Component({
  selector: 'ex-checkbox',
  imports: [KlCheckbox, KlStack],
  template: `<div klStack gap="1">
    <kl-checkbox [value]="all()" [indeterminate]="some()" (valueChange)="setAll($event)"
      >All checks</kl-checkbox
    >
    @for (check of checks(); track check.name; let i = $index) {
      <kl-checkbox [value]="check.done" (valueChange)="set(i, $event)">{{
        check.name
      }}</kl-checkbox>
    }
  </div>`,
})
export class ExCheckbox {
  checks = signal([
    { name: 'Hull', done: true },
    { name: 'Propeller', done: false },
    { name: 'Anodes', done: false },
  ]);
  all = computed(() => this.checks().every((x) => x.done));
  some = computed(() => !this.all() && this.checks().some((x) => x.done));
  setAll(done: boolean) {
    this.checks.update((all) => all.map((x) => ({ ...x, done })));
  }
  set(index: number, done: boolean) {
    this.checks.update((all) => all.map((x, i) => (i === index ? { ...x, done } : x)));
  }
}

@Component({
  selector: 'ex-radio',
  imports: [KlField, KlRadioGroup],
  template: `<kl-field label="Haul-out method"
    ><kl-radio-group [options]="methods" [(value)]="method" cards orientation="horizontal"
  /></kl-field>`,
})
export class ExRadio {
  methods: KlOption[] = [
    { value: 'lift', label: 'Travel lift', hint: 'Up to 75 tonnes' },
    { value: 'rail', label: 'Marine railway', hint: 'Up to 400 tonnes' },
  ];
  method = signal<string | null>('lift');
}

@Component({
  selector: 'ex-switch',
  imports: [KlSwitch],
  template: `<kl-switch [(value)]="on" reverse hint="Sends a message when wind passes 25 knots"
    >Wind alerts</kl-switch
  >`,
})
export class ExSwitch {
  on = signal(true);
}

@Component({
  selector: 'ex-toggle',
  imports: [KlToggle],
  template: `<kl-toggle label="View" [options]="views" [(value)]="view" />`,
})
export class ExToggle {
  views: KlOption[] = [
    { value: 'list', label: 'List', icon: 'list' },
    { value: 'board', label: 'Board', icon: 'board' },
    { value: 'calendar', label: 'Calendar', icon: 'calendar' },
  ];
  view = signal<string | null>('list');
}

@Component({
  selector: 'ex-slider',
  imports: [KlField, KlSlider],
  template: `<kl-field label="Ballast"
    ><kl-slider [(value)]="ballast" [step]="5" [format]="percent"
  /></kl-field>`,
})
export class ExSlider {
  ballast = signal(40);
  percent = (value: number) => value + '%';
}

@Component({
  selector: 'ex-range-slider',
  imports: [KlField, KlRangeSlider],
  template: `<kl-field label="Length"
    ><kl-range-slider [min]="5" [max]="120" [(value)]="length" [format]="metres"
  /></kl-field>`,
})
export class ExRangeSlider {
  length = signal<[number, number]>([20, 65]);
  metres = (value: number) => value + ' m';
}

@Component({
  selector: 'ex-date-picker',
  imports: [KlField, KlDatePicker],
  template: `<kl-field label="Arrival" hint="Sundays are closed"
    ><kl-date-picker [(value)]="date" [min]="today" [isBlocked]="sunday"
  /></kl-field>`,
})
export class ExDatePicker {
  today = klDate.today();
  date = signal<string | null>(null);
  sunday = (day: string) => klDate.weekday(day) === 0;
}

@Component({
  selector: 'ex-date-range',
  imports: [KlField, KlDateRangePicker],
  template: `<kl-field label="Dock period"
    ><kl-date-range-picker [(value)]="period" [presets]="presets"
  /></kl-field>`,
})
export class ExDateRange {
  period = signal<KlDateRange>({ start: null, end: null });
  presets = [
    {
      label: 'Next 7 days',
      range: () => ({ start: klDate.today(), end: klDate.addDays(klDate.today(), 6) }),
    },
    {
      label: 'Next 30 days',
      range: () => ({ start: klDate.today(), end: klDate.addDays(klDate.today(), 29) }),
    },
  ];
}

@Component({
  selector: 'ex-time-picker',
  imports: [KlField, KlTimePicker],
  template: `<kl-field label="High water"
    ><kl-time-picker [(value)]="time" min="06:00" max="20:00" [step]="15"
  /></kl-field>`,
})
export class ExTimePicker {
  time = signal<string | null>('09:30');
}

@Component({
  selector: 'ex-file-upload',
  imports: [KlField, KlFileUpload],
  template: `<kl-field label="Class certificates"
    ><kl-file-upload multiple accept=".pdf,image/*" [maxSize]="5242880" [(value)]="files"
  /></kl-field>`,
})
export class ExFileUpload {
  files = signal<File[]>([]);
}

@Component({
  selector: 'ex-search-field',
  imports: [KlSearchField],
  template: `<kl-search-field
      label="Search parts"
      placeholder="Part name or number"
      [(value)]="query"
    />
    <p role="status">{{ query() ? 'Searching for “' + query() + '”' : 'Type to search' }}</p>`,
})
export class ExSearchField {
  query = signal('');
}

@Component({
  selector: 'ex-otp',
  imports: [KlField, KlOtpInput],
  template: `<kl-field label="Security code" hint="Six digits, sent to your phone"
      ><kl-otp-input (completed)="done.set($event)"
    /></kl-field>
    <p role="status">{{ done() ? 'Code entered' : '' }}</p>`,
})
export class ExOtp {
  done = signal('');
}

@Component({
  selector: 'ex-mask',
  imports: [ReactiveFormsModule, KlField, KlInput, KlMask],
  template: `<kl-field label="IMO number"
    ><input klInput klMask="AAA 0000000" [formControl]="imo"
  /></kl-field>`,
})
export class ExMask {
  imo = new FormControl('');
}

@Component({
  selector: 'ex-field',
  imports: [KlField, KlInput, KlStack],
  template: `<div klStack>
    <kl-field label="Captain" required><input klInput /></kl-field>
    <kl-field label="Radio call sign" hint="Letters and digits" optional
      ><input klInput
    /></kl-field>
    <kl-field label="Draught" error="Enter a draught below 6.5 m for this dock."
      ><input klInput value="7.2"
    /></kl-field>
  </div>`,
})
export class ExField {}

@Component({
  selector: 'ex-validation',
  imports: [ReactiveFormsModule, KlErrorSummary, KlField, KlInput, KlButton],
  template: `<form class="kl-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
    <kl-error-summary
      [form]="form"
      [submitted]="tried()"
      [labels]="{ name: 'Vessel name', email: 'Contact email' }"
    />
    <kl-field label="Vessel name"><input klInput formControlName="name" /></kl-field>
    <kl-field label="Contact email"
      ><input klInput type="email" formControlName="email"
    /></kl-field>
    <button klButton variant="solid" tone="primary" type="submit">Book a dock</button>
  </form>`,
})
export class ExValidation {
  tried = signal(false);
  form = new FormGroup({
    name: new FormControl('', Validators.required),
    email: new FormControl('', [Validators.required, Validators.email]),
  });
  submit() {
    this.form.markAllAsTouched();
    this.tried.set(true);
  }
}
