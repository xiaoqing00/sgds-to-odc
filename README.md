# SGDS for OutSystems Developer Cloud (ODC)

This project builds a version of the [Singapore Government Design System](https://github.com/GovTechSG/sgds-web-component) (`@govtechsg/sgds-web-component`) that you can paste or import into an **ODC Library**. The output is plain CSS with no `@import` and no build step needed in ODC.

**Building a screen?** Read the [reuse guide](docs/REUSE-GUIDE.md): how the portal Home screen uses these blocks, and how to use them on your own screens.

> **Building screens?** Use ODC's own widgets, which the theme styles as SGDS, and blocks only where ODC has no matching widget. See [which to use](docs/NATIVE-WIDGETS.md).

## What you get

- **37 blocks** covering the SGDS component set: two page layouts (with and without a side menu), one form field block with 18 input types, buttons, menus, cards, tables, dialogs, navigation and messages.
- **4 client actions:** validate a form, reset a form, show a toast, switch night mode.
- **A theme** with the SGDS tokens, grid and `sgds:` utility classes.

[`blocks/CATALOGUE.md`](blocks/CATALOGUE.md) lists every block with its parameters, events, widget tree and the JavaScript to paste. `dist/block-specs.json` holds the same for tools such as Mentor. The blocks use only Containers and Placeholders, never a custom HTML tag.

## What's in `dist/`

| File | Size | Use |
|---|---|---|
| **`sgds-odc.css`** | ~393 KB | **The theme.** Tokens, grid, utilities, FOUC fix, page layout and native widget styles in one file |
| **`sgds-web-components.umd.min.js`** | ~815 KB | **Script 1.** SGDS's own components |
| **`sgds-odc.js`** | ~68 KB | **Script 2.** The code behind the blocks |
| **`block-specs.json`** | ~90 KB | Block definitions for tools |
| `sgds-native.css` | ~48 KB | SGDS look for ODC's own widgets, already in `sgds-odc.css`. On its own for adding to a theme that has an earlier build |
| `sgds-tokens.css`, `sgds-grid.css`, `sgds-utilities.css`, `sgds-fouc.css` | | The parts of `sgds-odc.css`, if you want only some |
| `sgds-utilities-responsive.css` | ~330 KB | *Optional* responsive spacing and sizing, e.g. `sgds:md:p-lg` |
| `sgds-reboot.css` | ~10 KB | *Optional* base element styles. They can restyle OutSystems UI, so test first |
| `variants/*.css` | <2 KB | Density and brand colours |
| `utility-class-list.txt` | | Every utility class in the build |

## Set it up in ODC

### 1. Create the Library
1. In **ODC Studio**, create a **Library**.
2. Add a theme called `SGDS` with **OutSystemsUI** as its base theme, and paste `dist/sgds-odc.css` into its style sheet.
3. Import both scripts and name them `sgds-web-components` and `sgds-odc`.
4. Create the structures, client actions and blocks from `blocks/CATALOGUE.md`. Start with `SGDS_Button` and test it in an app before you build the rest.
5. Publish the library.

### 2. Use it in an App
1. Open **Add shared elements** (Ctrl+Q), and select the theme, blocks, structures and client actions you need.
2. Set your app theme's **Base Theme** to `SGDS`.
3. Drag blocks onto screens. On submit, call `SGDS_ValidateForm` and continue only when `IsValid` is True. ODC's own `Form.Valid` does not include fields that are inside blocks.

### 3. Use it
**Utility classes.** Put them in any widget's **Style Classes** property:
```
sgds:flex sgds:gap-md sgds:p-lg sgds:bg-primary-surface-muted sgds:rounded-lg sgds:shadow-2
sgds:text-heading-lg sgds:font-bold sgds:text-heading-default
sgds:hover:bg-primary-surface-default   sgds:md:p-xl (needs the responsive add-on)
```

**Grid.** Use these classes on Containers:
```
sgds-container  >  sgds-grid  >  sgds-col-4 sgds-col-md-6 sgds-col-lg-4 …
```

**Tokens.** Use them in any style sheet:
```css
.my-card { background: var(--sgds-surface-raised); padding: var(--sgds-component-padding-md);
           border-radius: var(--sgds-border-radius-md); color: var(--sgds-color-default); }
```

**Icons.** Icon parameters take SGDS icon names, such as `house` or `check-circle-fill`.

**Night mode.**
```js
document.documentElement.classList.add("sgds-night-theme");    // .remove(...) to go back
```

**Brand colour.** Override the primitives at the end of your app theme:
```css
:root { --sgds-product-primary-600: #0b5cad; /* …100–900 */ }
```

## Things to know
- **Fonts and CSP.** The Inter font loads from `fonts.gstatic.com`. If your app's Content Security Policy blocks that host, allow it in the ODC Portal, or upload Inter as a resource and edit the `@font-face` rules.
- **Utilities are pre-generated.** Tailwind normally emits only the classes your code uses, and ODC has no build step, so this build generates every class built on SGDS tokens up front. That includes all spacing, colour, typography, radius, shadow and z-index classes, plus common layout classes. Check `utility-class-list.txt` to see if a class exists. To add more, edit `STATIC` or `RESPONSIVE` in `build.mjs` and rebuild.
- **Cascade layers are removed.** ODC concatenates OutSystems UI, your theme and block CSS, so the output has no `@layer` blocks. The exception is `sgds-reboot.css`, which keeps `@layer base` so OutSystems UI still wins over it.
- **Two fixes were needed after removing the layers. Both run automatically in the build:**
  - Tailwind's prefixed theme variables that would overwrite SGDS tokens, such as `--sgds-border-width-1: var(--sgds-border-width-1)`, are removed.
  - Utility variables that the components also read, such as `--sgds-text-color-subtle`, are renamed to `--sgds-u-…`. Loading utilities therefore never changes how components look.
- **OutSystems UI can win over a utility.** Each utility is a single class, so an OutSystems UI rule with a more specific selector (for example padding under `.main-content`) beats it. If a utility seems to have no effect, check the element in the browser's dev tools and set the value in your theme with a more specific selector instead.
- **Verified in Chromium with SGDS 3.34.0:** the blocks' components look the same with this theme as with SGDS's own `day.css` (1,273 elements compared; 8 differ only in the page font and text colour they inherit, which this theme sets to the SGDS ones). All 37 generated block definitions were also created, updated and removed inside React 18 without errors. All 37 blocks have run in ODC: the first 36 on a test page (library 0.2.0), and `SGDS_SidebarLayout` with the profile menu on the portal Home screen (library 0.4.0). Buttons inside table rows have not been confirmed there yet.
- **Links to another screen reload the page.** Block links are ordinary `<a>` links, not ODC's in-app navigation. `#section` links stay on the current screen.
- **Previews.** Open `blocks/demo.html`, `forms/demo.html` and `layout/demo.html` in a browser.
- **Not wrapped:** `sgds-appnav`.

## Rebuild / upgrade SGDS
```bash
npm install
npm install @govtechsg/sgds-web-component@^3
npm run build
```
Stay on major version 3 unless you have checked the new major's release notes: the build reads files from inside the package, and it stops with an error if their layout has changed.
