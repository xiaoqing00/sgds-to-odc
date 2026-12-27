// Writes the block specs that ODC Studio (or Mentor) is built from:
//   dist/block-specs.json  — for tools
//   blocks/CATALOGUE.md    — for people
// The parameters come from sgds-blocks.js itself, so the two cannot drift.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const T = (name, desc, def = "") => ({ name, type: "Text", default: def, description: desc });
const B = (name, desc, def = false) => ({ name, type: "Boolean", default: def, description: desc });
const N = (name, desc, def = 0) => ({ name, type: "Decimal", default: def, description: desc });
const L = (name, structure, desc) => ({ name, type: `${structure} List`, default: "", description: desc });

export const STRUCTURES = [
  { name: "SGDS_Item", description: "One entry in any list: menu item, option, step, tab, link", attributes: [
    ["Label", "Text"], ["Value", "Text"], ["Url", "Text"], ["Icon", "Text"], ["Group", "Text"], ["Description", "Text"], ["ImageUrl", "Text"], ["Tone", "Text"], ["IsDisabled", "Boolean"], ["IsNewTab", "Boolean"]] },
  { name: "SGDS_Column", description: "One table column. Type is text, badge, link or button. ToneKey and UrlKey name the row attribute that holds the badge colour or button variant, and the link address. Icon is the icon in a button. Badge texts separated by ; become several badges; IsSolid = solid instead of light badges. A button column shows the text in Key; a row with no text has no button, and a button without an address fires OnCellAction", attributes: [
    ["Key", "Text"], ["Label", "Text"], ["Type", "Text"], ["Align", "Text"], ["Width", "Text"], ["ToneKey", "Text"], ["UrlKey", "Text"], ["IsSortable", "Boolean"], ["Icon", "Text"], ["IsSolid", "Boolean"]] },
  { name: "SGDS_MenuItem", description: "Main navigation entry. Items with the same Group become one dropdown", attributes: [["Label", "Text"], ["Url", "Text"], ["Group", "Text"]] },
  { name: "SGDS_FooterLink", description: "Footer link, grouped by Column", attributes: [["Column", "Text"], ["Label", "Text"], ["Url", "Text"]] },
  { name: "SGDS_File", description: "Chosen file; read OnFilesChange with JSONDeserialize to a list of this", attributes: [["Name", "Text"], ["ContentType", "Text"], ["Size", "Decimal"], ["Base64", "Text"]] }
];

const FIELD = {
  name: "SGDS_Field",
  summary: "Every form control. Type is text, email, password, tel, url, number, textarea, select, combobox, radio, checkboxgroup, checkbox, switch, date, daterange, quantity, otp or file.",
  inputs: [
    T("Type", "Which control to show", "text"), T("Label", "Field label"), T("Value", "Current value. See the value formats above"), T("HintText", "Help under the label"), T("Placeholder", "Placeholder for text fields and selects"),
    L("Options", "SGDS_Item", "Label and Value, for select, combobox, radio and checkboxgroup"),
    B("IsRequired", "An answer is needed"), B("IsDisabled", "Disable the field"), B("IsReadOnly", "Text fields and quantity: show but do not allow edits"), B("IsMultiple", "Combobox and file: allow more than one"),
    T("Min", "Lowest number, or earliest date as yyyy-mm-dd"), T("Max", "Highest number, or latest date as yyyy-mm-dd"), N("Step", "Step for number and quantity"),
    N("MinLength", "Fewest characters"), N("MaxLength", "Most characters; for otp, the number of digits"), N("Rows", "Textarea height in lines"),
    T("Pattern", "Regular expression the whole value must match"), T("PatternMessage", "Message when Pattern does not match"), T("RequiredMessage", "Message when the field is empty"),
    T("ErrorMessage", "Error from the server. Shows until the user edits the field"), T("Accept", "File types, for example .pdf,.docx"), N("MaxFileMB", "Largest file in MB"),
    T("Autocomplete", "Browser autofill hint, for example email"), T("Size", "lg or md", "lg")
  ],
  events: [
    { name: "OnChange", input: "Value", description: "The new value" },
    { name: "OnBlur", input: "", description: "The user left the field" },
    { name: "OnFilesChange", input: "FilesJSON", description: "Chosen files; JSONDeserialize to an SGDS_File List" }
  ],
  placeholders: []
};

