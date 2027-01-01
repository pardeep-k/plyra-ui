import { TestBed } from '@angular/core/testing';
import { contrastRatio, createBrand, createIntent, createScale, isHexColor } from './color';
import { PL_PRESETS } from './presets';
import { PlTheme, providePlyra } from './theme';
import { PL_FOUNDATIONS, PL_THEMES } from './tokens';

describe('colour', () => {
  it('measures contrast as WCAG does', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });
  it('accepts only six-digit hex', () => {
    expect(isHexColor('#0a5d71')).toBe(true);
    for (const bad of ['#fff', 'red', '0a5d71', '#0a5d7', '#0a5d71; color: red'])
      expect(isHexColor(bad)).toBe(false);
    expect(() => createScale('red')).toThrow();
  });
  it('gets darker with every step', () => {
    const steps = Object.values(createScale('#c2185b')).map((c) => contrastRatio(c, '#ffffff'));
    expect([...steps].sort((a, b) => a - b)).toEqual(steps);
  });
  it('keeps brand text readable for any hue, in light and dark', () => {
    const failures: string[] = [];
    for (const hex of [
      '#ffe600',
      '#00ff66',
      '#ff0000',
      '#0000ff',
      '#00ffff',
      '#ff00ff',
      '#888888',
      '#000000',
      '#ffffff',
      '#c2185b',
      '#f57c00',
      '#0a5d71',
    ])
      for (const dark of [false, true]) {
        const v = createIntent('primary', hex, dark);
        const surface = PL_THEMES[dark ? 'dark' : 'light'].surface;
        const pairs = {
          solid: [v['--pl-on-primary'], v['--pl-primary']],
          hover: [v['--pl-on-primary'], v['--pl-primary-hover']],
          active: [v['--pl-on-primary'], v['--pl-primary-active']],
          text: [v['--pl-primary-fg'], surface],
          soft: [v['--pl-primary-fg'], v['--pl-primary-soft']],
          softHover: [v['--pl-primary-fg'], v['--pl-primary-soft-hover']],
        };
        if (contrastRatio(v['--pl-primary'], surface) < 3) failures.push(`${hex} hard to see`);
        for (const [name, [a, b]] of Object.entries(pairs))
          if (contrastRatio(a, b) < 4.5)
            failures.push(
              `${hex} ${dark ? 'dark' : 'light'} ${name} ${contrastRatio(a, b).toFixed(2)}`,
            );
      }
    expect(failures).toEqual([]);
  });
  it('uses the exact colour when it is easy to see', () => {
    for (const hex of ['#ff5c4d', '#c2185b', '#0a5d71'])
      expect(createIntent('primary', hex, false)['--pl-primary']).toBe(hex);
    expect(createIntent('primary', '#ffe600', false)['--pl-primary']).not.toBe('#ffe600');
  });
  it('keeps text readable on greys of any tint', () => {
    const failures: string[] = [];
    for (const neutral of ['#ffe600', '#00ff66', '#ff0000', '#0000ff', '#ff00ff', '#7a4b2a'])
      for (const dark of [false, true]) {
        const v = createBrand({ neutral }, { dark });
        for (const bg of ['bg', 'surface', 'surface-sunken', 'surface-raised'])
          for (const [fg, min] of [
            ['fg', 4.5],
            ['fg-muted', 4.5],
            ['fg-subtle', 4.5],
            ['border-control', 3],
          ] as const) {
            const got = contrastRatio(v[`--pl-${fg}`], v[`--pl-${bg}`]);
            if (got < min) failures.push(`${neutral} ${dark} ${fg} on ${bg} ${got.toFixed(2)}`);
          }
        for (const step of ['', '-hover', '-active'])
          if (contrastRatio(v['--pl-on-action'], v[`--pl-action${step}`]) < 4.5)
            failures.push(`${neutral} ${dark} action${step}`);
      }
    expect(failures).toEqual([]);
  });
  it('leaves high contrast black and white, with 7:1 brand text', () => {
    expect(createBrand({ neutral: '#7a4b2a' }, { high: true })).toEqual({});
    for (const dark of [false, true]) {
      const v = createBrand({ primary: '#ff5c4d' }, { dark, high: true });
      expect(v['--pl-focus']).toBeUndefined();
      expect(contrastRatio(v['--pl-primary-fg'], dark ? '#000000' : '#ffffff')).toBeGreaterThan(7);
    }
  });
});

