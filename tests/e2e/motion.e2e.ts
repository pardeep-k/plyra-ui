import { Page, expect, test } from '@playwright/test';

/** Every other file runs with reduced motion. This one checks what most people see. */
test.use({ reducedMotion: 'no-preference' });

async function open(page: Page, slug: string) {
  await page.addInitScript(() => {
    const seen: string[] = ((window as any).seen = []);
    for (const type of ['animationstart', 'transitionrun'])
      document.addEventListener(
        type,
        (event: any) => seen.push(event.animationName ?? event.propertyName),
        true,
      );
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      seen.push(`glide ${(options as KeyframeAnimationOptions).pseudoElement}`);
      return animate.call(this, frames, options);
    };
  });
  await page.goto(`/components/${slug}`);
  const stage = page.locator('.docs-stage').first();
  await expect(stage).toBeVisible();
  return stage;
}
const seen = (page: Page): Promise<string[]> => page.evaluate(() => (window as any).seen);
/** The animation played, and then nothing was left behind. */
async function left(page: Page, name: string) {
  await expect.poll(() => seen(page)).toContain(name);
  await expect(page.locator('.pl-leaving')).toHaveCount(0);
  await expect(page.locator('.cdk-overlay-container > *')).toHaveCount(0);
}

test('a dialog leaves after focus is back, and out of reach', async ({ page }) => {
  const stage = await open(page, 'dialog');
  const opener = stage.getByRole('button', { name: 'Assign crew' });
  await opener.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.evaluate(() => {
    new MutationObserver((_, observer) => {
      const copy = document.querySelector('.pl-leaving') as HTMLElement | null;
      if (!copy) return;
      observer.disconnect();
      (window as any).copy = [copy.inert, copy.getAttribute('aria-hidden')];
      requestAnimationFrame(() => ((window as any).focus = document.activeElement?.textContent));
    }).observe(document.body, { childList: true, subtree: true });
  });
  await page.keyboard.press('Escape');
  await left(page, 'pl-sink');
  expect(await page.evaluate(() => (window as any).copy)).toEqual([true, 'true']);
  expect(await page.evaluate(() => (window as any).focus)).toContain('Assign crew');
});

