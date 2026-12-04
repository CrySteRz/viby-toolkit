# §3b — Stage multi-step fan-out with a script

Read before any fan-out.

## The decision rule: a workflow, or just dispatch?

Fanning out is the default either way (§3). What this file decides is *how*.

| The work is | Do this | Because |
|---|---|---|
| **One stage** — sweep an area, map a codebase, search N ways, run N detectors | **Dispatch 3–4 agents in parallel, in one message.** No script. | A script buys nothing when there is nothing to sequence, and "one agent is not a workflow" applies to one stage too. |
| **Staged** — fan out, then verify/refute each result, then synthesise | **Author a `Workflow`.** | The stages are the part that decays. Declared once, they run identically every time. |

The skills that are staged, and say so: `orchestrate` (research → plan → verify → review),
`review` (review → validate), `study` (research → verify → audit). Everything else —
`explore`, `debug`, `plan`, `migrate`, `secure`, `perf`, `adopt` — is one stage, and dispatches
directly.

When a one-stage sweep turns out to need a verification pass, that is the signal to promote it to a
workflow, not to bolt a second round of hand-dispatch onto the first.

## Why a script for the staged case

Evidence behind every rule here: `docs/studies/2026-08-27-workflow-orchestration-default.md`.

## Why a script and not a paragraph

Two measured reasons, not taste.

- **System design is the single largest failure category in multi-agent systems — 44.2%**, ahead of
  inter-agent misalignment at 32.3% (MAST, 1642 traces). Prose instructions are a design that gets
  re-improvised on every run, under whatever context pressure the session is in. A script is the
  design pinned down, identical on run 1 and run 40.
- **Centralized coordination contains error amplification to 4.4x, versus 17.2x for independent
  agents** (Kim et al., arXiv 2512.08296). A workflow is centralized coordination: every result
  returns through the orchestrator, and no agent hands work to another agent.

There is a third, practical reason. A skill's own instructions are a legitimate authorization to call
the `Workflow` tool, so a skill that says "author a workflow" gets one **without the user having to ask
for it** — no `ultracode`, no request from the user.

## The five shape rules

**1. Everything a workflow spawns is READ-ONLY. Writes stay on the main thread.**

This is the fan-out law (§3), and it is the rule the evidence is most one-sided about. Nine search
angles failed to find a single published ablation where parallel *writers* beat a single-agent
baseline on a coding benchmark. Meanwhile the winning scaffolds — Live-SWE-agent (79.2% SWE-bench
Verified), Meta's Confucius (74.6%), OpenHands, SWE-agent — are all single-threaded loops whose
subagents only read. Anthropic's guidance for this very platform: *"Two subagents editing the same
file in parallel is a recipe for conflict."*

So the pattern is **workflow → you → workflow**, not one workflow that writes:

```
phase('Research')  → N read-only agents  → you decide and WRITE inline
phase('Verify')    → N read-only agents  → you fix inline
```

The narrow exception is the mapped-partition case in `the-fan-out-law.md` — disjoint file ownership,
hubs taken by you first, `isolation: 'worktree'`. If you cannot name the partition, it does not apply.

**2. Cap a stage at 3–4 agents.**

*"per-agent reasoning capacity becomes prohibitively thin beyond 3-4 agents, creating a hard resource
ceiling."* More agents is not more coverage past that point; it is thinner reasoning each. Widen by
running another stage, not by widening the stage.

**3. Don't fan out what the main thread already does well.**

*"coordination yields diminishing or negative returns (beta=-0.408, p<0.001) once single-agent
baselines exceed ~45%."* Fan-out is a **coverage** tool for work whose baseline is weak — sweeping an
unfamiliar codebase, hunting an unknown-shaped bug, searching literature. For a task the main thread
handles reliably, a workflow makes the result *worse*, not merely slower. A known file and a known
symbol is still an inline read (§3), and no amount of orchestration changes that.

**4. `pipeline()` by default; a barrier only for a real cross-item need.**

