# Changelog

Changes are listed for people who upgrade. Versions follow the policy in the [contribution guidelines](/guide/contributing).

## Unreleased

The design system is now called Plyra. It was called Keel. To upgrade, change these names:

- The package `@keel/ui` is now `@plyra/ui`, and `styles/keel.css` is now `styles/plyra.css`.
- `provideKeel` is now `providePlyra`.
- Classes, elements, attributes, CSS variables and cascade layers start with `pl` instead of `kl`: `klButton` is `plButton`, `--kl-primary` is `--pl-primary`.
- TypeScript names start with `Pl` and `PL_` instead of `Kl` and `KL_`.
- The token `--kl-keel-line` is now `--pl-ply-line`.
- A saved theme choice is stored under a new key, so people choose it once more.

## 1.0.0 (27 December 2026)

The first version.

- Tokens for colour, type, space, size, shape, elevation, layers, motion and density, as CSS, JSON and TypeScript.
- A white default theme with near-black main buttons, plus dark and high contrast themes and three densities.
- Any palette from one or two hex values, changed while the app runs. The `action` setting puts the brand colour on main buttons.
- Utility classes for spacing, layout, text and colour, which can respond to state and to the space around them.
- Components for actions, forms, navigation, data display, feedback, advanced tools and layout.
- Ready patterns, from sign-in to file management.
- Documentation site, theme builder and playground.
