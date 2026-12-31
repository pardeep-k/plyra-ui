import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { plId } from '../core/a11y';
import { PlIcon } from '../core/icons';
import { PL_MESSAGES } from '../core/messages';
import { PL_LIST_POSITIONS } from '../overlays/popover';
import { PlOption } from './choices';
import { PlControl } from './control';

const TEMPLATE = `<div class="pl-combobox" cdkOverlayOrigin #origin="cdkOverlayOrigin" [attr.data-multiple]="multiple || null" [attr.data-disabled]="isDisabled() || null" [attr.data-invalid]="invalid() || null" [attr.data-size]="size()" (click)="focusBox($event)">
  @if (multiple) {
    @for (option of chosen(); track option.value) {
      <span class="pl-chip" data-size="sm">{{ option.label }}<button type="button" tabindex="-1" [disabled]="isDisabled()" [attr.aria-label]="messages.remove + ' ' + option.label" (click)="remove(option)"><pl-icon name="close" size="xs" /></button></span>
    }
  }
  <input #box class="pl-combobox-input" role="combobox" type="text" autocomplete="off" spellcheck="false" [id]="controlId" [value]="text()" [placeholder]="chosen().length && multiple ? '' : placeholder()" [disabled]="isDisabled()" [attr.aria-label]="ariaLabel()" [attr.aria-describedby]="describedText()" [attr.aria-invalid]="invalid() || null" [attr.aria-expanded]="open()" [attr.aria-controls]="open() ? listId : null" [attr.aria-autocomplete]="'list'" [attr.aria-activedescendant]="open() && active() >= 0 ? listId + '-' + active() : null" (input)="onInput(box.value)" (click)="show()" (keydown)="onKey($event)" (blur)="onBlur()" />
  @if (loading()) { <span class="pl-spinner" aria-hidden="true"></span> }
  @if (clearable() && hasValue() && !isDisabled()) { <button type="button" class="pl-input-button" tabindex="-1" [attr.aria-label]="messages.clear" (mousedown)="$event.preventDefault()" (click)="clear()"><pl-icon name="close" /></button> }
  @if (!freeText) { <button type="button" class="pl-input-button" tabindex="-1" [attr.aria-label]="messages.showOptions" [disabled]="isDisabled()" (mousedown)="$event.preventDefault()" (click)="toggle($event)"><pl-icon name="chevron-down" /></button> }
</div>
@if (multiple) { <span class="pl-visually-hidden" [id]="listId + '-chosen'">{{ chosenText() }}</span> }
<span class="pl-visually-hidden" role="status">{{ open() ? (filtered().length ? filtered().length + ' options' : messages.noResults) : '' }}</span>
<ng-template cdkConnectedOverlay [cdkConnectedOverlayOrigin]="origin" [cdkConnectedOverlayOpen]="open()" [cdkConnectedOverlayPositions]="positions" [cdkConnectedOverlayWidth]="width()" (overlayOutsideClick)="outside($event)" (detach)="open.set(false)">
  <div class="pl-listbox" animate.leave="pl-leaving" role="listbox" [id]="listId" [attr.aria-label]="listLabel()" [attr.aria-multiselectable]="multiple || null" (mousedown)="$event.preventDefault()">
    @for (option of filtered(); track option.value; let i = $index) {
      @if (option.group && option.group !== filtered()[i - 1]?.group) { <div class="pl-listbox-group" role="presentation">{{ option.group }}</div> }
      <div class="pl-option" role="option" [id]="listId + '-' + i" [attr.aria-selected]="isChosen(option)" [attr.aria-disabled]="option.disabled || null" [attr.data-active]="i === active() || null" (click)="choose(option)" (mousemove)="active.set(i)">
        <pl-icon [name]="isChosen(option) ? 'check' : (option.icon ?? '')" />
        <span>{{ option.label }}@if (option.hint) { <span class="pl-hint">{{ option.hint }}</span> }</span>
      </div>
    } @empty { <div class="pl-listbox-empty" role="presentation">{{ loading() ? messages.loading : messages.noResults }}</div> }
  </div>
</ng-template>`;

/** Shared text box, list and keyboard behaviour of the combobox family. */
@Directive()
export abstract class PlComboboxBase<V> extends PlControl<V> {
  readonly options = input.required<PlOption[]>();
  readonly placeholder = input('');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly clearable = input(false, { transform: booleanAttribute });
  /** Shows progress while you load options. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Turn off when the server filters, and pass new options from `queryChange`. */
  readonly filterLocally = input(true, { transform: booleanAttribute });
  /** The typed text changed. */
  readonly queryChange = output<string>();
  readonly open = signal(false);
  protected readonly query = signal<string | null>(null);
  protected readonly active = signal(-1);
  protected readonly width = signal(0);
  protected readonly messages = inject(PL_MESSAGES);
  protected readonly positions = PL_LIST_POSITIONS;
  protected readonly listId = plId('pl-list');
  protected abstract readonly multiple: boolean;
  protected readonly freeText: boolean = false;
  protected readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected abstract values(): string[];
  protected abstract pick(option: PlOption): void;
  protected abstract unpick(option: PlOption): void;

