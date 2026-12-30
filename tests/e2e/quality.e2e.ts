import AxeBuilder from '@axe-core/playwright';
import { Page, expect, test } from '@playwright/test';
import { PLAIN, SLUGS } from './pages';
import { settle } from './settle';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const PAGES = [...PLAIN, ...SLUGS.map((s) => `/components/${s}`)];

function watch(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`page: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
  return errors;
}
async function check(page: Page, rules?: string[]): Promise<string[]> {
  await settle(page);
  const axe = new AxeBuilder({ page });
  const { violations } = await (rules ? axe.withRules(rules) : axe.withTags(TAGS)).analyze();
  return violations.flatMap((v) =>
    v.nodes
      .slice(0, 3)
      .map(
        (n) =>
          `${v.id}: ${n.target.join(' ')} | ${(n.failureSummary ?? '').split('\n')[1]?.trim()}`,
      ),
  );
}

for (const path of PAGES)
  test(`${path} has no errors, passes axe in every theme and fits a phone`, async ({ page }) => {
    const errors = watch(page);
    await page.goto(path);
    await expect(page.locator('h1').first()).toBeVisible();
    expect(await check(page), 'light').toEqual([]);
    for (const [theme, contrast] of [
      ['dark', 'standard'],
      ['light', 'high'],
      ['dark', 'high'],
    ]) {
      await page
        .locator('html')
        .evaluate(
          (e, [t, c]) => (
            e.setAttribute('data-pl-theme', t),
            e.setAttribute('data-pl-contrast', c)
          ),
          [theme, contrast],
        );
      expect(
        await check(
          page,
          theme === 'dark' && contrast === 'standard' ? undefined : ['color-contrast'],
        ),
        `${theme} ${contrast}`,
      ).toEqual([]);
    }
    await page.setViewportSize({ width: 320, height: 720 });
    const wide = () =>
      page.evaluate(() => {
        const limit = document.documentElement.clientWidth;
        return document.documentElement.scrollWidth > limit
          ? [...document.querySelectorAll('main *')]
              .filter((e) => e.getBoundingClientRect().right > limit + 1)
              .slice(0, 4)
              .map((e) => `${e.tagName}.${e.className}`)
          : [];
      });
    // Charts and panes measure themselves again after a resize.
    await expect.poll(wide).toEqual([]);
    expect(errors).toEqual([]);
  });

for (const slug of SLUGS)
  test(`playground ${slug} draws, lists tokens and shows code`, async ({ page }) => {
    const errors = watch(page);
    await page.goto(`/playground/${slug}`);
    await expect(page.locator('.docs-play-frame > *').first()).toBeAttached();
    await expect(
      page.locator('.docs-play-main table').last().locator('tbody tr').first(),
    ).toBeAttached();
    await expect(page.locator('.docs-play-main > pl-code-block')).toContainText(/<|import/);
    expect(errors).toEqual([]);
  });
