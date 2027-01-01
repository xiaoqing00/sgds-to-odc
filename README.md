# SGDS for OutSystems Developer Cloud (ODC)

This project builds a version of the [Singapore Government Design System](https://github.com/GovTechSG/sgds-web-component) (`@govtechsg/sgds-web-component`) that you can paste or import into an **ODC Library**. The output is plain CSS with no `@import` and no build step needed in ODC.

It follows three rules:

1. **If ODC has the widget, use it.** The theme gives it the SGDS look, for example a Button with the class `sgds-btn-primary`.
2. **If ODC doesn't have it, there is a block.** For example the government masthead and footer.
3. **Colours and sizes live in the theme**, as classes. No block has an input for them.

**Building a screen?** Read [how to build a screen](docs/REUSE-GUIDE.md), [which widget and class to use](docs/NATIVE-WIDGETS.md), and [how to build the page layout](docs/PAGE-LAYOUT.md). **Updating an app from an older library?** See [0.5 to 0.6](docs/LIBRARY-0.6-CHANGES.md) and [the page layout move in 0.8](docs/PAGE-LAYOUT.md#move-from-sgds_sidebarlayout).

## What you get

- **A theme** with the SGDS tokens, grid, `sgds:` utility classes, and the SGDS look for ODC's own widgets.
- **14 blocks** for what ODC doesn't have: masthead, main navigation, footer, side menus, icon, icon list, description list, status dot, avatar group, system banner, spinner, skeleton, and a field for one-time codes and quantities.
- **4 client actions:** validate and reset those fields, open the side menu, and switch night mode.

**Library in ODC: 0.8.0.** It has these blocks and actions. Its script and theme were made just before the code of the two old page layouts was removed here, so they are slightly larger than the files in `dist/`. That leftover code does nothing, and it goes the next time the library gets a new script and theme.

[`blocks/CATALOGUE.md`](blocks/CATALOGUE.md) lists every block with its parameters, events, widget tree and the JavaScript to paste. `dist/block-specs.json` holds the same for tools such as Mentor. The blocks use only Containers and Placeholders, never a custom HTML tag.

## What's in `dist/`

| File | Size | Use |
|---|---|---|
| **`sgds-odc.css`** | ~410 KB | **The theme.** Tokens, grid, utilities, FOUC fix, page layout and native widget styles in one file |
| **`sgds-web-components.umd.min.js`** | ~815 KB | **Script 1.** SGDS's own components |
| **`sgds-odc.js`** | ~35 KB | **Script 2.** The code behind the blocks |
| **`block-specs.json`** | ~41 KB | Block definitions for tools |
| `sgds-native.css` | ~64 KB | SGDS look for ODC's own widgets, already in `sgds-odc.css`. On its own for adding to a theme that has an earlier build |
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
4. Create the structures, client actions and blocks from `blocks/CATALOGUE.md`. Start with `SGDS_Icon` and test it in an app before you build the rest.
5. Publish the library.

### 2. Use it in an App
1. Open **Add shared elements** (Ctrl+Q), and select the theme, blocks, structures and client actions you need.
2. Set your app theme's **Base Theme** to `SGDS`.
3. Build screens with ODC's own widgets and the classes in [NATIVE-WIDGETS.md](docs/NATIVE-WIDGETS.md). If a form has an `SGDS_Field`, also call `SGDS_ValidateForm` on submit, because ODC's `Form.Valid` does not include fields inside blocks.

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
- **Verified in Chromium with SGDS 3.34.0:** the button, tag and block classes match the real components pixel by pixel, in day and night colours, on OutSystems UI 3.1.1. The new classes and the slimmer blocks have not run in ODC yet.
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
