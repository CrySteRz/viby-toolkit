/* eslint-env browser */
// Cross-browser shim: Chromium exposes chrome.* (promise-based in MV3), while
// Firefox and Safari expose browser.*.
if (typeof globalThis.browser === "undefined" && typeof globalThis.chrome !== "undefined") {
  globalThis.browser = globalThis.chrome;
}
const FAB_IS_GECKO = typeof window.wrappedJSObject !== "undefined";
function roundMs(value) {
  return Math.round(value * 100) / 100;
}

function runInPageWorld(code) {
  return new Promise((resolve) => {
    try {
      const pageWin = window.wrappedJSObject;
      if (!pageWin) {
        runInPageWorldViaScriptElement(code).then(resolve);
        return;
      }
      // The body runs once, as an async function, so `await` works; the page world
      // stores the settled result under a one-off key that this content script polls.
      const resultKey = '__fab_eval_' + Date.now() + '_' + Math.random().toString(36).slice(2);
      pageWin.eval(
        '(async function(){' + code + '\n})().then(function(r){' +
        'window["' + resultKey + '"]=JSON.stringify({ok:true,value:r})' +
        '}).catch(function(e){' +
        'window["' + resultKey + '"]=JSON.stringify({ok:false,error:(e&&e.message)||String(e)})' +
        '})'
      );
      let attempts = 0;
      const poll = () => {
        let raw;
        try { raw = pageWin[resultKey]; } catch(e) { raw = undefined; }
        if (raw && raw !== 'null') {
          try { delete pageWin[resultKey]; } catch(e) {}
          try { resolve(JSON.parse(raw)); } catch(e) { resolve({ok:true, value: raw}); }
          return;
        }
        if (++attempts > 150) { resolve({ok:false, error:'timeout'}); return; }
        setTimeout(poll, 20);
      };
      setTimeout(poll, 0);
    } catch (e) {
      resolve({ ok: false, error: e.message || String(e) });
    }
  });
}

// Page-world evaluation for browsers without Firefox Xray wrappers (Chromium,
// Safari). Injects an inline <script>, which is subject to the page CSP, and
// passes the serialized result back through a DOM CustomEvent.
function runInPageWorldViaScriptElement(code) {
  return new Promise((resolve) => {
    const eventName = '__fab_result_' + Date.now() + '_' + Math.random().toString(36).slice(2);
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      document.removeEventListener(eventName, onResult);
      resolve(value);
    };
    const onResult = (event) => {
      try { finish(JSON.parse(event.detail)); } catch (e) { finish({ ok: false, error: 'Unparseable page-world result' }); }
    };
    document.addEventListener(eventName, onResult);
    const source = '(function(){' +
      'var emit=function(v){document.dispatchEvent(new CustomEvent(' + JSON.stringify(eventName) + ',{detail:JSON.stringify(v)}));};' +
      'var ser=function(r){if(r===undefined)return null;try{return JSON.parse(JSON.stringify(r));}catch(e){return String(r);}};' +
      'try{Promise.resolve((async function(){' + code + '\n})()).then(function(r){emit({ok:true,value:ser(r)});},function(e){emit({ok:false,error:(e&&e.message)||String(e)});});}' +
      'catch(e){emit({ok:false,error:(e&&e.message)||String(e)});}' +
      '})();';
    const script = document.createElement('script');
    script.textContent = source;
    (document.head || document.documentElement).appendChild(script);
    script.remove();
    setTimeout(() => finish({ ok: false, error: 'Page-world script did not run (blocked by the page Content-Security-Policy?)' }), 3000);
  });
}

function simulateEnterKey(el) {
  const opts = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true };
  el.dispatchEvent(new KeyboardEvent('keydown', opts));
  el.dispatchEvent(new KeyboardEvent('keypress', opts));
  el.dispatchEvent(new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertParagraph' }));
  el.dispatchEvent(new InputEvent('input', { bubbles: true, cancelable: false, inputType: 'insertParagraph' }));
  el.dispatchEvent(new KeyboardEvent('keyup', opts));
}

function contentEditableInsertText(el, text, clear) {
  try {
    // Firefox needs page-world objects (Xray wrappers hide content-script
    // events from page frameworks). Chromium and Safari share DOM event objects
    // across worlds, so the content-script window works directly.
    const pageWin = window.wrappedJSObject || window;
    const cloneInto = typeof globalThis.cloneInto === 'function'
      ? globalThis.cloneInto
      : (value) => value;
    el.focus();
    const sel = window.getSelection();

    function clearViaExecCommand() {
      sel.selectAllChildren(el);
      pageWin.document.execCommand('delete', false, null);
    }

    const hasNewlines = text.includes('\n');
    const lines = hasNewlines ? text.split('\n') : null;

    // Strategy 1: beforeinput events via cloneInto (page-world events that Lexical etc. can read)
    // Must check defaultPrevented to know if a framework actually handled the event
    try {
      if (clear) {
        sel.selectAllChildren(el);
        const delOpts = cloneInto({ bubbles: true, cancelable: true, inputType: 'deleteContentBackward' }, pageWin);
        const delEv = new pageWin.InputEvent('beforeinput', delOpts);
        el.dispatchEvent(delEv);
      }
      let anyPrevented = false;
      if (!hasNewlines) {
        const textOpts = cloneInto({ bubbles: true, cancelable: true, inputType: 'insertText', data: text }, pageWin);
        const ev = new pageWin.InputEvent('beforeinput', textOpts);
        el.dispatchEvent(ev);
        anyPrevented = ev.defaultPrevented;
      } else {
        for (let i = 0; i < lines.length; i++) {
          if (i > 0) {
            const paraOpts = cloneInto({ bubbles: true, cancelable: true, inputType: 'insertParagraph' }, pageWin);
            const pEv = new pageWin.InputEvent('beforeinput', paraOpts);
            el.dispatchEvent(pEv);
            if (pEv.defaultPrevented) anyPrevented = true;
          }
          if (lines[i].length > 0) {
            const textOpts = cloneInto({ bubbles: true, cancelable: true, inputType: 'insertText', data: lines[i] }, pageWin);
            const tEv = new pageWin.InputEvent('beforeinput', textOpts);
            el.dispatchEvent(tEv);
            if (tEv.defaultPrevented) anyPrevented = true;
          }
        }
      }
      if (anyPrevented) {
        const paraCount = el.querySelectorAll('p').length;
        return { ok: true, text: el.textContent, paragraphs: paraCount > 0 ? paraCount : undefined };
      }
    } catch (e) { /* cloneInto/beforeinput not available */ }

    // Strategy 2: execCommand (works for Draft.js, TinyMCE, ProseMirror, simple contenteditable)
    if (clear) clearViaExecCommand();
    else sel.collapseToEnd();

    if (!hasNewlines) {
      const ok = pageWin.document.execCommand('insertText', false, text);
      if (!ok) return { ok: false, error: 'execCommand returned false' };
      return { ok: true, text: el.textContent };
    }
    for (let i = 0; i < lines.length; i++) {
      if (i > 0) pageWin.document.execCommand('insertParagraph', false, null);
      if (lines[i].length > 0) pageWin.document.execCommand('insertText', false, lines[i]);
    }
    return { ok: true, text: el.textContent };
  } catch (e) {
    return { ok: false, error: e.message || String(e) };
  }
}

function querySelectorDeep(root, selector, opts = {}) {
  const { preferVisible = true, all = false } = opts;
  const results = [];
  function search(node) {
    try {
      const matches = node.querySelectorAll(selector);
      for (const m of matches) results.push(m);
    } catch (e) {}
    const children = node.querySelectorAll('*');
    for (const child of children) {
      if (child.shadowRoot) search(child.shadowRoot);
    }
    if (node.shadowRoot) search(node.shadowRoot);
  }
  search(root);
  if (all) return results;
  if (!preferVisible || results.length <= 1) return results[0] || null;
  const visible = results.find(el => isElementVisible(el));
  return visible || results[0];
}

