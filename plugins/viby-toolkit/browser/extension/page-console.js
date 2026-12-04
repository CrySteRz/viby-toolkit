/* eslint-env browser */
// Records the page's console errors and warnings, uncaught errors and unhandled rejections, for
// the `console` action. content.js asks for them with a CustomEvent on the document and gets
// them back, as a JSON string, in a second one.
//
// Only tabs the agent drives get it: background.js injects it when a tab first becomes driven and
// again as each of its frames commits a navigation, never into the person's other tabs. Chromium
// injects it with world: MAIN, so `window` is the page's own. Firefox (MV2) runs it as an ordinary
// content script, so it reaches the page's console through window.wrappedJSObject and
// exportFunction, which no page Content-Security-Policy can block. Both injections can reach one
// document, so the marker below keeps it to one.
(function () {
  const REQUEST = "__viby_console_request";
  const REPLY = "__viby_console_reply";
  const MAX_ENTRIES = 200;
  const MAX_CHARS = 2000;
  const gecko = typeof window.wrappedJSObject !== "undefined" && typeof exportFunction === "function";
  const page = gecko ? window.wrappedJSObject : window;
  const marker = "__vibyConsoleCapture";
  if (window[marker]) return;
  try { Object.defineProperty(window, marker, { value: true }); } catch (e) { return; }

  let entries = [];
  let dropped = 0;
  const cut = (text) => (text.length > MAX_CHARS ? text.slice(0, MAX_CHARS) + "…" : text);
  const record = (kind, text) => {
    entries.push({ kind, text: cut(text) });
    if (entries.length > MAX_ENTRIES) {
      entries.shift();
      dropped++;
    }
  };
  const show = (value) => {
    try {
      if (typeof value === "string") return value;
      if (value && typeof value === "object") {
        if (typeof value.message === "string" && typeof value.name === "string") {
          return value.name + ": " + value.message;
        }
        const json = JSON.stringify(value);
        if (typeof json === "string") return json;
      }
      return String(value);
    } catch (e) {
      return "[unprintable value]";
    }
  };
  // console.error("%s failed: %o", a, b) prints as the console would; %c styling is dropped.
  const join = (args) => {
    const rest = Array.prototype.slice.call(args);
    let head = "";
    if (typeof rest[0] === "string") {
      head = rest.shift().replace(/%[sdifoOc%]/g, (spec) => {
        if (spec === "%%") return "%";
        if (!rest.length) return spec;
        const value = rest.shift();
        return spec === "%c" ? "" : show(value);
      });
    }
    return [head].concat(rest.map(show)).filter((part, i) => i > 0 || part !== "").join(" ");
  };

  for (const kind of ["error", "warn"]) {
    const original = page.console[kind];
    if (typeof original !== "function") continue;
    const wrapper = function () {
      try { record(kind, join(arguments)); } catch (e) { /* never break the page's console */ }
      return original.apply(this, arguments);
    };
    if (gecko) exportFunction(wrapper, page.console, { defineAs: kind });
    else page.console[kind] = wrapper;
  }
  window.addEventListener("error", (event) => {
    // Only script errors: a resource that failed to load fires a plain Event on its element.
    if (!event || typeof event.message !== "string") return;
    const where = event.filename ? " (" + event.filename + ":" + event.lineno + ":" + event.colno + ")" : "";
    record("uncaught", event.message + where);
  });
  window.addEventListener("unhandledrejection", (event) => {
    record("rejection", show(event ? event.reason : undefined));
  });
  document.addEventListener(REQUEST, (event) => {
    const reply = JSON.stringify({ entries, dropped });
    if (event && event.detail === "clear") {
      entries = [];
      dropped = 0;
    }
    document.dispatchEvent(new CustomEvent(REPLY, { detail: reply }));
  });
})();
