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
