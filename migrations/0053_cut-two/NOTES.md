# 0053_cut-two

**The second cut: what 0.3.27 left standing that can still steer an auditor or a COO back to the
old weight, plus three boundaries and a visual route the operator chose for this release. This
update re-renders the core and three stage files.**

## What changes

`ORCHESTRATOR.md`, § COO owns broad scans - Discovery precedes dispatch: the brief carries
`file:line` pointers where the Writer acts on a changed contract, not an exhaustive list; the
consumer grep is owed for a definition whose meaning changes and that code outside the ticket's own
files consumes - an exported helper, a stored or transmitted shape, an access rule - and not for a
rename, a removal or a re-typing the compile or type-check step reports, nor a file-local
definition. Guard (b): a question the operator skipped is not "no answer" - that work pauses and
nothing of it is committed until he answers.

`work.md`, § Routes: an `E2E: no` ticket's visual criteria close on the COO's own look or the
operator's live look at the close, against the reference the brief names.

`plan.md`, § Plan readiness review: the cycle asks the operator only for a business input or a
material choice, a factual or feasibility unknown settled in the tree or at execution; the
mechanical gate holds a landed folder's tickets that its previous stamp names to no byte cap; the
cut question is judged against the approved release boundary; "the result is reported by kind" no
longer says "never by its total"; check 5 owes stable semantics also for a persistent-data,
authorization or external contract.

`ticket.md`: stable semantics are owed for a persistent-data, authorization or external contract
even when one ticket ships both halves; the fact-check gate starts with deterministic checks, the
COO opens only the few claims its decision rests on and one scan agent takes a longer list, and an
exact model id no longer forces it.

Outside the rendered files, arriving with the version: `templates/briefs/readiness-codex.md`,
`templates/briefs/planner.md`, `templates/briefs/research.md`, `templates/briefs/writer-dispatch.md`,
`skills/plan/SKILL.md`, `skills/review/SKILL.md`, `skills/qa/SKILL.md`, `docs/READINESS_CLASSES.md`,
and `scripts/engine/plan-gate.js` (the byte cap of a landed plan).

## What this migration does

- Four `rerender-managed-region` operations: `.claude/aiwf-native/ORCHESTRATOR.md` and the stage
  files `work.md`, `plan.md` and `ticket.md` (whole files), each additions block carried.
- One `note` (`cut-two-0-3-28`): `/pnp:update` prints it with the CHANGELOG blocks and its `docRefs`.

## What it leaves alone

In `aiwf.config.json` the apply writes only the engine's own bookkeeping - the installation stamps
`_aiwf.installedPluginVersion` and `_aiwf.lastMigrationApplied`, the `_aiwf.managedRegions` records
of the files it re-renders, and the `$schema` pointer when it is stale - and changes the value of no
other config key, `plan.ticketByteCap` included. No stamp is rewritten: a landed plan's existing
`stamp.json` is what the gate reads. The ask-ruleset, every agent file, `AGENTS.md`, the managed
`CLAUDE.md` region and every operator-owned file are left alone. A local rule of the project's own
stays its own.

## Superseded local rules

`plan.md § project additions: The ticket byte cap` - a local rule that lets a landed plan pass under
the cap it landed under is now carried by the gate itself.
