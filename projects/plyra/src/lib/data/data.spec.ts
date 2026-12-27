import { Component, signal } from '@angular/core';
import {
  PlAccordion,
  PlAccordionItem,
  PlAvatar,
  PlCalendar,
  PlChip,
  PlColumn,
  PlDataGrid,
  PlSort,
  PlTreeView,
} from '../../public-api';
import { press, render } from '../../testing';

interface Row {
  id: string;
  name: string;
  hours: number | null;
}
@Component({
  imports: [PlDataGrid],
  template: `<pl-data-grid
    label="Jobs"
    [rows]="rows()"
    [columns]="columns"
    [rowId]="id"
    selectable
    [(selection)]="selection"
    [(sort)]="sort"
    [pageSize]="3"
  />`,
})
class GridHost {
  rows = signal<Row[]>([
    { id: '1', name: 'Item 10', hours: 5 },
    { id: '2', name: 'item 2', hours: null },
    { id: '3', name: 'Átila', hours: 100 },
    { id: '4', name: 'Zed', hours: 20 },
  ]);
  columns: PlColumn<Row>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'hours', header: 'Hours', sortable: true },
  ];
  id = (r: Row) => r.id;
  selection = signal<string[]>([]);
  sort = signal<PlSort | null>(null);
}
describe('PlDataGrid', () => {
  const names = (el: HTMLElement) =>
    [...el.querySelectorAll('tbody tr')].map((r) =>
      r.querySelectorAll('td')[1]?.textContent?.trim(),
    );
  it('sorts text naturally and numbers by value', async () => {
    const { el, host, settle } = await render(GridHost);
    host.sort.set({ key: 'name', direction: 'asc' });
    await settle();
    expect(names(el)).toEqual(['Átila', 'item 2', 'Item 10']);
    host.sort.set({ key: 'hours', direction: 'desc' });
    await settle();
    expect(names(el).slice(0, 2)).toEqual(['Átila', 'Zed']);
    expect(el.querySelectorAll('th')[2].getAttribute('aria-sort')).toBe('descending');
  });
  it('does not change the rows it was given', async () => {
    const { host, settle } = await render(GridHost);
    host.sort.set({ key: 'name', direction: 'asc' });
    await settle();
    expect(host.rows().map((r) => r.id)).toEqual(['1', '2', '3', '4']);
  });
  it('keeps the selection while sorting, and selects the page', async () => {
    const { el, host, settle } = await render(GridHost);
    (el.querySelector('tbody input') as HTMLElement).click();
    await settle();
    expect(host.selection()).toEqual(['1']);
    host.sort.set({ key: 'name', direction: 'desc' });
    await settle();
    expect(host.selection()).toEqual(['1']);
    (el.querySelector('thead input') as HTMLElement).click();
    await settle();
    expect(host.selection().length).toBeGreaterThanOrEqual(3);
  });
  it('has one Tab stop and moves with the arrows', async () => {
    const { el, settle } = await render(GridHost);
    const stops = () =>
      [...el.querySelectorAll<HTMLElement>('th, td, th button, th input, td input')].filter(
        (c) => c.tabIndex === 0,
      );
    expect(stops().length).toBe(1);
    stops()[0].focus();
    press(stops()[0], 'ArrowDown');
    await settle();
    expect(document.activeElement?.closest('td')).not.toBeNull();
    expect(stops().length).toBe(1);
  });
  it('goes back to a page that exists when rows disappear', async () => {
    const { el, host, settle } = await render(GridHost);
    host.rows.update((r) => r.slice(0, 1));
    await settle();
    expect(names(el)).toEqual(['Item 10']);
  });
});

@Component({
  imports: [PlTreeView],
  template: `<pl-tree-view
    label="Parts"
    [nodes]="nodes"
    [(expanded)]="open"
    [(selected)]="picked"
  />`,
})
class TreeHost {
  nodes = [
    { id: 'a', label: 'Hull', children: [{ id: 'b', label: 'Bow' }] },
    { id: 'c', label: 'Deck' },
  ];
  open = signal<string[]>([]);
  picked = signal<string[]>([]);
}
it('PlTreeView opens, moves, selects and jumps by letter', async () => {
  const { host, el, settle } = await render(TreeHost);
  const current = () => document.activeElement as HTMLElement;
  (el.querySelector('[tabindex="0"]') as HTMLElement).focus();
  press(current(), 'ArrowRight');
  await settle();
  expect(host.open()).toEqual(['a']);
  press(current(), 'ArrowRight');
  await settle();
  expect(current().textContent).toContain('Bow');
  press(current(), 'Enter');
  expect(host.picked()).toEqual(['b']);
  press(current(), 'd');
  await settle();
  expect(current().textContent).toContain('Deck');
});

@Component({ imports: [PlCalendar], template: `<pl-calendar [(value)]="day" min="2026-03-05" />` })
class CalendarHost {
  day = signal<string | null>('2026-03-09');
}
it('PlCalendar moves by day, week and month and respects the minimum', async () => {
  const { el, host, settle } = await render(CalendarHost);
  const go = async (key: string) => {
    press(document.activeElement!, key);
    await settle();
  };
  (el.querySelector('[role=grid] [tabindex="0"]') as HTMLElement).focus();
  await go('ArrowDown');
  await go('ArrowRight');
  (document.activeElement as HTMLElement).click();
  expect(host.day()).toBe('2026-03-17');
  await go('ArrowUp');
  await go('ArrowUp');
  (document.activeElement as HTMLElement).click();
  expect(host.day()).toBe('2026-03-17');
  await go('PageDown');
  (document.activeElement as HTMLElement).click();
  expect(host.day()).toBe('2026-04-03');
});

@Component({
  imports: [PlAccordion, PlAccordionItem, PlChip, PlAvatar],
  template: `<pl-accordion single
      ><pl-accordion-item heading="A" [open]="true">1</pl-accordion-item
      ><pl-accordion-item heading="B">2</pl-accordion-item></pl-accordion
    ><pl-chip label="Late" selectable [(selected)]="late" /><pl-avatar name="Noor Haddad" />`,
})
class SmallHost {
  late = signal(false);
}
it('PlAccordion keeps one section open when asked to', async () => {
  const { el, settle } = await render(SmallHost);
  const heads = [...el.querySelectorAll<HTMLElement>('pl-accordion-item [aria-expanded]')];
  heads[1].click();
  await settle();
  expect(heads.map((h) => h.getAttribute('aria-expanded'))).toEqual(['false', 'true']);
});
it('PlChip reports its state and PlAvatar shows initials with the full name', async () => {
  const { el, get, host, settle } = await render(SmallHost);
  get('pl-chip button').click();
  await settle();
  expect(host.late()).toBe(true);
  expect(get('pl-chip button').getAttribute('aria-pressed')).toBe('true');
  expect(el.querySelector('pl-avatar')!.textContent).toContain('NH');
});
