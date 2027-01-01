# Installation

## Angular versions

| Plyra           | Angular                  |
| --------------- | ------------------------ |
| 1.0.1 and later | 21.2 or later, and 22    |
| 1.0.0           | 21.2 or later, before 22 |

Angular 20 and earlier are not supported. Update Angular first: npm stops the install when the versions do not match.

Plyra uses Angular CDK for overlays and focus handling, and no other UI library.

## Install with one command

```bash
ng add @plyra/ui
```

This installs Plyra with the Angular CDK that matches your version, adds the styles and the provider, and asks which look to start from.

| Option        | Values                                            | Default                                        |
| ------------- | ------------------------------------------------- | ---------------------------------------------- |
| `--preset`    | `default`, `cobalt`, `harbour`, `forest`, `berry` | `default`. See [Theming](/guide/theming)       |
| `--fonts`     | `true`, `false`                                   | `true`: installs Poppins and Archivo           |
| `--utilities` | `true`, `false`                                   | `false`. See [Using classes](/guide/utilities) |
| `--project`   | The name of an application                        | Needed when the workspace has several          |

Running it again changes nothing that is already set up. To change the look later, edit `providePlyra`.

The rest of this page does the same by hand. If you used the command, go straight to the last section.

## Get the package

```bash
npm install @plyra/ui @angular/cdk@22
```

The number after `cdk@` must match your Angular version, so use `@angular/cdk@21` with Angular 21. Plyra does not work without it, and npm does not add it for you.

## Add the stylesheet

Add one stylesheet. In `angular.json`:

```json
"styles": ["node_modules/@plyra/ui/styles/plyra.css", "src/styles.css"]
```

For classes such as `pl-p-4` and `pl-text-muted`, also add `node_modules/@plyra/ui/styles/utilities.css`. See [Using classes](/guide/utilities).

Plyra puts all its CSS in cascade layers named `pl.*`. CSS outside a layer always wins over it, so your own classes can adjust any component without `!important`.

This also means that element rules in an existing application, such as `button { … }`, will change Plyra components. Put those rules in a layer that comes first:

```css
@layer legacy, pl;
@import './old-styles.css' layer(legacy);
```

## Add the provider

```typescript
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { providePlyra } from '@plyra/ui';

bootstrapApplication(App, {
  providers: [provideRouter(routes), providePlyra({ mode: 'system' })],
});
```

`providePlyra` starts the theme service. See [Theming](/guide/theming) for its options. Navigation components with a `route` need the Angular router.

## Add the font

Plyra is drawn for Poppins, with Archivo for numbers in tables and statistics. Without them it falls back to the system font. Both are optional:

```bash
npm install @fontsource/poppins @fontsource-variable/archivo
```

```json
"styles": [
  "node_modules/@fontsource/poppins/400.css",
  "node_modules/@fontsource/poppins/500.css",
  "node_modules/@fontsource/poppins/600.css",
  "node_modules/@fontsource/poppins/700.css",
  "node_modules/@fontsource-variable/archivo/index.css",
  "node_modules/@plyra/ui/styles/plyra.css"
]
```

To use another font, load it and set the `font-sans` token. See [Theming](/guide/theming).

## Check that it works

```html
<button plButton variant="solid" tone="primary">Save changes</button>
```

Import `PlButton` in the component that uses it. You should see a near-black button with soft corners.
