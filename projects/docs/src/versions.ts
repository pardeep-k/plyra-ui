import { peerDependencies, version } from '../../plyra/package.json';

/** The version these docs describe. */
export const CURRENT = version;
/** Angular versions this one installs in, such as "21, 22". Read from the package, so it cannot go stale. */
export const ANGULAR = [...peerDependencies['@angular/core'].matchAll(/\^(\d+)/g)]
  .map((m) => m[1])
  .join(', ');
/** Docs of earlier versions, newest first. Each one is its own site with the same addresses. */
export const EARLIER: { version: string; angular: string; url: string }[] = [
  { version: '1.0.0', angular: '21', url: 'https://plyra-ui-v1-0-0.vercel.app' },
];
