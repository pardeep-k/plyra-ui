import { NgComponentOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  ElementRef,
  EnvironmentInjector,
  OnDestroy,
  Type,
  ViewContainerRef,
  computed,
  createComponent,
  effect,
  inject,
  input,
  reflectComponentType,
  signal,
  untracked,
} from '@angular/core';
import { PL_ICONS, PlButton, PlCodeBlock } from '@plyra/ui';
import { API, ApiEntry, ApiMember } from '../generated/api';
import { SOURCES } from '../generated/sources';
import { Play } from '../play';

export type Control = ApiMember & { control: 'select' | 'switch' | 'number' | 'text' };
const NAMED: [RegExp, Control['control']][] = [
  [/^boolean$/, 'switch'],
  [/^number$/, 'number'],
  [/^(string|string \| number|PlIconName)$/, 'text'],
];
/** The inputs a person can change with a simple control. */
export function controlsOf(entry: ApiEntry | undefined, play: Play | undefined): Control[] {
  if (!entry || !play) return [];
  const own = reflectComponentType(play.component)?.inputs.map((i) => i.templateName) ?? [];
  // Reflection leaves out inputs of host directives. Those hosts have no inputs of their own.
  const known = new Set(own.length ? own : entry.members.map((m) => m.name));
  return entry.members
    .filter((m) => m.kind !== 'output' && known.has(m.name) && !['id', 'mainId'].includes(m.name))
    .flatMap((m) => {
      if (m.type === 'PlIconName')
        return [{ ...m, control: 'select' as const, values: Object.keys(PL_ICONS) }];
      if (m.values) return [{ ...m, control: 'select' as const }];
      const found = NAMED.find(([test]) => test.test(m.type));
      return found ? [{ ...m, control: found[1] }] : [];
    });
}
/** The default from the source, as a value. */
export function defaultOf(m: ApiMember): unknown {
  const text = m.default ?? '';
  if (/^'.*'$/.test(text)) return text.slice(1, -1);
  if (text === 'true' || text === 'false') return text === 'true';
  return text !== '' && !Number.isNaN(Number(text)) ? Number(text) : undefined;
}
/** Angular code for a playground component with these inputs. */
export function codeFor(
  entry: ApiEntry,
  play: Play,
  inputs: Record<string, unknown>,
  disabled = false,
): string {
  const selectors = entry.selector.split(',').map((s) => s.trim());
  const selector = selectors.find((s) => play.tag && s.startsWith(`${play.tag}[`)) ?? selectors[0];
  const [, element, attribute] = selector.match(/^([\w-]*)(?:\[(\w+)\])?/) ?? [];
  const tag = element || play.tag || 'div';
  const parts: string[] = [];
  const data: string[] = [];
  if (attribute && !(attribute in inputs)) parts.push(attribute);
  for (const [name, value] of Object.entries(play.attrs ?? {})) parts.push(`${name}="${value}"`);
  for (const m of entry.members) {
    if (!(m.name in inputs)) continue;
    const value = inputs[m.name];
    if (value === undefined || (value === defaultOf(m) && !m.required)) continue;
    if (typeof value === 'string') parts.push(`${m.name}="${value.replaceAll('"', '&quot;')}"`);
    else if (value === true && m.kind === 'input') parts.push(m.name);
    else if (typeof value === 'boolean' || typeof value === 'number')
      parts.push(`[${m.name}]="${value}"`);
    else {
      parts.push(`[${m.name}]="${m.name}"`);
      data.push(
        `${m.name} = ${
          typeof value === 'function'
            ? String(value)
            : JSON.stringify(value, null, 2)
                .replace(/"(\w+)":/g, '$1:')
                .replaceAll('"', "'")
        };`,
      );
    }
  }
  if (disabled) parts.push('disabled');
  const open =
    parts.join(' ').length > 70
      ? `<${tag}\n  ${parts.join('\n  ')}\n`
      : `<${[tag, ...parts].join(' ')}`;
  const html =
    play.text || (tag !== 'input' && !tag.startsWith('pl-'))
      ? `${open}>${play.text ?? '…'}</${tag}>`
      : `${open}${open.endsWith('\n') ? '' : ' '}/>`;
  return data.length
    ? `<!-- template -->\n${html}\n\n// component class\n${data.join('\n')}`
    : html;
}

