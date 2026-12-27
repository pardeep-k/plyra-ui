import { readFileSync } from 'node:fs';

const content = readFileSync('projects/docs/src/content.ts', 'utf8');
export const SLUGS = [...content.matchAll(/^ {2}d\(\s*'[^']+',\s*'([^']+)'/gm)].map((m) => m[1]);
export const PLAIN = [
  '/',
  '/tokens',
  '/icons',
  '/theme-builder',
  '/utilities',
  '/components',
  '/category/patterns',
  ...[
    'getting-started',
    'installation',
    'principles',
    'foundations',
    'layouts',
    'accessibility',
    'theming',
    'utilities',
    'developer-guidelines',
    'architecture',
    'contributing',
    'changelog',
    'component-checklist',
  ].map((g) => `/guide/${g}`),
];
