# Foundations

Foundations are the decisions behind every component. Their values are [design tokens](/tokens): CSS variables that start with `--pl-`.

## Colour

Components use **roles**, such as `--pl-surface` or `--pl-primary`, never raw palette colours. A theme gives each role a value, which is how one component works in light, dark and high contrast.

| Group    | Roles                                                                                     | Use                                                                       |
| -------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Surfaces | `bg`, `surface`, `surface-sunken`, `surface-raised`, `surface-overlay`, `surface-inverse` | Page, panels, wells, menus                                                |
| Text     | `fg`, `fg-muted`, `fg-subtle`, `fg-disabled`, `fg-inverse`                                | From most to least important                                              |
| Borders  | `border`, `border-strong`, `border-control`, `border-disabled`                            | `border-control` keeps 3:1 contrast for inputs                            |
| Action   | `action`, `action-hover`, `action-active`, `on-action`                                    | The main button                                                           |
| Intents  | `primary`, `secondary`, `tertiary`, `success`, `warning`, `error`, `info`                 | Each has `-hover`, `-active`, `-soft`, `-soft-hover`, `-fg` and `-border` |
| States   | `state-hover`, `state-active`, `state-selected`, `state-disabled`                         | Rows, menu items and quiet buttons                                        |
| Charts   | `chart-1` to `chart-6`                                                                    | Series, always in this order                                              |

Use `--pl-on-primary` for text on `--pl-primary`, and `--pl-primary-fg` for primary coloured text on a surface.

## Typography

Poppins sets all text. Numbers that must line up, in tables and statistics, use `font-numeric`, which is Archivo, because the digits of Poppins have different widths. Body text is 14px; form text is at least 16px on touch screens, so phones do not zoom in.

- `pl-display-1` and `pl-display-2` for landing pages
- `pl-h1` to `pl-h6` for headings; choose the element by outline, and the class by size
- `pl-body-lg`, `pl-body`, `pl-body-sm`, `pl-caption`, `pl-overline`, `pl-code`
- `pl-prose` around formatted text, such as an article

## Spacing

The scale is built on 4px: `space-1` is 4px, `space-4` is 16px. Use small steps inside a component and large ones between sections. Layout components take the same names, as in `gap="4"`, and so do the [utility classes](/guide/utilities).

## Sizing and touch

Controls have three heights that follow the density setting. Every target is at least 24 by 24px, as WCAG 2.5.8 asks.

## Radius and borders

Corners are soft: 10px on controls and 14px on cards. Small parts, such as checkboxes, use less. Borders are 1px. The ply line is 3px.

## Elevation

Surfaces on the page have borders, not shadows. Shadows mean that something floats: `shadow-2` for sticky parts, `shadow-3` for menus, `shadow-4` for dialogs.

## Layers

`z-sticky`, `z-nav`, `z-fab`, `z-overlay`, `z-toast` and `z-skip-link`, in that order. Do not add your own numbers between them.

## Grid, containers and breakpoints

The grid has 12 columns. Breakpoints are 480, 768, 1024, 1280 and 1536px. See [Choosing a layout](/guide/layouts).

## Motion

Motion shows where something came from. Small changes take 120ms, panels 360ms. Things that move from one place to another use a soft spring, `ease-spring`. When someone asks their system for less motion, durations drop to almost nothing.

Things leave as well as arrive. A dialog, menu or toast fades or slides away, faster than a person can wait for it: focus moves back at once, and the next click works. In tabs and switches the mark of the chosen item glides from the last one, so the eye can follow it.

## Icons

[Icons](/icons) are 24px line drawings with square ends. Add your own with `providePlIcons`.
