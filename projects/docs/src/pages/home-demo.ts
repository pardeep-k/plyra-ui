import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import {
  PlBadge,
  PlButton,
  PlCard,
  PlCheckbox,
  PlCodeBlock,
  PlDensity,
  PlField,
  PlIcon,
  PlTheme,
  PlTimeSlot,
  PlTimeSlots,
  PlToggle,
} from '@plyra/ui';

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Lets a part of the page arrive when it scrolls into view. */
@Directive({ selector: '[docsWake]' })
export class Wake {
  readonly awake = output<void>();
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      if (calm()) return this.awake.emit();
      host.classList.add('docs-wake');
      const seen = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          seen.disconnect();
          host.classList.add('docs-awake');
          this.awake.emit();
        },
        { threshold: 0.15 },
      );
      seen.observe(host);
      destroy.onDestroy(() => seen.disconnect());
    });
  }
}

const DAY = 86_400_000;
const FREE: PlTimeSlot[][] = [
  ['08:00', '09:00*', '10:00', '11:00', '13:30', '14:30*', '15:30'],
  ['08:00*', '09:00', '10:00', '11:00*', '13:30', '15:30', '16:30'],
  ['08:00', '09:00', '10:00*', '11:00', '14:30', '15:30', '16:30*'],
].map((day) => day.map((t) => ({ time: t.slice(0, 5), taken: t.endsWith('*') })));

