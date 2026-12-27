/* tokens.mjs -> projects/plyra/styles/utilities.css and the class list on the documentation site.
   Every class sets token values, so all of them follow the theme. Fails when a name belongs to a component. */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { breakpoints, foundations, themes } from '../tokens/tokens.mjs';
import { formatWrites } from './format.mjs';

const STYLES = 'projects/plyra/styles/';
const v = (name) => `var(--pl-${name})`;
const steps = (group, prefix) =>
  Object.keys(foundations[group])
    .filter((k) => k.startsWith(prefix))
    .map((k) => k.slice(prefix.length));
const map = (names, name, css) => names.map((n) => [name(n), css(n)]);
const words = (prefix, property, values) =>
  Object.entries(values).map(([n, value]) => [`${prefix}${n}`, `${property}: ${value}`]);

const SPACE = steps('spacing', 'space-');
const INTENTS = ['primary', 'secondary', 'tertiary', 'success', 'warning', 'error', 'info'];
for (const name of INTENTS)
  if (!(`${name}-soft` in themes.light)) throw new Error(`No intent called ${name}`);
const SIDES = {
  '': [''],
  x: ['-inline'],
  y: ['-block'],
  t: ['-block-start'],
  b: ['-block-end'],
  s: ['-inline-start'],
  e: ['-inline-end'],
};
const box = (letter, property, extra = {}) =>
  Object.entries(SIDES).flatMap(([side, [end]]) => [
    ...map(
      SPACE,
      (n) => `${letter}${side}-${n}`,
      (n) => `${property}${end}: ${v(`space-${n}`)}`,
    ),
    ...words(`${letter}${side}-`, `${property}${end}`, extra),
  ]);

