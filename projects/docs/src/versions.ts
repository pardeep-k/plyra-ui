import { version } from '../../plyra/package.json';

/** The version these docs describe. */
export const CURRENT = version;
/** Docs of earlier versions, newest first. Each one is its own site with the same addresses. */
export const EARLIER: { version: string; url: string }[] = [
  { version: '1.0.0', url: 'https://plyra-ui-v1-0-0.vercel.app' },
];
