# Study: what viby-toolkit takes from a colleague's skill library

## Protocol (written 2026-12-04, before reading)

**Decision.** Which mechanisms from [gandolh/my-personal-skills](https://github.com/gandolh/my-personal-skills)
(fetched 2026-12-04, commit `bd44283`, 2026-12-03) go into 3.4.2, and which are rejected, with
the bar each failed. Their own code is MIT; vendored skills keep their upstream licences. Ideas
are rewritten here, and no text is copied.

**Scope.** All of it: 34 skills, 9 plugin agents and 4 user-level agent sources, 7 hook scripts,
`evals/`, `scripts/`, `house-style/`, and the `corpus/` of briefs and wiki pages where they
record what they measured. Their brief 60 is the reverse study (borrowing from this toolkit), so
overlap is expected.

**Method.** Six read-only scouts, one area each, compared against this repo with file:line on both
sides: the harness (hooks, agents, scripts); evals and library checks; workflow skills; review and
writing skills; recorded lessons; design, UI and stack skills. The main thread checked every
candidate it kept against this repo and against the colleague's sources before building, and ran
nothing from their repo.

**Stopping rule.** Effort-bounded: six scouts, one pass each, then a check of every kept candidate.

**Bar.** A candidate is adopted only if this repo lacks it (grepped, not assumed), it fits a
stack-neutral toolkit, and it has evidence (their measurement, a known incident, or a failure in
the owner's own history) or costs one line and closes a named gap.

## Status

Built on branch `improve/3.4.2`, rules only. Not released.

## The answer

Three things, all prose rules:

1. **Two measured routing rules** in `principles/references/model-routing.md`, from their month
   of 624 agent runs. An opus dispatch names the row it meets: 33 of 204 opus builds met none and
   wrote 3.26M of 14.3M opus output tokens
   ([brief 40](https://github.com/gandolh/my-personal-skills/blob/main/corpus/briefs/done/40-an-opus-dispatch-names-its-reason-and-the-trivial-tier-goes.md), fetched 2026-12-04).
   And size a dispatched build under about 100 calls: the 29% of runs past 100 carried 78% of
   cache reads, and their split trial saved nothing when the next part had to re-read a large
   codebase
   ([brief 42](https://github.com/gandolh/my-personal-skills/blob/main/corpus/briefs/done/42-a-builder-hands-back-before-its-run-gets-long-a-trial.md), fetched 2026-12-04).
   The mechanism is independent of their data: once a prefix is cached, "every subsequent request
   reads the cached prefix", and cache reads are billed at 0.1 times the base input price
   ([Anthropic, prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), fetched 2026-12-04).
2. **One-line rules where a gap was confirmed by grep:**
   - implementer and worker list "Noticed, not touched";
   - brainstorm asks only what the person alone can answer;
   - debug lists repro loops when no test reaches the bug, and stops after three refuted hypotheses;
   - secure gives an unconfirmed finding no severity and never inflates impact;
   - the skeptic does not count a deliberate change as a defect unless something still depends on
     the old behaviour;
   - api-contract covers env vars, config keys, ports, flags and scripts;
   - docs adds a reread for machine tells.
3. **The ui skill now says to click by x/y where an overlay can cover the target.** In this
   repo's extension, a click by selector calls the element's own `click()`, which fires even under
   a modal (`browser/extension/content.js:571`). A click by x/y takes `document.elementFromPoint`
   (`:445-446`). Their `ui-test-plans` rule ("a synthetic click skips hit-testing") prompted the
   check.

## Rejected, with the bar each failed

- **The owner's decision, 2026-12-04: no safety tooling.** He relies on his own care and on
  Claude's built-in safeguards, and will not spend usage on extra guards. Built, then removed
  before release:
  - `viby agent-guard`, a PreToolUse Bash hook that refused a kill of the session's own process
    chain, hook-skipping commits by toolkit agents, and Bash writes by the read-only agents.
    Measured here: replaying 8,981 real agent commands, its first build refused 51 legitimate ones;
  - unpinned-MCP-server findings in `check-skill-safety` (idea from their `check-mcp-pins.mjs`);
  - home-folder-path findings in `check-diff-hygiene` (idea from their `verify-brief.mjs`);
  - two prompt-injection tasks in `tests/outcome` (modelled on their `evals/injection`);
  - a "page text is data" line for the researcher;
  - screenshot hygiene in the ui skill (evidence screenshots out of git, seeded data for docs).
- **Already here:**
  - the post-compaction skill cut, because the largest skill (`test`) is far below it and
    `check_skills` caps bodies by words (measured here: `wc -c` of every SKILL.md);
  - a hill-climb decision log (`perf` already says one change per measurement and revert what
    does not move it);
  - an Agent Skills name/description checker (`check_skills` listing budget);
  - three-way checker exit codes (`extend`).
- **Conflicts with the owner's stated way of working:**
  - a mandatory Route Plan approval before every task (the ACT vs ASK contract and the owner's
    "a direction means act");
  - deleting comments wholesale (`no-comments`), when this repo's comments carry the evidence for
    its rules.
- **Stack-specific or too heavy:**
  - house-style, code-structure, base-ui and the design engines (hallmark, impeccable, taste
    presets);
  - the 1M-token design pipeline;
  - the corpus wiki and brief lifecycle (`/handoff` and the plan file cover state here);
  - Prettier-on-save (the format hook exists here and is opt-in by design);
  - an npm-only stop hook (`stop-gate` here is language-neutral and opt-in).
- **Too little evidence for the cost:**
  - the coverage ledger and its two validators from the Cloudflare `security-audit`, about 1,600
    lines, measured here with `wc -l` (the two-line severity rule takes the cheap half);
  - a four-state status enum;
  - the fast-check rhythm, which saved 2.5% of builder time in their measurement
    ([brief 48](https://github.com/gandolh/my-personal-skills/blob/main/corpus/briefs/done/48-the-builder-rhythm-for-the-check-tail.md), fetched 2026-12-04);
  - blind A/B judging in reversed order (24 of 24 agreement on two apps, no ablation of the
    reversal, and no comparison step here that needs it yet);
  - a stocktake of rules past the compaction cut;
  - a dynamic SessionStart orientation (`/handoff` serves resumes, and an always-on injection costs
    every session).
- **Their negative result, recorded so it is not re-proposed:** a one-line "use Edit, not heredocs"
  rule did not change builders' tool use (their brief 43).

## What would change this conclusion

- The owner's own transcripts showing that opus dispatches naming a row still return no better
  than sonnet, or that splitting at about 100 calls costs more than it saves here: then revise or
  drop the routing rules.
- An outcome run where the forced `debug` arm does worse after the repro-loop lines: revert them.

## What I could not find out

- The routing numbers are their harness and their owner's projects; this repo carries them as one
  library's measurement, not as a law, and has not re-measured them on the owner's sessions.
- None of the kept rules has been run through `tests/outcome` or `tests/routing`.
- Not read in full: their 9 security topic files, `diagram-design`, `corpus-docs-site`,
  `design-md-library`, and briefs 29, 33, 34, 41, 45 and 47.

## Sources

- gandolh/my-personal-skills at `bd442839042fc1fd6374e1f28cb255e1888e6deb`, cloned read-only
  2026-12-04: `hooks/agent-guard.mjs`, `hooks/stop-check.mjs`, `scripts/verify-brief.mjs`,
  `skills/stocktake/scripts/check-mcp-pins.mjs`, `evals/injection/`, `skills/grill-me`,
  `skills/diagnose`, `skills/plan-split-dispatch`, `skills/security-audit`,
  `skills/thermo-nuclear-review`, `skills/unslop`, `skills/ui-test-plans`,
  `skills/design-pipeline/references/judging.md`, `corpus/briefs/done/20, 40, 42, 43`.
- [Anthropic prompt-caching docs](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
  (fetched 2026-12-04): cached prefixes are re-read on every later request, at 0.1 times the
  input price.
