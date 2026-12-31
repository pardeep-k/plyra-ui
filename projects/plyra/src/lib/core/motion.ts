import { ElementRef, afterRenderEffect, inject } from '@angular/core';

/** The value of a duration token on this element, in milliseconds. Reduced motion makes it almost nothing. */
const duration = (element: Element, token: string): number => {
  const value = getComputedStyle(element).getPropertyValue(token).trim();
  return (parseFloat(value) || 0) * (value.endsWith('ms') ? 1 : 1000);
};

/**
 * Moves the mark of a chosen item from the last item to the new one. The mark is a pseudo-element of the
 * chosen item, so it is always in the right place and only its arrival is animated.
 */
export function plGlide(
  chosen: string,
  mark: '::before' | '::after',
  changed: () => unknown,
): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  let last: Element | null = null;
  afterRenderEffect(() => {
    changed();
    const next = host.querySelector(chosen);
    const from = last;
    last = next;
    if (!from?.isConnected || !next?.animate || from === next) return;
    const time = duration(next, '--pl-duration-base');
    const [a, b] = [from.getBoundingClientRect(), next.getBoundingClientRect()];
    // Nothing to show for a hidden control, or when motion is reduced.
    if (time < 20 || !a.width || !b.width) return;
    const origin = '0 0';
    next.animate(
      [
        {
          transformOrigin: origin,
          transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`,
        },
        { transformOrigin: origin, transform: 'none' },
      ],
      {
        duration: time,
        easing: getComputedStyle(next).getPropertyValue('--pl-ease-standard').trim() || 'ease',
        pseudoElement: mark,
      },
    );
  });
}

/**
 * Lets a dialog leave the screen after it has closed. The real one is removed at once, so focus, results and
 * screen readers never wait; a picture of it that nobody can reach plays the way out.
 */
export function plLeave(host: HTMLElement): void {
  if (!host.isConnected || !host.getAnimations) return;
  if (duration(host, '--pl-duration-base') < 20) return;
  const copy = host.cloneNode(true) as HTMLElement;
  copy.classList.add('pl-leaving');
  copy.inert = true;
  copy.setAttribute('aria-hidden', 'true');
  // Media would load or play again.
  copy.querySelectorAll('iframe, video, audio, object, embed').forEach((element) => {
    for (const name of ['src', 'srcdoc', 'data', 'autoplay']) element.removeAttribute(name);
  });
  // A copy keeps attributes, but not what people typed, drew or scrolled to.
  const fields = 'input, textarea, select, canvas';
  const copies = copy.querySelectorAll(fields);
  host.querySelectorAll(fields).forEach((field, i) => {
    const twin = copies[i];
    if (field instanceof HTMLCanvasElement) {
      if (field.width && field.height)
        (twin as HTMLCanvasElement).getContext('2d')?.drawImage(field, 0, 0);
      return;
    }
    // Without a name, a copied radio cannot clear a real one.
    twin.removeAttribute('name');
    if (field instanceof HTMLInputElement) {
      (twin as HTMLInputElement).checked = field.checked;
      (twin as HTMLInputElement).indeterminate = field.indeterminate;
      if (field.type === 'file') return;
    }
    (twin as HTMLInputElement).value = (field as HTMLInputElement).value;
  });
  copy.querySelectorAll('[id]').forEach((element) => {
    if (!element.closest('svg')) element.removeAttribute('id');
  });
  host.after(copy);
  if (copy.popover) copy.showPopover();
  const bodies = copy.querySelectorAll('.pl-dialog-body');
  host.querySelectorAll('.pl-dialog-body').forEach((body, i) => {
    bodies[i].scrollTop = body.scrollTop;
  });
  const running = copy
    .getAnimations({ subtree: true })
    // A spinner inside never finishes.
    .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity);
  void Promise.allSettled(running.map((animation) => animation.finished)).then(() => copy.remove());
}
