# Decision: vercel-labs/agent-browser beside the toolkit's browser tool

**Status:** trial run 2026-12-04 on one local fixture and one public page, both tools measured.
The recommendation was built in 3.5.0 and checked live in Brave; see "Built" at the end.

## Question

Is [agent-browser](https://github.com/vercel-labs/agent-browser) (v0.45.0, npm, Apache-2.0,
fetched 2026-12-04) better than the toolkit's own `browser` tool (viby-toolkit 3.4.1, extension
0.10.3, driving the person's Brave), and can the two be mixed?

## Oracle, written before either tool ran

A local page served by `python3 -m http.server`:

- **A, console:** exactly one console error on load, `fixture: config missing key 'apiBase'`.
- **B, network:** `GET /api/data` returns 404.
- **C, covered click:** a full-viewport modal covers the Save button. A person cannot click Save,
  so a correct tool must not report a successful click there, and the status line stays empty.
  After Accept, Save sets the status to "Saved".

## Result (measured)

| Task | agent-browser 0.45.0 (headless Chrome, temp profile) | toolkit `browser` (Brave, real profile) |
|---|---|---|
| A console | ✅ `console` printed the error, 46 chars | ❌ no console action; `eval` cannot see messages logged before it ran |
| B network | ✅ `network requests` listed `/api/data` 404 | ✅ via `eval` of `performance.getEntriesByType('resource')`: `fetch …/api/data 404` |
| C click by selector | ✅ refused: "Element '#save' is covered by <div#modal> at its click point" | ❌ `clicked: true`, and the status became "Saved" through the modal |
| C click by x/y | not run | ✅ hit `div#modal`, status stayed empty, but still reported `clicked: true` |
| C after Accept | ✅ "Saved" | ✅ "Saved" |
| Hacker News snapshot | 27,432 chars full; 16,768 chars with `-i`, 352 refs | 19,783 chars, 153 selectors; `open` adds an 8,101-char page preview |

agent-browser's launch took 6.5 s, then about 0.03 s per command. The toolkit tool was not timed.
The snapshot row is one page: the two tools list different element sets, so it shows the same order
of size, not a winner.

## What each is for

- **The toolkit tool wins where the person's own browser is the point:** their logins, their one
  window, Brave. agent-browser's `--auto-connect` reads Chrome's own profile folder and does not
  mention Brave, and its Firefox engine rejects `--profile`
  ([cdp-mode.mdx and engines/firefox.mdx](https://github.com/vercel-labs/agent-browser/tree/main/docs/content/docs),
  fetched 2026-12-04).
- **agent-browser wins on checking an app:** console and error capture, and a click that refuses
  when covered and names the covering element.

## Recommendation: keep one tool, port the two behaviours that won

1. **A selector click refuses when covered.** Hit-test the target's centre with
   `document.elementFromPoint` before clicking. If the element on top is neither the target nor
   inside it, return an error naming it. Then delete the ui skill's x/y-click advice from 3.4.2,
   which this makes unnecessary.
2. **A `console` action.** A content script at `document_start` in the page world records
   `console.error` and `console.warn`, uncaught errors and unhandled rejections, and the action
   returns them.
3. **A `network` action** that wraps the `performance` resource entries `eval` already reads. It
   cannot see requests that never got a response, such as DNS or CORS failures; say so in its
   output.

No second browser stack, no always-on cost. The tool definition grows by two actions.

## Rejected

- **agent-browser as the default:** fails the real-profile bar (logins in Brave).
- **Routing between both tools:** two stacks to install and keep working for two behaviours that
  port in a few dozen lines.

## Not tested

Firefox for either tool, our tool's timing, and token cost over a multi-step flow, measured here
on one snapshot only.

## Built (3.5.0, checked live in Brave with a local build)

- **Covered click:** refused and named (`#save is covered by div#modal`); a target with
  `pointer-events: none` passes when the hit is its own ancestor.
- **console:**
  - The recorder runs only in tabs the agent drives, never in the person's own browsing.
  - Injecting it when a page commits missed an inline `console.error` in 10 of 10 loads.
  - Registering it for the site just before a load the tool starts caught it in 10 of 10.
  - A timer in a background tab fires about a second late, so read the console after
    waiting for late errors.
- **network:** failures first, with the limits line.

