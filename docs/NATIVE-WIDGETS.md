# Native ODC widgets with the SGDS look

Three rules:

1. **If ODC has the widget, use it.** The `SGDS` theme gives it the SGDS look.
2. **If ODC doesn't have it, use an SGDS block.** There are 14.
3. **Colours and sizes are classes from the theme**, not block inputs or widget properties.

Put the classes in the widget's **Style Classes**. OutSystems UI patterns such as Tag have an **ExtendedClass** input instead. The app needs no CSS of its own. Its screens must use the `SGDS` theme, or a theme based on it.

## Buttons

Set the ODC Button's Style Classes to one look, and one size if needed. A **Link** with the same classes looks the same.

| Look | Class |
|---|---|
| Primary | `sgds-btn-primary` |
| Outline | `sgds-btn-outline` |
| Ghost, text only | `sgds-btn-ghost` |
| Danger | `sgds-btn-danger`, `sgds-btn-outline-danger`, `sgds-btn-ghost-danger` |
| Neutral | `sgds-btn-primary-neutral`, `sgds-btn-outline-neutral`, `sgds-btn-ghost-neutral` |
| On a dark background | `sgds-btn-primary-light`, `sgds-btn-outline-light`, `sgds-btn-ghost-light` |

| Size | Class |
|---|---|
| 32, 40, 48 or 56px high | `sgds-btn-xs`, `sgds-btn-sm`, none, `sgds-btn-lg` |
| Icon only | `sgds-btn-icon`. Add an `aria-label` attribute |
| Full width | `sgds-btn-full` |

Example: `sgds-btn-outline sgds-btn-sm`. ODC's own `btn` classes still get the SGDS look, so screens made from ODC templates, such as Login, need no change.

## Native widgets for the other components

| Instead of | Use | How |
|---|---|---|
| SGDS_Button, SGDS_IconButton | **Button** or **Link** | See above |
| SGDS_Link | **Link** | No class |
| SGDS_Field | **Form**, **Label**, **Input**, **Text Area**, **Dropdown**, **Radio Group**, **Checkbox**, **Switch**, **Upload**, **DatePicker** | One Container per field. Hint text: `sgds-hint`. Heading of a checkbox group: `sgds-group-label`. ODC's own validation (`Form.Valid`) works, so `SGDS_ValidateForm` isn't needed |
| SGDS_Table | **Table** | `table sgds-header-bg` for a grey header, `sgds-bordered` for an outer border. Bind the list directly, no JSON |
| SGDS_DataTable | **Table** + **Pagination** | Sort with the Table's own On Sort |
| SGDS_Pagination | **Pagination** | |
| SGDS_Card | **Card** | Inside, in this order: SGDS_Icon, then text with `sgds-card-subtitle`, `sgds-card-title`, `sgds-card-text`. Number tile: ExtendedClass `sgds-tinted sgds-no-border`. Clickable card: put the Card inside a Link |
| SGDS_Badge | **Tag** (not Badge, which only shows a number) | ExtendedClass `sgds-tag-` and the tone: `primary`, `accent`, `success`, `danger`, `warning`, `cyan`, `purple`, `neutral` or `white`. Add `sgds-tag-outlined` for the light look. Leave Color and IsLight alone |
| SGDS_Alert | **Alert** | Type Info, Success, Warning or Error. The type sets the icon and the meaning, so it stays a property. `sgds-alert-solid` gives the solid look |
| SGDS_Tabs, SGDS_Subnav | **Tabs** | Horizontal |
| SGDS_Accordion, SGDS_AccordionItem | **Accordion**, **AccordionItem** | Icon Caret, IconPosition Right |
| SGDS_Breadcrumb | **Breadcrumbs** | Links for parents, plain text for the current page |
| SGDS_ProgressBar | **ProgressBar** | Set Progress only |
| SGDS_Modal | **Popup** | `popup-dialog`; add `sgds-sm` or `sgds-lg` for width |
| SGDS_Drawer | **Sidebar** pattern | |
| SGDS_Dropdown, SGDS_OverflowMenu | **OverflowMenu** | |
| SGDS_Stepper | **Wizard** | |
| SGDS_TableOfContents | **SectionIndex** | |
| SGDS_Tooltip | **Tooltip** | |
| SGDS_Avatar | **UserAvatar** | ExtendedClass `sgds-avatar-xs`, `-md` or `-lg`, and `-success`, `-danger`, `-warning`, `-cyan` or `-purple` |
| SGDS_Divider | **Separator** | |
| `SGDS_ShowToast` (client action) | **Message** node or **Notification** | |

