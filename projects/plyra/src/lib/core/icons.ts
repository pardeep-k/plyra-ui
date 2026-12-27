import {
  ChangeDetectionStrategy,
  Component,
  InjectionToken,
  Provider,
  ViewEncapsulation,
  computed,
  inject,
  input,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

/** Plyra's own 24px stroke icons: square caps and mitred corners, to match its flat, drawn shapes. */
export const PL_ICONS = {
  add: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M4.5 12.5l5 5 10-11"/>',
  'chevron-down': '<path d="M6 9l6 6 6-6"/>',
  'chevron-up': '<path d="M6 15l6-6 6 6"/>',
  'chevron-left': '<path d="M15 6l-6 6 6 6"/>',
  'chevron-right': '<path d="M9 6l6 6-6 6"/>',
  'arrow-up': '<path d="M12 20V4M5 11l7-7 7 7"/>',
  'arrow-down': '<path d="M12 4v16M5 13l7 7 7-7"/>',
  'arrow-left': '<path d="M20 12H4M11 5l-7 7 7 7"/>',
  'arrow-right': '<path d="M4 12h16M13 5l7 7-7 7"/>',
  sort: '<path d="M8 10l4-5 4 5M8 14l4 5 4-5"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  filter: '<path d="M3 5h18l-7 8.5V20l-4-2v-4.5z"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',
  'more-vertical': '<path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="3"/>',
  settings:
    '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7"/>',
  users:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6M15.5 4.8a3.5 3.5 0 010 6.4M18 14.6c2.5.7 4 2.5 4 5.4"/>',
  home: '<path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z"/>',
  dashboard: '<path d="M3 3h8v10H3zM13 3h8v6h-8zM13 11h8v10h-8zM3 15h8v6H3z"/>',
  calendar: '<path d="M3 5h18v16H3zM3 10h18M8 2.5v5M16 2.5v5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l4 2.5"/>',
  bell: '<path d="M5 17h14l-2-3V9.5a5 5 0 00-10 0V14zM10 20.5h4"/>',
  mail: '<path d="M3 5h18v14H3zM3 6l9 7 9-7"/>',
  lock: '<path d="M5 11h14v10H5zM8 11V7.5a4 4 0 018 0V11M12 15v2"/>',
  eye: '<path d="M2 12c2.5-4.5 6-7 10-7s7.5 2.5 10 7c-2.5 4.5-6 7-10 7s-7.5-2.5-10-7z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off':
    '<path d="M4 4l16 16M9.5 5.4A9 9 0 0112 5c4 0 7.5 2.5 10 7a17 17 0 01-3 3.9M6 7.6A17 17 0 002 12c2.5 4.5 6 7 10 7a9.5 9.5 0 004.3-1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
  success: '<circle cx="12" cy="12" r="9"/><path d="M7.5 12.5l3 3 6-6.5"/>',
  warning: '<path d="M12 3l10 18H2zM12 10v5M12 18v.01"/>',
  error: '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8zM12 7.5v5.5M12 16.5v.01"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9.3a2.7 2.7 0 115 1.4c-.7 1-2.3 1.5-2.3 3M12 17v.01"/>',
  edit: '<path d="M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4"/>',
  delete: '<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10.5v6M14 10.5v6"/>',
  copy: '<path d="M9 9h12v12H9zM15 9V3H3v12h6"/>',
  download: '<path d="M12 3v12M6.5 10l5.5 5.5 5.5-5.5M4 20h16"/>',
  upload: '<path d="M12 16V4M6.5 9L12 3.5 17.5 9M4 20h16"/>',
  file: '<path d="M5 2.5h9l5 5v14H5zM14 2.5V8h5"/>',
  folder: '<path d="M3 5h6l2.5 3H21v12H3z"/>',
  'folder-open': '<path d="M3 20V5h6l2.5 3H19v3M3 20l3-9h16l-3 9z"/>',
  image: '<path d="M3 4h18v16H3zM3 17l5.5-6 4.5 5 3-3 5 5"/><circle cx="16" cy="8.5" r="1.5"/>',
  link: '<path d="M10 14l4-4M8.5 11L5 14.5a3.2 3.2 0 004.5 4.5L13 15.5M15.5 13l3.5-3.5A3.2 3.2 0 0014.5 5L11 8.5"/>',
  external: '<path d="M13 4h7v7M20 4l-9 9M9 5H4v15h15v-5"/>',
  drag: '<path d="M9 6v.01M15 6v.01M9 12v.01M15 12v.01M9 18v.01M15 18v.01" stroke-width="3"/>',
  star: '<path d="M12 3l2.8 6 6.2.8-4.6 4.3 1.2 6.4L12 17.3 6.4 20.5l1.2-6.4L3 9.8 9.2 9z"/>',
  tag: '<path d="M3 3h9l9 9-9 9-9-9zM8 8v.01"/>',
  chart: '<path d="M3 3v18h18M8 17v-5M13 17V7M18 17v-8"/>',
  table: '<path d="M3 4h18v16H3zM3 9.5h18M3 15h18M10 9.5V20"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  board: '<path d="M3 3h5v18H3zM10 3h5v11h-5zM17 3h4v15h-4z"/>',
  code: '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6M13.5 4l-3 16"/>',
  bold: '<path d="M7 4h6a4 4 0 010 8H7zM7 12h7a4 4 0 010 8H7z"/>',
  italic: '<path d="M10 4h8M6 20h8M14 4l-4 16"/>',
  underline: '<path d="M6 3v8a6 6 0 0012 0V3M5 21h14"/>',
  quote: '<path d="M4 17l3-5H4V6h6v6l-3 5zM14 17l3-5h-3V6h6v6l-3 5z"/>',
  'ordered-list': '<path d="M10 6h11M10 12h11M10 18h11M3.5 4.5L5 4v4.5M3.5 15h2.5l-2.5 4H6"/>',
  undo: '<path d="M8 4L3 9l5 5M3 9h11a6 6 0 010 12h-4"/>',
  redo: '<path d="M16 4l5 5-5 5M21 9H10a6 6 0 000 12h4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3L19 19M5 19l1.7-1.7M17.3 6.7L19 5"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 119.5 4a7 7 0 0010.5 10.5z"/>',
  logout: '<path d="M10 3H4v18h6M9 12h12M16 7l5 5-5 5"/>',
  refresh: '<path d="M20 5v5h-5M4 19v-5h5M19.5 10A8 8 0 005.3 7.5M4.5 14a8 8 0 0014.2 2.5"/>',
} as const;
export type PlIconName = keyof typeof PL_ICONS | (string & {});

const PL_ICON_SETS = new InjectionToken<Record<string, string>[]>('PL_ICON_SETS');
/** Adds or replaces icons. Values are the trusted inner markup of a 24x24 SVG. */
export function providePlIcons(icons: Record<string, string>): Provider {
  return { provide: PL_ICON_SETS, useValue: icons, multi: true };
}

/** Icons that point along the line of text, so they turn round in right-to-left pages. */
const DIRECTIONAL = /^(chevron|arrow)-(left|right)$|^(logout|external)$/;

/** A decorative icon, or a meaningful one when `label` is set. */
@Component({
  selector: 'pl-icon',
  template: `<svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    focusable="false"
    [innerHTML]="markup()"
  ></svg>`,
  host: {
    class: 'pl-icon',
    '[attr.data-size]': 'size()',
    '[attr.data-directional]': 'directional() ? "" : null',
    '[attr.role]': 'label() ? "img" : null',
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-hidden]': 'label() ? null : "true"',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlIcon {
  private readonly sets = inject(PL_ICON_SETS, { optional: true }) ?? [];
  private readonly sanitizer = inject(DomSanitizer);
  /** A built-in name or one added with `providePlIcons`. */
  readonly name = input.required<PlIconName>();
  readonly size = input<'xs' | 'sm' | 'md' | 'lg' | 'xl'>('sm');
  /** Text for screen readers. Leave empty when nearby text says the same. */
  readonly label = input('');
  // Safe to trust: markup comes only from the built-in set or a developer's provider, never input text.
  protected readonly directional = computed(() => DIRECTIONAL.test(this.name()));
  protected readonly markup = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(
      Object.assign({}, PL_ICONS, ...this.sets)[this.name()] ?? '',
    ),
  );
}
