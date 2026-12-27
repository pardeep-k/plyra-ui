# Accessibility

Plyra aims for WCAG 2.2 level AA. Components do their part, but a page can still fail, so this guide says who does what.

## What Plyra does

- **Keyboard.** Every component works without a pointer. Its page lists the keys.
- **Focus.** Focus is always visible. Dialogs, drawers and menus move focus in and return it.
- **Names and roles.** Fields connect their label, hint and error. Icon buttons require a label.
- **Announcements.** Results, errors, toasts and moves are announced without moving focus.
- **Contrast.** The build fails if a text or control colour drops below its limit, in light, dark and both high contrast themes.
- **Target size.** Targets are at least 24 by 24px.
- **Dragging.** Sorting, boards and split panes also work with keys.
- **Motion.** The reduced motion setting is respected.
- **Forced colours.** Selected and current states keep a visible mark in Windows contrast themes.

## What stays with you

- Write labels and link texts that make sense alone.
- Give each page one `h1` and headings in order. `pl-page` creates the `h1`.
- Give repeated regions different names, such as two navigations.
- Describe pictures, and say what charts show.
- Set the page language and the title of each route.
- Move focus sensibly after you remove something, such as a deleted row.
- Test your own brand colours if you override single tokens. Colours set through `colors` get safe steps; single tokens are used as given.

## Helpers

- `plVisuallyHidden` hides text from sight but not from screen readers.
- `plAutofocus` focuses an element when it appears. Use it only after an action the person took.
- `plRovingFocus` makes a group one Tab stop with arrow keys inside, for your own toolbars. Mark each item with `data-pl-item`.
- `PlAnnouncer` reads out a message, as in `inject(PlAnnouncer).announce('Order saved')`.

## How it is tested

Every page of this site, with its live examples, is checked by axe in light and dark. Browser tests cover the keyboard behaviour of the main components. Automatic checks find only some problems. Plyra has not yet been tested by people who use assistive technology, or by hand with NVDA, JAWS or VoiceOver. Do that before you claim conformance for a product.

## Check a screen yourself

1. Unplug the mouse and finish the main task.
2. Zoom to 400% and check that nothing is cut off.
3. Turn on high contrast and dark theme.
4. Listen to the page with a screen reader.
5. Submit the form empty and see if you know what to do.
