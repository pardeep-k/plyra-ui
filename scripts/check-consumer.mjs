/* Installs the built library in a new Angular app, by hand and with `ng add`, and builds the getting started guide with it. Run `npm run build:lib` first, then pass an Angular version: `node scripts/check-consumer.mjs 22`. */
import { execSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const major = process.argv[2] ?? '';
if (!/^\d+$/.test(major)) throw new Error('Pass an Angular version, such as 22');
const library = resolve('dist/plyra');
if (!existsSync(join(library, 'package.json'))) throw new Error('Run `npm run build:lib` first');
const guide = readFileSync('docs/getting-started.md', 'utf8');
const [app, page] = [...guide.matchAll(/```typescript\r?\n([\s\S]*?)```/g)].map((m) => m[1]);
const work = mkdtempSync(join(tmpdir(), 'plyra-consumer-'));
const run = (command, cwd) => execSync(command, { cwd, stdio: 'inherit' });
try {
  run(`npm pack "${library}" --pack-destination "${work}"`, work);
  const pack = readdirSync(work).find((f) => f.endsWith('.tgz'));
  run(
    `npx --yes @angular/cli@${major} new consumer --defaults --skip-git --skip-tests --style css --ssr false --ai-config none`,
    work,
  );
  const consumer = join(work, 'consumer');
  const added = join(work, 'added');
  cpSync(consumer, added, { recursive: true, verbatimSymlinks: true });
  // A plain install, so npm refuses it when the version range does not cover this Angular.
  run(`npm install "${join(work, pack)}" @angular/cdk@${major}`, consumer);
  const writeGuide = (root) => {
    const src = (name) => join(root, 'src/app', name);
    writeFileSync(src('app.ts'), app);
    writeFileSync(src('new-order.ts'), page);
    writeFileSync(
      src('app.routes.ts'),
      `import { Routes } from '@angular/router';
import { NewOrder } from './new-order';
export const routes: Routes = [{ path: '', component: NewOrder }];
`,
    );
  };
  writeGuide(consumer);
  writeFileSync(
    join(consumer, 'src/app/app.config.ts'),
    `import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { providePlyra } from '@plyra/ui';
import { routes } from './app.routes';
export const appConfig: ApplicationConfig = {
  providers: [provideRouter(routes), providePlyra({ mode: 'system' })],
};
`,
  );
  const config = JSON.parse(readFileSync(join(consumer, 'angular.json'), 'utf8'));
  config.projects.consumer.architect.build.options.styles = [
    'node_modules/@plyra/ui/styles/plyra.css',
    'src/styles.css',
  ];
  writeFileSync(join(consumer, 'angular.json'), JSON.stringify(config));
  run('npx ng build', consumer);

  run(`npx ng add "${join(work, pack)}" --skip-confirmation --defaults --preset=cobalt`, added);
  const text = (file) => readFileSync(join(added, file), 'utf8');
  const cdk = JSON.parse(text('node_modules/@angular/cdk/package.json')).version;
  if (cdk.split('.')[0] !== major) throw new Error(`ng add installed CDK ${cdk}`);
  if (!text('src/app/app.config.ts').includes("preset: 'cobalt'"))
    throw new Error('ng add did not provide Plyra');
  writeGuide(added);
  run('npx ng build', added);
  const css = readdirSync(join(added, 'dist'), { recursive: true }).find((f) =>
    /styles.*\.css$/.test(f),
  );
  if (!css || !text(join('dist', css)).includes('--pl-primary'))
    throw new Error('ng add did not add the styles');
  console.log(
    `Consumer: the packed library installs, adds itself and builds with Angular ${major}.`,
  );
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 5 });
}
