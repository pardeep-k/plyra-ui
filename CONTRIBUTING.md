# Contribution guidelines

Thank you for improving Plyra. Talk about new components before you build them: name the products that need one, and what they use today.

## Set up

```bash
npm ci
npx playwright install chromium
npm start
```

The site opens on `http://localhost:4300`. You need Node 24.

## Add a component

1. Write it in the matching folder of `projects/plyra/src/lib`. Use signals, `OnPush` and strict types. Export it from `public-api.ts`.
2. Give the class and every unclear input a doc comment. The API table shows them.
3. Style it in the family's CSS file, with tokens only.
4. Add an `Ex…` example in `projects/docs/src/examples`.
5. Add its guidance in `content.ts` and its starting values in `play.ts`.
6. Add a unit test for logic, and a browser test for keyboard behaviour.
7. Run `npm run verify`.

## A component is done when

- it works with a keyboard and has a visible focus style
- it has a name, a role and a state for assistive technology
- it works in light, dark and high contrast, in all densities and from right to left
- it fits a 320px wide screen
- long text, no data, loading and errors look right
- its page is complete and `npm run check:docs` passes

## Style of code

- Prefer native elements to roles.
- Keep one way to do a thing. Add an input only when two products need it.
- Use logical CSS properties, such as `margin-inline-start`.
- No raw colours, and no sizes where a token exists. `npm run check:css` checks this.

## Style of words

Write short, plain sentences in sentence case. Start button labels with a verb. Say how to fix an error.

## Versions

Plyra follows semantic versioning.

- **Patch**: fixes that need no change in applications.
- **Minor**: new components, inputs or tokens. Inner classes and exact pixels may change.
- **Major**: removed or renamed inputs, tokens or components.

Before a major change, mark the old name as deprecated for at least one minor version and say what to use instead.

Write each change in `CHANGELOG.md` for the person who upgrades.

The version menu in the docs lists earlier versions from `projects/docs/src/versions.ts`. When a new major version comes out, publish the docs of the last release before it at their own address and add it there with its Angular versions. Minor and patch releases need no entry.
