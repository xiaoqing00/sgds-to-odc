# SGDS components to use in ODC (Direct matches)

Tag names come from `@govtechsg/sgds-web-component` v3.34.0 (`custom-elements.json`). Use these exact tags in ODC; `sgds-btn` is not a tag, the button is `sgds-button`.

| # | SGDS component | Tag to use in ODC | Sub-elements to use with it |
|---|---|---|---|
| 1 | Accordion | `sgds-accordion` | `sgds-accordion-item` |
| 2 | Alert | `sgds-alert` | `sgds-alert-link` |
| 3 | Avatar | `sgds-avatar` | `sgds-avatar-group` (if grouped) |
| 4 | Badge | `sgds-badge` | |
| 5 | Breadcrumb | `sgds-breadcrumb` | `sgds-breadcrumb-item` |
| 6 | Button | `sgds-button` | |
| 7 | Card | `sgds-card` | |
| 8 | Checkbox | `sgds-checkbox` | `sgds-checkbox-group` |
| 9 | Datepicker | `sgds-datepicker` | |
| 10 | Divider | `sgds-divider` | |
| 11 | File upload | `sgds-file-upload` | |
| 12 | Input | `sgds-input` | |
| 13 | Link | `sgds-link` | |
| 14 | Modal | `sgds-modal` | |
| 15 | Overflow menu | `sgds-overflow-menu` | `sgds-dropdown-item` |
| 16 | Pagination | `sgds-pagination` | |
| 17 | Progress bar | `sgds-progress-bar` | |
| 18 | Radio | `sgds-radio` | `sgds-radio-group` |
| 19 | Select | `sgds-select` | `sgds-select-option` |
| 20 | Sidebar | `sgds-sidebar` | `sgds-sidebar-section`, `sgds-sidebar-group`, `sgds-sidebar-item` |
| 21 | Switch | `sgds-switch` | |
| 22 | Tab | `sgds-tab-group` | `sgds-tab`, `sgds-tab-panel` |
| 23 | Table | `sgds-table` | `sgds-table-head`, `sgds-table-row`, `sgds-table-cell` |
| 24 | Textarea | `sgds-textarea` | |
| 25 | Toast | `sgds-toast` | `sgds-toast-container` (position) |
| 26 | Tooltip | `sgds-tooltip` | |

## Notes for ODC devs

1. Load the SGDS component script and the SGDS theme before using these tags.
2. Set attributes (for example `variant`, `size`, `disabled`, `label`) rather than classes, as listed in the component's `custom-elements.json` entry or the SGDS component page.
3. Use the `sgds:` utility classes (from the SGDS utilities page) for spacing and colour around the components, not for the components themselves.
