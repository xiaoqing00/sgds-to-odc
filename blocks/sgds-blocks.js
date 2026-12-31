/*!
 * SGDS Blocks helper for OutSystems ODC
 * Renders SGDS components that ODC has no widget for into a plain, empty ODC
 * Container, from block parameters.
 *
 * Parameters carry content and behaviour only. Colours, sizes and spacing come
 * from the theme: see "SGDS blocks" in native/sgds-native.css.
 *
 * Requires sgds-web-components.umd.min.js and sgds-layout.js first.
 * Exposes: window.SGDSBlocks.{render, destroy, spec}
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
  function url(u) { return global.SGDSLayout.url(u); }
  // Pictures may also be inline data, which links may not.
  function image(u) { return /^(data:image\/|blob:)/i.test(text(u)) ? u : url(u); }

  // el("sgds-link", { size: "sm", disabled: true }, ["Help"])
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

  // ---- parameter shorthand -------------------------------------------------
  // [name, ODC data type, default, description, component property (optional)]
  // A fifth value sets that property directly; others are used by children().
  function T(n, d, desc, prop) { return [n, "Text", d, desc, prop]; }
  function B(n, d, desc, prop) { return [n, "Boolean", d, desc, prop]; }
  function N(n, d, desc, prop) { return [n, "Decimal", d, desc, prop]; }
  function L(n, structure, desc) { return [n, structure + " List", "", desc]; }

  // ---- the components -------------------------------------------------------
  // tag:       element name
  // params:    block input parameters (see above)
  // events:    { EventName: { on: dom event, value: function(event) } }
  // children:  function(config) -> nodes, rebuilt only when the config changes
  var SPEC = {
    // Display
    icon: {
      block: "SGDS_Icon", tag: "sgds-icon", summary: "SGDS icon.",
      params: [T("Icon", "", "SGDS icon name", "name"), T("AriaLabel", "", "Meaning of the icon; leave empty if decorative", "ariaLabel")],
      setup: function (n) { n.className = "sgds-icon"; } // the theme sizes it
    },
    statusdot: {
      block: "SGDS_StatusDot", tag: "sgds-status-dot", summary: "Coloured dot. Always show a text label beside it.",
      params: [T("Icon", "", "Icon to show instead of a dot; use a name ending in -fill", "iconName")],
      // SGDS would read out the colour name; the text beside the dot says it better.
      setup: function (n) { n.setAttribute("aria-hidden", "true"); }
    },
    avatargroup: {
      block: "SGDS_AvatarGroup", tag: "sgds-avatar-group", summary: "Overlapping avatars.",
      params: [L("Items", "SGDS_Item", "Label = name, Value = initials, ImageUrl = picture")],
      setup: function (n) { n.outlined = true; },
      children: function (c) {
        return parse(c.Items).map(function (it) {
          var src = pick(it, "ImageUrl"), ini = pick(it, "Value");
          return el("sgds-avatar", { variant: src ? "image" : ini ? "initials" : "default", src: image(src), alt: pick(it, "Label"), initials: ini, tooltiptext: pick(it, "Label") });
        });
      }
    },
    descriptionlist: {
      block: "SGDS_DescriptionList", tag: "sgds-description-list-group", summary: "Labels with their values, for summaries.",
      params: [T("Title", "", "Heading"), T("Description", "", "Text under the heading"), L("Items", "SGDS_Item", "Label, and Description for the value. Url makes the value a link")],
      children: function (c) {
        return [c.Title && el("span", { slot: "title" }, [c.Title]), c.Description && el("span", { slot: "description" }, [c.Description])].concat(parse(c.Items).map(function (it) {
          var v = text(pick(it, "Description"));
          return el("sgds-description-list", {}, [text(pick(it, "Label")), el("span", { slot: "data" }, [pick(it, "Url") ? link(it, v) : v])]);
        }));
      }
    },
    iconlist: {
      block: "SGDS_IconList", tag: "sgds-icon-list", summary: "List with an icon beside each line.",
      params: [L("Items", "SGDS_Item", "Label and Icon")],
      children: function (c) {
        return parse(c.Items).map(function (it) { return el("div", { role: "listitem" }, [icon(pick(it, "Icon") || "check-circle-fill"), text(pick(it, "Label"))]); });
      }
    },

    // Feedback
    systembanner: {
      block: "SGDS_SystemBanner", tag: "sgds-system-banner", summary: "Notice for the whole service. Place it between the masthead and the main navigation.",
      params: [L("Items", "SGDS_Item", "Description = message, Label and Url = link, Icon. More than one item rotates"), B("IsOpen", true, "Show the banner", "show"), B("IsDismissible", false, "Show a close button", "dismissible")],
      children: function (c) {
        return parse(c.Items).map(function (it) {
          return el("sgds-system-banner-item", {}, [icon(pick(it, "Icon") || "info-circle-fill", "icon", "md"), text(pick(it, "Description") || pick(it, "Label")),
            pick(it, "Url") && el("sgds-link", { slot: "action", size: "sm", tone: "fixed-light" }, [link(it)])]);
        });
      },
      events: { Close: { on: "sgds-hide" } }
    },
    spinner: {
      // SGDS can only turn its own label with an attribute, so the label is ours.
      block: "SGDS_Spinner", tag: "div", summary: "Loading indicator.",
      params: [T("Label", "Loading", "Text beside the spinner")],
      setup: function (n) { n.className = "sgds-spinner"; },
      children: function (c) { return [el("sgds-spinner", { "aria-hidden": "true" }), el("span", { class: "sgds-spinner__label", role: "status" }, [text(c.Label)])]; }
    },
    skeleton: {
      block: "SGDS_Skeleton", tag: "sgds-skeleton", summary: "Grey placeholder while content loads.",
      params: [N("Rows", 1, "Number of lines", "rows")],
      setup: function (n, c) {
        n.sheen = true;
        n.width = "var(--sgds-skeleton-width, auto)";
        n.height = "var(--sgds-skeleton-height, " + num(c.Rows, 1) * 24 + "px)"; // it has no height of its own
        n.borderRadius = "var(--sgds-skeleton-radius, var(--sgds-border-radius-sm))";
      }
    },

    // Navigation
    sidenav: {
      block: "SGDS_Sidenav", tag: "sgds-sidenav", summary: "Side menu for the pages in one section.",
      params: [L("Items", "SGDS_Item", "Label and Url. Items with the same Group open under one heading"), T("ActiveItem", "", "Label, Url or Value of this page")],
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
      params: [L("Items", "SGDS_Item", "Label, Icon, Url and Value (unique name). Items with the same Group sit under one heading. Description = badge text, for example 3"), T("ActiveItem", "", "Value of this page", "active"), T("Title", "", "Text at the top of the menu"), B("IsCollapsed", false, "Show icons only", "collapsed"), T("AriaLabel", "Sidebar navigation", "Name of the menu for screen readers", "ariaLabel")],
      setup: function (n) {
        if (n.sgdsMenuReady) return;
        n.sgdsMenuReady = true;
        // On small screens it covers the page, so close it once an item is chosen.
        n.addEventListener("sgds-select", function () { if (global.innerWidth < 768) n.collapsed = true; });
      },
      children: function (c) {
        var item = function (it) {
          var badge = text(pick(it, "Description"));
          return el("sgds-sidebar-item", { title: pick(it, "Label"), name: idOf(it) }, [icon(pick(it, "Icon"), "icon", "md"),
            badge && el("sgds-badge", { slot: "indicator", outlined: true, variant: "white" }, [badge]),
            pick(it, "Url") && el("a", { href: url(pick(it, "Url")), "aria-label": badge ? pick(it, "Label") + ", " + badge : "" })]);
        };
        return [c.Title && el("div", { slot: "upper" }, [c.Title])].concat(grouped(parse(c.Items)).map(function (g) {
          return g.name ? el("sgds-sidebar-section", { title: g.name, name: "section-" + g.name }, g.items.map(item)) : item(g.items[0]);
        }));
      },
      events: { Select: { on: "sgds-select", value: function (e) { return text(e.detail.activeItem); }, desc: "Value of the chosen item" } }
    }
  };

  // ---- rendering -------------------------------------------------------------
  function withDefaults(spec, config) {
    var c = Object.assign({}, config);
    spec.params.forEach(function (p) {
      // An empty Text means "not set" in ODC, so the default applies.
      if (c[p[0]] === undefined || c[p[0]] === null || (c[p[0]] === "" && p[1] !== "Boolean")) c[p[0]] = p[2];
    });
    return c;
  }

  function fire(s, name, spec, e) {
    if (!s.live) return;
    if (e.target !== s.el) return; // sent by something inside it
    if (s.applying) return; // caused by ODC changing a parameter
    var handler = s.on[name];
    if (typeof handler === "function") handler(spec.value ? spec.value(e) : "");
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
    if (spec.children) {
      var names = spec.params.filter(function (p) { return !p[4]; }).map(function (p) { return p[0]; });
      var key = JSON.stringify(names.map(function (n) { return c[n]; }));
      if (key !== s.childKey) {
        s.childKey = key;
        s.el.replaceChildren.apply(s.el, spec.children(c).filter(Boolean));
      }
    }
    s.last = c;
    // Components announce changes in a later microtask, once they have updated.
    var run = s.run = (s.run || 0) + 1;
    Promise.resolve(s.el.updateComplete).then(function () { return s.el.updateComplete; }).then(function () { if (s.run === run) s.applying = false; });
  }

  /**
   * Creates the component, or updates it in place when called again.
   * Call from OnReady and OnParametersChanged.
   * handlers: { Select: function (value) {…} }, named like the block's events.
   */
  function render(hostId, type, config, handlers) {
    var spec = SPEC[type];
    if (!spec) throw new Error("SGDSBlocks: unknown component '" + type + "'. Use one of: " + Object.keys(SPEC).join(", "));
    var host = document.getElementById(hostId);
    if (!host) throw new Error("SGDSBlocks: container '" + hostId + "' not found");
    var c = withDefaults(spec, config);
    if (!customElements.get("sgds-icon")) throw new Error("SGDSBlocks: load sgds-web-components first");

    var s = hosts.get(hostId);
    if (s && (s.host !== host || s.type !== type)) { destroy(hostId); s = null; }
    if (s) {
      s.config = c;
      s.on = handlers || s.on;
      apply(s);
      return s.el;
    }

    s = { id: hostId, host: host, type: type, spec: spec, config: c, on: handlers || {}, live: true, listeners: [], el: document.createElement(spec.tag) };
    hosts.set(hostId, s);
    Object.keys(spec.events || {}).forEach(function (name) {
      var type = spec.events[name].on, fn = function (e) { fire(s, name, spec.events[name], e); };
      s.el.addEventListener(type, fn);
      s.listeners.push([type, fn]);
    });
    apply(s, true);
    host.replaceChildren(s.el);
    return s.el;
  }

  /** Call from OnDestroy. */
  function destroy(hostId) {
    var s = hosts.get(hostId);
    if (!s) return;
    s.live = false;
    s.listeners.forEach(function (l) { s.el.removeEventListener(l[0], l[1]); });
    s.el.remove();
    hosts.delete(hostId);
  }

  global.SGDSBlocks = { render: render, destroy: destroy, spec: SPEC };
})(window);
