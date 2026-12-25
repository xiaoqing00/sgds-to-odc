# SGDS component tags for ODC, with how each looks in OutSystems UI and SGDS

Tags are from `@govtechsg/sgds-web-component` v3.34.0 (`custom-elements.json`). Sub-elements go inside the main tag.

**How to read the two "look" columns**
- **OutSystems UI:** the block to drag in and its main setting, from the OutSystems UI v3.0.0 source. Visual details are not checked here. Confirm the look in a running screen.
- **SGDS:** the variants, sizes and tones the tag accepts, from the package manifest. Visual details are not checked here. Confirm in the SGDS component page.

| # | SGDS component | Tag to use in ODC | Sub-elements | Match to OutSystems UI | How it looks in OutSystems UI | How it looks in SGDS (variants and sizes) |
|---|---|---|---|---|---|---|
| 1 | Accordion | `sgds-accordion` | `sgds-accordion-item` | Direct | Accordion block with title, starts-open and extended-class settings | `variant`: plain list (default) or bordered. `density`: default, compact or spacious |
| 2 | Alert | `sgds-alert` | `sgds-alert-link` | Direct | Alert block; set message and type in its settings | `variant` sets the alert theme. `dismissible` and `outlined` options |
| 3 | Appnav | `sgds-appnav` | `sgds-appnav-profile` | Partial | Header layout with a custom brand and nav links | `tone` sets the bar colour. `expand` sets the collapse breakpoint |
| 4 | Avatar | `sgds-avatar` | | Direct | User avatar block with image or initials | `variant` sets image or initials. `size` sets the size. `tone` colours initials. `outlined` option |
| 5 | Avatar group | `sgds-avatar-group` | | None (create) | No block. Use several user avatars in a row | `outlined` option. Avatars stack together |
| 6 | Badge | `sgds-badge` | | Direct | Badge block for counts and status | `variant`: primary, accent, and others. `outlined`, `dismissible`, `fullWidth` options |
| 7 | Breadcrumb | `sgds-breadcrumb` | `sgds-breadcrumb-item` | Direct | Breadcrumbs block | `ariaLabel` for the trail. `active` marks the current page |
| 8 | Button | `sgds-button` | | Direct | Button block with style and icon options | `variant`: primary, outline, ghost, and others. `tone`: brand, danger, neutral, fixed-light. `size`: small, medium (default), large. `fullWidth` option |
| 9 | Card | `sgds-card` | | Direct | Card block with image and content slots | `orientation`: vertical or horizontal. `imagePosition`: before or after. `tinted`, `hideBorder`, `stretchedLink` options |
| 10 | Checkbox | `sgds-checkbox` | `sgds-checkbox-group` | Direct | Checkbox block. Use several for a group | `size`: lg (default). `indeterminate` and `invalid` states |
| 11 | Close button | `sgds-close-button` | | Partial | Icon button with an X icon | `size` and `tone` options |
| 12 | Combo box | `sgds-combo-box` | `sgds-combo-box-option` | Partial | Dropdown with search | `size`: lg (default). `multiSelect`, `clearable`, `creatable` options |
| 13 | Data table | `sgds-data-table` | `sgds-data-table-head`, `sgds-data-table-row`, `sgds-data-table-cell` | Partial | Table block with pagination and bulk actions | `multiSelect`, `loading`, `serverSort`. `mode`: client (default) or server. `paginationVariant` |
| 14 | Datepicker | `sgds-datepicker` | | Direct | Date picker block (single or range) | `mode`: single or range. `size`: lg (default). `minDate` and `maxDate` limits |
| 15 | Description list | `sgds-description-list` | `sgds-description-list-group` | None (create) | No block. Build with text and layout blocks | `stacked` and `bordered` options |
| 16 | Divider | `sgds-divider` | | Direct | Separator block | `orientation`: horizontal (default) or vertical. `thickness` |
| 17 | Drawer | `sgds-drawer` | | Partial | Popup or sidebar | `placement` sets the side. `size` sets the width. `contained` option |
| 18 | Dropdown | `sgds-dropdown` | `sgds-dropdown-item` | Partial | Overflow menu block | `menuAlignRight` and `drop` for direction. `disabled` and `readonly` |
| 19 | File upload | `sgds-file-upload` | | Direct | Upload block | `variant`: default or drag-and-drop. `multiple` and `accept` options. `size`: lg (default) |
| 20 | Footer | `sgds-footer` | `sgds-footer-item` | None (create) | No block. Build a footer with links | `layout` (for example sidebar). `tone`: neutral for light backgrounds, and others |
| 21 | Icon | `sgds-icon` | | Partial | OutSystems icon, not the SGDS icon set | `name` (SGDS icon name). `size` option |
| 22 | Icon button | `sgds-icon-button` | | Partial | Button with an icon only | `variant`, `tone` and `size` as for Button. `ariaLabel` is required |
| 23 | Icon card | `sgds-icon-card` | | Partial | Card with an icon | `orientation`: vertical or horizontal. `tinted` and `hideBorder` options |
| 24 | Icon list | `sgds-icon-list` | | Partial | List with icons | `size` option |
| 25 | Image card | `sgds-image-card` | | Partial | Card with an image | `imagePosition` and `orientation` options |
| 26 | Input | `sgds-input` | | Direct | Input block (and input with icon) | `type`. `size`: lg (default). `prefix` and `suffix` options. `loading` state |
| 27 | Link | `sgds-link` | | Direct | Link | `size`. `variant`. `tone` (replaces variant). `active` and `disabled` |
| 28 | Mainnav | `sgds-mainnav` | `sgds-mainnav-item`, `sgds-mainnav-dropdown`, `sgds-mainnav-profile` | Partial | Side menu layout | `expand` sets the collapse breakpoint. `fluid` option |
| 29 | Masthead | `sgds-masthead` | | Partial | Header layout | `fluid` option |
| 30 | Modal | `sgds-modal` | | Direct | Popup block | `size`: small, medium (default), large, fullscreen. `noCloseButton` option |
| 31 | OTP input | `sgds-otp-input` | | None (create) | No block. Build with single-character inputs | `length` sets the number of digits. `size`: lg (default) |
| 32 | Overflow menu | `sgds-overflow-menu` | `sgds-dropdown-item` | Direct | Overflow menu block | `size`: large or small |
| 33 | Pagination | `sgds-pagination` | | Direct | Pagination block | `variant` and `size`. `dataLength`, `itemsPerPage` and `currentPage` set the range |
| 34 | Progress bar | `sgds-progress-bar` | | Direct | Progress block | `variant`: primary, neutral, and others. `value` sets the percentage |
| 35 | Quantity toggle | `sgds-quantity-toggle` | | None (create) | No block. Build with an input and plus and minus buttons | `min`, `max` and `step`. `size`: lg (default) |
| 36 | Radio | `sgds-radio` | `sgds-radio-group` | Direct | Radio button block | `size`: lg (default). `checked` and `invalid` states |
| 37 | Select | `sgds-select` | `sgds-select-option` | Direct | Dropdown block | `size`: lg (default). `multiSelect` and `clearable` options |
| 38 | Sidebar | `sgds-sidebar` | `sgds-sidebar-section`, `sgds-sidebar-group`, `sgds-sidebar-item` | Direct | Sidebar block | `variant`: collapsible (default) and others. `collapsed` and `active` states |
| 39 | Sidenav | `sgds-sidenav` | `sgds-sidenav-item`, `sgds-sidenav-link` | Partial | Submenu block | `sticky` option |
| 40 | Skeleton | `sgds-skeleton` | | None (create) | No block. Build a placeholder shape | `width`, `height`, `borderRadius`, `rows`, `sheen` |
| 41 | Spinner | `sgds-spinner` | | Partial | Button loading state, or a custom spinner | `variant`, `tone` (primary and others), `size`: small, medium (default), large. `label` and `orientation` |
| 42 | Status dot | `sgds-status-dot` | | None (create) | No block. Use a badge or a small coloured dot | `tone` sets the colour |
| 43 | Stepper | `sgds-stepper` | `sgds-step` | Partial | Wizard block (linear steps only) | `orientation`: horizontal (default) or vertical. `clickable` and `linear` options |
| 44 | Subnav | `sgds-subnav` | `sgds-subnav-item` | Partial | Tabs block | `hasActionsSlot` option |
| 45 | Switch | `sgds-switch` | | Direct | Switch block | `size`: small (default). `icon` and `checked` options |
| 46 | System banner | `sgds-system-banner` | `sgds-system-banner-item` | Partial | Alert or notification at the top of the page | `dismissible`, `fluid`, `noClampAction` options |
| 47 | Tab | `sgds-tab-group` | `sgds-tab`, `sgds-tab-panel` | Direct | Tabs block | `variant`, `orientation` (horizontal or vertical), `density`, `fullWidth` |
| 48 | Table | `sgds-table` | `sgds-table-head`, `sgds-table-row`, `sgds-table-cell` | Direct | Table block | `responsive`, `rowHeader`, `columnHeader`. `headerPosition`: horizontal or vertical. `tableBorder` and `headerBackground` |
| 49 | Table of contents | `sgds-table-of-contents` | | Partial | Section index block | No variants. Links to page sections |
| 50 | Textarea | `sgds-textarea` | | Direct | Textarea block | `size`: lg (default). `resize` and `rows` options |
| 51 | Thumbnail card | `sgds-thumbnail-card` | | Partial | Card with a thumbnail image | `orientation`: vertical or horizontal |
| 52 | Toast | `sgds-toast` | `sgds-toast-container` | Direct | Notification block | `variant` for the style. `autohide`, `delay`, `dismissible`. Position is set on the container |
| 53 | Tooltip | `sgds-tooltip` | | Direct | Tooltip block | `placement` relative to its target. `trigger` option |

Not a tag: **Official Government Banner** (SGDS docs site only, not in the package) and **Card group** (a label, not a component).

## Notes for ODC devs

1. Load the SGDS component script and theme before using these tags.
2. Set attributes (for example `variant`, `size`, `disabled`, `label`), not classes. Check each tag's attributes in the SGDS component page.
3. For "None (create)" rows, the SGDS tag is still the first choice. Only build a custom block if the tag does not work in ODC.
