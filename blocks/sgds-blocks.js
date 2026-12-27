/*!
 * SGDS Blocks helper for OutSystems ODC
 * Renders SGDS components into a plain ODC Container, from block parameters.
 *
 * Two kinds of block:
 * - Data blocks (button, table, sidenav …): the component is created inside
 *   an empty Container.
 * - Content blocks (card, modal, tabs …): ODC Placeholders stay exactly where
 *   ODC put them. The component is drawn in the Container's shadow root and
 *   the placeholders are projected into it, so ODC's own rendering is never
 *   disturbed and no custom HTML tag is needed in ODC Studio.
 *
 * Requires sgds-web-components.umd.min.js and sgds-layout.js first.
 * Exposes: window.SGDSBlocks.{render, destroy, toast, spec}
 */
(function (global) {
  "use strict";

  var hosts = new Map(); // host element id -> state

  // ---- helpers ------------------------------------------------------------
  function text(v) { return v === undefined || v === null ? "" : String(v); }
  function truthy(v) { return v === true || /^true$/i.test(text(v)); }
  function num(v, fallback) { var n = parseFloat(v); return isNaN(n) ? fallback : n; }
  function parse(json) {
    if (Array.isArray(json)) return json;
    try { var v = JSON.parse(json || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function pick(o, name) {
    var v = o[name] !== undefined ? o[name] : o[name.charAt(0).toLowerCase() + name.slice(1)];
    return v === undefined || v === null ? "" : v;
  }
  // "User.Name" reads { User: { Name } }, the shape of a serialized aggregate.
  function path(o, key) {
    var v = key.split(".").reduce(function (x, k) { return x === undefined || x === null ? undefined : x[k]; }, o);
    return text(v);
  }
  function url(u) { return global.SGDSLayout.url(u); }
  // Pictures may also be inline data, which links may not.
  function image(u) { return /^(data:image\/|blob:)/i.test(text(u)) ? u : url(u); }

  // el("sgds-button", { size: "sm", disabled: true }, ["Save"])
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === undefined || v === null || v === false || v === "") return;
      n.setAttribute(k, v === true ? "" : v);
    });
    (children || []).forEach(function (c) { if (c) n.append(c); });
    return n;
  }
  function icon(name, slot, size) { return name ? el("sgds-icon", { name: name, slot: slot, size: size }) : null; }
  function link(item, label) {
    var href = pick(item, "Url");
    return el("a", { href: url(href) || url("#"), target: truthy(pick(item, "IsNewTab")) ? "_blank" : "", rel: truthy(pick(item, "IsNewTab")) ? "noopener" : "" }, [label || text(pick(item, "Label"))]);
  }
  function idOf(item) { return text(pick(item, "Value")) || text(pick(item, "Url")) || text(pick(item, "Label")); }
  function isActive(item, active) {
    return !!active && [pick(item, "Value"), pick(item, "Url"), pick(item, "Label")].indexOf(active) >= 0;
  }
  // [{Group:"A"},{Group:""}] -> [{name:"A", items:[…]}, {name:"", items:[…]}], order kept
  function grouped(items) {
    var out = [];
    items.forEach(function (it) {
      var g = text(pick(it, "Group"));
      var found = g && out.find(function (x) { return x.name === g; });
      if (found) found.items.push(it); else out.push({ name: g, items: [it] });
    });
    return out;
  }
  function menu(items) {
    return items.map(function (it) {
      var label = text(pick(it, "Label"));
      var n = el("sgds-dropdown-item", { arialabel: label, disabled: truthy(pick(it, "IsDisabled")) }, [pick(it, "Url") ? link(it) : label]);
      n.dataset.id = idOf(it);
      return n;
    });
  }

  // ---- parameter shorthand -------------------------------------------------
  // [name, ODC data type, default, description, component property (optional)]
  // A fifth value sets that property directly; others are used by children().
  function T(n, d, desc, prop) { return [n, "Text", d, desc, prop]; }
  function B(n, d, desc, prop) { return [n, "Boolean", d, desc, prop]; }
  function N(n, d, desc, prop) { return [n, "Decimal", d, desc, prop]; }
  function L(n, structure, desc) { return [n, structure + " List", "", desc]; }

  // A data table sends this event twice for one click: its own and the one
  // from the page buttons inside it.
  function pageMoved(e, n, s) {
    if (s.page === n.currentPage) return false;
    s.page = n.currentPage;
    return true;
  }

  var STATUS_ICON = { info: "info-circle-fill", success: "check-circle-fill", danger: "exclamation-circle-fill", warning: "exclamation-triangle-fill", neutral: "info-circle-fill" };
  var CARD_TAG = { basic: "sgds-card", image: "sgds-image-card", icon: "sgds-icon-card", thumbnail: "sgds-thumbnail-card" };

  // A button in a table cell, unless it is a link.
  function cellButton(e) { return e.target.closest("sgds-button[data-column]"); }
  var CELL_ACTION = {
    on: "click", inner: true, desc: "A button in a row was clicked: RowKey;Key of the column",
    when: function (e) { var b = cellButton(e); return !!b && !b.href; },
    value: function (e) { var b = cellButton(e); return b.closest("[data-id]").dataset.id + ";" + b.dataset.column; }
  };

  // ---- the components -------------------------------------------------------
  // tag:       element name, or a function of the config
  // params:    block input parameters (see above)
  // events:    { EventName: { on: dom event, value: function(event, element, state) } }
  // children:  function(config) -> nodes, rebuilt only when the config changes
  // slots:     { slotName: PlaceholderName } — makes it a content block
  var SPEC = {
    // Actions
    button: {
      block: "SGDS_Button", tag: "sgds-button", summary: "Button, or a link that looks like a button when Url is set.",
      params: [T("Label", "", "Button text"), T("Variant", "primary", "primary, outline, ghost or danger", "variant"), T("Tone", "brand", "brand, danger, fixed-light or neutral", "tone"),
        T("Size", "md", "xs, sm, md or lg", "size"), T("IconLeft", "", "SGDS icon name before the text"), T("IconRight", "", "SGDS icon name after the text"),
        T("Url", "", "Opens this address when set; otherwise Click fires"), B("IsNewTab", false, "Open Url in a new tab"),
        B("IsDisabled", false, "Disable the button", "disabled"), B("IsLoading", false, "Show a spinner", "loading"), B("IsFullWidth", false, "Fill the available width", "fullWidth"), T("AriaLabel", "", "Screen reader name, if different from Label", "ariaLabel")],
      setup: function (n, c) { n.href = c.Url ? url(c.Url) : undefined; n.target = truthy(c.IsNewTab) ? "_blank" : "_self"; },
      children: function (c) { return [icon(c.IconLeft, "leftIcon"), text(c.Label), icon(c.IconRight, "rightIcon")]; },
      events: { Click: { on: "click", when: function (e, n) { return !n.disabled && !n.loading; } } }
    },
    iconbutton: {
      block: "SGDS_IconButton", tag: "sgds-icon-button", summary: "Button that shows only an icon.",
      params: [T("Icon", "", "SGDS icon name", "name"), T("AriaLabel", "", "Required: what the button does, for screen readers", "ariaLabel"), T("Variant", "primary", "primary, outline, ghost or danger", "variant"),
        T("Tone", "brand", "brand, danger, fixed-light or neutral", "tone"), T("Size", "md", "xs, sm, md or lg", "size"), T("Url", "", "Opens this address when set"),
        B("IsDisabled", false, "Disable the button", "disabled"), B("IsLoading", false, "Show a spinner", "loading")],
      setup: function (n, c) { n.href = c.Url ? url(c.Url) : undefined; },
      events: { Click: { on: "click", when: function (e, n) { return !n.disabled && !n.loading; } } }
    },
    link: {
      block: "SGDS_Link", tag: "sgds-link", summary: "Text link.",
      params: [T("Label", "", "Link text"), T("Url", "", "Address, or a screen name"), B("IsNewTab", false, "Open in a new tab"), T("Size", "md", "xs, sm, md or lg", "size"),
        T("Tone", "primary", "primary, danger, neutral, fixed-light or fixed-dark", "tone"), T("IconRight", "", "SGDS icon name after the text"), B("IsDisabled", false, "Disable the link", "disabled")],
      children: function (c) { var a = link(c); if (c.IconRight) a.append(" ", icon(c.IconRight)); return [a]; }
    },
    dropdown: {
      block: "SGDS_Dropdown", tag: "sgds-dropdown", summary: "Button that opens a menu.",
      params: [T("Label", "", "Button text"), L("Items", "SGDS_Item", "Menu items. With Url they are links; otherwise Select fires"), T("Variant", "outline", "Button variant: primary, outline or ghost"), T("Size", "md", "Button size"), B("IsAlignedRight", false, "Line the menu up with the button's right edge", "menuAlignRight"), B("IsDisabled", false, "Disable the menu", "disabled")],
      children: function (c) { return [el("sgds-button", { slot: "toggler", variant: c.Variant, size: c.Size, disabled: truthy(c.IsDisabled) }, [text(c.Label), icon("chevron-down", "rightIcon")])].concat(menu(parse(c.Items))); },
      events: { Select: { on: "sgds-select", value: function (e) { return e.detail.item.dataset.id; }, desc: "Value of the chosen item" } }
    },
    overflowmenu: {
      block: "SGDS_OverflowMenu", tag: "sgds-overflow-menu", summary: "Three-dot menu for extra actions.",
      params: [L("Items", "SGDS_Item", "Menu items"), T("Size", "md", "sm or md", "size")],
      children: function (c) { return menu(parse(c.Items)); },
      events: { Select: { on: "sgds-select", value: function (e) { return e.detail.item.dataset.id; }, desc: "Value of the chosen item" } }
    },

    // Display
    icon: {
      block: "SGDS_Icon", tag: "sgds-icon", summary: "SGDS icon.",
      params: [T("Icon", "", "SGDS icon name", "name"), T("Size", "lg", "xs, sm, md, lg, xl, 2-xl or 3-xl", "size"), T("AriaLabel", "", "Meaning of the icon; leave empty if decorative", "ariaLabel")]
    },
    badge: {
      block: "SGDS_Badge", tag: "sgds-badge", summary: "Short status label.",
      params: [T("Label", "", "Badge text"), T("Variant", "primary", "primary, accent, success, danger, warning, cyan, purple, neutral or white", "variant"), B("IsOutlined", false, "Light, outlined style", "outlined"), T("Icon", "", "SGDS icon name"), B("IsDismissible", false, "Show a close button", "dismissible")],
      setup: function (n) { n.show = true; },
      children: function (c) { return [icon(c.Icon, "icon", "sm"), text(c.Label)]; },
      events: { Close: { on: "sgds-hide" } }
    },
    statusdot: {
      block: "SGDS_StatusDot", tag: "sgds-status-dot", summary: "Coloured dot. Always show a text label beside it.",
      params: [T("Tone", "accent", "danger, success, neutral, warning or accent", "tone"), T("Icon", "", "Icon to show instead of a dot; use a name ending in -fill", "iconName")]
    },
    avatar: {
      block: "SGDS_Avatar", tag: "sgds-avatar", summary: "Picture, initials or default icon for a person.",
      params: [T("Name", "", "Person's name: shown as a tooltip and used as the image text", "tooltipText"), T("Initials", "", "Up to 2 letters", "initials"), T("ImageUrl", "", "Picture address"), T("Size", "md", "2-xs, xs, sm, md or lg", "size"), T("Tone", "white", "blue, green, red, yellow, purple, cyan, white or black", "tone"), B("IsOutlined", false, "Add an outline", "outlined"), T("Url", "", "Opens this address when clicked")],
      setup: function (n, c) { n.variant = c.ImageUrl ? "image" : c.Initials ? "initials" : "default"; n.src = image(c.ImageUrl); n.alt = text(c.Name); },
      children: function (c) { return [c.Url ? el("a", { slot: "anchor", href: url(c.Url), "aria-label": c.Name || "Profile" }) : null]; }
    },
    avatargroup: {
      block: "SGDS_AvatarGroup", tag: "sgds-avatar-group", summary: "Overlapping avatars.",
      params: [L("Items", "SGDS_Item", "Label = name, Value = initials, ImageUrl = picture, Tone = colour"), B("IsOutlined", true, "Add an outline", "outlined")],
      children: function (c) {
        return parse(c.Items).map(function (it) {
          var src = pick(it, "ImageUrl"), ini = pick(it, "Value");
          return el("sgds-avatar", { variant: src ? "image" : ini ? "initials" : "default", src: image(src), alt: pick(it, "Label"), initials: ini, tone: pick(it, "Tone"), tooltiptext: pick(it, "Label") });
        });
      }
    },
    divider: {
      block: "SGDS_Divider", tag: "sgds-divider", summary: "Line between sections.",
      params: [T("Orientation", "horizontal", "horizontal or vertical", "orientation"), T("Thickness", "thin", "thin, thick or thicker", "thickness")]
    },
    descriptionlist: {
      block: "SGDS_DescriptionList", tag: "sgds-description-list-group", summary: "Labels with their values, for summaries.",
      params: [T("Title", "", "Heading"), T("Description", "", "Text under the heading"), L("Items", "SGDS_Item", "Label, and Description for the value. Url makes the value a link"), B("IsStacked", false, "Put the label above the value", "stacked"), B("IsBordered", false, "Add borders", "bordered")],
      children: function (c) {
        return [c.Title && el("span", { slot: "title" }, [c.Title]), c.Description && el("span", { slot: "description" }, [c.Description])].concat(parse(c.Items).map(function (it) {
          var v = text(pick(it, "Description"));
          return el("sgds-description-list", {}, [text(pick(it, "Label")), el("span", { slot: "data" }, [pick(it, "Url") ? link(it, v) : v])]);
        }));
      }
    },
    iconlist: {
      block: "SGDS_IconList", tag: "sgds-icon-list", summary: "List with an icon beside each line.",
      params: [L("Items", "SGDS_Item", "Label and Icon"), T("Size", "md", "sm, md or lg", "size")],
      children: function (c) {
        var size = { sm: "md", md: "lg", lg: "xl" }[c.Size] || "lg";
        return parse(c.Items).map(function (it) { return el("div", { role: "listitem" }, [icon(pick(it, "Icon") || "check-circle-fill", "", size), text(pick(it, "Label"))]); });
      }
    },
    table: {
      block: "SGDS_Table", tag: "sgds-table", summary: "Simple table for a short list. Use SGDS_DataTable for sorting and pages. A table that is too wide scrolls inside its own box.",
      params: [L("Columns", "SGDS_Column", "Columns to show"), T("RowsJSON", "", "JSON text of any list, from a JSON Serialize node; each column's Key picks an attribute"), T("RowKey", "Id", "Attribute that identifies a row, for example Id or Grant.Id. Needed for buttons"), B("HasBorder", false, "Add borders", "tableBorder"), B("HasHeaderBackground", false, "Shade the header row", "headerBackground")],
      setup: function (n) { n.responsive = "always"; },
      children: function (c) {
        var cols = parse(c.Columns), key = c.RowKey || "Id";
        return [el("sgds-table-row", {}, cols.map(function (k) { return el("sgds-table-head", {}, [text(pick(k, "Label"))]); }))].concat(parse(c.RowsJSON).map(function (r) {
          var row = el("sgds-table-row", {}, cols.map(function (k) { return el("sgds-table-cell", {}, [cell(k, r, cols)]); }));
          row.dataset.id = path(r, key);
          return row;
        }));
      },
      events: { CellAction: CELL_ACTION }
    },
    datatable: {
      block: "SGDS_DataTable", tag: "sgds-data-table", summary: "Table with sorting, pages, row selection and row actions.",
      params: [L("Columns", "SGDS_Column", "Columns to show"), T("RowsJSON", "", "JSON text of any list, from a JSON Serialize node; each column's Key picks an attribute"), T("RowKey", "Id", "Attribute that identifies a row, for example Id or Grant.Id"),
        L("RowActions", "SGDS_Item", "Three-dot menu on every row; RowAction fires"), B("IsSelectable", false, "Add checkboxes", "multiSelect"), N("PageSize", 10, "Rows per page", "itemsPerPage"),
        B("IsServerSide", false, "True when you fetch one page at a time: handle PageChange and Sort"), N("TotalCount", 0, "Total rows; needed when IsServerSide"), N("CurrentPage", 1, "Page to show", "currentPage"),
        B("IsLoading", false, "Show placeholder rows", "loading"), T("EmptyText", "No records found", "Shown when there are no rows")],
      setup: function (n, c) {
        var server = truthy(c.IsServerSide);
        n.mode = server ? "server" : "client";
        n.serverSort = server;
        n.dataLength = server ? num(c.TotalCount, 0) : parse(c.RowsJSON).length;
      },
      // paging state must not rebuild the rows
      depends: ["Columns", "RowsJSON", "RowKey", "RowActions", "EmptyText"],
      children: function (c) {
        var cols = parse(c.Columns), actions = parse(c.RowActions), key = c.RowKey || "Id";
        var head = cols.map(function (k) {
          return el("sgds-data-table-head", { sorting: truthy(pick(k, "IsSortable")), sortkey: pick(k, "Key"), textalign: pick(k, "Align"), width: pick(k, "Width") }, [text(pick(k, "Label"))]);
        });
        if (actions.length) head.push(el("sgds-data-table-head", {}, ["Actions"]));
        var rows = parse(c.RowsJSON).map(function (r) {
          var cells = cols.map(function (k) { return el("sgds-data-table-cell", {}, [cell(k, r, cols)]); });
          if (actions.length) cells.push(el("sgds-data-table-cell", {}, [el("sgds-overflow-menu", { size: "sm" }, menu(actions))]));
          var row = el("sgds-data-table-row", {}, cells);
          row.dataset.id = path(r, key);
          return row;
        });
        return [el("sgds-data-table-row", {}, head)].concat(rows, el("div", { slot: "no-data" }, [text(c.EmptyText)]));
      },
      events: {
        PageChange: { on: "sgds-page-change", when: pageMoved, value: function (e, n) { return text(n.currentPage); }, desc: "New page number" },
        Sort: { on: "sgds-sort", when: function (e, n) { return n.serverSort; }, value: function (e) { return e.detail.key + ";" + e.detail.direction; }, desc: "Key;direction, where direction is ascending, descending or none" },
        SelectionChange: {
          on: "sgds-row-select", desc: "RowKey values of the ticked rows, separated by ;",
          value: function (e, n) { return Array.from(n.querySelectorAll("sgds-data-table-row")).filter(function (r) { return r.checked && r.dataset.id !== undefined; }).map(function (r) { return r.dataset.id; }).join(";"); }
        },
        CellAction: CELL_ACTION,
        RowAction: { on: "sgds-select", inner: true, value: function (e) { return e.target.closest("sgds-data-table-row").dataset.id + ";" + e.detail.item.dataset.id; }, desc: "RowKey;action value" }
      }
    },

    // Feedback
    alert: {
      block: "SGDS_Alert", tag: "sgds-alert", summary: "Message inside the page.",
      params: [T("Title", "", "Heading", "title"), T("Message", "", "Text; or use the Content placeholder"), T("Variant", "info", "info, success, danger, warning or neutral", "variant"), B("IsOutlined", false, "Light, outlined style", "outlined"), B("IsDismissible", false, "Show a close button", "dismissible"), B("IsOpen", true, "Show the alert", "show")],
      slots: { "": "Content", action: "Actions" },
      children: function (c) { return [icon(STATUS_ICON[c.Variant] || STATUS_ICON.info, "icon", "md"), c.Message && el("span", {}, [c.Message])]; },
      events: { Close: { on: "sgds-hide" } }
    },
    systembanner: {
      block: "SGDS_SystemBanner", tag: "sgds-system-banner", summary: "Notice for the whole service. Place it between the masthead and the main navigation.",
      params: [L("Items", "SGDS_Item", "Description = message, Label and Url = link, Icon. More than one item rotates"), B("IsOpen", true, "Show the banner", "show"), B("IsDismissible", false, "Show a close button", "dismissible"), B("IsFluid", false, "Use the full page width", "fluid")],
      children: function (c) {
        return parse(c.Items).map(function (it) {
          return el("sgds-system-banner-item", {}, [icon(pick(it, "Icon") || "info-circle-fill", "icon", "md"), text(pick(it, "Description") || pick(it, "Label")),
            pick(it, "Url") && el("sgds-link", { slot: "action", size: "sm", tone: "fixed-light" }, [link(it)])]);
        });
      },
      events: { Close: { on: "sgds-hide" } }
    },
    spinner: {
      block: "SGDS_Spinner", tag: "sgds-spinner", summary: "Loading indicator.",
      params: [T("Label", "Loading", "Text beside the spinner", "label"), T("Size", "md", "xs, sm, md, lg or xl", "size"), T("Tone", "brand", "brand, neutral, inverse, fixed-light or fixed-dark", "tone"), T("Orientation", "vertical", "horizontal or vertical", "orientation")]
    },
    progressbar: {
      block: "SGDS_ProgressBar", tag: "sgds-progress-bar", summary: "How much is done.",
      params: [N("Value", 0, "Progress from 0 to 100", "value"), T("Label", "", "Text inside the bar, for example 60%", "label"), T("AriaLabel", "Progress", "What is progressing, for screen readers", "ariaLabel"), T("Variant", "primary", "primary or neutral", "variant")],
      setup: function (n) { n.ariamin = 0; n.ariamax = 100; }
    },
    skeleton: {
      block: "SGDS_Skeleton", tag: "sgds-skeleton", summary: "Grey placeholder while content loads.",
      params: [N("Rows", 1, "Number of lines", "rows"), T("Width", "", "CSS width, for example 200px", "width"), T("Height", "", "CSS height; empty = 24px for each line"), T("BorderRadius", "", "CSS corner radius", "borderRadius")],
      setup: function (n, c) { n.sheen = true; n.height = c.Height || num(c.Rows, 1) * 24 + "px"; } // it has no height of its own
    },

    // Navigation
    breadcrumb: {
      block: "SGDS_Breadcrumb", tag: "sgds-breadcrumb", summary: "Path to this page. The last item is the current page.",
      params: [L("Items", "SGDS_Item", "Label and Url, from Home to this page")],
      children: function (c) { return parse(c.Items).map(function (it) { return el("sgds-breadcrumb-item", {}, [link(it)]); }); }
    },
    pagination: {
      block: "SGDS_Pagination", tag: "sgds-pagination", summary: "Page numbers for a list.",
      params: [N("TotalCount", 0, "Total records", "dataLength"), N("PageSize", 10, "Records per page", "itemsPerPage"), N("CurrentPage", 1, "Page to show", "currentPage"), T("Variant", "default", "default, number, button or description", "variant"), T("Size", "md", "sm or md", "size")],
      events: { PageChange: { on: "sgds-page-change", when: pageMoved, value: function (e, n) { return text(n.currentPage); }, desc: "New page number" } }
    },
    stepper: {
      block: "SGDS_Stepper", tag: "sgds-stepper", summary: "Progress through a form with several steps.",
      params: [L("Items", "SGDS_Item", "Label and Icon for each step"), N("ActiveStep", 0, "Current step; the first step is 0", "activeStep"), T("Orientation", "horizontal", "horizontal or vertical", "orientation"), B("IsClickable", false, "Let people click a step to go to it", "clickable")],
      children: function (c) { return parse(c.Items).map(function (it) { return el("sgds-step", { stepheader: pick(it, "Label"), iconname: pick(it, "Icon"), disabled: truthy(pick(it, "IsDisabled")) }); }); },
      events: { StepChange: { on: "sgds-arrived", value: function (e, n) { return text(n.activeStep); }, desc: "New step number; the first step is 0" } }
    },
    sidenav: {
      block: "SGDS_Sidenav", tag: "sgds-sidenav", summary: "Side menu for the pages in one section.",
      params: [L("Items", "SGDS_Item", "Label and Url. Items with the same Group open under one heading"), T("ActiveItem", "", "Label, Url or Value of this page"), B("IsSticky", false, "Stay in view when scrolling", "sticky")],
      children: function (c) {
        return grouped(parse(c.Items)).map(function (g) {
          if (!g.name) return el("sgds-sidenav-item", { active: isActive(g.items[0], c.ActiveItem) }, [link(g.items[0])]);
          return el("sgds-sidenav-item", { arialabel: g.name, active: g.items.some(function (it) { return isActive(it, c.ActiveItem); }) }, [el("span", { slot: "title" }, [g.name])].concat(g.items.map(function (it) {
            return el("sgds-sidenav-link", { active: isActive(it, c.ActiveItem), disabled: truthy(pick(it, "IsDisabled")) }, [link(it)]);
          })));
        });
      }
    },
    sidebar: {
      block: "SGDS_Sidebar", tag: "sgds-sidebar", summary: "Main side menu for internal tools and dashboards; can shrink to icons.",
      params: [L("Items", "SGDS_Item", "Label, Icon, Url and Value (unique name). Items with the same Group sit under one heading. Description = badge text, for example 3; Tone = badge variant"), T("ActiveItem", "", "Value of this page", "active"), T("Title", "", "Text at the top of the menu"), B("IsCollapsed", false, "Show icons only", "collapsed"), T("AriaLabel", "Sidebar navigation", "Name of the menu for screen readers", "ariaLabel")],
      children: function (c) {
        var item = function (it) {
          var badge = text(pick(it, "Description"));
          return el("sgds-sidebar-item", { title: pick(it, "Label"), name: idOf(it) }, [icon(pick(it, "Icon"), "icon", "md"),
            badge && el("sgds-badge", { slot: "indicator", outlined: true, variant: pick(it, "Tone") || "white" }, [badge]),
            pick(it, "Url") && el("a", { href: url(pick(it, "Url")), "aria-label": badge ? pick(it, "Label") + ", " + badge : "" })]);
        };
        return [c.Title && el("div", { slot: "upper" }, [c.Title])].concat(grouped(parse(c.Items)).map(function (g) {
          return g.name ? el("sgds-sidebar-section", { title: g.name, name: "section-" + g.name }, g.items.map(item)) : item(g.items[0]);
        }));
      },
      events: { Select: { on: "sgds-select", value: function (e) { return text(e.detail.activeItem); }, desc: "Value of the chosen item" } }
    },
    subnav: {
      block: "SGDS_Subnav", tag: "sgds-subnav", summary: "Second row of navigation under the main navigation.",
      params: [T("Title", "", "Section name"), L("Items", "SGDS_Item", "Label and Url"), T("ActiveItem", "", "Label, Url or Value of this page")],
      // Below a sticky header, which has the same layer in SGDS.
      setup: function (n) { n.style.zIndex = "calc(var(--sgds-z-index-sticky) - 1)"; },
      children: function (c) {
        return [c.Title && el("h5", { slot: "header" }, [c.Title])].concat(parse(c.Items).map(function (it) {
          return el("sgds-subnav-item", { active: isActive(it, c.ActiveItem), disabled: truthy(pick(it, "IsDisabled")) }, [link(it)]);
        }));
      }
    },
    tableofcontents: {
      block: "SGDS_TableOfContents", tag: "sgds-table-of-contents", summary: "Links to the sections of a long page.",
      params: [T("Title", "On this page", "Heading"), L("Items", "SGDS_Item", "Label, and Url such as #overview")],
      children: function (c) { return [el("h5", {}, [text(c.Title)])].concat(parse(c.Items).map(function (it) { return el("li", { slot: "contents" }, [el("sgds-link", { size: "sm" }, [link(it)])]); })); }
    },

    // Content
    card: {
      block: "SGDS_Card", tag: function (c) { return CARD_TAG[c.Type] || CARD_TAG.basic; }, summary: "Card with a title, text and your own content.",
      params: [T("Type", "basic", "basic, image, icon or thumbnail"), T("Title", "", "Card title"), T("Subtitle", "", "Small text above the title"), T("Description", "", "Card text"), T("ImageUrl", "", "Picture for basic, image and thumbnail cards"), T("ImageAlt", "", "What the picture shows"), T("Icon", "", "SGDS icon name for basic and icon cards"), T("IconSize", "lg", "Icon size for basic and icon cards: sm, md, lg, xl, 2-xl or 3-xl"),
        T("LinkLabel", "", "Link text at the bottom"), T("Url", "", "Link address"), B("IsStretchedLink", false, "Make the whole card open the link", "stretchedLink"), T("Orientation", "vertical", "vertical or horizontal", "orientation"), B("IsTinted", false, "Shaded background", "tinted"), B("HasNoBorder", false, "Hide the border", "hideBorder")],
      slots: { lower: "Content", menu: "Menu", footer: "Footer" },
      children: function (c) {
        var picture = c.ImageUrl && c.Type !== "icon";
        return [picture ? el("img", { slot: c.Type === "thumbnail" ? "thumbnail" : "image", src: image(c.ImageUrl) }) : c.Icon && el("sgds-icon", { slot: c.Type === "thumbnail" ? "thumbnail" : "icon", name: c.Icon, size: c.Type === "thumbnail" ? "3-xl" : c.IconSize }),
          c.Subtitle && el("span", { slot: "subtitle" }, [c.Subtitle]), c.Title && el("span", { slot: "title" }, [c.Title]), c.Description && el("span", { slot: "description" }, [c.Description]),
          c.LinkLabel && el("sgds-link", { slot: "footer" }, [link(c, text(c.LinkLabel))])].map(function (n) {
          if (n && n.tagName === "IMG") n.alt = text(c.ImageAlt); // an empty alt marks a decorative picture
          return n;
        });
      }
    },
    modal: {
      block: "SGDS_Modal", tag: "sgds-modal", summary: "Dialog over the page.",
      params: [B("IsOpen", false, "Show the dialog. Set it to False in the Close event", "open"), T("Title", "", "Heading"), T("Description", "", "Text under the heading"), T("Size", "md", "sm, md, lg, xl or fullscreen", "size"), B("IsStatic", false, "Close only with a button, not by clicking outside or pressing Esc")],
      slots: { "": "Content", footer: "Footer" },
      children: function (c) { return [c.Title && el("h2", { slot: "title" }, [c.Title]), c.Description && el("span", { slot: "description" }, [c.Description])]; },
      guard: "sgds-close",
      events: { Close: { on: "sgds-hide" } }
    },
    drawer: {
      block: "SGDS_Drawer", tag: "sgds-drawer", summary: "Panel that slides in from the edge of the page.",
      params: [B("IsOpen", false, "Show the panel. Set it to False in the Close event", "open"), T("Title", "", "Heading"), T("Description", "", "Text under the heading"), T("Size", "sm", "sm, md or lg", "size"), T("Placement", "end", "start, end, top or bottom", "placement"), B("IsStatic", false, "Close only with a button, not by clicking outside or pressing Esc")],
      slots: { "": "Content", footer: "Footer" },
      children: function (c) { return [c.Title && el("h4", { slot: "title" }, [c.Title]), c.Description && el("span", { slot: "description" }, [c.Description])]; },
      guard: "sgds-request-close",
      events: { Close: { on: "sgds-hide" } }
    },
    accordion: {
      block: "SGDS_Accordion", tag: "sgds-accordion", summary: "Questions that open to show text. For other content, use SGDS_AccordionItem.",
      params: [L("Items", "SGDS_Item", "Label = question, Description = answer"), B("IsMultiple", false, "Let several items stay open", "allowMultiple"), T("Variant", "default", "default or border", "variant")],
      children: function (c) { return parse(c.Items).map(function (it) { return el("sgds-accordion-item", {}, [el("span", { slot: "header" }, [text(pick(it, "Label"))]), el("div", { slot: "content" }, [text(pick(it, "Description"))])]); }); }
    },
    accordionitem: {
      block: "SGDS_AccordionItem", tag: "sgds-accordion-item", summary: "One section that opens to show your own content.",
      params: [T("Title", "", "Heading"), B("IsOpen", false, "Start open", "open"), B("IsDisabled", false, "Stop it from opening", "disabled")],
      slots: { content: "Content" },
      children: function (c) { return [el("span", { slot: "header" }, [text(c.Title)])]; },
      events: { Toggle: { on: ["sgds-show", "sgds-hide"], value: function (e) { return e.type === "sgds-show" ? "True" : "False"; }, desc: "True when it opens" } }
    },
    tabs: {
      block: "SGDS_Tabs", tag: "sgds-tab-group", summary: "Tabs. Put an If or Switch on the active tab inside Content.",
      params: [L("Items", "SGDS_Item", "Label, Icon and Value (unique name)"), T("ActiveTab", "", "Value of the open tab"), T("Variant", "underlined", "underlined or solid", "variant"), T("Orientation", "horizontal", "horizontal or vertical", "orientation"), T("Density", "default", "default or compact", "density")],
      slots: { "": "Content" },
      depends: ["Items"],
      // Each tab needs its own panel; the one <slot> that shows the ODC
      // content moves to the panel of the open tab.
      children: function (c) {
        var items = parse(c.Items), active = items.some(function (it) { return idOf(it) === c.ActiveTab; }) ? c.ActiveTab : items.length ? idOf(items[0]) : "";
        return items.map(function (it) {
          return el("sgds-tab", { slot: "nav", panel: idOf(it), arialabel: pick(it, "Label"), disabled: truthy(pick(it, "IsDisabled")), active: idOf(it) === active }, [icon(pick(it, "Icon"), "icon"), text(pick(it, "Label"))]);
        }).concat(items.map(function (it) { return el("sgds-tab-panel", { name: idOf(it), active: idOf(it) === active }); }));
      },
      project: function (n, slot, state) {
        var panels = Array.from(n.querySelectorAll("sgds-tab-panel"));
        var p = panels.find(function (x) { return x.name === state.tab; }) || panels.find(function (x) { return x.hasAttribute("active"); });
        if (p) p.append(slot);
      },
      after: function (n, c, state) {
        if (c.ActiveTab && c.ActiveTab !== state.tab && Array.from(n.querySelectorAll("sgds-tab")).some(function (t) { return t.panel === c.ActiveTab; })) {
          state.tab = c.ActiveTab;
          n.updateComplete.then(function () { n.show(state.tab); });
        }
      },
      events: {
        Change: {
          on: "sgds-tab-show", desc: "Value of the open tab",
          when: function (e, n, state) { var changed = state.config.ActiveTab !== e.detail.name && state.tab !== e.detail.name; state.tab = e.detail.name; state.place(); return changed; },
          value: function (e) { return e.detail.name; }
        }
      }
    },
    tooltip: {
      block: "SGDS_Tooltip", tag: "sgds-tooltip", summary: "Short hint for the item in Content, on hover and keyboard focus.",
      params: [T("Text", "", "Hint; plain text", "content"), T("Placement", "top", "top, bottom, left or right", "placement")],
      slots: { "": "Content" },
      inline: true,
      // SGDS measures the element inside the tooltip and listens for focus on
      // it. A <slot> has no size and focus does not bubble, so a box goes between.
      children: function () {
        var box = el("span");
        box.style.display = "inline-block";
        box.addEventListener("focusin", function () { box.parentNode.show(); });
        box.addEventListener("focusout", function () { box.parentNode.hide(); });
        return [box];
      },
      project: function (n, slot) { n.firstElementChild.append(slot); }
    }
  };

  // Column Type: text (default), badge, link or button.
  function cell(col, row, cols) {
    var v = path(row, text(pick(col, "Key")));
    var type = text(pick(col, "Type")).toLowerCase();
    if (type === "badge" && v) {
      var badges = v.split(";").map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) {
        return el("sgds-badge", { outlined: !truthy(pick(col, "IsSolid")), variant: path(row, text(pick(col, "ToneKey"))) || "neutral" }, [x]);
      });
      return badges.length === 1 ? badges[0] : el("div", { class: "sgds:flex sgds:flex-wrap sgds:gap-component-xs" }, badges);
    }
    if (type === "button") {
      if (!v) return null; // no button in this row
      // The name says which row it is for: "Review, AI risk assessment, Case triage assistant"
      var about = cols.filter(function (k) { return text(pick(k, "Type")).toLowerCase() !== "button"; }).slice(0, 2).map(function (k) { return path(row, text(pick(k, "Key"))); });
      var b = el("sgds-button", { size: "sm", variant: path(row, text(pick(col, "ToneKey"))) || "outline", href: url(path(row, text(pick(col, "UrlKey")))), arialabel: [v].concat(about).filter(Boolean).join(", ") }, [icon(pick(col, "Icon"), "leftIcon"), v]);
      b.dataset.column = text(pick(col, "Key"));
      return b;
    }
    if (type === "link") return el("a", { href: url(path(row, text(pick(col, "UrlKey")))) || url("#") }, [v]);
    return v;
  }

  // ---- rendering -------------------------------------------------------------
  function withDefaults(spec, config) {
    var c = Object.assign({}, config);
    spec.params.forEach(function (p) {
      // An empty Text means "not set" in ODC, so the default applies.
      if (c[p[0]] === undefined || c[p[0]] === null || (c[p[0]] === "" && p[1] !== "Boolean")) c[p[0]] = p[2];
    });
    return c;
  }

  // ODC wraps placeholders in <div>s; a slot that holds only empty <div>s
  // counts as empty, so the component does not leave a gap for it.
  function hasContent(node) {
    return node.textContent.trim() !== "" || !!node.querySelector("*:not(div)");
  }
  function filled(host, name) {
    return Array.from(host.children).some(function (n) { return (n.getAttribute("slot") || "") === name && hasContent(n); });
  }

  function place(s) {
    if (!s.live) return;
    Object.keys(s.spec.slots).forEach(function (name) {
      var slot = s.slots[name] || (s.slots[name] = el("slot", { name: name, slot: name }));
      if (!filled(s.host, name)) return slot.remove();
      if (s.spec.project) { if (!slot.parentNode || !s.el.contains(slot) || s.placedTab !== s.tab) { s.placedTab = s.tab; s.spec.project(s.el, slot, s); } }
      else if (slot.parentNode !== s.el) s.el.append(slot);
    });
  }

  function fire(s, name, spec, e) {
    if (!s.live) return;
    // Menus and dialogs placed inside a content block send the same events;
    // react only to this component's own.
    if (spec.inner ? e.target === s.el || !s.el.contains(e.target) : e.target !== s.el && e.type.indexOf("sgds-") === 0) return;
    if (spec.when && !spec.when(e, s.el, s)) return;
    if (s.applying) return; // caused by ODC changing a parameter
    var handler = s.on[name];
    if (typeof handler === "function") handler(spec.value ? spec.value(e, s.el, s) : "");
  }

  function apply(s, force) {
    var c = s.config, spec = s.spec;
    s.applying = true;
    spec.params.forEach(function (p) {
      if (!p[4] || (!force && s.last && s.last[p[0]] === c[p[0]])) return; // unchanged: keep what the user did
      var v = p[1] === "Boolean" ? truthy(c[p[0]]) : p[1] === "Decimal" ? num(c[p[0]], p[2]) : text(c[p[0]]);
      if (v === "" && !force) v = undefined;
      if (v !== "" && s.el[p[4]] !== v) s.el[p[4]] = v;
    });
    if (spec.setup) spec.setup(s.el, c);
    s.page = s.el.currentPage;
    if (spec.children) {
      var names = spec.depends || spec.params.filter(function (p) { return !p[4] || spec.childProps; }).map(function (p) { return p[0]; }).concat(["Variant", "IsDisabled", "Size"]);
      var key = JSON.stringify(names.map(function (n) { return c[n]; }));
      if (key !== s.childKey) {
        s.childKey = key;
        s.el.replaceChildren.apply(s.el, spec.children(c).filter(Boolean));
      }
    }
    if (spec.slots) place(s);
    if (spec.after) spec.after(s.el, c, s);
    s.last = c;
    // Components announce changes in a later microtask, once they have updated.
    var run = s.run = (s.run || 0) + 1;
    s.el.updateComplete.then(function () { return s.el.updateComplete; }).then(function () { if (s.run === run) s.applying = false; });
  }

  /**
   * Creates the component, or updates it in place when called again.
   * Call from OnReady and OnParametersChanged.
   * handlers: { Click: function (value) {…} }, named like the block's events.
   */
  function render(hostId, type, config, handlers) {
    var spec = SPEC[type];
    if (!spec) throw new Error("SGDSBlocks: unknown component '" + type + "'. Use one of: " + Object.keys(SPEC).join(", "));
    var host = document.getElementById(hostId);
    if (!host) throw new Error("SGDSBlocks: container '" + hostId + "' not found");
    var c = withDefaults(spec, config);
    var tag = typeof spec.tag === "function" ? spec.tag(c) : spec.tag;
    if (!customElements.get(tag)) throw new Error("SGDSBlocks: load sgds-web-components first (missing " + tag + ")");

    var s = hosts.get(hostId);
    if (s && (s.host !== host || s.type !== type || s.tag !== tag)) { destroy(hostId); s = null; }
    if (s) {
      s.config = c;
      s.on = handlers || s.on;
      apply(s);
      return s.el;
    }

    s = { id: hostId, host: host, type: type, tag: tag, spec: spec, config: c, on: handlers || {}, live: true, slots: {}, listeners: [], el: document.createElement(tag) };
    s.place = function () { place(s); };
    hosts.set(hostId, s);
    Object.keys(spec.events || {}).forEach(function (name) {
      [].concat(spec.events[name].on).forEach(function (type) {
        var fn = function (e) { fire(s, name, spec.events[name], e); };
        s.el.addEventListener(type, fn);
        s.listeners.push([type, fn]);
      });
    });
    if (spec.guard) s.el.addEventListener(spec.guard, function (e) {
      if (e.target === s.el && truthy(s.config.IsStatic) && e.detail.source !== "close-button") e.preventDefault();
    });
    apply(s, true);
    if (spec.slots) {
      var root = host.shadowRoot || host.attachShadow({ mode: "open" });
      root.replaceChildren(s.el);
      if (spec.inline) host.style.display = "inline-block";
      // Content that arrives later (an aggregate finishing) fills its slot then.
      s.observer = new MutationObserver(s.place);
      s.observer.observe(host, { childList: true, subtree: true, characterData: true });
    } else host.replaceChildren(s.el);
    return s.el;
  }

  /** Call from OnDestroy. */
  function destroy(hostId) {
    var s = hosts.get(hostId);
    if (!s) return;
    s.live = false;
    if (s.observer) s.observer.disconnect();
    s.listeners.forEach(function (l) { s.el.removeEventListener(l[0], l[1]); });
    s.el.remove();
    hosts.delete(hostId);
  }

  /** Shows a message that disappears by itself. c: Title, Message, Variant, Seconds, Position */
  function toast(config) {
    var c = config || {};
    var position = c.Position || "top-end";
    var box = document.querySelector("sgds-toast-container[data-sgds-odc='" + CSS.escape(position) + "']");
    if (!box) {
      box = el("sgds-toast-container", { position: position, "data-sgds-odc": position });
      document.body.append(box);
    }
    var variant = STATUS_ICON[c.Variant] ? c.Variant : "info";
    var seconds = num(c.Seconds, 5);
    var t = el("sgds-toast", { variant: variant, title: c.Title || "Notice", dismissible: true, autohide: seconds > 0, delay: seconds > 0 ? seconds * 1000 : "" }, [icon(STATUS_ICON[variant], "icon", "md"), text(c.Message)]);
    t.addEventListener("sgds-after-hide", function () { t.remove(); });
    box.append(t);
    t.updateComplete.then(function () { t.show = true; });
    return t;
  }

  global.SGDSBlocks = { render: render, destroy: destroy, toast: toast, spec: SPEC };
})(window);
