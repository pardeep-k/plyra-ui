# Plyra design system

An Angular 21 design system: tokens, accessible components, layouts and patterns, with a documentation site and a playground. Its only UI dependency is Angular CDK.

## Run it

```bash
npm ci
npm start            # documentation and playground on http://localhost:4300
```

## Commands

| Command              | Does                                                                              |
| -------------------- | --------------------------------------------------------------------------------- |
| `npm run generate`   | Builds tokens, API data and guides                                                |
| `npm run build`      | Builds the library to `dist/plyra` and the site to `dist/docs`                    |
| `npm run typecheck`  | Checks types and templates                                                        |
| `npm run check:css`  | Finds raw colours and unknown tokens                                              |
| `npm run check:docs` | Finds components without complete documentation, and updates the checklist        |
| `npm test`           | Unit tests                                                                        |
| `npm run test:e2e`   | Browser and accessibility tests; run `npx playwright install chromium` once first |
| `npm run verify`     | All of the above, in order                                                        |

## Use it in an application

See [docs/installation.md](docs/installation.md), then [docs/getting-started.md](docs/getting-started.md).

## Read more

- [Architecture](docs/architecture.md)
- [Theming](docs/theming.md)
- [Accessibility](docs/accessibility.md)
- [Contributing](CONTRIBUTING.md) and the [component checklist](docs/component-checklist.md)
- [Changelog](CHANGELOG.md)

## Licence

[MIT](LICENSE)