const PROFILE = [T("ProfileName", "Signed-in person, shown at the right of the header. Empty = no profile menu"), T("ProfileText", "Second line, for example role or division"), L("ProfileItems", "SGDS_Item", "Profile menu: Label and Url. Without Url, OnProfileSelect fires")];
const ON_PROFILE = { name: "OnProfileSelect", input: "Value", description: "Value (or Label) of a profile item without a Url" };

const LAYOUT = {
  name: "SGDS_Layout",
  summary: "Page frame: skip link, masthead, main navigation, page areas and footer.",
  inputs: [
    T("AppName", "Service name, shown when there is no logo"), T("HomeUrl", "Address of the logo link", "./"), T("LogoUrl", "Logo picture"), T("LogoAlt", "Logo text for screen readers"),
    L("MenuItems", "SGDS_MenuItem", "Main navigation"), T("ActiveItem", "Label or Url of this page"), T("ActionLabel", "Button at the right, for example Log in"), T("ActionUrl", "Button address. Empty = OnActionClick fires"), T("ActionVariant", "primary or outline", "primary"),
    ...PROFILE,
    B("Fluid", "Header uses the full width"), T("FooterTitle", "Footer title"), T("FooterDescription", "Footer text"), L("FooterLinks", "SGDS_FooterLink", "Footer link columns"),
    T("ContactUrl", "Contact link", "#"), T("FeedbackUrl", "Feedback link", "#"), T("PrivacyUrl", "Privacy statement link", "#"), T("TermsUrl", "Terms of use link", "#"), T("FaqUrl", "Optional FAQ link"), T("SitemapUrl", "Optional sitemap link"), T("CopyrightLiner", "Copyright owner", "Government of Singapore")
  ],
  events: [{ name: "OnActionClick", input: "", description: "The header button was clicked and ActionUrl is empty" }, ON_PROFILE],
  placeholders: ["Breadcrumbs", "Title", "Actions", "MainContent"]
};

// The same page frame for internal tools, in the SGDS "With sidebar" layout.
const without = names => LAYOUT.inputs.filter(p => !names.includes(p.name));
const SIDEBAR_LAYOUT = {
  name: "SGDS_SidebarLayout",
  summary: "Page frame with a side menu, for internal tools and dashboards: skip link, masthead, main navigation, side menu, page content and light footer. The page content scrolls on its own. On small screens a button opens the side menu.",
  inputs: [
    L("SidebarItems", "SGDS_Item", "Side menu: Label, Icon, Url and Value (unique name). Items with the same Group sit under one heading. Description = badge text, for example 3; Tone = badge variant"),
    T("ActiveSidebarItem", "Value of this page"), T("SidebarLabel", "Name of the side menu for screen readers", "Sidebar navigation"), T("MenuLabel", "Text on the button that opens the side menu on small screens", "Menu"),
    ...without(["Fluid"]), B("IsFooterHidden", "Leave the footer out")
  ],
  events: [{ name: "OnSidebarSelect", input: "Value", description: "Value of the chosen side menu item" }, ...LAYOUT.events],
  placeholders: ["MainContent"]
};

const isList = p => p.type.endsWith(" List");
const jsParam = p => (isList(p) ? `${p.name}JSON` : p.name);
const serializeNode = p => `Serialize${p.name}`;
const jsInputs = (inputs, ids) => [...ids.map(([name, value]) => ({ name, type: "Text", value })), ...inputs.map(p => ({ name: jsParam(p), type: isList(p) ? "Text" : p.type, value: isList(p) ? `${serializeNode(p)}.JSON` : p.name }))];
// ODC has no JSONSerialize() expression, so every list goes through a JSON Serialize node first.
const serializeNodes = inputs => inputs.filter(isList).map(p => ({ name: serializeNode(p), input: p.name, output: `${serializeNode(p)}.JSON` }));
const configLines = inputs => inputs.map(p => `  ${p.name}: $parameters.${jsParam(p)}`).join(",\n");
const trigger = e => `Trigger${e.name.replace(/^On/, "")}`;
const call = e => `function (${e.input ? "value" : ""}) { $actions.${trigger(e)}(${e.input ? "value" : ""}); }`;

