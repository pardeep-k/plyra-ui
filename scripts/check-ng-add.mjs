/* Runs the `ng add` schematic on new applications in memory. `check-consumer.mjs` does it for real. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { SchematicTestRunner } from '@angular-devkit/schematics/testing/index.js';

const plyra = new SchematicTestRunner(
  'plyra',
  resolve('projects/plyra/schematics/collection.json'),
);
const angular = (name, options, tree) =>
  plyra.runExternalSchematic('@schematics/angular', name, options, tree);
const workspace = () =>
  angular('workspace', { name: 'work', version: '21.2.0', newProjectRoot: 'projects' });
const app = async (options = {}, tree = undefined) =>
  angular('application', { name: 'shop', ...options }, tree ?? (await workspace()));
const add = (tree, options = {}) => plyra.runSchematic('ng-add', options, tree);
const styles = (tree, name = 'shop') =>
  tree.readJson('angular.json').projects[name].architect.build.options.styles;
const PLYRA = 'node_modules/@plyra/ui/styles/plyra.css';

test('sets up a standalone application', async () => {
  const before = styles(await app());
  const tree = await add(await app());
  const config = tree.readText('projects/shop/src/app/app.config.ts');
  assert.match(config, /import \{ providePlyra \} from '@plyra\/ui';/);
  assert.match(config, /providePlyra\(\{ mode: 'system' \}\)/);
  assert.equal(tree.readJson('package.json').dependencies['@angular/cdk'], '^21.2.0');
  assert.ok(tree.readJson('package.json').dependencies['@fontsource/poppins']);
  assert.deepEqual(styles(tree).slice(-1 - before.length), [PLYRA, ...before]);
});

test('sets up an application with NgModules', async () => {
  const tree = await add(await app({ standalone: false }));
  const module = tree.files.find((f) => /app[.-]module\.ts$/.test(f));
  assert.match(tree.readText(module), /providers: \[[^\]]*providePlyra\(/);
});

test('writes the chosen look, and leaves out what was refused', async () => {
  const before = styles(await app());
  const tree = await add(await app(), { preset: 'berry', fonts: false, utilities: true });
  const config = tree.readText('projects/shop/src/app/app.config.ts');
  assert.match(config, /providePlyra\(\{ mode: 'system', preset: 'berry' \}\)/);
  assert.deepEqual(styles(tree), [PLYRA, PLYRA.replace('plyra.css', 'utilities.css'), ...before]);
  assert.equal(tree.readJson('package.json').dependencies['@fontsource/poppins'], undefined);
});

test('changes nothing the second time', async () => {
  const files = ['angular.json', 'package.json', 'projects/shop/src/app/app.config.ts'];
  const once = await add(await app());
  const before = files.map((f) => once.readText(f));
  const twice = await add(once, { preset: 'forest' });
  assert.deepEqual(
    files.map((f) => twice.readText(f)),
    before,
  );
});

test('asks for the application when there are several, and refuses a library', async () => {
  let tree = await app({ name: 'admin' }, await app());
  await assert.rejects(add(tree), /--project=/);
  tree = await angular('library', { name: 'parts' }, tree);
  await assert.rejects(add(tree, { project: 'parts' }), /is a library/);
  await assert.rejects(add(tree, { project: 'nope' }), /no project called/);
  tree = await add(tree, { project: 'admin' });
  assert.ok(styles(tree, 'admin').includes(PLYRA));
  assert.ok(!styles(tree, 'shop').includes(PLYRA));
});

test('offers every preset the library has', () => {
  const { preset } = JSON.parse(
    readFileSync('projects/plyra/schematics/ng-add/schema.json', 'utf8'),
  ).properties;
  const source = readFileSync('projects/plyra/src/lib/core/presets.ts', 'utf8');
  const names = source
    .match(/type PlPreset = ([^;]+);/)[1]
    .split('|')
    .map((n) => n.trim().slice(1, -1));
  assert.deepEqual(preset.enum, ['default', ...names]);
  assert.deepEqual(
    preset['x-prompt'].items.map((item) => item.value),
    preset.enum,
  );
});
