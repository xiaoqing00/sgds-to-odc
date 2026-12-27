/*!
 * SGDS Layout helper for OutSystems ODC
 * Renders <sgds-masthead>, <sgds-mainnav> and <sgds-footer> into empty
 * Containers of the SGDS_Layout block, from the block's input parameters.
 *
 * Why JS: sgds-mainnav / sgds-footer need their items as DIRECT children
 * (slots). ODC Placeholders / Lists can add wrapper <div>s, which breaks
 * slotting, so the shell is built here and the page body stays in normal
 * ODC Placeholders.
 *
 * Requires sgds-web-components.umd.min.js to be loaded first.
 * Exposes: window.SGDSLayout.{url, renderHeader, renderFooter, renderSkipLink, renderSidebar, wireSkipLink, setNightMode}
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
   *   AppName, HomeUrl, LogoUrl, LogoAlt, Fluid (bool),
   *   MenuItems: [{Label, Url, Group}]  (JSON text or array; same Group => dropdown),
   *   ActiveItem: Label or Url of current page,
   *   ActionLabel, ActionUrl, ActionVariant ("primary"|"outline"),
   *   onAction: function()   (used when ActionUrl is empty),
   *   ProfileName, ProfileText, ProfileItems: [{Label, Url, Value}],
   *   onProfile: function(value)   (for profile items without a Url),
   *   BaseUrl: optional root for bare screen names (default "/<AppName>/")
   * }
   */
  function renderHeader(hostId, config) {
    var c = config || {};
    if (unchanged(hostId, c)) return document.getElementById(hostId).querySelector("sgds-mainnav");
    var h = host(hostId);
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

    var nav = el("sgds-mainnav", { brandhref: home, fluid: !!c.Fluid }, [brand]);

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
      var btn = el("sgds-button", {
        slot: "end",
        variant: c.ActionVariant || "primary",
        href: url(c.ActionUrl, base),
        text: c.ActionLabel
      });
      if (!c.ActionUrl && typeof c.onAction === "function") {
        btn.addEventListener("click", function () { h.sgdsOn.onAction(); });
      }
      nav.appendChild(btn);
    }
    if (c.ProfileName || c.ProfileText) nav.appendChild(profile(c, h, base));

    h.appendChild(el("sgds-masthead", { fluid: !!c.Fluid }));
    h.appendChild(nav);
    return nav;
  }

  /**
   * config = {
   *   Title, Description,
   *   Links: [{Column, Label, Url}]   (JSON text or array; grouped by Column),
   *   ContactUrl, FeedbackUrl, FaqUrl, SitemapUrl, PrivacyUrl, TermsUrl,
   *   CopyrightLiner,
   *   IsSidebar: true for the light footer SGDS uses beside a side menu,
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
    var footer = el("sgds-footer", {
      tone: c.IsSidebar ? "neutral" : "",
      layout: c.IsSidebar ? "sidebar" : "",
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
    if (bar.sgdsMenuReady !== true) {
      bar.sgdsMenuReady = true;
      // As an overlay it covers the page, so close it once an item is chosen.
      bar.addEventListener("sgds-select", function () { if (global.innerWidth < 768) bar.collapsed = true; });
    }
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

  function setNightMode(on) {
    document.documentElement.classList.toggle("sgds-night-theme", !!on);
    try { localStorage.setItem("sgds-night", on ? "1" : "0"); } catch (e) {}
  }
  // restore preference as early as possible
  try { if (localStorage.getItem("sgds-night") === "1") document.documentElement.classList.add("sgds-night-theme"); } catch (e) {}

  global.SGDSLayout = { url: url, renderHeader: renderHeader, renderFooter: renderFooter, renderSkipLink: renderSkipLink, renderSidebar: renderSidebar, wireSkipLink: wireSkipLink, setNightMode: setNightMode };
})(window);

/*!
 * SGDS Forms helper for OutSystems ODC
 * Renders one SGDS form control into an empty Container of the SGDS_Field
 * block and keeps it in step with the block's input parameters.
 *
 * Why JS: SGDS controls report changes with custom events (sgds-change …)
 * that ODC widgets do not listen to, options must be DIRECT children of the
 * control, and ODC's Form.Valid does not include inputs that live in a block.
 *
 * Requires sgds-web-components.umd.min.js to be loaded first.
 * Exposes: window.SGDSForms.{render, destroy, validate, reset, focus, getValue}
 */
