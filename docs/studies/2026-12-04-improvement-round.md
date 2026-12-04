# Study: improvement round of 2026-12-04, and whether 3.4.2's rules are improvements

## Protocol (the workflow script, written 2026-12-04 before the run)

**Decision.** What goes into 3.5.0. Two questions: does the owner's own usage, memory, the
platform, upstream or outside research call for a change, and are the ten prose rules 3.4.2
shipped the day before improvements? The owner asked the second one directly.

**Method.** One Workflow, 12 agents:
- Nine read-only angles, all since 2026-11-26:
  - papers after arXiv 2611.33943;
  - upstream jcode, agentgrep and firefox-agent-bridge from the baselines in the 2026-11-26
    round, plus the Firefox and Chrome extension notes;
  - rival collections, other agent CLIs, Anthropic and Hacker News;
  - the Claude Code changelog 2.1.333 to 2.1.336;
  - the owner's memory;
  - the owner's transcripts, measured;
  - the owner's own words;
  - dependencies;
  - an independent audit of the 3.4.2 rules, given the rules and their sources but not the main
    thread's doubts.
- One Opus synthesis turned the reports into candidates.
- Two Sonnet skeptics re-opened every cited source and re-counted every usage number they could.

**Bar.** A candidate needs a measured failure (usage, memory) or a fetched primary source. A
candidate already encoded, decided before, or contrary to an owner decision is dropped: no safety
tooling, no decision models.

**Stopping rule.** Effort-bounded: one pass per angle with a stated tool-call budget, then one
skeptic pass. No second round.

## Status

Built on branch `improve/3.5.0`; see the CHANGELOG entry for what shipped and the gate results.
The browser part was also measured in a separate trial:
`docs/decisions/2026-12-04-agent-browser-trial.md`.

## The answer

**3.4.2: not all improvements.** The audit would ship 3 of the 10 as they were and reword 7.
The skeptics then cut most of those rewordings back to smaller edits.
- Kept as they were: "Noticed, not touched", debug's re-read after three refuted hypotheses,
  and api-contract's env vars and flags.
- The skeptic's intended-change rule leaned on the commit message, which is the author's
  reasoning, which `agents/skeptic.md:22` withholds on purpose.
- Secure's "no severity" sank an unproven injection below hardening notes.
- The ui x/y rule takes coordinates from screenshots: `captureTab` passes no scale, so on a
  high-density screen they are devicePixelRatio times the CSS pixels `elementFromPoint` reads.
  This comes from reading the code; no misclick was reproduced. The rule is replaced by a click
  that refuses when covered.
- The 100-call rule repeated `workflow-orchestration.md:226`, and its paragraph contradicted the
  file's own "cache hits aren't billed" line.
- The opus-dispatch figure dropped its source's caveat: "The count is an upper bound: the briefs
  themselves were not read."

Measured here on the owner's 2,586 subagent runs since 2026-11-01: runs of 100 or more calls are
4% of runs and carry 47% of cache reads. The colleague's figures were 29% and 78%. The direction
holds; their numbers do not transfer.

**New, from the owner's usage and memory (H1, dogfood debt, carries the release):**
- In the owner's workflows, 8 of 78 reviewers and 4 of 10 implementers ran into their turn caps
  and returned nothing. The browser agent, with a stated budget, almost never does. Both now
  carry a budget below their cap.
- The launcher pruned every other version but the newest, deleting a binary that sessions opened
  before an update were still running. The owner's memory records the resulting error on
  2026-11-27.
- The owner typed "so?" 8 times and "done?" twice, and asked once to stop being reminded of a
  pending item. He also typed "do that yourself" 7 times after a walkthrough of a site he was
  signed in to. Measured here from `~/.claude/history.jsonl`; the skeptics re-counted both.
- Three checks gave false results in the owner's memory:
  - a watcher probe whose errors were silenced;
  - `pgrep -f` matching the agent's own shell;
  - two backups with the same file name overwriting each other.

**Platform (H2):** Claude Code 2.1.334 moved auto-compaction to "near 400K on most current 1M
models", and 2.1.336 made the status line's `used_percentage` "count against the auto-compact
window". Two comments were out of date.

**Nothing to take from:**
- jcode, agentgrep (no tag after v0.2.0), firefox-agent-bridge (no commits after b8b0c14);
- the papers, which confirm rules already encoded;
- the rivals and practitioners, whose ideas carry no measurement;
- the dependencies (`cargo audit` clean).

## Rejected, with the bar each failed

27 items, listed in the workflow result. The ones most likely to come back:
- **A shared agent window for new tabs:** a new extension mechanism (the tool schema has no
  window input), not this release.
- **A worker budget of 80 calls:** conflicts with the worker's role as the uncapped agent for
  big builds.
- **Rerunning a failed CI job once:** conflicts with `skills/test/SKILL.md`'s rule to find the
  root cause or quarantine the test.
- **gstack's skip of long procedures:** a vendor figure from its own harness.
- **fancy-regex 0.21:** no advisory, and it adds a backtrack-limit risk.
- **A "stop before X" stub harness:** owner decision, no safety tooling.

## What would change this conclusion

- Reviewers or implementers still dying at their caps after the budget lines: lower the
  budgets, or split the work.
- The owner still typing "so?" after turns that end on a next step: the clause is not holding;
  re-count after a week.
- A misclick report from the old x/y rule's users: the code reading above would be confirmed.

## What I could not find out

- The papers angle was cut short by arXiv rate limits (HTTP 429).
- The outside angle found ideas but no measurements.
- No rule in this release has been through `tests/outcome` or `tests/routing`.
- The browser changes were checked live in Brave with a local build (covered click, console,
  network, the `pointer-events` case), not in Firefox.

## Sources

- The workflow run `wf_87398dca-7aa`, 2026-12-04: 9 angle reports, the synthesis and the
  skeptics' verdicts (local journal, not published). Its counts are measured here on the owner's
  transcripts, `~/.claude/history.jsonl` and memory.
- Claude Code changelog, local cache, versions 2.1.334 and 2.1.336, read 2026-12-04.
- [gandolh/my-personal-skills, brief 40](https://github.com/gandolh/my-personal-skills/blob/main/corpus/briefs/done/40-an-opus-dispatch-names-its-reason-and-the-trivial-tier-goes.md),
  fetched 2026-12-04: "The count is an upper bound: the briefs themselves were not read."
- [MDN, tabs.captureTab ImageDetails](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/extensionTypes/ImageDetails),
  fetched 2026-12-04: `scale` "defaults to devicePixelRatio".
- [Anthropic, prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching),
  fetched 2026-12-04: cache reads cost 0.1 times the base input price.