/* title, note, classes, and which variants they get: r = sizes, s = states, h = hover and focus. */
const GROUPS = [
  [
    'Display',
    'pl-flex, pl-grid, pl-block and pl-contents come with the main stylesheet.',
    words('', 'display', {
      hidden: 'none',
      'inline-block': 'inline-block',
      'inline-flex': 'inline-flex',
    }),
    'rs',
  ],
  [
    'Direction and wrapping',
    'For pl-flex.',
    [
      ...words('', 'flex-direction', { row: 'row', column: 'column' }),
      ...words('', 'flex-wrap', { wrap: 'wrap', 'no-wrap': 'nowrap' }),
      ...words('', 'flex', { 'flex-1': '1 1 0%', 'flex-none': 'none' }),
      ...words('', 'flex-grow', { grow: '1' }),
    ],
    'r',
  ],
  [
    'Alignment',
    'Items are on the cross axis; justify is on the main axis.',
    [
      ...words('items-', 'align-items', {
        start: 'flex-start',
        center: 'center',
        end: 'flex-end',
        baseline: 'baseline',
        stretch: 'stretch',
      }),
      ...words('justify-', 'justify-content', {
        start: 'flex-start',
        center: 'center',
        end: 'flex-end',
        between: 'space-between',
      }),
      ...words('self-', 'align-self', {
        start: 'flex-start',
        center: 'center',
        end: 'flex-end',
        stretch: 'stretch',
      }),
    ],
    'r',
  ],
  [
    'Columns',
    'For pl-grid. pl-cols-fit makes as many equal columns as fit.',
    [
      ...map(
        [1, 2, 3, 4, 5, 6, 12],
        (n) => `cols-${n}`,
        (n) => `grid-template-columns: repeat(${n}, minmax(0, 1fr))`,
      ),
      [
        'cols-fit',
        'grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--pl-col-min, 14rem)), 1fr))',
      ],
      ...map(
        [1, 2, 3, 4, 6, 8, 9],
        (n) => `span-${n}`,
        (n) => `grid-column: span ${n}`,
      ),
      ['span-full', 'grid-column: 1 / -1'],
    ],
    'r',
  ],
  [
    'Gap',
    'Space between the children of a flex or grid box.',
    [
      ...map(
        SPACE,
        (n) => `gap-${n}`,
        (n) => `gap: ${v(`space-${n}`)}`,
      ),
      ...map(
        SPACE,
        (n) => `gap-x-${n}`,
        (n) => `column-gap: ${v(`space-${n}`)}`,
      ),
      ...map(
        SPACE,
        (n) => `gap-y-${n}`,
        (n) => `row-gap: ${v(`space-${n}`)}`,
      ),
    ],
    '',
  ],
  ['Padding', 's and e are the start and end of a line, so they mirror.', box('p', 'padding'), ''],
  [
    'Margin',
    'Prefer a gap on the parent. mx-auto centres a box.',
    box('m', 'margin', { auto: 'auto' }),
    '',
  ],
  [
    'Size',
    'Widths use the container tokens.',
    [
      ...words('w-', 'inline-size', { full: '100%', auto: 'auto', fit: 'fit-content' }),
      ...words('h-', 'block-size', { full: '100%', auto: 'auto', screen: '100dvh' }),
      ['min-w-0', 'min-inline-size: 0'],
      ...map(
        steps('containers', 'container-'),
        (n) => `max-w-${n}`,
        (n) => `max-inline-size: ${v(`container-${n}`)}`,
      ),
      ['max-w-text', `max-inline-size: ${v('measure')}`],
    ],
    'r',
  ],
  [
    'Position',
    'Layers use the z tokens. Do not add your own numbers.',
    [
      ...words('', 'position', {
        relative: 'relative',
        absolute: 'absolute',
        fixed: 'fixed',
        sticky: 'sticky',
      }),
      ['inset-0', 'inset: 0'],
      ['top-0', 'inset-block-start: 0'],
      ['bottom-0', 'inset-block-end: 0'],
      ['start-0', 'inset-inline-start: 0'],
      ['end-0', 'inset-inline-end: 0'],
      ...map(
        ['raised', 'sticky', 'nav', 'overlay'],
        (n) => `z-${n}`,
        (n) => `z-index: ${v(`z-${n}`)}`,
      ),
      ...words('overflow-', 'overflow', { auto: 'auto', hidden: 'hidden' }),
    ],
    '',
  ],
  [
    'Text size and weight',
    'Headings and body styles, such as pl-h2 and pl-caption, come with the main stylesheet.',
    [
      ...map(
        steps('typography', 'text-'),
        (n) => `text-${n}`,
        (n) => `font-size: ${v(`text-${n}`)}`,
      ),
      ...map(
        steps('typography', 'weight-'),
        (n) => `font-${n}`,
        (n) => `font-weight: ${v(`weight-${n}`)}`,
      ),
      ['font-mono', `font-family: ${v('font-mono')}`],
      ...map(
        steps('typography', 'leading-'),
        (n) => `leading-${n}`,
        (n) => `line-height: ${v(`leading-${n}`)}`,
      ),
    ],
    '',
  ],
  [
    'Text alignment and flow',
    '',
    [
      ...words('text-', 'text-align', { start: 'start', center: 'center', end: 'end' }),
      ['underline', 'text-decoration: underline'],
      ['no-underline', 'text-decoration: none'],
      ['nowrap', 'white-space: nowrap'],
      ['break-words', 'overflow-wrap: anywhere'],
      ['balance', 'text-wrap: balance'],
      ['list-none', 'margin: 0; padding: 0; list-style: none'],
    ],
    'r',
  ],
  [
    'Text colour',
    'Each colour is readable on the page, on a surface and on its own soft background.',
    [
      ['text-default', `color: ${v('fg')}`],
      ...map(
        ['muted', 'subtle', 'disabled', 'inverse'],
        (n) => `text-${n}`,
        (n) => `color: ${v(`fg-${n}`)}`,
      ),
      ...map(
        INTENTS,
        (n) => `text-${n}`,
        (n) => `color: ${v(`${n}-fg`)}`,
      ),
      ...map(
        INTENTS,
        (n) => `text-on-${n}`,
        (n) => `color: ${v(`on-${n}`)}`,
      ),
    ],
    'sh',
  ],
  [
    'Background',
    'Pair pl-bg-primary with pl-text-on-primary, and pl-bg-primary-soft with pl-text-primary.',
    [
      ['bg-page', `background-color: ${v('bg')}`],
      ['bg-surface', `background-color: ${v('surface')}`],
      ...map(
        ['sunken', 'raised', 'inverse'],
        (n) => `bg-${n}`,
        (n) => `background-color: ${v(`surface-${n}`)}`,
      ),
      ['bg-selected', `background-color: ${v('state-selected')}`],
      ...map(
        INTENTS,
        (n) => `bg-${n}`,
        (n) => `background-color: ${v(n)}`,
      ),
      ...map(
        INTENTS,
        (n) => `bg-${n}-soft`,
        (n) => `background-color: ${v(`${n}-soft`)}`,
      ),
    ],
    'sh',
  ],
  [
    'Border',
    'Start with pl-border, then add a colour.',
    [
      ['border', `border: ${v('border-hairline')} solid ${v('border')}`],
      ['border-0', 'border: 0'],
      ...map(
        ['t', 'b', 's', 'e'],
        (n) => `border-${n}`,
        (n) => `border${SIDES[n][0]}: ${v('border-hairline')} solid ${v('border')}`,
      ),
    ],
    '',
  ],
  [
    'Border colour',
    '',
    [
      ['border-strong', `border-color: ${v('border-strong')}`],
      ...map(
        INTENTS,
        (n) => `border-${n}`,
        (n) => `border-color: ${v(n)}`,
      ),
    ],
    'sh',
  ],
  [
    'Corners',
    '',
    map(
      steps('radius', 'radius-'),
      (n) => `rounded-${n}`,
      (n) => `border-radius: ${v(`radius-${n}`)}`,
    ),
    '',
  ],
  [
    'Shadow',
    '',
    map(
      steps('elevation', 'shadow-'),
      (n) => `shadow-${n}`,
      (n) => `box-shadow: ${v(`shadow-${n}`)}`,
    ),
    'sh',
  ],
  [
    'Effects',
    'Motion stops when someone asks their device for less of it.',
    [
      ['faded', `opacity: ${v('opacity-muted')}`],
      ['pointer', 'cursor: pointer'],
      ['cover', 'object-fit: cover'],
      [
        'smooth',
        `transition: background-color ${v('duration-slow')} ${v('ease-standard')}, border-color ${v('duration-slow')} ${v('ease-standard')}, color ${v('duration-slow')} ${v('ease-standard')}, box-shadow ${v('duration-slow')} ${v('ease-standard')}, opacity ${v('duration-slow')} ${v('ease-standard')}`,
      ],
    ],
    's',
  ],
];
// Classes that the main stylesheet already defines get variants here, but no plain rule.
const SHARED = [
  ['flex', 'display: flex', 'rs'],
  ['grid', 'display: grid', 'rs'],
  ['block', 'display: block', 'rs'],
];

