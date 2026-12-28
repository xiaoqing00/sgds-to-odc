# How to reuse the SGDS blocks in ODC

> **Changed:** for buttons, links, form fields, tables, cards and other parts that ODC already has, use the native widget now, not the block. See [Native widgets](NATIVE-WIDGETS.md). The page frame and the other 12 blocks listed there still work as described below.

For anyone building screens in ODC Studio with the **SGDS Web Components** library. It shows how the portal Home screen was built, then how to use the same blocks on your own screens.

- Every block with all its inputs: [block catalogue](../blocks/CATALOGUE.md)
- What each component looks like: download [this preview page](../component-mapping/SGDS_ODC_preview.html) and open it in a browser

**On this page:** [The idea](#1-the-idea-in-one-minute) · [Set up an app](#2-set-up-an-app-once-per-app) · [How Home is built](#3-how-home-is-built) · [Make a new page](#4-make-a-new-portal-page) · [Recipes](#5-recipes) · [Page widths](#6-place-blocks-side-by-side) · [Which block to use](#7-which-block-to-use) · [Problems](#8-when-something-looks-wrong) · [Update the library](#9-update-the-library-safely) · [Icon names](#10-icon-names)

> **What was checked.** Section 3 was read from the published Home screen and its app model, on library 0.4.0. Input names were checked against the catalogue. The steps for adding and updating a library follow the OutSystems documentation. The other ODC Studio steps, and the recipes marked _not on Home_, have not been tried in Studio, so labels may differ slightly.

## 1. The idea in one minute

1. A block is a ready-made SGDS component, such as `SGDS_Card`. You **drag it in and fill in its inputs**. You write no HTML, CSS or JavaScript.
2. **Inputs** carry text and data into the block. **Events**, such as `OnClick`, tell your screen what the person did.
3. Some blocks have **placeholders**, where you drop your own widgets. `SGDS_Card` has Content, Menu and Footer.
4. You arrange blocks with ordinary Containers and SGDS **Style Classes**.
5. **Blocks look empty in ODC Studio.** Publish and open the app in a browser to see them.

An input you leave empty uses the default in the catalogue.

Text inputs need quotes: `"My requests"`. Yes/no inputs take `True` or `False`.

## 2. Set up an app (once per app)

"My first SGDS app" already has this. For another app:

1. Open **Add shared elements** from the top toolbar, or press **Ctrl+Q**. Older versions of ODC Studio call it _Add public elements_.
2. Find **SGDS Web Components**. Select the `SGDS` theme, the blocks you need, and the structures and client actions they use, then click **Add**.
3. Set your app theme's **Base Theme** to `SGDS`.

## 3. How Home is built

Home has two parts. The screen `PortalHome` holds the frame. The app's own block `PortalHomeContent` holds everything in the middle.

```text
PortalHome (screen)
└─ SGDS_SidebarLayout                          header, side menu, footer
   └─ MainContent placeholder
      └─ PortalHomeContent (block in the app)
         ├─ Heading 1 "Home", intro paragraph
         ├─ Heading 2 "Start something new"
         ├─ Container  sgds-grid               3 × SGDS_Card
         ├─ Heading 2 "Your products at a glance"
         ├─ Container  sgds-grid               4 × SGDS_Card
         ├─ Heading 2 "Your tasks"
         ├─ Container  sgds:mb-layout-md       SGDS_Table
         ├─ Heading 2 "Updates"
         └─ Bulleted list
```

So Home uses only **three SGDS blocks**: `SGDS_SidebarLayout`, `SGDS_Card` and `SGDS_Table`. To copy a card or the table, open **`PortalHomeContent`**, not the screen.

### The frame: `SGDS_SidebarLayout`

| Input | Value on Home |
|---|---|
| AppName | `"IT portal"` |
| HomeUrl | `"PortalHome#home"` |
| MenuItems | `MenuItemList` (links in the header) |
| SidebarItems | `SidebarItemList` (side menu) |
| ActiveSidebarItem | `"home"` |
| SidebarLabel | `"Portal navigation"` |
| MenuLabel | `"Portal menu"` |
| ProfileName | `"Tan Ah Kow"` (sample person) |
| ProfileText | `"Product owner, Grants Division"` |
| ProfileItems | `ProfileItemList` |
| ContactUrl, FaqUrl | `"PortalHome#help"` |
| FeedbackUrl, PrivacyUrl | `"PortalHome#feedback"`, `"PortalHome#privacy"` |
| TermsUrl, SitemapUrl | `"PortalHome#terms-of-use"`, `"PortalHome#sitemap"` |
| IsFooterHidden | `False` |

The three lists are local variables on the screen: `MenuItemList` (list of `SGDS_MenuItem`), `ProfileItemList` and `SidebarItemList` (lists of `SGDS_Item`). The screen's **OnInitialize** action fills them:

1. One **JSON Deserialize** node for each list. Its JSON is the text below, and its data type is the list, for example `SGDS_Item List`.
2. One **Assign** at the end, for example `SidebarItemList = JSONDeserializeSidebar.Data`.

```json
[
  {"Group":"","Label":"Home","Value":"home","Icon":"house","Url":"PortalHome#home","Description":""},
  {"Group":"Governance","Label":"Approvals","Value":"approvals","Icon":"shield-tick","Url":"PortalHome#approvals","Description":"3"}
]
```

In an ODC expression, put this text inside quotes and write every `"` in it twice.

No events are set on the frame. Every entry navigates with its Url. Some of the side menu entries:

| Group | Label | Value | Icon | Url | Description |
|---|---|---|---|---|---|
| | Home | home | house | PortalHome#home | |
| Requests | New request | new | file-plus | PortalHome#new | |
| Requests | My requests | requests | in-box | PortalHome#requests | |
| Governance | Approvals | approvals | shield-tick | PortalHome#approvals | 3 |

- Entries with the same **Group** sit under one heading.
- **Description** is the small count badge.
- **Value** is the entry's unique name. `ActiveSidebarItem` must match it exactly to highlight the page.

The `PortalHome#…` addresses are stand-ins that stay on Home. Change each one to the real screen name, such as `"MyRequests"`, once that screen exists.

### "Start something new": three link cards

Each card is in a Container with `sgds-col-4 sgds-col-sm-8 sgds-col-lg-4`. The first card:

| Input | Value |
|---|---|
| Type | `"basic"` |
| Icon | `"file-plus"` |
| Title | `"Request a new product"` |
| Description | `"Tell us about a business need. We help you choose Agile, low-code or AI, and form a team."` |
| LinkLabel | `"Start a request"` |
| Url | `"PortalHome#new"` |
| IsStretchedLink | `True` |

`IsStretchedLink = True` makes the **whole card** the link, and SGDS then hides the LinkLabel text. Set it to `False` if you want the link text to show.

### "Your products at a glance": four number cards

The same block with different inputs. Each card is in a Container with `sgds-col-2 sgds-col-sm-4 sgds-col-lg-3`.

| Input | Value |
|---|---|
| Type | `"basic"` |
| Icon | `"rocket"` |
| Subtitle | `"In delivery"` (small label above the number; SGDS shows it in capitals) |
| Title | `"12"` |
| Description | `"3 more than last quarter"` |
| IsTinted | `True` (grey background) |
| HasNoBorder | `True` |

### "Your tasks": `SGDS_Table`

| Input | Value |
|---|---|
| Columns | `Columns` (a list of `SGDS_Column`) |
| RowsJSON | `TasksJson` (the rows as JSON text) |
| HasHeaderBackground | `True` |

| Key | Label | Type | UrlKey | ToneKey | IsSolid |
|---|---|---|---|---|---|
| Task | Task | link | Url | | |
| Product | Product | text | | | |
| Due | Due | text | | | |
| Status | Status | badge | | Tone | True |

Each row has the attributes `Task`, `Url`, `Product`, `Due`, `Status` and `Tone`. **Key** says which attribute a column shows. **UrlKey** and **ToneKey** say which attributes hold the link and the badge colour (`warning`, `primary` or `neutral` here).

`PortalHomeContent` has three local variables: `Columns` (list of `SGDS_Column`), `Tasks` (list of `PortalTask`, a structure in the app with those six Text attributes) and `TasksJson` (Text). Its **OnInitialize** action fills them in this order:

1. JSON Deserialize the column text, then assign it to `Columns`.
2. JSON Deserialize the sample rows, then assign them to `Tasks`.
3. **JSON Serialize** `Tasks`, then assign `TasksJson = JSONSerializeTasks.JSON`.

The column text, ready to adapt:

```json
[
  {"Key":"Task","Label":"Task","Type":"link","UrlKey":"Url"},
  {"Key":"Product","Label":"Product","Type":"text"},
  {"Key":"Due","Label":"Due","Type":"text"},
  {"Key":"Status","Label":"Status","Type":"badge","ToneKey":"Tone","IsSolid":true}
]
```

**All of Home's data is sample text.** To show real data, replace steps 2 and 3 with the table recipe in [section 5](#5-recipes).

### Headings and text

There is no SGDS block for these. Home uses the **HTML Element** widget. Set its Tag, and add an attribute named `class` with these values:

| Element | Tag | `class` |
|---|---|---|
| Page title | `h1` | `sgds:text-heading-xl sgds:font-bold sgds:text-heading-default sgds:mt-layout-sm sgds:mb-component-sm` |
| Intro | `p` | `sgds:text-body-lg sgds:text-body-default sgds:mb-layout-sm` |
| Section heading | `h2` | `sgds:text-heading-md sgds:font-semibold sgds:text-heading-default sgds:mb-component-md` |
| Bulleted list | `ul` | `sgds:list-disc sgds:pl-layout-sm sgds:text-body-md sgds:text-body-default sgds:flex sgds:flex-col sgds:gap-component-sm` |

## 4. Make a new portal page

1. Create an empty screen, for example `MyRequests`.
2. Copy `SGDS_SidebarLayout` from `PortalHome` and paste it in. Remove `PortalHomeContent` from the copy.
3. Recreate the variables `MenuItemList`, `SidebarItemList` and `ProfileItemList`, and copy the logic from `PortalHome`'s OnInitialize action that fills them.
4. Set `ActiveSidebarItem` to this page's Value, for example `"requests"`.
5. Put your content into **MainContent**: a heading first, then blocks from the recipes below.
6. On every page, change the matching side menu entry's Url to `"MyRequests"`.
7. Publish and check the page in a browser, also at phone width.

**Tip for many pages** _(not on Home)_: put `SGDS_SidebarLayout` and its three lists into one block of your own, such as `PortalFrame`, with an input `ActivePage` and one placeholder. Every page then shares the same menu, and step 6 is one change instead of many.

## 5. Recipes

### Card with fixed text

Drag in `SGDS_Card`, then set Icon `"house"`, Title `"My requests"`, Description `"See what you have submitted"`, LinkLabel `"View"` and Url `"MyRequests"`.

A card has no click event. To run your own action, drop an `SGDS_Button` into the card's **Footer**.

### One card per database record _(not on Home)_

1. Right-click the screen and choose **Fetch Data from Database**. Add your entity, for example `Request`. You get an aggregate such as `GetRequests`.
2. Drag in a **List** and set its **Source** to `GetRequests.List`.
3. Put a Container inside the List, and `SGDS_Card` inside that.
4. Set the inputs from the current record:

| Input | Value |
|---|---|
| Title | `GetRequests.List.Current.Request.Title` |
| Description | `GetRequests.List.Current.Request.Description` |
| LinkLabel | `"View"` |
| Url | `"RequestDetail?RequestId=" + GetRequests.List.Current.Request.Id` |

To show the cards side by side, put `sgds-grid` in the List's Style Classes and the column classes on the Container inside it.

### Table from the database _(not on Home)_

1. Create a local variable `Columns` (list of `SGDS_Column`) and `RowsJson` (Text).
2. Fill `Columns` in OnInitialize. For aggregate data the Key has a dot: `Request.Title`.
3. In the aggregate's **OnAfterFetch** action, add **JSON Serialize** with `GetRequests.List`, and assign its JSON output to `RowsJson`.
4. Set the block's `Columns` and `RowsJSON`.

If the JSON Serialize node offers it, turn on serializing default values. Otherwise zeros and False show as blank cells. For sorting, pages or row menus, use `SGDS_DataTable` in the same way.

### Button _(not on Home)_

- **Open a page:** set Label and Url.
- **Run an action:** set Label, leave Url empty, and handle **OnClick**.

`Variant` is `"primary"`, `"outline"`, `"ghost"` or `"danger"`. Use one primary button per page.

### Form _(not on Home)_

1. Put the fields in a Container named `FormArea`. Each field is an `SGDS_Field`, and `Type` decides which control it is.
2. Set `Value` to your variable. In **OnChange**, assign the event's `Value` back to that variable.
3. Values are always Text. Convert them with `TextToInteger`, `TextToDate` and so on.
4. On submit, call `SGDS_ValidateForm` with `FormArea.Id`. Save only when `IsValid` is True. ODC's own `Form.Valid` does not see these fields.
5. After saving, call `SGDS_ShowToast` with Variant `"success"`.

| Field | Main inputs |
|---|---|
| Text | Type `"text"`, Label, IsRequired |
| Choice | Type `"select"`, Label, Options (list of `SGDS_Item` with Label and Value) |
| Date | Type `"date"`, Label, Min, Max. The value looks like `2027-01-31` |

### Dialog _(not on Home)_

Create a Boolean variable `ShowDialog` and set the block's `IsOpen` to it. Set it to True to open the dialog. In **OnClose**, set it back to False, otherwise the dialog will not open a second time.

## 6. Place blocks side by side

Put `sgds-grid` on an outer Container, and column classes on a Container **directly inside it** around each block.

```text
Container   sgds-grid sgds:mb-layout-md
  Container   sgds-col-4 sgds-col-sm-8 sgds-col-lg-4
    SGDS_Card
  Container   sgds-col-4 sgds-col-sm-8 sgds-col-lg-4
    SGDS_Card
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

## 7. Which block to use

All 37 blocks. The [catalogue](../blocks/CATALOGUE.md) has the inputs of each.

| I need | Block |
|---|---|
| Page frame with a side menu | `SGDS_SidebarLayout` |
| Page frame without a side menu | `SGDS_Layout` |
| Any form field | `SGDS_Field` |
| Button, or button with only an icon | `SGDS_Button`, `SGDS_IconButton` |
| Text link | `SGDS_Link` |
| Button that opens a menu, or a three-dot menu | `SGDS_Dropdown`, `SGDS_OverflowMenu` |
| Card or number tile | `SGDS_Card` |
| Short table | `SGDS_Table` |
| Table with sorting, pages or row menus | `SGDS_DataTable` |
| Page numbers for a list | `SGDS_Pagination` |
| Label and value summary | `SGDS_DescriptionList` |
| List with icons | `SGDS_IconList` |
| Status label or coloured dot | `SGDS_Badge`, `SGDS_StatusDot` |
| Icon | `SGDS_Icon` |
| Person's picture or initials | `SGDS_Avatar`, `SGDS_AvatarGroup` |
| Line between sections | `SGDS_Divider` |
| Message in the page, or for the whole service | `SGDS_Alert`, `SGDS_SystemBanner` |
| Message that disappears | Client action `SGDS_ShowToast` |
| Dialog, or side panel | `SGDS_Modal`, `SGDS_Drawer` |
| Hint on hover | `SGDS_Tooltip` |
| Loading or progress | `SGDS_Spinner`, `SGDS_Skeleton`, `SGDS_ProgressBar` |
| Steps in a long form | `SGDS_Stepper` |
| Tabs | `SGDS_Tabs` |
| Text that opens and closes | `SGDS_Accordion`, `SGDS_AccordionItem` |
| Path to this page | `SGDS_Breadcrumb` |
| Links within a section or a long page | `SGDS_Sidenav`, `SGDS_Subnav`, `SGDS_TableOfContents` |
| Side menu on its own | `SGDS_Sidebar` |

## 8. When something looks wrong

| What you see | What to do |
|---|---|
| Block is empty in ODC Studio | This is normal. Publish and look in the browser |
| Block is empty in the browser | Check that the app theme's Base Theme is `SGDS` and that the block's inputs are filled |
| Icon is missing | The name is wrong. Copy one from [section 10](#10-icon-names) |
| Error after pasting a block | It uses a variable from the old screen. Point the input at your own data |
| Table has headers but no rows | `RowsJSON` is empty. Run JSON Serialize **after** the data is fetched |
| Table cells are blank | Key must match the attribute name exactly, including capitals and dots |
| Card link text is missing | `IsStretchedLink` is True, so the whole card is the link |
| "This application does not contain a default entry" | The link went to the app's root address, and this app has no default screen. In your own links outside the blocks, write the screen name too: `MyRequests#section`, not `#section`. Links inside the blocks handle this themselves |
| Side menu does not highlight the page | `ActiveSidebarItem` must equal the entry's Value |
| Cards are not side by side | The column Container must be directly inside the `sgds-grid` Container |
| Page reloads when a block link is clicked | This is how block links work. For in-app navigation, use `SGDS_Button` with OnClick |

## 9. Update the library safely

Both mistakes below have already happened in this project.

1. **Open the library fresh in ODC Studio before you edit it.** Publishing from a copy that was already open dropped newer blocks.
2. **When you update a script, replace its whole content.** Select everything first, then paste. It was once pasted in twice. Do not delete the script and add it again, because the blocks lose their link to it.
3. Publish the library, then use **Release Library**. Apps can only use released versions.
4. Wait about 5 minutes. In this project a new version took 4 to 5 minutes to reach the app.
5. Open the app. ODC Studio offers the library update; review and accept it, then publish the app.
6. Check one page that uses the blocks in a browser.

Do not change a block just for one screen, because every app that uses it would change too. Use its inputs and placeholders, or wrap it in a block of your own.

## 10. Icon names

<details>
<summary>All 222 icon names in SGDS 3.34.0</summary>

`announcement`, `archive`, `arrow-bar-down`, `arrow-bar-left`, `arrow-bar-right`, `arrow-bar-up`, `arrow-circle-down`, `arrow-circle-left`, `arrow-circle-right`, `arrow-circle-up`, `arrow-clockwise`, `arrow-down`, `arrow-left`, `arrow-repeat`, `arrow-right`, `arrow-square-down`, `arrow-square-left`, `arrow-square-right`, `arrow-square-up`, `arrow-up`, `bank-fill`, `bell`, `bell-slash`, `bi-funnel`, `bookmark`, `bookmark-fill`, `box-arrow-up-right`, `box-seam`, `building`, `bus`, `calculator`, `calendar`, `calendar-check`, `calendar-heart`, `calendar-x`, `camera`, `car`, `chat`, `chat-dots`, `chat-left-text`, `check`, `check-circle`, `check-circle-fill`, `chevron-down`, `chevron-left`, `chevron-right`, `chevron-selector-vertical`, `chevron-up`, `clock`, `cloud`, `cloud-check`, `cloud-download`, `cloud-upload`, `code-square`, `coins-hand`, `compass`, `copy`, `cpu-chip-ai`, `cross`, `cursor`, `cursor-fill`, `dash`, `dash-circle`, `dash-square`, `database`, `dataflow`, `download`, `edit`, `exclamation`, `exclamation-circle`, `exclamation-circle-fill`, `exclamation-triangle`, `exclamation-triangle-fill`, `eye`, `eye-fill`, `eye-slash`, `eye-slash-fill`, `face-smile`, `face-smile-fill`, `facebook`, `file`, `file-earmark-text`, `file-pdf`, `file-plus`, `file-text`, `files`, `fingerprint`, `flash`, `folder`, `folder-check`, `folder-minus`, `folder-plus`, `gear`, `geo`, `geo-alt`, `geo-fill`, `globe`, `globe-alt`, `google`, `grid-alt`, `grid-fill`, `hand-thumbs-down`, `hand-thumbs-up`, `hard-drive`, `heart`, `house`, `house-door`, `image`, `in-box`, `info-circle`, `info-circle-fill`, `instagram`, `key`, `laptop`, `laptop-gear`, `layers`, `layout`, `layout-text-window`, `layout-text-window-reverse`, `life-buoy`, `lightbulb`, `link`, `linkedin`, `list`, `lock`, `lock-fill`, `login`, `logout`, `luggage`, `mail`, `mail-open`, `map`, `meetup`, `menu`, `microphone`, `monitor`, `moon`, `move`, `paperclip`, `passcode`, `passport`, `pause`, `pencil`, `pending-circle`, `person`, `person-dash`, `person-plus`, `person-x`, `phone`, `pin`, `pin-map-fill`, `placeholder`, `plane`, `play`, `plus`, `plus-circle`, `plus-circle-fill`, `plus-square`, `printer`, `question-circle`, `rocket`, `save`, `search`, `send`, `sg-crest`, `share`, `shield-tick`, `sidebar-collapse`, `sidebar-expand`, `slash-circle`, `slash-divider`, `sliders`, `sort-ascending`, `sort-descending`, `speedometer`, `star`, `star-ai`, `star-fill`, `stoplights`, `sun`, `switch-horizontal`, `switch-vertical`, `tablet`, `telegram`, `telephone`, `three-dots`, `three-dots-vertical`, `ticket`, `toggle-off`, `toggle-on`, `train`, `translate`, `trash`, `trend-down`, `trend-up`, `truck`, `twitter-x`, `unlock`, `upload`, `user-check`, `user-circle`, `user-pause`, `user-square`, `users`, `video-recorder`, `volume-max`, `volume-x`, `window`, `window-dash`, `window-desktop`, `window-dock`, `window-fullscreen`, `window-plus`, `window-sidebar`, `window-split`, `window-stack`, `window-x`, `xcircle`, `xcircle-fill`, `youtube`, `zoom-in`, `zoom-out`

</details>

## Sources

- OutSystems: [Use shared elements](https://github.com/OutSystems/docs-odc/blob/main/src/eap/building-apps/libraries/use-public-elements.md) and [Libraries](https://github.com/OutSystems/docs-odc/blob/main/src/eap/building-apps/libraries/libraries.md)
- SGDS: [sgds-web-component](https://github.com/GovTechSG/sgds-web-component)