  protected readonly chosen = computed(() => {
    const byValue = new Map(this.options().map((o) => [o.value, o]));
    return this.values().map((value) => byValue.get(value) ?? { value, label: value });
  });
  protected readonly hasValue = computed(() => this.values().length > 0);
  protected readonly text = computed(
    () => this.query() ?? (this.multiple ? '' : (this.chosen()[0]?.label ?? '')),
  );
  protected readonly chosenText = computed(() =>
    this.chosen().length
      ? `Chosen: ${this.chosen()
          .map((o) => o.label)
          .join(', ')}`
      : '',
  );
  protected readonly describedText = computed(
    () =>
      [this.multiple && `${this.listId}-chosen`, this.describedBy()].filter(Boolean).join(' ') ||
      null,
  );
  protected readonly listLabel = computed(() => this.label() || 'Options');
  protected readonly filtered = computed(() => {
    const query = this.query()?.trim().toLocaleLowerCase();
    const found =
      !query || !this.filterLocally()
        ? this.options()
        : this.options().filter((o) =>
            `${o.label} ${o.hint ?? ''}`.toLocaleLowerCase().includes(query),
          );
    // Keep groups together, in the order they first appear.
    const groups = [...new Set(found.map((o) => o.group))];
    return groups.length > 1 ? groups.flatMap((g) => found.filter((o) => o.group === g)) : found;
  });
  protected isChosen(option: PlOption): boolean {
    return this.values().includes(option.value);
  }
  protected show(): void {
    if (this.open() || this.isDisabled()) return;
    this.width.set(this.host.getBoundingClientRect().width);
    this.open.set(true);
    this.active.set(
      this.freeText
        ? -1
        : Math.max(
            0,
            this.filtered().findIndex((o) => this.isChosen(o)),
          ),
    );
    this.reveal();
  }
  protected toggle(event: Event): void {
    event.stopPropagation();
    this.box().nativeElement.focus();
    if (this.open()) this.close();
    else this.show();
  }
  protected close(): void {
    this.open.set(false);
    if (!this.freeText) this.query.set(null);
    this.box().nativeElement.value = this.text();
  }
  protected onInput(value: string): void {
    this.query.set(value);
    this.queryChange.emit(value);
    this.show();
    this.active.set(this.freeText ? -1 : this.filtered().findIndex((o) => !o.disabled));
  }
  protected choose(option: PlOption): void {
    if (option.disabled) return;
    if (this.multiple && this.isChosen(option)) this.unpick(option);
    else this.pick(option);
    this.query.set(null);
    if (this.multiple) this.box().nativeElement.value = '';
    else this.close();
  }
  protected remove(option: PlOption): void {
    this.unpick(option);
    this.box().nativeElement.focus();
  }
  protected clear(): void {
    this.query.set(null);
    this.commit(this.emptyValue());
    this.box().nativeElement.value = '';
    this.box().nativeElement.focus();
  }
  protected focusBox(event: Event): void {
    if (event.target === event.currentTarget) {
      this.box().nativeElement.focus();
      this.show();
    }
  }
  protected onBlur(): void {
    this.close();
    this.touched();
  }
  protected outside(event: MouseEvent): void {
    if (!this.host.contains(event.target as Node)) this.close();
  }
  protected onKey(event: KeyboardEvent): void {
    const count = this.filtered().length;
    const move = (from: number, step: number) => {
      for (let i = 0, at = from; i < count; i++) {
        at = (at + step + count) % count;
        if (!this.filtered()[at].disabled) return at;
      }
      return -1;
    };
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault();
        if (!this.open()) this.show();
        else if (count)
          this.active.update((at) =>
            move(at < 0 && event.key === 'ArrowUp' ? 0 : at, event.key === 'ArrowDown' ? 1 : -1),
          );
        this.reveal();
        break;
      case 'Enter': {
        const option = this.filtered()[this.active()];
        if (this.open() && option) {
          event.preventDefault();
          this.choose(option);
        }
        break;
      }
      case 'Escape':
        if (this.open()) {
          event.preventDefault();
          event.stopPropagation();
          this.close();
        }
        break;
      case 'Backspace':
        if (this.multiple && !this.text() && this.chosen().length)
          this.unpick(this.chosen().at(-1)!);
        break;
    }
  }
  private reveal(): void {
    setTimeout(() =>
      document
        .getElementById(`${this.listId}-${this.active()}`)
        ?.scrollIntoView({ block: 'nearest' }),
    );
  }
}

const SETUP = [CdkConnectedOverlay, CdkOverlayOrigin, PlIcon] as const;

/** A searchable list for choosing one option. */
@Component({
  selector: 'pl-combobox',
  imports: [SETUP],
  template: TEMPLATE,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlCombobox extends PlComboboxBase<string | null> {
  protected override readonly multiple = false;
  protected override emptyValue() {
    return null;
  }
  protected override values() {
    const value = this.value();
    return value === null || value === '' ? [] : [value];
  }
  protected override pick(option: PlOption) {
    this.commit(option.value);
  }
  protected override unpick() {
    this.commit(null);
  }
}

/** A searchable list for choosing several options. */
@Component({
  selector: 'pl-multi-select',
  imports: [SETUP],
  template: TEMPLATE,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlMultiSelect extends PlComboboxBase<string[]> {
  protected override readonly multiple = true;
  protected override emptyValue(): string[] {
    return [];
  }
  protected override values() {
    return this.value();
  }
  protected override pick(option: PlOption) {
    this.commit([...this.value(), option.value]);
  }
  protected override unpick(option: PlOption) {
    this.commit(this.value().filter((value) => value !== option.value));
  }
}

/** A text box with suggestions. Any text is allowed. */
@Component({
  selector: 'pl-autocomplete',
  imports: [SETUP],
  template: TEMPLATE,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlAutocomplete extends PlComboboxBase<string> {
  protected override readonly multiple = false;
  protected override readonly freeText = true;
  protected override emptyValue() {
    return '';
  }
  protected override values() {
    return this.value() ? [this.value()] : [];
  }
  protected override pick(option: PlOption) {
    this.commit(option.label);
  }
  protected override unpick() {
    this.commit('');
  }
  protected override onInput(value: string): void {
    super.onInput(value);
    this.commit(value);
  }
}