/** A booking form that fills itself in once, and belongs to the visitor as soon as they touch it. */
@Component({
  selector: 'docs-booking',
  imports: [PlCard, PlBadge, PlField, PlToggle, PlTimeSlots, PlCheckbox, PlButton, PlIcon],
  template: `<div class="docs-layers">
      <div class="docs-layer docs-layer-tokens" aria-hidden="true">
        <b>Tokens</b><i></i><i></i><i></i><i></i><i></i>
      </div>
      <div class="docs-layer docs-layer-parts" aria-hidden="true">
        <b>Components</b><i></i><i></i><i></i>
      </div>
      <div
        class="docs-layer-screen"
        (pointermove)="$event.pointerType === 'mouse' && takeOver()"
        (pointerdown)="takeOver()"
      >
        <pl-card heading="Lift out" description="Dock 2, 45 minutes" [inert]="playing()">
          <span plCardActions [plBadge]="booked() ? 'success' : time() ? 'primary' : 'neutral'">{{
            booked() ? 'Booked' : time() ? 'Ready to book' : 'Choose a time'
          }}</span>
          <div class="docs-form">
            <pl-field label="Day"
              ><pl-toggle [options]="days" [value]="day()" (valueChange)="pickDay($event ?? 0)"
            /></pl-field>
            <pl-field label="Time"
              ><pl-time-slots [slots]="slots()" [value]="time()" (valueChange)="pick($event)"
            /></pl-field>
            <pl-checkbox [(value)]="survey">Hull survey on arrival</pl-checkbox>
            <button
              plButton
              variant="solid"
              tone="primary"
              size="lg"
              full
              [disabled]="!time()"
              [loading]="saving()"
              [outcome]="booked() ? 'done' : null"
              (click)="book()"
            >
              {{ booked() ? 'Booked' : 'Book this time' }}
            </button>
          </div>
        </pl-card>
      </div>
    </div>
    <p class="docs-demo-bar">
      <span>{{
        playing() ? 'Playing by itself. Touch it to take over.' : 'Real components. Try them.'
      }}</span>
      <button plButton size="sm" variant="ghost" (click)="playing() ? takeOver() : play()">
        <pl-icon [name]="playing() ? 'close' : 'refresh'" />{{ playing() ? 'Stop' : 'Play it' }}
      </button>
    </p>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookingDemo {
  protected readonly days = [1, 2, 3].map((n, value) => ({
    value,
    label: new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric' }).format(
      Date.now() + n * DAY,
    ),
  }));
  protected readonly playing = signal(false);
  protected readonly day = signal(0);
  protected readonly slots = signal<PlTimeSlot[] | null>(FREE[0]);
  protected readonly time = signal<string | null>(null);
  protected readonly survey = signal(true);
  protected readonly saving = signal(false);
  protected readonly booked = signal(false);
  /** Every new run, and every visitor who takes over, ends the run before. */
  private run = 0;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroy = inject(DestroyRef);
    destroy.onDestroy(() => this.run++);
    // Below the fold on a phone, so it waits until someone can see it.
    afterNextRender(() => {
      if (calm()) return;
      const seen = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          seen.disconnect();
          host.classList.add('docs-seen');
          void this.play(2300);
        },
        { threshold: 0.35 },
      );
      seen.observe(host);
      destroy.onDestroy(() => seen.disconnect());
    });
  }
  protected takeOver(): void {
    if (!this.playing()) return;
    this.run++;
    this.playing.set(false);
    this.saving.set(false);
    this.slots.update((slots) => slots ?? FREE[this.day()]);
  }
  protected pickDay(day: number): void {
    this.day.set(day);
    this.booked.set(false);
    this.time.set(null);
    this.slots.set(FREE[day]);
  }
  protected pick(time: string | null): void {
    this.booked.set(false);
    this.time.set(time);
  }
  protected async book(): Promise<void> {
    const run = this.run;
    this.saving.set(true);
    await this.wait(900);
    if (run !== this.run) return;
    this.saving.set(false);
    this.booked.set(true);
  }
  protected async play(delay = 300): Promise<void> {
    const run = ++this.run;
    this.pickDay(0);
    this.saving.set(false);
    this.playing.set(true);
    const steps: [number, () => void][] = [
      [delay, () => (this.day.set(1), this.slots.set(null))],
      [900, () => this.slots.set(FREE[1])],
      [1000, () => this.pick('10:00')],
      // Someone else is faster. The control notices and clears the choice.
      [
        1500,
        () => this.slots.set(FREE[1].map((s) => (s.time === '10:00' ? { ...s, taken: true } : s))),
      ],
      [2100, () => this.pick('13:30')],
      [1100, () => void this.book()],
      [1500, () => this.playing.set(false)],
    ];
    for (const [pause, step] of steps) {
      await this.wait(pause);
      if (run !== this.run) return;
      step();
    }
  }
  private wait(ms: number): Promise<void> {
    return new Promise((done) => setTimeout(done, ms));
  }
}

const RADII = ['xs', 'sm', 'md', 'lg', 'xl'];
type Corners = 'square' | 'soft' | 'round';

/** Changes the theme of the whole site, and shows the code that does the same in an app. */
@Component({
  selector: 'docs-make-yours',
  imports: [PlToggle, PlButton, PlCodeBlock],
  template: `<div class="docs-yours-controls">
      <div role="radiogroup" aria-label="Brand colour" class="docs-presets-row">
        @for (preset of presets; track preset.name) {
          <label class="docs-preset" [style.--docs-preset]="preset.primary">
            <input
              type="radio"
              name="docs-preset"
              [checked]="chosen() === preset.name"
              (change)="usePreset($event, preset)"
            /><i aria-hidden="true"></i>{{ preset.name }}
          </label>
        }
      </div>
      <div class="docs-row">
        <pl-toggle
          label="Theme"
          [options]="modes"
          [value]="theme.resolvedMode()"
          (click)="from($event)"
          (valueChange)="change(setMode, $event)"
        />
        <pl-toggle
          label="Density"
          [options]="densities"
          [value]="theme.density()"
          (valueChange)="change(setDensity, $event)"
        />
        <pl-toggle
          label="Corners"
          [options]="corners"
          [value]="corner()"
          (valueChange)="change(setCorners, $event)"
        />
        <button plButton variant="ghost" (click)="reset()">Start again</button>
      </div>
    </div>
    <pl-code-block [code]="code()" language="typescript" label="The same look in your app" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MakeYours {
  protected readonly theme = inject(PlTheme);
  private readonly app = inject(ApplicationRef);
  private at: [number, number] | null = null;
  protected readonly presets = [
    { name: 'Plyra', primary: '#5236e0', neutral: '' },
    { name: 'Cobalt', primary: '#1f5fd6', neutral: '#5a6b8a' },
    { name: 'Harbour', primary: '#0a7d94', neutral: '#3f6f80' },
    { name: 'Forest', primary: '#1d7a46', neutral: '#5f7a4a' },
    { name: 'Berry', primary: '#b0246b', neutral: '#7a5a70' },
    { name: 'Rust', primary: '#b4430e', neutral: '#80685a' },
  ];
  protected readonly modes = [
    { value: 'light' as const, label: 'Light' },
    { value: 'dark' as const, label: 'Dark' },
  ];
  protected readonly densities = [
    { value: 'compact' as const, label: 'Compact' },
    { value: 'comfortable' as const, label: 'Comfortable' },
    { value: 'spacious' as const, label: 'Spacious' },
  ];
  protected readonly corners = [
    { value: 'square' as const, label: 'Square' },
    { value: 'soft' as const, label: 'Soft' },
    { value: 'round' as const, label: 'Round' },
  ];
  /** Set at once on a click. The theme follows a moment later, and must not undo a newer choice. */
  protected readonly chosen = signal(
    this.presets.find((p) => p.neutral && p.primary === this.theme.colors().primary)?.name ??
      'Plyra',
  );
  protected readonly corner = computed<Corners>(() => {
    const md = this.theme.tokens()['radius-md'];
    return md === undefined ? 'soft' : md === '0px' ? 'square' : 'round';
  });
  protected readonly code = computed(() => {
    const { primary, neutral } = this.theme.colors();
    const lines = [
      `mode: '${this.theme.resolvedMode()}',`,
      `density: '${this.theme.density()}',`,
      ...(primary
        ? [`colors: { primary: '${primary}'${neutral ? `, neutral: '${neutral}'` : ''} },`]
        : []),
      ...(this.theme.action() === 'brand' ? [`action: 'brand',`] : []),
      ...(this.corner() === 'soft'
        ? []
        : [`tokens: { 'radius-md': '${this.theme.tokens()['radius-md']}' },`]),
    ];
    return `providePlyra({\n${lines.map((line) => `  ${line}`).join('\n')}\n})`;
  });

  protected readonly setMode = (mode: 'light' | 'dark') => this.theme.mode.set(mode);
  protected readonly setDensity = (density: PlDensity) => this.theme.density.set(density);
  protected readonly setCorners = (corners: Corners) =>
    RADII.forEach((size, i) =>
      this.theme.setToken(
        `radius-${size}`,
        corners === 'soft' ? null : corners === 'square' ? '0px' : `${[6, 12, 20, 26, 32][i]}px`,
      ),
    );

  protected from(event: MouseEvent): void {
    // A click from the keyboard has no place of its own.
    if (event.detail) this.at = [event.clientX, event.clientY];
  }
  protected usePreset(
    event: Event,
    preset: { name: string; primary: string; neutral: string },
  ): void {
    this.chosen.set(preset.name);
    const box = (event.target as HTMLElement).parentElement!.getBoundingClientRect();
    this.at = [box.left + box.width / 2, box.top + box.height / 2];
    this.reveal(() => {
      if (!preset.neutral) {
        this.theme.colors.set({});
        this.theme.action.set('ink');
        return;
      }
      this.theme.colors.set({ primary: preset.primary, neutral: preset.neutral });
      this.theme.action.set('brand');
    });
  }
  protected change<T>(set: (value: T) => void, value: T | null): void {
    if (value !== null) this.reveal(() => set(value));
  }
  protected reset(): void {
    this.chosen.set('Plyra');
    this.reveal(() => {
      this.theme.reset();
      this.theme.mode.set('light');
      this.theme.density.set('comfortable');
    });
  }
  /** Lets the new look spread over the page from where people pressed. */
  private reveal(change: () => void): void {
    const apply = () => {
      change();
      this.app.tick();
    };
    const [x, y] = this.at ?? [innerWidth / 2, innerHeight / 2];
    this.at = null;
    if (calm() || !document.startViewTransition) return change();
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = document.startViewTransition(apply);
    // Browsers give clicks to nobody meanwhile. End the show, and pass the click on to what is under it.
    const pass = (event: MouseEvent) => {
      if (event.target !== document.documentElement) return;
      transition.skipTransition();
      void transition.finished.then(() =>
        (document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null)?.click(),
      );
    };
    document.addEventListener('click', pass, true);
    void transition.finished.finally(() => document.removeEventListener('click', pass, true));
    transition.ready
      .then(() =>
        document.documentElement.animate(
          { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          {
            duration: 800,
            easing: 'cubic-bezier(0.5, 0, 0.1, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        ),
      )
      // Skipped when a newer change starts first. The look has changed all the same.
      .catch(() => {});
  }
}
