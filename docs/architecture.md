# Architecture

How the design system is built, for people who work on it.

## Folders

| Path                           | Holds                                   |
| ------------------------------ | --------------------------------------- |
| `tokens/tokens.mjs`            | The one source of every token           |
| `projects/plyra/src/lib`       | Components, by family                   |
| `projects/plyra/styles`        | CSS, one file per family                |
| `projects/docs/src/examples`   | One live example or more per page       |
| `projects/docs/src/content.ts` | Guidance for each component and pattern |
| `projects/docs/src/play.ts`    | Starting values for the playground      |
| `docs`                         | These guides, in Markdown               |
| `scripts`                      | Generators and checks                   |
| `tests/e2e`                    | Browser tests                           |

## What is generated

`npm run generate` runs three scripts.

1. `build-tokens.mjs` writes `tokens.css`, `tokens.json` and `core/tokens.ts`. It stops if a colour pair misses its contrast limit.
2. `build-utilities.mjs` writes `utilities.css` and the class list from the same tokens. It stops if a class has the name of a component.
3. `build-api.mjs` reads the library source with the TypeScript compiler. It writes the API tables, the example source and the guides.

So API pages cannot drift from the code. Never edit a generated file.

## Decisions

**Angular, because this repository uses it.** The library is built with Angular 21 and also works in Angular 22. It uses standalone components, signals and `OnPush`. It works without zone.js.

**Angular CDK under the overlays.** Positioning, focus traps and live announcements are hard to get right and have no look of their own. CDK is the only UI dependency.

**Plain CSS in cascade layers.** Styles are global classes with a `pl-` prefix in `@layer pl.*`. Applications can override them with ordinary CSS. The cost is that inner classes are visible, so treat them as private.

**Attribute selectors for native elements.** `button plButton` and `input plInput` keep native behaviour, forms and autofill.

**A small set of utility classes, not a copy of Tailwind.** They cover spacing, layout, text, colour and state, and use only token values. A larger set would need its own build step.

**Brand colours are a style sheet.** `PlTheme` writes them into the `pl.brand` layer for each theme, so a part of the page with its own theme gets them too. It uses Angular's CSP nonce.

**One entry point.** Imports are simple and the production build removes unused code. Separate entry points can come later without breaking imports.

**Own documentation site instead of Storybook.** The site uses the library for its own shell, which tests it daily, and its content is checked by a script.

**Charts are hand-made SVG.** Four chart types cover dashboards without a chart library. For maps or large data sets, use a chart library with the `chart-*` tokens.

## Kept apart from the product

The folder has its own lockfile and is not an npm workspace of the main repository. The product's install, build and deployment do not touch it.