// Studio renames an action input that shares its name with a block input (Value became Value2).
const actionInput = e => (e.input ? `New${e.input}` : "");

function finish(b) {
  const clash = b.events.map(actionInput).find(n => n && b.inputs.some(p => p.name === n));
  if (clash) throw new Error(`${b.name}: action input ${clash} has the same name as a block input`);
  return { ...b, serializeNodes: serializeNodes(b.inputs), clientActions: b.events.map(e => ({ name: trigger(e), input: actionInput(e), does: e.input ? `Trigger Event ${e.name} with ${e.input} = ${actionInput(e)}` : `Trigger Event ${e.name}` })), lifecycle: { OnReady: "Render", OnParametersChanged: "Render", OnDestroy: "Destroy" } };
}
const root = (children = []) => ({ widget: "Container", name: "Root", children });

function fieldSpec() {
  const map = { OnChange: "onChange", OnBlur: "onBlur", OnFilesChange: "onFiles" };
  return finish({ ...FIELD, category: "Forms", tree: root(), jsInputs: jsInputs(FIELD.inputs, [["RootId", "Root.Id"]]),
    renderJs: `SGDSForms.render($parameters.RootId, {\n${configLines(FIELD.inputs)}\n}, {\n${FIELD.events.map(e => `  ${map[e.name]}: ${call(e)}`).join(",\n")}\n});`,
    destroyJs: "SGDSForms.destroy($parameters.RootId);" });
}

const box = (name, cls, children = [], attributes) => ({ widget: "Container", name, class: cls, attributes, children });
const ph = name => ({ widget: "Placeholder", name });
const HEADER = ["AppName", "HomeUrl", "LogoUrl", "LogoAlt", "MenuItems", "ActiveItem", "ActionLabel", "ActionUrl", "ActionVariant", "ProfileName", "ProfileText", "ProfileItems"];
const FOOTER = { Title: "FooterTitle", Description: "FooterDescription", Links: "FooterLinksJSON", ContactUrl: "ContactUrl", FeedbackUrl: "FeedbackUrl", FaqUrl: "FaqUrl", SitemapUrl: "SitemapUrl", PrivacyUrl: "PrivacyUrl", TermsUrl: "TermsUrl", CopyrightLiner: "CopyrightLiner" };
const headerJs = fluid => `SGDSLayout.renderHeader($parameters.HeaderId, {\n${HEADER.map(n => `  ${n}: $parameters.${["MenuItems", "ProfileItems"].includes(n) ? `${n}JSON` : n}`).join(",\n")},\n  Fluid: ${fluid},\n  onAction: function () { $actions.TriggerActionClick(); },\n  onProfile: ${call(ON_PROFILE)}\n});`;
const footerJs = sidebar => `SGDSLayout.renderFooter($parameters.FooterId, {\n${Object.entries(FOOTER).map(([k, v]) => `  ${k}: $parameters.${v}`).join(",\n")}${sidebar ? ",\n  IsSidebar: true,\n  IsHidden: $parameters.IsFooterHidden" : ""}\n});`;
const skipJs = "SGDSLayout.renderSkipLink($parameters.SkipHostId, $parameters.MainId);";

function layoutSpec() {
  return finish({ ...LAYOUT, category: "Layout",
    tree: box("Root", "sgds-layout", [
      { widget: "Container", name: "SkipHost", class: "", children: [] },
      box("HeaderHost", "sgds-layout__header", [], { role: "banner" }),
      box("MainArea", "sgds-layout__main", [box("", "sgds-container", [
        box("", "sgds-layout__breadcrumbs", [ph("Breadcrumbs")]),
        box("", "sgds-layout__title-row", [box("", "sgds-layout__title", [ph("Title")]), box("", "sgds-layout__actions", [ph("Actions")])]),
        ph("MainContent")])], { role: "main" }),
      box("FooterHost", "sgds-layout__footer", [], { role: "contentinfo" })]),
    jsInputs: jsInputs(LAYOUT.inputs, [["SkipHostId", "SkipHost.Id"], ["HeaderId", "HeaderHost.Id"], ["MainId", "MainArea.Id"], ["FooterId", "FooterHost.Id"]]),
    renderJs: `${skipJs}\n${headerJs("$parameters.Fluid")}\n${footerJs(false)}`,
    destroyJs: "" });
}

