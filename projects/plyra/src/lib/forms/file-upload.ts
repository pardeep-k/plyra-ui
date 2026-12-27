import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  input,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { PlIcon } from '../core/icons';
import { plId } from '../core/a11y';
import { PlIconButton } from '../actions/actions';
import { PlControl } from './control';

export function plFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB'];
  const power = Math.min(units.length - 1, Math.floor(Math.log2(Math.max(1, bytes)) / 10));
  return `${(bytes / 1024 ** power).toFixed(power && bytes / 1024 ** power < 10 ? 1 : 0)} ${units[power]}`;
}
/** Files by dropping or browsing, with type and size checks. The value is the accepted files; you upload them. */
@Component({
  selector: 'pl-file-upload',
  imports: [PlIcon, PlIconButton],
  template: `<div
      class="pl-upload"
      role="group"
      [attr.aria-disabled]="isDisabled() || null"
      [attr.data-over]="over() || null"
      [attr.data-disabled]="isDisabled() || null"
      (dragover)="onOver($event)"
      (dragleave)="over.set(false)"
      (drop)="onDrop($event)"
    >
      <pl-icon name="upload" size="lg" />
      <p>
        Drop {{ multiple() ? 'files' : 'a file' }} here or
        <button
          type="button"
          class="pl-link"
          [id]="controlId"
          [disabled]="isDisabled()"
          [attr.aria-describedby]="rulesId"
          (click)="picker.click()"
          (blur)="touched()"
        >
          browse
        </button>
      </p>
      <p class="pl-hint" [id]="rulesId">{{ rules() }}</p>
      <input
        #picker
        type="file"
        hidden
        [accept]="accept()"
        [multiple]="multiple()"
        (change)="add(picker.files); picker.value = ''"
      />
    </div>
    @if (value().length) {
      <ul class="pl-upload-list" aria-label="Chosen files">
        @for (file of value(); track file; let i = $index) {
          <li>
            <pl-icon name="file" /><span class="pl-upload-name"
              >{{ file.name }}<span class="pl-hint">{{ size(file.size) }}</span>
              @if (progress()[file.name] !== undefined && progress()[file.name] < 100) {
                <progress
                  class="pl-progress"
                  max="100"
                  [value]="progress()[file.name]"
                  [attr.aria-label]="'Uploading ' + file.name"
                ></progress>
              }
            </span>
            <button
              type="button"
              plIconButton
              icon="close"
              size="sm"
              [label]="'Remove ' + file.name"
              [disabled]="isDisabled()"
              (click)="remove(i)"
            ></button>
          </li>
        }
      </ul>
    }
    <div role="alert">
      @for (problem of problems(); track problem) {
        <p class="pl-error"><pl-icon name="error" />{{ problem }}</p>
      }
    </div>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlFileUpload extends PlControl<File[]> {
  /** Same format as the native `accept` attribute, such as `.pdf,image/*`. */
  readonly accept = input('');
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Largest size of one file, in bytes. 0 means no limit. */
  readonly maxSize = input(0, { transform: numberAttribute });
  /** Percent uploaded, by file name. */
  readonly progress = input<Record<string, number>>({});
  readonly rejected = output<File[]>();
  protected readonly picker = viewChild.required<ElementRef<HTMLInputElement>>('picker');
  protected readonly over = signal(false);
  protected readonly problems = signal<string[]>([]);
  protected readonly rulesId = plId('pl-rules');
  protected readonly size = plFileSize;
  protected readonly rules = computed(() =>
    [
      this.accept() ? this.accept().split(',').join(', ') : 'Any type',
      this.maxSize() ? `up to ${plFileSize(this.maxSize())}${this.multiple() ? ' each' : ''}` : '',
    ]
      .filter(Boolean)
      .join(', '),
  );
  protected override emptyValue(): File[] {
    return [];
  }
  protected onOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.isDisabled()) this.over.set(true);
  }
  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.over.set(false);
    if (!this.isDisabled()) this.add(event.dataTransfer?.files ?? null);
  }
  private accepts(file: File): boolean {
    const rules = this.accept()
      .split(',')
      .map((rule) => rule.trim().toLowerCase())
      .filter(Boolean);
    return (
      !rules.length ||
      rules.some((rule) =>
        rule.startsWith('.')
          ? file.name.toLowerCase().endsWith(rule)
          : rule.endsWith('/*')
            ? file.type.startsWith(rule.slice(0, -1))
            : file.type === rule,
      )
    );
  }
  protected add(list: FileList | File[] | null): void {
    const files = [...(list ?? [])];
    const problems: string[] = [];
    const good = files.filter((file) => {
      const problem = !this.accepts(file)
        ? 'is not an accepted type'
        : this.maxSize() && file.size > this.maxSize()
          ? `is larger than ${plFileSize(this.maxSize())}`
          : '';
      if (problem) problems.push(`${file.name} ${problem}.`);
      return !problem;
    });
    this.problems.set(problems);
    if (problems.length) this.rejected.emit(files.filter((file) => !good.includes(file)));
    if (good.length) this.commit(this.multiple() ? [...this.value(), ...good] : good.slice(0, 1));
  }
  protected remove(index: number): void {
    this.commit(this.value().filter((_, i) => i !== index));
  }
}
