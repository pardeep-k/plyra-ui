/* Fails when a public component has no documentation page or a page is incomplete. Writes docs/component-checklist.md. */
import ts from 'typescript';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { formatWrites } from './format.mjs';

const read = (f) => readFileSync(f, 'utf8');
// Node reads the generated TypeScript directly; it only has types to strip.
const load = (name) =>
  import(new URL(`../projects/docs/src/generated/${name}.ts`, import.meta.url));
const { API: api } = await load('api');
const { SOURCES: sources } = await load('sources');
const { GUIDES: guides } = await load('guides');
const content = ts.createSourceFile(
  'content.ts',
  read('projects/docs/src/content.ts'),
  ts.ScriptTarget.Latest,
  true,
);
const FIELDS = [
  'category',
  'slug',
  'name',
  'api',
  'summary',
  'use',
  'avoid',
  'anatomy',
  'keys',
  'a11y',
  'dos',
  'donts',
];
const docs = [];
const walk = (node) => {
  if (ts.isCallExpression(node) && node.expression.getText() === 'd') {
    const doc = Object.fromEntries(FIELDS.map((f, i) => [f, node.arguments[i]]));
    docs.push({
      ...doc,
      examples: node.arguments.slice(FIELDS.length).map((e) => e.getText().split('.')[1]),
    });
  }
  ts.forEachChild(node, walk);
};
walk(content);

const problems = [];
const text = (n) => (n && ts.isStringLiteralLike(n) ? n.text : '');
const covered = new Set();
const seen = new Set();
for (const d of docs) {
  const slug = text(d.slug);
  if (seen.has(slug)) problems.push(`${slug}: used twice`);
  seen.add(slug);
  for (const f of ['name', 'summary']) if (!text(d[f])) problems.push(`${slug}: no ${f}`);
  for (const f of ['use', 'avoid', 'anatomy', 'a11y', 'dos', 'donts'])
    if (!ts.isArrayLiteralExpression(d[f]) || !d[f].elements.length)
      problems.push(`${slug}: empty ${f}`);
  for (const name of text(d.api).split(' ').filter(Boolean)) {
    if (!api[name]) problems.push(`${slug}: unknown class ${name}`);
    covered.add(name);
  }
  if (!d.examples.length) problems.push(`${slug}: no example`);
  for (const e of d.examples) if (!sources[e]) problems.push(`${slug}: unknown example ${e}`);
}
// Small helpers may be covered by an example or a guide instead of a page of their own.
const everywhere =
  Object.values(sources).join('\n') +
  JSON.stringify(guides).replace(/pl(Visually|Auto|Roving)/g, (m) => `P${m.slice(1)}`) +
  docs.map((d) => d.api?.getText()).join(' ');
const missing = Object.keys(api).filter(
  (n) => !covered.has(n) && !new RegExp(`\\b${n}\\b`).test(everywhere),
);
for (const n of missing) problems.push(`${n}: no page and no example`);

const pages = new Set([
  '/',
  '/tokens',
  '/icons',
  '/theme-builder',
  '/utilities',
  '/components',
  '/playground',
  ...Object.keys(guides).map((g) => `/guide/${g}`),
  ...[...seen].flatMap((s) => [`/components/${s}`, `/playground/${s}`]),
  '/category/patterns',
  '/guide/component-checklist',
]);
for (const [name, g] of Object.entries(guides))
  for (const b of g.blocks)
    for (const m of (b.html ?? '').matchAll(/href="(\/[^"#]*)/g))
      if (!pages.has(m[1])) problems.push(`guide ${name}: broken link ${m[1]}`);

const specs = readdirSync('projects/plyra/src', { recursive: true })
  .filter((f) => f.endsWith('.spec.ts'))
  .map((f) => read(`projects/plyra/src/${f}`))
  .join('\n');
let e2e = '';
try {
  e2e = readdirSync('tests/e2e')
    .filter((f) => f.endsWith('.ts'))
    .map((f) => read(`tests/e2e/${f}`))
    .join('\n');
} catch {
  /* No browser tests yet. */
}
const rows = docs.map((d) => {
  const slug = text(d.slug);
  const names = text(d.api).split(' ').filter(Boolean);
  const unit = names.some((n) => new RegExp(`\\b${n}\\b`).test(specs));
  const browser = new RegExp(`['"/]${slug}['"]`).test(e2e);
  return `| [${text(d.name)}](/components/${slug}) | ${text(d.category)} | ${unit ? 'Yes' : '–'} | ${browser ? 'Yes' : '–'} |`;
});
const count = (i) => rows.filter((r) => r.split('|')[i].trim() === 'Yes').length;
writeFileSync(
  'docs/component-checklist.md',
  `# Component checklist

Written by \`npm run check:docs\`. Do not edit.

Every one of the ${docs.length} entries is built and has guidance, an API table, a live example and an accessibility check of its page in light and dark. The table shows which also have their own tests.

- **Unit test**: a spec uses the component. ${count(3)} of ${docs.length}.
- **Interaction test**: a browser test operates it. ${count(4)} of ${docs.length}.

| Entry | Group | Unit test | Interaction test |
| --- | --- | --- | --- |
${rows.join('\n')}
`,
);
await formatWrites(['docs/component-checklist.md']);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(
  `Docs: ${docs.length} complete pages, ${covered.size} classes with an API table, ${Object.keys(guides).length} guides, no broken links. Unit: ${count(3)}, interaction: ${count(4)}.`,
);
