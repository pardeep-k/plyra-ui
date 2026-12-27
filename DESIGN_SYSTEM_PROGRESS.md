# Plyra progress

Last updated 27 December 2026. Version 1.0.0.

## Completed

All 14 phases of the brief have been built.

- Tokens for four themes (light, dark, and high contrast of each), three densities and brand colours from one hex value.
- A white default theme with near-black main buttons and one violet for active things. Any palette from one or two hex values, changed at runtime and tested with a dozen difficult colours.
- 440 utility classes in an optional file, generated from the tokens. They can respond to state (`pl-when-saving:`), to the space around them (`pl-in-md:`) and to the screen (`pl-md:`).
- 136 public components and directives, including the enterprise patterns. The [checklist](docs/component-checklist.md) lists every entry with its docs, example, playground and test coverage.
- Documentation site with 129 component pages, 13 guides, a token browser, a theme builder and a playground.
- API tables, example code and guides are generated from source, so they cannot drift.

### Last verification

Run locally on Windows 11 against the production build of the documentation.

| Check                  | Command                                   | Result         |
| ---------------------- | ----------------------------------------- | -------------- |
| Token contrast         | `npm run generate`                        | 428 pairs pass |
| Types                  | `npm run typecheck`                       | Pass           |
| Library build          | `npm run build:lib`                       | Pass           |
| Unit tests             | `npm test`                                | 61 pass        |
| Page quality           | `npx playwright test quality`             | 278 pass       |
| Interaction and themes | `npx playwright test interaction themes`  | 57 pass        |
| CSS and docs rules     | `npm run check:css`, `npm run check:docs` | Pass           |

The page quality tests cover console errors, axe in light and dark, colour contrast in both high contrast themes, and overflow at 320px.

The packed library was also installed in a separate, empty Angular app. The code from the getting started guide built with strict templates, and its form validation, brand colour and toast worked in Chromium.

## Remaining

The redesign away from the first, Clarity-like look has two of four steps done: the white theme with dynamic palettes, and utility classes. Still to do:

- Component classes for plain HTML, such as a button, card, badge, field and table.
- The live components from the concept: a list, field and action button that save, fail, undo and settle conflicts themselves, and the floating dock. They need a shared data-state layer.

Version 1.0.0 is tagged in git but not on a public registry. Still open:

1. Test with NVDA, JAWS or VoiceOver. Automated checks do not replace this.
2. Test in Firefox and Safari. Only Chromium has been used.
3. Check that the npm name is free, choose a licence and publish. The package is private.
4. Run these checks in CI.

## Architecture decisions

- **Angular, not React.** Angular CDK is the only UI dependency.
- **Own repository.** Plyra started inside a product repository, under the name Keel, and moved out at 1.0.0. No product uses it yet.
- **CSS in cascade layers.** An app's own unlayered CSS always wins, so overrides need no `!important`.
- **One entry point.** Imports stay simple, and unused components are tree-shaken.
- **Own docs site instead of Storybook.** It is built with Plyra, so it also tests Plyra.

The reasons are in [architecture](docs/architecture.md).

## File structure

```text
plyra/
  projects/plyra/src/lib/   Components by area: core, actions, forms, navigation, data, overlays, layout, advanced, patterns
  projects/plyra/styles/    Stylesheets and generated tokens
  projects/docs/src/       Documentation site, examples and playground
  docs/                    Guides shown on the site
  scripts/                 Generators and checks
  tests/e2e/               Browser tests
```

## Known issues

- The rich text editor uses `document.execCommand`, which browsers have deprecated but still support.
- The code editor highlights and indents. It has no completion or diagnostics.
- Server-side rendering is untested.
- Some longer built-in strings are English only and are not in `PL_MESSAGES`.
- Of 129 documented entries, 38 have their own unit tests and 48 have interaction tests. All have page quality tests.

## Next steps

1. Do the screen reader and cross-browser checks above.
2. Try Plyra on one low-risk screen of a real product.
