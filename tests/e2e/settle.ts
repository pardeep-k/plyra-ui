import { Page } from '@playwright/test';

/** Waits until colours stop changing, so a check does not measure a page halfway between two themes. */
export const settle = (page: Page) =>
  page.evaluate(async () => {
    const frame = () => new Promise((done) => requestAnimationFrame(done));
    await frame();
    await frame();
    // Only transitions: a spinner is an animation that never finishes.
    const running = document.getAnimations().filter((a) => a instanceof CSSTransition);
    await Promise.allSettled(running.map((a) => a.finished));
  });
