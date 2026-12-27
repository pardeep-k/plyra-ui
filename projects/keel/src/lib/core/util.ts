import { ChangeDetectionStrategy, ViewEncapsulation } from '@angular/core';

/** Space token step, used by every layout primitive. */
export type KlSpace =
  | '0'
  | 'px'
  | '05'
  | '1'
  | '15'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '8'
  | '10'
  | '12'
  | '16'
  | '20'
  | '24';
export type KlSize = 'sm' | 'md' | 'lg';
export type KlTone = 'neutral' | 'primary' | 'tertiary' | 'success' | 'warning' | 'error' | 'info';

export const space = (step: KlSpace | undefined): string | null =>
  step ? `var(--kl-space-${step})` : null;
export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));
export const isRtl = (element: Element): boolean => getComputedStyle(element).direction === 'rtl';
/** The key as it would be in a left-to-right page, so ArrowRight always means "forward". */
export const inlineKey = (event: KeyboardEvent, host: Element): string =>
  !isRtl(host)
    ? event.key
    : event.key === 'ArrowLeft'
      ? 'ArrowRight'
      : event.key === 'ArrowRight'
        ? 'ArrowLeft'
        : event.key;
/** Shared component settings: OnPush, and styles come from the Keel stylesheet. */
export const KL_BASE = {
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
} as const;
