# SGDS vs OutSystems UI: component mapping

**Sources**
- SGDS: `@govtechsg/sgds-web-component` v3.34.0 (npm, `sgds-*` tags) and the SGDS component list on designsystem.tech.gov.sg.
- OutSystems UI: OutSystems UI v3.0.0 source (npm `outsystems-ui`, pattern folders and widget SCSS).
- The OutSystems UI Cheat Sheet page (outsystemsui.outsystems.com) could not be read from this session (blocked by network policy). Names below follow the v3.0.0 source and may differ slightly from the cheat sheet. Check the cheat sheet in a browser before finalising.

**Match levels**
- **Direct**: same purpose and close enough to use as-is.
- **Partial**: covers part of the behaviour or variants. Adjust or wrap it.
- **None (create)**: no OutSystems UI equivalent. Build a custom block using SGDS tokens and rules.

## 1. SGDS components to OutSystems UI

| # | SGDS component | OutSystems UI counterpart | Match | Notes for dev |
|---|---|---|---|---|
| 1 | Accordion | Accordion (AccordionItem) | Direct | Confirm multi-open and starts-open settings. |
| 2 | Alert | Alert | Direct | Map SGDS variants (info, success, warning, danger). |
| 3 | Appnav (top app bar) | Header layout | Partial | Build the SGDS app bar (brand, links, profile) as a custom block. |
| 4 | Avatar | User avatar | Direct | |
| 5 | Avatar group | None | None (create) | Row of overlapping avatars. |
| 6 | Badge | Badge | Direct | |
| 7 | Breadcrumb | Breadcrumbs | Direct | |
| 8 | Button | Button | Direct | Map SGDS variant, tone and size to OutSystems button styles. |
| 9 | Card | Card | Direct | |
| 10 | Checkbox (and checkbox group) | Checkbox | Direct | Checkbox group = several checkboxes in one block. |
| 11 | Close button | Icon button with close icon | Partial | No separate component needed. Set an aria-label. |
| 12 | Combo box | Dropdown with search | Partial | Multi-select and create-new are not in OutSystems UI. |
| 13 | Data table | Table, plus Pagination and Bulk actions | Partial | Sorting and row selection need custom work. |
| 14 | Datepicker | Date picker (single and range) | Direct | |
| 15 | Description list | None | None (create) | Key–value layout using text and layout blocks. |
| 16 | Divider | Separator | Direct | |
| 17 | Drawer (side panel) | Popup or Sidebar | Partial | Bottom sheet is mobile-only. |
| 18 | Dropdown (action menu) | Overflow menu | Partial | OutSystems Dropdown is a form select, so use Overflow menu for actions. |
| 19 | File upload | Upload | Direct | |
| 20 | Footer | None | None (create) | Use SGDS footer links and tokens. |
| 21 | Icon | Icon library (OutSystems) | Partial | Use the SGDS icon set. Do not mix icon sets. |
| 22 | Icon button | Button with icon | Partial | Icon-only needs an aria-label. |
| 23 | Icon card | Card | Partial | Card with an icon slot. |
| 24 | Icon list | List | Partial | List items with icons. |
| 25 | Image card | Card with image | Partial | |
| 26 | Input | Input (and Input with icon) | Direct | |
| 27 | Link | Link | Direct | |
| 28 | Mainnav | Menu layout (side) or Sidebar | Partial | |
| 29 | Masthead | Header | Partial | |
| 30 | Modal | Popup | Direct | |
| 31 | OTP input | None | None (create) | Row of single-character inputs. |
| 32 | Overflow menu | Overflow menu | Direct | |
| 33 | Pagination | Pagination | Direct | |
| 34 | Progress bar | Progress | Direct | |
| 35 | Quantity toggle | None | None (create) | Input with plus and minus buttons. |
| 36 | Radio (and radio group) | Radio button | Direct | |
| 37 | Select | Dropdown | Direct | |
| 38 | Sidebar | Sidebar | Direct | |
| 39 | Sidenav | Submenu | Partial | |
| 40 | Skeleton | None | None (create) | Loading placeholder. |
| 41 | Spinner | Button loading (and list updating) | Partial | Standalone spinner needs a custom block. |
| 42 | Status dot | None | None (create) | Or use Badge. |
| 43 | Stepper | Wizard | Partial | Linear steps only. Clickable or non-linear needs custom work. |
| 44 | Subnav | Tabs | Partial | |
| 45 | Switch | Switch | Direct | |
| 46 | System banner | Alert or Notification | Partial | Persistent page-top banner. |
| 47 | Tab | Tabs | Direct | |
| 48 | Table | Table | Direct | |
| 49 | Table of contents | Section index | Partial | |
| 50 | Textarea | Textarea (inputs and textareas) | Direct | |
| 51 | Thumbnail card | Card with image | Partial | |
| 52 | Toast | Notification | Direct | |
| 53 | Tooltip | Tooltip | Direct | |
| 54 | Official Government Banner (docs site only) | None | None (create) | Not in the npm package. Build as a static header block. |

Card group is a label on the SGDS docs site, not a component, so it is not mapped.

## 2. OutSystems UI components not in SGDS (marked out)

These have no SGDS component. Avoid them in Singapore government apps unless approved, or replace them with an SGDS pattern.

- **Pickers and inputs:** Month picker, Time picker, Range slider, Rating, Search
- **Overlays and feedback:** Action sheet, Bottom sheet, Balloon / Popover, Feedback message, Blank slate
- **Media and content:** Carousel, Gallery, Lightbox image, Video, Chat message, Flip content, Stacked cards, Floating content, Tag, Timeline, Counter, Icon badge
- **Layout and utilities:** Columns, Master-detail, Center content, Align center, Margin container, Section, Scrollable area, Pull to refresh, Provider login button, Animate, Animated label, Button loading, Floating actions, Button group, Bulk actions, Bottom bar item, Form, List

## 3. Setup notes for devs

1. SGDS web components (`sgds-*`) are not OutSystems UI. Choose one approach per component: use the OutSystems UI block where it is a direct or partial match, or build a custom block that uses SGDS tokens for the "None (create)" rows.
2. Load SGDS tokens and theme first, so the custom blocks and the mapped OutSystems UI blocks use the same colours, type and spacing.
3. Check each "Partial" row against the SGDS component page for its variants, states and accessibility rules before building.
4. Confirm the final mapping against the OutSystems UI Cheat Sheet in a browser, since it could not be read here.
