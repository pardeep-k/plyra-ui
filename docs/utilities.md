# Using classes

Utility classes let you lay out and style a screen without writing CSS. Each one does a single thing and starts with `pl-`. They are plain CSS, so they work in any HTML, with or without Angular.

See them working and search all of them in the [class list](/utilities).

## Add the file

The classes are a separate file of about 13 kB compressed. Add it after the main stylesheet:

```json
"styles": [
  "node_modules/@plyra/ui/styles/plyra.css",
  "node_modules/@plyra/ui/styles/utilities.css",
  "src/styles.css"
]
```

## Build something

```html
<div class="pl-bg-surface pl-border pl-rounded-lg pl-p-4 pl-flex pl-column pl-gap-3">
  <h3 class="pl-h4 pl-m-0">Halcyon</h3>
  <p class="pl-m-0 pl-text-muted">Shaft alignment</p>
  <button plButton variant="solid" tone="primary" class="pl-self-start">Finish job</button>
</div>
```

The numbers are steps of the spacing scale: `pl-p-4` is `--pl-space-4`, which is 16px. Sides are `t`, `b`, `s` (start), `e` (end), `x` and `y`. Start and end follow the reading direction.

## They follow the theme

No class holds a fixed colour. `pl-bg-primary` is your brand colour, `pl-text-muted` is the quiet text colour of the current theme. Change the palette or switch to dark, and the classes follow. So there is no dark version of a class.

## Change with the state

Put the state on an element. Classes on it, and on everything inside it, can react:

```html
<li [attr.data-pl-state]="state()" class="pl-p-4 pl-smooth pl-when-failed:bg-error-soft">
  Halcyon
  <span class="pl-hidden pl-when-saving:block">Saving</span>
</li>
```

You set `saving`, `saved`, `failed`, `changed`, `conflict` and `stale` yourself, and can combine them with a space. `selected`, `open` and `busy` read the ARIA attributes that Plyra components already set, so they need no extra work.

Colour alone is not enough. Always show or say the state in words as well.

## Change with the space

| Start of the class                  | Applies when                                                   |
| ----------------------------------- | -------------------------------------------------------------- |
| `pl-in-sm:` `pl-in-md:` `pl-in-lg:` | The nearest `pl-adapt` box is at least 480, 768 or 1024px wide |
| `pl-sm:` `pl-md:` `pl-lg:`          | The screen is at least that wide                               |

```html
<section class="pl-adapt">
  <div class="pl-grid pl-cols-1 pl-in-md:cols-3 pl-gap-4">…</div>
</section>
```

Prefer `pl-in-`. The same part then works in a page, a drawer and a narrow column. Write the smallest layout first, and add to it.

## Classes or components

| Use                                  | For                                                         |
| ------------------------------------ | ----------------------------------------------------------- |
| Components                           | Anything people operate: buttons, fields, menus, tables     |
| Layout directives, such as `plStack` | Layout in Angular templates, with checked values            |
| Classes                              | Small adjustments, plain content, and pages without Angular |
| Your own CSS with tokens             | Anything repeated often enough to deserve a name            |

Classes give no behaviour. A `div` that looks like a button is still not a button.

## With Tailwind or Bootstrap

Every name starts with `pl-`, so nothing collides. Plyra is in cascade layers, so unlayered Bootstrap rules win over it. Load Bootstrap into an earlier layer, as [Installation](/guide/installation) shows.
