import { expect, test } from '@playwright/test';
import { PL_THEMES } from '../../projects/plyra/src/lib/core/tokens';

const CASES = [
  { theme: 'light', contrast: 'standard', key: 'light' },
  { theme: 'dark', contrast: 'standard', key: 'dark' },
  { theme: 'light', contrast: 'high', key: 'highContrastLight' },
  { theme: 'dark', contrast: 'high', key: 'highContrastDark' },
] as const;

for (const { theme, contrast, key } of CASES)
  for (const from of ['attribute', 'device'] as const)
    test(`${theme} ${contrast} from the ${from} gives the published value of every role`, async ({
      page,
    }) => {
      if (from === 'device')
        await page.emulateMedia({
          colorScheme: theme,
          contrast: contrast === 'high' ? 'more' : 'no-preference',
        });
      const [mode, level] = from === 'device' ? ['system', 'system'] : [theme, contrast];
      await page.addInitScript(
        ([m, c]) => localStorage.setItem('pl-theme', JSON.stringify({ mode: m, contrast: c })),
        [mode, level],
      );
      await page.goto('/icons');
      const expected = PL_THEMES[key];
      const wrong = await page.evaluate((roles) => {
        const probe = document.body.appendChild(document.createElement('i'));
        const color = (value: string) => {
          probe.style.color = '';
          probe.style.color = value;
          return getComputedStyle(probe).color;
        };
        return Object.entries(roles)
          .filter(([role, value]) => color(`var(--pl-${role})`) !== color(value))
          .map(([role, value]) => `${role}: ${color(`var(--pl-${role})`)} instead of ${value}`);
      }, expected);
      expect(wrong).toEqual([]);
    });
