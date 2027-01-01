# Library changes to follow the three rules: old to new

> This describes the step from 0.5 to 0.6. In 0.8.0, `SGDS_Layout` and `SGDS_SidebarLayout` were removed too: see [page layout](PAGE-LAYOUT.md#move-from-sgds_sidebarlayout).

Removing blocks and inputs breaks any screen that still uses them, so change the app and the library update together.

## Files

| File | What to do |
|---|---|
| `sgds-native.css` | Replace the whole native part at the end of the `SGDS` theme |
| `sgds-odc.js` | Replace the whole script |
| `block-specs.json`, `CATALOGUE.md` | The 13 blocks, 3 structures and 3 client actions that stay |

`sgds-web-components.umd.min.js` has not changed.

## Library: remove

- **24 blocks:** Button, IconButton, Link, Dropdown, OverflowMenu, Badge, Avatar, Divider, Table, DataTable, Alert, ProgressBar, Tooltip, Breadcrumb, Pagination, Stepper, Subnav, TableOfContents, Tabs, Card, Modal, Drawer, Accordion, AccordionItem (all with the `SGDS_` prefix)
- **Client action** `SGDS_ShowToast`. Use ODC's Message node or Notification
- **Structures** `SGDS_Column` and `SGDS_File`
- **Attribute** `Tone` of `SGDS_Item`. The side menu's count badge is now always SGDS white, the default it had when Tone was empty

## Blocks that stay: inputs that become classes

The class goes on the Container around the block. In the block, delete the input, and delete it from the JavaScript node in Render.

| Block | Old input | New class |
|---|---|---|
| SGDS_Icon | Size `"md"` | none, `md` is now the default |
| | Size, any other value | `sgds-icon-` + size. An empty Size used to mean `lg`, so it needs `sgds-icon-lg` |
| SGDS_StatusDot | Tone | `sgds-status-dot-` + tone. None for `accent` |
| SGDS_Spinner | Size | `sgds-spinner-` + size. None for `md` |
| | Tone | `sgds-spinner-neutral`, `-inverse`, `-light` (was `fixed-light`), `-dark` (was `fixed-dark`) |
| | Orientation `"horizontal"` | `sgds-spinner-horizontal` |
| SGDS_Skeleton | Width, Height, BorderRadius | `sgds-skeleton-title`, `-card`, `-circle`, or your own class |
| SGDS_IconList | Size | `sgds-icon-list-sm`, `sgds-icon-list-lg` |
| SGDS_DescriptionList | IsBordered, IsStacked | `sgds-description-list-bordered`, `sgds-description-list-stacked` |
| SGDS_AvatarGroup | IsOutlined False | `sgds-avatar-group-plain` |
| SGDS_Sidenav | IsSticky | `sgds-sidenav-sticky` |
| SGDS_SystemBanner | IsFluid | `sgds-full-width` |
| SGDS_Layout | Fluid | `sgds-full-width` |
| SGDS_Layout, SGDS_SidebarLayout | ActionVariant `"outline"` | `sgds-header-action-outline` |
| SGDS_Field | Size | none, always the SGDS default |

`SGDS_Field` now has only the types `otp` and `quantity`. Its inputs Placeholder, Options, IsMultiple, MinLength, Rows, Pattern, PatternMessage, Accept, MaxFileMB and Autocomplete, and its event OnFilesChange, go. Use ODC's own inputs for everything else.

## App: buttons

| Old Style Classes | New |
|---|---|
| `btn btn-primary` | `sgds-btn-primary` |
| `btn btn-primary btn-large` | `sgds-btn-primary sgds-btn-lg` |
| `btn` | `sgds-btn-outline` |
| `btn btn-large` | `sgds-btn-outline sgds-btn-lg` |
| `btn btn-small` | `sgds-btn-outline sgds-btn-sm` |
| `btn btn-cancel` | `sgds-btn-ghost` |
| `btn btn-cancel btn-large` | `sgds-btn-ghost sgds-btn-lg` |
| `btn btn-error` | `sgds-btn-danger` |
| `sgds-icon-only` | `sgds-btn-icon` |

The old classes look the same, so the ODC template screens, such as Login, can stay as they are.

## App: Tags

Put the class in **ExtendedClass**, and set Color and IsLight back to their defaults. The class wins over them.

| Old Color | New class |
|---|---|
| Primary | `sgds-tag-primary` |
| Green | `sgds-tag-success` |
| Red | `sgds-tag-danger` |
| Yellow or Orange | `sgds-tag-warning` |
| Cyan | `sgds-tag-cyan` |
| Violet or Grape | `sgds-tag-purple` |
| Neutral | `sgds-tag-neutral` |
| IsLight True | add `sgds-tag-outlined` |

For a tone from data, use `"sgds-tag-" + Tone`.

## Stays a property

**Alert's type** (Info, Success, Warning, Error), because it also sets the icon and the meaning.

## Order

1. Remove the old test pages, `TestBlocks` and `TestAllBlocks`, or no longer use the old blocks on them.
2. Update the library's theme, script and blocks, and release it.
3. In the app, take the new library version, fix the inputs and classes above, and check every screen before publishing.