## Use the block (14)

| Block | Why |
|---|---|
| SGDS_Masthead, SGDS_Mainnav, SGDS_Footer | Government masthead, app header and footer. See [page layout](PAGE-LAYOUT.md) |
| SGDS_Sidebar, SGDS_Sidenav | SGDS side menu with groups, icons and counts |
| SGDS_SystemBanner | Service-wide banner |
| SGDS_Icon | The SGDS icon set isn't in ODC's Icon widget |
| SGDS_DescriptionList, SGDS_IconList | No matching widget |
| SGDS_StatusDot, SGDS_AvatarGroup, SGDS_Skeleton, SGDS_Spinner | No matching widget |
| SGDS_Field, **only for** one-time codes (`otp`) and quantity (`quantity`) | No matching widget |

## Classes for the blocks

Put the class on the **Container around the block**. On a Container further out, it changes every block of that kind inside.

| Block | Classes |
|---|---|
| SGDS_Icon | `sgds-icon-xs`, `-sm`, `-md`, `-lg`, `-xl`, `-2-xl`, `-3-xl`. With no class: 20px (`md`), 16px in a Tag, 24px in an icon-only button |
| SGDS_StatusDot | `sgds-status-dot-success`, `-danger`, `-warning`, `-neutral`. With no class: accent |
| SGDS_Spinner | `sgds-spinner-xs`, `-sm`, `-lg`, `-xl`; `sgds-spinner-neutral`, `-inverse`, `-light`, `-dark`; `sgds-spinner-horizontal` |
| SGDS_Skeleton | `sgds-skeleton-title`, `-card`, `-circle`. For another shape, set `--sgds-skeleton-width`, `--sgds-skeleton-height` and `--sgds-skeleton-radius` in a class of your theme |
| SGDS_IconList | `sgds-icon-list-sm`, `sgds-icon-list-lg` |
| SGDS_DescriptionList | `sgds-description-list-bordered`, `sgds-description-list-stacked` |
| SGDS_AvatarGroup | `sgds-avatar-group-plain` for no outline |
| SGDS_Sidenav | `sgds-sidenav-sticky`, on the column that holds it |
| SGDS_Masthead, SGDS_Mainnav, SGDS_SystemBanner | `sgds-full-width` |
| SGDS_Masthead, SGDS_Mainnav, SGDS_Footer | `sgds-sidebar-page` on the outer Container of a page with a side menu: full-width header, light footer |
| SGDS_Mainnav | `sgds-header-action-outline` for an outline header button |

## Where the native widget still differs from SGDS

| Widget | Difference |
|---|---|
| Upload | Looks like SGDS's drop area, without its icon, "Choose files" button and list of chosen files |
| DatePicker | SGDS colours and shape, but the calendar keeps ODC's month and year controls |
| Dropdown | The open list is drawn by the browser in the simple version, so it can't be styled |
| Validation message | No red icon in front of the text |
| Alert | No title or close button. Put a bold Text first for a title |
| Pagination | Adds "1 to 10 of 50 items", and arrows come from ODC's icon set |
| Message (toast) | Icon comes from ODC, and it appears at the top centre |
| Tag | A label too long for its container ends in "…", with no tooltip. SGDS cuts at 192px and shows the rest in a tooltip |
| Badge, Tabs | No icon input. Put an SGDS_Icon beside the text |

## Where the CSS lives

One source file, [`native/sgds-native.css`](../native/sgds-native.css), about 1,410 lines (66 KB built), and built only on SGDS tokens, so night mode works. `npm run build` adds it to `dist/sgds-odc.css`, the file already used in the library's `SGDS` theme. `dist/sgds-native.css` is the same part on its own, to paste at the end of a theme that already has the earlier `sgds-odc.css`.

**What was checked:** each button, tag and block class was compared pixel by pixel in Chromium with the real SGDS 3.34.0 component, in day and night colours, on OutSystems UI 3.1.1. The other widgets were compared by eye. The new classes have not been checked in a published ODC app yet.