test('a dialog opened again at once works', async ({ page }) => {
  const stage = await open(page, 'dialog');
  const opener = stage.getByRole('button', { name: 'Assign crew' });
  for (let i = 0; i < 3; i++) {
    await opener.press('Enter');
    await expect(page.getByRole('dialog')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  await left(page, 'pl-sink');
});

test('a drawer slides out', async ({ page }) => {
  const stage = await open(page, 'drawer');
  await stage.getByRole('button').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await left(page, 'pl-slide-out');
});

for (const [slug, part] of [
  ['popover', '.pl-popover'],
  ['dropdown-menu', '.pl-menu'],
  ['date-picker', '.pl-popover'],
  ['mega-menu', '.pl-mega-panel'],
])
  test(`${slug} fades out, and opens again while it fades`, async ({ page }) => {
    const stage = await open(page, slug);
    const opener =
      slug === 'date-picker'
        ? stage.getByRole('button', { name: 'Choose a date' }).first()
        : stage.getByRole('button').first();
    await opener.click();
    await expect(page.locator(part)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(opener).toHaveAttribute('aria-expanded', 'false');
    await opener.press('Enter');
    await expect(page.locator(`${part}:not(.pl-leaving)`)).toBeVisible();
    await page.waitForTimeout(400);
    await expect(page.locator(part)).toBeVisible();
    await page.keyboard.press('Escape');
    await left(page, 'pl-fade-out');
  });

test('combobox list fades out after a choice', async ({ page }) => {
  const stage = await open(page, 'combobox');
  await stage.getByRole('combobox').first().click();
  await page.getByRole('option').first().click();
  await left(page, 'pl-fade-out');
});

test('tooltip fades out, and shows again', async ({ page }) => {
  const stage = await open(page, 'tooltip');
  const button = stage.getByRole('button').first();
  for (let i = 0; i < 2; i++) {
    await button.focus();
    await expect(page.getByRole('tooltip')).toBeVisible();
    await button.blur();
    await left(page, 'pl-fade-out');
  }
});

test('toast and snackbar leave', async ({ page }) => {
  const stage = await open(page, 'toast');
  await stage.getByRole('button').first().click();
  await page.locator('.pl-toast').getByRole('button', { name: 'Dismiss' }).click();
  await left(page, 'pl-sink');
  await expect(page.locator('.pl-toast')).toHaveCount(0);
});

test('the mark glides in tabs and toggle, but not on first paint', async ({ page }) => {
  let stage = await open(page, 'tabs');
  expect(await seen(page)).not.toContain('glide ::after');
  await stage.getByRole('tab', { name: 'Documents' }).click();
  await expect.poll(() => seen(page)).toContain('glide ::after');
  stage = await open(page, 'toggle');
  await stage.getByRole('radio', { checked: false }).first().click();
  await expect.poll(() => seen(page)).toContain('glide ::before');
});

test('an accordion section grows, and a closed one stays out of the Tab order', async ({
  page,
}) => {
  const stage = await open(page, 'accordion');
  const [open1, closed] = [
    stage.locator('.pl-accordion-heading [aria-expanded=true]').first(),
    stage.locator('.pl-accordion-heading [aria-expanded=false]').first(),
  ];
  const panel = page.locator(`[id="${await closed.getAttribute('aria-controls')}"]`);
  await expect(panel).toBeHidden();
  expect((await panel.boundingBox())?.height ?? 0).toBe(0);
  await closed.click();
  await expect.poll(() => seen(page)).toContain('grid-template-rows');
  await expect(panel).toBeVisible();
  await expect(open1).toBeVisible();
});

test('a button shows and says that the work is done', async ({ page }) => {
  const stage = await open(page, 'button');
  await stage.getByRole('button', { name: 'Save changes' }).click();
  await expect(stage.getByRole('button', { name: 'Saved' })).toHaveAttribute(
    'data-outcome',
    'done',
  );
  await expect(page.locator('.cdk-live-announcer-element')).toHaveText('Done');
  await expect(stage.getByRole('button', { name: 'Save changes' })).toBeVisible();
});

test('reduced motion leaves no copy and no glide', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const stage = await open(page, 'dialog');
  await stage.getByRole('button', { name: 'Assign crew' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await seen(page)).not.toContain('pl-sink');
  const tabs = await open(page, 'tabs');
  await tabs.getByRole('tab', { name: 'Documents' }).click();
  await expect(tabs.getByRole('tab', { name: 'Documents' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  expect(await seen(page)).not.toContain('glide ::after');
});

test('home: the booking plays once, and stops when someone touches it', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  const demo = page.locator('docs-booking');
  await expect(demo.getByRole('button', { name: 'Stop' })).toBeVisible();
  await expect(demo.locator('pl-card')).toHaveJSProperty('inert', true);
  // Nothing around the form may jump while it plays.
  await page.evaluate(() => {
    const card = document.querySelector<HTMLElement>('docs-booking pl-card')!;
    const heights = ((window as any).heights = new Set([card.offsetHeight]));
    new ResizeObserver(() => heights.add(card.offsetHeight)).observe(card);
  });
  await expect(demo.getByText('Booked').first()).toBeVisible({ timeout: 15000 });
  await expect(demo.getByText('not free any more')).toHaveCount(0);
  expect(await page.evaluate(() => [...(window as any).heights].length)).toBe(1);
  await expect(demo.locator('pl-card')).toHaveJSProperty('inert', false);
  await demo.getByRole('button', { name: 'Play it' }).click();
  await expect(demo.locator('pl-card')).toHaveJSProperty('inert', true);
  await demo.locator('.docs-layer-screen').hover();
  await page.mouse.move(700, 300);
  await expect(demo.locator('pl-card')).toHaveJSProperty('inert', false);
  await expect(demo.getByRole('radio', { name: '10:00 AM' })).toBeEnabled();
  expect(errors).toEqual([]);
});

test('home: on a phone the booking waits until it is in view', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 560 });
  await page.goto('/');
  const demo = page.locator('docs-booking');
  await page.waitForTimeout(600);
  await expect(demo).not.toHaveClass(/docs-seen/);
  await demo.locator('.docs-demo-bar').scrollIntoViewIfNeeded();
  await expect(demo).toHaveClass(/docs-seen/);
  await expect(demo).toHaveCSS('opacity', '1');
  await expect(demo.getByRole('button', { name: 'Stop' })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(0);
});

test('home: everything below the fold arrives, and themes can change quickly', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  for (const name of ['Cobalt', 'Berry', 'Forest'])
    await page.locator('.docs-preset', { hasText: name }).click({ force: true, noWaitAfter: true });
  await expect(page.getByRole('radio', { name: 'Forest' })).toBeChecked();
  await expect(page.locator('html')).toHaveCSS('--pl-primary', '#1d7a46');
  for (const part of await page.locator('[docsWake]').all()) {
    await part.scrollIntoViewIfNeeded();
    await expect(part).toHaveCSS('opacity', '1');
  }
  expect(errors).toEqual([]);
});
