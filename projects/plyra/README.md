# Plyra

A design system for Angular 21.2 or later and Angular 22: tokens, accessible components, layouts and patterns. Its only UI dependency is Angular CDK.

[Documentation](https://plyra-ui.vercel.app) · [Playground](https://plyra-ui.vercel.app/playground) · [Source](https://github.com/pardeep-k/plyra-ui)

## Install

```bash
ng add @plyra/ui
```

This installs Plyra with the Angular CDK that matches your version, adds the styles and the provider, and asks which look to start from.

To do it by hand instead:

```bash
npm install @plyra/ui @angular/cdk@22
```

The number after `cdk@` must match your Angular version, so use `@angular/cdk@21` with Angular 21.

Add the stylesheet in `angular.json`:

```json
"styles": ["node_modules/@plyra/ui/styles/plyra.css", "src/styles.css"]
```

Add the provider:

```typescript
bootstrapApplication(App, {
  providers: [provideRouter(routes), providePlyra({ mode: 'system' })],
});
```

## Use

```typescript
import { Component } from '@angular/core';
import { PlButton } from '@plyra/ui';

@Component({
  selector: 'app-root',
  imports: [PlButton],
  template: `<button plButton variant="solid" tone="primary">Save changes</button>`,
})
export class App {}
```

## Licence

MIT
