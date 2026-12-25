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
 * Exposes: window.SGDSLayout.{url, renderHeader, renderFooter, renderSkipLink, wireSkipLink, setNightMode}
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
  // - Absolute paths, #anchors, ?queries and full URLs pass through.
  // - Script URLs (javascript:, data:, vbscript:) become "#".
  function url(u, base) {
    if (u === undefined || u === null) return "";
    u = String(u).trim();
    if (!u) return "";
    if (/^(javascript|data|vbscript):/i.test(u.replace(/[\s\u0000-\u001f]/g, ""))) return "#";
    if (/^([a-z][a-z0-9+.-]*:|\/|#|\?)/i.test(u)) return u;
    if (u.indexOf("./") === 0) u = u.slice(2);
    return (base || appBase()) + u;
  }

  function host(id) {
    var h = document.getElementById(id);
    if (!h) throw new Error("SGDSLayout: container '" + id + "' not found");
    while (h.firstChild) h.removeChild(h.firstChild);
    return h;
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
   *   BaseUrl: optional root for bare screen names (default "/<AppName>/")
   * }
   */
  function renderHeader(hostId, config) {
    var c = config || {};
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
          el("sgds-dropdown-item", {}, [el("a", { href: url(pick(it, "Url"), base) || "#", text: pick(it, "Label") })])
        );
        if (isActive(it, c.ActiveItem)) groups[g].setAttribute("active", "");
      } else {
        nav.appendChild(
          el("sgds-mainnav-item", { active: isActive(it, c.ActiveItem) }, [
            el("a", { href: url(pick(it, "Url"), base) || "#", text: pick(it, "Label") })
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
        btn.addEventListener("click", function () { c.onAction(); });
      }
      nav.appendChild(btn);
    }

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
   *   BaseUrl: optional root for bare screen names (default "/<AppName>/")
   * }
   */
  function renderFooter(hostId, config) {
    var c = config || {};
    var h = host(hostId);
    var base = c.BaseUrl || appBase();
    var footer = el("sgds-footer", {
      copyrightliner: c.CopyrightLiner || "Government of Singapore",
      contacthref: url(c.ContactUrl, base) || "#",
      feedbackhref: url(c.FeedbackUrl, base) || "#",
      faqhref: url(c.FaqUrl, base),
      sitemaphref: url(c.SitemapUrl, base),
      privacyhref: url(c.PrivacyUrl, base) || "#",
      termsofusehref: url(c.TermsUrl, base) || "#"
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
      cols[col].appendChild(el("sgds-link", {}, [el("a", { href: url(pick(l, "Url"), base) || "#", text: pick(l, "Label") })]));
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

  function setNightMode(on) {
    document.documentElement.classList.toggle("sgds-night-theme", !!on);
    try { localStorage.setItem("sgds-night", on ? "1" : "0"); } catch (e) {}
  }
  // restore preference as early as possible
  try { if (localStorage.getItem("sgds-night") === "1") document.documentElement.classList.add("sgds-night-theme"); } catch (e) {}

  global.SGDSLayout = { url: url, renderHeader: renderHeader, renderFooter: renderFooter, renderSkipLink: renderSkipLink, wireSkipLink: wireSkipLink, setNightMode: setNightMode };
})(window);
