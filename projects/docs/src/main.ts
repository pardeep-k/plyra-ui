import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterOutlet,
  Routes,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { filter, map } from 'rxjs';
import {
  PlAppShell,
  PlButton,
  PlCommand,
  PlCommandPalette,
  PlIcon,
  PlIconButton,
  PlMenu,
  PlMenuItem,
  PlMenuTrigger,
  PlNavItem,
  PlNavbar,
  PlPopover,
  PlPopoverTrigger,
  PlStack,
  PlTheme,
  PlToastOutlet,
  PlToggle,
  PlTreeNav,
  providePlyra,
} from '@plyra/ui';
import { DOCS } from './content';
import { ANGULAR, CURRENT, EARLIER } from './versions';

const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '-');
const page = (label: string, route: string): PlNavItem => ({ label, route });
const category = (name: string): PlNavItem => ({
  label: name,
  route: `/category/${slugOf(name)}`,
  children: DOCS.filter((d) => d.category === name).map((d) =>
    page(d.name, `/components/${d.slug}`),
  ),
});
const NAV: PlNavItem[] = [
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
const mark = (items: PlNavItem[], url: string): PlNavItem[] =>
  items.map((i) => ({
    ...i,
    active: i.route === url,
    ...(i.children ? { children: mark(i.children, url) } : {}),
  }));
const flat = (items: PlNavItem[], group: string): PlCommand[] =>
  items.flatMap((i) =>
    i.children ? flat(i.children, i.label) : [{ id: String(i.route), label: i.label, group }],
  );

const routes: Routes = [
  {
    path: '',
    title: 'Plyra design system',
    loadComponent: () => import('./pages/home').then((m) => m.Home),
  },
  { path: 'guide/:name', loadComponent: () => import('./pages/guide').then((m) => m.GuidePage) },
  {
    path: 'tokens',
    title: 'Design tokens · Plyra',
    loadComponent: () => import('./pages/tokens').then((m) => m.TokensPage),
  },
  {
    path: 'icons',
    title: 'Icons · Plyra',
    loadComponent: () => import('./pages/tokens').then((m) => m.IconsPage),
  },
  {
    path: 'theme-builder',
    title: 'Theme builder · Plyra',
    loadComponent: () => import('./pages/theme-builder').then((m) => m.ThemeBuilder),
  },
  {
    path: 'utilities',
    title: 'Utility classes · Plyra',
    loadComponent: () => import('./pages/utilities').then((m) => m.UtilitiesPage),
  },
  {
    path: 'components',
    title: 'Components · Plyra',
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
    title: 'Page not found · Plyra',
    loadComponent: () => import('./pages/guide').then((m) => m.NotFound),
  },
];

@Component({
  selector: 'docs-root',
  imports: [
    RouterLink,
    RouterOutlet,
    PlAppShell,
    PlNavbar,
    PlTreeNav,
    PlCommandPalette,
    PlToastOutlet,
    PlButton,
    PlIconButton,
    PlIcon,
    PlMenu,
    PlMenuTrigger,
    PlPopover,
    PlPopoverTrigger,
    PlToggle,
    PlStack,
  ],
  template: `<pl-app-shell #shell navLabel="Documentation" [forceNarrow]="home()">
      <pl-navbar
        plShellTop
        class="docs-bar"
        [menuButton]="shell.narrow()"
        [menuOpen]="shell.navOpen()"
        (menuToggle)="shell.toggleNav()"
      >
        <a plBrand class="docs-brand" routerLink="/"
          ><svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 1l10 5-10 5L2 6zM2 9.5l10 5 10-5V12l-10 5-10-5zM2 15.5l10 5 10-5V18l-10 5-10-5z"
            /></svg
          >Plyra</a
        >
        <ng-container plNavbarActions>
          @if (home()) {
            <a
              plButton
              size="sm"
              variant="ghost"
              class="docs-bar-link"
              routerLink="/guide/getting-started"
              >Docs</a
            >
            <a plButton size="sm" variant="ghost" class="docs-bar-link" routerLink="/components"
              >Components</a
            >
            <a plButton size="sm" variant="ghost" class="docs-bar-link" routerLink="/theme-builder"
              >Theme builder</a
            >
            <a
              plButton
              size="sm"
              variant="ghost"
              class="docs-bar-link"
              href="https://github.com/pardeep-k/plyra-ui"
              >GitHub</a
            >
          }
          <button
            plButton
            size="sm"
            variant="ghost"
            [plMenuFor]="versionMenu"
            [attr.aria-label]="'Version ' + version"
          >
            {{ version }}<pl-icon name="chevron-down" /></button
          ><pl-menu
            #versionMenu
            label="Version"
            [items]="versions"
            (selected)="openVersion($event.id)" />
          <button plButton size="sm" class="docs-search" (click)="palette.set(true)">
            <pl-icon name="search" /><span>Search docs</span><kbd>Ctrl K</kbd>
          </button>
          <pl-popover label="Display settings">
            <button plPopoverTrigger plIconButton icon="settings" label="Display settings"></button>
            <div plStack gap="4">
              <div>
                <p class="pl-label">Theme</p>
                <pl-toggle size="sm" label="Theme" [options]="modes" [(value)]="theme.mode" />
              </div>
              <div>
                <p class="pl-label">Contrast</p>
                <pl-toggle
                  size="sm"
                  label="Contrast"
                  [options]="contrasts"
                  [(value)]="theme.contrast"
                />
              </div>
              <div>
                <p class="pl-label">Density</p>
                <pl-toggle
                  size="sm"
                  label="Density"
                  [options]="densities"
                  [(value)]="theme.density"
                />
              </div>
            </div> </pl-popover
        ></ng-container>
      </pl-navbar>
      <div plShellNav class="docs-nav"><pl-tree-nav label="Documentation" [items]="nav()" /></div>
      <router-outlet />
    </pl-app-shell>
    <pl-command-palette
      heading="Search docs"
      placeholder="Find a component, pattern or guide"
      [commands]="commands"
      [(open)]="palette"
      (ran)="go($event.id)"
    />
    <pl-toast-outlet />`,
  host: { '(document:click)': 'keepPlace($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Root {
  private readonly router = inject(Router);
  protected readonly theme = inject(PlTheme);
  protected readonly palette = signal(false);
  protected readonly version = CURRENT;
  protected readonly versions: PlMenuItem[] = [
    { id: '', label: `${CURRENT} (latest) · Angular ${ANGULAR}`, checked: true },
    ...EARLIER.map((v) => ({
      id: v.url,
      label: `${v.version} · Angular ${v.angular}`,
      checked: false,
    })),
  ];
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
    { initialValue: location.pathname },
  );
  /** The home page has no room for the navigation. It opens from the menu button there. */
  protected readonly home = computed(() => this.url() === '/');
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
  /** Opens the same page in the docs of another version. */
  protected openVersion(site: string): void {
    if (site) location.href = site + this.router.url;
  }
  /** Links inside examples point to "#…". Without this they would leave the page they are on. */
  protected keepPlace(event: Event): void {
    if ((event.target as Element).closest?.('a[href^="#"]')) event.preventDefault();
  }
}

bootstrapApplication(Root, {
  providers: [
    providePlyra({ mode: 'light' }),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' }),
    ),
  ],
}).catch((error) => console.error(error));
