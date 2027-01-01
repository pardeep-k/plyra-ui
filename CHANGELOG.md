# Changelog

Changes are listed for people who upgrade. Versions follow the policy in the [contribution guidelines](/guide/contributing).

## 1.3.0

- `ng add @plyra/ui` sets up an application with one command. It installs the matching Angular CDK, adds the styles and the provider, and asks which look to start from.
- `providePlyra` has a new `preset` option: `cobalt`, `harbour`, `forest` or `berry`. Each sets colours, corners, density and font together, and your own settings win over it. `PL_PRESETS` holds the values.
- The theme builder starts from the same presets.
- **Check your `package.json`:** npm no longer adds `@angular/cdk` by itself, because it could pick a version for a newer Angular. Plyra still needs it. If `@angular/cdk` is not in your dependencies, add the version that matches your Angular.

## 1.2.0

- The default font is now Poppins. Apps that load only Archivo keep it. Load Poppins as the installation guide shows, or set the `font-sans` token.
- Numbers in tables and statistics use the new token `--pl-font-numeric`, so their digits line up.
- `--pl-display-stretch` is now 100%, because Poppins has no wider cut. If you keep Archivo, set it to 112% for the wide headings.
- The time slots say “no longer free. Choose another time.” when a choice is lost.

## 1.1.0

- Dialogs, drawers, popovers, menus, lists, tooltips and toasts now leave the screen with a short animation. Focus still returns at once.
- In tabs and toggles, the mark of the chosen item glides to its new place. Accordion sections open and close smoothly, and ticks in checkboxes and radios grow in.
- Buttons have a new `outcome` input. `done` shows a tick and `failed` a cross, and the result is read out.
- `PlDialogs.confirm` can do the work itself. Pass `action`, and the dialog stays open with a spinner until it ends. When it fails, it shows `failure` and people can try again.
- New `pl-time-slots` shows the free times of a day to book one. If someone else takes the chosen time, it clears the choice and says so. While times load, the last ones stay in place.
- `PL_MESSAGES` has new texts: `done`, `failed`, `actionFailed`, `morning`, `afternoon`, `evening`, `slotTaken`, `slotLost` and `noSlots`. If you provide your own object without `...PL_DEFAULT_MESSAGES`, add them.
- Fixed: `action: 'brand'` now colours main buttons when the brand also has a `neutral` colour.
- Motion is softer: moving marks, switches, ticks and toasts use a spring, menus and dialogs grow in, drawers slide their whole width, and buttons give a little when pressed. `--pl-duration-base` is now 220ms and `--pl-duration-slow` 360ms.
- There are two new tokens, `--pl-ease-spring` and `--pl-z-behind`.
- Everything above follows the reduced motion setting.

## 1.0.2

- A popover near the edge of the screen now moves inwards so all of it is visible.

## 1.0.1

- Plyra now installs in Angular 22 applications. Angular 21.2 and later still work.
- A theme, contrast or density choice is now saved even when the page closes or reloads right after it.

## 1.0.0

The first version on npm, as `@plyra/ui`.

The design system is now called Plyra. It was called Keel. If you used a build of Keel, change these names:

- The package `@keel/ui` is now `@plyra/ui`, and `styles/keel.css` is now `styles/plyra.css`.
- `provideKeel` is now `providePlyra`.
- Classes, elements, attributes, CSS variables and cascade layers start with `pl` instead of `kl`: `klButton` is `plButton`, `--kl-primary` is `--pl-primary`.
- TypeScript names start with `Pl` and `PL_` instead of `Kl` and `KL_`.
- The token `--kl-keel-line` is now `--pl-ply-line`.
- A saved theme choice is stored under a new key, so people choose it once more.

It includes:

- Tokens for colour, type, space, size, shape, elevation, layers, motion and density, as CSS, JSON and TypeScript.
- A white default theme with near-black main buttons, plus dark and high contrast themes and three densities.
- Any palette from one or two hex values, changed while the app runs. The `action` setting puts the brand colour on main buttons.
- Utility classes for spacing, layout, text and colour, which can respond to state and to the space around them.
- Components for actions, forms, navigation, data display, feedback, advanced tools and layout.
- Ready patterns, from sign-in to file management.
- Documentation site, theme builder and playground.