/** Creates a playground component and keeps its inputs up to date. */
@Component({
  selector: 'docs-mount',
  template: '',
  host: { class: 'docs-mount' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Mount implements OnDestroy {
  readonly play = input.required<Play>();
  readonly inputs = input<Record<string, unknown>>({});
  readonly disabled = input(false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly view = inject(ViewContainerRef);
  private readonly environment = inject(EnvironmentInjector);
  private ref?: ComponentRef<unknown>;
  private last: Record<string, unknown> = {};
  constructor() {
    effect(() => {
      const play = this.play();
      untracked(() => this.create(play));
    });
    effect(() => {
      this.play();
      const next = this.inputs();
      untracked(() => this.update(next));
    });
    effect(() => {
      this.play();
      const element = this.ref?.location.nativeElement as HTMLElement | undefined;
      if (this.disabled()) element?.setAttribute('disabled', '');
      else element?.removeAttribute('disabled');
    });
  }
  private create(play: Play): void {
    this.ngOnDestroy();
    const mirror = reflectComponentType(play.component)!;
    const element = document.createElement(play.tag ?? mirror.selector);
    for (const [name, value] of Object.entries(play.attrs ?? {})) element.setAttribute(name, value);
    this.host.append(element);
    const slots = mirror.ngContentSelectors.length ? mirror.ngContentSelectors : [];
    this.ref = createComponent(play.component as Type<unknown>, {
      environmentInjector: this.environment,
      elementInjector: this.view.injector,
      hostElement: element,
      projectableNodes: slots.map((slot) =>
        slot === '*' && play.text ? [document.createTextNode(play.text)] : [],
      ),
    });
    this.last = {};
    this.update({ ...play.inputs, ...this.inputs() });
    this.view.insert(this.ref.hostView);
    // Inserting the view moves the element beside this one; bring it back inside.
    this.host.append(element);
  }
  private update(next: Record<string, unknown>): void {
    for (const [name, value] of Object.entries(next)) {
      if (this.last[name] === value && name in this.last) continue;
      this.last[name] = value;
      this.ref?.setInput(name, value);
    }
  }
  ngOnDestroy(): void {
    const element = this.ref?.location.nativeElement as HTMLElement | undefined;
    this.ref?.destroy();
    element?.remove();
    this.ref = undefined;
  }
}

/** A live example with its source. */
@Component({
  selector: 'docs-example',
  imports: [NgComponentOutlet, PlCodeBlock, PlButton],
  template: `<div class="docs-stage"><ng-container [ngComponentOutlet]="example()" /></div>
    <div class="docs-example-bar">
      <button
        plButton
        size="sm"
        variant="ghost"
        [attr.aria-expanded]="open()"
        (click)="open.set(!open())"
      >
        {{ open() ? 'Hide code' : 'Show code' }}
      </button>
    </div>
    @if (open()) {
      <pl-code-block [code]="source()" language="typescript" label="Example code" />
    }`,
  host: { class: 'docs-example' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Example {
  readonly example = input.required<Type<unknown>>();
  protected readonly open = signal(false);
  // The class name survives minification only through the selector, so look the source up by that.
  protected readonly source = computed(() => {
    const selector = reflectComponentType(this.example())!.selector;
    return Object.values(SOURCES).find((s) => s.includes(`selector: '${selector}'`)) ?? '';
  });
}

/** Inputs, models and outputs of one class. */
@Component({
  selector: 'docs-api',
  imports: [PlCodeBlock],
  template: `@let e = entry();
    <h3 class="pl-h4">{{ e.name }}</h3>
    <p>
      {{ e.doc }} <br /><span class="pl-caption"
        >Selector: <code class="pl-code">{{ e.selector }}</code></span
      >
    </p>
    @if (e.members.length) {
      <div class="docs-scroll" tabindex="0" role="region" [attr.aria-label]="e.name + ' API'">
        <table class="pl-table">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Type</th>
              <th scope="col">Default</th>
              <th scope="col">Notes</th>
            </tr>
          </thead>
          <tbody>
            @for (m of e.members; track m.name) {
              <tr>
                <th scope="row">
                  <code class="pl-code">{{
                    m.kind === 'output'
                      ? '(' + m.name + ')'
                      : m.kind === 'model'
                        ? '[(' + m.name + ')]'
                        : m.name
                  }}</code>
                </th>
                <td>
                  <code class="docs-type">{{ m.values ? show(m.values) : m.type }}</code>
                </td>
                <td>
                  @if (m.required) {
                    Required
                  } @else if (m.default && !m.default.includes('this.')) {
                    <code class="pl-code">{{ m.default }}</code>
                  } @else {
                    –
                  }
                </td>
                <td>{{ m.doc || kinds[m.kind] }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    } @else {
      <p>It has no inputs or outputs.</p>
    }
    @for (type of e.types; track type) {
      <pl-code-block [code]="type" language="typescript" [label]="e.name + ' types'" />
    }`,
  host: { class: 'docs-api' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApiTable {
  readonly entry = input.required<ApiEntry>();
  protected readonly kinds = { input: 'Input', model: 'Two-way value', output: 'Event' };
  protected show = (values: string[]) => values.map((v) => `'${v}'`).join(' | ');
}
export const apiOf = (names: string[]): ApiEntry[] => names.map((n) => API[n]).filter(Boolean);
