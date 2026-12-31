import { Component, computed, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  PlAutocomplete,
  PlAutosize,
  PlButton,
  PlCheckbox,
  PlCombobox,
  PlDatePicker,
  PlDateRange,
  PlDateRangePicker,
  PlErrorSummary,
  PlField,
  PlFileUpload,
  PlInput,
  PlInputGroup,
  PlMask,
  PlMultiSelect,
  PlOption,
  PlOtpInput,
  PlRadioGroup,
  PlRangeSlider,
  PlSearchField,
  PlSlider,
  PlStack,
  PlSwitch,
  PlTimePicker,
  PlTimeSlot,
  PlTimeSlots,
  PlToggle,
  plDate,
} from '@plyra/ui';

const PORTS: PlOption[] = [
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
  imports: [PlField, PlInput, PlInputGroup, PlStack],
  template: `<div plStack>
    <pl-field label="Vessel name" hint="As painted on the hull"><input plInput /></pl-field>
    <pl-field label="Day rate"
      ><pl-input-group><span plPrefix>€</span><input plInput inputmode="decimal" /></pl-input-group
    ></pl-field>
  </div>`,
})
export class ExInput {}

@Component({
  selector: 'ex-textarea',
  imports: [PlField, PlInput, PlAutosize],
  template: `<pl-field label="Survey notes">
    <textarea plInput plAutosize [maxRows]="8" rows="3"></textarea>
  </pl-field>`,
})
export class ExTextarea {}

@Component({
  selector: 'ex-select',
  imports: [PlField, PlInput],
  template: `<pl-field label="Berth"
    ><select plInput>
      <option>Dock 1</option>
      <option>Dock 2</option>
      <option>Slipway</option>
    </select></pl-field
  >`,
})
export class ExSelect {}

@Component({
  selector: 'ex-multi-select',
  imports: [PlField, PlMultiSelect],
  template: `<pl-field label="Ports of call"
    ><pl-multi-select [options]="ports" [(value)]="chosen" placeholder="Add a port" clearable
  /></pl-field>`,
})
export class ExMultiSelect {
  ports = PORTS;
  chosen = signal(['rtm', 'sin']);
}

@Component({
  selector: 'ex-combobox',
  imports: [PlField, PlCombobox],
  template: `<pl-field label="Home port"
    ><pl-combobox [options]="ports" [(value)]="port" placeholder="Choose a port" clearable
  /></pl-field>`,
})
export class ExCombobox {
  ports = PORTS;
  port = signal<string | null>(null);
}

@Component({
  selector: 'ex-autocomplete',
  imports: [PlField, PlAutocomplete],
  template: `<pl-field label="Supplier" hint="Pick a known one or type a new name"
    ><pl-autocomplete [options]="suppliers" [(value)]="supplier"
  /></pl-field>`,
})
export class ExAutocomplete {
  suppliers: PlOption[] = [
    'Atlas Marine',
    'Baltic Steel',
    'Corda Rope Works',
    'Delta Coatings',
  ].map((label) => ({ value: label, label }));
  supplier = signal('');
}

