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
import { KlIcon } from '../core/icons';
import { klId } from '../core/a11y';
import { KlIconButton } from '../actions/actions';
import { KlControl } from './control';

export function klFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB'];
  const power = Math.min(units.length - 1, Math.floor(Math.log2(Math.max(1, bytes)) / 10));
  return `${(bytes / 1024 ** power).toFixed(power && bytes / 1024 ** power < 10 ? 1 : 0)} ${units[power]}`;
}
/** Files by dropping or browsing, with type and size checks. The value is the accepted files; you upload them. */
@Component({
  selector: 'kl-file-upload',
  imports: [KlIcon, KlIconButton],
  template: `<div
      class="kl-upload"
      role="group"
      [attr.aria-disabled]="isDisabled() || null"
      [attr.data-over]="over() || null"
      [attr.data-disabled]="isDisabled() || null"
      (dragover)="onOver($event)"
      (dragleave)="over.set(false)"
      (drop)="onDrop($event)"
    >
      <kl-icon name="upload" size="lg" />
      <p>
        Drop {{ multiple() ? 'files' : 'a file' }} here or
        <button
          type="button"
          class="kl-link"
          [id]="controlId"
          [disabled]="isDisabled()"
          [attr.aria-describedby]="rulesId"
          (click)="picker.click()"
          (blur)="touched()"
        >
          browse
        </button>
      </p>
      <p class="kl-hint" [id]="rulesId">{{ rules() }}</p>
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
      <ul class="kl-upload-list" aria-label="Chosen files">
        @for (file of value(); track file; let i = $index) {
          <li>
            <kl-icon name="file" /><span class="kl-upload-name"
              >{{ file.name }}<span class="kl-hint">{{ size(file.size) }}</span>
              @if (progress()[file.name] !== undefined && progress()[file.name] < 100) {
                <progress
                  class="kl-progress"
                  max="100"
                  [value]="progress()[file.name]"
                  [attr.aria-label]="'Uploading ' + file.name"
                ></progress>
              }
            </span>
            <button
              type="button"
              klIconButton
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
        <p class="kl-error"><kl-icon name="error" />{{ problem }}</p>
      }
    </div>`,
  host: { class: 'kl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class KlFileUpload extends KlControl<File[]> {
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
  protected readonly rulesId = klId('kl-rules');
  protected readonly size = klFileSize;
  protected readonly rules = computed(() =>
    [
      this.accept() ? this.accept().split(',').join(', ') : 'Any type',
      this.maxSize() ? `up to ${klFileSize(this.maxSize())}${this.multiple() ? ' each' : ''}` : '',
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
          ? `is larger than ${klFileSize(this.maxSize())}`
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
