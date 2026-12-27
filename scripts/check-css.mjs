/* Fails when component CSS uses a raw colour, or any CSS or template uses a --kl-* variable that does not exist. */
import { readFileSync, readdirSync } from 'node:fs';
const dir = 'projects/keel/styles/';
const read = (f) => readFileSync(f, 'utf8');
const files = readdirSync(dir).filter((f) => f.endsWith('.css'));
const defined = new Set(
  files.flatMap((f) => [...read(dir + f).matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1])),
);
const sources = readdirSync('projects/keel/src/lib', { recursive: true })
  .filter((f) => f.endsWith('.ts'))
  .map((f) => `projects/keel/src/lib/${f}`);
for (const f of sources)
  for (const m of read(f).matchAll(/\[style\.(--[\w-]+)/g)) defined.add(m[1]);
const problems = [];
const check = (name, text) => {
  text.split('\n').forEach((line, i) => {
    for (const m of line.matchAll(/var\((--[\w-]+)(\s*,)?/g))
      if (!defined.has(m[1]) && !m[2]) problems.push(`${name}:${i + 1} unknown variable ${m[1]}`);
  });
};
for (const f of files) {
  const text = read(dir + f);
  check(f, text);
  if (f === 'tokens.css') continue;
  text.split('\n').forEach((line, i) => {
    if (/#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|oklch)a?\(/i.test(line))
      problems.push(`${f}:${i + 1} raw colour`);
    if (/font-size:\s*\d*\.?\d+px|z-index:\s*-?\d|border-radius:\s*[1-9]/.test(line))
      problems.push(`${f}:${i + 1} raw size where a token exists`);
  });
}
check(
  'docs.css',
  (() => {
    try {
      return read('projects/docs/src/docs.css');
    } catch {
      return '';
    }
  })(),
);
// Every kl- class written in a template or a guide must exist.
const classes = new Set(
  files.flatMap((f) =>
    [...read(dir + f).matchAll(/\.(kl-(?:[\w-]|\\:)+)/g)].map((m) => m[1].replace('\\:', ':')),
  ),
);
const pages = readdirSync('projects/docs/src', { recursive: true })
  .filter((f) => f.endsWith('.ts') && !f.includes('generated'))
  .map((f) => `projects/docs/src/${f}`)
  .concat(readdirSync('docs').map((f) => `docs/${f}`));
for (const f of pages)
  for (const m of read(f).matchAll(/\sclass="([^"]*)"/g))
    for (const name of m[1].split(/\s+/))
      if (name.startsWith('kl-') && !classes.has(name)) problems.push(`${f}: no class ${name}`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`CSS: ${files.length} files use only defined tokens; no raw colours in components.`);
