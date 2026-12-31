// Builds SGDS CSS for OutSystems Developer Cloud (ODC).
// Output in ./dist — plain, self-contained CSS (no relative @import),
// ready to paste into an ODC Theme / Block style sheet.
//
//   node build.mjs
//
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import postcss from "postcss";
import { writeCatalogue } from "./blocks/catalogue.mjs";

const require = createRequire(import.meta.url);
const PKG_DIR = path.resolve("node_modules/@govtechsg/sgds-web-component");
const PKG_VERSION = JSON.parse(fs.readFileSync(path.join(PKG_DIR, "package.json"), "utf8")).version;
const DIST = path.resolve("dist");
const TMP = path.resolve(".tmp");
fs.mkdirSync(DIST, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const banner = (name, extra = "") =>
  `/*! ${name} — built from @govtechsg/sgds-web-component@${PKG_VERSION} for OutSystems ODC${extra} */\n`;

// ---------------------------------------------------------------------------
// 1. Inline relative @import "./x.css" [layer(name)] recursively
// ---------------------------------------------------------------------------
function inline(file, seen = new Set()) {
  const abs = path.resolve(file);
  if (seen.has(abs)) return "";
  seen.add(abs);
  const dir = path.dirname(abs);
  return fs.readFileSync(abs, "utf8").replace(
    /@import\s+["'](\.[^"']+)["']\s*(layer\(([\w-]+)\))?\s*;/g,
    (_, rel, __, layer) => {
      const body = inline(path.join(dir, rel), seen);
      return layer ? `@layer ${layer} {\n${body}\n}` : body;
    }
  );
}

// Remove `@layer a { ... }` wrappers (keep their contents) and `@layer a, b;`
// statements. ODC concatenates many style sheets (OutSystems UI, theme,
// blocks); unlayered SGDS rules behave predictably there.
function unwrapLayers(css) {
  css = css.replace(/@layer\s+[\w\s,.-]+;/g, "");
  let out = "";
  let i = 0;
  const re = /@layer\s+[\w.-]+\s*\{/g;
  let m;
  while ((m = re.exec(css))) {
    out += css.slice(i, m.index);
    let depth = 1;
    let j = re.lastIndex;
    while (depth && j < css.length) {
      if (css[j] === "{") depth++;
      else if (css[j] === "}") depth--;
      j++;
    }
    out += unwrapLayers(css.slice(re.lastIndex, j - 1));
    i = re.lastIndex = j;
  }
  return out + css.slice(i);
}

const tidy = css => css.replace(/\n{3,}/g, "\n\n").trim() + "\n";

// ---------------------------------------------------------------------------
// 2. Tokens
// ---------------------------------------------------------------------------
const day = inline(path.join(PKG_DIR, "themes/day.css")); // root + responsive + deprecated + day
// night.css = @import root.css + `:root.sgds-night-theme {…}`; keep only its own block
const night = fs.readFileSync(path.join(PKG_DIR, "themes/night.css"), "utf8").replace(/@import[^;]+;/g, "");
const fonts = fs.readFileSync(path.resolve("src/fonts.css"), "utf8");
const tokens = tidy(fonts + "\n" + day + "\n/* Night theme: add class `sgds-night-theme` to <html> */\n" + night);

// Optional density / brand variants, each a tiny override file
const variants = {};
for (const f of ["density/compact.css", "density/spacious.css"]) variants[path.basename(f)] = f;
for (const f of fs.readdirSync(path.join(PKG_DIR, "themes/gt"))) variants[`brand-${f}`] = `gt/${f}`;

// ---------------------------------------------------------------------------
// 3. Grid + reboot + FOUC
// ---------------------------------------------------------------------------
const grid = tidy(fs.readFileSync(path.join(PKG_DIR, "css/grid.css"), "utf8"));
const reboot = tidy(fs.readFileSync(path.join(PKG_DIR, "css/reboot.css"), "utf8"));
const fouc = tidy(fs.readFileSync(path.join(PKG_DIR, "css/fouc.css"), "utf8"));

// ---------------------------------------------------------------------------
// 4. Utilities — Tailwind v4 normally only emits classes it finds in your
//    source code. ODC has no build step, so we pre-generate the full set:
//    every SGDS theme value × every matching utility, plus common layout
//    utilities, with responsive variants (sm/md/lg/xl/2-xl/3-xl).
// ---------------------------------------------------------------------------
const utilitySrc = fs.readFileSync(path.join(PKG_DIR, "css/utility.css"), "utf8");
const themeBlock = utilitySrc.slice(utilitySrc.indexOf("@theme"));
const keys = [...themeBlock.matchAll(/^\s*--([a-z0-9-]+)\s*:/gm)].map(m => m[1]).filter(k => k !== "spacing");

// namespace -> utility prefixes that read it
const NS = {
  "spacing": ["p","px","py","pt","pr","pb","pl","m","mx","my","mt","mr","mb","ml","gap","gap-x","gap-y"],
  "margin": ["m","mx","my","mt","mr","mb","ml"],
  "gap": ["gap","gap-x","gap-y"],
  "background-color": ["bg"],
  "text-color": ["text"],
  "border-color": ["border","border-t","border-r","border-b","border-l","outline"],
  "border-width": ["border","border-t","border-r","border-b","border-l","outline"],
  "font": ["font"],
  "font-weight": ["font"],
  "text": ["text"],
  "tracking": ["tracking"],
  "leading": ["leading"],
  "radius": ["rounded","rounded-t","rounded-r","rounded-b","rounded-l"],
  "shadow": ["shadow"],
  "opacity": ["opacity"],
  "z": ["z"],
  "width": ["w","min-w","max-w"],
  "max-width": ["max-w"],
  "height": ["h","min-h","max-h"],
  "max-height": ["max-h"],
  "breakpoint": [],
};
const nsNames = Object.keys(NS).sort((a, b) => b.length - a.length);
const themed = new Set();
for (const key of keys) {
  const ns = nsNames.find(n => key.startsWith(n + "-"));
  if (!ns) continue;
  const value = key.slice(ns.length + 1);
  for (const p of NS[ns]) themed.add(`${p}-${value}`);
}
// numeric spacing scale (--spacing: 4px) for the most common steps
for (const n of [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16])
  for (const p of NS.spacing) themed.add(`${p}-${n}`);

const STATIC = `
block inline-block inline flex inline-flex grid inline-grid contents hidden table table-row table-cell flow-root
flex-row flex-row-reverse flex-col flex-col-reverse flex-wrap flex-nowrap flex-wrap-reverse
flex-1 flex-auto flex-initial flex-none grow grow-0 shrink shrink-0 basis-full basis-auto basis-1/2 basis-1/3 basis-2/3 basis-1/4 basis-3/4
items-start items-end items-center items-baseline items-stretch
justify-start justify-end justify-center justify-between justify-around justify-evenly justify-stretch
content-start content-end content-center content-between content-around content-evenly
self-auto self-start self-end self-center self-stretch self-baseline
justify-items-start justify-items-end justify-items-center justify-items-stretch
justify-self-auto justify-self-start justify-self-end justify-self-center justify-self-stretch
place-content-center place-items-center place-self-center
order-first order-last order-none order-1 order-2 order-3 order-4 order-5
grid-cols-1 grid-cols-2 grid-cols-3 grid-cols-4 grid-cols-5 grid-cols-6 grid-cols-8 grid-cols-12 grid-cols-none
grid-rows-1 grid-rows-2 grid-rows-3 grid-rows-4 grid-rows-5 grid-rows-6 grid-rows-none
col-span-1 col-span-2 col-span-3 col-span-4 col-span-5 col-span-6 col-span-7 col-span-8 col-span-9 col-span-10 col-span-11 col-span-12 col-span-full col-auto
row-span-1 row-span-2 row-span-3 row-span-4 row-span-full row-auto
grid-flow-row grid-flow-col grid-flow-dense
static fixed absolute relative sticky inset-0 top-0 right-0 bottom-0 left-0
w-full w-auto w-screen w-fit w-min w-max w-1/2 w-1/3 w-2/3 w-1/4 w-3/4 h-full h-auto h-screen h-fit min-w-0 min-h-0 min-h-screen max-w-full max-w-none size-full
overflow-auto overflow-hidden overflow-visible overflow-scroll overflow-x-auto overflow-y-auto overflow-x-hidden overflow-y-hidden
text-left text-center text-right text-justify text-start text-end
uppercase lowercase capitalize normal-case italic not-italic underline no-underline line-through
truncate text-ellipsis text-clip whitespace-normal whitespace-nowrap whitespace-pre whitespace-pre-line whitespace-pre-wrap break-normal break-words break-all
line-clamp-1 line-clamp-2 line-clamp-3 line-clamp-4 line-clamp-none
align-baseline align-top align-middle align-bottom
list-none list-disc list-decimal list-inside list-outside
border border-0 border-solid border-dashed border-dotted border-none border-t border-r border-b border-l border-x border-y
rounded-none rounded-full
shadow-none
object-contain object-cover object-fill object-none object-center
cursor-pointer cursor-default cursor-not-allowed pointer-events-none pointer-events-auto select-none select-text select-all
visible invisible collapse sr-only not-sr-only
aspect-auto aspect-square aspect-video
float-left float-right float-none clear-both
box-border box-content isolate isolation-auto
transition transition-none transition-colors transition-opacity transition-transform
`.split(/\s+/).filter(Boolean);

const RESPONSIVE = ["sm", "md", "lg", "xl", "2-xl", "3-xl"];
const STATE = ["hover", "focus-visible"];
const THEME_COLOUR = /^(bg|text|border|outline)-(?!\d)/; // semantic colour utilities
// Core: every utility + responsive layout keywords + hover/focus colours.
// Responsive add-on: sm:/md:/… variants of spacing & sizing utilities
// (typography/colour tokens are already responsive, so they get none).
const isSpacing = c => /^(m[xytrbl]?|p[xytrbl]?|gap(-[xy])?|w|h|min-[wh]|max-[wh])-/.test(c);
const core = new Set();
const responsive = new Set();
for (const c of [...themed, ...STATIC]) {
  core.add(c);
  if (STATIC.includes(c)) for (const bp of RESPONSIVE) core.add(`${bp}:${c}`);
  else if (isSpacing(c)) for (const bp of RESPONSIVE) responsive.add(`${bp}:${c}`);
  if (THEME_COLOUR.test(c) && !STATIC.includes(c)) for (const s of STATE) core.add(`${s}:${c}`);
}

const componentJs = fs.readFileSync(path.join(PKG_DIR, "index.umd.min.js"), "utf8");
const componentVars = new Set([...componentJs.matchAll(/var\((--sgds-[\w-]+)/g)].map(m => m[1]));
const tokenNames = new Set([...tokens.matchAll(/(--sgds-[\w-]+)\s*:/g)].map(m => m[1]));

// Locate the Tailwind CLI through its package.json "bin" entry rather than a
// hard-coded dist path, so a CLI update that moves the file still works.
const cliPkgPath = require.resolve("@tailwindcss/cli/package.json");
const cliPkg = JSON.parse(fs.readFileSync(cliPkgPath, "utf8"));
const cliBin = typeof cliPkg.bin === "string" ? cliPkg.bin : Object.values(cliPkg.bin)[0];
const TAILWIND_CLI = path.resolve(path.dirname(cliPkgPath), cliBin);

// The safelist is inserted right after this line of the package's utility.css.
// If an SGDS update changes it, stop rather than build the wrong class set.
const LAYER_LINE = /^@layer theme, utilities;/m;
if (!LAYER_LINE.test(utilitySrc))
  throw new Error("css/utility.css no longer starts with `@layer theme, utilities;` — update compile() in build.mjs for this SGDS version");

function compile(name, set) {
  const list = [...set].map(c => `sgds:${c}`);
  fs.writeFileSync(path.join(TMP, `${name}.html`), `<div class="${list.join(" ")}"></div>\n`);
  // Tailwind entry: package utility.css (its @import "tailwindcss/…" resolve
  // from node_modules) + our safelist as the only source.
  const entry = path.join(TMP, `${name}.entry.css`);
  fs.writeFileSync(entry, utilitySrc.replace(LAYER_LINE, `@layer theme, utilities;\n@source not "../";\n@source "./${name}.html";`));
  const out = path.join(TMP, `${name}.out.css`);
  execFileSync(process.execPath, [TAILWIND_CLI, "-i", entry, "-o", out, "--minify"], { stdio: "inherit" });
  let css = unwrapLayers(fs.readFileSync(out, "utf8"));
  // With prefix(sgds), Tailwind names some theme variables exactly like SGDS
  // tokens, e.g. `--sgds-border-width-1: var(--sgds-border-width-1)`. Upstream
  // hides this behind @layer; unlayered it would be a cycle that wipes the
  // token. Drop these self-references — the token itself supplies the value.
  css = css.replace(/(--[\w-]+):\s*var\(\1\)\s*;?/g, "").replace(/;}/g, "}");
  // Some Tailwind variables (e.g. --sgds-text-color-subtle) are also read by
  // the web components' shadow CSS, where upstream leaves them undefined.
  // Rename them so loading utilities never changes how components look.
  for (const name of new Set([...css.matchAll(/(--sgds-[\w-]+)\s*:/g)].map(m => m[1]))) {
    if (componentVars.has(name)) css = css.replace(new RegExp(name + "(?![\\w-])", "g"), name.replace("--sgds-", "--sgds-u-"));
  }
  // Checked after the rename, so only clashes the rename did not fix count.
  const clash = [...new Set([...css.matchAll(/(--sgds-[\w-]+)\s*:/g)].map(m => m[1]))].filter(n => tokenNames.has(n));
  if (clash.length) throw new Error(`Utility CSS overrides SGDS tokens: ${clash.join(", ")}`);
  return { css: tidy(css), list };
}
const utilCore = compile("core", core);
const utilResp = compile("responsive", responsive);
const classList = [...utilCore.list, ...utilResp.list];

// ---------------------------------------------------------------------------
// 5. Write files
// ---------------------------------------------------------------------------
const files = {
  "sgds-tokens.css": banner("SGDS design tokens (day + night)") + tokens,
  "sgds-grid.css": banner("SGDS grid") + grid,
  "sgds-utilities.css": banner("SGDS utility classes", " — use as `sgds:<utility>`") + utilCore.css,
  "sgds-utilities-responsive.css": banner("SGDS responsive spacing/sizing utilities (OPTIONAL add-on)", " — e.g. `sgds:md:p-lg`") + utilResp.css,
  "sgds-fouc.css": banner("SGDS hide-until-defined (prevents flash of unstyled web components)") + fouc,
  "sgds-reboot.css": banner("SGDS reboot (OPTIONAL — may restyle OutSystems UI; kept in @layer base so OSUI wins)") + `@layer base {\n${reboot}}\n`,
};
// SGDS look for ODC's own widgets (native/sgds-native.css explains the two steps)
const NATIVE_PREFIX = ":root:root:root";
const iconUrl = name => {
  const js = fs.readFileSync(path.join(PKG_DIR, "components/Icon/icons", `${name}.js`), "utf8");
  const svg = js.match(/<svg[\s\S]*<\/svg>/)[0].replace(/\s+/g, " ").replace(/> </g, "><").replace(/currentColor/g, "black");
  return `url('data:image/svg+xml,${svg.replace(/#/g, "%23")}')`;
};
const native = postcss.parse(
  fs.readFileSync(path.resolve("native/sgds-native.css"), "utf8").replace(/url\("sgds-icon:([\w-]+)"\)/g, (_, name) => iconUrl(name))
);
// A Button may carry only sgds-btn-* classes, without ODC's own "btn".
const ANY_BUTTON = ':is(.btn, [class*="sgds-btn-"])';
native.walkRules(rule => {
  rule.selectors = rule.selectors.map(s => s.replace(/\.btn(?![\w-])/g, ANY_BUTTON));
  rule.selectors = rule.selectors.map(s => (s === ":root" ? NATIVE_PREFIX : s.startsWith("html ") ? s : `${NATIVE_PREFIX} ${s}`));
});
const usedTokens = [...native.toString().matchAll(/var\((--sgds-[\w-]+)/g)].map(m => m[1]);
const missing = [...new Set(usedTokens)].filter(t => !tokenNames.has(t) && !native.toString().includes(`${t}:`));
if (missing.length) throw new Error("native/sgds-native.css uses unknown SGDS tokens: " + missing.join(", "));
files["sgds-native.css"] = banner("SGDS look for ODC's own widgets") + native.toString();

files["sgds-odc.css"] =
  banner("SGDS all-in-one: tokens + grid + utilities + fouc + page layout + native widgets") +
  [files["sgds-tokens.css"], files["sgds-grid.css"], files["sgds-utilities.css"], files["sgds-fouc.css"], fs.readFileSync(path.resolve("layout/sgds-layout.css"), "utf8"), files["sgds-native.css"]].join("\n");

for (const [name, rel] of Object.entries(variants)) {
  const css = fs.readFileSync(path.join(PKG_DIR, "themes", rel), "utf8");
  files[`variants/${name}`] = banner(`SGDS ${name.replace(".css", "")} variant (load after tokens)`) + tidy(css);
}

fs.rmSync(DIST, { recursive: true, force: true });
for (const [name, css] of Object.entries(files)) {
  const out = path.join(DIST, name);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, css);
}
// Web components JS (needed only if you use <sgds-*> elements, not for CSS)
fs.copyFileSync(path.join(PKG_DIR, "index.umd.min.js"), path.join(DIST, "sgds-web-components.umd.min.js"));
// Our helpers in one file, so ODC needs only two scripts. Order matters:
// blocks use the link handling in layout.
fs.writeFileSync(
  path.join(DIST, "sgds-odc.js"),
  ["layout/sgds-layout.js", "forms/sgds-forms.js", "blocks/sgds-blocks.js"].map(f => fs.readFileSync(path.resolve(f), "utf8").trim()).join("\n\n") + "\n"
);
fs.copyFileSync(path.join(PKG_DIR, "LICENSE.txt"), path.join(DIST, "SGDS-LICENSE.txt"));
fs.writeFileSync(path.join(DIST, "utility-class-list.txt"), classList.join("\n") + "\n");

const blockCount = writeCatalogue(DIST, PKG_VERSION);

for (const f of fs.readdirSync(DIST, { recursive: true })) {
  const p = path.join(DIST, f);
  if (fs.statSync(p).isFile()) console.log(`${(fs.statSync(p).size / 1024).toFixed(1).padStart(8)} KB  dist/${f}`);
}
console.log(`\n${classList.length} utility candidates and ${blockCount} block specs generated`);