describe('tokens', () => {
  it('gives every theme the same roles', () => {
    const roles = Object.keys(PL_THEMES.light).sort();
    for (const theme of Object.values(PL_THEMES)) expect(Object.keys(theme).sort()).toEqual(roles);
  });
  it('has no empty value', () => {
    for (const group of Object.values(PL_FOUNDATIONS))
      for (const value of Object.values(group)) expect(value).not.toBe('');
  });
});

describe('PlTheme', () => {
  const root = document.documentElement;
  const start = (config = {}) => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [providePlyra(config)] });
    const theme = TestBed.inject(PlTheme);
    TestBed.tick();
    return theme;
  };
  beforeEach(() => localStorage.clear());

  it('writes the settings to the document and remembers them', () => {
    const theme = start({ mode: 'light' });
    theme.mode.set('dark');
    theme.density.set('compact');
    TestBed.tick();
    expect(root.dataset['plTheme']).toBe('dark');
    expect(root.dataset['plDensity']).toBe('compact');
    expect(start({ mode: 'light' }).mode()).toBe('dark');
  });
  it('saves a choice made just before the page closes', () => {
    start({ mode: 'light' }).mode.set('dark');
    window.dispatchEvent(new Event('pagehide'));
    expect(localStorage.getItem('pl-theme')).toContain('"mode":"dark"');
  });
  it('does not undo a newer choice from another tab when it closes', () => {
    start({ mode: 'light' });
    localStorage.setItem('pl-theme', '{"mode":"dark"}');
    window.dispatchEvent(new Event('pagehide'));
    expect(localStorage.getItem('pl-theme')).toBe('{"mode":"dark"}');
  });
  it('ignores damaged saved settings', () => {
    for (const bad of ['{', 'null', '7', '{"mode":"purple"}']) {
      localStorage.setItem('pl-theme', bad);
      expect(start({ mode: 'light' }).mode()).toBe('light');
    }
  });
  it('can be told not to save', () => {
    start({ storageKey: null }).mode.set('dark');
    TestBed.tick();
    expect(localStorage.length).toBe(0);
  });
  it('applies and removes brand colours and tokens', () => {
    const theme = start({ mode: 'light' });
    theme.setColor('primary', '#c2185b');
    theme.setToken('radius-md', '12px');
    TestBed.tick();
    const sheet = () => document.querySelector('style[data-pl=brand]')!.textContent;
    expect(sheet()).toContain('--pl-primary:#c2185b');
    expect(root.style.getPropertyValue('--pl-radius-md')).toBe('12px');
    theme.reset();
    TestBed.tick();
    expect(sheet()).toBe('');
    expect(root.style.getPropertyValue('--pl-radius-md')).toBe('');
  });
  it('fills the main button with ink unless told otherwise', () => {
    start();
    expect(root.dataset['plAction']).toBe('ink');
    start({ action: 'brand' });
    expect(root.dataset['plAction']).toBe('brand');
  });
  it('starts from a preset, and lets the app change single values', () => {
    const theme = start({
      preset: 'cobalt',
      density: 'spacious',
      colors: { primary: '#c2185b' },
      tokens: { 'radius-md': '9px' },
    });
    expect(theme.density()).toBe('spacious');
    expect(theme.colors()).toEqual({ primary: '#c2185b', neutral: '#5a6b8a' });
    expect(theme.tokens()).toEqual({ ...PL_PRESETS.cobalt.tokens, 'radius-md': '9px' });
    theme.setColor('primary', '#000000');
    theme.action.set('brand');
    theme.reset();
    expect(theme.colors().primary).toBe('#c2185b');
    expect(theme.action()).toBe('ink');
  });
  it('keeps a density the person chose over the one in the preset', () => {
    localStorage.setItem('pl-theme', '{"density":"comfortable"}');
    expect(start({ preset: 'cobalt' }).density()).toBe('comfortable');
  });
  it('only uses tokens that exist in presets', () => {
    const known = Object.values(PL_FOUNDATIONS).flatMap((group) => Object.keys(group));
    for (const { tokens } of Object.values(PL_PRESETS))
      for (const name of Object.keys(tokens ?? {})) expect(known).toContain(name);
  });
  it('skips a colour that is not hex', () => {
    const theme = start();
    theme.setColor('primary', 'url(x)');
    expect(theme.overrides()).toEqual({});
  });
});
