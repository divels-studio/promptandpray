# 0051_audit-kinds

**The product decisions reach the operator before a plan is audited, the readiness result is
reported by kind and never by its total, and two readiness findings are notes. This update
re-renders the core, three stage files and the Reviewer agent where one was rendered.**

## What changes

`ORCHESTRATOR.md`, § The operator does not arbitrate engineering decisions: a shape of what the user
sees - a screen, a step, a document, a message - is never offered alone; the dialog carries at least
one real alternative and what each costs, and when the COO sees no second shape worth building it
names the one it set aside and why. § How the COO speaks to the operator, rule 6: a plan report
names the readiness rows by kind and the correction counts, no longer the blocker count.

`review.md`, § A blocker names a loss: the suppression dual gains two notes at readiness - a proof
the ticket has yet to write (judged at the code pass, where the test exists) and a break the
project's own compile or type-check step reports (it stops the Writer's first run) - with the cases
neither reaches. § Plan readiness: on a delta pass the scope is the brief's delta form; a delta pass
adds its `outside the delta:` lines under the counts; the class cell of a BLOCKER row carries one
loss word; a decision about what the user sees that the decisions do not record as the operator's
is a `decision` row, which the COO disposes `asked`.

`plan.md`, § Plan readiness review: the cycle names the two dialogs - the shape of what the user sees
before the planner, and every decision about what the user sees that carries no operator word before
the readiness pass; the pass reads the brief's delta form on a delta pass; an `asked` row is
answered by the operator, and a loss the row names stays the
row's until the revised plan removes it or the answer shows it is not there; the second pass-economy
trigger names the `data`, `access`, `migration` and `race` rows; a new paragraph reports the result
by kind, never by its total, and offers a further pass only on the two triggers, as a delta pass;
the class-16 pointer no longer sends the reader to check 4, which is the dependency order.

`ticket.md`, § Proof-surface feasibility: a test the ticket has yet to write whose described
assertion could stay green is a note at readiness, judged at the code pass.

The Reviewer agent, § Plan-readiness mode: on a delta pass it returns the `outside the delta:` lines
its brief asks for, and the brief's delta form is its scope.

Outside the rendered files, arriving with the version:

- `templates/briefs/readiness-codex.md` - the two notes in the carried blocker text, two INFO
  examples, the loss words and their order in OUTPUT SHAPE, the `outside the delta:` output line,
  the auditor's backstop for an unrecorded decision about what the user sees, the delta form of the
  later-pass block, and that block serving a pass after the second, the later-pass rules reaching
  every pass after the first, a carried row closed by the operator's answer, and the consumer
  question's compile-step exception;
- `templates/briefs/planner.md` - the handoff at most ~30 lines with item 6 (what the user sees),
  and the ROUND FILE slot applying the answer written beside every `asked` row;
- `skills/plan/SKILL.md` - the dialog before the planner (Step 3), the dialog before the paid pass
  (Step 5), the report paragraph, the pass-2 trigger, the delta form of an offered pass, a pass
  beyond the second, an `asked` row answered, the `outside the delta:` lines read and recorded, the
  approval report by kind and the plan row's pass-1 cell by loss word;
- `skills/review/SKILL.md` - the loss-word and report pointers, the pass-2 trigger, the delta form
  at resume and on the Claude host, the `outside the delta:` line relayed, the delta scope in Step 1
  and in the plan-mode scope;
- `docs/READINESS_CLASSES.md` - classes 1 and 9.

## What this migration does

- One `rerender-managed-region` operation of `.claude/aiwf-native/ORCHESTRATOR.md` (whole file),
  its additions block carried.
- Three `rerender-managed-region` operations: `.claude/aiwf-native/doctrine/review.md`, `plan.md`
  and `ticket.md` (whole files), each additions block carried.
- One `rerender-managed-region` of `.claude/agents/reviewer.md` with `ifRecorded: true`: a project
  that records no such file - the usual case when its Reviewer and review rows are all
  Codex-hosted - sees the operation reported as skipped; a Reviewer agent file that exists
  unrecorded is never overwritten and is re-rendered by a `/pnp:roles --set` or `--reset` run.
- One `note` (`audit-kinds-0-3-26`): `/pnp:update` prints it with the CHANGELOG blocks and its six
  `docRefs`.

## What it leaves alone

In `aiwf.config.json` the apply writes only the engine's own bookkeeping - the installation stamps
`_aiwf.installedPluginVersion` and `_aiwf.lastMigrationApplied`, the `_aiwf.managedRegions` records
of the files it re-renders, and the `$schema` pointer when it is stale -
and changes the value of no other config key. As on every apply, the file is written back in the
engine's key order, and a config still carrying the older bookkeeping shape has its `_aiwf` block
normalised on load. The ask-ruleset, the Writer and QA agents, `AGENTS.md`, the managed `CLAUDE.md`
region and every operator-owned file - the overrides document included - are left alone. A plan
row already written into a plan index keeps its 0.3.25 cells. A local rule of the project's own on
the product dialog stays its own and is never rewritten.

## Superseded local rules

None: the CHANGELOG block's `Retires local rules:` line reads `none`.
