import AxeBuilder from '@axe-core/playwright';
import { Locator, Page, expect, test } from '@playwright/test';
import { settle } from './settle';

/** Opens a component page and returns its first live example. */
async function open(page: Page, slug: string): Promise<Locator> {
  await page.goto(`/components/${slug}`);
  const stage = page.locator('.docs-stage').first();
  await expect(stage).toBeVisible();
  return stage;
}
const passes = async (page: Page) => {
  await settle(page);
  // The focus-trap anchors of Angular CDK are focusable on purpose; they only pass focus on.
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .exclude('.cdk-focus-trap-anchor')
    .analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`))).toEqual(
    [],
  );
};

test('dialog holds focus, closes with Escape and gives focus back', async ({ page }) => {
  const stage = await open(page, 'dialog');
  const opener = stage.getByRole('button', { name: 'Assign crew' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Assign crew' });
  await expect(dialog).toBeVisible();
  await passes(page);
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test('drawer shows its details and closes from its footer', async ({ page }) => {
  const stage = await open(page, 'drawer');
  await stage.getByRole('button', { name: 'Open order' }).click();
  const drawer = page.getByRole('dialog', { name: 'WO-1184' });
  await expect(drawer).toContainText('Calypso');
  await passes(page);
  await drawer.getByRole('button', { name: 'Close' }).last().click();
  await expect(drawer).toBeHidden();
});

test('modal opens from code', async ({ page }) => {
  const stage = await open(page, 'modal');
  await stage.getByRole('button', { name: 'Show shortcuts' }).click();
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('confirmation-dialog needs the typed name', async ({ page }) => {
  const stage = await open(page, 'confirmation-dialog');
  await stage.getByRole('button', { name: 'Delete vessel' }).click();
  const dialog = page.getByRole('alertdialog', { name: 'Delete Calypso?' });
  const final = dialog.getByRole('button', { name: 'Delete vessel' });
  await expect(final).toBeDisabled();
  await dialog.getByRole('textbox').fill('Calypso');
  await final.click();
  await expect(stage.getByRole('status')).toHaveText('Deleted');
});

test('confirmation-dialog waits for the work, and can be tried again', async ({ page }) => {
  const stage = await open(page, 'confirmation-dialog');
  const opener = stage.getByRole('button', { name: 'Send invoice' });
  await opener.click();
  const dialog = page.getByRole('alertdialog', { name: 'Send invoice 2041?' });
  const final = dialog.getByRole('button', { name: 'Send invoice' });
  await final.click();
  await expect(final).toHaveAttribute('aria-busy', 'true');
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(final).toHaveAttribute('aria-busy', 'true');
  await expect(dialog.getByRole('alert')).toContainText('The mail server did not answer');
  await expect(final).toBeFocused();
  await passes(page);
  await final.click();
  await expect(dialog.getByRole('alert')).toBeEmpty();
  await expect(stage.getByRole('status')).toHaveText('Sent');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test('confirmation-dialog goes away with its page, even while it works', async ({ page }) => {
  await page.goto('/components/dialog');
  await page.locator('nav a[href$="/confirmation-dialog"]').first().click();
  const stage = page.locator('.docs-stage').first();
  await stage.getByRole('button', { name: 'Send invoice' }).click();
  const dialog = page.getByRole('alertdialog');
  await dialog.getByRole('button', { name: 'Send invoice' }).click();
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await page.locator('.docs-stage').first().getByRole('button', { name: 'Assign crew' }).click();
  await expect(page.getByRole('dialog', { name: 'Assign crew' })).toBeVisible();
});

test('menu works with the keyboard, including its submenu', async ({ page }) => {
  const stage = await open(page, 'menu');
  await stage.getByRole('button', { name: 'File' }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: /New drawing/ })).toBeFocused();
  await passes(page);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('menuitem', { name: 'PDF' })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('menuitem', { name: 'PDF' })).toHaveCount(0);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(stage.getByRole('status')).toHaveText('PDF');
  await expect(stage.getByRole('button', { name: 'File' })).toBeFocused();
});

test('context-menu opens by pointer and by keyboard', async ({ page }) => {
  const stage = await open(page, 'context-menu');
  const target = stage.getByRole('button');
  await target.click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Copy link' }).click();
  await expect(stage.getByRole('status')).toHaveText('Copy link');
  await target.focus();
  await page.keyboard.press('Shift+F10');
  await expect(page.getByRole('menuitem', { name: 'Open' })).toBeFocused();
});

test('dropdown-menu opens on Enter and closes on Escape', async ({ page }) => {
  const stage = await open(page, 'dropdown-menu');
  const trigger = stage.getByRole('button', { name: 'Noor Haddad' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('popover edits a value and returns focus', async ({ page }) => {
  const stage = await open(page, 'popover');
  await stage.getByRole('button', { name: 'Rename' }).click();
  const box = page.getByRole('dialog', { name: 'Rename dock' }).getByRole('textbox');
  await expect(box).toBeFocused();
  await box.fill('Dock 7');
  await page.keyboard.press('Escape');
  await expect(stage).toContainText('Dock 7');
  await expect(stage.getByRole('button', { name: 'Rename' })).toBeFocused();
});

test('popover next to the screen edge stays fully visible', async ({ page }) => {
  await page.goto('/components/button');
  const settings = page.getByRole('button', { name: 'Display settings' });
  const popover = page.getByRole('dialog', { name: 'Display settings' });
  for (const dir of ['ltr', 'rtl'])
    for (const width of [1366, 768, 320]) {
      await page.setViewportSize({ width, height: 700 });
      await page.evaluate((d) => (document.documentElement.dir = d), dir);
      await settings.click();
      await expect(popover).toBeInViewport({ ratio: 1 });
      await page.keyboard.press('Escape');
      await expect(popover).toHaveCount(0);
    }
});

test('tooltip shows on focus and hides on Escape', async ({ page }) => {
  const stage = await open(page, 'tooltip');
  await stage.getByRole('button', { name: 'Refresh' }).focus();
  await expect(page.getByRole('tooltip')).toHaveText('Checks for new readings');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip')).toHaveCount(0);
});

test('tabs move with arrows and skip the disabled one', async ({ page }) => {
  const stage = await open(page, 'tabs');
  await stage.getByRole('tab', { name: 'Overview' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(stage.getByRole('tabpanel')).toContainText('Three orders are open.');
  await page.keyboard.press('End');
  await expect(stage.getByRole('tab', { name: 'Documents' })).toBeFocused();
});

test('accordion keeps one section open', async ({ page }) => {
  const stage = await open(page, 'accordion');
  await stage.getByRole('button', { name: /How long can I stay/ }).click();
  await expect(stage.getByText('Up to 28 days')).toBeVisible();
  await expect(stage.getByText('Lifting, blocking')).toBeHidden();
});

test('combobox finds and chooses an option', async ({ page }) => {
  const stage = await open(page, 'combobox');
  const box = stage.getByRole('combobox', { name: 'Home port' });
  await box.fill('ham');
  await expect(page.getByRole('option')).toHaveCount(1);
  await passes(page);
  await page.keyboard.press('Enter');
  await expect(box).toHaveValue('Hamburg');
  await expect(page.getByRole('listbox')).toHaveCount(0);
});

test('multi-select adds and removes with the keyboard', async ({ page }) => {
  const stage = await open(page, 'multi-select');
  const box = stage.getByRole('combobox', { name: 'Ports of call' });
  await box.fill('bus');
  await page.keyboard.press('Enter');
  await expect(stage.getByRole('button', { name: /Busan/ })).toBeVisible();
  await box.fill('');
  await page.keyboard.press('Backspace');
  await expect(stage.getByRole('button', { name: /Busan/ })).toHaveCount(0);
});

test('autocomplete keeps text that is not in the list', async ({ page }) => {
  const stage = await open(page, 'autocomplete');
  const box = stage.getByRole('combobox', { name: 'Supplier' });
  await box.fill('New Supplier Ltd');
  await page.keyboard.press('Tab');
  await expect(box).toHaveValue('New Supplier Ltd');
});

test('date-picker opens, moves by key and gives focus back', async ({ page }) => {
  const stage = await open(page, 'date-picker');
  const box = stage.getByRole('textbox').first();
  await box.focus();
  await page.keyboard.press('ArrowDown');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await passes(page);
  await expect(dialog.locator('[role=grid] :focus')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

test('date-range-picker takes a start and an end', async ({ page }) => {
  const stage = await open(page, 'date-range-picker');
  await stage.getByRole('button').first().click();
  const dialog = page.getByRole('dialog');
  const days = dialog.locator(
    '[role=grid] button:not([aria-disabled=true]):not([disabled]), [role=gridcell]:not([aria-disabled=true])',
  );
  await days.nth(9).click();
  await expect(dialog.getByRole('status')).toHaveText('Now choose the end date');
  await days.nth(12).click();
  await expect(dialog).toHaveCount(0);
  await expect(stage.getByRole('button').first()).toContainText('–');
});

test('time-slots skips taken times, and tells when the choice is lost', async ({ page }) => {
  const stage = await open(page, 'time-slots');
  const slot = (name: string) => stage.getByRole('radio', { name });
  await expect(slot('9:00 AM taken')).toBeDisabled();
  await slot('8:00 AM').focus();
  await page.keyboard.press('ArrowRight');
  await expect(slot('10:00 AM')).toBeChecked();
  await expect(slot('10:00 AM')).toBeFocused();
  await passes(page);
  await stage.getByRole('button', { name: 'Let someone else take it' }).click();
  await expect(stage.getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(stage.getByRole('status')).toContainText('10:00 AM: no longer free');
  await passes(page);
  await slot('3:30 PM').check({ force: true });
  await expect(stage.getByRole('status')).toBeEmpty();
});

test('otp-input spreads a pasted code', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const stage = await open(page, 'otp-input');
  await page.evaluate(() => navigator.clipboard.writeText('482913'));
  await stage.getByRole('textbox').first().focus();
  await page.keyboard.press('ControlOrMeta+V');
  await expect(stage.getByRole('textbox').nth(3)).toHaveValue('9');
});

test('input-mask formats while typing', async ({ page }) => {
  const stage = await open(page, 'input-mask');
  const box = stage.getByRole('textbox').first();
  await box.pressSequentially('IMO-90747291');
  await expect(box).toHaveValue('IMO 9074729');
});

test('form-validation moves focus to the summary, and its link to the field', async ({ page }) => {
  const stage = await open(page, 'form-validation');
  await stage.getByRole('button').last().click();
  const link = stage.locator('pl-error-summary a, pl-error-summary button').first();
  await expect(link).toBeVisible();
  await link.click();
  await expect(stage.locator(':focus')).toHaveAttribute('aria-invalid', 'true');
  await passes(page);
});

test('data-grid sorts, selects and moves between cells', async ({ page }) => {
  const stage = await open(page, 'data-grid');
  const hours = stage.getByRole('columnheader', { name: /Hours/ });
  await hours.getByRole('button').click();
  await expect(hours).toHaveAttribute('aria-sort', 'ascending');
  await expect(stage.locator('tbody tr').first()).toContainText('40');
  await stage.getByRole('checkbox', { name: 'Select all rows' }).check();
  await expect(stage.locator('tbody input:checked')).toHaveCount(8);
  await hours.getByRole('button').focus();
  await page.keyboard.press('ArrowDown');
  await expect(stage.locator('tbody tr').first().locator('td').last()).toBeFocused();
  await page.keyboard.press('Control+Home');
  await expect(stage.getByRole('checkbox', { name: 'Select all rows' })).toBeFocused();
});

test('data-grid resizes a column by dragging', async ({ page }) => {
  const stage = await open(page, 'data-grid');
  const head = stage.getByRole('columnheader', { name: /Vessel/ });
  const before = (await head.boundingBox())!;
  await page.mouse.move(before.x + before.width - 2, before.y + 20);
  await page.mouse.down();
  await page.mouse.move(before.x + before.width + 60, before.y + 20, { steps: 4 });
  await page.mouse.up();
  await expect
    .poll(async () => (await head.boundingBox())!.width)
    .toBeGreaterThan(before.width + 25);
});

test('virtualized-table keeps few rows in the page while scrolling to the end', async ({
  page,
}) => {
  const stage = await open(page, 'virtualized-table');
  await stage
    .locator('cdk-virtual-scroll-viewport, .pl-virtual-table [tabindex], [role=table] [tabindex]')
    .first()
    .evaluate((e) => (e.scrollTop = e.scrollHeight));
  await expect(stage.getByText('20000', { exact: true })).toBeVisible();
  expect(await stage.getByRole('row').count()).toBeLessThan(60);
});

test('advanced-data-tables filters and changes many rows', async ({ page }) => {
  const stage = await open(page, 'advanced-data-tables');
  await stage.getByRole('searchbox').fill('brisa');
  await expect(stage.locator('tbody tr')).toHaveCount(3);
  await stage.getByRole('checkbox', { name: 'Select all rows' }).check();
  await stage.getByRole('button', { name: 'Mark as done' }).click();
  await expect(stage.locator('tbody').getByText('Done')).toHaveCount(3);
});

test('tree-view selects with the keyboard', async ({ page }) => {
  const stage = await open(page, 'tree-view');
  await stage.getByRole('treeitem', { name: 'Bow' }).focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(stage.getByRole('treeitem', { name: 'Rudder' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(stage.getByRole('treeitem', { name: 'Rudder' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('drag-and-drop sorts with the pointer', async ({ page }) => {
  const stage = await open(page, 'drag-and-drop');
  const items = stage.getByRole('listitem');
  const [from, to] = [
    (await items.nth(0).getByRole('button').boundingBox())!,
    (await items.nth(2).boundingBox())!,
  ];
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + 10, from.y + 30, { steps: 5 });
  await page.mouse.move(to.x + 10, to.y + to.height - 4, { steps: 8 });
  await page.mouse.up();
  await expect(items.nth(2)).toContainText('Check sea cocks');
});

test('kanban-board moves a card with the keyboard and announces it', async ({ page }) => {
  const stage = await open(page, 'kanban-board');
  await stage.getByText('Replace anodes').locator('xpath=ancestor::*[@tabindex][1]').focus();
  await page.keyboard.press('Alt+ArrowRight');
  await expect(stage.locator('section').nth(1)).toContainText('Replace anodes');
  await expect(page.locator('.cdk-live-announcer-element')).toContainText('Replace anodes');
});

test('split-pane resizes with keys', async ({ page }) => {
  const stage = await open(page, 'split-pane');
  const handle = stage.getByRole('separator');
  const before = Number(await handle.getAttribute('aria-valuenow'));
  await handle.focus();
  await page.keyboard.press('ArrowRight');
  await expect(handle).toHaveAttribute('aria-valuenow', String(before + 2));
});

test('arrow keys and icons follow the reading direction', async ({ page }) => {
  const mirrored = async (slug: string) => {
    const stage = await open(page, slug);
    await stage.evaluate((element) => element.setAttribute('dir', 'rtl'));
    return stage;
  };
  let stage = await mirrored('split-pane');
  const handle = stage.getByRole('separator');
  const before = Number(await handle.getAttribute('aria-valuenow'));
  await handle.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(handle).toHaveAttribute('aria-valuenow', String(before + 2));

  stage = await mirrored('resizable-panels');
  const divider = stage.getByRole('separator').first();
  const share = Number(await divider.getAttribute('aria-valuenow'));
  const box = (await divider.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x - 40, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect
    .poll(async () => Number(await divider.getAttribute('aria-valuenow')))
    .toBeGreaterThan(share);

  stage = await mirrored('data-grid');
  await stage.getByRole('checkbox', { name: 'Select all rows' }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(stage.getByRole('columnheader').nth(1).locator(':focus')).toHaveCount(1);

  stage = await mirrored('kanban-board');
  await stage.getByText('Replace anodes').locator('xpath=ancestor::*[@tabindex][1]').focus();
  await page.keyboard.press('Alt+ArrowLeft');
  await expect(stage.locator('section').nth(1)).toContainText('Replace anodes');

  stage = await mirrored('tree-view');
  const closed = stage.locator('[role=treeitem][aria-expanded=false]').first();
  const id = await closed.getAttribute('data-id');
  await closed.click();
  const item = stage.locator(`[data-id="${id}"]`);
  const state = await item.getAttribute('aria-expanded');
  await page.keyboard.press(state === 'true' ? 'ArrowRight' : 'ArrowLeft');
  await expect(item).toHaveAttribute('aria-expanded', state === 'true' ? 'false' : 'true');
  await expect(stage.locator('.pl-tree-toggle svg').first()).toHaveCSS('scale', '-1 1');
});

test('command-palette searches and runs', async ({ page }) => {
  const stage = await open(page, 'command-palette');
  await stage.getByRole('button', { name: 'Search commands' }).click();
  await page.keyboard.type('slip');
  await expect(page.getByRole('option')).toHaveCount(1);
  await passes(page);
  await page.keyboard.press('Enter');
  await expect(stage.getByRole('status')).toHaveText('Go to docks');
});

test('rich-text-editor formats the selection and drops unsafe paste', async ({ page }) => {
  const stage = await open(page, 'rich-text-editor');
  const box = stage.getByRole('textbox');
  await box.click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('Sound');
  // A heading is bold already, so start from plain text.
  await stage.getByRole('combobox', { name: 'Text style' }).selectOption('Text');
  await page.keyboard.press('ControlOrMeta+A');
  await stage.getByRole('button', { name: 'Bold' }).click();
  await expect(box.locator('strong, b')).toHaveText('Sound');
  await box.evaluate((el) => {
    const data = new DataTransfer();
    data.setData('text/html', '<img src=x onerror="window.hit=1"><p onclick="x()">Safe</p>');
    el.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
    );
  });
  await expect(box).toContainText('Safe');
  expect(await box.innerHTML()).not.toMatch(/onerror|onclick|<img/);
});

test('code-editor indents with Tab and lets people leave', async ({ page }) => {
  const stage = await open(page, 'code-editor');
  const box = stage.getByRole('textbox');
  await box.focus();
  await page.keyboard.press('ControlOrMeta+Home');
  await page.keyboard.press('Tab');
  await expect(box).toHaveValue(/^ {2}\/\/ Dock limits/);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Tab');
  await expect(box).not.toBeFocused();
});

test('chart-container shows its data as a table', async ({ page }) => {
  const stage = await open(page, 'chart-container');
  await stage.getByRole('button', { name: /table/i }).click();
  await expect(stage.getByRole('table')).toContainText('610 h');
  await passes(page);
});

test('data-visualization reads values with the arrow keys', async ({ page }) => {
  const stage = await open(page, 'data-visualization');
  await stage.locator('pl-bar-chart').focus();
  await page.keyboard.press('ArrowRight');
  await expect(stage.locator('pl-bar-chart')).toContainText(/Jan|Feb/);
  await expect(
    stage.locator('pl-bar-chart .pl-chart-tip, pl-bar-chart [class*=tip]').first(),
  ).toBeVisible();
});

test('toast and snackbar report, and Undo works', async ({ page }) => {
  let stage = await open(page, 'toast');
  await stage.getByRole('button', { name: 'Upload' }).click();
  await expect(page.locator('pl-toast-outlet')).toContainText('larger than 5 MB');
  await passes(page);
  stage = await open(page, 'snackbar');
  await stage.getByRole('button', { name: 'Archive order' }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(stage.getByRole('status')).toHaveText('Active');
});

test('notification-center counts and marks messages', async ({ page }) => {
  const stage = await open(page, 'notification-center');
  await stage.getByRole('button', { name: /2/ }).click();
  await page.getByRole('button', { name: /mark all/i }).click();
  await expect(stage.getByRole('button', { name: /2/ })).toHaveCount(0);
});

test('mega-menu opens on click and closes on Escape', async ({ page }) => {
  const stage = await open(page, 'mega-menu');
  const section = stage.getByRole('button', { name: 'Services' });
  await section.click();
  await expect(page.getByRole('link', { name: /Blasting/ })).toBeVisible();
  await passes(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('link', { name: /Blasting/ })).toBeHidden();
  await expect(section).toBeFocused();
});

test('app-shell turns navigation into a drawer', async ({ page }) => {
  const stage = await open(page, 'app-shell');
  await stage.getByRole('button', { name: 'Show narrow layout' }).click();
  await stage.getByRole('button', { name: 'Navigation', exact: true }).click();
  await expect(stage.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(stage.getByRole('dialog')).toBeHidden();
});

test('crud-workflows adds, edits and deletes', async ({ page }) => {
  const stage = await open(page, 'crud-workflows');
  await stage.getByRole('button', { name: /add vessel/i }).click();
  const drawer = page.getByRole('dialog');
  await drawer.getByRole('button', { name: /save|add|create/i }).click();
  await expect(drawer).toContainText('Enter a value');
  await drawer.getByLabel('Name').fill('Abeona');
  await drawer.getByLabel('Length in metres').fill('31');
  await drawer.getByRole('button', { name: /save|add|create/i }).click();
  await expect(drawer).toHaveCount(0);
  await stage.getByRole('searchbox').fill('Abeona');
  await expect(stage.locator('tbody tr')).toHaveCount(1);
  await stage.getByRole('button', { name: 'Edit Abeona' }).click();
  await expect(drawer.getByLabel('Name')).toHaveValue('Abeona');
  await drawer.getByLabel('Length in metres').fill('47');
  await drawer.getByRole('button', { name: 'Save' }).click();
  await expect(drawer).toHaveCount(0);
  await expect(stage.locator('tbody tr')).toContainText('47');
  await stage.getByRole('button', { name: 'Delete Abeona' }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: /delete/i })
    .click();
  await expect(stage.locator('tbody')).not.toContainText('Abeona');
});

test('multi-step-forms stops at a missing answer', async ({ page }) => {
  const stage = await open(page, 'multi-step-forms');
  await stage.getByRole('button', { name: 'Continue' }).click();
  await expect(stage.getByLabel('Yard name')).toBeFocused();
  await stage.getByLabel('Yard name').fill('North Yard');
  await stage.getByLabel('Town').fill('Vigo');
  await stage.getByRole('button', { name: 'Continue' }).click();
  await stage.getByLabel('Email').fill('noor@example.com');
  await stage.getByRole('button', { name: 'Register' }).click();
  await expect(stage).toContainText('North Yard is registered.');
});

test('error-states can be retried', async ({ page }) => {
  const stage = await open(page, 'error-states');
  await stage.getByRole('button', { name: /try again/i }).click();
  await expect(stage).toContainText('High water 10:31');
});

test('file-management puts files in the open folder', async ({ page }) => {
  const stage = await open(page, 'file-management');
  await stage
    .locator('input[type=file]')
    .setInputFiles({ name: 'hull.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') });
  await expect(stage.getByRole('table')).toContainText('hull.pdf');
});

test('playground inputs, theme and tokens change the preview', async ({ page }) => {
  await page.goto('/playground/button');
  const button = page.locator('.docs-play-frame button');
  await page.getByLabel('variant', { exact: true }).selectOption('soft');
  await page.getByLabel('size', { exact: true }).selectOption('lg');
  await expect(button).toHaveAttribute('data-variant', 'soft');
  await expect(page.locator('.docs-play-main > pl-code-block')).toContainText(
    'variant="soft" tone="primary" size="lg"',
  );
  await page.getByRole('switch', { name: 'loading' }).check();
  await expect(button).toHaveAttribute('aria-busy', 'true');
  await page.getByRole('radio', { name: 'Dark', exact: true }).click();
  await expect(page.locator('.docs-play-stage')).toHaveAttribute('data-pl-theme', 'dark');
  await page.getByRole('combobox', { name: 'Token' }).fill('--pl-radius-md');
  await page.keyboard.press('Enter');
  await page.getByRole('textbox', { name: 'Value' }).fill('20px');
  await expect(button).toHaveCSS('border-top-left-radius', '20px');
});

test('theme-builder writes settings for the chosen colour', async ({ page }) => {
  await page.goto('/theme-builder');
  const button = page.getByRole('button', { name: 'Preview', exact: true });
  const before = await button.evaluate((b) => getComputedStyle(b).backgroundColor);
  await page.getByRole('textbox', { name: 'Primary colour', exact: true }).fill('#c2185b');
  await expect(button).not.toHaveCSS('background-color', before);
  await expect(page.locator('pl-code-block')).toContainText("primary: '#c2185b'");
});

test('theme-builder states every value once a preset is changed', async ({ page }) => {
  await page.goto('/theme-builder');
  const code = page.locator('main pl-code-block');
  await page.getByRole('button', { name: 'Cobalt' }).click();
  await expect(code).toContainText("preset: 'cobalt'");
  await page.getByRole('textbox', { name: 'Primary colour', exact: true }).fill('#c2185b');
  await expect(code).not.toContainText('preset:');
  await expect(code).toContainText("density: 'compact'");
  await expect(code).toContainText("'radius-md': '4px'");
  await expect(page.getByRole('button', { name: 'Cobalt' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});

test('search opens with Ctrl+K and goes to a page, and the display settings last', async ({
  page,
}) => {
  await page.goto('/');
  await page.keyboard.press('Control+K');
  await page.keyboard.type('split but');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/split-button/);
  await page.getByRole('button', { name: 'Display settings' }).click();
  await page.getByRole('radio', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-pl-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pl-theme', 'dark');
});

test('high contrast and forced colours keep the current tab visible', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  const stage = await open(page, 'tabs');
  const [on, off] = [
    stage.getByRole('tab', { name: 'Overview' }),
    stage.getByRole('tab', { name: 'Documents' }),
  ];
  const look = (l: Locator) =>
    l.evaluate((e) => {
      const s = getComputedStyle(e);
      return [
        s.color,
        s.backgroundColor,
        s.borderBottomColor,
        s.borderBottomWidth,
        s.outlineStyle,
      ].join();
    });
  expect(await look(on)).not.toBe(await look(off));
});

test('forced colours keep every kind of chosen item visible', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  for (const [slug, on] of Object.entries({
    'vertical-navigation': '.pl-nav-link.pl-active',
    pagination: '.pl-page-button[aria-current]',
    toggle: '.pl-toggle > button[aria-checked=true]',
    chip: '.pl-chip[aria-pressed=true]',
    'tree-view': 'li[aria-selected=true]',
  })) {
    const stage = await open(page, slug);
    const color = await stage
      .locator(on)
      .first()
      .evaluate((e) => getComputedStyle(e).backgroundColor);
    expect(color, slug).not.toMatch(/rgba\(.*, 0\)|rgb\(255, 255, 255\)/);
  }
});

test('a palette can be tried on the whole site, and reaches parts with their own theme', async ({
  page,
}) => {
  await page.goto('/theme-builder');
  await page.getByRole('button', { name: 'Cobalt' }).click();
  await expect(page.locator('main pl-code-block')).toContainText("preset: 'cobalt'");
  await page.getByRole('button', { name: 'Use on this whole site' }).click();
  const read = (role: string) =>
    page.evaluate((name) => {
      const inner = document.body.appendChild(document.createElement('div'));
      inner.dataset['plTheme'] = 'dark';
      const get = (e: Element) => getComputedStyle(e).getPropertyValue(`--pl-${name}`).trim();
      const both = [get(document.documentElement), get(inner)];
      inner.remove();
      return both;
    }, role);
  await expect.poll(() => read('primary')).toEqual(['#1f5fd6', '#1f5fd6']);
  const [light, dark] = await read('bg');
  expect(light).not.toBe(dark);
  await passes(page);
  await page.getByRole('button', { name: 'Put the site back' }).click();
  await expect.poll(async () => (await read('bg'))[0]).toMatch(/^#fff(fff)?$|neutral-0/);
});

test('the main button takes the primary colour only when asked', async ({ page }) => {
  await page.goto('/theme-builder');
  const button = page.getByRole('button', { name: 'Save changes' });
  await expect(button).toHaveCSS('background-color', 'rgb(27, 27, 27)');
  const brand = page.getByRole('radio', { name: 'Primary colour' });
  await brand.click();
  // The pointer is still on it, and it must still look chosen.
  // Its colour is on ::before, so that it can glide from the last choice.
  await expect
    .poll(() => brand.evaluate((e) => getComputedStyle(e, '::before').backgroundColor))
    .toBe('rgb(36, 36, 36)');
  await expect(brand).toHaveCSS('color', 'rgb(245, 245, 245)');
  await expect(button).toHaveCSS('background-color', 'rgb(82, 54, 224)');
});

test('utility classes respond to state, space and theme', async ({ page }) => {
  await page.goto('/utilities');
  const state = page.locator('ex-utility-state');
  await expect(state.getByRole('status')).toHaveText(/./);
  for (const [name, message] of [
    ['Saving', 'Saving'],
    ['Failed', 'Not saved'],
    ['Changed', 'Changed by Mira'],
  ]) {
    await state.getByRole('radio', { name }).click();
    await expect(state.getByRole('status').getByText(message)).toBeVisible();
    await expect(state.getByRole('status').locator('span:visible')).toHaveCount(1);
  }
  await passes(page);
  const columns = () =>
    page
      .locator('ex-utility-space .pl-grid')
      .evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(' ').length);
  expect(await columns()).toBe(3);
  await page.locator('ex-utility-space').getByRole('radio', { name: 'Narrow' }).click();
  await expect.poll(columns).toBe(1);
  const box = page.locator('ex-utility-space .pl-text-primary').first();
  const before = await box.evaluate((e) => getComputedStyle(e).color);
  await page.locator('html').evaluate((e) => e.setAttribute('data-pl-theme', 'dark'));
  await expect(box).not.toHaveCSS('color', before);
  await page.getByRole('searchbox', { name: 'Find a class' }).fill('padding 16px nothing');
  await expect(page.locator('.docs-classes')).toHaveCount(0);
  await page.getByRole('searchbox', { name: 'Find a class' }).fill('pl-gap-4');
  await expect(page.locator('.docs-classes dt')).toHaveCount(1);
});

test('version menu opens the same page in the docs of an earlier version', async ({ page }) => {
  const earlier = 'https://plyra-ui-v1-0-0.vercel.app';
  await page.route(`${earlier}/**`, (r) => r.fulfill({ contentType: 'text/html', body: 'Old' }));
  await page.goto('/components/button');
  await page.getByRole('button', { name: /^Version/ }).press('Enter');
  const menu = page.getByRole('menu', { name: 'Version' });
  await expect(
    menu.getByRole('menuitemcheckbox', { name: /latest.*Angular 21, 22/ }),
  ).toBeChecked();
  await menu.getByRole('menuitemcheckbox', { name: '1.0.0 · Angular 21' }).press('Enter');
  await expect(page).toHaveURL(`${earlier}/components/button`);
});

test('home: a colour, dark mode and corners change the whole site and its code', async ({
  page,
}) => {
  await page.goto('/');
  const start = page.getByRole('link', { name: 'Get started' });
  await expect(start).toHaveCSS('background-color', 'rgb(27, 27, 27)');
  await page.getByRole('radio', { name: 'Forest' }).check({ force: true });
  await expect(start).toHaveCSS('background-color', 'rgb(29, 122, 70)');
  await passes(page);
  await page.getByRole('radio', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-pl-theme', 'dark');
  await page.getByRole('radio', { name: 'Square' }).click();
  await expect(start).toHaveCSS('border-radius', '0px');
  const code = page.locator('docs-make-yours pl-code-block');
  await expect(code).toContainText("mode: 'dark'");
  await expect(code).toContainText("primary: '#1d7a46'");
  await passes(page);
  await page.getByRole('button', { name: 'Start again' }).click();
  await expect(start).toHaveCSS('background-color', 'rgb(27, 27, 27)');
});

test('home: the booking works, and the menu opens the navigation', async ({ page }) => {
  await page.goto('/');
  const demo = page.locator('docs-booking');
  await demo.getByRole('radio', { name: '10:00 AM' }).check({ force: true });
  await demo.getByRole('button', { name: 'Book this time' }).click();
  await expect(demo.getByRole('button', { name: 'Booked' })).toBeVisible();
  await page.getByRole('button', { name: 'Navigation' }).click();
  await page.getByRole('dialog', { name: 'Documentation' }).getByText('Playground').click();
  await expect(page).toHaveURL(/playground/);
  await expect(page.getByRole('button', { name: 'Navigation' })).toHaveCount(0);
});
