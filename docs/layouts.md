# Choosing a layout

Layouts arrange other components. Pick from the outside in.

| Need                                | Use                                                      |
| ----------------------------------- | -------------------------------------------------------- |
| The frame of an application         | [App shell](/components/app-shell)                       |
| A page with title and actions       | [Page layout](/components/page-layout)                   |
| A list beside the selected item     | [Master-detail layout](/components/master-detail-layout) |
| Filters or a summary beside content | [Split layout](/components/split-layout)                 |
| Panes that people resize            | [Split pane](/components/split-pane)                     |
| Cards of equal width                | [Grid](/components/grid) with `minColumn`                |
| Main column and aside               | [Grid](/components/grid) with columns                    |
| Fields or sections in a column      | [Stack](/components/stack)                               |
| A row of controls                   | [Flex](/components/flex)                                 |
| Tags or chips that wrap             | [Cluster](/components/cluster)                           |
| One surface with padding            | [Box](/components/box)                                   |

## A typical page

```html
<pl-app-shell>
  <pl-navbar plShellTop>…</pl-navbar>
  <pl-sidebar plShellNav [items]="nav" />
  <pl-page heading="Vessels">
    <button plPageActions plButton variant="solid" tone="primary">Add vessel</button>
    <pl-split-layout>
      <div plAside>Filters</div>
      <pl-data-grid label="Vessels" [rows]="rows()" [columns]="columns" />
    </pl-split-layout>
  </pl-page>
</pl-app-shell>
```

## Narrow screens

- The app shell turns its navigation into a drawer below 1024px.
- Split and master-detail layouts stack.
- `plGrid minColumn` wraps by itself and needs no breakpoints.
- Use `PlBreakpointState` only to swap one component for another, not to change sizes.

## Direction

All spacing uses logical properties, so layouts mirror when `dir="rtl"` is set on the page or a section. Arrow keys, drag handles and icons that point along the text follow the direction too. One-time codes always read left to right. The playground has a switch for this.