@Component({
  selector: 'ex-checkbox',
  imports: [PlCheckbox, PlStack],
  template: `<div plStack gap="1">
    <pl-checkbox [value]="all()" [indeterminate]="some()" (valueChange)="setAll($event)"
      >All checks</pl-checkbox
    >
    @for (check of checks(); track check.name; let i = $index) {
      <pl-checkbox [value]="check.done" (valueChange)="set(i, $event)">{{
        check.name
      }}</pl-checkbox>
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
  imports: [PlField, PlRadioGroup],
  template: `<pl-field label="Haul-out method"
    ><pl-radio-group [options]="methods" [(value)]="method" cards orientation="horizontal"
  /></pl-field>`,
})
export class ExRadio {
  methods: PlOption[] = [
    { value: 'lift', label: 'Travel lift', hint: 'Up to 75 tonnes' },
    { value: 'rail', label: 'Marine railway', hint: 'Up to 400 tonnes' },
  ];
  method = signal<string | null>('lift');
}

@Component({
  selector: 'ex-switch',
  imports: [PlSwitch],
  template: `<pl-switch [(value)]="on" reverse hint="Sends a message when wind passes 25 knots"
    >Wind alerts</pl-switch
  >`,
})
export class ExSwitch {
  on = signal(true);
}

@Component({
  selector: 'ex-toggle',
  imports: [PlToggle],
  template: `<pl-toggle label="View" [options]="views" [(value)]="view" />`,
})
export class ExToggle {
  views: PlOption[] = [
    { value: 'list', label: 'List', icon: 'list' },
    { value: 'board', label: 'Board', icon: 'board' },
    { value: 'calendar', label: 'Calendar', icon: 'calendar' },
  ];
  view = signal<string | null>('list');
}

@Component({
  selector: 'ex-slider',
  imports: [PlField, PlSlider],
  template: `<pl-field label="Ballast"
    ><pl-slider [(value)]="ballast" [step]="5" [format]="percent"
  /></pl-field>`,
})
export class ExSlider {
  ballast = signal(40);
  percent = (value: number) => value + '%';
}

@Component({
  selector: 'ex-range-slider',
  imports: [PlField, PlRangeSlider],
  template: `<pl-field label="Length"
    ><pl-range-slider [min]="5" [max]="120" [(value)]="length" [format]="metres"
  /></pl-field>`,
})
export class ExRangeSlider {
  length = signal<[number, number]>([20, 65]);
  metres = (value: number) => value + ' m';
}

@Component({
  selector: 'ex-date-picker',
  imports: [PlField, PlDatePicker],
  template: `<pl-field label="Arrival" hint="Sundays are closed"
    ><pl-date-picker [(value)]="date" [min]="today" [isBlocked]="sunday"
  /></pl-field>`,
})
export class ExDatePicker {
  today = plDate.today();
  date = signal<string | null>(null);
  sunday = (day: string) => plDate.weekday(day) === 0;
}

@Component({
  selector: 'ex-date-range',
  imports: [PlField, PlDateRangePicker],
  template: `<pl-field label="Dock period"
    ><pl-date-range-picker [(value)]="period" [presets]="presets"
  /></pl-field>`,
})
export class ExDateRange {
  period = signal<PlDateRange>({ start: null, end: null });
  presets = [
    {
      label: 'Next 7 days',
      range: () => ({ start: plDate.today(), end: plDate.addDays(plDate.today(), 6) }),
    },
    {
      label: 'Next 30 days',
      range: () => ({ start: plDate.today(), end: plDate.addDays(plDate.today(), 29) }),
    },
  ];
}

@Component({
  selector: 'ex-time-picker',
  imports: [PlField, PlTimePicker],
  template: `<pl-field label="High water"
    ><pl-time-picker [(value)]="time" min="06:00" max="20:00" [step]="15"
  /></pl-field>`,
})
export class ExTimePicker {
  time = signal<string | null>('09:30');
}

@Component({
  selector: 'ex-time-slots',
  imports: [PlField, PlTimeSlots, PlButton, PlStack],
  template: `<div plStack>
    <pl-field label="Lift out on Friday"
      ><pl-time-slots [slots]="slots()" [(value)]="time"
    /></pl-field>
    <div>
      <button plButton size="sm" [disabled]="!time()" (click)="takeIt()">
        Let someone else take it
      </button>
    </div>
  </div>`,
})
export class ExTimeSlots {
  time = signal<string | null>(null);
  slots = signal<PlTimeSlot[]>([
    { time: '08:00' },
    { time: '09:00', taken: true },
    { time: '10:00' },
    { time: '11:00' },
    { time: '13:30', hint: 'Low tide' },
    { time: '14:30', taken: true },
    { time: '15:30' },
    { time: '17:30' },
  ]);
  takeIt() {
    const time = this.time();
    this.slots.update((all) => all.map((s) => (s.time === time ? { ...s, taken: true } : s)));
  }
}

@Component({
  selector: 'ex-file-upload',
  imports: [PlField, PlFileUpload],
  template: `<pl-field label="Class certificates"
    ><pl-file-upload multiple accept=".pdf,image/*" [maxSize]="5242880" [(value)]="files"
  /></pl-field>`,
})
export class ExFileUpload {
  files = signal<File[]>([]);
}

@Component({
  selector: 'ex-search-field',
  imports: [PlSearchField],
  template: `<pl-search-field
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
  imports: [PlField, PlOtpInput],
  template: `<pl-field label="Security code" hint="Six digits, sent to your phone"
      ><pl-otp-input (completed)="done.set($event)"
    /></pl-field>
    <p role="status">{{ done() ? 'Code entered' : '' }}</p>`,
})
export class ExOtp {
  done = signal('');
}

@Component({
  selector: 'ex-mask',
  imports: [ReactiveFormsModule, PlField, PlInput, PlMask],
  template: `<pl-field label="IMO number"
    ><input plInput plMask="AAA 0000000" [formControl]="imo"
  /></pl-field>`,
})
export class ExMask {
  imo = new FormControl('');
}

@Component({
  selector: 'ex-field',
  imports: [PlField, PlInput, PlStack],
  template: `<div plStack>
    <pl-field label="Captain" required><input plInput /></pl-field>
    <pl-field label="Radio call sign" hint="Letters and digits" optional
      ><input plInput
    /></pl-field>
    <pl-field label="Draught" error="Enter a draught below 6.5 m for this dock."
      ><input plInput value="7.2"
    /></pl-field>
  </div>`,
})
export class ExField {}

@Component({
  selector: 'ex-validation',
  imports: [ReactiveFormsModule, PlErrorSummary, PlField, PlInput, PlButton],
  template: `<form class="pl-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
    <pl-error-summary
      [form]="form"
      [submitted]="tried()"
      [labels]="{ name: 'Vessel name', email: 'Contact email' }"
    />
    <pl-field label="Vessel name"><input plInput formControlName="name" /></pl-field>
    <pl-field label="Contact email"
      ><input plInput type="email" formControlName="email"
    /></pl-field>
    <button plButton variant="solid" tone="primary" type="submit">Book a dock</button>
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
