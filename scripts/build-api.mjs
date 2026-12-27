/* Reads the library source and example files, and writes what the docs site shows:
   generated/api.ts (inputs and outputs), generated/sources.ts (example code) and generated/guides.ts (docs/*.md). */
import ts from 'typescript';
import { formatWrites } from './format.mjs';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const LIB = 'projects/plyra/src/lib';
const parse = (file) =>
  ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
const doc = (node) =>
  (node.jsDoc?.at(-1)?.comment ?? '')
    .toString()
    .replace(/\s*\n\s*/g, ' ')
    .trim();
const files = readdirSync(LIB, { recursive: true })
  .filter((f) => f.endsWith('.ts') && !f.endsWith('.spec.ts'))
  .map((f) => `${LIB}/${f.replaceAll('\\', '/')}`);

const classes = new Map();
const unions = {};
const interfaces = {};
const decoratorOf = (node) =>
  ts
    .getDecorators(node)
    ?.map((d) => d.expression)
    .find(
      (e) => ts.isCallExpression(e) && ['Component', 'Directive'].includes(e.expression.getText()),
    );

function member(node) {
  let call = node.initializer;
  if (!call || !ts.isCallExpression(call)) return null;
  const callee = call.expression.getText();
  const [kind, required] = callee.split('.');
  if (!['input', 'model', 'output'].includes(kind)) return null;
  if (
    node.modifiers?.some((m) =>
      [ts.SyntaxKind.ProtectedKeyword, ts.SyntaxKind.PrivateKeyword].includes(m.kind),
    )
  )
    return null;
  const options = call.arguments.at(-1);
  const optionText = options && ts.isObjectLiteralExpression(options) ? options.getText() : '';
  const first = call.arguments[0];
  const hasDefault = kind !== 'output' && !required && first;
  let type = call.typeArguments?.[0]?.getText() ?? '';
  if (!type && optionText.includes('booleanAttribute')) type = 'boolean';
  if (!type && optionText.includes('numberAttribute')) type = 'number';
  if (!type && first)
    type = /^['"`]/.test(first.getText())
      ? 'string'
      : /^-?[\d.]+$/.test(first.getText())
        ? 'number'
        : /^(true|false)$/.test(first.getText())
          ? 'boolean'
          : '';
  if (kind === 'output') type ||= 'void';
  const value = hasDefault ? first.getText() : undefined;
  return {
    name: optionText.match(/alias: '(\w+)'/)?.[1] ?? node.name.getText(),
    kind,
    type: type.replace(/\s+/g, ' ') || 'unknown',
    required: required === 'required',
    default: value && value.length < 60 ? value : undefined,
    doc: doc(node),
  };
}

for (const file of files) {
  ts.forEachChild(parse(file), (node) => {
    const exported = node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (ts.isTypeAliasDeclaration(node) && /^(['"][\w -]*['"]|\s|\|)+$/.test(node.type.getText()))
      unions[node.name.text] = [...node.type.getText().matchAll(/'([^']*)'/g)].map((m) => m[1]);
    if (ts.isInterfaceDeclaration(node) && exported)
      interfaces[node.name.text] = node.getText().replace(/^export /, '');
    if (!ts.isClassDeclaration(node) || !node.name) return;
    const call = decoratorOf(node);
    const selector =
      call?.arguments[0]?.properties?.find((p) => p.name?.getText() === 'selector')?.initializer
        .text ?? '';
    const parent = node.heritageClauses
      ?.find((h) => h.token === ts.SyntaxKind.ExtendsKeyword)
      ?.types[0].expression.getText();
    classes.set(node.name.text, {
      name: node.name.text,
      selector,
      exported,
      doc: doc(node),
      parent,
      file,
      members: node.members.filter(ts.isPropertyDeclaration).map(member).filter(Boolean),
    });
  });
}
const inherited = (c) =>
  c?.parent && classes.has(c.parent)
    ? [...classes.get(c.parent).members, ...inherited(classes.get(c.parent))]
    : [];
const api = {};
for (const c of classes.values()) {
  if (!c.exported || !c.selector) continue;
  const own = new Set(c.members.map((m) => m.name));
  const members = [...c.members, ...inherited(c).filter((m) => !own.has(m.name))].map((m) => {
    const values =
      unions[m.type] ??
      (/^('[\w -]*'\s*\|?\s*)+$/.test(m.type)
        ? [...m.type.matchAll(/'([^']*)'/g)].map((x) => x[1])
        : undefined);
    return { ...m, ...(values ? { values } : {}) };
  });
  members.sort(
    (a, b) =>
      Number(b.required) - Number(a.required) || (a.kind === 'output') - (b.kind === 'output'),
  );
  const used = Object.keys(interfaces).filter((name) =>
    members.some((m) => new RegExp(`\\b${name}\\b`).test(m.type)),
  );
  api[c.name] = {
    name: c.name,
    selector: c.selector,
    doc: c.doc,
    members,
    types: used.map((name) => interfaces[name]),
  };
}

const sources = {};
const EX = 'projects/docs/src/examples';
for (const f of readdirSync(EX).filter((f) => f.endsWith('.ts') && f !== 'index.ts')) {
  const file = parse(`${EX}/${f}`);
  const imports = file.statements.filter(ts.isImportDeclaration);
  const consts = new Map(
    file.statements
      .filter(ts.isVariableStatement)
      .flatMap((s) => s.declarationList.declarations.map((d) => [d.name.getText(), s.getText()])),
  );
  for (const node of file.statements) {
    if (!ts.isClassDeclaration(node) || !node.name?.text.startsWith('Ex')) continue;
    const body = node.getText();
    const uses = (name, text) => new RegExp(`\\b${name}\\b`).test(text);
    const data = [...consts].filter(([name]) => uses(name, body)).map(([, text]) => text);
    const all = [body, ...data].join('\n');
    const lines = imports
      .map((i) => {
        const names = (i.importClause?.namedBindings?.elements ?? [])
          .map((e) => e.name.text)
          .filter((n) => uses(n, all));
        return names.length
          ? `import { ${names.join(', ')} } from '${i.moduleSpecifier.text}';`
          : '';
      })
      .filter(Boolean);
    sources[node.name.text] = [...lines, '', ...data, ...(data.length ? [''] : []), body].join(
      '\n',
    );
  }
}

/* A small Markdown reader: headings, paragraphs, lists, tables, code blocks, links and inline code. */
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const inline = (s) =>
  esc(s)
    .replace(/`([^`]+)`/g, '<code class="pl-code">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^\w]+/g, '-')
    .replace(/^-|-$/g, '');
function markdown(text) {
  const out = [];
  const lines = text.replaceAll('\r', '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    if (line.startsWith('```')) {
      const lang = line.slice(3) || 'text';
      const code = [];
      while (!lines[++i].startsWith('```')) code.push(lines[i]);
      out.push({ code: code.join('\n'), lang });
    } else if (/^#{1,4} /.test(line)) {
      const level = line.indexOf(' ');
      const title = line.slice(level + 1);
      if (level > 1) out.push(`<h${level} id="${slug(title)}">${inline(title)}</h${level}>`);
    } else if (/^(- |\d+\. )/.test(line)) {
      const tag = line.startsWith('-') ? 'ul' : 'ol';
      const items = [line.replace(/^(- |\d+\. )/, '')];
      while (/^(- |\d+\. |  \S)/.test(lines[i + 1] ?? '')) {
        const next = lines[++i];
        if (next.startsWith('  ')) items[items.length - 1] += ` ${next.trim()}`;
        else items.push(next.replace(/^(- |\d+\. )/, ''));
      }
      out.push(`<${tag}>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</${tag}>`);
    } else if (line.startsWith('|')) {
      const rows = [line];
      while (lines[i + 1]?.startsWith('|')) rows.push(lines[++i]);
      const cells = (row) =>
        row
          .replace(/^\||\|\s*$/g, '')
          .split(/(?<!\\)\|/)
          .map((c) => inline(c.trim().replaceAll('\\|', '|')));
      out.push(
        `<table class="pl-table"><thead><tr>${cells(rows[0])
          .map((c) => `<th scope="col">${c}</th>`)
          .join('')}</tr></thead><tbody>${rows
          .slice(2)
          .map(
            (r) =>
              `<tr>${cells(r)
                .map((c) => `<td>${c}</td>`)
                .join('')}</tr>`,
          )
          .join('')}</tbody></table>`,
      );
    } else {
      const part = [line];
      while (lines[i + 1]?.trim() && !/^(#|- |\d+\. |\||```)/.test(lines[i + 1]))
        part.push(lines[++i]);
      out.push(`<p>${inline(part.join(' '))}</p>`);
    }
  }
  // Join neighbouring HTML so each block is either prose or code.
  return out.reduce(
    (all, x) => (
      typeof x === 'string' && all.at(-1)?.html
        ? (all.at(-1).html += x)
        : all.push(typeof x === 'string' ? { html: x } : x),
      all
    ),
    [],
  );
}
const guides = {};
for (const f of [
  ...readdirSync('docs')
    .filter((f) => f.endsWith('.md'))
    .map((f) => `docs/${f}`),
  'CHANGELOG.md',
  'CONTRIBUTING.md',
]) {
  let text;
  try {
    text = readFileSync(f, 'utf8');
  } catch {
    continue;
  }
  guides[f.replace(/^docs\/|\.md$/g, '').toLowerCase()] = {
    title: text.match(/^# (.+)/m)?.[1] ?? f,
    blocks: markdown(text),
  };
}

const OUT = 'projects/docs/src/generated';
mkdirSync(OUT, { recursive: true });
const head = '/* Generated by scripts/build-api.mjs. Do not edit. */\n';
writeFileSync(
  `${OUT}/api.ts`,
  `${head}export interface ApiMember { name: string; kind: 'input' | 'model' | 'output'; type: string; required: boolean; default?: string; doc: string; values?: string[] }
export interface ApiEntry { name: string; selector: string; doc: string; members: ApiMember[]; types: string[] }
export const API = ${JSON.stringify(api, null, 1)} as unknown as Record<string, ApiEntry>;\n`,
);
writeFileSync(
  `${OUT}/sources.ts`,
  `${head}export const SOURCES: Record<string, string> = ${JSON.stringify(sources, null, 1)};\n`,
);
writeFileSync(
  `${OUT}/guides.ts`,
  `${head}export interface GuideBlock { html?: string; code?: string; lang?: string }
export const GUIDES: Record<string, { title: string; blocks: GuideBlock[] }> = ${JSON.stringify(guides, null, 1)};\n`,
);
await formatWrites([`${OUT}/api.ts`, `${OUT}/sources.ts`, `${OUT}/guides.ts`]);
const undocumented = Object.values(api).flatMap((c) => [
  ...(c.doc ? [] : [c.name]),
  ...c.members
    .filter((m) => m.type === 'unknown')
    .map((m) => `${c.name}.${m.name} has no readable type`),
]);
if (undocumented.length) {
  console.error(`Undocumented: ${undocumented.join(', ')}`);
  process.exit(1);
}
console.log(
  `API: ${Object.keys(api).length} components and directives, ${Object.keys(sources).length} examples, ${Object.keys(guides).length} guides.`,
);
