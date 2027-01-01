import type { PlThemeConfig } from './theme';

/** A ready-made look: colours, corners, density and font chosen to go together. */
export type PlPreset = 'cobalt' | 'harbour' | 'forest' | 'berry';

/** What each preset sets. Spread one to build your own. */
export const PL_PRESETS: Record<
  PlPreset,
  Pick<PlThemeConfig, 'colors' | 'action' | 'density' | 'tokens'>
> = {
  cobalt: {
    colors: { primary: '#1f5fd6', neutral: '#5a6b8a' },
    action: 'ink',
    density: 'compact',
    tokens: {
      'radius-sm': '2px',
      'radius-md': '4px',
      'radius-lg': '6px',
      'font-sans': "'Archivo Variable', sans-serif",
    },
  },
  harbour: {
    colors: { primary: '#0a7d94', neutral: '#3f6f80' },
    action: 'brand',
    density: 'comfortable',
    tokens: {},
  },
  forest: {
    colors: { primary: '#1d7a46', neutral: '#5f7a4a' },
    action: 'brand',
    density: 'comfortable',
    tokens: { 'radius-sm': '4px', 'radius-md': '6px', 'radius-lg': '8px' },
  },
  berry: {
    colors: { primary: '#b0246b', neutral: '#7a5a70' },
    action: 'ink',
    density: 'spacious',
    tokens: { 'radius-sm': '8px', 'radius-md': '14px', 'radius-lg': '20px' },
  },
};
