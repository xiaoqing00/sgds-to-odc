# SGDS component tags for ODC, with how each looks in OutSystems UI and SGDS

Tags are from `@govtechsg/sgds-web-component` v3.34.0 (`custom-elements.json`). Sub-elements go inside the main tag.

**How to read the two "look" columns**
- **OutSystems UI:** the block to drag in and its main setting, from the OutSystems UI v3.0.0 source. Visual details are not checked here. Confirm the look in a running screen.
- **SGDS:** the variants, sizes and tones the tag accepts, from the package manifest. Visual details are not checked here. Confirm in the SGDS component page.

| # | SGDS component | Tag to use in ODC | Sub-elements | Match to OutSystems UI | How it looks in OutSystems UI | How it looks in SGDS (variants and sizes) |
|---|---|---|---|---|---|---|
| 1 | Accordion | `sgds-accordion` | `sgds-accordion-item` | Direct | Accordion block with title, starts-open and extended-class settings | `variant`: default or border. `density`: default, compact or spacious |
| 2 | Alert | `sgds-alert` | `sgds-alert-link` | Direct | Alert block; set message and type in its settings | `variant`: info, success, danger, warning or neutral |
| 3 | Appnav | `sgds-appnav` | `sgds-appnav-profile` | Partial | Header layout with a custom brand and nav links | `tone`: brand or gradient-1 to gradient-4. `expand`: sm, md, lg, xl, xxl, always or never |
| 4 | Avatar | `sgds-avatar` | | Direct | User avatar block with image or initials | `variant`: default, image or initials. `size`: 2-xs, xs, sm, md or lg. `tone`: blue, green, red, yellow, purple, cyan, white or black |
| 5 | Avatar group | `sgds-avatar-group` | | None (create) | No block. Use several user avatars in a row | Uses the avatar variants, sizes and tones |
| 6 | Badge | `sgds-badge` | | Direct | Badge block for counts and status | `variant`: primary, accent, success, danger, warning, cyan, purple, neutral, white or info |
| 7 | Breadcrumb | `sgds-breadcrumb` | `sgds-breadcrumb-item` | Direct | Breadcrumbs block | Not listed in the package manifest. Check the SGDS component page. |
| 8 | Button | `sgds-button` | | Direct | Button block with style and icon options | `variant`: primary, outline, ghost or danger. `tone`: brand, danger, fixed-light or neutral. `size`: xs, sm, md or lg |
| 9 | Card | `sgds-card` | | Direct | Card block with image and content slots | `orientation` and `imagePosition` (see the SGDS card page for values) |
| 10 | Checkbox | `sgds-checkbox` | `sgds-checkbox-group` | Direct | Checkbox block. Use several for a group | `size`: lg or md |
| 11 | Close button | `sgds-close-button` | | Partial | Icon button with an X icon | `size`: sm or md. `tone`: default, fixed-dark or fixed-light |
| 12 | Combo box | `sgds-combo-box` | `sgds-combo-box-option` | Partial | Dropdown with search | `size`: lg or md |
| 13 | Data table | `sgds-data-table` | `sgds-data-table-head`, `sgds-data-table-row`, `sgds-data-table-cell` | Partial | Table block with pagination and bulk actions | `paginationVariant`: default, number, button or description. `mode`: client or server. `layout`: auto or fixed |
| 14 | Datepicker | `sgds-datepicker` | | Direct | Date picker block (single or range) | `mode`: single or range. `size`: lg or md |
| 15 | Description list | `sgds-description-list` | `sgds-description-list-group` | None (create) | No block. Build with text and layout blocks | Not listed in the package manifest. Check the SGDS component page. |
| 16 | Divider | `sgds-divider` | | Direct | Separator block | `orientation`: horizontal or vertical |
| 17 | Drawer | `sgds-drawer` | | Partial | Popup or sidebar | `size`: sm, md or lg. `placement`: top, end, bottom or start |
| 18 | Dropdown | `sgds-dropdown` | `sgds-dropdown-item` | Partial | Overflow menu block | Not listed in the package manifest. Check the SGDS component page. |
| 19 | File upload | `sgds-file-upload` | | Direct | Upload block | `variant`: default or drag-and-drop. `size`: lg or md |
| 20 | Footer | `sgds-footer` | `sgds-footer-item` | None (create) | No block. Build a footer with links | `layout`: default or sidebar. `tone`: fixed-dark or neutral |
| 21 | Icon | `sgds-icon` | | Partial | OutSystems icon, not the SGDS icon set | `size`: xs, sm, md, lg, xl, 2-xl or 3-xl. `name`: SGDS icon name |
| 22 | Icon button | `sgds-icon-button` | | Partial | Button with an icon only | `variant`: primary, outline, ghost or danger. `tone`: brand, danger, fixed-light or neutral. `size`: xs, sm, md or lg |
| 23 | Icon card | `sgds-icon-card` | | Partial | Card with an icon | `orientation` (see the SGDS card page for values) |
| 24 | Icon list | `sgds-icon-list` | | Partial | List with icons | `size`: sm, md or lg |
| 25 | Image card | `sgds-image-card` | | Partial | Card with an image | `imagePosition` and `orientation` (see the SGDS card page for values) |
| 26 | Input | `sgds-input` | | Direct | Input block (and input with icon) | `size`: lg or md |
| 27 | Link | `sgds-link` | | Direct | Link | `variant`: primary, danger, neutral, light or dark. `size`: xs, sm, md or lg. `tone`: primary, danger, neutral, fixed-light or fixed-dark |
| 28 | Mainnav | `sgds-mainnav` | `sgds-mainnav-item`, `sgds-mainnav-dropdown`, `sgds-mainnav-profile` | Partial | Side menu layout | `expand`: sm, md, lg, xl, xxl, always or never |
| 29 | Masthead | `sgds-masthead` | | Partial | Header layout | Not listed in the package manifest. Check the SGDS component page. |
| 30 | Modal | `sgds-modal` | | Direct | Popup block | `size`: sm, md, lg, xl or fullscreen |
| 31 | OTP input | `sgds-otp-input` | | None (create) | No block. Build with single-character inputs | `size`: lg or md |
| 32 | Overflow menu | `sgds-overflow-menu` | `sgds-dropdown-item` | Direct | Overflow menu block | `size`: sm or md |
| 33 | Pagination | `sgds-pagination` | | Direct | Pagination block | `variant`: default, number, button or description. `size`: sm or md |
| 34 | Progress bar | `sgds-progress-bar` | | Direct | Progress block | `variant`: primary or neutral |
| 35 | Quantity toggle | `sgds-quantity-toggle` | | None (create) | No block. Build with an input and plus and minus buttons | `size`: lg or md |
| 36 | Radio | `sgds-radio` | `sgds-radio-group` | Direct | Radio button block | `size`: lg or md |
| 37 | Select | `sgds-select` | `sgds-select-option` | Direct | Dropdown block | `size`: lg or md |
| 38 | Sidebar | `sgds-sidebar` | `sgds-sidebar-section`, `sgds-sidebar-group`, `sgds-sidebar-item` | Direct | Sidebar block | `variant`: collapsible, persistent or overlay |
| 39 | Sidenav | `sgds-sidenav` | `sgds-sidenav-item`, `sgds-sidenav-link` | Partial | Submenu block | Not listed in the package manifest. Check the SGDS component page. |
| 40 | Skeleton | `sgds-skeleton` | | None (create) | No block. Build a placeholder shape | Not listed in the package manifest. Check the SGDS component page. |
| 41 | Spinner | `sgds-spinner` | | Partial | Button loading state, or a custom spinner | `variant`: primary or neutral. `tone`: brand, neutral, inverse, fixed-light or fixed-dark. `size`: xs to xl. `orientation`: horizontal or vertical |
| 42 | Status dot | `sgds-status-dot` | | None (create) | No block. Use a badge or a small coloured dot | `tone`: danger, success, neutral, warning or accent |
| 43 | Stepper | `sgds-stepper` | `sgds-step` | Partial | Wizard block (linear steps only) | `orientation`: horizontal or vertical |
| 44 | Subnav | `sgds-subnav` | `sgds-subnav-item` | Partial | Tabs block | Not listed in the package manifest. Check the SGDS component page. |
| 45 | Switch | `sgds-switch` | | Direct | Switch block | `size`: sm, md or lg |
| 46 | System banner | `sgds-system-banner` | `sgds-system-banner-item` | Partial | Alert or notification at the top of the page | Not listed in the package manifest. Check the SGDS component page. |
| 47 | Tab | `sgds-tab-group` | `sgds-tab`, `sgds-tab-panel` | Direct | Tabs block | `variant`: underlined or solid. `orientation`: horizontal or vertical. `density`: compact or default |
| 48 | Table | `sgds-table` | `sgds-table-head`, `sgds-table-row`, `sgds-table-cell` | Direct | Table block | `headerPosition`: horizontal, vertical or both. `layout`: auto or fixed |
| 49 | Table of contents | `sgds-table-of-contents` | | Partial | Section index block | Not listed in the package manifest. Check the SGDS component page. |
| 50 | Textarea | `sgds-textarea` | | Direct | Textarea block | `resize`: none, vertical or auto. `size`: lg or md |
| 51 | Thumbnail card | `sgds-thumbnail-card` | | Partial | Card with a thumbnail image | `orientation` (see the SGDS card page for values) |
| 52 | Toast | `sgds-toast` | `sgds-toast-container` | Direct | Notification block | `variant`: success, warning, danger or info. Position is set on the toast container: top-start to bottom-end |
| 53 | Tooltip | `sgds-tooltip` | | Direct | Tooltip block | `placement`: top, bottom, left or right |

Not a tag: **Official Government Banner** (SGDS docs site only, not in the package) and **Card group** (a label, not a component).

## Notes for ODC devs

1. Load the SGDS component script and theme before using these tags.
2. Set attributes (for example `variant`, `size`, `disabled`, `label`), not classes. Check each tag's attributes in the SGDS component page.
3. For "None (create)" rows, the SGDS tag is still the first choice. Only build a custom block if the tag does not work in ODC.
