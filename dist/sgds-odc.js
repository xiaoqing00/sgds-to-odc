/*!
 * SGDS Layout helper for OutSystems ODC
 * Renders <sgds-masthead>, <sgds-mainnav> and <sgds-footer> into the empty
 * Containers of their blocks, from the blocks' input parameters.
 *
 * Why JS: sgds-mainnav / sgds-footer need their items as DIRECT children
 * (slots). ODC Placeholders / Lists can add wrapper <div>s, which breaks
 * slotting, so they are built here.
 *
 * SGDS_Masthead, SGDS_Mainnav and SGDS_Footer each use one function. An app
 * puts them together in its own layout: see docs/PAGE-LAYOUT.md.
 * renderHeader, renderSkipLink and renderSidebar serve the older SGDS_Layout
 * and SGDS_SidebarLayout, and go when those go.
 *
 * Requires sgds-web-components.umd.min.js to be loaded first.
 * Exposes: window.SGDSLayout.{url, renderMasthead, renderMainnav, destroyMainnav, renderFooter, toggleSidebar, setNightMode, renderHeader, renderSkipLink, renderSidebar, wireSkipLink}
 */
(function (global) {
  "use strict";

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === undefined || v === null || v === false || v === "") return;
        if (k === "text") node.textContent = v;
        else if (v === true) node.setAttribute(k, "");
        else node.setAttribute(k, v);
      });
    }
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  function parse(json) {
    if (!json) return [];
    if (Array.isArray(json)) return json;
    try { var v = JSON.parse(json); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }

  // ODC JSONSerialize keeps attribute names as-is (Label, Url, Group …);
  // accept camelCase too.
  function pick(o, name) {
    return o[name] !== undefined ? o[name] : o[name.charAt(0).toLowerCase() + name.slice(1)];
  }

  // The app's root path, /<AppName>/, taken from the current address.
  function appBase() {
    var seg = location.pathname.split("/")[1];
    return seg ? "/" + seg + "/" : "/";
  }

  // Turns a link value into a safe href.
  // - Bare screen names ("Apply", "./") resolve against the app root, so they
  //   work whether the current address ends in a slash or not.
  // - Absolute paths and full URLs pass through.
  // - #anchors and ?queries stay on this screen. ODC pages have a <base>
  //   address, so a plain "#x" would open the app's root instead.
  // - Script URLs (javascript:, data:, vbscript:) become "#".
  function url(u, base) {
    if (u === undefined || u === null) return "";
    u = String(u).trim();
    if (!u) return "";
    if (/^(javascript|data|vbscript):/i.test(u.replace(/[\s\u0000-\u001f]/g, ""))) u = "#";
    if (u.charAt(0) === "#") return location.pathname + location.search + u;
    if (u.charAt(0) === "?") return location.pathname + u;
    if (/^([a-z][a-z0-9+.-]*:|\/)/i.test(u)) return u;
    if (u.indexOf("./") === 0) u = u.slice(2);
    return (base || appBase()) + u;
  }

  function host(id) {
    var h = document.getElementById(id);
    if (!h) throw new Error("SGDSLayout: container '" + id + "' not found");
    while (h.firstChild) h.removeChild(h.firstChild);
    return h;
  }

  // ODC calls Render whenever any parameter changes. Rebuild only when this
  // part's own values changed, so an open menu or keyboard focus survives.
  // The handlers are always replaced by the latest ones.
  function unchanged(id, c) {
    var h = document.getElementById(id);
    if (!h) return false;
    var key = JSON.stringify(c); // leaves functions out
    var same = h.sgdsKey === key && !!h.firstChild;
    h.sgdsKey = key;
    h.sgdsOn = c;
    return same;
  }

  // Profile menu items without a Url call onProfile with their Value.
  function profile(c, h, base) {
    var node = el("sgds-mainnav-profile", { slot: "profile", label: c.ProfileName, secondarytext: c.ProfileText, arialabel: "Account menu for " + (c.ProfileName || c.ProfileText) }, [
      // On small screens SGDS hides the name and shows only the avatar.
      el("sgds-avatar", { slot: "avatar", size: "sm", class: "sgds:lg:hidden", alt: "" })
    ]);
    parse(c.ProfileItems).forEach(function (it) {
      var label = pick(it, "Label"), link = url(pick(it, "Url"), base), off = String(pick(it, "IsDisabled")).toLowerCase() === "true";
      var item = el("sgds-dropdown-item", { arialabel: label, disabled: off }, [link ? el("a", { href: link, text: label }) : el("span", { text: label })]);
      if (!off) item.addEventListener("click", function () {
        if (!link && typeof h.sgdsOn.onProfile === "function") h.sgdsOn.onProfile(pick(it, "Value") || label);
        // SGDS closes this menu only on a click outside it.
        setTimeout(function () { document.body.dispatchEvent(new MouseEvent("click", { bubbles: true })); }, 0);
      });
      node.appendChild(item);
    });
    return node;
  }

  function isActive(item, active) {
    if (!active) return false;
    return active === pick(item, "Label") || active === pick(item, "Url");
  }

  /**
   * config = {
   *   AppName, HomeUrl, LogoUrl, LogoAlt,
   *   MenuItems: [{Label, Url, Group}]  (JSON text or array; same Group => dropdown),
   *   ActiveItem: Label or Url of current page,
   *   ActionLabel, ActionUrl,
   *   onAction: function()   (used when ActionUrl is empty),
   *   ProfileName, ProfileText, ProfileItems: [{Label, Url, Value}],
   *   onProfile: function(value)   (for profile items without a Url),
   *   BaseUrl: optional root for bare screen names (default "/<AppName>/")
   * }
   */
  function mainnav(c, h) {
    var items = parse(c.MenuItems);
    var base = c.BaseUrl || appBase();
    var home = url(c.HomeUrl, base) || base;

    var brand;
    if (c.LogoUrl) {
      brand = el("a", { slot: "brand", href: home }, [
        el("img", { src: c.LogoUrl, alt: c.LogoAlt || c.AppName || "Home", height: "40" })
      ]);
    } else {
      brand = el("a", { slot: "brand", href: home, class: "sgds-layout__brand", text: c.AppName || "App" });
    }

    var nav = el("sgds-mainnav", { brandhref: home, fluid: !!c.IsSidebar }, [brand]);

    // group items, keep original order
    var groups = {};
    items.forEach(function (it) {
      var g = pick(it, "Group");
      if (g) {
        if (!groups[g]) {
          groups[g] = el("sgds-mainnav-dropdown", { arialabel: g }, [el("span", { slot: "toggler", text: g })]);
          nav.appendChild(groups[g]);
        }
        groups[g].appendChild(
          el("sgds-dropdown-item", {}, [el("a", { href: url(pick(it, "Url"), base) || url("#"), text: pick(it, "Label") })])
        );
        if (isActive(it, c.ActiveItem)) groups[g].setAttribute("active", "");
      } else {
        nav.appendChild(
          el("sgds-mainnav-item", { active: isActive(it, c.ActiveItem) }, [
            el("a", { href: url(pick(it, "Url"), base) || url("#"), text: pick(it, "Label") })
          ])
        );
      }
    });

    if (c.ActionLabel) {
      // Looks like ODC's own Button: the theme styles both.
      var btn = c.ActionUrl
        ? el("a", { class: "sgds-btn-primary sgds-layout__action", href: url(c.ActionUrl, base), text: c.ActionLabel })
        : el("button", { class: "sgds-btn-primary sgds-layout__action", type: "button", text: c.ActionLabel });
      if (!c.ActionUrl) btn.addEventListener("click", function () { if (typeof h.sgdsOn.onAction === "function") h.sgdsOn.onAction(); });
      nav.appendChild(el("div", { slot: "end" }, [btn]));
    }
    if (c.ProfileName || c.ProfileText) nav.appendChild(profile(c, h, base));
    return nav;
  }

  function renderMainnav(hostId, config) {
    var c = config || {};
    if (unchanged(hostId, c)) return document.getElementById(hostId).firstChild;
    var h = host(hostId);
    return h.appendChild(mainnav(c, h));
  }

  // On small screens the open menu stops the page from scrolling. SGDS does not
  // undo that when the menu is removed, for example by opening another screen.
  function destroyMainnav(hostId) {
    var h = document.getElementById(hostId);
    if (h && h.firstChild && h.firstChild.expanded) document.body.style.removeProperty("overflow");
  }

  function renderHeader(hostId, config) {
    var c = config || {};
    if (unchanged(hostId, c)) return document.getElementById(hostId).querySelector("sgds-mainnav");
    var h = host(hostId);
    h.appendChild(el("sgds-masthead", { fluid: !!c.IsSidebar }));
    return h.appendChild(mainnav(c, h));
  }

  // The masthead is the first thing on a page, so it also brings the skip link.
  // It goes to the page's Container with the attribute role = "main".
  function renderMasthead(hostId) {
    var h = document.getElementById(hostId);
    if (h && h.lastChild) return h.lastChild;
    h = host(hostId);
    var a = el("a", { class: "sgds-layout__skip", href: "#", text: "Skip to main content" });
    a.addEventListener("click", function (e) {
      e.preventDefault(); // ODC pages have a <base>, so "#" would leave the screen
      var m = document.querySelector("[role=main], main");
      if (!m) return;
      m.setAttribute("tabindex", "-1");
      m.focus();
    });
    h.appendChild(a);
    return h.appendChild(el("sgds-masthead"));
  }

  /**
   * config = {
   *   Title, Description,
   *   Links: [{Column, Label, Url}]   (JSON text or array; grouped by Column),
   *   ContactUrl, FeedbackUrl, FaqUrl, SitemapUrl, PrivacyUrl, TermsUrl,
   *   CopyrightLiner,
   *   IsSidebar: true for the light footer SGDS uses beside a side menu; also
   *     when the footer is inside a Container with the class sgds-sidebar-page,
   *   IsHidden: true for no footer,
   *   BaseUrl: optional root for bare screen names (default "/<AppName>/")
   * }
   */
  function renderFooter(hostId, config) {
    var c = config || {};
    if (unchanged(hostId, c)) return document.getElementById(hostId).firstChild;
    var h = host(hostId);
    if (String(c.IsHidden).toLowerCase() === "true") return null;
    var base = c.BaseUrl || appBase();
    var beside = c.IsSidebar || !!h.closest(".sgds-sidebar-page");
    var footer = el("sgds-footer", {
      tone: beside ? "neutral" : "",
      layout: beside ? "sidebar" : "",
      copyrightliner: c.CopyrightLiner || "Government of Singapore",
      contacthref: url(c.ContactUrl, base) || url("#"),
      feedbackhref: url(c.FeedbackUrl, base) || url("#"),
      faqhref: url(c.FaqUrl, base),
      sitemaphref: url(c.SitemapUrl, base),
      privacyhref: url(c.PrivacyUrl, base) || url("#"),
      termsofusehref: url(c.TermsUrl, base) || url("#")
    });
    if (c.Title) footer.appendChild(el("h3", { slot: "title", text: c.Title }));
    if (c.Description) footer.appendChild(el("span", { slot: "description", text: c.Description }));

    var cols = {};
    parse(c.Links).forEach(function (l) {
      var col = pick(l, "Column") || "Links";
      if (!cols[col]) {
        cols[col] = el("sgds-footer-item", { slot: "items" }, [el("div", { slot: "title", text: col })]);
        footer.appendChild(cols[col]);
      }
      cols[col].appendChild(el("sgds-link", {}, [el("a", { href: url(pick(l, "Url"), base) || url("#"), text: pick(l, "Label") })]));
    });
    h.appendChild(footer);
    return footer;
  }

  // ODC generates widget ids, so wire the skip link at runtime. Safe to call
  // on every render: the listener is added only once per link.
  function wireSkipLink(linkId, mainId) {
    var a = document.getElementById(linkId);
    if (!a || !document.getElementById(mainId)) return;
    a.setAttribute("href", "#" + mainId);
    if (a.getAttribute("data-sgds-skip") === mainId) return;
    a.setAttribute("data-sgds-skip", mainId);
    a.addEventListener("click", function (e) {
      var m = document.getElementById(mainId);
      if (!m) return;
      e.preventDefault();
      m.setAttribute("tabindex", "-1");
      m.focus();
    });
  }

  // Creates the skip link too, for blocks built only from Containers.
  function renderSkipLink(hostId, mainId) {
    var a = el("a", { id: hostId + "-link", class: "sgds-layout__skip", href: "#", text: "Skip to main content" });
    host(hostId).appendChild(a);
    wireSkipLink(a.id, mainId);
  }

  /**
   * Side menu beside the page, and the button that opens it on small screens.
   * config = { Items, ActiveItem, AriaLabel, MenuLabel, onSelect: function(value) }
   */
  function renderSidebar(hostId, buttonHostId, config) {
    var c = config || {};
    var bar = global.SGDSBlocks.render(hostId, "sidebar", { Items: c.Items, ActiveItem: c.ActiveItem, AriaLabel: c.AriaLabel }, { Select: c.onSelect });
    if (!unchanged(buttonHostId, { MenuLabel: c.MenuLabel })) {
      // SGDS closes the menu on every click outside it, except on elements
      // with data-sidebar-toggler.
      var label = c.MenuLabel || "Menu";
      var btn = el("sgds-button", { variant: "ghost", "data-sidebar-toggler": "true" }, [el("sgds-icon", { slot: "leftIcon", name: "menu", "data-sidebar-toggler": "true" })]);
      btn.appendChild(document.createTextNode(label));
      btn.addEventListener("click", function () {
        var n = document.getElementById(hostId);
        if (n && n.firstChild) n.firstChild.toggleCollapsed();
      });
      host(buttonHostId).appendChild(btn);
    }
    return bar;
  }

  // Opens or closes the side menu, from any button on the page. On small screens
  // SGDS also closes the menu on that same click, so go by how it was before.
  var clicked = null;
  document.addEventListener("click", function () {
    var bar = document.querySelector("sgds-sidebar");
    clicked = bar && { bar: bar, collapsed: bar.collapsed };
    setTimeout(function () { clicked = null; }, 300);
  }, true);
  function toggleSidebar() {
    var bar = document.querySelector("sgds-sidebar");
    if (!bar) return;
    var was = clicked && clicked.bar === bar ? clicked.collapsed : bar.collapsed;
    setTimeout(function () { bar.collapsed = !was; }, 0);
  }

  function setNightMode(on) {
    document.documentElement.classList.toggle("sgds-night-theme", !!on);
    try { localStorage.setItem("sgds-night", on ? "1" : "0"); } catch (e) {}
  }
  // restore preference as early as possible
  try { if (localStorage.getItem("sgds-night") === "1") document.documentElement.classList.add("sgds-night-theme"); } catch (e) {}

  global.SGDSLayout = { url: url, renderMasthead: renderMasthead, renderMainnav: renderMainnav, destroyMainnav: destroyMainnav, toggleSidebar: toggleSidebar, renderHeader: renderHeader, renderFooter: renderFooter, renderSkipLink: renderSkipLink, renderSidebar: renderSidebar, wireSkipLink: wireSkipLink, setNightMode: setNightMode };
})(window);

