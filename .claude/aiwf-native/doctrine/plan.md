<!-- Managed by PromptAndPray. `/pnp:setup` renders this file and `/pnp:update` re-renders it,
     overwriting any edit. Text of your own goes between the project additions markers at the end of
     this file - every re-render carries it over; a local rule there opens with the heading of the
     rule it modifies. -->

# Plan stage - PromptAndPray

Read IN FULL by `/pnp:plan` at its first step, beside the always-on `ORCHESTRATOR.md` and
`dev/PROJECT_OVERRIDES.md`. It carries the planning lock, the readiness cycle and the durable
history of a plan - its folder and the ledger; the archive and the roadmap writes are executed at a
ticket's close and stand in `ticket.md`.

## Planning lock

`/plan` and any explicit request to plan before implementation activate a planning-only lock that
binds every role in the loop; native Plan Mode alone is not the authority (it does not constrain the
Writer or the Codex runs).

While locked, the COO may read files, inspect Git state, research, compare options, and present
a concrete plan, and update its own agent-local memory with facts and preferences (a rule-bearing
memory write goes through guard (g), `ORCHESTRATOR.md` § Operator-interaction guards, even under
the lock); such memory is not project workflow authority.

Until the concrete plan is presented and the operator explicitly approves its execution, the COO
must not:

- dispatch or advance an **implementation** brief, or commit a change to the Git-tracked PLAN.
  Composing the draft plan and a read-only plan-readiness brief (each carrying its risk threshold +
  stop condition) is **explicitly permitted**: the
  draft folder `<plansDir>/drafts/<ABBR>/` and `<plansDir>/readiness/<ABBR>/` are written
  UNTRACKED under the lock and committed only at the landing; an extension of a landed plan is
  drafted the same way, as an UNCOMMITTED edit of `<plansDir>/active/<ABBR>/` and its
  `<plansDir>/readiness/<ABBR>/`, and lands with the extension's own docs commit;
- delegate to the Writer subagent, QA, or another implementation run - the planner excepted: it is
  dispatched as the `writer` agent type with the planner brief, writes only under
  `<plansDir>/drafts/<ABBR>/`, and implements nothing (`/pnp:plan`);
- edit the repository, agent/tooling configuration, or other project state - the planning's own
  files above and the roadmap entry excepted;
- stage, commit, switch/create branches, merge, push, or perform another Git mutation.

The sole orchestration exception is the read-only plan-readiness review through the plan-readiness
mode of `/pnp:review`, which `/pnp:plan` calls. It does not release the lock or authorize
implementation. Selecting an option (`A`, `B`, `C`) chooses direction; it is not approval to
execute. Execution approval applies to the presented plan only; commit, merge, push, destructive and
system-changing gates remain separate, and plan mode does not replace them.

## Plan readiness review

Plans for durable R2 work and all R3 work receive an independent read-only review before the COO
presents the final plan for execution approval; small R1 and non-durable R2 work do not. Neither
the planner nor the COO approves its own plan. `/pnp:plan` runs the cycle; this section is its
doctrine. The COO owns the routine engineering choices inside it and asks the operator only when an
unresolved alternative would materially change product intent, an architecture boundary,
security/external risk or cost, or an irreversible outcome.

**The cycle.** One roadmap entry per idea (`<plansDir>/ROADMAP.md`) -> research by one or two
scan-tier agents in a fresh context, BEFORE the first sentence of the plan: the Code Map, what the
code does today, and the consumers and adjacent contracts of every touched surface, as pointers ->
`DECISIONS.md`: numbered decisions, a Deferred list and Open Questions; an open question stops the
cycle until the operator answers, and an unknown is never written down as an assumption -> where
the plan changes what the user sees, its shape shown to the operator with an alternative and its
cost, before the planner (`/pnp:plan` Step 3) -> the COO decides the plan's ticket count from the
roadmap entry's Size and the research, as a decision with one reason, before the planner -> the planner agent writes `<plansDir>/drafts/<ABBR>/` (the index,
which declares that count, at most that many tickets with their six fields and a Code Map, the gates
each ticket passes in order) and returns a structured handoff - which decision lands in which
ticket, the dependencies checked, the risks left, the evidence
pointers; the COO reads the files and does not write the plan -> the mechanical gate -> every
decision about what the user sees that carries no operator word put to him (`/pnp:plan` Step 5) ->
ONE readiness pass -> the COO's triage -> at most 2 revisions -> the operator's approval -> the
landing
(guard (e), `ORCHESTRATOR.md` § Operator-interaction guards).