// Containers and classes as in the SGDS "With sidebar" layout; all classes are SGDS utilities.
function sidebarLayoutSpec() {
  return finish({ ...SIDEBAR_LAYOUT, category: "Layout",
    tree: box("Root", "sgds:h-screen sgds:flex sgds:flex-col sgds:overflow-hidden", [
      { widget: "Container", name: "SkipHost", class: "", children: [] },
      box("TopBar", "sgds:flex-none", [
        box("HeaderHost", "", [], { role: "banner" }),
        box("MenuButtonHost", "sgds:md:hidden sgds:border-b sgds:border-default sgds:px-component-sm sgds:py-component-xs")]),
      box("Body", "sgds:relative sgds:flex sgds:flex-row sgds:flex-1 sgds:overflow-hidden", [
        box("SidebarHost", "sgds:flex-none sgds:h-full"),
        box("Page", "sgds:flex sgds:flex-col sgds:flex-1 sgds:min-w-0 sgds:overflow-y-auto", [
          box("MainArea", "sgds-container-sidebar sgds:py-layout-md sgds:flex-1", [ph("MainContent")], { role: "main" }),
          box("FooterHost", "", [], { role: "contentinfo" })])])]),
    jsInputs: jsInputs(SIDEBAR_LAYOUT.inputs, [["SkipHostId", "SkipHost.Id"], ["HeaderId", "HeaderHost.Id"], ["MenuButtonHostId", "MenuButtonHost.Id"], ["SidebarHostId", "SidebarHost.Id"], ["MainId", "MainArea.Id"], ["FooterId", "FooterHost.Id"]]),
    renderJs: `${skipJs}\n${headerJs("true")}\nSGDSLayout.renderSidebar($parameters.SidebarHostId, $parameters.MenuButtonHostId, {\n  Items: $parameters.SidebarItemsJSON,\n  ActiveItem: $parameters.ActiveSidebarItem,\n  AriaLabel: $parameters.SidebarLabel,\n  MenuLabel: $parameters.MenuLabel,\n  onSelect: ${call(SIDEBAR_LAYOUT.events[0])}\n});\n${footerJs(true)}`,
    destroyJs: "SGDSBlocks.destroy($parameters.SidebarHostId);" });
}

const CATEGORY = { Actions: ["button", "iconbutton", "link", "dropdown", "overflowmenu"], Display: ["icon", "badge", "statusdot", "avatar", "avatargroup", "divider", "descriptionlist", "iconlist", "table", "datatable"],
  Feedback: ["alert", "systembanner", "spinner", "progressbar", "skeleton", "tooltip"], Navigation: ["breadcrumb", "pagination", "stepper", "sidenav", "sidebar", "subnav", "tableofcontents", "tabs"], Content: ["card", "modal", "drawer", "accordion", "accordionitem"] };

function blockSpec(type, s, category) {
  const inputs = s.params.map(([name, t, def, description]) => ({ name, type: t, default: def, description }));
  const events = Object.entries(s.events || {}).map(([name, e]) => ({ name: `On${name}`, input: e.value ? "Value" : "", description: e.desc || "" }));
  const slots = Object.entries(s.slots || {});
  const tree = root(slots.map(([slot, name]) => ({ widget: "Container", name: `${name}Slot`, attributes: slot ? { slot } : undefined, children: [{ widget: "Placeholder", name }] })));
  return finish({ name: s.block, category, summary: s.summary, inputs, events, placeholders: slots.map(x => x[1]), tree, jsInputs: jsInputs(inputs, [["RootId", "Root.Id"]]),
    renderJs: `SGDSBlocks.render($parameters.RootId, "${type}", {\n${configLines(inputs)}\n}${events.length ? `, {\n${events.map(e => `  ${e.name.slice(2)}: ${call(e)}`).join(",\n")}\n}` : ""});`,
    destroyJs: "SGDSBlocks.destroy($parameters.RootId);" });
}