/*!
 * SGDS Forms helper for OutSystems ODC
 * Renders the two SGDS form controls ODC has no widget for, one-time code and
 * quantity, into an empty Container of the SGDS_Field block, and keeps them in
 * step with the block's input parameters.
 *
 * Why JS: SGDS controls report changes with custom events (sgds-change …)
 * that ODC does not listen to, and ODC's Form.Valid does not include inputs
 * that live in a block.
 *
 * Requires sgds-web-components.umd.min.js to be loaded first.
 * Exposes: window.SGDSForms.{render, destroy, validate, reset, focus, getValue}
 */
(function (global) {
  "use strict";

  // feedback: value of the control's hasFeedback property.
  var TYPES = {
    quantity: { tag: "sgds-quantity-toggle", feedback: "both" },
    otp:      { tag: "sgds-otp-input", feedback: true }
  };
  var EVENTS = ["sgds-input", "sgds-change"];
  var ECHO_MS = 2000;
  var fields = new Map(); // host element id -> state

  // ---- small helpers ------------------------------------------------------
  function text(v) { return v === undefined || v === null ? "" : String(v); }
  function truthy(v) { return v === true || /^true$/i.test(text(v)); }
  // ODC passes 0 / "" for a number parameter that was left empty.
  function num(v) { var n = parseFloat(v); return isNaN(n) ? null : n; }
  function positive(v) { var n = num(v); return n !== null && n > 0 ? n : null; }

  // ---- values -------------------------------------------------------------
  function readControl(s) { return text(s.el.value); }
  function writeControl(s, v) {
    s.value = v;
    s.el.value = s.typeName === "quantity" ? num(v) || 0 : v;
  }
  function same(s, a, b) { return s.typeName === "quantity" ? (num(a) || 0) === (num(b) || 0) : a === b; }

  // ---- validation ---------------------------------------------------------
  function check(s) {
    var c = s.config, v = s.value;
    if (truthy(c.IsDisabled)) return "";
    if (!v.trim()) return truthy(c.IsRequired) ? c.RequiredMessage || "Enter " + (c.Label || "this field") : "";
    if (s.typeName === "quantity") {
      var n = num(v), min = num(c.Min), max = num(c.Max);
      if (n === null) return "Enter a number";
      if (min !== null && n < min) return "Enter " + min + " or more";
      if (max !== null && n > max) return "Enter " + max + " or less";
      return "";
    }
    var len = positive(c.MaxLength) || 6;
    return v.length < len ? "Enter all " + len + " digits" : "";
  }

  function showError(s, message) {
    s.error = message;
    s.el.invalidFeedback = message;
    s.el.invalid = !!message;
  }

  // ---- events -------------------------------------------------------------
  function changed(s, e) {
    if (!s.live || e.target !== s.el) return;
    var v = readControl(s);
    if (same(s, v, s.value)) {
      if (e.type === "sgds-change" && s.touched) showError(s, check(s));
      return;
    }
    s.value = v;
    s.touched = true;
    var typing = e.type === "sgds-input";
    if (!typing || s.error) showError(s, typing && s.typeName === "otp" ? "" : check(s));
    s.sent.push({ v: v, at: Date.now() });
    if (typeof s.on.onChange === "function") s.on.onChange(v);
  }

  function left(s) {
    // Wait a tick: focus may only be moving inside the control.
    setTimeout(function () {
      if (!s.live || s.host.contains(document.activeElement)) return;
      if (s.touched || truthy(s.config.IsRequired)) showError(s, s.error || check(s));
      s.touched = true;
      if (typeof s.on.onBlur === "function") s.on.onBlur();
    }, 0);
  }

  // ---- rendering ----------------------------------------------------------
  function apply(s) {
    var c = s.config, el = s.el;
    var set = function (prop, v) { if (el[prop] !== v) el[prop] = v; };
    set("label", text(c.Label));
    set("hintText", text(c.HintText));
    set("required", truthy(c.IsRequired));
    set("noValidate", true); // this file validates, so messages are the same everywhere
    set("hasFeedback", s.type.feedback);
    set("name", s.id);
    set("disabled", truthy(c.IsDisabled));
    if (s.typeName === "quantity") {
      set("readonly", truthy(c.IsReadOnly));
      set("min", num(c.Min) === null ? undefined : num(c.Min));
      set("max", num(c.Max) === null ? undefined : num(c.Max));
      if (positive(c.Step)) set("step", positive(c.Step));
    } else if (positive(c.MaxLength)) set("length", positive(c.MaxLength));
  }

  /**
   * Creates the control, or updates it in place when called again (so focus
   * and what the user is typing are kept). Call from OnReady and
   * OnParametersChanged.
   */
  function render(hostId, config, handlers) {
    var c = config || {};
    var typeName = text(c.Type || "otp").toLowerCase();
    var type = TYPES[typeName];
    if (!type) throw new Error("SGDSForms: unknown Type '" + c.Type + "'. Use one of: " + Object.keys(TYPES).join(", "));
    if (!customElements.get(type.tag)) throw new Error("SGDSForms: load sgds-web-components before sgds-forms");
    var host = document.getElementById(hostId);
    if (!host) throw new Error("SGDSForms: container '" + hostId + "' not found");

    var s = fields.get(hostId);
    var value = text(c.Value);
    if (s && (s.host !== host || s.typeName !== typeName)) { destroy(hostId); s = null; }

    if (!s) {
      s = {
        id: hostId, host: host, typeName: typeName, type: type, live: true,
        el: document.createElement(type.tag), config: c, on: handlers || {},
        value: "", param: value, initial: value, error: "", errorParam: "", touched: false, sent: []
      };
      fields.set(hostId, s);
      apply(s);
      if (value) writeControl(s, value);
      s.onEvent = function (e) { changed(s, e); };
      s.onLeave = function () { left(s); };
      EVENTS.forEach(function (n) { s.el.addEventListener(n, s.onEvent); });
      s.el.addEventListener("focusout", s.onLeave);
      host.replaceChildren(s.el);
    } else {
      s.config = c;
      s.on = handlers || s.on;
      apply(s);
      if (value !== s.param) {
        s.param = value;
        // ODC hands back what the user typed a moment ago. Ignore that echo,
        // or fast typing would be overwritten by an older value.
        var now = Date.now();
        s.sent = s.sent.filter(function (x) { return now - x.at < ECHO_MS; });
        var i = s.sent.findIndex(function (x) { return x.v === value; });
        if (i >= 0) s.sent.splice(0, i + 1);
        else if (!same(s, value, s.value)) {
          s.sent = []; // ODC chose a new value, so nothing older is an echo any more
          writeControl(s, value);
          s.touched = false;
          showError(s, "");
        }
      }
    }

    var err = text(c.ErrorMessage);
    if (err !== s.errorParam) { s.errorParam = err; showError(s, err); }
    return s.el;
  }

  /** Call from OnDestroy. */
  function destroy(hostId) {
    var s = fields.get(hostId);
    if (!s) return;
    s.live = false;
    EVENTS.forEach(function (n) { s.el.removeEventListener(n, s.onEvent); });
    s.el.removeEventListener("focusout", s.onLeave);
    s.el.remove();
    fields.delete(hostId);
  }

  function inside(containerId) {
    var box = containerId ? document.getElementById(containerId) : document.body;
    if (!box) throw new Error("SGDSForms: container '" + containerId + "' not found");
    return Array.from(fields.values())
      .filter(function (s) { return s.host.isConnected && box.contains(s.host); })
      .sort(function (a, b) { return a.host.compareDocumentPosition(b.host) & 4 ? -1 : 1; });
  }

  function focusable(root) {
    var list = root.querySelectorAll("*");
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n.shadowRoot) { var f = focusable(n.shadowRoot); if (f) return f; }
      else if (n.matches("input:not([type=hidden]),textarea,button,select,[tabindex='0']") && !n.disabled && n.getClientRects().length) return n;
    }
    return null;
  }
  function focus(hostId) {
    var s = fields.get(hostId);
    var f = s && focusable(s.host);
    if (f) f.focus();
  }

  /**
   * Checks every SGDS field inside a container (the whole page when empty),
   * shows the messages and moves focus to the first problem.
   */
  function validate(containerId) {
    var bad = inside(containerId).filter(function (s) {
      s.touched = true;
      // An ErrorMessage from the server stays until the user edits the field.
      showError(s, check(s) || (s.errorParam && s.error === s.errorParam ? s.errorParam : ""));
      return !!s.error;
    });
    if (bad.length) focus(bad[0].id);
    return { IsValid: !bad.length, ErrorCount: bad.length, FirstError: bad.length ? bad[0].error : "" };
  }

  /** Puts every field in the container back to its first value, without errors. */
  function reset(containerId) {
    inside(containerId).forEach(function (s) {
      var was = s.value;
      writeControl(s, s.initial);
      s.touched = false;
      showError(s, "");
      if (!same(s, was, s.value)) {
        s.sent.push({ v: s.value, at: Date.now() });
        if (typeof s.on.onChange === "function") s.on.onChange(s.value);
      }
    });
  }

  function getValue(hostId) { var s = fields.get(hostId); return s ? s.value : ""; }

  global.SGDSForms = { render: render, destroy: destroy, validate: validate, reset: reset, focus: focus, getValue: getValue };
})(window);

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