**The mechanical gate.** `scripts/engine/plan-gate.js --stamp <folder>` checks the folder contract -
the index, the declared ticket count (`Tickets: <n> - <reason>` in the index; absent -> 3; a
malformed line refuses), the configured ticket byte cap (`plan.ticketByteCap`, factory 6,144) per
ticket (its header `Status:` line not counted), the six headings, every decision of this plan cited,
cross-references resolved, no bare open item, Code Map paths that exist, and every
`Side by side: <REF>, <REF>[, <REF> ...]` line of the index (column 0; two or more tickets that run
beside each other; no line -> nothing checked): a malformed line, an unknown or repeated ref, or a
path two of its tickets' Code Maps share - equal, or a directory containing it, the longer path
named, because a commit by path staging cannot separate them - refuses - and writes the
SHA-256 stamp to `<plansDir>/readiness/<ABBR>/stamp.json`; `--check` confirms it, and every
revision is stamped again. A plan-class pass does not start without a current stamp: the Codex
review wrapper refuses it (exit 2) and Gate 2 denies a Claude reviewer dispatch whose brief carries
`Class: plan`. Honest limit: the gate proves shape, citations and that the text is the stamped one;
it cannot prove the plan is good.

**The pass and the blocker contract.** The pass runs on the `review.plan` row (`/pnp:roles`). Its
brief is the `COVERED BY:` line, `Class: plan`, `PLAN: <folder>` and the shipped readiness brief,
whose `TEST POLICY:` line names the project's test policy to the auditor (`review.md` § The
project's test policy and the auditor).
The auditor reads the complete folder against the tree -
on a delta pass, the scope of the brief's delta form - and returns every material gap at once; the
output contract (one findings table, one `BLOCKERS: <n> INFO: <m>` line, what a BLOCKER is, what is
out of scope) is `review.md` § Plan readiness (before implementation). A readiness
pass runs only through `/pnp:plan` Step 6, which applies `/pnp:review` Step 3's dispatch mechanics
with the skill loaded before any scan agent; a hand-built readiness pass is a route violation.

**Triage and the round file.** The COO disposes of every finding - fixed / rejected with a
refutation / deferred / asked / `note: land` / `note: drop` (a BLOCKER row that names no loss,
landed or dropped like INFO, with no revision counted; a notes-only handoff to the live planner is
no counted revision) - in `<plansDir>/readiness/<ABBR>/round-<N>.md`: the table verbatim
plus a disposition column. A finding that disputes a recorded decision goes to the operator, not
into a revision. An `asked` row is answered by the operator: the COO writes the answer into the
decision and beside the row, and a behaviour it changes
goes to the live planner with the revision, before the approval. The answer settles the choice; a
loss the row names stays the row's until the revised plan removes it or the answer shows it is not
there. The planner writes the fix. A revision closes the blockers it was handed and adds
nothing new. **A finding that opens new surface** - one that can be answered only by something the
plan does not have: a lock, a helper, a new write path, a collection written by another path - takes
one of two dispositions, by name: `deferred to the next plan` (the surface leaves this plan's scope;
a roadmap line at the landing) or `asked` (the plan's scope is wrong; the cycle stops and the
operator decides) - never `fixed` by expansion. **Its suppression dual:** a finding that names a
loss and is closed by wording, a command, a pointer or a property the plan already has is `fixed` in
the revision; one that names no loss is `note: land` or `note: drop`. A revision that does not
reduce the count of carried OPEN rows stops the cycle and goes to the operator; a blocker born of
added scope is named separately, never counted as carried. The auditor's cut question
(`docs/READINESS_CLASSES.md` class 16): every ticket is one shippable piece with
one code commit - two tickets that are one, or a plan that is two missions, is a BLOCKER when one of
them cannot ship alone without a loss (`review.md` § A blocker names a loss); otherwise a note.

