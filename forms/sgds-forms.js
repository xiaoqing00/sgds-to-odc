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