const ACTIONS = [
  { name: "SGDS_ValidateForm", description: "Checks every SGDS_Field inside a Container, shows the messages and moves focus to the first problem. ODC's Form.Valid does not include fields inside blocks, so call this when the user submits.", inputs: [["ContainerId", "Text", "Id of the Container or Form around the fields. Empty = whole page"]], outputs: [["IsValid", "Boolean"], ["ErrorCount", "Integer"], ["FirstError", "Text"]], js: "var r = SGDSForms.validate($parameters.ContainerId);\n$parameters.IsValid = r.IsValid;\n$parameters.ErrorCount = r.ErrorCount;\n$parameters.FirstError = r.FirstError;" },
  { name: "SGDS_ResetForm", description: "Puts every SGDS_Field inside a Container back to its first value.", inputs: [["ContainerId", "Text", "Id of the Container or Form"]], outputs: [], js: "SGDSForms.reset($parameters.ContainerId);" },
  { name: "SGDS_ShowToast", description: "Shows a short message that disappears by itself.", inputs: [["Title", "Text", "Heading"], ["Message", "Text", "Text"], ["Variant", "Text", "info, success, danger, warning or neutral"], ["Seconds", "Decimal", "Default 5. 0 = stays until closed"], ["Position", "Text", "top-end, top-center, bottom-start, bottom-center or bottom-end"]], outputs: [], js: "SGDSBlocks.toast({\n  Title: $parameters.Title,\n  Message: $parameters.Message,\n  Variant: $parameters.Variant,\n  Seconds: $parameters.Seconds,\n  Position: $parameters.Position\n});" },
  { name: "SGDS_SetNightMode", description: "Turns night colours on or off and remembers the choice in this browser.", inputs: [["IsNight", "Boolean", "True = night"]], outputs: [], js: "SGDSLayout.setNightMode($parameters.IsNight);" }
];

