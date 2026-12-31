# Developer guidelines

How to use Plyra well in an application.

## Import what you use

Every component is standalone. Import each one in the component that uses it. Plyra is one entry point, and unused components are removed by the production build. The stylesheet is loaded whole.

## Bind values

Controls have a `value` you can bind with signals, and they work with reactive forms and `ngModel`.

```html
<pl-switch [(value)]="alerts">Wind alerts</pl-switch>
<pl-switch formControlName="alerts">Wind alerts</pl-switch>
```

Native inputs stay native: add `plInput` to `input`, `textarea` or `select`.

## Dates are text

Date controls use `YYYY-MM-DD` and time controls `HH:mm`. That avoids the time zone errors that come with `Date` objects. `plDate` has helpers for adding days, comparing and formatting.

## Dialogs from code

Use `PlDialogs` when a dialog belongs to an action, not to a template.

```typescript
const dialogs = inject(PlDialogs);

const sure = await dialogs.confirm({
  title: 'Delete order WO-1184?',
  message: 'Its files are deleted too.',
  confirmLabel: 'Delete order',
  tone: 'danger',
});

const crew = await dialogs.open<string[]>(AssignCrew, {
  label: 'Assign crew',
  size: 'md',
  data: { order },
});
```

When the work takes time or can fail, pass it as `action`. The dialog stays open until it ends, and people can try again after a failure. `confirm` resolves to `true` once the work is done.

```typescript
const deleted = await dialogs.confirm({
  title: 'Delete order WO-1184?',
  message: 'Its files are deleted too.',
  confirmLabel: 'Delete order',
  tone: 'danger',
  action: () => api.deleteOrder('WO-1184'),
  failure: 'The order was not deleted. Check your connection and try again.',
});
```

`confirm` resolves to `false` when someone cancels. `open` resolves to `undefined` when the dialog is dismissed. Your component injects `DialogRef` and `DIALOG_DATA` from `@angular/cdk/dialog`.

## Toasts

Place one `pl-toast-outlet` in the root component, then inject `PlToasts`.

```typescript
toasts.show({ message: 'Report sent', tone: 'success' });
toasts.snackbar({ message: 'Order archived', action: { label: 'Undo', run: () => restore() } });
```

## Translate

Provide your own words for built-in text and for validation messages.

```typescript
providers: [
  { provide: PL_MESSAGES, useValue: { ...PL_DEFAULT_MESSAGES, close: 'Schließen' } },
  {
    provide: PL_ERROR_MESSAGES,
    useValue: { ...PL_DEFAULT_ERRORS, required: () => 'Bitte ausfüllen.' },
  },
];
```

Dates and weekdays follow the Angular `LOCALE_ID`. A few longer sentences inside advanced components, such as keyboard hints, are English only for now.

## Test

Find elements by role and name, as people do. Do not select Plyra's inner classes; they can change in a minor version.

```typescript
await page.getByRole('button', { name: 'Save changes' }).click();
```

## Security

- The rich text editor cleans its HTML with an allow list. Clean it again on the server.
- File type and size checks in the browser are a convenience. Repeat them on the server.
- `providePlIcons` trusts its input. Never pass markup that came from a user.

## Known limits

- The rich text editor uses the browser's own editing commands. It has no tables, images or shared editing.
- The code editor colours code. It has no completion or error checks.
- Virtual lists and tables need rows of one height.
- Server rendering has not been tested.