Removing synchronization barriers measured a **3.5–4.9x** recovery (FlashEvolve). A barrier is correct
only when stage N genuinely needs all of stage N-1 at once — dedup across the full set, an early exit
on zero results, a prompt that references "the other findings". "I need to flatten first" is not a
cross-item need; do it inside a stage.

**5. Keep return schemas loose enough to reason in.**

Schema-forcing **measurably degrades reasoning, and worse under stricter constraints** (EMNLP 2024).
This cuts against the instinct to over-specify. Give every schema a free-text field — `reasoning`,
`verdict`, `notFound` — beside the structured ones, and never force a shape so tight the agent has to
abandon its argument to fit it. Structure the parts you will *machine-read*; leave prose for the parts
you will *judge*.

**Web research stages get no schema at all.** A researcher spends its turns on searching and reaches
the output step last. Here are the results from the owner's runs:

| Date | Schema | Researchers | Result |
|---|---|---|---|
| 2026-09-22 | 8 required keys | 10 | 3 failed; 2 more returned placeholder output (`answer: "test"`) |
| 2026-10-29 | 3 required keys | 4 | 2 "completed without calling StructuredOutput" |
| 2026-10-29 rerun | none, fixed bullet format | 2 | 2 returned |
| 2026-11-08 | none | 4 | 4 returned |

A turn cap may also explain the 2026-10-29 failures. Even so, the plain format never failed.

So give a researcher a fixed plain-markdown format and no schema:
- one bullet per finding: claim, verbatim quote, URL, fetched or search-summary;
- then a `Gaps:` section;
- the line "a short honest report beats a padded one; never write placeholder text".

Keep schemas for short verify and judge stages, whose whole job is the structured answer.

## The skeleton

```js
export const meta = {
  name: 'review-diff',
  description: 'Review a diff across dimensions, then adversarially verify each finding',
  phases: [{ title: 'Review' }, { title: 'Verify' }],
}

const FINDINGS = { /* structured fields + a free-text `reasoning` */ }

phase('Review')
const results = await pipeline(
  DIMENSIONS.slice(0, 4),                                    // rule 2
  d => agent(d.brief, { label: `review:${d.key}`, phase: 'Review',
                        agentType: 'viby-toolkit:reviewer',   // read-only by design — rule 1
                        schema: FINDINGS }),
  r => parallel((r?.findings ?? []).map(f => () =>            // no barrier between stages — rule 4
        agent(refuteBrief(f), { phase: 'Verify',
                                agentType: 'viby-toolkit:skeptic' })))
)
return { results: results.filter(Boolean) }                   // you reconcile — rule 1
```

Notes that save a re-run:

- `agent()` returns `null` when an agent is skipped or dies. **Always `.filter(Boolean)`** before use.
- `parallel()` never rejects; a thrown thunk becomes `null` in the array.
- Use the toolkit's own read-only agents by `agentType` — `viby-toolkit:scout`, `researcher`,
  `reviewer`, `skeptic`, `debugger`. They are read-only by construction, which is rule 1 enforced by
  the tool rather than by the prompt. Where none fits, use `viby-toolkit:worker` (next section).
- No `Date.now()` / `Math.random()` in a script; they break resume. Vary by index instead.
- **Launch only in a turn whose latest user message asks for the work.**
  - Every agent receives that one message as "the only user voice". The message is fixed at launch.
  - If the user asks a side question before the launch, answer it, end the turn, and launch on the
    next go-ahead.
  - A run launched from a turn that opened with a task notification relays no user message at all.
  - Owner's runs, 2026-10-16: a Sonnet builder relayed a side question. It answered the question and
    built nothing.
  - Claude Code 2.1.301 fixed a related step-skip. This case has not been retested since.
  - Put "questions from the user are for the main thread, not a reason to stop" in long briefs.
