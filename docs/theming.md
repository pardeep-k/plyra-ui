# Theming

Everything about the look can change while the application runs. Try it in the [theme builder](/theme-builder).

## Set the theme

```typescript
import { providePlyra } from '@plyra/ui';

providePlyra({
  mode: 'system',
  contrast: 'system',
  density: 'comfortable',
  colors: { primary: '#1f5fd6', neutral: '#5a6b8a' },
  action: 'ink',
  tokens: { 'radius-md': '8px', 'font-sans': "'Inter', sans-serif" },
});
```

| Option       | Values                                                                               | Notes                                           |
| ------------ | ------------------------------------------------------------------------------------ | ----------------------------------------------- |
| `preset`     | `cobalt`, `harbour`, `forest`, `berry`                                               | A look to start from                            |
| `mode`       | `light`, `dark`, `system`                                                            | `system` follows the device                     |
| `contrast`   | `standard`, `high`, `system`                                                         | `system` follows the device                     |
| `density`    | `compact`, `comfortable`, `spacious`                                                 | Control heights and padding                     |
| `colors`     | `primary`, `neutral`, `secondary`, `tertiary`, `success`, `warning`, `error`, `info` | One hex colour each                             |
| `action`     | `ink`, `brand`                                                                       | Main buttons: near black, or the primary colour |
| `tokens`     | Any token without `--pl-`                                                            | Used as given                                   |
| `storageKey` | Text or `null`                                                                       | Where the person's choice is saved              |

## Start from a preset

A preset sets colours, corners, density and font together.

```typescript
providePlyra({ preset: 'cobalt' });
```

| Preset    | Accent | Main button    | Corners | Density     | Font    |
| --------- | ------ | -------------- | ------- | ----------- | ------- |
| None      | Violet | Near black     | 10px    | Comfortable | Poppins |
| `cobalt`  | Blue   | Near black     | 4px     | Compact     | Archivo |
| `harbour` | Teal   | Primary colour | 10px    | Comfortable | Poppins |
| `forest`  | Green  | Primary colour | 6px     | Comfortable | Poppins |
| `berry`   | Pink   | Near black     | 14px    | Spacious    | Poppins |

Anything else you set wins over the preset, one value at a time. This keeps Cobalt's greys and corners with your own brand colour:

```typescript
providePlyra({ preset: 'cobalt', colors: { primary: '#0b6e4f' } });
```

A density that someone already chose in your application also wins. `PL_PRESETS` holds the values, if you want to build your own from one.

## Choose a palette

The default is a white page, near-black text and buttons, and one violet for whatever is active or chosen. Two colours change most of that:

- `primary` is your brand colour. Plyra uses the exact colour when it is easy to see on the page, and the nearest shade that is when it is not. It picks white or dark text for it and builds the quieter shades.
- `neutral` tints the greys, the page background and the near-black. Leave it out for plain white.

Contrast is kept for any colour you give. High contrast themes use your brand colour in darker or lighter shades and ignore `neutral`. The colours for success, warning and error keep their meaning, so change them with care.

## Change it while running

```typescript
import { PlTheme } from '@plyra/ui';

const theme = inject(PlTheme);
theme.mode.set('dark');
theme.density.set('compact');
theme.setColor('primary', '#0b6e4f');
theme.action.set('brand');
theme.setToken('radius-md', '0');
theme.reset();
```

`mode`, `contrast` and `density` are signals, so a toggle can bind to them: `[(value)]="theme.mode"`. The choice is saved in the browser. Colours and tokens are not saved, because they usually come from the customer account.

## Theme one part of a page

The theme attributes work on any element.

```html
<aside data-pl-theme="dark" data-pl-density="compact">…</aside>
```

It keeps your brand colours. Set a background and text colour on that element: `background: var(--pl-bg); color: var(--pl-fg)`. Menus and dialogs open at the end of the page, so they keep the page theme.

## Change one component

Some components read their own variable first. Set it on the component or any parent.

| Variable                                   | Changes                             |
| ------------------------------------------ | ----------------------------------- |
| `--pl-button-radius`, `--pl-button-height` | Buttons                             |
| `--pl-input-radius`, `--pl-input-bg`       | Inputs, selects and pickers         |
| `--pl-card-radius`                         | Cards                               |
| `--pl-navbar-bg`, `--pl-navbar-fg`         | Navbar                              |
| `--pl-sidebar-bg`                          | Sidebar                             |
| `--pl-grid-max-height`                     | Height at which a data grid scrolls |

```css
.checkout {
  --pl-button-radius: 999px;
}
```

For anything else, write plain CSS against the component's class. Your CSS wins because Plyra's is in a layer.

## Stop a flash of the wrong theme

Angular starts after the first paint. Put this in the `head` of `index.html` to set a saved theme earlier:

```html
<script>
  try {
    const saved = JSON.parse(localStorage.getItem('pl-theme') || '{}');
    document.documentElement.setAttribute('data-pl-theme', saved.mode || 'system');
  } catch {}
</script>
```

## Use tokens outside CSS

```typescript
import { PL_BREAKPOINTS, PL_THEMES } from '@plyra/ui';
```

`@plyra/ui/tokens.json` holds the same values for design tools and other platforms.
