import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

// Browser features that jsdom does not have.
globalThis.CSS ??= { escape: (text: string) => text } as never;
CSS.escape ??= (text) => text;
Element.prototype.scrollIntoView ??= () => {};

/** Creates a test host and waits until it has drawn. */
export async function render<T>(host: Type<T>): Promise<{
  fixture: ComponentFixture<T>;
  host: T;
  el: HTMLElement;
  get: <E extends HTMLElement = HTMLElement>(selector: string) => E;
  settle: () => Promise<unknown>;
}> {
  const fixture = TestBed.createComponent(host);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    host: fixture.componentInstance,
    el,
    get: (selector) => {
      const found = el.querySelector(selector) ?? document.querySelector(selector);
      if (!found) throw new Error(`Nothing matches ${selector}`);
      return found as never;
    },
    settle: () => fixture.whenStable(),
  };
}
export const type = (input: HTMLInputElement, value: string): void => {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
};
export const press = (el: Element, key: string, init: KeyboardEventInit = {}): boolean =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