- **An agent's return is final, so it cannot wait for something.** An agent that arms a background
  wait and replies has already returned, and the script reads its reply as the result. So a stage
  that needs a held resource takes the lock itself, inside one shell command, or reports "lock held"
  and leaves the retry to the script. In the owner's run of 2026-10-31, an agent replied "will reply
  free", and four dependent stages then hit the held lock.
- Concurrency is capped around 10 regardless of how many items you pass, so passing 40 items is safe —
  it is the *stage width per decision* that rule 2 constrains, not the queue length.
- The script is persisted to disk and the run is resumable — edit the file and re-invoke with
  `{scriptPath, resumeFromRunId}` and unchanged agents replay from cache instead of re-running.

## Cost rules for every script

Workflow agents were ~76% of measured usage (owner's transcripts, 2026-09-28 to 2026-10-13), so
these are rules, not tips.

- **Set `model` and `effort` on every `agent()` call.** Only a typed toolkit agent's frontmatter may
  stand in for them. An agent with neither inherits the session's effort at launch: 74% of workflow
  agents did, often at max. Thinking stays in context and is re-read every turn (Sonnet 5.5: ~2,100
  thinking tokens per turn at max, ~60 at medium). Claude Code changed this in two releases, but the
  rule stands:
  - Since 2.1.317, an agent on a *different* model from the main thread uses that model's saved or
    default effort.
  - Since 2.1.316, `CLAUDE_CODE_SUBAGENT_EFFORT` sets a fallback.

  A same-model agent with nothing set still inherits the session's effort.
- **Route by stage.** `max` only for one hard problem, never for a fan-out.

  | Stage | agentType | model | effort |
  |---|---|---|---|
  | Scout, inventory, refute | the typed `scout` / `skeptic` (frontmatter: sonnet, low / medium); else `viby-toolkit:worker` | sonnet | medium (worker) |
  | Verify, web research | the typed `researcher` (frontmatter: sonnet, medium); else `viby-toolkit:worker` | sonnet | high (worker) |
  | Build (only under rule 1's mapped-partition exception, `isolation: 'worktree'`), review, synthesis | `viby-toolkit:worker` | opus | xhigh (worker) |

  A typed agent runs at its frontmatter effort unless the call sets one.

  The typed `reviewer` in `/viby-toolkit:review` keeps its Sonnet frontmatter: its failures were turn
  caps (all 67 cut runs stopped exactly at 25), not the model. The typed `scout` now runs on Sonnet at
  low effort: on Haiku it was cut at its cap in 43 of 62 runs, against 6 of 81 on Sonnet.
- **`agentType: 'viby-toolkit:worker'` for any stage no specialised agent fits.** It is the default
  workflow agent minus six tools workflow agents never call (Artifact once in 171,522 tool calls;
  Skill twice in 4,088 default agents), and the ~30K-character skill listing came only with Skill. A default
  workflow agent starts at a median 45.8K tokens of context, a typed toolkit agent at 13–15K. The
  worker has no `maxTurns`; its `effort: high` is only a fallback that the call's `effort` overrides.
- **Keep fan-out siblings identical** in model, effort, agentType, schema and cwd: agents that match on
  all of them build the same tools-and-system-prompt prefix and share one prompt cache.
- **After editing a script, resume the run** (`resumeFromRunId`) instead of relaunching it, and put the
  stages most likely to change last: the first agent whose prompt differs re-runs, and so does every
  agent after it. Resume needs Claude Code 2.1.318 or later. Before 2.1.305, finished `pipeline()`
  and `parallel()` agents ran again. Before 2.1.318, so did agents finished before a usage limit.
  When the prompt that must change belongs to an early stage that other, finished tasks follow,
  do not edit and resume: resume unchanged (builder briefs carry "if work from an interrupted run
  is on disk, continue from it"), or launch a new, smaller workflow with only the pending items.
  On 2026-11-13 an edited early prompt re-ran about seven finished agents of other tasks, and a
  second fix pass edited crates that were already done.
- **Ask for short returns.** Use a schema for verify and judge stages, and plain markdown for research
  (rule 5). Big results go to a file; return its path and at most 10 lines.
- **Never quote a turn budget above the agent's `maxTurns`.** Agents do not count their turns, so the
  cap stops them: 81 of 90 failed typed agents stopped exactly at it, and a cut workflow agent fails or
  returns an empty string. Briefs promised more than the cap in 44 of 101 implementer and 60 of 117 reviewer
  prompts that named a budget.
- **State the budget below the cap, and say what to do when it runs out.** For example: "HARD
  BUDGET: at most N rounds of tool calls; at round N stop and return what you have; a partial result
  returned beats a complete one lost."
  - Owner's runs, 2026-10-10: 11 of 11 scouts with one broad question each were cut off and returned
    nothing. The relaunch returned 16 of 16. It used narrow questions that named their files, the
    stated budget and the stop sentence, and no extra write step before the return.
  - Those changes were made together, so no single one gets the credit; use all of them.
- **At most 3 builders run at once; read-only agents may run wider.** Cost is concurrency × turns ×
  context size, because every turn re-reads the whole context.
  - Owner's runs, 2026-10-28: nine Opus builders started within three minutes. They used up two
    5-hour usage windows in about 2 hours each. When resumed, the builders cut off at the limit ran
    again from the start.
  - Hold the cap with a slot gate in the script.
  - Have builders commit after each finished piece, so a cut run loses little.
  - Split any run whose context would pass about 100 turns into stages at natural steps, each
    ending in a hand-off note: steps done, commits, files, the state of each check, what the next
    stage needs. For example, one agent runs and saves evidence, then a fresh agent writes it up.
    Do not split where the next stage must re-read a large codebase before its first edit.
- **Disk and processes are cost too; agents leave nothing behind.** Every agent that builds deletes
  the build output of any copy it made, drops the databases it created, and checks before returning
  that no test process it started is still alive. Planted-fault and mutation runs go under
  `timeout` (`gtimeout` where only coreutils' copy exists), because an agent's command timeout does
  not kill the child. At each check of a long run, the main thread lists orphans
  (`ps -Ao pid,ppid,pcpu,etime,command | awk '$2==1'`) and the scratch folder's size.
  - Owner's runs, 2026-11-13: verifier copies and build output reached 88 GB in the project and
    149 GB in the temp folder, with 63 throwaway databases left behind. An orphaned test binary ran
    at about 490% CPU for nearly 15 hours, and its load made other agents' timing tests flaky.
- **Never set `CLAUDE_CODE_WORKFLOW_SUBAGENT_MODEL` or `subagentPromptCacheTtl`.** The first moves every
  stage, build and review included, to one model. The second puts agents on the 1h cache, an estimated
  net loss of 5–12 points of usage: every cache write costs 2× instead of 1.25×.

## When NOT to author a workflow

Say so and work inline. A workflow has real setup cost and the 45% rule is unforgiving.

- A one-line change, a known file, a single known symbol.
- A strictly sequential chain — multi-agent variants degraded sequential-reasoning tasks by **39–70%**.
- Anything where you would spawn one agent. One agent is not a workflow; just read the file.
- Fewer than ~3 genuinely independent lines of inquiry. Two inline reads beat a two-agent workflow.

## Best-of-N: only behind a real verifier

Sampling K attempts and picking the best raises *oracle* coverage steeply (15.9% → 56% at K=250 on
SWE-bench Lite). But real selection is the bottleneck: at K=16 on SWE-bench Verified the oracle sits
11–25 points above what the best real verifier achieves, and with a weak verifier the compute-optimal
K collapses to **≤5, sometimes 0** — extra samples then *lower* accuracy by feeding false positives in.

So: best-of-N is worth it **only where an executed check decides the winner** — a test that runs, a
type error, a reproduced crash. Never where the selector is another model's opinion. This is the
justification for review's "execute, don't argue" rule, and the reason not to generalise it.
