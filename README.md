# Plyra

**An Angular design system for products people work in all day.** 109 components and layouts, 21 ready-made patterns and four themes, with accessibility checked on every component page.

[See it live](https://plyra-ui.vercel.app) · [Try the playground](https://plyra-ui.vercel.app/playground) · [Build a theme](https://plyra-ui.vercel.app/theme-builder) · [View on npm](https://www.npmjs.com/package/@plyra/ui)

<a href="https://plyra-ui.vercel.app">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/images/home-dark.png">
    <img src=".github/images/home-light.png" width="100%" alt="The Plyra home page. The heading says Build every screen from the same layers, beside a booking form made with Plyra components.">
  </picture>
</a>

## What you get

- **Whole screens, not only buttons.** Data grids, kanban boards, filter builders and command palettes, plus patterns for sign-in, settings, dashboards and multi-step forms.
- **Your brand from one colour.** Give it a hex value and Plyra works out a palette. You can change it while the app runs.
- **Light, dark and high contrast.** The build fails if a text or control colour drops below its contrast limit in any of the four themes.
- **Made for keyboards and screen readers.** Plyra aims for WCAG 2.2 AA. Each page lists its keys, and even drag and drop works without a mouse.
- **Little to install.** Angular CDK is the only UI dependency.

| Data grid                                                                                                                                                                                                                                                                                                              | Dashboard                                                                                                                                                                                                                                                                                                             |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <a href="https://plyra-ui.vercel.app/components/data-grid"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/data-grid-dark.png"><img src=".github/images/data-grid-light.png" alt="A data grid of ship repair orders with sorting, row selection, status badges and pages."></picture></a> | <a href="https://plyra-ui.vercel.app/components/dashboard-layouts"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/dashboard-dark.png"><img src=".github/images/dashboard-light.png" alt="A dashboard with three key numbers above a bar chart of hours worked each day."></picture></a> |

## Quick start

You need Angular 21.2 or later, or Angular 22.

```bash
ng add @plyra/ui
```

This installs Plyra with the Angular CDK that matches your version, adds the styles and the provider, and asks which look to start from.

To do it by hand instead:

```bash
npm install @plyra/ui @angular/cdk@22
```

The number after `cdk@` must match your Angular version, so use `@angular/cdk@21` with Angular 21.

Add the stylesheet in `angular.json`:

```json
"styles": ["node_modules/@plyra/ui/styles/plyra.css", "src/styles.css"]
```

Add the provider:

```typescript
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { providePlyra } from '@plyra/ui';

bootstrapApplication(App, {
  providers: [provideRouter(routes), providePlyra({ mode: 'system' })],
});
```

Use a component:

```typescript
import { Component } from '@angular/core';
import { PlButton } from '@plyra/ui';

@Component({
  selector: 'app-root',
  imports: [PlButton],
  template: `<button plButton variant="solid" tone="primary">Save changes</button>`,
})
export class App {}
```

Next, follow [Getting started](docs/getting-started.md) to frame an app, build a form and add your own screens.

## How it's tested

| Check         | What it covers                                                 |
| ------------- | -------------------------------------------------------------- |
| Accessibility | An axe scan of every component page, in light and dark         |
| Contrast      | 428 colour pairs across the four themes                        |
| Small screens | Every page fits a 320px wide screen                            |
| Behaviour     | Unit tests, and browser tests for keyboard use and interaction |

The [component checklist](docs/component-checklist.md) shows which components have their own tests, and which don't yet.

## Known limits

- Browser tests run in Chromium only. Firefox and Safari are not tested yet.
- Plyra has not been tested by hand with NVDA, JAWS or VoiceOver. Do that before you claim conformance for a product.
- Server-side rendering is untested.
- The rich text editor uses `document.execCommand`, which browsers have deprecated but still support.
- The code editor highlights and indents. It has no completion or error checking.
- Some longer built-in strings are English only and are not in `PL_MESSAGES`.

## Work on Plyra

You need Node 24.

```bash
npm ci
npm start            # documentation and playground on http://localhost:4300
```

| Command                | Does                                                                              |
| ---------------------- | --------------------------------------------------------------------------------- |
| `npm run generate`     | Builds tokens, API data and guides                                                |
| `npm run build`        | Builds the library to `dist/plyra` and the site to `dist/docs`                    |
| `npm run typecheck`    | Checks types and templates                                                        |
| `npm run check:css`    | Finds raw colours and unknown tokens                                              |
| `npm run check:docs`   | Finds components without complete documentation, and updates the checklist        |
| `npm run check:ng-add` | Tests `ng add` on new applications                                                |
| `npm test`             | Unit tests                                                                        |
| `npm run test:e2e`     | Browser and accessibility tests; run `npx playwright install chromium` once first |
| `npm run verify`       | All of the above, in order                                                        |

Read more: [Architecture](docs/architecture.md) · [Theming](docs/theming.md) · [Accessibility](docs/accessibility.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

## Licence

[MIT](LICENSE). Made by [Pardeep Kumar](https://github.com/pardeep-k).
