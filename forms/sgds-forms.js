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