**Pass economy.** Pass 1 rides the plan's standing word. A second pass runs only on the operator's
own explicit word, and only when pass 1 returned a BLOCKER that
reverses a decision the operator made - a `D-NN` carrying the operator's words or a dialog answer -
or the COO names a risk - security, tenancy, concurrency,
transactions: the `data`, `access`, `migration` and `race` rows - after a substantive revision; its
brief carries `round-1.md` verbatim (`ticket.md` § Fail aggregation). **Its
suppression dual:** a BLOCKER that
reverses a COO decision is a revision, never a second pass. `review.plan.passes` is the
ceiling (factory 2) and no pass runs beyond it without the operator's explicit word; at `0` the plan
gets no auditor, which `/pnp:roles` prints as `no auditor`. **A mechanism admitted after a
new-surface finding restarts the count.** When the operator's answer to an `asked` disposition puts
the mechanism INTO the plan, the next pass is a pass 1 again - cold, over the whole re-stamped
folder, the earlier round files carried as history, the ceiling counted from it - because a resumed
session would be reading a plan that no longer exists; the word that admits the mechanism is the
word for that pass. **Its suppression dual:** a revision of wording, a command, a pointer or a
property the plan already has keeps the resumed pass.

**The result is reported by kind, never by its total.** After a pass the COO tells the operator,
in this order: the rows on the structure - `data`, `access`, `migration`, `race` - each in one
clause; the product questions - the `decision` rows about what the user sees, does or loses -
which reach him as dialogs; the rows of behaviour and proof - `user`, `proof` - with the
`decision` rows about how the thing is built, which are the COO's (`ORCHESTRATOR.md` § The
operator does not arbitrate engineering decisions), as one count, which the planner closes in the
revision. The total is not a verdict on the plan: a pass at full depth returns another batch on
every cold read, so the count measures the auditor's depth, not the plan. A further pass is
offered only on the two triggers of **Pass economy**, in one sentence naming the trigger and its
rows, never on the count; the pass offered is the delta pass - over those rows and what their
revision touched, on the readiness brief's delta form, resumed where the host resumes a session
(`/pnp:review` Step 3) - never a second cold read of the whole plan. **Its suppression dual:** a
pass the operator asks for in his own words runs as he asks - the cost gate is his; a restarted
count (**Pass economy**) is cold by its own rule.

**The session rule.** A readiness cycle starts in a fresh session. The COO session holds the plan
index, the state and the verdict lines; it reads the approved tickets once and carries no revision
body and no review body. The ticket boundary - about 400k tokens, a heavy ticket, what a ticket's
session reads, the session brief: `ticket.md` § The ticket boundary.

No separate audit backlog, handoff file, narrative report, universal DoR, or universal DoD is
created: the stamp and the round files are the readiness history.

The readiness review checks only:

1. the plan matches the actual repository state;
2. scope and out-of-scope boundaries are clear;
3. no hidden discovery or unresolved architectural decision remains - for every write the plan
   adds or changes, the lock that holds it and what runs beside it are named (`docs/READINESS_CLASSES.md`
   class 15: a race left as an accepted residual is an open decision);
4. tickets/steps are executable in the correct dependency order;
5. acceptance criteria are sufficient, and every verification command is literal and can fail -
   runnable as written, with a named output that would mean "broken" - read only over what the
   plan itself introduces; the project's cited procedure is not re-audited;
6. branch, worktree, and Git prerequisites are valid.

The approved plan is the durable Git authority after the operator approves execution.

## Durable development history

A durable record is required when work is multi-session, changes architecture,
migrations/security/access policy, or important domain behavior, or is likely to need future
code-level explanation. Small R1/R2 fixes do not receive an artificial document.

Every durable initiative uses **one living Mission PLAN**, including when it has multiple
tickets; no separate active BACKLOG file. The PLAN keeps:

1. product/problem context and repository reality discovered during planning;
2. mission goal, scope/out-of-scope, architecture boundaries, decisions, and rejected
   alternatives that matter later;
3. an executable ticket ledger: stable Ticket Ref, context/problem, outcome, scope, dependencies,
   affected areas, acceptance criteria, and verification; a paid review the plan schedules beyond
   the readiness passes and the diff audit - a cold audit of existing code, say - is written into
   its ticket with its scope and estimated cost, and the plan's approval is then that pass's word,
   quoted in its COVERED BY line;

Items 4-5 - the completion record and the closeout in two halves - and the archive of a finished
plan with the roadmap writes: `ticket.md` § Durable development history.

Do not copy raw orchestration conversation, assignee/status changes, or review rounds into the
PLAN.

Use the configured paths (`paths.plansDir`):

```text
<plansDir>/ROADMAP.md                         one LIVE entry per idea, its plans listed under it
<plansDir>/drafts/<ABBR>/                     the draft folder, untracked, while the plan is one
<plansDir>/readiness/<ABBR>/                  stamp.json + round-<N>.md + ledger.md, committed at landing, kept
<plansDir>/active/<ABBR>/PLAN_<ABBR>.md       the index + DECISIONS.md, RESEARCH.md, tickets/, records/
<plansDir>/active/PLAN_<ABBR>.md              an older single-file plan, still read
<plansDir>/archive/
```