const at = (state) => `[data-pl-state~='${state}']`;
export const STATES = {
  saving: [at('saving'), 'A change is on its way to the server'],
  saved: [at('saved'), 'The change arrived'],
  failed: [at('failed'), 'The change did not arrive'],
  changed: [at('changed'), 'Someone else changed this'],
  conflict: [at('conflict'), 'Two people changed this'],
  stale: [at('stale'), 'Shown from before, while new data loads'],
  selected: [
    ":is([aria-selected='true'], [aria-pressed='true'], [aria-checked='true'], [aria-current]:not([aria-current='false']))",
    'Read from ARIA attributes',
  ],
  open: [":is([aria-expanded='true'], [open])", 'Read from aria-expanded or open'],
  busy: ["[aria-busy='true']", 'Read from aria-busy'],
};
const SIZES = ['sm', 'md', 'lg'];

const rules = GROUPS.flatMap(([, , list, variants]) => list.map(([n, css]) => [n, css, variants]));
const names = rules.map(([n]) => n);
const twice = names.filter((n, i) => names.indexOf(n) !== i);
const taken = new Set(
  readdirSync(STYLES)
    .filter((f) => f.endsWith('.css') && f !== 'utilities.css')
    .flatMap((f) =>
      [...readFileSync(STYLES + f, 'utf8').matchAll(/\.pl-([\w-]+)/g)].map((m) => m[1]),
    ),
);
const clash = names.filter((n) => taken.has(n));
if (twice.length || clash.length) {
  console.error(`Utility names used twice: ${twice}. Names of components: ${clash}.`);
  process.exit(1);
}

const rule = (selector, css) => `${selector} { ${css}; }`;
const withVariant = (letter) =>
  [...SHARED, ...rules].filter(([, , variants]) => variants.includes(letter));
const px = (size) => `${breakpoints[size] / 16}rem`;
const out = `/* Generated by scripts/build-utilities.mjs from tokens/tokens.mjs. Do not edit. */
@layer pl.tokens, pl.brand, pl.base, pl.components, pl.utilities;
@layer pl.utilities {
.pl-adapt { container: pl / inline-size; }
${rules.map(([n, css]) => rule(`.pl-${n}`, css)).join('\n')}
${withVariant('h')
  .map(([n, css]) => rule(`.pl-hover\\:${n}:hover, .pl-hover\\:${n}:focus-visible`, css))
  .join('\n')}
${Object.entries(STATES)
  .flatMap(([state, [selector]]) =>
    withVariant('s').map(([n, css]) => {
      const name = `.pl-when-${state}\\:${n}`;
      return rule(`:is(${selector} ${name}, ${name}${selector})`, css);
    }),
  )
  .join('\n')}
${SIZES.map(
  (size) =>
    `@container pl (min-width: ${px(size)}) {\n${withVariant('r')
      .map(([n, css]) => rule(`.pl-in-${size}\\:${n}`, css))
      .join('\n')}\n}`,
).join('\n')}
${SIZES.map(
  (size) =>
    `@media (min-width: ${px(size)}) {\n${withVariant('r')
      .map(([n, css]) => rule(`.pl-${size}\\:${n}`, css))
      .join('\n')}\n}`,
).join('\n')}
}
`;
writeFileSync(`${STYLES}utilities.css`, out);
const DOCS = 'projects/docs/src/generated/utilities.ts';
writeFileSync(
  DOCS,
  `/* Generated by scripts/build-utilities.mjs. Do not edit. */
export const UTILITIES = ${JSON.stringify(
    GROUPS.map(([title, note, classes, variants]) => ({ title, note, variants, classes })),
  )};
export const STATES = ${JSON.stringify(
    Object.entries(STATES).map(([name, [, meaning]]) => ({ name, meaning })),
  )};
`,
);
await formatWrites([`${STYLES}utilities.css`, DOCS]);
const size = (readFileSync(`${STYLES}utilities.css`).length / 1024).toFixed(0);
console.log(
  `Utilities: ${names.length} classes, ${Object.keys(STATES).length} states, ${size} kB.`,
);