export function writeCatalogue(dist, version) {
  const window = { SGDSLayout: {} };
  vm.runInNewContext(fs.readFileSync(path.resolve("blocks/sgds-blocks.js"), "utf8"), { window });
  const SPEC = window.SGDSBlocks.spec;
  const listed = Object.values(CATEGORY).flat();
  const missing = Object.keys(SPEC).filter(k => !listed.includes(k));
  if (missing.length) throw new Error(`Add to CATEGORY in blocks/catalogue.mjs: ${missing.join(", ")}`);
  const blocks = [layoutSpec(), sidebarLayoutSpec(), fieldSpec(), ...Object.entries(CATEGORY).flatMap(([cat, keys]) => keys.map(k => blockSpec(k, SPEC[k], cat)))];

  fs.writeFileSync(path.join(dist, "block-specs.json"), JSON.stringify({
    sgdsVersion: version, theme: ["sgds-odc.css"], scripts: ["sgds-web-components.umd.min.js", "sgds-odc.js"],
    rules: ["Every block, structure, client action and the theme is Public", "Every block lists both scripts as Required Scripts, in this order", "Render runs one JSON Serialize node per entry in serializeNodes (JSONSerialize() is not available in expressions), then one JavaScript node with jsInputs as its inputs and renderJs as its code", "Destroy is one JavaScript node with destroyJs as its code and RootId = Root.Id as its input; SGDS_SidebarLayout uses SidebarHostId = SidebarHost.Id instead", "All event inputs are Text"],
    structures: STRUCTURES, clientActions: ACTIONS, blocks }, null, 1) + "\n");

  const code = js => "```js\n" + js + "\n```\n";
  const esc = s => String(s).replace(/\|/g, "\\|");
  const treeText = (n, d = 0) => "  ".repeat(d) + n.widget + (n.name ? ` ${n.name}` : "") + (n.class ? `  class="${n.class}"` : "") + Object.entries(n.attributes || {}).map(([k, v]) => `  ${k}="${v}"`).join("") + "\n" + (n.children || []).map(c => treeText(c, d + 1)).join("");
  let md = `# SGDS block catalogue for ODC\n\n_Generated by \`npm run build\` from SGDS ${version}. Do not edit by hand. The same content for tools is in \`dist/block-specs.json\`._\n\n`;
  md += `## How every block is built\n\n1. Create the block, set it to **Public**, and add both scripts under **Required Scripts** in this order: \`sgds-web-components\`, \`sgds-odc\`.\n2. Add the input parameters, events and placeholders listed for the block. None is mandatory.\n3. Build the widget tree. It uses only Containers and Placeholders. \`slot="…"\` is an attribute of the Container.\n4. For each event, add a client action \`Trigger…\` that only triggers that event. If the event has an input, name the action's input with \`New\` in front, for example \`NewValue\`, because Studio renames an input that matches a block input.\n5. Add a client action \`Render\` that ends in one JavaScript node. Its inputs are \`RootId = Root.Id\` and one per block parameter, with the same name. A list parameter becomes a Text input named \`…JSON\`. ODC expressions have no \`JSONSerialize()\`, so add a **JSON Serialize** node before the JavaScript node for each list, for example \`SerializeItems\` with \`Items\` as its data, and set the input to \`SerializeItems.JSON\`.\n6. Add a client action \`Destroy\` with one JavaScript node and the input \`RootId = Root.Id\` (\`SidebarHostId = SidebarHost.Id\` in SGDS_SidebarLayout).\n7. Call \`Render\` from **OnReady** and **OnParametersChanged**, and \`Destroy\` from **OnDestroy**.\n\nBlocks look empty in ODC Studio; the components appear when the app runs. Every event value is Text, so convert it with \`TextToInteger\`, \`TextToDate\` and so on.\n\n`;
  md += `### Value formats for SGDS_Field\n\n| Type | Value |\n|---|---|\n| text, email, password, tel, url, textarea, otp | the text |\n| number, quantity | digits, for example \`12.5\` |\n| select, combobox, radio | the option's Value |\n| combobox with IsMultiple, checkboxgroup | option Values separated by \`;\` (so a Value cannot contain \`;\`) |\n| checkbox, switch | \`true\` or \`false\` |\n| date | \`yyyy-mm-dd\` |\n| daterange | \`yyyy-mm-dd;yyyy-mm-dd\` |\n| file | use OnFilesChange |\n\n`;
  md += `### Links\n\nA Url can be a screen name (\`Requests\`), a full address, or \`#section\` for a place on this screen. Outside these blocks, ODC opens \`#section\` on the app's root address, so in your own links write the screen name too, for example \`Requests#section\`.\n\n`;
  md += `### Tables\n\nIn your screen, run a **JSON Serialize** node on the list, for example \`GetGrants.List\`, and pass its \`JSON\` output as \`RowsJSON\`. A column's Key is the attribute name in that JSON, with a dot for nested records, for example \`Grant.Name\`. If the node offers it, turn on the option to serialize default values; otherwise zeros and False show as blank cells.\n\n`;
  md += `## Structures\n\n` + STRUCTURES.map(s => `**${s.name}**: ${s.description}\n\n${s.attributes.map(([n, t]) => `\`${n}\` ${t}`).join(", ")}\n`).join("\n") + "\n";
  md += `## Client actions\n\n` + ACTIONS.map(a => `### ${a.name}\n\n${a.description}\n\nInputs: ${a.inputs.map(([n, t, d]) => `\`${n}\` ${t} (${d})`).join("; ")}\n${a.outputs.length ? `\nOutputs: ${a.outputs.map(([n, t]) => `\`${n}\` ${t}`).join(", ")}\n` : ""}\n${code(a.js)}`).join("\n") + "\n";
  md += `## Blocks\n\n` + blocks.map(b => `### ${b.name}\n\n${b.summary}\n\n| Input | Type | Default | Use |\n|---|---|---|---|\n${b.inputs.map(p => `| ${p.name} | ${p.type} | ${p.default === "" ? "" : `\`${p.default}\``} | ${esc(p.description)} |`).join("\n")}\n\n${b.events.length ? "Events: " + b.events.map(e => `\`${e.name}${e.input ? `(${e.input})` : ""}\`${e.description ? ` ${e.description}` : ""}`).join("; ") + "\n\n" : ""}\`\`\`text\n${treeText(b.tree)}\`\`\`\n\nRender:\n\n${code(b.renderJs)}${b.destroyJs ? `\nDestroy: \`${b.destroyJs}\`\n` : ""}`).join("\n");
  fs.writeFileSync(path.resolve("blocks/CATALOGUE.md"), md);
  return blocks.length;
}
