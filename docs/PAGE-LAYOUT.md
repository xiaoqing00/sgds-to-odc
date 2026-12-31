# Build your app's page layout from separate SGDS blocks

`SGDS_Masthead`, `SGDS_Mainnav` and `SGDS_Footer` are separate blocks. Put them together **once**, in a layout block inside your app, and let every page use that layout. A menu change is then one edit, not one per page.

ODC names can't contain hyphens, so `sgds-masthead` is `SGDS_Masthead`, and so on.

**On this page:** [Page with a side menu](#page-with-a-side-menu) · [Page without a side menu](#page-without-a-side-menu) · [Who does what](#who-does-what) · [Move from SGDS_SidebarLayout](#move-from-sgds_sidebarlayout)

## Page with a side menu

Create a block in your app, for example `PortalLayout`, with:

- a Text input `ActivePage`
- a Placeholder `MainContent`
- a client action `ToggleMenu` that only runs `SGDS_ToggleSidebar`

Fill the menu lists in the block's **OnInitialize**. Then build this tree:

```text
Container Page          sgds-sidebar-page sgds:h-screen sgds:flex sgds:flex-col sgds:overflow-hidden
  Container Header      sgds:flex-none                                          role = "banner"
    SGDS_Masthead
    SGDS_Mainnav
  Container MenuButton  sgds:flex-none sgds:md:hidden sgds:border-b sgds:border-default sgds:px-component-sm sgds:py-component-xs
    Button              sgds-btn-ghost                                          On Click = ToggleMenu
      Container         sgds:inline-flex sgds-icon-lg
        SGDS_Icon       Icon = "menu"
      Text              Portal menu
  Container Body        sgds:relative sgds:flex sgds:flex-row sgds:flex-1 sgds:overflow-hidden
    Container Side      sgds:flex-none sgds:flex
      SGDS_Sidebar      ActiveItem = ActivePage
    Container Scroll    sgds:flex sgds:flex-col sgds:flex-1 sgds:min-w-0 sgds:overflow-y-auto
      Container Main    sgds-container-sidebar sgds:py-layout-md sgds:flex-1    role = "main"
        Placeholder MainContent
      SGDS_Footer
```

The middle column is **Style Classes**. `role` is an entry under the Container's **Attributes**. A service-wide notice, `SGDS_SystemBanner`, goes between the masthead and the main navigation.

On each page, use `PortalLayout`, set `ActivePage`, and put only the page's own content in `MainContent`.

## Page without a side menu

For a public page or a login page. Leave out any block the page doesn't need.

```text
Container Page          sgds:min-h-screen sgds:flex sgds:flex-col
  Container Header      sgds:sticky sgds:top-0 sgds:z-sticky                    role = "banner"
    SGDS_Masthead
    SGDS_Mainnav
  Container Main        sgds-container sgds:py-layout-md sgds:flex-1            role = "main"
    Placeholder MainContent
  SGDS_Footer
```

## Who does what

| Need | Handled by | How |
|---|---|---|
| Skip link | **SGDS_Masthead** | Adds the link and moves to the Container with `role = "main"`. No ids to pass |
| Navigation and footer landmarks | **SGDS_Mainnav**, **SGDS_Footer** | Built in. Don't add a role for these |
| Banner and main landmarks | **App layout** | `role = "banner"` and `role = "main"` on the Containers above |
| Profile menu | **SGDS_Mainnav** | ProfileName, ProfileText, ProfileItems. Items without a Url fire OnProfileSelect |
| Button that opens the side menu on small screens | **App layout** | ODC's own Button, which calls `SGDS_ToggleSidebar` |
| Close the side menu after a choice on small screens | **SGDS_Sidebar** | Built in |
| Page content that scrolls on its own | **App layout** | The classes on Page, Body and Scroll |
| Full-width header and light footer beside a side menu | **Theme** | The class `sgds-sidebar-page` on Page |
| No footer | **App layout** | Leave SGDS_Footer out, or put it in an If |

## Move from SGDS_SidebarLayout

The old layout blocks stay for now and still work, so pages can move one at a time.

| SGDS_SidebarLayout | New place |
|---|---|
| AppName, HomeUrl, LogoUrl, LogoAlt, MenuItems, ActiveItem, ActionLabel, ActionUrl, ProfileName, ProfileText, ProfileItems | SGDS_Mainnav, same names |
| SidebarItems | SGDS_Sidebar.Items |
| ActiveSidebarItem | SGDS_Sidebar.ActiveItem |
| SidebarLabel | SGDS_Sidebar.AriaLabel |
| MenuLabel | Text in the menu Button |
| FooterTitle, FooterDescription, FooterLinks | SGDS_Footer.Title, Description, Links |
| ContactUrl, FeedbackUrl, PrivacyUrl, TermsUrl, FaqUrl, SitemapUrl, CopyrightLiner | SGDS_Footer, same names |
| IsFooterHidden | Leave SGDS_Footer out, or put it in an If |
| OnActionClick, OnProfileSelect | SGDS_Mainnav, same names |
| OnSidebarSelect | SGDS_Sidebar.OnSelect |
| MainContent | The layout's own MainContent |

`SGDS_Layout` moves the same way, without the side menu. Its Breadcrumbs, Title and Actions areas have no separate block: use ODC's **Breadcrumbs**, a heading and Buttons in the page.

**Order**

1. **Library:** replace the script and the theme. Add the three blocks and the client action `SGDS_ToggleSidebar`. Give the Root Container of `SGDS_Sidebar` the classes `sgds:flex sgds:h-full`. Release.
2. **App:** build the layout, move one page, and compare it with an old page on a computer and a phone.
3. **App:** move the other pages.
4. **Library:** once nothing uses them, remove `SGDS_Layout` and `SGDS_SidebarLayout`.

**What was checked:** in Chromium with SGDS 3.34.0 and OutSystems UI 3.1.1, the new layout matches SGDS_SidebarLayout pixel for pixel on a computer and a tablet, day and night. On a phone only the menu button differs, by a few pixels. It has not run in ODC yet.