function findEditableInShadow(el) {
  if (!el || !el.shadowRoot) return null;
  const sr = el.shadowRoot;
  const textarea = sr.querySelector('textarea');
  if (textarea) return textarea;
  const input = sr.querySelector('input:not([type=hidden])');
  if (input) return input;
  const ce = sr.querySelector('[contenteditable=true]');
  if (ce) return ce;
  for (const child of sr.querySelectorAll('*')) {
    if (child.shadowRoot) {
      const found = findEditableInShadow(child);
      if (found) return found;
    }
  }
  return null;
}

function textIncludes(haystack, needleLower) {
  return haystack && needleLower && haystack.toLowerCase().includes(needleLower);
}

function normalizeText(text) {
  return String(text || '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function escapeCssAttrValue(value) {
  return String(value || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function collectUniqueText(texts, maxLen = 200) {
  const seen = new Set();
  const result = [];
  for (const text of texts || []) {
    const trimmed = String(text || '').replace(/\s+/g, ' ').trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed.slice(0, maxLen));
  }
  return result;
}

function findAssociatedLabelText(el) {
  if (!el || !el.tagName) return [];
  const texts = [];
  if (el.labels && el.labels.length) {
    for (const label of el.labels) {
      texts.push(label.innerText || label.textContent || '');
    }
  }
  if (el.id) {
    const explicitLabel = document.querySelector(`label[for="${escapeCssAttrValue(el.id)}"]`);
    if (explicitLabel) texts.push(explicitLabel.innerText || explicitLabel.textContent || '');
  }
  const closestLabel = el.closest ? el.closest('label') : null;
  if (closestLabel) texts.push(closestLabel.innerText || closestLabel.textContent || '');
  if (el.nextElementSibling) texts.push(el.nextElementSibling.innerText || el.nextElementSibling.textContent || '');
  if (el.previousElementSibling) texts.push(el.previousElementSibling.innerText || el.previousElementSibling.textContent || '');
  if (el.parentElement) texts.push(el.parentElement.innerText || el.parentElement.textContent || '');
  return collectUniqueText(texts, 120);
}

// A password field's value never leaves the page: snapshots carry its length only.
function visibleValue(el) {
  if (!el || typeof el.value !== "string" || !el.value) return "";
  if (el.type === "password") return "\u2022".repeat(Math.min(el.value.length, 12));
  return el.value;
}

function collectElementTextCandidates(el) {
  if (!el) return [];
  const texts = [
    el.innerText,
    el.textContent,
    visibleValue(el),
    el.getAttribute && el.getAttribute('aria-label'),
    el.getAttribute && el.getAttribute('placeholder'),
    el.getAttribute && el.getAttribute('title'),
    el.getAttribute && el.getAttribute('alt'),
  ];
  if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') {
    texts.push(...findAssociatedLabelText(el));
  }
  return collectUniqueText(texts, 200);
}

function textMatchScore(candidateText, queryText) {
  const candidate = normalizeText(candidateText);
  const query = normalizeText(queryText);
  if (!candidate || !query) return -1;
  if (candidate === query) return 100;
  if (candidate.startsWith(`${query} `) || candidate.endsWith(` ${query}`) || candidate.includes(` ${query} `)) {
    return 90;
  }
  if (query.length >= 5 && candidate.includes(query)) return 70;
  return -1;
}

function resolveTextTarget(el) {
  if (!el) return null;
  if (el.tagName === 'LABEL') return el;
  if (el.closest) {
    const label = el.closest('label');
    if (label) return label;
  }
  if (el.tagName === 'INPUT' && (el.type === 'radio' || el.type === 'checkbox')) return el;
  const clickable = findClickableParent(el, 6);
  if (clickable) return clickable;
  return el;
}

function isElementVisible(el) {
  if (!el) return false;
  const rect = el.getBoundingClientRect();
  // Must have non-zero dimensions
  if (rect.width === 0 || rect.height === 0) return false;
  // Must be within viewport (or at least partially)
  if (rect.bottom < 0 || rect.top > window.innerHeight) return false;
  // Check computed style
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
  return true;
}

// Laid out and not hidden, wherever it is on the page. Snapshots, interactables and text
// matching use this so a control below the fold is still found; being on screen
// (isElementVisible) only breaks ties in text matching.
function isRendered(el) {
  if (!el) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;
  const style = window.getComputedStyle(el);
  return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
}

function findByText(text) {
  if (!text) return null;
  const root = document.body || document.documentElement;
  if (!root) return null;

  let best = null;
  let bestScore = -1;

  function consider(el, sourceText = null) {
    const target = resolveTextTarget(el);
    if (!target || !isRendered(target)) return;
    const candidateTexts = sourceText ? [sourceText, ...collectElementTextCandidates(target)] : collectElementTextCandidates(target);
    let score = -1;
    for (const candidateText of candidateTexts) {
      score = Math.max(score, textMatchScore(candidateText, text));
    }
    if (score < 0) return;
    if (isInteractable(target) || target.tagName === 'LABEL') score += 5;
    if (target === el) score += 1;
    if (isElementVisible(target)) score += 3;
    if (score > bestScore) {
      best = target;
      bestScore = score;
    }
  }

  const preferred = root.querySelectorAll('label, button, a, [role="button"], [onclick], input:not([type="hidden"]), textarea, select, [aria-label], [contenteditable="true"]');
  for (const el of preferred) {
    consider(el);
  }

  function walkNode(node) {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let textNode = walker.nextNode();
    while (textNode) {
      if (textIncludes(textNode.nodeValue, normalizeText(text))) {
        const el = textNode.parentElement || textNode.parentNode;
        if (el) consider(el, textNode.nodeValue);
      }
      textNode = walker.nextNode();
    }
    const allEls = node.querySelectorAll('*');
    for (const el of allEls) {
      if (el.shadowRoot) walkNode(el.shadowRoot);
    }
  }

  walkNode(root);
  return best;
}

function summarizeElementCandidate(el, matchedBy) {
  return {
    matchedBy,
    selector: getSelector(el),
    ...elementSummary(el)
  };
}

function collectFallbackCandidates(root, selector) {
  const candidates = [];
  const seen = new Set();

  for (const fb of generateSelectorFallbacks(selector)) {
    try {
      const directMatches = Array.from(root.querySelectorAll(fb));
      for (const el of directMatches) {
        if (!seen.has(el)) {
          seen.add(el);
          candidates.push(summarizeElementCandidate(el, fb));
        }
      }

      const deepMatches = querySelectorDeep(root, fb, { preferVisible: false, all: true }) || [];
      for (const el of deepMatches) {
        if (!seen.has(el)) {
          seen.add(el);
          candidates.push(summarizeElementCandidate(el, fb));
        }
      }
    } catch (e) {}
  }

  const textMatch = selector.match(/["']([^"']+)["']/);
  if (textMatch) {
    const el = findByText(textMatch[1]);
    if (el && !seen.has(el)) {
      candidates.push(summarizeElementCandidate(el, `text:${textMatch[1]}`));
    }
  }

  candidates.sort((a, b) => {
    const av = a.rect && a.rect.width > 0 && a.rect.height > 0 ? 1 : 0;
    const bv = b.rect && b.rect.width > 0 && b.rect.height > 0 ? 1 : 0;
    return bv - av;
  });

  return candidates.slice(0, 8);
}

function resolveElementDetailed(params) {
  const root = document;
  if (params.selector) {
    const el = root.querySelector(params.selector);
    if (el) {
      if (!params._preferVisible) return { element: el, matchType: "selector" };
      const all = root.querySelectorAll(params.selector);
      if (all.length <= 1) return { element: el, matchType: "selector" };
      for (const candidate of all) {
        if (isElementVisible(candidate)) return { element: candidate, matchType: "selector" };
      }
      return { element: el, matchType: "selector" };
    }
    const deep = querySelectorDeep(root, params.selector, { preferVisible: true });
    if (deep) return { element: deep, matchType: "selector" };
  }

  if (params.text) {
    const el = findByText(params.text);
    if (el) return { element: el, matchType: "text" };
  }

  if (Number.isFinite(params.x) && Number.isFinite(params.y)) {
    const el = document.elementFromPoint(params.x, params.y);
    if (el) return { element: el, matchType: "coordinates" };
  }

  if (params.selector && params.smartFallback !== false) {
    const fallbackCandidates = collectFallbackCandidates(root, params.selector);
    if (fallbackCandidates.length > 0) {
      return {
        element: null,
        matchType: "fallback",
        fallbackRequestedFor: params.selector,
        fallbackCandidates,
      };
    }
  }

  return { element: null, matchType: "none" };
}

function resolveElement(params) {
  return resolveElementDetailed(params).element;
}

function generateSelectorFallbacks(selector) {
  const fallbacks = [];

  // If it's an ID selector, try as class or name
  if (selector.startsWith('#')) {
    const id = selector.slice(1);
    fallbacks.push(`[id*="${id}"]`);  // Partial ID match
    fallbacks.push(`.${id}`);          // As class
    fallbacks.push(`[name="${id}"]`);  // As name
  }

  // If it's a class selector, try partial match
  if (selector.startsWith('.')) {
    const cls = selector.slice(1).split('.')[0];
    fallbacks.push(`[class*="${cls}"]`);
  }

  // If it's an attribute selector, try variations
  const attrMatch = selector.match(/\[(\w+)=["']?([^"'\]]+)["']?\]/);
  if (attrMatch) {
    const [, attr, value] = attrMatch;
    fallbacks.push(`[${attr}*="${value}"]`);  // Contains
    fallbacks.push(`[${attr}^="${value}"]`);  // Starts with
  }

  // Try aria-label if selector looks like a button/link
  if (selector.includes('button') || selector.includes('btn') || selector.includes('link')) {
    const textPart = selector.match(/[.#]([a-z-]+)/i);
    if (textPart) {
      const label = textPart[1].replace(/[-_]/g, ' ');
      fallbacks.push(`[aria-label*="${label}" i]`);
    }
  }

  return fallbacks;
}

function elementSummary(el) {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  return {
    tag: el.tagName,
    id: el.id || null,
    classes: el.className || null,
    text: el.innerText ? el.innerText.slice(0, 200) : null,
    rect: {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height
    }
  };
}

// "div#modal "Accept cookies"": enough of an element for the model to find it in a snapshot.
function describeElement(el) {
  const tag = String(el.tagName || "element").toLowerCase();
  const firstClass = typeof el.className === "string" ? el.className.trim().split(/\s+/)[0] : "";
  const name = tag + (el.id ? "#" + el.id : firstClass ? "." + firstClass : "");
  const text = String(el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
  if (!text) return name;
  return name + " \"" + (text.length > 40 ? text.slice(0, 40).trimEnd() + "…" : text) + "\"";
}

// The element a person's click at the target's centre would land on, when that is not the
// target: null means the click may go ahead. A hit inside the target, a label for it, the shadow
// host it lives in, or a centre outside the viewport (no hit) all count as the target.
function clickCoverer(target) {
  const rect = target.getBoundingClientRect();
  if (!rect.width && !rect.height) return null;
  const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
  if (!hit || hit === target || target.contains(hit)) return null;
  // A target that ignores the pointer (an icon or text inside a button) passes a person's click to
  // what lies under it; when that is its own ancestor, the click lands where it would bubble anyway.
  if (hit.contains(target) && typeof getComputedStyle === "function" && getComputedStyle(target).pointerEvents === "none") return null;
  const label = hit.closest ? hit.closest("label") : null;
  if (label && (label.control === target || label.contains(target))) return null;
  for (let root = target.getRootNode ? target.getRootNode() : null; root && root.host; root = root.host.getRootNode()) {
    if (root.host === hit) return null;
  }
  return hit;
}

async function handleClick(params) {
  const resolved = resolveElementDetailed(params || {});
  if (resolved.matchType === "fallback") {
    return {
      clicked: false,
      requiresDisambiguation: true,
      reason: `Exact selector not found: ${resolved.fallbackRequestedFor}`,
      requestedSelector: resolved.fallbackRequestedFor,
      fallbackCandidates: resolved.fallbackCandidates,
    };
  }

  const target = resolved.element;
  if (!target) throw new Error("Element not found");
  if (params.scrollIntoView !== false && target.scrollIntoView) {
    target.scrollIntoView({ block: "center", inline: "center" });
  }
  // By selector or text, refuse what a person could not click: the x/y click hits what is there.
  if (resolved.matchType !== "coordinates") {
    const coverer = clickCoverer(target);
    if (coverer) {
      const named = params.selector || `text "${params.text}"`;
      throw new Error(`${named} is covered by ${describeElement(coverer)} at its click point; dismiss or act on the covering element first (it is often a dialog, banner or sticky header).`);
    }
  }
  if (target.focus) target.focus({ preventScroll: true });

  // Special handling for checkboxes and radio buttons - set .checked directly
  const isCheckbox = target.tagName === "INPUT" && target.type === "checkbox";
  const isRadio = target.tagName === "INPUT" && target.type === "radio";

  if (isCheckbox || isRadio) {
    const oldChecked = target.checked;
    if (isCheckbox) {
      // Toggle checkbox, or set to specific value if provided
      target.checked = params.checked !== undefined ? Boolean(params.checked) : !target.checked;
    } else {
      // Radio buttons are always set to checked
      target.checked = true;
    }
    // Dispatch change event if state changed
    if (target.checked !== oldChecked) {
      target.dispatchEvent(new Event("change", { bubbles: true }));
    }
    return { clicked: true, checked: target.checked, element: elementSummary(target) };
  }

  // Standard click handling for other elements. Exactly one click: upstream dispatched a click
  // event and then also called target.click(), so every onclick ran twice (a toggle reopened
  // and closed itself).
  const eventInit = { bubbles: true, cancelable: true, view: window };
  if (params.dispatchEvents !== false) {
    target.dispatchEvent(new MouseEvent("mouseover", eventInit));
    target.dispatchEvent(new MouseEvent("mousedown", eventInit));
    target.dispatchEvent(new MouseEvent("mouseup", eventInit));
  }
  if (typeof target.click === "function") target.click();
  else target.dispatchEvent(new MouseEvent("click", eventInit));

  return { clicked: true, element: elementSummary(target) };
}

function isEditable(el) {
  if (!el) return false;
  const tag = el.tagName;
  if (el.isContentEditable || tag === "INPUT" || tag === "TEXTAREA" ||
      el.getAttribute("contenteditable") === "true") return true;
  if (el.shadowRoot && findEditableInShadow(el)) return true;
  return false;
}

// React-compatible input value setter
// Uses multiple strategies to ensure React sees the input change
function setInputValueReact(el, value) {
  // Focus the element
  el.focus();

  // Get native setter for the element type
  const tagName = el.tagName;
  let nativeSetter = null;
  if (tagName === 'INPUT') {
    nativeSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  } else if (tagName === 'TEXTAREA') {
    nativeSetter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
  }

  // Clear existing content first
  if (el.select) el.select();

  // Set the value using native setter
  if (nativeSetter) {
    nativeSetter.call(el, value);
  } else {
    el.value = value;
  }

  // CRITICAL: React tracks input values in _valueTracker
  // We need to make React think the value changed
  // Method 1: Delete the tracker entirely
  if (el._valueTracker) {
    delete el._valueTracker;
  }

  // Method 2: Also try to find and call React's onChange directly
  // React stores event handlers in a special property
  const reactKey = Object.keys(el).find(key =>
    key.startsWith('__reactProps$') ||
    key.startsWith('__reactEventHandlers$') ||
    key.startsWith('__reactFiber$')
  );

  if (reactKey && el[reactKey]) {
    const props = el[reactKey];
    // Try to call onChange directly if it exists
    if (props.onChange) {
      try {
        // Create a synthetic-like event
        const syntheticEvent = {
          target: el,
          currentTarget: el,
          type: 'change',
          bubbles: true,
          preventDefault: () => {},
          stopPropagation: () => {},
          nativeEvent: new Event('input', { bubbles: true })
        };
        props.onChange(syntheticEvent);
      } catch (e) {
        // onChange call failed, continue with events
      }
    }
  }

  // Dispatch standard events as fallback
  el.dispatchEvent(new InputEvent('input', {
    bubbles: true,
    cancelable: true,
    inputType: 'insertText',
    data: value
  }));

  el.dispatchEvent(new Event('change', { bubbles: true }));
}

async function handleType(params) {
  if (!params || !params.text) throw new Error("Missing text parameter");
  const resolved = resolveElementDetailed({ ...params, _preferVisible: true });
  if (resolved.matchType === "fallback") {
    return {
      typed: false,
      requiresDisambiguation: true,
      reason: `Exact selector not found: ${resolved.fallbackRequestedFor}`,
      requestedSelector: resolved.fallbackRequestedFor,
      fallbackCandidates: resolved.fallbackCandidates,
    };
  }

  let target = resolved.element;
  if (!target) throw new Error("Element not found");

  // If target is a custom element with shadow DOM, find the actual editable inside
  if (!target.isContentEditable && target.tagName !== "INPUT" && target.tagName !== "TEXTAREA" &&
      target.getAttribute("contenteditable") !== "true" && target.shadowRoot) {
    const inner = findEditableInShadow(target);
    if (inner) target = inner;
  }

  if (!isEditable(target)) throw new Error("Target element is not editable");

  if (params.scrollIntoView !== false && target.scrollIntoView) {
    target.scrollIntoView({ block: "center", inline: "center" });
  }
  if (target.focus) target.focus({ preventScroll: true });

  const text = String(params.text);
  const append = Boolean(params.append);
  const clear = params.clear !== false;

  if (target.isContentEditable || target.getAttribute("contenteditable") === "true") {
    const ceResult = contentEditableInsertText(target, text, clear && !append);
    if (ceResult && ceResult.ok) {
      return { typed: true, element: elementSummary(target), length: text.length, richEditor: true };
    }
    if (clear) target.textContent = "";
    target.textContent = append ? `${target.textContent}${text}` : text;
    if (params.dispatchEvents !== false) {
      target.dispatchEvent(new Event("input", { bubbles: true }));
      target.dispatchEvent(new Event("change", { bubbles: true }));
    }
  } else {
    // Use React-compatible setter for input/textarea elements
    const currentValue = target.value || "";
    const newValue = clear ? (append ? text : text) : (append ? `${currentValue}${text}` : text);
    if (params.dispatchEvents !== false) {
      setInputValueReact(target, newValue);
    } else {
      target.value = newValue;
    }
  }

  if (params.submit) {
    // First try form submit if available
    if (target.form) {
      target.form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      if (typeof target.form.submit === "function") target.form.submit();
    } else {
      // No form - simulate Enter key press (works for React/JS apps)
      const enterEvent = new KeyboardEvent("keydown", {
        key: "Enter",
        code: "Enter",
        keyCode: 13,
        which: 13,
        bubbles: true,
        cancelable: true
      });
      target.dispatchEvent(enterEvent);
      target.dispatchEvent(new KeyboardEvent("keyup", {
        key: "Enter",
        code: "Enter",
        keyCode: 13,
        which: 13,
        bubbles: true
      }));
    }
  }

  return { typed: true, element: elementSummary(target), length: text.length };
}

function getSelector(el) {
  if (!el) return null;
  if (el.id) return `#${el.id}`;
  if (el.name) return `[name="${el.name}"]`;
  // Build a path-based selector
  const path = [];
  let current = el;
  while (current && current !== document.body && path.length < 3) {
    let selector = current.tagName.toLowerCase();
    if (current.className && typeof current.className === 'string') {
      const firstClass = current.className.split(' ').filter(c => c && !c.includes(':'))[0];
      if (firstClass) selector += `.${firstClass}`;
    }
    path.unshift(selector);
    current = current.parentElement;
  }
  return path.join(' > ');
}

function isInteractable(el) {
  if (!el || !el.tagName) return false;
  const tag = el.tagName.toUpperCase();
  if (tag === 'BUTTON' || tag === 'A' || tag === 'SELECT') return true;
  if (tag === 'INPUT' && el.type !== 'hidden') return true;
  if (tag === 'TEXTAREA') return true;
  if (el.getAttribute('role') === 'button') return true;
  if (el.onclick || el.getAttribute('onclick')) return true;
  return false;
}

function getInteractableType(el) {
  const tag = el.tagName.toUpperCase();
  if (tag === 'A') return 'link';
  if (tag === 'BUTTON' || el.getAttribute('role') === 'button') return 'button';
  if (tag === 'INPUT') return `input:${el.type || 'text'}`;
  if (tag === 'TEXTAREA') return 'textarea';
  if (tag === 'SELECT') return 'select';
  return 'clickable';
}

function findClickableParent(el, maxDepth = 3) {
  // Walk up to find if this element is inside a clickable parent
  let current = el;
  let depth = 0;
  while (current && depth < maxDepth) {
    if (isInteractable(current) && isElementVisible(current)) {
      return current;
    }
    current = current.parentElement;
    depth++;
  }
  return null;
}

function truncateUrl(url, maxLen = 60) {
  if (!url || url.length <= maxLen) return url;
  try {
    const u = new URL(url);
    // Just show pathname, truncated
    const path = u.pathname + u.search;
    if (path.length > maxLen) {
      return path.slice(0, maxLen - 3) + '...';
    }
    return path;
  } catch {
    return url.slice(0, maxLen - 3) + '...';
  }
}

function buildAnnotatedContent(root) {
  const lines = [];
  const seen = new Set();
  const processedElements = new WeakSet();

  function addInteractable(el) {
    if (processedElements.has(el)) return;
    processedElements.add(el);

    const text = (el.innerText || visibleValue(el) || el.getAttribute('aria-label') || el.placeholder || '').trim().slice(0, 100);
    const type = getInteractableType(el);
    const selector = getSelector(el);

    // Create a unique key to avoid duplicates. A form field with no text still gets a line:
    // it is labelled by name or id below.
    const key = `${type}:${text}:${selector}`;
    const isField = /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
    if ((!text && !isField) || seen.has(key)) return;
    seen.add(key);

    if (type === 'link') {
      // Truncate href, omit if we have a good selector
      const hasGoodSelector = selector && (selector.startsWith('#') || selector.startsWith('[name='));
      if (hasGoodSelector) {
        lines.push(`[${type}: "${text}" | selector: ${selector}]`);
      } else {
        const shortHref = truncateUrl(el.href);
        lines.push(`[${type}: "${text}" | href: ${shortHref} | selector: ${selector}]`);
      }
    } else if (type === 'input:checkbox' || type === 'input:radio') {
      // Show checked state for checkboxes and radio buttons
      const checked = el.checked ? 'true' : 'false';
      const label = text || el.name || el.id || 'unnamed';
      lines.push(`[${type}: "${label}" | checked: ${checked} | selector: ${selector}]`);
    } else if (type === 'select') {
      // Show selected option for dropdowns
      const selectedOption = el.options && el.options[el.selectedIndex];
      const selected = selectedOption ? selectedOption.text.slice(0, 50) : '';
      const label = text || el.name || el.id || 'unnamed';
      lines.push(`[${type}: "${label}" | selected: "${selected}" | selector: ${selector}]`);
    } else if (type.startsWith('input:') || type === 'textarea') {
      const value = visibleValue(el) ? ` | value: "${visibleValue(el).slice(0, 50)}"` : '';
      lines.push(`[${type}: "${text || el.name || el.id || 'unnamed'}"${value} | selector: ${selector}]`);
    } else {
      lines.push(`[${type}: "${text}" | selector: ${selector}]`);
    }
  }

  function walk(node) {
    if (!node) return;

    // Skip hidden elements
    if (node.nodeType === Node.ELEMENT_NODE) {
      const style = window.getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return;
    }

    // Handle text nodes
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent.trim();
      if (text) {
        // Check if this text is inside a clickable element
        const clickableParent = findClickableParent(node.parentElement);
        if (clickableParent && isRendered(clickableParent)) {
          addInteractable(clickableParent);
        } else {
          lines.push(text);
        }
      }
      return;
    }

    // Handle element nodes
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node;

      // Check if this is an interactable element
      if (isInteractable(el) && isRendered(el)) {
        addInteractable(el);
        return; // Don't recurse into interactables
      }

      // Recurse into children
      for (const child of el.childNodes) {
        walk(child);
      }
    }
  }

  walk(root);

  // Clean up: remove excessive blank lines and join
  return lines
    .filter(line => line.trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
}

async function handleGetContent(params) {
  const format = params && params.format ? params.format : "html";
  let target = null;
  if (params && params.selector) target = document.querySelector(params.selector);

  if (format === "title") {
    return { title: document.title, url: window.location.href };
  }

  const root = target || document.body || document.documentElement;

  if (format === "text") {
    const text = root.innerText;
    return { text, url: window.location.href, title: document.title };
  }

  if (format === "textFast") {
    const text = root.textContent;
    return { text, url: window.location.href, title: document.title };
  }

  if (format === "annotated") {
    const content = buildAnnotatedContent(root);
    return { content, url: window.location.href, title: document.title };
  }

  const html = target ? target.outerHTML : document.documentElement.outerHTML;
  return { html, url: window.location.href, title: document.title };
}

async function handleFillForm(params) {
  if (!params.fields || !Array.isArray(params.fields)) {
    throw new Error("Missing fields array");
  }

  const results = [];

  for (const field of params.fields) {
    let el = field.selector ? document.querySelector(field.selector) : null;
    if (!el) {
      el = field.selector ? querySelectorDeep(document, field.selector, { preferVisible: true }) : null;
    }
    if (!el) {
      results.push({ selector: field.selector, ok: false, error: "Element not found" });
      continue;
    }

    try {
      // If el is a custom element with shadow DOM containing an editable, unwrap it
      let actual = el;
      const tagName = actual.tagName;
      const inputType = actual.type ? actual.type.toLowerCase() : "";

      if (tagName !== "INPUT" && tagName !== "TEXTAREA" && tagName !== "SELECT" &&
          !actual.isContentEditable && actual.getAttribute("contenteditable") !== "true") {
        const inner = findEditableInShadow(actual);
        if (inner) actual = inner;
      }

      const actualTag = actual.tagName;
      const actualType = actual.type ? actual.type.toLowerCase() : "";

      // Handle different field types
      if (actualTag === "INPUT" && actualType === "checkbox") {
        const shouldCheck = field.checked !== false && field.value !== false;
        if (actual.checked !== shouldCheck) {
          actual.checked = shouldCheck;
          actual.dispatchEvent(new Event("change", { bubbles: true }));
        }
        results.push({ selector: field.selector, ok: true, type: "checkbox", checked: actual.checked });

      } else if (actualTag === "INPUT" && actualType === "radio") {
        actual.checked = true;
        actual.dispatchEvent(new Event("change", { bubbles: true }));
        results.push({ selector: field.selector, ok: true, type: "radio", checked: true });

      } else if (actualTag === "SELECT") {
        actual.value = field.value || "";
        actual.dispatchEvent(new Event("change", { bubbles: true }));
        results.push({ selector: field.selector, ok: true, type: "select", value: actual.value });

      } else if (actualTag === "INPUT" && actualType === "file") {
        if (!field.file || !field.file.data) {
          results.push({ selector: field.selector, ok: false, error: "Missing file data" });
          continue;
        }
        try {
          const byteString = atob(field.file.data);
          const ab = new ArrayBuffer(byteString.length);
          const ia = new Uint8Array(ab);
          for (let i = 0; i < byteString.length; i++) {
            ia[i] = byteString.charCodeAt(i);
          }
          const blob = new Blob([ab], { type: field.file.type || "application/octet-stream" });
          const file = new File([blob], field.file.name || "file", { type: blob.type });
          const dataTransfer = new DataTransfer();
          dataTransfer.items.add(file);
          actual.files = dataTransfer.files;
          actual.dispatchEvent(new Event("change", { bubbles: true }));
          results.push({ selector: field.selector, ok: true, type: "file", filename: file.name });
        } catch (fileErr) {
          results.push({ selector: field.selector, ok: false, error: fileErr.message });
        }

      } else if (actualTag === "TEXTAREA" || actualTag === "INPUT") {
        actual.focus();
        setInputValueReact(actual, field.value || "");
        results.push({ selector: field.selector, ok: true, type: "text", value: actual.value });

      } else if (actual.isContentEditable || actual.getAttribute("contenteditable") === "true") {
        actual.focus();
        const ceResult = contentEditableInsertText(actual, field.value || "", true);
        if (ceResult && ceResult.ok) {
          results.push({ selector: field.selector, ok: true, type: "richEditor", value: ceResult.text || field.value });
        } else {
          actual.textContent = field.value || "";
          actual.dispatchEvent(new Event("input", { bubbles: true }));
          results.push({ selector: field.selector, ok: true, type: "contenteditable", value: actual.textContent });
        }

      } else {
        results.push({ selector: field.selector, ok: false, error: "Unknown field type: " + actualTag });
      }
    } catch (err) {
      results.push({ selector: field.selector, ok: false, error: err.message });
    }
  }

  const successCount = results.filter(r => r.ok).length;
  return { filled: true, results, success: successCount, total: params.fields.length };
}

async function handleWaitFor(params) {
  const timeout = params.timeout || 5000;
  const interval = params.interval || 100;
  const startTime = performance.now();

  return new Promise((resolve, reject) => {
    const check = () => {
      // Check for selector
      if (params.selector) {
        const el = document.querySelector(params.selector);
        if (el) {
          return resolve({ found: true, selector: params.selector, element: elementSummary(el) });
        }
      }

      // Check for text
      if (params.text) {
        const el = findByText(params.text);
        if (el) {
          return resolve({ found: true, text: params.text, element: elementSummary(el) });
        }
      }

      // Check for text content contains
      if (params.contains) {
        const root = document.body || document.documentElement;
        if (root && root.textContent && root.textContent.toLowerCase().includes(params.contains.toLowerCase())) {
          return resolve({ found: true, contains: params.contains });
        }
      }

      // Check timeout
      if (performance.now() - startTime >= timeout) {
        return reject(new Error(`Timeout waiting for: ${params.selector || params.text || params.contains}`));
      }

      // Keep polling
      setTimeout(check, interval);
    };

    check();
  });
}

async function handleTryUntil(params) {
  if (!params.alternatives || !Array.isArray(params.alternatives)) {
    throw new Error("tryUntil requires alternatives array");
  }

  const timeout = params.timeout || 5000;
  const startTime = performance.now();
  const errors = [];

  // Try each alternative until one succeeds
  for (const alt of params.alternatives) {
    if (performance.now() - startTime > timeout) {
      break;
    }

    try {
      let result;
      switch (alt.action) {
        case "click":
          result = await handleClick(alt.params || {});
          break;
        case "type":
          result = await handleType(alt.params || {});
          break;
        case "waitFor":
          result = await handleWaitFor({ ...alt.params, timeout: Math.min(alt.params?.timeout || 1000, 2000) });
          break;
        default:
          continue;
      }

      // Success! Return with info about which alternative worked
      return {
        branch: true,
        success: true,
        alternativeIndex: params.alternatives.indexOf(alt),
        action: alt.action,
        result
      };
    } catch (err) {
      errors.push({ action: alt.action, params: alt.params, error: err.message });
    }
  }

  // All alternatives failed
  return {
    branch: true,
    success: false,
    errors,
    message: "All alternatives failed"
  };
}

function extractLinks(root, limit = 20) {
  const links = [];
  const seen = new Set();
  const anchors = root.querySelectorAll('a[href]');

  for (const a of anchors) {
    if (links.length >= limit) break;
    const href = a.href;
    const text = (a.innerText || a.getAttribute('aria-label') || '').trim().slice(0, 80);

    // Skip empty, javascript, anchor-only, or duplicate links
    if (!href || href.startsWith('javascript:') || href === '#' || seen.has(href)) continue;
    if (!text || text.length < 2) continue;

    seen.add(href);
    links.push({ href, text });
  }
  return links;
}

function extractPageSummary(maxChars = 500) {
  // Get main content area if it exists
  const main = document.querySelector('main, [role="main"], article, .content, #content') || document.body;

  // Get headings for structure
  const headings = [];
  main.querySelectorAll('h1, h2, h3').forEach((h, i) => {
    if (i < 6) headings.push(h.innerText.trim().slice(0, 60));
  });

  // Get first paragraph or main text
  let summary = '';
  const p = main.querySelector('p');
  if (p) {
    summary = p.innerText.trim().slice(0, maxChars);
  } else {
    summary = main.innerText.trim().slice(0, maxChars);
  }

  return { headings, summary };
}

async function handlePreexplore(params) {
  const root = document.body;
  if (!root) return { error: 'No body element' };

  const goal = (params.goal || '').toLowerCase();
  const maxLinks = params.maxLinks || 15;

  // Get page basics
  const url = window.location.href;
  const title = document.title;
  const { headings, summary } = extractPageSummary(params.summaryLength || 300);

  // Get all links
  const allLinks = extractLinks(root, 50);

  // Score and filter links by relevance to goal
  let rankedLinks = allLinks;
  if (goal) {
    rankedLinks = allLinks.map(link => {
      let score = 0;
      const textLower = link.text.toLowerCase();
      const hrefLower = link.href.toLowerCase();

      // Exact word match in text
      if (textLower.includes(goal)) score += 10;
      // Partial match
      goal.split(/\s+/).forEach(word => {
        if (word.length > 2 && textLower.includes(word)) score += 3;
        if (word.length > 2 && hrefLower.includes(word)) score += 2;
      });
      // Navigation-like links get bonus
      if (/nav|menu|sidebar/i.test(link.text)) score += 1;

      return { ...link, score };
    }).sort((a, b) => b.score - a.score);
  }

  // Get top links
  const topLinks = rankedLinks.slice(0, maxLinks).map(l => ({
    text: l.text,
    href: l.href,
    score: l.score || 0
  }));

  // Get key interactables (condensed)
  const forms = [];
  document.querySelectorAll('form').forEach((form, i) => {
    if (i >= 3) return;
    const inputs = [];
    form.querySelectorAll('input:not([type="hidden"]), textarea, select').forEach((inp, j) => {
      if (j >= 5) return;
      inputs.push({
        type: inp.type || inp.tagName.toLowerCase(),
        name: inp.name || inp.placeholder || inp.id || ''
      });
    });
    const submit = form.querySelector('button[type="submit"], input[type="submit"]');
    forms.push({
      action: form.action || '',
      inputs,
      submitText: submit ? (submit.innerText || submit.value || 'Submit').slice(0, 30) : null
    });
  });

  // Get key buttons (non-form)
  const buttons = [];
  document.querySelectorAll('button:not([type="submit"]), [role="button"]').forEach((btn, i) => {
    if (i >= 10) return;
    const text = (btn.innerText || btn.getAttribute('aria-label') || '').trim();
    if (text && text.length > 1 && text.length < 50) {
      buttons.push(text);
    }
  });

  return {
    url,
    title,
    headings,
    summary,
    links: topLinks,
    forms,
    buttons: [...new Set(buttons)].slice(0, 10),
    goal: goal || null
  };
}

async function handleGetInteractables(params) {
  const root = params.selector ? document.querySelector(params.selector) : document.body;
  if (!root) return { elements: [] };

  const interactables = [];
  const seen = new Set();

  // Find clickable elements
  const clickables = root.querySelectorAll('button, a, label, [role="button"], [onclick], input[type="submit"], input[type="button"]');
  clickables.forEach((el, i) => {
    if (i > 50 || !isRendered(el)) return;
    const text = (collectElementTextCandidates(el)[0] || '').slice(0, 100);
    const selector = getSelector(el);
    const rect = el.getBoundingClientRect();
    const key = `${selector || el.tagName}:${text}:${Math.round(rect.x)}:${Math.round(rect.y)}`;
    if (!text || seen.has(key)) return;
    seen.add(key);

    interactables.push({
      type: 'clickable',
      tag: el.tagName,
      text,
      selector,
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
    });
  });

  // Find input fields
  const inputs = root.querySelectorAll('input:not([type="hidden"]), textarea, select');
  inputs.forEach((el, i) => {
    if (i > 50 || !isRendered(el)) return;
    const name = el.name || el.id || el.placeholder || '';
    const label = (collectElementTextCandidates(el)[0] || name || '').slice(0, 100);
    const rect = el.getBoundingClientRect();

    interactables.push({
      type: 'input',
      tag: el.tagName,
      inputType: el.type || 'text',
      name,
      label: label.slice(0, 50),
      text: label,
      selector: getSelector(el),
      value: visibleValue(el).slice(0, 50),
      checked: typeof el.checked === 'boolean' ? el.checked : undefined,
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
    });
  });

  return {
    url: window.location.href,
    title: document.title,
    elements: interactables
  };
}

async function handleEvaluate(params) {
  if (!params || !params.script) {
    throw new Error("Missing script parameter");
  }

  if (params.pageWorld) {
    const result = await runInPageWorld(params.script);
    if (!result.ok) throw new Error(result.error || 'Page world eval failed');
    return { result: result.value, type: typeof result.value, pageWorld: true };
  }

  let fn;
  try {
    // An async body, so `await` works; the extension CSP still governs it like Function.
    fn = new (Object.getPrototypeOf(async function () {}).constructor)(params.script);
  } catch (err) {
    if (err instanceof EvalError || /unsafe-eval|Content Security Policy/i.test(String(err && err.message))) {
      // Extension CSP forbids eval in this browser's isolated world; run in the page instead.
      const result = await runInPageWorld(params.script);
      if (!result.ok) throw new Error(result.error || 'Page world eval failed');
      return { result: result.value, type: typeof result.value, pageWorld: true };
    }
    throw new Error(`Evaluate error: ${err.message}`);
  }

  try {
    const resolvedResult = await fn();

    // Serialize the result appropriately
    if (resolvedResult === undefined) {
      return { result: null, type: 'undefined' };
    }
    if (resolvedResult === null) {
      return { result: null, type: 'null' };
    }
    if (typeof resolvedResult === 'function') {
      return { result: resolvedResult.toString(), type: 'function' };
    }
    if (resolvedResult instanceof Element) {
      return { result: elementSummary(resolvedResult), type: 'element' };
    }
    if (resolvedResult instanceof NodeList || resolvedResult instanceof HTMLCollection) {
      return { result: Array.from(resolvedResult).map(el => elementSummary(el)), type: 'nodelist' };
    }

    // Try to serialize as JSON, fallback to string
    try {
      // Test if it's JSON-serializable
      JSON.stringify(resolvedResult);
      return { result: resolvedResult, type: typeof resolvedResult };
    } catch {
      return { result: String(resolvedResult), type: 'string' };
    }
  } catch (err) {
    throw new Error(`Evaluate error: ${err.message}`);
  }
}

// Dispatches a key press from the content script itself, so a page whose Content Security
// Policy forbids eval still receives it.
async function handlePressKey(params) {
  const key = params && params.key;
  if (typeof key !== 'string' || !key) throw new Error("Missing key parameter");
  const found = params.selector ? document.querySelector(params.selector) : null;
  if (params.selector && !found) throw new Error(`Element not found: ${params.selector}`);
  const target = found || document.activeElement || document.body;
  if (!target) throw new Error('No target available for key press');
  if (typeof target.focus === 'function') target.focus();
  const eventInit = { key, bubbles: true, cancelable: true };
  target.dispatchEvent(new KeyboardEvent('keydown', eventInit));
  target.dispatchEvent(new KeyboardEvent('keypress', eventInit));
  if (key === 'Enter' && target.form && typeof target.form.requestSubmit === 'function') target.form.requestSubmit();
  target.dispatchEvent(new KeyboardEvent('keyup', eventInit));
  return { pressed: true, key, tag: target.tagName || null };
}

async function handleScroll(params) {
  if (!params) {
    throw new Error("Missing scroll parameters");
  }

  // Scroll by pixel amount
  if (params.y !== undefined || params.x !== undefined) {
    window.scrollBy({
      left: params.x || 0,
      top: params.y || 0,
      behavior: params.behavior || 'auto'
    });
    return {
      scrolled: true,
      type: 'by',
      x: params.x || 0,
      y: params.y || 0,
      scrollX: window.scrollX,
      scrollY: window.scrollY
    };
  }

  // Scroll element into view
  if (params.selector) {
    const el = document.querySelector(params.selector);
    if (!el) {
      throw new Error(`Element not found: ${params.selector}`);
    }
    el.scrollIntoView({
      block: params.block || 'center',
      inline: params.inline || 'center',
      behavior: params.behavior || 'auto'
    });
    return {
      scrolled: true,
      type: 'element',
      selector: params.selector,
      element: elementSummary(el)
    };
  }

  // Scroll to position (top/bottom)
  if (params.position) {
    const pos = params.position.toLowerCase();
    if (pos === 'top') {
      window.scrollTo({ top: 0, left: 0, behavior: params.behavior || 'auto' });
    } else if (pos === 'bottom') {
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        left: 0,
        behavior: params.behavior || 'auto'
      });
    } else if (pos === 'left') {
      window.scrollTo({ top: window.scrollY, left: 0, behavior: params.behavior || 'auto' });
    } else if (pos === 'right') {
      window.scrollTo({
        top: window.scrollY,
        left: document.documentElement.scrollWidth,
        behavior: params.behavior || 'auto'
      });
    } else {
      throw new Error(`Unknown position: ${params.position}. Use top, bottom, left, or right.`);
    }
    return {
      scrolled: true,
      type: 'position',
      position: pos,
      scrollX: window.scrollX,
      scrollY: window.scrollY
    };
  }

  // Scroll to absolute coordinates
  if (params.scrollTo) {
    window.scrollTo({
      top: params.scrollTo.y || 0,
      left: params.scrollTo.x || 0,
      behavior: params.behavior || 'auto'
    });
    return {
      scrolled: true,
      type: 'absolute',
      scrollX: window.scrollX,
      scrollY: window.scrollY
    };
  }

  throw new Error('scroll requires y/x (relative), selector, position (top/bottom), or scrollTo ({x, y})');
}

// Handle file upload - finds file inputs and sets files via DataTransfer
// params.selector - optional selector for specific file input
// params.file - { name, type, data (base64) }
// params.files - array of { name, type, data } for multiple files
function handleUploadFile(params) {
  const files = params.files || (params.file ? [params.file] : []);
  if (files.length === 0) {
    throw new Error('uploadFile requires file or files parameter with {name, type, data (base64)}');
  }

  // Find the file input
  let fileInput = null;
  if (params.selector) {
    fileInput = document.querySelector(params.selector);
  } else {
    // Find all file inputs and use the first visible one, or first one
    const allFileInputs = document.querySelectorAll('input[type="file"]');
    for (const inp of allFileInputs) {
      if (isElementVisible(inp)) {
        fileInput = inp;
        break;
      }
    }
    // Fallback to first file input even if hidden (common pattern)
    if (!fileInput && allFileInputs.length > 0) {
      fileInput = allFileInputs[0];
    }
  }

  if (!fileInput) {
    throw new Error('No file input found on page');
  }

  // Create File objects from base64 data
  const dataTransfer = new DataTransfer();
  const uploadedFiles = [];

  for (const fileData of files) {
    if (!fileData.data) {
      throw new Error('File data (base64) is required');
    }
    try {
      const byteString = atob(fileData.data);
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
      }
      const mimeType = fileData.type || 'application/octet-stream';
      const blob = new Blob([ab], { type: mimeType });
      const file = new File([blob], fileData.name || 'file', { type: mimeType });
      dataTransfer.items.add(file);
      uploadedFiles.push({ name: file.name, type: file.type, size: file.size });
    } catch (err) {
      throw new Error(`Failed to process file ${fileData.name}: ${err.message}`);
    }
  }

  // Set the files on the input
  fileInput.files = dataTransfer.files;
  
  // Dispatch change event to trigger any listeners
  fileInput.dispatchEvent(new Event('change', { bubbles: true }));
  
  // Some sites also listen for input event
  fileInput.dispatchEvent(new Event('input', { bubbles: true }));

  return {
    uploaded: true,
    count: uploadedFiles.length,
    files: uploadedFiles,
    inputSelector: fileInput.id ? `#${fileInput.id}` : fileInput.name ? `[name="${fileInput.name}"]` : 'input[type="file"]'
  };
}

