import { Component, signal } from '@angular/core';
import {
  KlFilterBuilder,
  KlKanbanBoard,
  KlRuleGroup,
  KlSortableList,
  klHighlight,
  klMatchScore,
  klMatchesRules,
  klSanitizeRichText,
  klTicks,
} from '../../public-api';
import { press, render } from '../../testing';

describe('klSanitizeRichText', () => {
  it('keeps formatting', () => {
    expect(klSanitizeRichText('<h2>A</h2><p>b <strong>c</strong></p><ul><li>d</li></ul>')).toBe(
      '<h2>A</h2><p>b <strong>c</strong></p><ul><li>d</li></ul>',
    );
  });
  it('removes everything that can run', () => {
    for (const bad of [
      '<script>alert(1)</script>',
      '<img src=x onerror=alert(1)>',
      '<svg onload=alert(1)></svg>',
      '<iframe src="//x"></iframe>',
      '<a href="javascript:alert(1)">x</a>',
      '<a href=" java\nscript:alert(1)">x</a>',
      '<a href="data:text/html,x">x</a>',
      '<p onclick="alert(1)" style="background:url(x)">x</p>',
      '<style>*{}</style>',
      '<math><mtext><img src=x onerror=alert(1)></mtext></math>',
    ])
      expect(klSanitizeRichText(bad)).not.toMatch(
        /script|onerror|onload|onclick|style|iframe|data:|<img|<svg/i,
      );
  });
  it('keeps safe links', () => {
    expect(klSanitizeRichText('<a href="https://example.com">x</a>')).toContain(
      'href="https://example.com"',
    );
  });
});

describe('klTicks', () => {
  it('covers the data with round steps', () => {
    for (const [min, max] of [
      [0, 610],
      [0, 0.07],
      [-30, 45],
      [0, 1],
    ]) {
      const ticks = klTicks(min, max);
      expect(ticks[0]).toBeLessThanOrEqual(min);
      expect(ticks.at(-1)!).toBeGreaterThanOrEqual(max);
      expect(ticks.length).toBeLessThan(9);
    }
    expect(klTicks(0, 100)).toEqual([0, 25, 50, 75, 100]);
  });
  it('survives data without any range', () => {
    expect(klTicks(0, 0).length).toBeGreaterThan(1);
    expect(klTicks(5, 5).every(Number.isFinite)).toBe(true);
  });
});

describe('klMatchesRules', () => {
  const row = { name: 'Calypso', length: 40, dock: '' };
  const group = (match: 'all' | 'any', ...rules: KlRuleGroup['rules']): KlRuleGroup => ({
    match,
    rules,
  });
  it('joins with all and any, and nests', () => {
    const long = { field: 'length', operator: 'gt', value: '30' } as const;
    const other = { field: 'name', operator: 'is', value: 'brisa' } as const;
    expect(klMatchesRules(row, group('all', long, other))).toBe(false);
    expect(klMatchesRules(row, group('any', long, other))).toBe(true);
    expect(
      klMatchesRules(
        row,
        group('all', long, group('any', other, { field: 'dock', operator: 'empty', value: '' })),
      ),
    ).toBe(true);
  });
  it('ignores a condition without a value, and matches all when empty', () => {
    expect(klMatchesRules(row, group('all', { field: 'name', operator: 'is', value: '' }))).toBe(
      true,
    );
    expect(klMatchesRules(row, group('any'))).toBe(true);
  });
});

it('klHighlight never loses or changes text', () => {
  const code = `// note\nconst a = 'x "y"'; /* z */ let n = 1.5;\n<b class="c">&amp;</b>\n`;
  for (const language of ['typescript', 'html', 'css', 'json', 'bash', 'text'] as const)
    expect(
      klHighlight(code, language as never)
        .map((t) => t.text)
        .join(''),
    ).toBe(code);
});
it('klMatchScore puts better matches first', () => {
  const score = (t: string) => klMatchScore(t, 'dock');
  expect(score('Dock 2')).toBeGreaterThan(score('Go to dock'));
  expect(score('Go to dock')).toBeGreaterThan(score('Drydock'));
  expect(score('Drydock')).toBeGreaterThan(score('Dry old cranks'));
  expect(score('People')).toBe(0);
});

@Component({
  imports: [KlSortableList, KlKanbanBoard, KlFilterBuilder],
  template: `<kl-sortable-list
      label="List"
      [(items)]="items"
      [itemId]="text"
      [itemLabel]="text"
    /><kl-kanban-board label="Board" [(columns)]="board" /><kl-filter-builder
      [fields]="fields"
      [(value)]="filter"
    />`,
})
class BoardHost {
  text = (s: string) => s;
  items = signal(['a', 'b', 'c']);
  board = signal([
    {
      id: '1',
      title: 'To do',
      cards: [
        { id: 'x', title: 'X' },
        { id: 'y', title: 'Y' },
      ],
    },
    { id: '2', title: 'Done', cards: [] },
  ]);
  fields = [{ key: 'name', label: 'Name', type: 'text' as const }];
  filter = signal<KlRuleGroup>({ match: 'all', rules: [] });
}
it('KlSortableList moves an item with keys, and Escape puts it back', async () => {
  const { el, host, settle } = await render(BoardHost);
  const handle = () => el.querySelector<HTMLElement>('kl-sortable-list li button')!;
  handle().focus();
  press(handle(), ' ');
  await settle();
  press(document.activeElement!, 'ArrowDown');
  await settle();
  expect(host.items()).toEqual(['b', 'a', 'c']);
  press(document.activeElement!, 'Escape');
  await settle();
  expect(host.items()).toEqual(['a', 'b', 'c']);
});
it('KlKanbanBoard moves a card to the next column with Alt and an arrow', async () => {
  const { el, host, settle } = await render(BoardHost);
  const card = el.querySelector<HTMLElement>('kl-kanban-board [tabindex="0"]')!;
  card.focus();
  press(card, 'ArrowRight', { altKey: true });
  await settle();
  expect(host.board().map((c) => c.cards.map((k: { id: string }) => k.id))).toEqual([['y'], ['x']]);
});
it('KlFilterBuilder adds and removes conditions', async () => {
  const { el, host, settle } = await render(BoardHost);
  const add = [...el.querySelectorAll<HTMLElement>('kl-filter-builder button')].find((b) =>
    /add/i.test(b.textContent!),
  )!;
  add.click();
  await settle();
  expect(host.filter().rules.length).toBe(1);
  const remove = [...el.querySelectorAll<HTMLElement>('kl-filter-builder button')].find((b) =>
    /remove/i.test(b.getAttribute('aria-label') ?? ''),
  )!;
  remove.click();
  await settle();
  expect(host.filter().rules.length).toBe(0);
});
