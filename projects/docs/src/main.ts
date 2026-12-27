import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  Router,
  RouterOutlet,
  Routes,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { filter, map } from 'rxjs';
import {
  KlAppShell,
  KlButton,
  KlCommand,
  KlCommandPalette,
  KlIcon,
  KlIconButton,
  KlNavItem,
  KlNavbar,
  KlPopover,
  KlPopoverTrigger,
  KlStack,
  KlTheme,
  KlToastOutlet,
  KlToggle,
  KlTreeNav,
  provideKeel,
} from '@keel/ui';
import { DOCS } from './content';

const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '-');
const page = (label: string, route: string): KlNavItem => ({ label, route });
const category = (name: string): KlNavItem => ({
  label: name,
  route: `/category/${slugOf(name)}`,
  children: DOCS.filter((d) => d.category === name).map((d) =>
    page(d.name, `/components/${d.slug}`),
  ),
});
const NAV: KlNavItem[] = [
  { label: 'Overview', route: '/', exact: true },
  {
    label: 'Start',
    route: '/guide/getting-started',
    children: [
      page('Getting started', '/guide/getting-started'),
      page('Installation', '/guide/installation'),
      page('Design principles', '/guide/principles'),
    ],
  },
  {
    label: 'Foundations',
    route: '/guide/foundations',
    children: [
      page('Foundations', '/guide/foundations'),
      page('Design tokens', '/tokens'),
      page('Icons', '/icons'),
      page('Accessibility', '/guide/accessibility'),
    ],
  },
  {
    label: 'Theming',
    route: '/guide/theming',
    children: [page('Theming', '/guide/theming'), page('Theme builder', '/theme-builder')],
  },
  {
    label: 'Utility classes',
    route: '/guide/utilities',
    children: [page('Using classes', '/guide/utilities'), page('Class list', '/utilities')],
  },
  {
    label: 'Components',
    route: '/components',
    exact: true,
    children: [
      'Actions',
      'Forms',
      'Navigation',
      'Data display',
      'Feedback and overlays',
      'Advanced',
    ].map(category),
  },
  {
    ...category('Layout'),
    label: 'Layouts',
    children: [page('Choosing a layout', '/guide/layouts'), ...category('Layout').children!],
  },
  category('Patterns'),
  { label: 'Playground', route: '/playground' },
  {
    label: 'Contributing',
    route: '/guide/developer-guidelines',
    children: [
      page('Developer guidelines', '/guide/developer-guidelines'),
      page('Architecture', '/guide/architecture'),
      page('Contribution guidelines', '/guide/contributing'),
      page('Component checklist', '/guide/component-checklist'),
      page('Changelog', '/guide/changelog'),
    ],
  },
];
const mark = (items: KlNavItem[], url: string): KlNavItem[] =>
  items.map((i) => ({
    ...i,
    active: i.route === url,
    ...(i.children ? { children: mark(i.children, url) } : {}),
  }));
const flat = (items: KlNavItem[], group: string): KlCommand[] =>
  items.flatMap((i) =>
    i.children ? flat(i.children, i.label) : [{ id: String(i.route), label: i.label, group }],
  );

const routes: Routes = [
  {
    path: '',
    title: 'Keel design system',
    loadComponent: () => import('./pages/home').then((m) => m.Home),
  },
  { path: 'guide/:name', loadComponent: () => import('./pages/guide').then((m) => m.GuidePage) },
  {
    path: 'tokens',
    title: 'Design tokens · Keel',
    loadComponent: () => import('./pages/tokens').then((m) => m.TokensPage),
  },
  {
    path: 'icons',
    title: 'Icons · Keel',
    loadComponent: () => import('./pages/tokens').then((m) => m.IconsPage),
  },
  {
    path: 'theme-builder',
    title: 'Theme builder · Keel',
    loadComponent: () => import('./pages/theme-builder').then((m) => m.ThemeBuilder),
  },
  {
    path: 'utilities',
    title: 'Utility classes · Keel',
    loadComponent: () => import('./pages/utilities').then((m) => m.UtilitiesPage),
  },
  {
    path: 'components',
    title: 'Components · Keel',
    loadComponent: () => import('./pages/component').then((m) => m.ListPage),
  },
  {
    path: 'category/:category',
    loadComponent: () => import('./pages/component').then((m) => m.ListPage),
  },
  {
    path: 'components/:slug',
    loadComponent: () => import('./pages/component').then((m) => m.ComponentPage),
  },
  { path: 'playground', pathMatch: 'full', redirectTo: 'playground/button' },
  {
    path: 'playground/:slug',
    loadComponent: () => import('./pages/playground').then((m) => m.PlaygroundPage),
  },
  {
    path: '**',
    title: 'Page not found · Keel',
    loadComponent: () => import('./pages/guide').then((m) => m.NotFound),
  },
];

