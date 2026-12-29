# Native ODC widgets with the SGDS look

**Use ODC's own widget whenever there is one. The `SGDS` theme gives it the SGDS look. Use an SGDS block only where ODC has no matching widget**, such as the government header and footer.

This replaces the block-first advice in the [reuse guide](REUSE-GUIDE.md) for the 24 blocks listed below. They stay in the library so existing screens keep working, but don't use them on new screens.

Classes below go in the widget's **Style Classes**. The app needs no CSS of its own. The app's screens must use the `SGDS` theme, or a theme based on it.

## Use the native widget (replaces 24 blocks)

| Instead of | Use | How |
|---|---|---|
| SGDS_Button | **Button** | `btn btn-primary` primary, `btn` outline, `btn btn-cancel` ghost, `btn btn-error` danger. Add `btn-small` or `btn-large`. If it only opens a page, use a **Link** with the same classes |
| SGDS_IconButton | **Button** | Same classes plus `sgds-icon-only`, an SGDS_Icon inside, and an `aria-label` attribute |
| SGDS_Link | **Link** | No class |
| SGDS_Field | **Form**, **Label**, **Input**, **Text Area**, **Dropdown**, **Radio Group**, **Checkbox**, **Switch**, **Upload**, **DatePicker** | One Container per field. Hint text: `sgds-hint`. Heading of a checkbox group: `sgds-group-label`. ODC's own validation (`Form.Valid`) works, so `SGDS_ValidateForm` isn't needed |
| SGDS_Table | **Table** | `table sgds-header-bg` for a grey header, `sgds-bordered` for an outer border. Bind the list directly, no JSON |
| SGDS_DataTable | **Table** + **Pagination** | Sort with the Table's own On Sort |
| SGDS_Pagination | **Pagination** | |
| SGDS_Card | **Card** | Inside, in this order: SGDS_Icon, then text with `sgds-card-subtitle`, `sgds-card-title`, `sgds-card-text`. Number tile: ExtendedClass `sgds-tinted sgds-no-border`. Clickable card: put the Card inside a Link |
| SGDS_Badge | **Tag** (not Badge, which only shows a number) | IsLight False is solid, True is outlined. Colours: Primary, Green, Red, Yellow, Neutral5 |
| SGDS_Alert | **Alert** | Type Info, Success, Warning or Error. `Vivid` gives the solid look |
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
| SGDS_Avatar | **UserAvatar** | |
| SGDS_Divider | **Separator** | |
| `SGDS_ShowToast` (client action) | **Message** node or **Notification** | |

## Keep the block (13)

| Block | Why |
|---|---|
| SGDS_Layout, SGDS_SidebarLayout | Government masthead, app header and footer |
| SGDS_Sidebar, SGDS_Sidenav | SGDS side menu with groups, icons and counts |
| SGDS_SystemBanner | Service-wide banner |
| SGDS_Icon | The SGDS icon set isn't in ODC's Icon widget |
| SGDS_DescriptionList, SGDS_IconList | No matching widget |
| SGDS_StatusDot, SGDS_AvatarGroup, SGDS_Skeleton, SGDS_Spinner | No matching widget |
| SGDS_Field, **only for** one-time codes (`otp`) and quantity (`quantity`) | No matching widget |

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

One source file, [`native/sgds-native.css`](../native/sgds-native.css), about 1,080 lines (49 KB built) and built only on SGDS tokens, so night mode works. `npm run build` adds it to `dist/sgds-odc.css`, the file already used in the library's `SGDS` theme. `dist/sgds-native.css` is the same part on its own, to paste at the end of a theme that already has the earlier `sgds-odc.css`.

**What was checked:** the styles were compared in Chromium with the real SGDS 3.34.0 components, on OutSystems UI 3.1.1 (compiled from its source) and 2.28.1, using OutSystems' own published widget markup. They have not been checked in a published ODC app yet.
