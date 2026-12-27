# Using classes

Utility classes let you lay out and style a screen without writing CSS. Each one does a single thing and starts with `kl-`. They are plain CSS, so they work in any HTML, with or without Angular.

See them working and search all of them in the [class list](/utilities).

## Add the file

The classes are a separate file of about 13 kB compressed. Add it after the main stylesheet:

```json
"styles": [
  "node_modules/@keel/ui/styles/keel.css",
  "node_modules/@keel/ui/styles/utilities.css",
  "src/styles.css"
]
```

## Build something

```html
<div class="kl-bg-surface kl-border kl-rounded-lg kl-p-4 kl-flex kl-column kl-gap-3">
  <h3 class="kl-h4 kl-m-0">Halcyon</h3>
  <p class="kl-m-0 kl-text-muted">Shaft alignment</p>
  <button klButton variant="solid" tone="primary" class="kl-self-start">Finish job</button>
</div>
```

The numbers are steps of the spacing scale: `kl-p-4` is `--kl-space-4`, which is 16px. Sides are `t`, `b`, `s` (start), `e` (end), `x` and `y`. Start and end follow the reading direction.

## They follow the theme

No class holds a fixed colour. `kl-bg-primary` is your brand colour, `kl-text-muted` is the quiet text colour of the current theme. Change the palette or switch to dark, and the classes follow. So there is no dark version of a class.

## Change with the state

Put the state on an element. Classes on it, and on everything inside it, can react:

```html
<li [attr.data-kl-state]="state()" class="kl-p-4 kl-smooth kl-when-failed:bg-error-soft">
  Halcyon
  <span class="kl-hidden kl-when-saving:block">Saving</span>
</li>
```

You set `saving`, `saved`, `failed`, `changed`, `conflict` and `stale` yourself, and can combine them with a space. `selected`, `open` and `busy` read the ARIA attributes that Keel components already set, so they need no extra work.

Colour alone is not enough. Always show or say the state in words as well.

## Change with the space

| Start of the class                  | Applies when                                                   |
| ----------------------------------- | -------------------------------------------------------------- |
| `kl-in-sm:` `kl-in-md:` `kl-in-lg:` | The nearest `kl-adapt` box is at least 480, 768 or 1024px wide |
| `kl-sm:` `kl-md:` `kl-lg:`          | The screen is at least that wide                               |

```html
<section class="kl-adapt">
  <div class="kl-grid kl-cols-1 kl-in-md:cols-3 kl-gap-4">…</div>
</section>
```

Prefer `kl-in-`. The same part then works in a page, a drawer and a narrow column. Write the smallest layout first, and add to it.

## Classes or components

| Use                                  | For                                                         |
| ------------------------------------ | ----------------------------------------------------------- |
| Components                           | Anything people operate: buttons, fields, menus, tables     |
| Layout directives, such as `klStack` | Layout in Angular templates, with checked values            |
| Classes                              | Small adjustments, plain content, and pages without Angular |
| Your own CSS with tokens             | Anything repeated often enough to deserve a name            |

Classes give no behaviour. A `div` that looks like a button is still not a button.

## With Tailwind or Bootstrap

Every name starts with `kl-`, so nothing collides. Keel is in cascade layers, so unlayered Bootstrap rules win over it. Load Bootstrap into an earlier layer, as [Installation](/guide/installation) shows.