@Component({
  selector: 'docs-root',
  imports: [
    RouterOutlet,
    KlAppShell,
    KlNavbar,
    KlTreeNav,
    KlCommandPalette,
    KlToastOutlet,
    KlButton,
    KlIconButton,
    KlIcon,
    KlPopover,
    KlPopoverTrigger,
    KlToggle,
    KlStack,
  ],
  template: `<kl-app-shell #shell navLabel="Documentation">
      <kl-navbar
        klShellTop
        [menuButton]="shell.narrow()"
        [menuOpen]="shell.navOpen()"
        (menuToggle)="shell.toggleNav()"
      >
        <a klBrand class="docs-brand" href="/" (click)="$event.preventDefault(); go('/')"
          ><svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 4h20l-4 12H6zM11 16h2v5h-2z" /></svg
          >Keel</a
        >
        <ng-container klNavbarActions
          ><button klButton size="sm" class="docs-search" (click)="palette.set(true)">
            <kl-icon name="search" /><span>Search docs</span><kbd>Ctrl K</kbd>
          </button>
          <kl-popover label="Display settings">
            <button klPopoverTrigger klIconButton icon="settings" label="Display settings"></button>
            <div klStack gap="4">
              <div>
                <p class="kl-label">Theme</p>
                <kl-toggle size="sm" label="Theme" [options]="modes" [(value)]="theme.mode" />
              </div>
              <div>
                <p class="kl-label">Contrast</p>
                <kl-toggle
                  size="sm"
                  label="Contrast"
                  [options]="contrasts"
                  [(value)]="theme.contrast"
                />
              </div>
              <div>
                <p class="kl-label">Density</p>
                <kl-toggle
                  size="sm"
                  label="Density"
                  [options]="densities"
                  [(value)]="theme.density"
                />
              </div>
            </div> </kl-popover
        ></ng-container>
      </kl-navbar>
      <div klShellNav class="docs-nav"><kl-tree-nav label="Documentation" [items]="nav()" /></div>
      <router-outlet />
    </kl-app-shell>
    <kl-command-palette
      heading="Search docs"
      placeholder="Find a component, pattern or guide"
      [commands]="commands"
      [(open)]="palette"
      (ran)="go($event.id)"
    />
    <kl-toast-outlet />`,
  host: { '(document:click)': 'keepPlace($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Root {
  private readonly router = inject(Router);
  protected readonly theme = inject(KlTheme);
  protected readonly palette = signal(false);
  protected readonly modes = [
    { value: 'light' as const, label: 'Light' },
    { value: 'dark' as const, label: 'Dark' },
    { value: 'system' as const, label: 'System' },
  ];
  protected readonly contrasts = [
    { value: 'standard' as const, label: 'Standard' },
    { value: 'high' as const, label: 'High' },
    { value: 'system' as const, label: 'System' },
  ];
  protected readonly densities = [
    { value: 'compact' as const, label: 'Compact' },
    { value: 'comfortable' as const, label: 'Comfortable' },
    { value: 'spacious' as const, label: 'Spacious' },
  ];
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects.split(/[?#]/)[0]),
    ),
    { initialValue: '/' },
  );
  protected readonly nav = computed(() => mark(NAV, this.url()));
  protected readonly commands = flat(NAV, 'Guides').concat(
    DOCS.filter((d) => d.api.length).map((d) => ({
      id: `/playground/${d.slug}`,
      label: `${d.name} playground`,
      group: 'Playground',
    })),
  );
  protected go(url: string): void {
    void this.router.navigateByUrl(url);
  }
  /** Links inside examples point to "#…". Without this they would leave the page they are on. */
  protected keepPlace(event: Event): void {
    if ((event.target as Element).closest?.('a[href^="#"]')) event.preventDefault();
  }
}

bootstrapApplication(Root, {
  providers: [
    provideKeel({ mode: 'light' }),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' }),
    ),
  ],
}).catch((error) => console.error(error));
