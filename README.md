# SGDS for OutSystems Developer Cloud (ODC)

This project builds a version of the [Singapore Government Design System](https://github.com/GovTechSG/sgds-web-component) (`@govtechsg/sgds-web-component`) that you can paste or import into an **ODC Library**. The output is plain CSS with no `@import` and no build step needed in ODC.

## What's in `dist/`

| File | Size | Use |
|---|---|---|
| **`sgds-odc.css`** | ~340 KB | **All-in-one bundle (recommended).** It contains the tokens, grid, utilities and FOUC fix listed below. |
| `sgds-tokens.css` | 51 KB | Design tokens (`--sgds-*`) for day and night themes, plus the Inter font |
| `sgds-grid.css` | 8 KB | `.sgds-container`, `.sgds-grid` and `.sgds-col-*` |
| `sgds-utilities.css` | 280 KB | Utility classes with the `sgds:` prefix, plus `hover:`/`focus-visible:` colour variants and responsive layout keywords |
| `sgds-utilities-responsive.css` | 330 KB | *Optional add-on* that adds responsive spacing and sizing, e.g. `sgds:md:p-lg` |
| `sgds-fouc.css` | 3 KB | Hides `<sgds-*>` elements until their JavaScript has loaded |
| `sgds-reboot.css` | 9 KB | *Optional.* SGDS base element styles. These can restyle OutSystems UI, so test before adding. |
| `variants/*.css` | <2 KB | Density (`compact`, `spacious`) and brand colours (`brand-blue` …) |
| `sgds-web-components.umd.min.js` | 796 KB | **Only needed if you want the `<sgds-*>` web components.** The CSS works without it. |
| `utility-class-list.txt` | — | Every utility class in the build |

## Set it up in ODC

### 1. Create the Library
1. In **ODC Studio**, create a new **Library**, e.g. `SGDS`.
2. Go to **Interface → UI Flows → Themes** and add a theme called `SGDS`. Keep **OutSystemsUI** as its base theme.
3. Open the theme's **Style Sheet** and paste the contents of `dist/sgds-odc.css`.
   - Optional: paste `dist/sgds-utilities-responsive.css` below it.
   - Optional: paste one file from `variants/` at the end.
4. *(Only if you'll use the web components.)* Go to **Interface → Scripts**, choose **Import Script**, select `dist/sgds-web-components.umd.min.js` and set it to **Public**.
5. Publish the library.

### 2. Use it in an App
1. In your app, choose **Manage Dependencies**, select the `SGDS` library, and tick the theme (and the script, if you imported it).
2. Set the app's theme to the SGDS theme. Either select it in the module's **Theme** property, or set your app theme's **Base Theme** to `SGDS` so your own overrides sit on top.
3. If you're using the web components, add the script to **Required Scripts** on your Layout block. Every screen will then load it.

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

**Web components.** Add an **HTML Element** widget, set **Tag** to `sgds-button`, then add attributes such as `variant = "primary"`. To handle `sgds-*` events, add a listener with JavaScript in `OnReady`.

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
- **Verified:** every `<sgds-*>` component renders the same with this bundle as with the upstream `themes/day.css`, compared across 741 shadow-DOM elements. `preview-day.png` and `preview-night.png` show a sample.
- **Page layout.** `layout/` holds an `SGDS_Layout` block with the standard masthead, main navigation and footer. See the build guide in that folder and open `layout/demo.html` to preview it.

## Rebuild / upgrade SGDS
```bash
npm install
npm install @govtechsg/sgds-web-component@^3
npm run build
```
Stay on major version 3 unless you have checked the new major's release notes: the build reads files from inside the package, and it stops with an error if their layout has changed.
