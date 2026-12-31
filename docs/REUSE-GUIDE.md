# How to build a screen with the SGDS library

For anyone building screens in ODC Studio with the **SGDS Web Components** library.

**On this page:** [The three rules](#1-the-three-rules) · [Set up an app](#2-set-up-an-app-once-per-app) · [The page frame](#3-the-page-frame) · [Recipes](#4-recipes) · [Side by side](#5-place-things-side-by-side) · [Problems](#6-when-something-looks-wrong) · [Update the library](#7-update-the-library-safely) · [Icon names](#8-icon-names)

> **What was checked.** The classes were compared in a browser with the real SGDS 3.34.0 components. The steps for adding and updating a library follow the OutSystems documentation. The recipes have not been tried step by step in Studio, so labels may differ slightly.

## 1. The three rules

1. **If ODC has the widget, use it.** The theme gives it the SGDS look. For a button, use ODC's Button and set its Style Classes to `sgds-btn-primary`.
2. **If ODC doesn't have it, use an SGDS block.** There are 13, for example the page frame with the government masthead and footer.
3. **Colours and sizes are classes from the theme**, never block inputs or widget properties.

[Native widgets](NATIVE-WIDGETS.md) lists which widget and class to use for each SGDS component. The [block catalogue](../blocks/CATALOGUE.md) lists the 13 blocks and their inputs.

Blocks look empty in ODC Studio. Publish and open the app in a browser to see them. Text inputs need quotes: `"My requests"`.

## 2. Set up an app (once per app)

1. Open **Add shared elements** (Ctrl+Q).
2. Find **SGDS Web Components**. Select the `SGDS` theme, the blocks you need, and the structures and client actions they use, then click **Add**.
3. Set your app theme's **Base Theme** to `SGDS`.

## 3. The page frame

Use `SGDS_SidebarLayout` for internal tools and `SGDS_Layout` for pages without a side menu. Put your page into the **MainContent** placeholder.

| Input | Example |
|---|---|
| AppName, HomeUrl | `"IT portal"`, `"PortalHome"` |
| MenuItems | Links in the header: a list of `SGDS_MenuItem` |
| SidebarItems | Side menu: a list of `SGDS_Item` |
| ActiveSidebarItem | The Value of this page's entry, for example `"requests"` |
| ProfileName, ProfileText, ProfileItems | The signed-in person and their menu |

Side menu entries:

- Entries with the same **Group** sit under one heading.
- **Description** is the small count badge.
- **Value** is the entry's unique name. `ActiveSidebarItem` must match it exactly to highlight the page.
- **Url** is a screen name, such as `"MyRequests"`.

**Tip:** put the frame and its lists into one block of your own with an input `ActivePage` and one placeholder. Every page then shares the same menu.

## 4. Recipes

| I need | How |
|---|---|
| Button that runs an action | **Button**, Style Classes `sgds-btn-primary`. Use one primary button per page |
| Button that opens a page | **Link**, with the same classes |
| Button with an icon | Put `SGDS_Icon` in the Button, before the text |
| Icon-only button | **Button**, `sgds-btn-ghost sgds-btn-icon`, with an `SGDS_Icon` inside and an `aria-label` attribute |
| Form | **Form** with ODC's own inputs, and `Form.Valid`. Call `SGDS_ValidateForm` too only if the form has an `SGDS_Field` |
| Table | **Table**, Style Classes `table sgds-header-bg`, bound to the aggregate |
| Status in a table | **Tag**, ExtendedClass `"sgds-tag-success"`. For a tone that comes from data: `"sgds-tag-" + Tone` |
| Card | **Card**. Inside: `SGDS_Icon`, then text with `sgds-card-title` and `sgds-card-text` |
| Labels with values | `SGDS_DescriptionList`, in a Container with `sgds-description-list-bordered` |

### Headings and text

Use the **HTML Element** widget. Set its Tag, and add an attribute named `class` with these values:

| Element | Tag | `class` |
|---|---|---|
| Page title | `h1` | `sgds:text-heading-xl sgds:font-bold sgds:text-heading-default sgds:mt-layout-sm sgds:mb-component-sm` |
| Intro | `p` | `sgds:text-body-lg sgds:text-body-default sgds:mb-layout-sm` |
| Section heading | `h2` | `sgds:text-heading-md sgds:font-semibold sgds:text-heading-default sgds:mb-component-md` |
| Bulleted list | `ul` | `sgds:list-disc sgds:pl-layout-sm sgds:text-body-md sgds:text-body-default sgds:flex sgds:flex-col sgds:gap-component-sm` |

## 5. Place things side by side

Put `sgds-grid` on an outer Container, and column classes on a Container **directly inside it** around each item.

```text
Container   sgds-grid sgds:mb-layout-md
  Container   sgds-col-4 sgds-col-sm-8 sgds-col-lg-4
    Card
  Container   sgds-col-4 sgds-col-sm-8 sgds-col-lg-4
    Card
```

The row has 4 columns on phones, 8 from 512px (`sm`) and 12 from 1024px (`lg`). The number in the class is how many columns the item takes.

| Items per row: phone / tablet / desktop | Classes |
|---|---|
| 1 / 1 / 3 (Home's link cards) | `sgds-col-4 sgds-col-sm-8 sgds-col-lg-4` |
| 2 / 2 / 4 (Home's number cards) | `sgds-col-2 sgds-col-sm-4 sgds-col-lg-3` |
| 1 / 2 / 3 | `sgds-col-4 sgds-col-sm-4 sgds-col-lg-4` |
| 1 / 2 / 4 | `sgds-col-4 sgds-col-sm-4 sgds-col-lg-3` |
| 1 / 1 / 2 | `sgds-col-4 sgds-col-sm-8 sgds-col-lg-6` |
| Always full width | `sgds-col-4 sgds-col-sm-8 sgds-col-lg-12` |

For space below a section, Home uses `sgds:mb-layout-md`. All classes are in [`utility-class-list.txt`](../dist/utility-class-list.txt).

## 6. When something looks wrong

| What you see | What to do |
|---|---|
| Block is empty in ODC Studio | This is normal. Publish and look in the browser |
| Widget has no SGDS look | Check that the app theme's Base Theme is `SGDS`, and check the class name's spelling |
| Icon is missing | The name is wrong. Copy one from [section 8](#8-icon-names) |
| A look class on a Container does nothing | It must be on the Container around the block, or further out |
| "This application does not contain a default entry" | The link went to the app's root address. Write the screen name too: `MyRequests#section`, not `#section`. Links inside the blocks handle this themselves |
| Side menu does not highlight the page | `ActiveSidebarItem` must equal the entry's Value |
| Items are not side by side | The column Container must be directly inside the `sgds-grid` Container |

## 7. Update the library safely

Both mistakes below have already happened in this project.

1. **Open the library fresh in ODC Studio before you edit it.** Publishing from a copy that was already open dropped newer blocks.
2. **When you update a script, replace its whole content.** Select everything first, then paste. It was once pasted in twice. Do not delete the script and add it again, because the blocks lose their link to it.
3. Publish the library, then use **Release Library**. Apps can only use released versions.
4. Wait about 5 minutes. In this project a new version took 4 to 5 minutes to reach the app.
5. Open the app. ODC Studio offers the library update; review and accept it, then publish the app.
6. Check one page that uses the blocks in a browser.

Do not change a block just for one screen, because every app that uses it would change too. Use a class, or wrap it in a block of your own.

## 8. Icon names

<details>
<summary>All 222 icon names in SGDS 3.34.0</summary>

`announcement`, `archive`, `arrow-bar-down`, `arrow-bar-left`, `arrow-bar-right`, `arrow-bar-up`, `arrow-circle-down`, `arrow-circle-left`, `arrow-circle-right`, `arrow-circle-up`, `arrow-clockwise`, `arrow-down`, `arrow-left`, `arrow-repeat`, `arrow-right`, `arrow-square-down`, `arrow-square-left`, `arrow-square-right`, `arrow-square-up`, `arrow-up`, `bank-fill`, `bell`, `bell-slash`, `bi-funnel`, `bookmark`, `bookmark-fill`, `box-arrow-up-right`, `box-seam`, `building`, `bus`, `calculator`, `calendar`, `calendar-check`, `calendar-heart`, `calendar-x`, `camera`, `car`, `chat`, `chat-dots`, `chat-left-text`, `check`, `check-circle`, `check-circle-fill`, `chevron-down`, `chevron-left`, `chevron-right`, `chevron-selector-vertical`, `chevron-up`, `clock`, `cloud`, `cloud-check`, `cloud-download`, `cloud-upload`, `code-square`, `coins-hand`, `compass`, `copy`, `cpu-chip-ai`, `cross`, `cursor`, `cursor-fill`, `dash`, `dash-circle`, `dash-square`, `database`, `dataflow`, `download`, `edit`, `exclamation`, `exclamation-circle`, `exclamation-circle-fill`, `exclamation-triangle`, `exclamation-triangle-fill`, `eye`, `eye-fill`, `eye-slash`, `eye-slash-fill`, `face-smile`, `face-smile-fill`, `facebook`, `file`, `file-earmark-text`, `file-pdf`, `file-plus`, `file-text`, `files`, `fingerprint`, `flash`, `folder`, `folder-check`, `folder-minus`, `folder-plus`, `gear`, `geo`, `geo-alt`, `geo-fill`, `globe`, `globe-alt`, `google`, `grid-alt`, `grid-fill`, `hand-thumbs-down`, `hand-thumbs-up`, `hard-drive`, `heart`, `house`, `house-door`, `image`, `in-box`, `info-circle`, `info-circle-fill`, `instagram`, `key`, `laptop`, `laptop-gear`, `layers`, `layout`, `layout-text-window`, `layout-text-window-reverse`, `life-buoy`, `lightbulb`, `link`, `linkedin`, `list`, `lock`, `lock-fill`, `login`, `logout`, `luggage`, `mail`, `mail-open`, `map`, `meetup`, `menu`, `microphone`, `monitor`, `moon`, `move`, `paperclip`, `passcode`, `passport`, `pause`, `pencil`, `pending-circle`, `person`, `person-dash`, `person-plus`, `person-x`, `phone`, `pin`, `pin-map-fill`, `placeholder`, `plane`, `play`, `plus`, `plus-circle`, `plus-circle-fill`, `plus-square`, `printer`, `question-circle`, `rocket`, `save`, `search`, `send`, `sg-crest`, `share`, `shield-tick`, `sidebar-collapse`, `sidebar-expand`, `slash-circle`, `slash-divider`, `sliders`, `sort-ascending`, `sort-descending`, `speedometer`, `star`, `star-ai`, `star-fill`, `stoplights`, `sun`, `switch-horizontal`, `switch-vertical`, `tablet`, `telegram`, `telephone`, `three-dots`, `three-dots-vertical`, `ticket`, `toggle-off`, `toggle-on`, `train`, `translate`, `trash`, `trend-down`, `trend-up`, `truck`, `twitter-x`, `unlock`, `upload`, `user-check`, `user-circle`, `user-pause`, `user-square`, `users`, `video-recorder`, `volume-max`, `volume-x`, `window`, `window-dash`, `window-desktop`, `window-dock`, `window-fullscreen`, `window-plus`, `window-sidebar`, `window-split`, `window-stack`, `window-x`, `xcircle`, `xcircle-fill`, `youtube`, `zoom-in`, `zoom-out`

</details>

## Sources

- OutSystems: [Use shared elements](https://github.com/OutSystems/docs-odc/blob/main/src/eap/building-apps/libraries/use-public-elements.md) and [Libraries](https://github.com/OutSystems/docs-odc/blob/main/src/eap/building-apps/libraries/libraries.md)
- SGDS: [sgds-web-component](https://github.com/GovTechSG/sgds-web-component)