(function (global) {
  "use strict";

  // feedback: value of the control's hasFeedback property.
  // multi:    the value is a ";"-separated list of option values.
  var TYPES = {
    text:          { tag: "sgds-input", feedback: "both", input: "text" },
    email:         { tag: "sgds-input", feedback: "both", input: "email" },
    password:      { tag: "sgds-input", feedback: "both", input: "password" },
    tel:           { tag: "sgds-input", feedback: "both", input: "tel" },
    url:           { tag: "sgds-input", feedback: "both", input: "url" },
    number:        { tag: "sgds-input", feedback: "both", input: "number" },
    textarea:      { tag: "sgds-textarea", feedback: true },
    select:        { tag: "sgds-select", feedback: true, option: "sgds-select-option", choice: true },
    combobox:      { tag: "sgds-combo-box", feedback: true, option: "sgds-combo-box-option", choice: true },
    radio:         { tag: "sgds-radio-group", feedback: true, option: "sgds-radio", choice: true },
    checkboxgroup: { tag: "sgds-checkbox-group", feedback: true, option: "sgds-checkbox", choice: true, multi: true },
    checkbox:      { tag: "sgds-checkbox", feedback: "both", bool: true },
    switch:        { tag: "sgds-switch", bool: true },
    date:          { tag: "sgds-datepicker", feedback: true, date: true },
    daterange:     { tag: "sgds-datepicker", feedback: true, date: true, range: true },
    quantity:      { tag: "sgds-quantity-toggle", feedback: "both" },
    otp:           { tag: "sgds-otp-input", feedback: true },
    file:          { tag: "sgds-file-upload", feedback: true, file: true }
  };
  var EVENTS = ["sgds-input", "sgds-change", "sgds-change-date"];
  var ECHO_MS = 2000;
  var fields = new Map(); // host element id -> state

  // ---- small helpers ------------------------------------------------------
  function text(v) { return v === undefined || v === null ? "" : String(v); }
  function truthy(v) { return v === true || /^true$/i.test(text(v)); }
  // ODC passes 0 / "" for a number parameter that was left empty.
  function num(v) { var n = parseFloat(v); return isNaN(n) ? null : n; }
  function positive(v) { var n = num(v); return n !== null && n > 0 ? n : null; }

  function parse(json) {
    if (Array.isArray(json)) return json;
    try { var v = JSON.parse(json || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  // ODC's JSONSerialize keeps attribute names (Label, Value); accept camelCase too.
  function pick(o, name) {
    return o[name] !== undefined ? o[name] : o[name.charAt(0).toLowerCase() + name.slice(1)];
  }

  // "2026-12-25" <-> "25/12/2026"
  function isoToSgds(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    return m && m[1] !== "1900" ? m[3] + "/" + m[2] + "/" + m[1] : ""; // 1900-01-01 is ODC's NullDate()
  }
  function sgdsToIso(d) {
    var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(d.trim());
    if (!m) return "";
    var date = new Date(+m[3], +m[2] - 1, +m[1]);
    return date.getMonth() === +m[2] - 1 && date.getDate() === +m[1] ? m[3] + "-" + m[2] + "-" + m[1] : "";
  }
  function showDate(iso) { return isoToSgds(iso) || iso; }

  // ---- values -------------------------------------------------------------
  // Option values are swapped for fixed-length keys inside the control. SGDS
  // checkbox groups match values by substring, so "1" would also tick "10".
  function keyOf(s, value) {
    if (!s.keys.has(value)) {
      var k = "k" + String(s.keys.size + 1).padStart(5, "0");
      s.keys.set(value, k);
      s.values.set(k, value);
    }
    return s.keys.get(value);
  }
  function split(v) { return v ? v.split(";").map(function (x) { return x.trim(); }).filter(Boolean) : []; }

  function toControl(s, v) {
    var t = s.type;
    if (t.date) return split(v).map(isoToSgds).filter(Boolean).join(" - ");
    if (t.choice) return (s.multi ? split(v) : v ? [v] : []).map(function (x) { return keyOf(s, x); }).join(";");
    return v;
  }
  function readControl(s) {
    var t = s.type, el = s.el;
    if (t.bool) return el.checked ? "true" : "false";
    if (t.file) return Array.from(el.files || []).map(function (f) { return f.name; }).join(";");
    var v = text(el.value);
    if (t.date) {
      var parts = v ? v.split(" - ").map(sgdsToIso) : [];
      return parts.length === (t.range ? 2 : 1) && parts.every(Boolean) ? parts.join(";") : "";
    }
    if (t.choice) return (v ? v.split(";") : []).map(function (k) { return s.values.has(k) ? s.values.get(k) : k; }).join(";");
    return v;
  }
  function writeControl(s, v) {
    if (s.type.file) return; // browsers do not allow a file input to be pre-filled
    s.value = v;
    if (s.type.bool) s.el.checked = truthy(v);
    else if (s.type.tag === "sgds-quantity-toggle") s.el.value = num(v) || 0;
    else {
      var next = toControl(s, v);
      // SGDS keeps showing the old label when a select has no matching option.
      if (s.type.tag === "sgds-select" && s.el.value !== next) s.el.displayValue = "";
      s.el.value = next;
    }
  }
  function same(s, a, b) {
    if (s.type.bool) return truthy(a) === truthy(b);
    if (s.type.tag === "sgds-quantity-toggle") return (num(a) || 0) === (num(b) || 0);
    if (s.multi) return split(a).sort().join(";") === split(b).sort().join(";");
    return a === b;
  }

  // ---- validation ---------------------------------------------------------
  function check(s) {
    var c = s.config, v = s.value, t = s.type;
    var name = c.Label ? c.Label : "This field";
    if (truthy(c.IsDisabled)) return "";
    var raw = t.date ? text(s.el.value) : "";
    if (t.date && !v && raw && !/^DD\/MM\/YYYY( - DD\/MM\/YYYY)?$/.test(raw))
      return t.range ? "Enter a start and end date, for example 01/12/2026 - 25/12/2026" : "Enter a valid date, for example 25/12/2026";
    var empty = t.bool ? !truthy(v) : t.file ? !(s.el.files || []).length : !v.trim();
    if (empty) {
      if (!truthy(c.IsRequired)) return "";
      if (c.RequiredMessage) return c.RequiredMessage;
      if (t.choice) return "Select an option for " + name;
      if (t.bool) return "Tick this box to continue";
      if (t.file) return "Choose a file to upload";
      if (t.date) return "Enter a date for " + name;
      return "Enter " + name;
    }
    var min = text(c.Min), max = text(c.Max);
    if (t.date) {
      var ds = v.split(";"), last = ds[ds.length - 1];
      if (min && ds[0] < min) return "Enter a date on or after " + showDate(min);
      if (max && last > max) return "Enter a date on or before " + showDate(max);
      return "";
    }
    if (t.input === "number" || t.tag === "sgds-quantity-toggle") {
      var n = num(v);
      if (n === null) return "Enter a number";
      if (num(min) !== null && n < num(min)) return "Enter " + num(min) + " or more";
      if (num(max) !== null && n > num(max)) return "Enter " + num(max) + " or less";
      return "";
    }
    if (t.file) {
      var mb = positive(c.MaxFileMB);
      var big = mb && Array.from(s.el.files).find(function (f) { return f.size > mb * 1048576; });
      return big ? big.name + " is larger than " + mb + " MB" : "";
    }
    if (t.tag === "sgds-otp-input") {
      var len = positive(c.MaxLength) || 6;
      return v.length < len ? "Enter all " + len + " digits" : "";
    }
    if (t.input || t.tag === "sgds-textarea") {
      if (positive(c.MinLength) && v.length < c.MinLength) return "Enter at least " + c.MinLength + " characters";
      if (positive(c.MaxLength) && v.length > c.MaxLength) return "Enter no more than " + c.MaxLength + " characters";
      if (t.input === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Enter an email address, for example name@example.com";
      if (t.input === "url" && !/^https?:\/\/[^\s]+$/i.test(v)) return "Enter a web address that starts with https://";
      if (c.Pattern) {
        try {
          if (!new RegExp("^(?:" + c.Pattern + ")$").test(v)) return c.PatternMessage || "Check the format of " + name;
        } catch (e) { console.error("SGDSForms: Pattern is not a valid expression:", c.Pattern); }
      }
    }
    return "";
  }

  function showError(s, message) {
    s.error = message;
    if (!s.type.feedback) return;
    s.el.invalidFeedback = message;
    if (s.type.date) s.el.setInvalid(!!message); // also updates the inner input
    else s.el.invalid = !!message;
  }

  // ---- mouse presses ------------------------------------------------------
  // The browser only sends a click when the button goes down and up on the same
  // element. If the page moves in between, the click is lost. So messages that
  // appear on leaving a field wait until the button is up, and an option that
  // moved away under a still pointer is picked anyway.
  var press = null; // { x, y, option, waiting }
  var OPTIONS = "sgds-select-option,sgds-combo-box-option";
  var STILL_PX = 5;

  function afterPress(fn) { if (press) press.waiting.push(fn); else fn(); }

  function release(e) {
    var p = press;
    if (!p) return;
    press = null;
    var still = e && e.type === "mouseup" && Math.abs(e.clientX - p.x) <= STILL_PX && Math.abs(e.clientY - p.y) <= STILL_PX;
    var clicked = false;
    var seen = function (c) { if (c.composedPath().indexOf(p.option) >= 0) clicked = true; };
    if (p.option) document.addEventListener("click", seen, true);
    setTimeout(function () { // the click follows mouseup before any timer runs
      document.removeEventListener("click", seen, true);
      if (still && p.option && !clicked && p.option.isConnected && !p.option.disabled) p.option.click();
      p.waiting.forEach(function (fn) { fn(); });
    }, 0);
  }

  document.addEventListener("mousedown", function (e) {
    release();
    if (e.button !== 0) return;
    var option = e.composedPath().find(function (n) { return n.matches && n.matches(OPTIONS); });
    var ours = option && Array.from(fields.values()).some(function (s) { return e.composedPath().indexOf(s.el) >= 0; });
    press = { x: e.clientX, y: e.clientY, option: ours ? option : null, waiting: [] };
  }, true);
  ["mouseup", "dragend"].forEach(function (n) { document.addEventListener(n, release, true); });
  // The button was let go outside the window.
  document.addEventListener("mousemove", function (e) { if (press && !(e.buttons & 1)) release(); }, true);
  global.addEventListener("blur", function () { release(); });

  // ---- events -------------------------------------------------------------
  function emitFiles(s) {
    if (typeof s.on.onFiles !== "function") return;
    var run = ++s.fileRun;
    var tooBig = !!check(s);
    var files = tooBig ? [] : Array.from(s.el.files || []);
    Promise.all(files.map(function (f) {
      return new Promise(function (ok, fail) {
        var r = new FileReader();
        r.onerror = function () { fail(r.error); };
        r.onload = function () {
          ok({ Name: f.name, ContentType: f.type, Size: f.size, Base64: String(r.result).replace(/^[^,]*,?/, "") });
        };
        r.readAsDataURL(f);
      });
    })).then(function (list) {
      if (run === s.fileRun && s.live) s.on.onFiles(JSON.stringify(list));
    }).catch(function () {
      if (run === s.fileRun && s.live) showError(s, "We could not read this file. Choose it again");
    });
  }

  function changed(s, e) {
    if (!s.live || e.target !== s.el) return; // ignore events from child checkboxes
    var v = readControl(s);
    // Selects and date pickers also fire when the value is set from ODC;
    // only a value the user changed goes back out.
    if (!s.type.file && same(s, v, s.value)) {
      if (e.type === "sgds-change" && s.touched) afterPress(function () { if (s.live) showError(s, check(s)); });
      return;
    }
    s.value = v;
    s.touched = true;
    var typing = e.type === "sgds-input";
    if (!typing || s.error) showError(s, typing && s.type.tag === "sgds-otp-input" ? "" : check(s));
    if (s.type.file) return emitFiles(s);
    s.sent.push({ v: v, at: Date.now() });
    if (typeof s.on.onChange === "function") s.on.onChange(v);
  }

  function left(s) {
    // Wait a tick: focus may only be moving inside the control, or the
    // browser window lost focus because a file dialog opened.
    setTimeout(function () {
      afterPress(function () {
        if (!s.live || s.host.contains(document.activeElement)) return;
        if (s.type.date || s.touched || truthy(s.config.IsRequired)) showError(s, s.error || check(s));
        s.touched = true;
        if (typeof s.on.onBlur === "function") s.on.onBlur();
      });
    }, 0);
  }

  // Selects and date pickers take focus back whenever their menu closes, even
  // when it closes because the user clicked into another field.
  function keepFocusAway(s) {
    var inner = { "sgds-select": "input.form-control", "sgds-datepicker": "sgds-datepicker-input" }[s.type.tag];
    if (!inner) return;
    s.el.addEventListener("sgds-hide", function (e) {
      if (e.target !== s.el || !e.detail || !e.detail.isOutside) return;
      var n = s.el.shadowRoot.querySelector(inner);
      if (!n) return;
      n.focus = function () {};
      setTimeout(function () { delete n.focus; }, 0); // SGDS asks for focus before any timer runs
    });
  }

  // A select is not a text box, but SGDS only blocks key presses. Dictation,
  // paste and phone keyboards could still change the label.
  function blockTyping(s) {
    if (s.type.tag !== "sgds-select") return;
    s.el.addEventListener("beforeinput", function (e) { e.preventDefault(); });
    s.el.updateComplete.then(function () {
      var n = s.el.shadowRoot.querySelector("input.form-control");
      if (n) n.inputMode = "none"; // no on-screen keyboard over the options
    });
  }

  // ---- rendering ----------------------------------------------------------
  function buildOptions(s) {
    var json = JSON.stringify(parse(s.config.Options));
    if (json === s.optionsJson) return false;
    s.optionsJson = json;
    s.el.replaceChildren.apply(s.el, JSON.parse(json).map(function (o) {
      var node = document.createElement(s.type.option);
      node.textContent = text(pick(o, "Label"));
      node.setAttribute("value", keyOf(s, text(pick(o, "Value"))));
      if (truthy(pick(o, "IsDisabled"))) node.setAttribute("disabled", "");
      if (s.type.tag === "sgds-combo-box" && s.multi) node.setAttribute("checkbox", "");
      return node;
    }));
    return true;
  }

  function apply(s) {
    var c = s.config, el = s.el, t = s.type;
    var set = function (prop, v) { if (el[prop] !== v) el[prop] = v; };
    if (t.bool) {
      if (el.textContent !== text(c.Label)) el.textContent = text(c.Label);
    } else set("label", text(c.Label));
    if (t.tag !== "sgds-switch") {
      set("hintText", text(c.HintText));
      set("required", truthy(c.IsRequired));
      set("noValidate", true); // this file validates, so messages are the same everywhere
      set("hasFeedback", t.feedback);
    }
    set("name", text(c.Name) || s.id);
    set("disabled", truthy(c.IsDisabled));
    if (c.Size) set("size", c.Size);
    if (t.input || t.tag === "sgds-textarea" || t.tag === "sgds-quantity-toggle") set("readonly", truthy(c.IsReadOnly));
    if (t.input || t.tag === "sgds-textarea" || t.tag === "sgds-select" || t.tag === "sgds-combo-box") set("placeholder", text(c.Placeholder));
    if (t.input) {
      set("type", t.input);
      if (c.Autocomplete) set("autocomplete", c.Autocomplete);
    }
    if (t.input === "number" || t.tag === "sgds-quantity-toggle") {
      set("min", num(c.Min) === null ? undefined : num(c.Min));
      set("max", num(c.Max) === null ? undefined : num(c.Max));
      if (positive(c.Step)) set("step", positive(c.Step));
    }
    if (t.tag === "sgds-textarea") {
      if (positive(c.Rows)) set("rows", positive(c.Rows));
      if (positive(c.MaxLength)) set("maxlength", positive(c.MaxLength)); // shows the counter
    }
    if (t.tag === "sgds-otp-input" && positive(c.MaxLength)) set("length", positive(c.MaxLength));
    if (t.tag === "sgds-combo-box") { set("multiSelect", s.multi); set("clearable", true); }
    if (t.date) {
      set("mode", t.range ? "range" : "single");
      set("minDate", c.Min ? c.Min + "T00:00:00" : "");
      set("maxDate", c.Max ? c.Max + "T23:59:59" : "");
    }
    if (t.file) {
      set("multiple", truthy(c.IsMultiple));
      set("accept", text(c.Accept));
      set("variant", "drag-and-drop");
    }
  }

  /**
   * Creates the control, or updates it in place when called again (so focus
   * and what the user is typing are kept). Call from OnReady and
   * OnParametersChanged.
   */
  function render(hostId, config, handlers) {
    var c = config || {};
    var typeName = text(c.Type || "text").toLowerCase();
    var type = TYPES[typeName];
    if (!type) throw new Error("SGDSForms: unknown Type '" + c.Type + "'. Use one of: " + Object.keys(TYPES).join(", "));
    if (!customElements.get(type.tag)) throw new Error("SGDSForms: load sgds-web-components before sgds-forms");
    var host = document.getElementById(hostId);
    if (!host) throw new Error("SGDSForms: container '" + hostId + "' not found");

    var multi = !!type.multi || (typeName === "combobox" && truthy(c.IsMultiple));
    var s = fields.get(hostId);
    var value = text(c.Value);
    if (s && (s.host !== host || s.typeName !== typeName || s.multi !== multi)) { destroy(hostId); s = null; }

    if (!s) {
      s = {
        id: hostId, host: host, typeName: typeName, type: type, multi: multi, live: true,
        el: document.createElement(type.tag), config: c, on: handlers || {},
        value: type.bool ? "false" : "", param: value, initial: value, error: "", errorParam: "",
        touched: false, sent: [], fileRun: 0, optionsJson: null, keys: new Map(), values: new Map()
      };
      fields.set(hostId, s);
      apply(s);
      if (type.choice) buildOptions(s);
      if (value) writeControl(s, value);
      s.onEvent = function (e) { changed(s, e); };
      s.onLeave = function () { left(s); };
      EVENTS.forEach(function (n) { s.el.addEventListener(n, s.onEvent); });
      s.el.addEventListener("focusout", s.onLeave);
      keepFocusAway(s); // before the control is on the page, so this runs ahead of SGDS
      host.replaceChildren(s.el);
      blockTyping(s);
    } else {
      s.config = c;
      s.on = handlers || s.on;
      apply(s);
      var rebuilt = type.choice && buildOptions(s);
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
          if (type.date) return recreate(s, c, value).el;
          writeControl(s, value);
          s.touched = false;
          showError(s, "");
        }
      }
      if (rebuilt) resync(s);
    }

    var err = text(c.ErrorMessage);
    if (err !== s.errorParam) { s.errorParam = err; showError(s, err); }
    return s.el;
  }

  // The SGDS calendar only reads its value when it is created, so a new date
  // from ODC needs a new control; otherwise the calendar shows the old date.
  function recreate(s, config, value) {
    var initial = s.initial;
    destroy(s.id);
    render(s.id, Object.assign({}, config, { Value: value }), s.on);
    var fresh = fields.get(s.id);
    fresh.initial = initial;
    fresh.config = config;
    fresh.param = text(config.Value);
    return fresh;
  }

  // A combo box drops a value that is not in its options yet (for example
  // when an aggregate loads late). Put it back once the new options are in.
  function resync(s) {
    var want = s.value;
    setTimeout(function () {
      if (s.live && s.value === want && !same(s, readControl(s), want)) writeControl(s, want);
    }, 50);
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
      if (s.type.file) {
        var fresh = { c: s.config, on: s.on };
        destroy(s.id);
        render(s.id, fresh.c, fresh.on);
        if (typeof fresh.on.onFiles === "function") fresh.on.onFiles("[]");
        return;
      }
      var was = s.value;
      if (s.type.date) s = recreate(s, s.config, s.initial);
      else writeControl(s, s.type.bool ? (truthy(s.initial) ? "true" : "false") : s.initial);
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