// Handle file drop - simulates drag-and-drop onto a target element
// Uses page world (wrappedJSObject) so DataTransfer.files survives to page handlers
// params.selector - CSS selector for drop target (e.g., compose body)
// params.file - { name, type, data (base64) }
// params.files - array of { name, type, data } for multiple files
function handleDropFile(params) {
  const fileSpecs = params.files || (params.file ? [params.file] : []);
  if (fileSpecs.length === 0) {
    throw new Error('dropFile requires file or files parameter with {name, type, data (base64)}');
  }

  const target = params.selector
    ? document.querySelector(params.selector)
    : document.querySelector('[contenteditable="true"]') || document.body;

  if (!target) {
    throw new Error('No drop target found');
  }

  const uploadedFiles = [];

  // Build file data array for page-world injection
  const fileDataArray = fileSpecs.map(fileData => {
    if (!fileData.data) throw new Error('File data (base64) is required');
    uploadedFiles.push({
      name: fileData.name || 'file',
      type: fileData.type || 'application/octet-stream',
      size: Math.ceil((fileData.data.length * 3) / 4)
    });
    return {
      name: fileData.name || 'file',
      type: fileData.type || 'application/octet-stream',
      data: fileData.data
    };
  });

  // Execute drop in page world so DataTransfer.files is visible to page handlers
  const pageWin = window.wrappedJSObject;
  if (pageWin) {
    try {
      const filesJson = JSON.stringify(fileDataArray);
      const sel = (params.selector || '').replace(/'/g, "\\'");
      const code = `(function(){
        var target = document.querySelector('${sel}') || document.querySelector('[contenteditable="true"]') || document.body;
        var files = ${filesJson};
        var dt = new DataTransfer();
        for (var i = 0; i < files.length; i++) {
          var f = files[i];
          var bytes = atob(f.data);
          var ab = new ArrayBuffer(bytes.length);
          var ia = new Uint8Array(ab);
          for (var j = 0; j < bytes.length; j++) ia[j] = bytes.charCodeAt(j);
          var blob = new Blob([ab], {type: f.type});
          var file = new File([blob], f.name, {type: f.type});
          dt.items.add(file);
        }
        var props = {bubbles: true, cancelable: true, dataTransfer: dt};
        target.dispatchEvent(new DragEvent('dragenter', props));
        target.dispatchEvent(new DragEvent('dragover', props));
        target.dispatchEvent(new DragEvent('drop', props));
        return dt.files.length;
      })()`;
      pageWin.eval(code);
    } catch (e) {
      // Fallback to content-script dispatch (may not carry files through)
      const dataTransfer = new DataTransfer();
      for (const fileData of fileSpecs) {
        const byteString = atob(fileData.data);
        const ab = new ArrayBuffer(byteString.length);
        const ia = new Uint8Array(ab);
        for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
        const blob = new Blob([ab], { type: fileData.type || 'application/octet-stream' });
        const file = new File([blob], fileData.name || 'file', { type: blob.type });
        dataTransfer.items.add(file);
      }
      const eventProps = { bubbles: true, cancelable: true, dataTransfer };
      target.dispatchEvent(new DragEvent('dragenter', eventProps));
      target.dispatchEvent(new DragEvent('dragover', eventProps));
      target.dispatchEvent(new DragEvent('drop', eventProps));
    }
  } else {
    // No wrappedJSObject — fallback
    const dataTransfer = new DataTransfer();
    for (const fileData of fileSpecs) {
      const byteString = atob(fileData.data);
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
      const blob = new Blob([ab], { type: fileData.type || 'application/octet-stream' });
      const file = new File([blob], fileData.name || 'file', { type: blob.type });
      dataTransfer.items.add(file);
    }
    const eventProps = { bubbles: true, cancelable: true, dataTransfer };
    target.dispatchEvent(new DragEvent('dragenter', eventProps));
    target.dispatchEvent(new DragEvent('dragover', eventProps));
    target.dispatchEvent(new DragEvent('drop', eventProps));
  }

  return {
    dropped: true,
    count: uploadedFiles.length,
    files: uploadedFiles,
    target: params.selector || '[contenteditable="true"]'
  };
}

const CONSOLE_REQUEST = "__viby_console_request";
const CONSOLE_REPLY = "__viby_console_reply";

// Asks page-console.js (injected into driven tabs, page world) for what it recorded. Both events are
// dispatched synchronously, so the reply is in before dispatchEvent returns; none means the
// recorder never ran in this page.
function readConsoleCapture(clear) {
  let reply = null;
  const onReply = (event) => { reply = event.detail; };
  document.addEventListener(CONSOLE_REPLY, onReply);
  try {
    document.dispatchEvent(new CustomEvent(CONSOLE_REQUEST, { detail: clear ? "clear" : "read" }));
  } finally {
    document.removeEventListener(CONSOLE_REPLY, onReply);
  }
  if (typeof reply !== "string") return null;
  try { return JSON.parse(reply); } catch (e) { return null; }
}

function handleConsole(params) {
  const capture = readConsoleCapture(Boolean(params && params.clear));
  if (!capture || !Array.isArray(capture.entries)) {
    return { text: "No console capture in this page: capture starts when the agent first drives this tab. Reload it (action='reload') and repeat the steps: a load the tool starts is captured from its first script." };
  }
  if (!capture.entries.length) return { text: "no console errors or warnings since capture started (loads the tool started are covered from their first script; others may miss the earliest messages)" };
  const lines = capture.entries.map((e) => `[${e.kind}] ${e.text}`);
  if (capture.dropped > 0) lines.unshift(`… ${capture.dropped} earlier entries dropped (the last 200 are kept)`);
  return { text: lines.join("\n") };
}

// One line per request from the Performance API, failed ones first. Requests that never got a
// response (DNS, CORS, blocked) usually leave no entry at all, so the output says so.
function formatNetwork(entries) {
  const MAX_LINES = 50;
  const hasStatus = entries.some((e) => typeof e.responseStatus === "number");
  const rows = entries
    .map((e) => ({
      type: e.initiatorType || e.entryType || "other",
      url: String(e.name || "").length > 200 ? String(e.name).slice(0, 200) + "…" : String(e.name || ""),
      status: typeof e.responseStatus === "number" ? e.responseStatus : null,
      ms: Math.round(e.duration || 0),
      start: e.startTime || 0,
    }))
    .sort((a, b) => a.start - b.start);
  const failed = (r) => r.status !== null && (r.status === 0 || r.status >= 400);
  const ordered = rows.filter(failed).concat(rows.filter((r) => !failed(r)));
  const lines = ordered.slice(0, MAX_LINES).map((r) => `${r.type} ${r.url} ${r.status === null ? "?" : r.status} ${r.ms} ms`);
  if (!lines.length) lines.push("no requests recorded for this page");
  if (ordered.length > MAX_LINES) lines.push(`… ${ordered.length - MAX_LINES} more`);
  lines.push(
    "Limits: status 0 means failed, blocked, or cross-origin without timing access; requests that never got a response may be missing" +
    (hasStatus || !rows.length ? "." : "; this browser does not report status (?), as in Firefox before 129 and Safari.")
  );
  return lines.join("\n");
}

function handleNetwork() {
  const entries = performance.getEntriesByType("navigation").concat(performance.getEntriesByType("resource"));
  return { text: formatNetwork(entries) };
}

browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== "agent-bridge") return undefined;
  const params = message.params || {};
  const profile = Boolean(message.profile || params.profile);
  const started = profile ? performance.now() : 0;

  const run = async () => {
    switch (message.action) {
      case "click":
        return handleClick(params);
      case "type":
        return handleType(params);
      case "getContent":
        return handleGetContent(params);
      case "waitFor":
        return handleWaitFor(params);
      case "fillForm":
        return handleFillForm(params);
      case "tryUntil":
      case "branch":  // Legacy alias
        return handleTryUntil(params);
      case "getInteractables":
        return handleGetInteractables(params);
      case "preexplore":
        return handlePreexplore(params);
      case "evaluate":
        return handleEvaluate(params);
      case "scroll":
        return handleScroll(params);
      case "uploadFile":
        return handleUploadFile(params);
      case "dropFile":
        return handleDropFile(params);
      case "pressKey":
        return handlePressKey(params);
      case "getConsole":
        return handleConsole(params);
      case "getNetwork":
        return handleNetwork(params);
      default:
        throw new Error(`Unknown content action: ${message.action}`);
    }
  };

  const response = run().then((result) => {
    if (!profile) return result;
    const timing = { contentMs: roundMs(performance.now() - started) };
    if (result && typeof result === "object") {
      result.__timing = timing;
      return result;
    }
    return { value: result, __timing: timing };
  });

  if (FAB_IS_GECKO) return response;

  // Chromium (and Safari) do not accept a returned Promise from onMessage.
  // Reply through sendResponse and encode thrown errors so the background can
  // re-throw them with the original message.
  response.then(
    (result) => sendResponse(result === undefined ? null : result),
    (err) => sendResponse({ __bridgeError: (err && err.message) || String(err) })
  );
  return true;
});
