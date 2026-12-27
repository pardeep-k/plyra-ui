# Installation

Keel needs Angular 21.2 or later. It uses Angular CDK for overlays and focus handling, and no other UI library.

## Get the package

Keel is not on the public npm registry. Build it from this repository, then install the packed file.

```bash
npm ci
npm run build:lib
npm pack ./dist/keel --pack-destination ./dist
```

In your application:

```bash
npm install /path/to/keel/dist/keel-ui-1.0.0.tgz @angular/cdk@21
```

To share it with a team, publish the same file to your own registry.

## Add the stylesheet

Add one stylesheet. In `angular.json`:

```json
"styles": ["node_modules/@keel/ui/styles/keel.css", "src/styles.css"]
```

For classes such as `kl-p-4` and `kl-text-muted`, also add `node_modules/@keel/ui/styles/utilities.css`. See [Using classes](/guide/utilities).

Keel puts all its CSS in cascade layers named `kl.*`. CSS outside a layer always wins over it, so your own classes can adjust any component without `!important`.

This also means that element rules in an existing application, such as `button { … }`, will change Keel components. Put those rules in a layer that comes first:

```css
@layer legacy, kl;
@import './old-styles.css' layer(legacy);
```

## Add the provider

```typescript
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideKeel } from '@keel/ui';

bootstrapApplication(App, {
  providers: [provideRouter(routes), provideKeel({ mode: 'system' })],
});
```

`provideKeel` starts the theme service. See [Theming](/guide/theming) for its options. Navigation components with a `route` need the Angular router.

## Add the font

Keel is drawn for Archivo, and falls back to the system font without it. The font is optional:

```bash
npm install @fontsource-variable/archivo
```

```json
"styles": ["node_modules/@fontsource-variable/archivo/wdth.css", "node_modules/@keel/ui/styles/keel.css"]
```

## Check that it works

```html
<button klButton variant="solid" tone="primary">Save changes</button>
```

Import `KlButton` in the component that uses it. You should see a near-black button with soft corners.
