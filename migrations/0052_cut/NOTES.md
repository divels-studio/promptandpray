# 0052_cut

**A release that removes and narrows. It adds no obligation, gate, check, agent, dialog or
measurement. This update re-renders the core, four stage files and the Reviewer agent where one was
rendered.**

## What changes

`ORCHESTRATOR.md`, § The operator does not arbitrate engineering decisions: the sentence that a
shape of what the user sees is never offered alone - a real alternative and its cost beside it - is
removed; the product dialog that names the field or behaviour the user loses, the strict reading and
"the user sees less than before stops the ticket" stay. Guard (b): a ticket born mid-work carries no
question whether it gets an audit pass - the audit table decides.

`work.md`, § COO routing: check 2 no longer counts a worklist item without a `file:line` anchor as an
open decision, and the dynamic clause no longer reads the checks over an anchored worklist.

`review.md`, § Plan readiness: the auditor reads the agreed outcome, the ticket cut and the cited
boundaries and checks the material risks, instead of the complete folder against the tree with a
lock for every write; "a decision left to the Writer" is a loss only where the choice changes what is
saved, billed, disclosed, refused or available to the user.

`plan.md`, § Plan readiness review: the cycle loses the dialog before the paid pass, and Step 3's
conversation is about the choices above, over the current screen or a concrete example; the auditor's
assignment follows the readiness brief; the cold restart of the pass count after an admitted
mechanism and the sentence that the count measures the auditor's depth are removed; check 3 names the
state that must stay true where money, access or stored data could go materially wrong, with an
explicit lock only where the database's own guarantees do not keep it; check 5 no longer asks for
literal, runnable commands in the plan.

`ticket.md`: "the brief carries its full precision in the first draft" becomes "the brief carries the
decisions, not the implementation" - a plan ticket owes no test matrix, literal verify command or
`file:line` worklist, and exact shapes only for a contract two separately shipped parts must agree
on; § Proof-surface feasibility no longer extends the verify-command rule to the plan document; the
fact-check gate returns the false and unverifiable claims a diff relies on.

The Reviewer agent, § Plan-readiness mode: it reads what the brief's assignment names - the brief's
scope is the authority on both hosts.

Outside the rendered files, arriving with the version:

- `templates/briefs/readiness-codex.md` - the short assignment and stop condition, the narrowed
  `decision` loss, two INFO examples removed;
- `templates/briefs/planner.md` - the CLOSING GREPS slot and `## Closing greps`, the worklist /
  test-matrix / literal-command duty and handoff item 6 removed;
- `templates/briefs/research.md` - the read / lock / write rows removed;
- `templates/briefs/writer-dispatch.md` - a file outside the Code Map is touched only where the
  outcome needs it and named in the hand-back;
- `skills/plan/SKILL.md` - Step 3 narrowed, the CLOSING GREPS fill, the runnability pre-pass and the
  dialog before the paid pass removed, the restarted count removed;
- `skills/review/SKILL.md` - an incomplete evidence pack is no longer a finding by itself, the
  fact-check gate is proportional and returns no per-claim ledger, the plan scope follows the brief,
  the `passes` values point at `/pnp:roles`;
- `skills/work/SKILL.md`, `skills/mission/SKILL.md` - the audit-pass question and the duplicated
  model-policy line removed;
- `skills/brief/SKILL.md`, `docs/SESSION_BRIEF_RECIPE.md` - the brief is a pointer;
- `docs/READINESS_CLASSES.md` - classes 12 and 15;
- `templates/memory-seeds/subagent-delegation-belt-and-braces.md` - the policy is pointed at, not
  repeated in every handover.

## What this migration does

- One `rerender-managed-region` operation of `.claude/aiwf-native/ORCHESTRATOR.md` (whole file),
  its additions block carried.
- Four `rerender-managed-region` operations: `.claude/aiwf-native/doctrine/work.md`, `review.md`,
  `plan.md` and `ticket.md` (whole files), each additions block carried.
- One `rerender-managed-region` of `.claude/agents/reviewer.md` with `ifRecorded: true`: a project
  that records no such file sees the operation reported as skipped; a Reviewer agent file that exists
  unrecorded is never overwritten and is re-rendered by a `/pnp:roles --set` or `--reset` run.
- One `note` (`cut-0-3-27`): `/pnp:update` prints it with the CHANGELOG blocks and its `docRefs`.

## What it leaves alone

In `aiwf.config.json` the apply writes only the engine's own bookkeeping - the installation stamps
`_aiwf.installedPluginVersion` and `_aiwf.lastMigrationApplied`, the `_aiwf.managedRegions` records
of the files it re-renders, and the `$schema` pointer when it is stale - and changes the value of no
other config key, `plan.ticketByteCap` included. The ask-ruleset, the Writer and QA agents,
`AGENTS.md`, the managed `CLAUDE.md` region and every operator-owned file - the overrides document
included - are left alone. A plan already landed keeps its tickets and its `## Closing greps`
section; nothing reads that section any more. A local rule of the project's own stays its own.

## Superseded local rules

None: the CHANGELOG block's `Retires local rules:` line reads `none`.
