/* `ng add @plyra/ui`: installs the matching Angular CDK, adds the styles and provides the theme.
   Plain CommonJS, because the Angular CLI loads it as it is. Running it again changes nothing. */
const { createRequire } = require('node:module');
const { join } = require('node:path');
const { peerDependencies } = require('../../package.json');

// The helpers come from the application's own CLI, so they match its version and add no dependency.
const fromApp = createRequire(join(process.cwd(), 'package.json'));
const fromCli = createRequire(fromApp.resolve('@angular/cli/package.json'));
const { SchematicsException, chain } = fromCli('@angular-devkit/schematics');
const { ExistingBehavior, addDependency, addRootProvider, readWorkspace, updateWorkspace } =
  fromCli('@schematics/angular/utility');

const FONTS = { '@fontsource/poppins': '^5.3.1', '@fontsource-variable/archivo': '^5.0.0' };
const FONT_STYLES = [
  ...[400, 500, 600, 700].map((weight) => `node_modules/@fontsource/poppins/${weight}.css`),
  'node_modules/@fontsource-variable/archivo/index.css',
];
const STYLES = 'node_modules/@plyra/ui/styles/plyra.css';
const UTILITIES = 'node_modules/@plyra/ui/styles/utilities.css';

/* The CDK is an optional peer only so that npm does not pick one itself: it takes the newest, and then
   refuses to install in an older Angular. Plyra does need it, so it is added here. */
/** The part of Plyra's CDK range that has the same major version as the application's Angular. */
function cdkRange(angular) {
  const major = angular.split('.')[0];
  const ranges = peerDependencies['@angular/cdk'].split('||').map((range) => range.trim());
  const range = ranges.find((r) => r.replace(/^\D+/, '').split('.')[0] === major);
  if (!range)
    throw new SchematicsException(
      `Plyra does not support Angular ${angular}. It needs ${ranges.join(' or ')}.`,
    );
  return range;
}

function findApplication(workspace, name) {
  const isApp = (project) => project.extensions.projectType === 'application';
  const apps = [...workspace.projects].filter(([, project]) => isApp(project)).map(([key]) => key);
  const chosen = name ?? (apps.length === 1 ? apps[0] : undefined);
  if (!chosen)
    throw new SchematicsException(
      `Say which application to add Plyra to, such as --project=${apps[0] ?? 'my-app'}.`,
    );
  const project = workspace.projects.get(chosen);
  if (!project) throw new SchematicsException(`There is no project called "${chosen}".`);
  if (!isApp(project))
    throw new SchematicsException(
      `"${chosen}" is a library. Use --project to name an application.`,
    );
  if (!project.targets.get('build'))
    throw new SchematicsException(`"${chosen}" has no build target to add the styles to.`);
  return [chosen, project];
}

function hasProvider(tree, project) {
  let found = false;
  tree.getDir(project.sourceRoot ?? join(project.root, 'src')).visit((path) => {
    found ||= path.endsWith('.ts') && /\bprovidePlyra\s*\(/.test(tree.readText(path));
  });
  return found;
}

/** Plyra goes first, so the application's own styles can build on it. */
const addStyles = (name, wanted) =>
  updateWorkspace((workspace) => {
    const build = workspace.projects.get(name).targets.get('build');
    build.options ??= {};
    const styles = build.options.styles ?? [];
    const present = styles.map((style) => (typeof style === 'string' ? style : style.input));
    const has = (file) => present.some((p) => p.replace(/^\.?\//, '') === file);
    build.options.styles = [...wanted.filter((file) => !has(file)), ...styles];
  });

exports.ngAdd =
  ({ project: wanted, preset = 'default', fonts = true, utilities = false }) =>
  async (tree, context) => {
    const [name, project] = findApplication(await readWorkspace(tree), wanted);
    const existing = ExistingBehavior.Skip;
    const rules = [
      addDependency('@angular/cdk', cdkRange(fromApp('@angular/core/package.json').version), {
        existing,
      }),
      ...Object.entries(fonts ? FONTS : {}).map(([font, range]) =>
        addDependency(font, range, { existing }),
      ),
      addStyles(name, [...(fonts ? FONT_STYLES : []), STYLES, ...(utilities ? [UTILITIES] : [])]),
    ];
    if (hasProvider(tree, project))
      context.logger.info('providePlyra is already there, so its settings stay as they are.');
    else {
      const look = preset === 'default' ? '' : `, preset: '${preset}'`;
      rules.push(
        addRootProvider(
          name,
          ({ code, external }) =>
            code`${external('providePlyra', '@plyra/ui')}({ mode: 'system'${look} })`,
        ),
      );
    }
    return chain(rules);
  };
