import { Component, signal } from '@angular/core';
import { KlToggle } from '@keel/ui';

@Component({
  selector: 'ex-utility-state',
  imports: [KlToggle],
  template: `<div class="kl-flex kl-column kl-gap-5">
    <kl-toggle label="State" size="sm" [options]="states" [(value)]="state" />
    <div
      [attr.data-kl-state]="state()"
      class="kl-flex kl-items-center kl-justify-between kl-gap-4 kl-p-5 kl-rounded-xl kl-bg-sunken kl-border kl-smooth kl-when-saved:bg-success-soft kl-when-failed:bg-error-soft kl-when-failed:border-error kl-when-changed:bg-primary-soft"
    >
      <div>
        <p class="kl-m-0 kl-font-semibold kl-text-lg">Halcyon</p>
        <p class="kl-m-0 kl-text-muted">Shaft alignment, 28 hours</p>
      </div>
      <p class="kl-m-0 kl-font-medium" role="status">
        <span class="kl-hidden kl-when-saving:block kl-text-muted">Saving</span>
        <span class="kl-hidden kl-when-saved:block kl-text-success">Saved</span>
        <span class="kl-hidden kl-when-failed:block kl-text-error">Not saved</span>
        <span class="kl-hidden kl-when-changed:block kl-text-primary">Changed by Mira</span>
      </p>
    </div>
  </div>`,
})
export class ExUtilityState {
  protected readonly state = signal('');
  protected readonly states = [
    { value: '', label: 'Rest' },
    { value: 'saving', label: 'Saving' },
    { value: 'saved', label: 'Saved' },
    { value: 'failed', label: 'Failed' },
    { value: 'changed', label: 'Changed' },
  ];
}

@Component({
  selector: 'ex-utility-space',
  imports: [KlToggle],
  template: `<div class="kl-flex kl-column kl-gap-5">
    <kl-toggle label="Space" size="sm" [options]="widths" [(value)]="width" />
    <div class="kl-adapt kl-smooth" [style.max-inline-size]="width()">
      <div class="kl-grid kl-cols-1 kl-in-sm:cols-3 kl-gap-3">
        @for (dock of ['Dock 1', 'Dock 2', 'Dock 3']; track dock) {
          <div class="kl-p-4 kl-rounded-lg kl-bg-primary-soft kl-text-primary kl-font-medium">
            {{ dock }}
          </div>
        }
      </div>
    </div>
  </div>`,
})
export class ExUtilitySpace {
  protected readonly width = signal('100%');
  protected readonly widths = [
    { value: '100%', label: 'Wide' },
    { value: '18rem', label: 'Narrow' },
  ];
}
