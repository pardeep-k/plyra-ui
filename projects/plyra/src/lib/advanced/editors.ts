import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  computed,
  effect,
  input,
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core';
import { PlIcon, PlIconName } from '../core/icons';
import { PlRovingFocus } from '../core/a11y';
import { PlControl } from '../forms/control';

const ALLOWED: Record<string, string[]> = {
  P: [],
  BR: [],
  STRONG: [],
  EM: [],
  U: [],
  H2: [],
  H3: [],
  UL: [],
  OL: [],
  LI: [],
  BLOCKQUOTE: [],
  CODE: [],
  PRE: [],
  A: ['href'],
};
const RENAME: Record<string, string> = { B: 'STRONG', I: 'EM', DIV: 'P', H1: 'H2' };
const DROP = new Set([
  'SCRIPT',
  'STYLE',
  'IFRAME',
  'OBJECT',
  'EMBED',
  'TEMPLATE',
  'SVG',
  'MATH',
  'NOSCRIPT',
  'TITLE',
  'META',
  'LINK',
]);
/** Keeps a small set of formatting tags and safe links, and drops everything else. */
export function plSanitizeRichText(html: string): string {
  const source = new DOMParser().parseFromString(html, 'text/html');
  const out = document.implementation.createHTMLDocument('');
  const copy = (from: Node, to: Node): void => {
    for (const child of Array.from(from.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE)
        to.appendChild(out.createTextNode(child.textContent ?? ''));
      if (!(child instanceof Element) && child.nodeType !== Node.ELEMENT_NODE) continue;
      const element = child as Element;
      const tag = element.tagName.toUpperCase();
      if (DROP.has(tag)) continue;
      const name = RENAME[tag] ?? tag;
      if (!(name in ALLOWED)) {
        copy(element, to);
        continue;
      }
      const clean = out.createElement(name);
      const href = element.getAttribute('href')?.trim() ?? '';
      if (name === 'A' && /^(https?:|mailto:|tel:|\/(?!\/)|#)/i.test(href)) {
        clean.setAttribute('href', href);
        clean.setAttribute('rel', 'noopener noreferrer');
      }
      copy(element, clean);
      to.appendChild(clean);
    }
  };
  copy(source.body, out.body);
  return out.body.innerHTML;
}

interface Tool {
  command: string;
  label: string;
  icon: PlIconName;
  value?: string;
  key?: string;
}
const TOOLS: Tool[] = [
  { command: 'bold', label: 'Bold', icon: 'bold' },
  { command: 'italic', label: 'Italic', icon: 'italic' },
  { command: 'underline', label: 'Underline', icon: 'underline' },
  { command: 'insertUnorderedList', label: 'Bulleted list', icon: 'list' },
  { command: 'insertOrderedList', label: 'Numbered list', icon: 'ordered-list' },
  { command: 'formatBlock', label: 'Quote', icon: 'quote', value: 'blockquote' },
  { command: 'createLink', label: 'Link', icon: 'link' },
  { command: 'undo', label: 'Undo', icon: 'undo' },
  { command: 'redo', label: 'Redo', icon: 'redo' },
];
/**
 * Formatted text with headings, lists, quotes and links. The value is sanitised HTML.
 * It covers notes and descriptions; use a document editor library for tables or collaboration.
 */
@Component({
  selector: 'pl-rich-text-editor',
  imports: [PlIcon, PlRovingFocus],
  template: `<div
    class="pl-editor"
    [attr.data-disabled]="isDisabled() || null"
    [attr.data-invalid]="invalid() || null"
  >
    <div class="pl-toolbar" role="toolbar" aria-label="Formatting" plRovingFocus>
      <select
        class="pl-input"
        data-size="sm"
        aria-label="Text style"
        data-pl-item
        [disabled]="isDisabled()"
        [value]="block()"
        (change)="setBlock($any($event.target).value)"
      >
        <option value="p">Text</option>
        <option value="h2">Heading</option>
        <option value="h3">Subheading</option>
      </select>
      @for (tool of tools; track tool.label) {
        <button
          type="button"
          class="pl-button pl-icon-button"
          data-variant="ghost"
          data-size="sm"
          tabindex="-1"
          data-pl-item
          [disabled]="isDisabled()"
          [attr.aria-label]="tool.label"
          [title]="tool.label"
          [attr.aria-pressed]="toggles.has(tool.label) ? on().has(tool.label) : null"
          (mousedown)="$event.preventDefault()"
          (click)="run(tool)"
        >
          <pl-icon [name]="tool.icon" />
        </button>
      }
    </div>
    @if (linking()) {
      <form
        class="pl-editor-link"
        (submit)="$event.preventDefault(); link(url.value)"
        (keydown.escape)="$event.stopPropagation(); link(null)"
      >
        <input
          #url
          class="pl-input"
          data-size="sm"
          type="text"
          inputmode="url"
          aria-label="Link address"
          placeholder="https://"
        /><button
          type="submit"
          class="pl-button"
          data-variant="solid"
          data-tone="primary"
          data-size="sm"
        >
          Add link</button
        ><button
          type="button"
          class="pl-button"
          data-variant="ghost"
          data-size="sm"
          (click)="link(null)"
        >
          Cancel
        </button>
      </form>
    }
    <div
      #area
      class="pl-editor-area pl-prose"
      role="textbox"
      aria-multiline="true"
      [id]="controlId"
      [attr.contenteditable]="!isDisabled()"
      [attr.tabindex]="isDisabled() ? -1 : 0"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="labelledBy()"
      [attr.aria-describedby]="describedBy()"
      [attr.aria-disabled]="isDisabled() || null"
      [attr.data-placeholder]="placeholder()"
      [attr.data-empty]="!value() || null"
      (input)="onInput()"
      (paste)="onPaste($event)"
      (keyup)="track()"
      (mouseup)="track()"
      (blur)="touched()"
    ></div>
  </div>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlRichTextEditor extends PlControl<string> {
  readonly placeholder = input('');
  protected readonly tools = TOOLS;
  protected readonly toggles = new Set([
    'Bold',
    'Italic',
    'Underline',
    'Bulleted list',
    'Numbered list',
  ]);
  protected readonly on = signal<ReadonlySet<string>>(new Set());
  protected readonly block = signal('p');
  protected readonly linking = signal(false);
  private readonly area = viewChild.required<ElementRef<HTMLElement>>('area');
  private range: Range | null = null;
  private own = '';
  constructor() {
    super();
    effect(() => {
      const value = this.value();
      // Only outside changes are written back; rewriting while typing would move the caret.
      if (value === this.own) return;
      this.own = value;
      this.area().nativeElement.innerHTML = plSanitizeRichText(value);
    });
  }
  protected override emptyValue() {
    return '';
  }
  private exec(command: string, value?: string): void {
    this.area().nativeElement.focus();
    // execCommand is marked deprecated but every browser supports it, and nothing else keeps native undo.
    document.execCommand('styleWithCSS', false, 'false');
    document.execCommand(command, false, value);
    this.onInput();
    this.track();
  }
  protected onInput(): void {
    const area = this.area().nativeElement;
    const html = area.textContent?.trim() ? plSanitizeRichText(area.innerHTML) : '';
    this.own = html;
    this.commit(html);
  }
  protected onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const html = event.clipboardData?.getData('text/html');
    if (html) this.exec('insertHTML', plSanitizeRichText(html));
    else this.exec('insertText', event.clipboardData?.getData('text/plain') ?? '');
  }
  protected setBlock(tag: string): void {
    this.exec('formatBlock', tag);
  }
  protected run(tool: Tool): void {
    if (tool.command !== 'createLink') return this.exec(tool.command, tool.value);
    const selection = getSelection();
    this.range =
      selection?.rangeCount && this.area().nativeElement.contains(selection.anchorNode)
        ? selection.getRangeAt(0).cloneRange()
        : null;
    this.linking.set(true);
    setTimeout(() =>
      this.area()
        .nativeElement.parentElement?.querySelector<HTMLElement>('.pl-editor-link input')
        ?.focus(),
    );
  }
  protected link(url: string | null): void {
    this.linking.set(false);
    const area = this.area().nativeElement;
    area.focus();
    if (this.range) {
      getSelection()?.removeAllRanges();
      getSelection()?.addRange(this.range);
    }
    if (!url?.trim()) return;
    const href = /^(https?:|mailto:|tel:|\/|#)/i.test(url.trim())
      ? url.trim()
      : `https://${url.trim()}`;
    if (getSelection()?.isCollapsed !== false) {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = url.trim();
      this.exec('insertHTML', a.outerHTML);
    } else this.exec('createLink', href);
  }
  protected track(): void {
    const state = (command: string) => {
      try {
        return document.queryCommandState(command);
      } catch {
        return false;
      }
    };
    this.on.set(
      new Set(
        TOOLS.filter((tool) => this.toggles.has(tool.label) && state(tool.command)).map(
          (tool) => tool.label,
        ),
      ),
    );
    const block = document.queryCommandValue?.('formatBlock')?.toLowerCase();
    this.block.set(['h2', 'h3'].includes(block) ? block : 'p');
  }
}

export type PlCodeLanguage = 'typescript' | 'json' | 'html' | 'css' | 'text';
export interface PlCodeToken {
  text: string;
  kind: 'keyword' | 'string' | 'number' | 'comment' | '';
}
const WORDS =
  'import|export|from|const|let|var|function|return|if|else|for|while|class|extends|implements|interface|type|new|this|readonly|private|protected|public|async|await|true|false|null|undefined|switch|case|default|throw|try|catch|typeof|in|of|as';
const RULES: Record<PlCodeLanguage, RegExp | null> = {
  typescript: new RegExp(
    `(?<comment>//[^\\n]*|/\\*[\\s\\S]*?(?:\\*/|$))|(?<string>'(?:[^'\\\\\\n]|\\\\.)*'?|"(?:[^"\\\\\\n]|\\\\.)*"?|\`(?:[^\`\\\\]|\\\\.)*\`?)|(?<number>\\b\\d[\\d._]*\\b)|(?<keyword>\\b(?:${WORDS})\\b|@\\w+)`,
    'g',
  ),
  json: /(?<keyword>"(?:[^"\\\n]|\\.)*"(?=\s*:)|\b(?:true|false|null)\b)|(?<string>"(?:[^"\\\n]|\\.)*"?)|(?<number>-?\b\d[\d.eE+-]*\b)/g,
  html: /(?<comment><!--[\s\S]*?(?:-->|$))|(?<keyword><\/?[\w-]+|\/?>|@\w+)|(?<string>"[^"]*"?)/g,
  css: /(?<comment>\/\*[\s\S]*?(?:\*\/|$))|(?<string>"[^"]*"?|'[^']*'?)|(?<keyword>--[\w-]+|@[\w-]+|[\w-]+(?=\s*:))|(?<number>#[\da-fA-F]{3,8}\b|\b\d[\d.]*[a-z%]*)/g,
  text: null,
};
/** Splits code into coloured pieces. It reads tokens, not grammar. */
export function plHighlight(code: string, language: PlCodeLanguage): PlCodeToken[] {
  const rule = RULES[language];
  if (!rule) return [{ text: code, kind: '' }];
  const out: PlCodeToken[] = [];
  let at = 0;
  for (const match of code.matchAll(rule)) {
    if (match.index > at) out.push({ text: code.slice(at, match.index), kind: '' });
    const kind =
      Object.entries(match.groups ?? {}).find(([, value]) => value !== undefined)?.[0] ?? '';
    out.push({ text: match[0], kind: kind as PlCodeToken['kind'] });
    at = match.index + match[0].length;
  }
  if (at < code.length) out.push({ text: code.slice(at), kind: '' });
  return out;
}

/** Read-only code with colours and a copy button. */
@Component({
  selector: 'pl-code-block',
  imports: [PlIcon],
  template: `<div class="pl-code-block">
    <button type="button" class="pl-button" data-variant="ghost" data-size="sm" (click)="copy()">
      <pl-icon [name]="copied() ? 'check' : 'copy'" />{{ copied() ? 'Copied' : 'Copy' }}
    </button>
    <pre
      tabindex="0"
      [attr.aria-label]="label()"
      role="region"
    ><code>@for (token of tokens(); track $index) {<span [attr.data-kind]="token.kind || null">{{ token.text }}</span>}</code></pre>
  </div>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  preserveWhitespaces: false,
})
export class PlCodeBlock {
  readonly code = input.required<string>();
  readonly language = input<PlCodeLanguage>('text');
  readonly label = input('Code');
  protected readonly copied = signal(false);
  protected readonly tokens = computed(() => plHighlight(this.code(), this.language()));
  protected async copy(): Promise<void> {
    await navigator.clipboard.writeText(this.code());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }
}

/**
 * Code entry with line numbers, colours and indentation. Tab indents; press Escape then Tab to leave.
 * It is for snippets and configuration, not a full development environment.
 */
@Component({
  selector: 'pl-code-editor',
  template: `<div class="pl-code-editor" [attr.data-invalid]="invalid() || null">
    <div class="pl-code-scroll" [style.max-block-size.px]="maxHeight()">
      <div class="pl-code-lines" aria-hidden="true">
        @for (line of lines(); track $index) {
          <span>{{ $index + 1 }}</span>
        }
      </div>
      <div class="pl-code-stack">
        <pre
          aria-hidden="true"
        ><code>@for (token of tokens(); track $index) {<span [attr.data-kind]="token.kind || null">{{ token.text }}</span>}{{ '\\n' }}</code></pre>
        <textarea
          #box
          spellcheck="false"
          autocapitalize="off"
          autocomplete="off"
          wrap="off"
          [id]="controlId"
          [value]="value()"
          [disabled]="isDisabled()"
          [attr.aria-label]="ariaLabel()"
          [attr.aria-describedby]="helpId"
          (input)="commit(box.value)"
          (keydown)="onKey($event, box)"
          (blur)="leaving = false; touched()"
        ></textarea>
      </div>
    </div>
    <p class="pl-visually-hidden" [id]="helpId">
      Tab indents. Press Escape, then Tab, to leave the editor.
    </p>
  </div>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  preserveWhitespaces: false,
})
export class PlCodeEditor extends PlControl<string> {
  readonly language = input<PlCodeLanguage>('typescript');
  readonly maxHeight = input(400, { transform: numberAttribute });
  readonly indent = input('  ');
  protected readonly lines = computed(() => this.value().split('\n'));
  protected readonly tokens = computed(() => plHighlight(this.value(), this.language()));
  protected readonly helpId = `${this.controlId}-help`;
  protected leaving = false;
  protected override emptyValue() {
    return '';
  }
  private insert(box: HTMLTextAreaElement, text: string): void {
    // insertText keeps the browser's undo history; setRangeText is the fallback.
    if (!document.execCommand?.('insertText', false, text))
      box.setRangeText(text, box.selectionStart, box.selectionEnd, 'end');
    this.commit(box.value);
  }
  protected onKey(event: KeyboardEvent, box: HTMLTextAreaElement): void {
    if (event.key === 'Escape') {
      this.leaving = true;
      return;
    }
    const { selectionStart: start, selectionEnd: end, value } = box;
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    if (event.key === 'Tab' && !this.leaving) {
      event.preventDefault();
      const indent = this.indent();
      if (!event.shiftKey && start === end) return this.insert(box, indent);
      const block = value.slice(lineStart, end);
      const changed = event.shiftKey
        ? block
            .split('\n')
            .map((line) =>
              line.startsWith(indent)
                ? line.slice(indent.length)
                : line.trimStart() === line
                  ? line
                  : line.replace(/^\s/, ''),
            )
            .join('\n')
        : block
            .split('\n')
            .map((line) => indent + line)
            .join('\n');
      if (changed === block) return;
      box.setSelectionRange(lineStart, end);
      this.insert(box, changed);
      const first = event.shiftKey
        ? Math.max(lineStart, start - indent.length)
        : start + indent.length;
      box.setSelectionRange(
        start === end ? first : lineStart,
        start === end ? first : lineStart + changed.length,
      );
    } else if (event.key === 'Enter' && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      const lead = value.slice(lineStart, start).match(/^\s*/)?.[0] ?? '';
      this.insert(
        box,
        `\n${lead}${/[{[(]$/.test(value.slice(0, start).trimEnd()) ? this.indent() : ''}`,
      );
    }
    if (event.key !== 'Shift') this.leaving = false;
  }
}