The scratch directory carries the live loop mechanics only - a plan's proof written there would
disappear with it. The approved PLAN is written to Git only after the planning lock is released -
and then immediately, by the COO itself (docs class), before production-code changes begin: the
landing commit, which also takes the readiness history (`/pnp:plan` Step 6). Rough personal notes
are inputs, never implementation authority. When a durable record is warranted:

- **one prefix per plan.** A plan file is `PLAN_<ABBR>.md` - a folder plan's index
  `active/<ABBR>/PLAN_<ABBR>.md` carries the same name - where `<ABBR>` is **2 to 8 uppercase
  letters `A-Z`**, and every ticket in that plan carries the Ticket Ref `<ABBR>-<NNN>`: the SAME
  abbreviation plus a **three-digit** sequential number that is never reused - not even for a
  dropped ticket. That grammar is what the tooling reads: the dispatch gate turns it into a
  filename (`PLAN_<ABBR>.md`, then `<ABBR>/PLAN_<ABBR>.md`, then `<ABBR>/tickets/<ABBR>-<NNN>.md`)
  and the self-check holds a plan to it. An `<ABBR>` is never reused by a later plan: its
  `<plansDir>/readiness/<ABBR>/` outlives the plan;
- **a ticket born in flight takes the same abbreviation and the next free number**; a different
  abbreviation means a different plan, never a foreign ref inside an existing one;
- **a candidate has no ref.** Proposed work carries a title and nothing else; it earns its
  `<ABBR>-<NNN>` when written into a plan. It is registered where it is born, in that session,
  with its retrigger or expiry condition, and a done item is marked, never deleted;
- choose the abbreviation so it identifies the actual product/workstream. The convention is not
  retroactive: older plans and refs keep their names, and the tools fall back to a full scan;
- the durable ledger is the living Mission PLAN itself - no separate runtime work-item store;
- carry the Ticket Ref, PLAN path, and ticket-section anchor in the Writer brief, instead of
  copying the plan into it;
- use the stable Ticket Ref in commit bodies (`Refs: ABC-001`) and in code comments only when it
  preserves a non-obvious architectural, compatibility, security, or domain reason.

Do not update Markdown for assignee changes, review rounds, or other live events. Update the
ticket section once after that ticket is accepted, then the Mission closeout once, and archive.

The resume memory is state, not a log: it holds only the current state, rewritten whole at every
checkpoint, while history lives in the records, the readiness folders and git. A repository copy of
a live artifact is refreshed at the canon moment - when anything declares it canon, and after each
later iteration - and the check is a mechanical diff or size comparison against the live file.

### The ledger

Beside the plans an installation keeps one operator-owned page, the **ledger** - the transfer
surface of the config - at the configured `paths.transferSurface`, or at the legacy fallback
`<plansDir>/PNP_CANDIDATES.md` when that key is absent. It is a pointer index and nothing else: one
line per plan under `## Plans`, pointing at the plan's `readiness/<ABBR>/` and its `records/`, plus
the rows that belong to no plan. A plan's ruling and pass-statistics rows live in
`<plansDir>/readiness/<ABBR>/ledger.md`, a ticket's events in its record's `## Events`; the ledger
keeps only the ruling, the pass, the event or the dropped idea no plan owns, one line each with a
pointer rather than a retelling. `/pnp:plan` writes a plan's `## Plans` line at the landing and the
archiving rewrites it (§ Durable development history). `/pnp:setup` writes the key
(`<plansDir>/LEDGER.md` when the answers carry none), seeds the page once from
`templates/LEDGER.md.tmpl` and never writes it again; an installation older than the key receives
it from `/pnp:update` (migration `0026_ledger`, the same seed, kept when the file exists). The
skeleton:

```markdown
# Ledger

Seeded once and then yours: nothing in the plugin records this file, hashes it or rewrites it, so an
update never touches what you put here. It is a pointer index. Under Plans, one line per plan names
its readiness folder and its records; a plan's own rulings and passes live in its readiness folder's
`ledger.md`. Under Rows that belong to no plan, one row per ruling, pass, event or dropped idea that
no plan owns, shaped `| date | kind | text | pointer |`. Ideas live in `ROADMAP.md` under the plans
directory.

## Plans

## Rows that belong to no plan
```

<!-- project additions -->
<!-- /project additions -->
