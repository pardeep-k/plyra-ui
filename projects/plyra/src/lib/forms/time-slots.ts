import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { plId } from '../core/a11y';
import { PL_MESSAGES } from '../core/messages';
import { PlLoading } from '../overlays/feedback';
import { PlControl } from './control';

export interface PlTimeSlot {
  /** `HH:mm`, on a 24 hour clock. */
  time: string;
  /** Someone else has it, so it cannot be chosen. */
  taken?: boolean;
  /** A few words below the time, such as a price or the places left. */
  hint?: string;
}

/**
 * The free times of one day, to book one of them. The value is `HH:mm`. When new slots arrive and the chosen
 * time is not free any more, the choice is cleared and people are told.
 */
@Component({
  selector: 'pl-time-slots',
  imports: [PlLoading],
  template: `<fieldset
      class="pl-time-slots"
      role="radiogroup"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="labelledBy()"
      [attr.aria-describedby]="describedBy()"
      [attr.aria-invalid]="invalid() || null"
      [attr.data-loading]="!slots() || null"
      [disabled]="isDisabled() || !slots()"
    >
      @for (part of parts(); track part.name) {
        <div role="group" [attr.aria-labelledby]="name + part.name">
          <p class="pl-time-slots-part" [id]="name + part.name">{{ messages[part.name] }}</p>
          <div class="pl-time-slots-list">
            @for (slot of part.slots; track slot.time) {
              <label class="pl-time-slot">
                <input
                  type="radio"
                  [name]="name"
                  [value]="slot.time"
                  [checked]="slot.time === value()"
                  [disabled]="!!slot.taken"
                  (change)="choose(slot.time)"
                  (blur)="touched()"
                />
                <span>{{ show(slot.time) }}</span>
                @if (slot.taken) {
                  <span class="pl-visually-hidden">{{ messages.slotTaken }}</span>
                } @else if (slot.hint) {
                  <span class="pl-time-slot-hint">{{ slot.hint }}</span>
                }
              </label>
            }
          </div>
        </div>
      }
    </fieldset>
    @if (!slots()) {
      <pl-loading [label]="messages.loading" showLabel />
    }
    <p class="pl-time-slots-note" role="status">{{ note() }}</p>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlTimeSlots extends PlControl<string | null> {
  /** The times of the day, in order. Pass `null` while they load, so a value set early is kept. */
  readonly slots = input.required<PlTimeSlot[] | null>();
  protected readonly messages = inject(PL_MESSAGES);
  protected readonly name = plId('pl-slots');
  private readonly lost = signal('');
  private readonly clock = new Intl.DateTimeFormat(inject(LOCALE_ID), {
    timeStyle: 'short',
    timeZone: 'UTC',
  });
  /** While the next times load, the last ones stay in place, so the page does not jump. */
  private readonly shown = linkedSignal<PlTimeSlot[] | null, PlTimeSlot[]>({
    source: this.slots,
    computation: (slots, last) => slots ?? last?.value ?? [],
  });
  protected readonly parts = computed(() => {
    const slots = this.shown();
    return (
      [
        ['morning', '00:00', '12:00'],
        ['afternoon', '12:00', '17:00'],
        ['evening', '17:00', '24:00'],
      ] as const
    )
      .map(([name, from, to]) => ({
        name,
        slots: slots.filter((slot) => slot.time >= from && slot.time < to),
      }))
      .filter((part) => part.slots.length);
  });
  protected readonly note = computed(() => {
    const slots = this.slots();
    if (slots && !slots.some((slot) => !slot.taken)) return this.messages.noSlots;
    return this.lost() && !this.value()
      ? `${this.show(this.lost())}: ${this.messages.slotLost}`
      : '';
  });

  constructor() {
    super();
    effect(() => {
      const slots = this.slots();
      const value = this.value();
      if (!slots || !value || slots.some((slot) => slot.time === value && !slot.taken)) return;
      untracked(() => {
        this.commit(null);
        this.lost.set(value);
      });
    });
  }
  protected choose(time: string): void {
    this.lost.set('');
    this.commit(time);
  }
  protected show(time: string): string {
    return this.clock.format(new Date(`1970-01-01T${time}:00Z`));
  }
  protected override emptyValue() {
    return null;
  }
}
