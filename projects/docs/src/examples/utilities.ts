import { Component, signal } from '@angular/core';
import { PlToggle } from '@plyra/ui';

@Component({
  selector: 'ex-utility-state',
  imports: [PlToggle],
  template: `<div class="pl-flex pl-column pl-gap-5">
    <pl-toggle label="State" size="sm" [options]="states" [(value)]="state" />
    <div
      [attr.data-pl-state]="state()"
      class="pl-flex pl-items-center pl-justify-between pl-gap-4 pl-p-5 pl-rounded-xl pl-bg-sunken pl-border pl-smooth pl-when-saved:bg-success-soft pl-when-failed:bg-error-soft pl-when-failed:border-error pl-when-changed:bg-primary-soft"
    >
      <div>
        <p class="pl-m-0 pl-font-semibold pl-text-lg">Halcyon</p>
        <p class="pl-m-0 pl-text-muted">Shaft alignment, 28 hours</p>
      </div>
      <p class="pl-m-0 pl-font-medium" role="status">
        <span class="pl-hidden pl-when-saving:block pl-text-muted">Saving</span>
        <span class="pl-hidden pl-when-saved:block pl-text-success">Saved</span>
        <span class="pl-hidden pl-when-failed:block pl-text-error">Not saved</span>
        <span class="pl-hidden pl-when-changed:block pl-text-primary">Changed by Mira</span>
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
  imports: [PlToggle],
  template: `<div class="pl-flex pl-column pl-gap-5">
    <pl-toggle label="Space" size="sm" [options]="widths" [(value)]="width" />
    <div class="pl-adapt pl-smooth" [style.max-inline-size]="width()">
      <div class="pl-grid pl-cols-1 pl-in-sm:cols-3 pl-gap-3">
        @for (dock of ['Dock 1', 'Dock 2', 'Dock 3']; track dock) {
          <div class="pl-p-4 pl-rounded-lg pl-bg-primary-soft pl-text-primary pl-font-medium">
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
