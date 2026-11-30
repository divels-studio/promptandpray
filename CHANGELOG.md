# Changelog

All notable changes to PromptAndPray (`pnp`) are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow strict
`MAJOR.MINOR.PATCH` as enforced by `scripts/update/validate-payload.mjs`.

## [0.3.28] - 2026-11-30

The second cut: what 0.3.27 left standing that can still steer an auditor or a COO back to the old
weight. Beside it stand three boundaries and a visual route for QA that the operator chose for this
release. They are named as such below; each narrows a duty or replaces a stop, and none adds a pass,
a gate or an agent. Migration `0053_cut-two` re-renders the core `ORCHESTRATOR.md` and three stage
files and carries one `note`. Holes are named where a cut leaves one.

### Changed

- **One definition of a decision at readiness** - the readiness brief keeps "a choice that changes
  what is saved, billed, disclosed, refused or available to the user" and loses "or what must the
  Writer decide alone?" and the broad output wording.
- **The readiness classes are a vocabulary, not an assignment** - `docs/READINESS_CLASSES.md`:
  "Classes for material findings already identified"; class 16 judges the ticket cut against the
  approved release boundary, and a coordinated release does not by itself demand old / new
  coexistence (also `plan.md`).
- **The delta form changes only the source scope** - the readiness brief: the assignment and its
  threshold hold on a delta pass.
- **Discovery by the change it protects** - the research brief and `ORCHESTRATOR.md` § COO owns broad
  scans: the affected business path, and the consumers of a definition whose meaning changes and
  that code outside the ticket's own files consumes (an exported helper, a stored or transmitted
  shape, an access rule); the brief's `file:line` pointers stand where the Writer acts on such a
  contract, not as an exhaustive list. Hole: a consumer of a definition that is not exported is
  found by the tests or the code audit.
- **The fact-check gate is proportional in work** - `/pnp:review` Step 2b and `ticket.md`: relied-on
  facts are checked deterministically first (a grep, a path that exists, a command run); the COO
  opens itself only the few claims its decision rests on, and one scan agent stays the instrument
  for a longer list.
- **`/pnp:plan` asks only what the operator alone can give** - a factual or feasibility unknown is
  settled in the tree or at execution, unless it invalidates the plan; a business input or a material
  choice is asked in Step 3's one conversation; the ticket cut inside an agreed deliverable is the
  COO's and asks no new word (also `plan.md`).
- **A skipped question pauses the work** - guard (b): a question the operator skipped is not "no
  answer"; that work pauses and nothing of it is committed until he answers. It is a prohibition,
  not a duty; "with no answer in the same session it is committed with the question recorded as
  open" stays for an operator who is not there.
- **Boundary: the Writer's files** (operator's dialog answer) - the Writer brief: an ordinary file
  outside the Code Map that the outcome needs may be touched and is named in the hand-back; before a
  file of another live workstream or an escalation boundary the Writer stops and hands back.
- **Boundary: stable semantics** (operator's dialog answer) - `ticket.md`, `plan.md` check 5, the
  planner brief: owed also for a persistent-data, an authorization or an external contract even when
  one ticket ships both halves; never with them a complete worklist or internal shapes.
- **Boundary: the ticket byte cap of a landed plan** (operator's dialog answer) -
  `scripts/engine/plan-gate.js`: in a folder under `<plansDir>/active/`, a ticket the previous stamp
  names is not held to the byte cap - it passed the cap in force when it was stamped; a ticket the
  previous stamp does not name, every ticket of a folder with no previous stamp, and every ticket of
  a draft are held to the current cap. The stamp is verified as before. Hole: a landed ticket may
  grow past the cap through later edits; the cap shapes a plan while it is drafted.
- **A visual route for QA** (operator's dialog answer) - `/pnp:qa`: a visual criterion needs no spec;
  a screenshot (of a passing run where the runner keeps one, or one the COO or the operator took) or
  a live look closes it, judged against the reference the brief names and never against taste - with
  none named it is a note "no reference"; the same look is the evidence, compared by no other role;
  a spec only for behaviour that needs browser-and-server proof. It creates no QA pass: an `E2E: no`
  ticket's visual criteria close on the COO's own look or the operator's look at the close (also
  `work.md`).

### Removed

- **The zero-INFO sentence** of the readiness brief - "a pass that returns zero INFO ... has
  misfiled them".
- **"Never by its total"** - `plan.md`, `/pnp:plan`, `/pnp:review`: the readiness result is reported
  by kind, and a project whose own rule asks for the total reports it.
- **The fact-check gate's re-dispatch on a sampled reply** (it now settles only the rows it names)
  and **"an exact model id alone forces the gate"** - a reviewer on a scan-tier model skips it.
- **The consumer grep for every changed definition** - none for a rename, a removal or a re-typing
  the project's compile or type-check step reports, nor for a file-local definition.

Retires local rules: plan.md § project additions: The ticket byte cap

## [0.3.27] - 2026-11-29

A release that removes and narrows: it adds no obligation, gate, check, agent, dialog or
measurement. The readiness audit stops reviewing code before there is code, and the plan stops
carrying the implementation's detail. Migration `0052_cut` re-renders the core `ORCHESTRATOR.md`,
four stage files and, where it is recorded, the Reviewer agent, and carries one `note`. Where a cut
leaves a hole, the hole is named below under `### Removed` and left open. A local rule of your own
that restores a removed duty stays yours: review it against this block on your operator's word.

### Changed

- **The readiness auditor's assignment** - `templates/briefs/readiness-codex.md`: read the agreed
  outcome, the ticket cut and the cited project boundaries; check the material risks to stored data,
  money, access, migration or an existing user workflow; open the source for each concern; state the
  input, the consequence and the smallest decision needed; leave implementation and test mechanics to
  the Writer and the code review; stop after the named risk paths. The test-policy and product-stage
  slots, "a blocker names a loss", the two notes of 0.3.26, the loss word and the delta form stay.
  - `review.md` § Plan readiness, `plan.md` § Plan readiness review, the Reviewer agent and
    `/pnp:review` follow it; the brief's scope is the authority on both hosts.
- **A decision left to the Writer is one that changes what is saved, billed, disclosed, refused or
  available to the user** - a label, a column's place or the reuse of an existing component is the
  Writer's (the readiness brief, `review.md`, readiness class 12). `/pnp:plan` Step 3 is one
  conversation about those choices, over the current screen or a concrete example.
- **State that must stay true, not a lock for every write** - readiness class 15 and `plan.md` check
  3: where a change can leave money, access or stored data materially wrong, the plan names the state
  that must stay true; an explicit lock only where the database's own guarantees (transaction, unique
  key, foreign key, an atomic conditional update) do not keep it.
- **The brief carries the decisions, not the implementation** - `ticket.md`, `plan.md` check 5, the
  planner brief: a plan ticket owes no `file:line` worklist, enumerated test matrix or literal verify
  command; exact shapes only for a contract two separately shipped parts must agree on. The Writer
  brief: a file outside the Code Map is touched only where the outcome needs it, and named in the
  hand-back.
- **The fact-check gate is proportional** - `/pnp:review` Step 2b and `ticket.md`: it checks the
  claims a diff relies on and returns only the false and unverifiable ones, with a count line.
- **The session brief is a pointer** - `docs/SESSION_BRIEF_RECIPE.md`, `/pnp:brief`: the plan and the
  ticket, branch, HEAD and tree state, what is in flight, the open risk, the machine-local facts that
  cost a pass; approved semantics not "improved", what must not be touched or run, and every deviation
  flagged stay in the Writer brief.

### Removed

- **The code review before there is code** - the readiness brief's "every material gap at once", the
  search of every changed surface's consumers and the count comparison, "can every acceptance command
  run", the read / lock / write rows (also from the research brief) and the stop condition that
  required those searches. Hole: a production reader the plan misses is caught at the ticket's
  discovery scan or by the code audit; a command that cannot run, when the ticket runs.
- **The closing greps in the plan** - the planner brief's CLOSING GREPS slot and `## Closing greps`,
  and the fill of `/pnp:plan` Step 4. The consumer search stays at the ticket's dispatch
  (`ORCHESTRATOR.md` § COO owns broad scans). A landed plan keeps its section; nothing reads it.
- **The runnability pre-pass and the dialog before the paid pass** - `/pnp:plan` Step 5 (0.3.3,
  0.3.26) and the planner's handoff item 6. Hole: a choice the narrowed Step 3 does not cover - a
  label, a layout - reaches the operator only when the product is run.
- **"A race left as an accepted residual is an open decision"** - readiness class 15. Hole: a race on
  a write that cannot leave money, access or stored data materially wrong is not audited at readiness.
- **An alternative beside every shape of what the user sees** - `ORCHESTRATOR.md` § The operator does
  not arbitrate engineering decisions. The product dialog that names what the user loses, and "the
  user sees less than before stops the ticket", stay.
- **The cold restart of the pass count, and "the count measures the auditor's depth"** - `plan.md`
  § Pass economy, `/pnp:plan`. A second pass stays on the operator's word, in the delta form.
- **The audit-pass question for a ticket born mid-work** - guard (b), `/pnp:work`, `/pnp:mission`: the
  audit table decides.
- **"An incomplete evidence pack is itself a finding"** and the fact-check gate's per-claim ledger of
  verified rows - `/pnp:review`.
- **COO routing check 2's "a worklist item without a `file:line` anchor"** - `work.md`: with the
  worklist no longer owed by the plan, it would send every ticket to the top tier.
- **Duplicates** - the model-policy line of the `/pnp:work` and `/pnp:mission` summaries (it read
  "always" beside the Writer's "never"); the `passes` values in `/pnp:review`, now a pointer to
  `/pnp:roles`; the nine mandatory sections of the session brief and its verbatim subagent clause;
  the seed `subagent-delegation-belt-and-braces` no longer asks for that clause in every handover.

Retires local rules: none

## [0.3.26] - 2026-11-29

The product decisions reach the operator before a plan is audited, the readiness result is reported
by kind, and two readiness findings become notes. Migration `0051_audit-kinds` re-renders the core
`ORCHESTRATOR.md`, three stage files and, where it is recorded, the Reviewer agent, and carries one
`note`. A Claude-hosted Reviewer whose agent file the update did not re-render is re-rendered by a
`/pnp:roles --set` or `--reset` run. A plan row already written keeps its 0.3.25 cells, and a local
rule of your own on the product dialog stays your own.

### Added

- **Product decisions before the plan's audit (AUDK-001)** - a shape of what the user sees - a
  screen, a step, a document, a message - is never offered alone: the dialog carries at least one
  real alternative and what each costs (`ORCHESTRATOR.md` § The operator does not arbitrate
  engineering decisions).
  - `/pnp:plan` Step 3 shows the shape to the operator before the planner is dispatched; Step 5 puts
    to him, before the paid pass, every decision about what the user sees, does or loses that carries
    neither his words nor a dialog answer.
  - The planner's handoff gains item 6 - those choices, one line each - and its cap is ~30 lines.
  - The readiness auditor files such an unrecorded decision as a `decision` row, which the COO
    disposes `asked`.
- **A delta form of the readiness brief (AUDK-001)** - a later pass the COO offers reads only the
  carried rows, the text their revision changed and the consumers of that text, never the whole plan
  cold again.
  - A finding outside that scope is one uncounted `outside the delta:` line under the table, settled
    like an out-of-scope finding.
  - On a Claude-hosted Reviewer a delta pass is a fresh dispatch with the same form; a pass the
    operator asks for cold, and a restarted count, use the whole-plan form.
  - A pass after the second runs on the same block, filled from the preceding round file, and an
    OPEN row blocks the landing on pass 2 and on every later pass.

### Changed

- **The readiness result is reported by kind, never by its total (AUDK-001)** - the class cell of a
  BLOCKER row carries one loss word: `data`, `access`, `migration`, `race`, `user`, `decision` or
  `proof`; a row that names more than one loss carries the first in the order `data`, `access`,
  `migration`, `race`, `decision`, `user`, `proof`.
  - After a pass the COO reports the rows on the structure, each in one clause, then the product
    questions as dialogs, then the rows of behaviour and proof as one count (`plan.md` § Plan
    readiness review).
  - A further pass is offered only on the two triggers of Pass economy, as a delta pass, never on
    the count.
  - The approval report and the plan's `pnp-measure` row carry the pass-1 rows by kind, and the
    core's summary rule follows.
- **Two readiness findings are notes (AUDK-001)** - a proof the ticket has yet to write, judged at
  the code pass, where the test exists; and a break the project's own compile or type-check step
  reports, which stops the Writer's first run (`review.md` § A blocker names a loss).
  - Neither note reaches - each stays judged as before: a floor behaviour for which the plan names no
    proof at all, an existing test the plan relies on as its proof, a proof no in-scope surface can
    observe, a reader that breaks only when the product runs, and a project whose verify commands
    carry no compile or type-check step.
  - The readiness brief's opening question on consumers follows: a missed production reader the
    change breaks is INFO when the project's compile or type-check step reports the break.
- **An `asked` row is closed by the operator's answer (AUDK-001)** - the COO writes the answer into
  the decision and beside the row, and a behaviour it changes goes to the live planner with the
  revision; a loss the row names stays open until the revised plan removes it or the answer shows it
  is not there, and a later pass marks such a row CLOSED on either.

### Fixed

- **The class-16 pointer in `plan.md` (AUDK-001)** - the triage's cut question pointed at
  `docs/READINESS_CLASSES.md` class 16 "under check 4", which is the dependency order; it now names
  the class alone.

Retires local rules: none

## [0.3.25] - 2026-11-24

What an auditor may block on, what a plan writes down, and what the loop measures. Migration
`0050_audit-loss` re-renders three stage files and, where it is recorded, the Reviewer agent, and
carries one `note`. A local rule that points the auditor or the planner at the project's product
stage now duplicates the new `PRODUCT STAGE:` line for the readiness and code audits: delete it, or
keep it for QA only, on your operator's word.

### Added

- **A PRODUCT STAGE slot beside TEST POLICY (AUDR-001)** - the readiness brief, the code-review brief
  and the planner brief carry a `PRODUCT STAGE:` line naming the overrides document's § Product
  stage, or `none`.
  - What the stage does not ask for is a note, never a blocker, and is never planned for; what it
    lists as mandatory is not loosened; it never lowers the floor (`review.md` § The project's test
    policy and the auditor).
  - The overrides seed carries a `## Product stage` section for a new project; an existing project
    writes its own when it wants one.
- **Two fixed-form measurement rows (AUDR-001)** - one `pnp-measure` row per plan, written into its
  index at the landing, and one per ticket, written into its record at the close, so one grep
  collects them.
  - The plan row: who planned, the readiness passes and revisions, pass 1's blockers by kind (loss
    named / no loss named / rejected), the auditor's and the agents' spend as the tools print it.
  - The ticket row: the code pass's blockers by kind, correction rounds, the effort split, the
    defects after the close, and what in the plan turned out wrong at execution.
  - Filled from figures the COO already holds; an unknown figure is `-`, never asked.

### Changed

- **A blocker names a loss, at both audits (AUDR-001)** - `review.md` § A blocker names a loss: a
  BLOCKER names what is lost if the work runs as written - data or money wrong, an access or tenancy
  hole, a migration that fails or blocks live traffic, a race that loses a write, something the user
  sees wrong or cannot do, a decision left to the Writer, a proof that does not test the ticket's own
  property.
  - A finding about wording, order, proof form, evidence or record is a note: no revision, no pass.
  - The readiness brief carries the same text; the triage gains the disposition `note: land` /
    `note: drop`, and a pass 2 marks such a row NOTED.
  - The floor stays, and so do the code-pass blockers for a failing, skipped or narrowed test and an
    unrun verify row; a missing red run is not one.
  - Three older rules follow it: a readiness proof blocks only when it cannot observe the ticket's own
    property (`ticket.md` § Proof-surface feasibility), a finding closed by wording is `fixed` in a
    revision only when it names a loss, and a ticket cut (readiness class 16) blocks only when a
    ticket cannot ship alone without a loss.
- **The plan does not restate the verification procedure (AUDR-001)** - a ticket names its own test
  files, cases, reset and the acceptance commands of its own properties; who runs which check, in
  what order and against which baseline is the project's test policy, cited by one line.
- **Plan-form duties scale with the change (AUDR-001)** - read / lock / write rows are owed where a
  write's order, lock or statements change, one sentence for a write that only carries one more
  column; a closing-grep set for a symbol whose definition changes, none for one only added.
- **The context measurement leaves `/pnp:plan` and the record (AUDR-001)** - no start or approval
  number, no question to the operator about the context size, no "COO session at close" column.

Retires local rules: `plan.md § project additions: The product stage`; narrowed, not retired: `review.md § project additions: The product stage` - its readiness and code-review half is the payload's now, its QA half stays local

## [0.3.24] - 2026-11-22

The self-check corrected, not the gates. Migration `0049_selfcheck-posix-rows` carries one `note`
and re-renders nothing.

### Fixed

- **Two self-check rows expected the decision from before 0.3.23 on Linux and macOS (HANDBACK-003)** -
  the full self-check of 0.3.23 printed two red rows there, both named `(p2) main + R2 open`, under
  GATE 3 SURFACE and GATE 3 PLANNING: they asserted a deny for a root-level file whose name holds
  backslashes and ends in `.md`. The gates were right - such a file is a root-level markdown file.
  - The surface row expects an allow on every platform, and a new row `(p2b)` shows that off Windows
    the allow comes from the root-level `*.md` rule, not from the transfer surface.
  - The planning row names a `.ts` file, so the folder test alone decides it.
  - Nothing changes on Windows. The 0.3.23 fix of the bash wrappers is confirmed on the macOS CI leg.

Retires local rules: none

## [0.3.23] - 2026-11-22

Two POSIX defects fixed; nothing changes on Windows. Migration `0048_posix-path-identity` carries
one `note` and re-renders nothing.

### Fixed

- **Gate 1 and Gate 3 judge a write target by the host's own path separator (HANDBACK-002)** - on
  Linux and macOS a backslash is a filename character, so a root-level file whose name holds one is
  judged as that one file.
  - `docs\x.js` and `.aiwf\x.js` no longer pass Gate 3 as the docs or scratch class.
  - A root file named `..\x.js` is no longer read as outside the project, by either gate.
  - A root file whose name holds a backslash and ends in `.md` is a root-level `*.md` file and
    passes Gate 3 as one; before, it was read as a nested path and denied.
- **The `--brief-file` ambiguity check of the bash wrappers runs on bash 3.2 (HANDBACK-002)** -
  `codex-review.sh` and `codex-qa.sh` read stdin for that check through one `node` call instead of
  `read -N`, an option the macOS default shell does not have: there the read failed, stdin looked
  empty and a brief on stdin beside the flag was never refused.
  - The bound is unchanged: 64 KiB or 2 seconds, whichever comes first.
  - A check that could not run is a refusal, never a pass.
  - Run before the release on a Windows host's bash only; the linux and macOS proof is the CI leg
    on the pushed commit.

Retires local rules: none

## [0.3.22] - 2026-11-22

Who decides what about tests. The project decides what is tested, the auditor whether a test is
honest, with a floor no project policy lowers; this supersedes 0.3.21's required-note rule.
Migration `0047_test-authority` re-renders the core, four stage files and the Writer agent and
carries one `note`. A local rule that points the auditor at the project's test policy now duplicates
`review.md` § The project's test policy and the auditor, and one that makes a weak test over
confirmed code a blocker or a required fix outside the floor contradicts it: delete or narrow each
on your operator's word.

### Added

- **The project's test policy binds both audits** - `review.md` § The project's test policy and the
  auditor: the overrides document's § Test policy is named to the auditor on a `TEST POLICY:` line
  of every readiness and review brief; the absence of a test the policy excludes is never a finding.
  - The auditor decides whether a test that exists is honest and whether the code is correct.
  - The floor: a behavior that writes stored data, computes money, or sits on a migration,
    access-policy, grants, auth or permission-model surface always owes its proof.
- **A helper agent's hand-back file (HANDBACK-001)** - Gate 1 passes a non-writer agent's write under
  the scratch directory's `agents/` folder and nowhere else inside the project root; the
  Claude-hosted Reviewer and QA stay refused everywhere inside it.
  - `ORCHESTRATOR.md` tripwire 3: a hand-back too long for a reply is written whole to the path the
    brief names there, and the reply is a summary and that path.
  - The self-check carries the new rows with their named-fault controls, the spike probes three
    rows.
- **The record's numbers** - `templates/briefs/record.md` § Measurements: the auditor's blockers by
  kind, the effort split (test Writers / production Writers / fact-check of test prose), the defects
  that reached the operator after the close.

### Changed

- **A test weakness over confirmed code is a plain note** - `review.md` § Test findings on confirmed
  code: listed in the record, settled at the close, nobody fixes it in the ticket; a required note,
  closed by the Writer before the commit with no second pass, only on the floor.
- **The brief's test list is the whole list** - `ticket.md` § Ticket brief contract and the Writer
  agent: a Writer adds no test case its brief does not list and asks instead; a case the COO adds
  goes into the ticket with its ruling before the dispatch.
- **Three clarifications where the generic text read against a project's test policy** - the
  brief's E2E line picks the route row, so a UI ticket with `E2E: no` has no spec, no E2E run and no
  QA (`work.md` § Routes, `ticket.md` § Role boundaries).
  - The handoff E2E is run by the COO or a check agent it dispatches; a project whose overrides
    document says so accepts the Writer's kept green run instead (`work.md` § Tests).
  - Tripwire 4's instrument "made to fail on purpose" is a script, a grep or a gate; a test follows
    `review.md` § Test quality (`ORCHESTRATOR.md` § COO owns broad scans).
- **Migration `0047_test-authority`** - re-renders `.claude/aiwf-native/ORCHESTRATOR.md`,
  `doctrine/work.md`, `ticket.md`, `plan.md`, `review.md` and `.claude/agents/writer.md` and prints
  one `note`.

Closes consumer candidates: the auditor's blockers by kind in every record (the record's numbers);
tripwire 3 against Gate 1 - a procedure agent told to write under the scratch directory and refused
there (the hand-back folder); the E2E route of a look-only UI ticket, tripwire 4 against the
red-proof rule, and who runs the handoff E2E (the three clarifications). A project that recorded any
of them marks it shipped in 0.3.22.

Retires local rules: `review.md § project additions: What is tested is the project's call; whether a test is honest is the auditor's`, `plan.md § project additions: At readiness the same policy decides which tests a ticket must name`

## [0.3.21] - 2026-11-22

A weak or missing test over code the Reviewer confirmed is a required note, not a blocker.
Migration `0046_required-test-notes` re-renders two stage files and, where one exists, the Reviewer
agent, and carries one `note`. A local rule that makes a weak or missing test a blocker whatever the
Reviewer found in the code now contradicts `review.md` § Test findings on confirmed code: delete or
narrow it on your operator's word.

### Changed

- **A test weakness over confirmed code is a required note** - `review.md` § Test findings on
  confirmed code: when the Reviewer traced the changed behavior and found the code correct, a
  missing assertion, an assertion green under a named fault, a surface without its own proof or a
  missing unhappy-path test is a required note and never makes the verdict `fail` by itself.
  - The Writer closes every required note before the commit; the COO checks each fix by reading the
    delta and running the changed tests; no verification pass follows (`ticket.md` § Loop shape and
    its overrides - ticket work, not a correction round).
  - It is a blocker only when the Reviewer could not confirm the code without that proof; a failing
    test, a skipped or narrowed test and an unrun verify command stay blockers.
  - The Reviewer agent's output contract and the brief and Step 4 of `/pnp:review` say the same.
- **Migration `0046_required-test-notes`** - re-renders `.claude/aiwf-native/doctrine/ticket.md`
  and `review.md`, re-renders `.claude/agents/reviewer.md` where one was rendered, and prints one
  `note`.

Retires local rules: none

## [0.3.20] - 2026-11-21

The red-then-green rule is narrowed to the behavior a ticket changes. Migration
`0045_red-proof-scope` re-renders three stage files and the Writer agent and carries one `note`.
A local rule that keeps every red run as a file - `ticket.md § project additions: The RED runs are
kept as files` - now contradicts `review.md` § Test quality rather than duplicating it: delete or
narrow it on your operator's word.

### Changed

- **Red-then-green proof is owed for the behavior a ticket changes** - `review.md` § Test quality:
  the proof is owed for a new or assertion-changed test of a behavior the ticket adds or changes,
  per named fault, not per test; a test written first and seen failing against the old behavior has
  its proof; any other new test is checked by reading.
  - A missing red record is a note; a blocker only when the Reviewer names the fault under which the
    test stays green.
  - A brief, a plan's verify line or a ticket's acceptance criteria quote the rule and do not widen
    it (`ticket.md` § Ticket brief contract, the planner brief).
  - The Writer agent's VERIFY and Done contract, the Writer line of `ticket.md` § Role boundaries
    and `work.md` § Tests say the same.
- **Migration `0045_red-proof-scope`** - re-renders `.claude/aiwf-native/doctrine/work.md`,
  `ticket.md`, `review.md` and `.claude/agents/writer.md` and prints one `note`.

Retires local rules: none

## [0.3.19] - 2026-11-10

The plan gate reads a decision bullet whose title stands inside the bold. Migration
`0044_decision-title-form` carries one `note`.

### Fixed

- **The plan gate reads the title form of a decision bullet (DECFORM-001)** -
  `scripts/engine/plan-gate.js` recognises `- **D-NN <title>**` (the bold closed on the same line)
  beside `- **D-NN** <text>`.
  - A `<X>/D-NN` cross-reference into a plan written in the title form, active or archived, resolves
    and is hashed into the stamp instead of being refused as unresolved.
  - Such a plan's own decisions are read, so the "every decision cited" check may newly refuse an
    active plan whose `plan:`-tagged decision no ticket and no index line cites.
  - A first-form bullet parses and hashes exactly as before: every existing stamp stays valid;
    `/pnp:plan` keeps writing the first form and names the second.
- **Migration `0044_decision-title-form`** - prints one `note`; no managed file is re-rendered.

Retires local rules: none

## [0.3.18] - 2026-11-10

The question dialog is written in the operator's language. Migration `0043_dialog-language`
re-renders the core and carries one `note`.

### Changed

- **The question dialog speaks the operator's language** - `ORCHESTRATOR.md` § How the COO speaks
  to the operator, rule 9: the dialog's question, option labels and descriptions are written in
  `operator.language`; the English of briefs and of the tree never reaches it.
  - The seeded operator-channel line of `CLAUDE.md` reads "in chat and in every question dialog
    alike" (new installations; a seed is written once).
- **Migration `0043_dialog-language`** - re-renders `.claude/aiwf-native/ORCHESTRATOR.md` and
  prints one `note`.

Retires local rules: none

## [0.3.17] - 2026-11-08

Every skill now says what the doctrine already decided: the sentences stand in the skills, the
Writer brief template and two recipes. No managed file changes; migration `0042_skills-wording`
carries one `note`.

### Changed

- **The E2E evidence QA and the Reviewer read (SKILLS-001)** - `/pnp:qa`, `/pnp:review`,
  `docs/CODEX_REVIEW_QA_RECIPE.md`, `templates/briefs/writer-dispatch.md`.
  - Whoever ran the suite - the COO at the handoff, `/pnp:qa` after a scoped re-run - copies the
    JSON report to `<scratchDir>/<REF>-e2e-report-<N>.json` right after the run; the output dir is
    neither deleted nor run over again before that copy stands; the QA and review briefs name the copy.
  - The spec's RED run is a declared QA artifact: the Writer copies the JSON report of its spec's
    first run to `<scratchDir>/<REF>-e2e-red.json`, or says `RED run: none - because <reason>`; the
    Writer brief carries the line for `E2E: yes` tickets only.
- **Planning, the session brief and setup (SKILLS-001)** - `/pnp:plan`, `/pnp:brief`, `/pnp:setup`,
  `docs/SESSION_BRIEF_RECIPE.md`.
  - `/pnp:plan` Step 1 asks the operator nothing; the three questions (real inputs, what must stay,
    what retires) are answered after the research, and only what stays open goes to one dialog.
  - Gate refusals, unrunnable commands and revisions go to the live planner by a message, never a
    fresh dispatch while it lives; the runnability pre-pass flags a test filter that selects no test.
  - The approval report names the COO tier of each ticket.
  - `/pnp:brief` composes no brief when the state is durable - "new session, `/pnp:mission`";
    `/pnp:setup` says an auto-approving permission mode may refuse its settings write.
- **Migration `0042_skills-wording` (SKILLS-002)** - one `note` naming the sentences above; no
  managed file re-rendered (the skills and brief templates are read from the plugin root); its
  `supersedes` names the two local rules below.

Retires local rules: work.md § project additions: the E2E report is copied out; plan.md § project additions: Questions come after the research

## [0.3.16] - 2026-11-08

The doctrine's recorded open wording and gaps are closed: each rule stands once, at its home heading
in the core or a stage file, and the docs and skills that restate it moved with it. The changed core,
stage files, Writer agent and managed `CLAUDE.md` region are re-rendered by migration
`0041_doctrine-wording`.

### Changed

- **The operator channel and the standing word (DOCTR-001)** - `ORCHESTRATOR.md` § How the COO
  speaks to the operator and § Operator-interaction guards.
  - Rule 9: a question to the operator is a dialog - the harness's question tool, one topic,
    numbered options with their consequences, the recommendation first, up to four points; its dual
    in the channel filter answers the operator's own question directly.
  - Guard (b): a later remark in which the operator takes a step themselves narrows the standing
    word to what precedes that step.
  - Rule 7: an agent, a check or a pass the doctrine does not require is written into the ticket
    with its scope and cost before it is spent; the required scan-tier work rides the ticket's word.
  - A new stop class, "the user sees less than before", found by any role mid-ticket; when the word
    names no tree, the session's own project root is the tree.
- **Briefs, routing and the loop (DOCTR-001)** - `ticket.md` § Ticket brief contract, `work.md`.
  - Two fixed brief lines, `E2E: yes | no - because <reason>` and
    `Escalation: none | trigger <N> - <why>`, the second also beside the COO routing line of a plan
    ticket.
  - The expected red set: the discovery scan records the baseline-red tests by name and the Writer
    brief carries them; "stays green" is never inherited.
  - For `E2E: yes` the COO runs the spec at the handoff, before the review, and the review brief
    carries the green run's log; the live Writer is resumed by a message for every round and the
    commit.
  - R3 says "schema or data migrations of the product's persistent store"; a plugin's payload
    migration routes by its diff; the four routing checks are read after the discovery scan.
- **Readiness and enumeration (DOCTR-001)** - `plan.md` § Plan readiness review,
  `docs/READINESS_CLASSES.md`, `ORCHESTRATOR.md` § COO owns broad scans.
  - A second readiness pass only for a BLOCKER that reverses a decision the operator made; one that
    reverses a COO decision is a revision.
  - Readiness classes 17 (the NULL case of a boolean predicate) and 18 (a replaced reader's old
    contract).
  - A consumer grep's exempt list names non-callers only; a rule names the property it checks, not
    a list of kinds of work.
- **Records, the changelog and the roadmap (DOCTR-001)** - `ticket.md` § Ticket brief contract and
  § Durable development history, the Writer agent.
  - The CHANGELOG is kept in the language the project's `## Changelog format` names; the operator's
    quotes are never translated.
  - A visible-outcome ticket may close on the operator's waiver in words, quoted, the outcome marked
    as not seen by the operator.
  - A roadmap line carries the problem, never the fix; a nested list's parent closes with its last
    child, and lines leave one by one, never as a sweep.
- **Migration `0041_doctrine-wording` (DOCTR-002)** - re-renders `ORCHESTRATOR.md`, the `work`,
  `ticket` and `plan` stage files, `.claude/agents/writer.md` and the `aiwf-core` region of
  `CLAUDE.md`, every project additions block carried; one `note`.
  - The seeds `PROJECT_OVERRIDES.md` (the pass-2 line) and `ROADMAP.md` (the quote form) changed;
    an installed copy keeps its own.
  - `/pnp:roles --show` prints the plan row's note as "a reversed operator decision or a named
    risk".

Retires local rules: overrides § Communication: A question to the operator is a dialog

## [0.3.15] - 2026-11-08

The `seed-file` migration op judges its target through the real filesystem, as setup already judges
the transfer surface: a target that leaves the project through a junction or a symlink, an alias of
the transfer surface and a link standing at an absent target are refused before anything is written.

### Fixed

- **The `seed-file` op is contained through the real filesystem (SEEDFS-001)** - the update engine
  `scripts/update/migrate.mjs` judges a seed target in the order resolve, exists, canonical
  containment, surface, with setup's own helpers imported from `scripts/setup/generate.mjs` instead
  of a lexical comparison; the project-relative target stays in the summary lines and the dry-run
  overlay.
  - A target that resolves outside the project through a junction or a symlink on a parent directory
    is refused, naming where it really lands in the phrase of setup's own containment check; a
    present regular file is kept, whatever link leads to it.
  - A target that is this installation's transfer surface under another spelling - an alias through
    a junction - is refused as the surface; a link standing at an absent target is refused instead of
    written through.
  - The canonical parent is checked again right before the exclusive write, and a parent that moved
    since the plan-time check is refused; the window between that re-check and the write stays, on
    the one-executing-session-per-tree invariant.
  - `samePath` folds case on darwin as well as win32, for setup and update alike; the update suite
    proves the cases on the shipped `0026_ledger` seed path.

### Changed

- Migration `0040_seed-containment` is one `note`; nothing is re-rendered and no config key or ask
  rule changes.

Retires local rules: none

## [0.3.14] - 2026-11-07

The full self-check runs its sections in parallel groups and no longer repeats a PowerShell probe
pass it already ran; the acceptance suites spawn the embedded self-check in the project scope and
print their slowest sections; the embedded run's FAIL verdict names only a cause its scope can
produce.

### Added

- **The self-check's full run takes `--jobs <n>` and runs in four parallel groups (SUITES-002)** -
  the engine `scripts/selfcheck/aiwf-selfcheck.js` deals its 30 full-scope sections, fixed in four
  groups by name, whole and round-robin to `--jobs <n>` child processes of itself (default
  `max(1, min(4, os.availableParallelism() - 1))`); `--jobs 1` is the previous in-process run, and
  `0`, a negative or non-integer value or a bare `--jobs` exits 2 naming the flag.
  - The report is unchanged: the sections' text in the canonical order, COVERAGE, the notes, the
    tally line, FAILURES and the exit code; the dealing shows on stderr as one line per child naming
    its sections, and stdout carries nothing new.
  - A child that crashes or exits without its result is one `(uncaught)` failure naming the sections
    that never ran; the run prints `---- INCOMPLETE RUN ----` and exits 1.
  - Under `--scope project` the flag is accepted and has no effect; a child never writes, judges or
    removes the `--project-fixture` tree.
- **The four suites print their slowest sections (SUITES-001)** - the setup suite, the update
  suite, the example cycle and the self-check each print, right before their unchanged tally line, a
  `slowest sections:` block: the five slowest sections in seconds and the total (the spikes, a few
  seconds whole, print none).

### Changed

- **The suites spawn the embedded self-check in the project scope (SUITES-001)** - the three
  self-check runs inside `scripts/setup/test-setup.mjs` and `scripts/update/test-update.mjs` that
  assert only an exit code pass `--scope project`; the example cycle's step 8 keeps the full scope
  against the bumped payload copy.
- **The embedded run's FAIL verdict names its scope (SUITES-001)** -
  `scripts/selfcheck/run-selfcheck.mjs` no longer offers a missing or unusable host as a cause its
  project-scope run cannot produce; the verdict says the run checked the project layer only and that
  `/pnp:selfcheck` runs the full check.
- **One PowerShell exec pass less in the self-check (SUITES-002)** - the uncovered-id enumeration of
  the PowerShell resume controls reuses the findings of the first pass instead of running the probes
  a third time; the pristine control pass stays.
- Migration `0039_selfcheck-jobs` is one `note`; nothing is re-rendered and no config key or ask
  rule changes.

Retires local rules: none

## [0.3.13] - 2026-11-07

The self-check that setup, `/pnp:update --apply` and `/pnp:roles` run by themselves after a write
proves only the project layer they wrote, so the run after an apply no longer grows with every
release; the full self-check is unchanged and stays the default everywhere else.

### Changed

- **The embedded self-check takes the project scope (UPDCHECK-001)** - the engine
  `scripts/selfcheck/aiwf-selfcheck.js` takes `--scope project|full` (absent = `full`; any other
  value or a bare `--scope` exits 2 naming the flag), and the shared embedded run
  `scripts/selfcheck/run-selfcheck.mjs` passes `--scope project`: only the sections that read the
  real project run - PROJECT PLAN NAMING, PROJECT LAYER (rendered artifacts, config, version stamps,
  ownership bookkeeping) and the COMMIT AUTOMATION reading - with no PowerShell or bash host probed
  and no payload negative control.
  - The PASS line after a write ends `(project layer only - run `/pnp:selfcheck` for the full
    check)`; a missing or unusable bash or PowerShell now shows first at the first audit, not at
    the apply. `/pnp:update`, `/pnp:setup`, `/pnp:selfcheck` and `scripts/selfcheck/README.md` say
    what the embedded run proves and what it no longer proves.
  - The full scope is byte-for-byte the old argv - CI, a manual `/pnp:selfcheck`, every negative
    control - and gains a SCOPE CONTROLS section after NEGATIVE CONTROLS: the project scope on a
    broken copy of a project layer fails naming the broken check, and prints no payload section
    title. The header carries a `scope` line.
  - Migration `0038_selfcheck-scope` is one `note`; nothing is re-rendered and no config key or ask
    rule changes.

Retires local rules: none

## [0.3.12] - 2026-11-06

Four rules sessions kept breaking move from prose into mechanism: the habit guard denies a
`git -C` that opens a command, Gate 1 lets a non-writer write outside the project root, the plan gate refuses
side-by-side tickets whose Code Maps share a path, and the Codex wrappers print the verdict and
send the engine's stream to a log.

### Added

- **The plan gate checks side-by-side tickets (GATES-003)** - a plan index may carry `Side by side:
  <REF>, <REF>[, <REF> ...]` lines at column 0 (two or more refs; no line, nothing checked);
  `plan-gate.js` refuses a malformed line (`sidebyside-malformed`), an unknown or repeated ref
  (`sidebyside-unknown-ref`) and every path two refs of one line share in their Code Maps
  (`sidebyside-shared-path`).
  - "Share" is equality or containment - a directory row contains every path under it - and the
    problem names the longer path, because a commit by path staging cannot separate them either.
  - The planner brief's folder contract and `plan.md` § Plan readiness review name the line.

### Changed

- **The habit guard denies a `git -C` that opens a command (GATES-001)** - a sixth shape on both
  shell tools, for every actor: `git -C <path> ...` and `git -C<path> ...` as the first words of a
  command segment, whatever the verb, with the hint to run git bare from the repository root and to
  read a foreign tree with the file tools.
  - `Push-Location`, `Pop-Location` and `popd` join the `cd` prefix; the first word of a segment is
    read through a leading `&`, `{`, `(`, `$(` or a whole-word `.`, so a nested form is judged by
    the word inside it. A `git -C` deeper inside a segment (`echo $(git -C <path> status)`) is not
    read.
  - The `git -C <projectRoot> push|merge|rebase` ask rules stay, as the dialog for a project whose
    hooks are off; `ORCHESTRATOR.md` § Branch policy says so instead of "the `-C` forms ask by
    construction".
- **The Codex review and QA wrappers print the verdict, not the stream (GATES-004)** - codex's
  stdout and stderr go to one log outside the repository,
  `<temp>/pnp-codex/<key>-<class or role>-<timestamp>-<pid>.log`; the wrapper's stdout is codex's
  `-o` final message and nothing else; the exit code stays codex's.
  - New stderr lines after the run: `tokens used <N>` (the engine's last figure, labelled cumulative
    on a resume), the capacity refusal, the no-verdict line when codex wrote no final message, and
    the log path; the QA wrapper gains the same lines and the header and footer, prefixed
    `codex-qa:`.
  - On Windows the streams are captured by a new zero-dependency helper,
    `scripts/native/codex-capture.mjs`, because Windows PowerShell 5.1 re-encodes a redirected native
    stream (measured: UTF-16LE, console code page, LF to CRLF); the bash channel redirects with
    `> "$log" 2>&1`.
  - `/pnp:plan` Step 6 reads the readiness verdict from the `-o` file beside the log;
    `/pnp:review`, `/pnp:qa` and `docs/CODEX_REVIEW_QA_RECIPE.md` describe the new lines.

### Fixed

- **Gate 1 no longer refuses a non-writer's write outside the project root (GATES-002)** - a
  non-writer subagent's Edit / Write / MultiEdit / NotebookEdit passes through when every path field
  it carries resolves outside the project root (a scratch file, a temp directory); a path inside,
  the root itself, a missing or non-string field, or no path field is denied with the same text as
  before.
  - Migration `0037_habit-gates-and-codex-output` re-renders `ORCHESTRATOR.md` and `plan.md`; every
    additions block is carried.

Retires local rules: plan.md § project additions: Side-by-side tickets

## [0.3.11] - 2026-11-06

The planning briefs carry what the first measured multi-service plans taught; the Writer runs only
what it adds and the ticket's VERIFY rows are the COO's; the fact-check gate is cheaper; two stale
"brief on stdin" sentences are corrected.

### Added

- **The transactional read in the research brief** - a function the goal changes that holds a
  transaction, a lock or more than one write is read whole, and the facts carry one
  `read | lock | write` row per site; everything else stays a pointer read
  (`templates/briefs/research.md`).
- **The closing greps stand in the plan** - the planner copies the brief's `CLOSING GREPS` block into
  the index under `## Closing greps` (per set: the grep, the hit count, the hits), and the readiness
  brief verifies that section instead of re-deriving the enumeration (`templates/briefs/planner.md`,
  `templates/briefs/readiness-codex.md`).
- **The `VERIFY COMMANDS` slot of the planner brief** - `verify.commands` and `verify.e2e.runner`
  quoted verbatim from `aiwf.config.json`, so a ticket never carries a command in another shell's
  form.
- **Two dispositions for a finding that opens new surface** - `plan.md` § Plan readiness review:
  `deferred to the next plan` or `asked`, never `fixed` by expansion; a mechanism the operator admits
  into the plan after such a finding restarts the readiness count with a cold pass over the
  re-stamped folder.

### Changed

- **The Writer runs only what it adds** - the Writer agent's § VERIFY and § Done contract and
  `ticket.md` § Role boundaries now say what `work.md` § Tests said: the tests it adds (red, then
  green) and the commands its brief names; the ticket's VERIFY rows are run once by the COO or its
  check agent at the handoff.
- **The fact-check gate costs less** - `/pnp:review` Step 2b: on a code-class diff only the
  cross-reference claims; a `haiku` extraction of the claim list before the `sonnet` verification when
  the prose is long; a few-line pointer-free prose delta is the COO's own recorded read; the reply
  carries the FALSE and UNVERIFIABLE rows in full and folds the VERIFIED ones per file.
- **No hand-edit request** - `ticket.md` § Role boundaries: when auto mode refuses a write, the COO
  asks for a mode that asks and never asks the operator to open and edit a file by hand.
- **The overrides seed's "Restate scope" line** no longer asks for a confirmation before the first
  change (it contradicted guard (b)); a seed is written once, so an installed overrides document keeps
  its own line until its operator rewords it.

### Fixed

- **"The brief on stdin" in `AGENTS.md` and `review.md`** - the wrappers have read the brief from the
  file `-BriefFile` / `--brief-file` names since 0.3.7, stdin the fallback; `AGENTS.md` also names the
  rendered core and stage files among the project's canon.
  - Migration `0036_planning-briefs-and-verify-owner` re-renders `plan.md`, `ticket.md`,
    `review.md`, the Writer agent and `AGENTS.md`; every additions block is carried.

Retires local rules: plan.md § project additions: "The planning COO" rules 1-3 (the flow read before the planner; the enumeration stands in the plan; the project's commands come from the config) - its rule 4 (a data claim verified on the project's real database) stays local; plan.md § project additions: "A finding that opens new surface"; writer.md § project additions: "VERIFY - who runs it" (the Writer runs only what it adds; the ticket's VERIFY is the COO's check agent's). "Side-by-side tickets" stays local until the plan gate carries it.

## [0.3.10] - 2026-11-06

A plan's ticket count is a decision of the plan: the COO decides it with one reason before the
planner, the index declares it, and the plan gate enforces it; an index that declares nothing keeps
the cap of 3.

### Added

- **The declared ticket count (PLANCAP-001)** - the plan index carries `Tickets: <n> - <reason>`
  right under its title line (`<n>` 1-99); `plan-gate.js` enforces it instead of 3.
- **The refusal token `tickets-cap-malformed:<line>` (PLANCAP-001)** - a `Tickets:` line that breaks
  the grammar, or a second one, is refused by name; it never falls back to 3 silently.
- **Readiness class 16, ticket cut (PLANCAP-001)** - `docs/READINESS_CLASSES.md`: every ticket one
  shippable piece with one code commit; two tickets that are one, or a plan that is two missions,
  is a BLOCKER.

### Changed

- **The plan gate's cap of 3 becomes the default (PLANCAP-001)** - it applies only when the index
  declares no count; `tickets-over-cap` names the cap in force and its source.
- **The planning templates carry the count (PLANCAP-001)** - `plan.md` § Plan readiness review, the
  planner brief's `TICKET COUNT` slot and index line, the readiness brief's cut question, and
  `/pnp:plan` Step 4 and its approval report.
  - Migration `0035_declared-ticket-count` re-renders `plan.md`; its additions block is carried.

Retires local rules: none

## [0.3.9] - 2026-11-03

Each rule stands where the session that applies it reads: `/pnp:mission` closes tickets and plans,
so their close rules move to `ticket.md`; rules every working session meets move to the core.

### Changed

- **The plan's archive and the roadmap writes move to `ticket.md` (DOCSTAGE)** - from `plan.md`
  § Durable development history to the end of `ticket.md` § Durable development history, word for
  word; `/pnp:mission` never read `plan.md`.
- **The ticket boundary moves to `ticket.md` (DOCSTAGE)** - about 400k tokens, a heavy ticket, a
  ticket's reading and the session brief, from `plan.md` § Plan readiness review to a new
  `ticket.md` § The ticket boundary; `plan.md` keeps the readiness cycle's fresh session.
- **Out-of-scope findings and the status / release docs policy move to the core (DOCSTAGE)** - from
  `work.md` to `ORCHESTRATOR.md`, same headings: R1 work and planning sessions do not read
  `ticket.md`, and every door reads the core.
  - Migration `0034_ticket-close-homes` re-renders the core, `work.md`, `ticket.md`, `plan.md` and
    the managed `CLAUDE.md` region; every project additions block is carried.

Retires local rules: none

## [0.3.8] - 2026-11-02

The doctrine by stage: a session reads only the doctrine of the stage it is in, whole, by
construction of its entry command, and a project's local rule lives next to the rule it modifies.

### Added

- **Four stage files, rendered as managed artifacts (DOCSTAGE-001, DOCSTAGE-002)** - every rule of
  the loop stands in exactly one of `.claude/aiwf-native/ORCHESTRATOR.md` (the core) and
  `.claude/aiwf-native/doctrine/work.md`, `ticket.md`, `plan.md`, `review.md`.
  - Templates under `templates/doctrine/`; setup renders them, migration `0033_doctrine-stages`
    creates them on an existing installation.
  - Each ends with an empty project additions block - the home of a local rule, opening with the
    heading of the rule it modifies; a re-render carries it.
  - Setup reserves the four paths and the `doctrine` directory against an overrides document,
    transfer surface or roadmap configured onto them.
- **A Step 0.5 doctrine read in `/pnp:review`, `/pnp:qa` and `/pnp:qal` (DOCSTAGE-002)** - the core
  and `ticket.md` IN FULL, so a session that starts cold on one of them reads its stage.

### Changed

- **Every entry door reads its stage IN FULL from the rendered file (DOCSTAGE-002)** - `/pnp:work`
  the core, `work.md` and the overrides document, then `ticket.md` at an R2/R3 route;
  `/pnp:mission` `ticket.md` before a dispatch; `/pnp:plan` `plan.md`; `/pnp:arbiter` the core; the
  auditor is handed `review.md`.
  - Each read carries the suppression dual `git diff <HEAD at the read> -- <paths>`, which now fires
    in a consumer too: the paths are in its tree.
- **The payload documents shrink, none leaves (DOCSTAGE-002)** - `docs/WORKFLOW.md` is the map of the
  stage files plus § Reproducibility; `docs/LOOP.md` keeps the enforcement hooks, the commit gate,
  the honest security model and a new § Role hosts table; `docs/REVIEW_CHECKLIST.md` is a pointer
  stub. Every payload pointer to them is re-aimed at `<stage>.md § <heading>`.
- **The templates contract (DOCSTAGE-002)** - a stage template IS the rule's one copy; the other
  rendered files stay thin and point at the stage files (`templates/README.md`).
- **A QA `BLOCKED` pauses the loop and consumes no correction round (DOCSTAGE-002)** - the rule now
  stands in `/pnp:qa` at the verdict step.

### Removed

- **`/pnp:loop` (DOCSTAGE-002)** - the command restated the routing table and was not used; the
  table is `work.md` § Routing mapped to native. The self-check accepts a retired command name only
  inside a shipped migration's text.

**Consumer action:** a local rule in your overrides document that modifies a doctrine rule may move
into the project additions block of the stage file carrying that rule - on your word; the update
moves nothing of yours.

Retires local rules: none

## [0.3.7] - 2026-10-31

Every rule stands where the role that must obey it acts: the brief and record skeletons, the
rendered files and a hook carry the rules that broke while they lived away from the point of action.

### Added

- **The habit guard inside the Gate 4 hook (RULEHOME-002)** - a second responsibility of the
  git-verb hook file (the hook files stay three), for every actor, both dialects, PowerShell
  case-folded: it DENIES with a hint and never rewrites.
  - A pipe into `tail`, `head`, or `Select-Object` / `Select` with `-First` / `-Last` - hint: run to
    a log file outside the repository and Read it.
  - `cd` / `chdir` / `pushd` / `Set-Location` / `sl` leading a top-level subcommand - hint: the
    tool's own directory flag; `git -c <k=v>` - hint: drop `-c` (the ask rule stays the backstop).
  - A recogniser, not a parser: nothing inside quotes or a nested shell is judged.
- **`onFailure: "block"` on the deny-direction gates (RULEHOME-002)** - the Gate 1/3 and Gate 4
  hook commands block the call when the hook cannot start; Gate 2 keeps its ASK direction and no
  `onFailure`. Observed on Claude Code 2.1.316; the self-check cannot observe the host's failure
  handling (`docs/LOOP.md` § Enforcement of Writer-only writes).
- **Gate 4 judges `Monitor` in the Bash dialect (RULEHOME-002)** - git verbs and habits alike.
- **`-BriefFile` / `--brief-file` and per-ticket brief files (RULEHOME-002)** - the review and QA
  wrappers (both channels, not QAL) read the brief from the flag's path; without it stdin as in
  0.3.6.
  - A missing, unreadable, empty or whitespace-only file, or the flag beside a non-empty stdin, is
    exit 2 before any paid call; the 0.3.6 key rule is unchanged.
  - The skills write `<scratchDir>/<key>-review-brief.txt` (QA: `<key>-qa-brief.txt`; the plan
    skill's round file `<key>-readiness-round.txt`) and launch with the path after the flag - a
    constant command prefix, no pipe.
- **The Writer brief's standing lines and the record's closing checklist (RULEHOME-001)** - the
  Writer brief skeleton carries the payload's standing lines (HEAD guard, no dialogs, the
  background threshold, the reply length, the commit with `Refs:`) plus one project-lines slot; the
  record skeleton gains a diff-review section and a closing checklist.
- **Nothing in the scratch directory is deleted unmoved (RULEHOME-002)** - before a delete every
  file is found standing in the tree (a grep of its headings and items) or moved into git first;
  the record names each file's destination; `/pnp:plan`, `/pnp:mission` and `/pnp:work` carry it.

### Changed

- **A QA pass after the review rides the ticket's word (RULEHOME-001)** - the first passes of two
  roles on one R2 runtime route; each further pass still takes its own word.
- **`/pnp:plan` Step 1 reads the recorded state first (RULEHOME-001)** - it asks only what has no
  recorded answer.
- **QA runs `--trace retain-on-failure` (RULEHOME-001)** - the JSON report is the evidence of a
  passing test, the extracted trace that of a failed one; `BLOCKED` only when the JSON report is
  missing or unreadable.
- **One resume policy (RULEHOME-001)** - a verification pass resumes bare by default.
- **Rule-bearing text is shown in the operator's language (RULEHOME-001)** - written in English,
  shown in `operator.language`, the two saying the same.
- **The fifth roadmap write (RULEHOME-001)** - a finding line is marked done with its pointer, or
  removed, when the commit that closes it lands.
- **One background threshold (RULEHOME-001)** - a command expected to run over about five minutes
  runs in the background with a timeout of at least 3600000 ms, for every role.
- **The Writer digest replaces the WORKFLOW reading (RULEHOME-001)** - the Writer agent carries a
  digest of the ticket brief contract.
- **The brief files' lifetime (RULEHOME-001)** - kept between the dispatches of one ticket, deleted
  at its close by the ticket-end cleanup; the delete dialog is the gate.
- **Paid passes of two sessions may be dispatched at once (RULEHOME-002)** - "dispatched one at a
  time" is dropped: with per-ticket brief and state files only one executing session per tree stays
  operator-held.

### Fixed

- **Four contradictions in the doctrine closed (RULEHOME-001)** - the handoff-file sentence, the
  planner's Gate 2 exception, the auto-mode apply sentence, the six field names.

**Consumer action:** the review / QA launch form changed - a local allow rule written on the 0.3.6
pipe form stops matching; write it again on the new prefix (the payload ships only the blanket
allow).

Retires local rules: a QA pass after the review rides the ticket's word; the per-ticket review/QA brief file and its launch through the flag; one explicit resume policy; `/pnp:plan` asks only what is unrecorded; `--trace retain-on-failure`; rule-bearing text shown in the operator's language; no `cd` prefix, no pipe into `tail`/`head`, no `git -c` (now the habit guard); the ticket-end scratch cleanup with the delete dialog as the gate; the short operator channel (counts and names, never `file:line`); parallel-by-default units; `/pnp:update --apply` under auto mode.

## [0.3.6] - 2026-10-23

The Codex session-state file is keyed per ticket, so a ticket's pass and a plan's readiness pass on
one working tree keep their own resume ids.

### Changed

- **The Codex session-state file is keyed per ticket (PARPLAN-002)** - the review and QA wrappers
  (both channels) read a key from the brief on stdin and record and resume the session in
  `<scratchDir>/last-review-session.<key>.txt` (QA: `last-qa-session.<key>.txt`), on a cold run and a
  bare resume alike; a brief with neither key line keeps the unkeyed file as before.
  - The key rule: the first `Ticket: <REF>` line, else the last segment of the first `PLAN: <folder>`
    line, under 1-64 characters of `A-Za-z0-9_.-` starting with a letter or digit.
  - A `Ticket:` or `PLAN:` line failing the rule is a refusal (exit 2) naming the line, before any
    state read and any engine start - never a fall-back to another state file.
  - Doctrine (in the tree before this release, da0c5c2): `docs/CODEX_REVIEW_QA_RECIPE.md`,
    `docs/WORKFLOW.md` § Branch policy, the `Ticket:` line in the review and QA skills' brief
    templates, the review/qa/plan skills. Migration `0031_session-key` carries the release note and writes only the version stamps (and a stale `$schema` pointer).

Retires local rules: none.

## [0.3.5] - 2026-10-23

A planning session runs beside an executing one: while a ticket's route is open, Gate 3 lets the main
session write the two planning folders.

### Changed

- **A planning session runs beside an executing one (PARPLAN-001)** - while
  `.aiwf/route-state.json` names an R2/R3 ticket, Gate 3 also lets the main session write every file
  under `<plansDir>/drafts/**` and `<plansDir>/readiness/**`, so `/pnp:plan` (draft, stamp, readiness
  rounds) runs in a second session; landed plans stay behind the guard and the deny text names the
  two folders.
  - `<plansDir>` is held to the transfer surface's containment terms (not absolute, no `..`, inside
    the project, never under `.claude`); an unusable route state opens nothing.
  - Proven by the self-check section GATE 3 PLANNING and the spike table "Gate 3 planning folders".
  - Doctrine (in the tree before this release): `docs/WORKFLOW.md` § Branch policy and § Ticket brief
    contract, `docs/LOOP.md` § Enforcement of Writer-only writes, `docs/OPERATOR_PROTOCOL.md` Gate 3,
    the plan, work and mission skills - one paid pass in flight per working tree, operator-held.
    Migration `0030_planning-folders` carries the release note and writes only the version stamps.

Retires local rules: none.

## [0.3.4] - 2026-10-22

The plan-readiness blocker contract says what INFO is, so the paid pass stops filing wording as a
BLOCKER.

### Changed

- **The readiness blocker contract names INFO (PASSCOST)** - `templates/briefs/readiness-codex.md`
  states in one line that wording, formatting and `file:line` precision are INFO, never BLOCKER,
  gives the one test for a row (executed exactly as written, would a ticket fail, land wrong or
  leave a decision open?) and six INFO examples; `docs/REVIEW_CHECKLIST.md` § Plan readiness carries
  the same test. Every readiness pass measured before this returned INFO: 0. Migration
  `0029_info-contract` carries the release note and writes nothing.

Retires local rules: none.

## [0.3.3] - 2026-10-22

The execution guards a consumer wrote during its first plans under the new cycle live in the payload,
one sentence each; the per-ticket byte cap is a config value; the Codex review wrappers say what they
ran.

### Added

- **The execution guards homed (GUARDS)** - `docs/WORKFLOW.md`: no claim without an opened file or the
  word UNVERIFIED (§ Verifying failure claims); a consumer grep of every changed definition before
  dispatch (§ COO owns broad scans); one defect line per acceptance criterion in the diff-review file
  before the first paid pass (§ The COO write boundary); a plan-recorded bar, pin, threshold or cap
  moves only through trigger 1 (§ Escalation); a product dialog names the field lost and its
  definition (§ The operator does not arbitrate); environment preflight and the unit baseline by test
  name before VERIFY (§ VERIFY honesty); the operator's own live run closes a ticket whose outcome is
  visible in the running product (§ Durable development history); the revision stop rule counts
  carried OPEN rows (§ Triage). `docs/REVIEW_CHECKLIST.md` § Test quality: red under a named fault,
  then green; narrowings grepped.
- **The briefs carry the guards (GUARDS, BRIEFS)** - `templates/briefs/writer-dispatch.md` states
  the three stop conditions; `planner.md` gains the COO-filled CLOSING GREPS block and trim-by-citing;
  `research.md` returns six sections (what already exists; paths touched without being named);
  `skills/plan` Step 1 asks which real inputs the operator can supply, Step 5 runs a scan-tier
  runnability pre-pass before the paid readiness pass. The research and planner briefs read the
  code by pointer - a grep hit and its section, never a whole file (BRIEFS; measured before: research
  407k and one planner dispatch of 500k on a consumer plan).
- **`plan.ticketByteCap` (GUARDS-001)** - the plan gate's per-ticket byte cap is read from
  `aiwf.config.json` (factory 6144, minimum 1024; an unreadable key falls back to 6144). Migration
  `0028_ticket-byte-cap` writes the key and carries the release note.

### Changed

- **The Codex review wrappers print a run header and a run footer on stderr (GUARDS-001)** - model,
  effort, cold or resumed, and after the run the exit code and the recorded session id with the
  resume flag; codex's own streams stay untouched.

Retires local rules: the execution guards 1-11 of a consumer's overrides (no claim without an opened
file; the proof sees the defect; red before green; bars, pins and definitions do not move; a product
gate names what the user loses; scope is the Code Map; environment preflight before VERIFY;
verification honesty with a named baseline; whole diff for a cache key, server-action switch or
module removal; a live import closes a ticket on the import path; one writer on the tree); "a ticket
is trimmed by citing, never by cutting"; the memory rule "a settled product rule is not reopened with
a hypothetical case".

## [0.3.2] - 2026-10-18

The roadmap gains the area entry and its fourth write, shipped as a release so the doctrine reaches
every installation.

### Changed

- **The roadmap area entry and the fourth write (REL-032)** - a roadmap entry may be an AREA (a module
  or theme, goal "no known open defect") whose `Scope: in -` list collects the findings born during
  work, one indented line each with date, origin and pointer, until the list is worth a plan; that
  list grows at a finding's birth while Status and Plans change at the three events only.
  - `docs/WORKFLOW.md` § Durable development history carries the rule and the one-time port of the
    live candidates; § Out-of-scope findings names the area line as a destination.
  - `templates/ROADMAP.md.tmpl` gains the one-sentence header; a consumer's `ROADMAP.md` is a seed
    and is not re-rendered. Migration `0027_roadmap-area` is one `note`.
- **Release discipline (REL-032)** - a payload change that must reach a consumer is a release: a
  version bump + a migration (a note op when the change is prose) + a CHANGELOG block, because a
  consumer's /plugin update refreshes nothing at the same version.

Retires local rules: none

## [0.3.1] - 2026-10-18

The transfer surface becomes the ledger - a pointer index - and the generic rules projects kept in
their overrides document live in the payload doctrine, one sentence each.

### Added

- **The ledger and migration `0026_ledger` (GENERIC-003)** - `templates/LEDGER.md.tmpl` (one
  paragraph, `## Plans`, `## Rows that belong to no plan`) replaces `PNP_CANDIDATES.md.tmpl`;
  `/pnp:setup` seeds `<plansDir>/LEDGER.md` with an exclusive create and writes
  `paths.transferSurface` itself, so `<plansDir>/PNP_CANDIDATES.md` is a legacy fallback only.
  - `0026` seeds the ledger, asks for `paths.transferSurface` where the key is absent (default
    `docs/backlogs/LEDGER.md`), and re-renders the `CLAUDE.md` region and `ORCHESTRATOR.md`.
  - A `seed-file` whose target already exists is `kept` even when it is the transfer surface; an
    absent surface is still refused (the 0011 promise).
- **`## Where things are written` in the managed `CLAUDE.md` region (GENERIC-003)** - the home of an
  idea, a plan, readiness, a closed ticket and its events, the plan-less rows, doctrine and a
  project rule.
- **43 generic rules homed in the payload (GENERIC-001)** - one sentence each in `WORKFLOW`, `LOOP`,
  `REVIEW_CHECKLIST` and the Codex recipe; the planner brief's COO line names the model.

### Changed

- **The ledger, the roadmap and the skills prose (GENERIC-002)** - `WORKFLOW` § The transfer surface
  becomes § The ledger: one line per plan under `## Plans`, a plan's ruling and pass rows in
  `readiness/<ABBR>/ledger.md`, a ticket's events in its record's `## Events`; the roadmap holds
  only live entries. `/pnp:arbiter` reads the parked brief first, then the plan's `ledger.md`, then
  the plan-less rows; `/pnp:plan` gains a doctrine preflight; `/pnp:work` and `/pnp:mission` stop
  printing the audit table.
- **The event ledger in `ORCHESTRATOR.md` (GENERIC-003)** - a ticket's event row goes into its
  `records/<REF>.md`, a plan-less one into the ledger; it points at `WORKFLOW` § The ledger.

Retires local rules: no retelling; never a whole plan in front of the operator; paid passes stated
and priced; informal address; no dispatch on precedent; resource checks are the coo's own; the gate
is not prompted; a dead paid pass waits; analyse and decide; on an objection stop the tools; a
ticket born mid-work; a yes covers only the asked action; the coo runs scripts itself; out-of-scope
findings; dialogs only at the gates; never pipe a test run through tail; a documentation claim is a
hypothesis; candidates registered where they are born; the bump by hand, the tag its own word; the
resume memory is state; a repo copy of a live artifact; a file count is not a runner count; a heavy
ticket in a fresh session; a session reads its own ticket; no session brief when the state is
durable; readiness only through the plan skill; the auditor never below the author; a rule record
carries a marker; english everywhere in the tree; the coo line names the model; worktree and
memory-directory removal are destructive; the diff-review file; the writer runs only the tests it
adds; no cd prefix; surgical edits over rewrites; long commands run in the background; auto mode
and the config files; the writer's reply is short; n surfaces, n asserts; an entity's references; a
paid pass is a quota start/stop pair; resume with an explicit id.

## [0.3.0] - 2026-10-17

The planning cycle is one skill, and the doctrine states it once: research, decisions, a planner, a
mechanical gate, ONE readiness pass under a blocker contract, the COO's triage, the operator's
approval, the landing.

### Added

- **`/pnp:plan` - the planning cycle as one skill (RBB-001)** - the roadmap entry, research by
  scan-tier agents in a fresh context, `DECISIONS.md` with Open Questions that stop the cycle, the
  planner dispatched as the `writer` agent type and writing only under `<plansDir>/drafts/<ABBR>/`,
  `plan-gate --stamp` then `--check`, one readiness pass on the plan's standing word, triage into
  `readiness/<ABBR>/round-N.md`, a second pass only on the operator's word (a reversed decision or a
  named risk), the landing commit.
- **`templates/briefs/` (RBB-001)** - the agent contracts as plain Markdown read at run time:
  `research.md`, `planner.md`, `readiness-codex.md`, `writer-dispatch.md`; never rendered, never
  managed.
- **The `seed-file` op and migration `0025_roadmap-seed` (RBB-003)** - a file written only when
  absent, kept byte for byte when present and never recorded; `0025` seeds `<plansDir>/ROADMAP.md`
  and re-renders the `CLAUDE.md` region, `ORCHESTRATOR.md` and the Reviewer agent where the
  installation has one. The example bump exercises all five op types.
- **The session rule (RBB-002)** - a readiness cycle starts in a fresh session; about 400k tokens of
  context is a ticket boundary and a guide; the COO carries no revision body and no review body.

### Changed

- **`/pnp:review` readiness mode is what `/pnp:plan` calls (RBB-002)** - the brief is `COVERED BY`,
  `Class: plan`, `PLAN: <folder>` plus the shipped readiness brief; the verdict is one findings table
  and a `BLOCKERS: <n> INFO: <m>` line; the fact-check gate runs over a diff only; a Claude-hosted
  plan row reads the folder, takes no diff, and returns the same table.
- **The docs state the cycle once (RBB-002)** - `WORKFLOW` § Plan readiness review, § Planning lock
  and § Durable development history, `REVIEW_CHECKLIST`, `LOOP`, `OPERATOR_PROTOCOL`, the Codex
  recipe, `READINESS_CLASSES`, `SESSION_BRIEF_RECIPE` and the pointer skills name no struck artifact;
  the Writer brief is a ticket pointer (`templates/briefs/writer-dispatch.md`).
- **The plan row's note in `/pnp:roles --show` (RBB-003)** - `second pass only on your word: a
  reversed decision or a named risk`.

### Removed

- **The readiness artifacts of the old cycle (RBB-002)** - `/pnp:review` Steps 2a/2c/2d/2e (the
  behavior ledger, the consequence scan, the COO's own pass, the artifact move), the `PASS` /
  `NEEDS-FIX` plan verdict, and the single-file draft `drafts/PLAN_<ABBR>.draft.md`.

Retires local rules: readiness mechanics (the delta consequence scan and the delta fact-check);
chain-trace in the evidence pack; the plan is read by sections; the blockers of the previous ticket
enter the next brief; readiness symmetry; a turn of its own is not a stop; the checkpoint rules the
session rule replaces.

## [0.2.20] - 2026-10-17

The update overwrites what it renders, and what it renders goes thin: the rules stay in the payload,
and a rendered file carries the project's data, its role's contract and pointers.

**Before you run `/pnp:update`:** a managed file you edited - or held through the old keep-mine
resolution - is OVERWRITTEN by this update. Move the text you want to keep into that file's project
additions block or into your overrides document FIRST.

### Changed

- **The update overwrites managed artifacts (UPDARCH-001)** - a re-render always writes the payload
  render: an edited, a deleted and a never-recorded managed file alike, the `CLAUDE.md` region
  spliced with every byte outside its markers kept. Nothing asks, nothing is held.
  - Bookkeeping is one version per key, `_aiwf.managedRegions[<key>] = "<version>"`; an older shape
    is normalized on load and written back by `--apply`, even on a current project.
  - An interrupted update is simply run again: every operation is idempotent, and the version
    stamps move together once per migration.
- **The update prints the CHANGELOG between versions (UPDARCH-001)** - `--dry-run` and `--apply`
  print every payload `CHANGELOG.md` block between the installed and the payload version before the
  first operation, and `--check` adds a `behind:` line; that replaces the migration note and its
  `supersedes` list as what a consumer reads. From this version on, each block ends with a
  `Retires local rules:` line naming the consumer-local rules the payload now carries.
- **The self-check checks presence and working hooks (UPDARCH-001)** - the payload-doctrine section
  is gone, and the project layer is checked for presence, version and the roles/agent field
  equality (`managed-regions-present`); a legacy record is a `[NOTE]`.
- **Thin rendered files (UPDARCH-002)** - the managed `CLAUDE.md` region, `ORCHESTRATOR.md`, the
  Writer, Reviewer and QA agents and `AGENTS.md` carry the project data, each role's behaviour
  contract and one pointer per rule cluster to its section in the payload `docs/`; restated doctrine
  is gone, so a rule fix reaches an installation with the plugin itself. Migration `0024` re-renders
  the six once (Reviewer and QA only where the installation has them).
  - The one dropped sentence that had no payload home - the behavior ledger's honest limit - moved
    into `docs/WORKFLOW.md` § Plan readiness review.
- **The Writer points at the project's test policy (UPDARCH-002)** - the Writer agent no longer
  inlines a test routing of its own, which contradicted a project whose routing had moved on; it
  points at `§ Test policy` of the overrides document.

### Added

- **The project additions block (UPDARCH-001, UPDARCH-002)** - one `<!-- project additions -->` ...
  `<!-- /project additions -->` block per rendered Markdown file, carried byte for byte by setup,
  update and `/pnp:roles`; a malformed block stops the run naming the file, nothing guessed. Every
  whole-file Markdown template now ends with an empty one.

### Removed

- **Conflicts, holds, `--resolve`, `--adopt`, the journal and the CHANGES report (UPDARCH-001)** -
  the two-hash conflict bookkeeping, keep-mine holds and `/pnp:update --resolve`,
  `/pnp:setup --adopt`, the migration journal with its stage and recover, and the
  `CHANGES_<from>-to-<to>.md` report are gone. `paths.changesDir` is still accepted and no longer
  used.

Retires local rules: none

## [0.2.19] - 2026-10-15

The update engine: a configurable folder for the CHANGES reports, a `$schema` pointer that is kept
current, and the supersede duty of a re-rendering migration written down.

### Added

- **CHANGES report folder (PLB-002)** - a new config key `paths.changesDir` names the
  project-relative folder `/pnp:update` writes `CHANGES_<from>-to-<to>.md` into; its default `"."`
  keeps the project root, and an installation without the key reads it the same way. One
  containment rule (`containedRelativePath`) is shared by setup, the update run and the self-check:
  an absolute value, a drive letter or a climb out of the project is refused - by the update before
  any operation, as is a value naming an existing file; `--check` and `--resolve` never refuse on
  it. Migration `0023` adds the key as `"."`; setup asks for it after the paths questions.
- **The Codex auditor's `AGENTS.md` is rendered (PLB-003)** - the project-root `AGENTS.md` a
  Codex-hosted Reviewer or QA reads is now a managed artifact rendered from
  `templates/AGENTS.md.tmpl` by setup and by update (the last operation of migration `0023`): the
  project name, who reads the file, that the brief on stdin is the contract, and the project's canon
  files by relative path - no plugin version and no plugin path, so an update cannot leave it stale.
  If you keep a hand-written `AGENTS.md`, move it aside BEFORE `/pnp:update`: otherwise the update
  refuses at that third operation with the first two applied and journalled, and `--check` stays red
  (the ten interlocked `/pnp:*` skills blocked; `update` and `selfcheck` still run) until the
  file is moved and the update re-run. Setup blocks on a foreign `AGENTS.md` the same way;
  `--adopt` decides it on a project with no installation.
- **Self-check pin on the role section of `docs/LOOP.md` (PLB-004)** - a structural check reads the
  top-level bullets of `## Role boundaries` and holds them to exactly the seven roles (COO, Writer,
  Reviewer, QA, QAL, Arbiter, Operator) in both directions: a role whose bullet is gone, a bullet
  that names no role and a second bullet for the same role all fail, each proven by its own negative
  control.
- **E2E trace note (PLB-004)** - when `verify.e2e.outputDir` resolves under `verify.e2e.cwd` and that
  directory holds a `next.config.*`, the setup interview says so right after the outputDir answer and
  the self-check prints it as a `[NOTE]`: a traced build may copy the whole E2E output into the
  standalone bundle. One predicate and one sentence (`scripts/setup/e2e-trace-note.mjs`) serve both;
  it is an observation and never a failure.

### Changed

- **Supersede duty for re-rendering migrations (PLB-002)** - `migrations/README.md`: a migration
  that re-renders an existing region with new sentences greps them against every consumer-local
  duplicate its NOTES.md names before it lands, and its note's `supersedes` list equals that grep's
  hits.
- **Gate 3 lets the main session write the transfer surface (PLB-001)** - while an R2/R3 route is
  open, the main session may now also write the one file `paths.transferSurface` resolves to (else
  `<plansDir>/PNP_CANDIDATES.md`), so an incident row no longer waits for the ticket to close. The
  surface is honoured only when it is a contained relative path with no `..` segment, ends in `.md`
  and is not under `.claude`, and never while the route state is unusable; every other code-class
  path stays denied, and a config that cannot be read opens nothing. The deny text names the
  surface when one is in force.

### Fixed

- **`$schema` no longer goes stale (PLB-002)** - setup wrote the pointer once and update never did,
  so an installation that only updated kept a path into an old plugin cache. Every update run from a
  different plugin root now refreshes it once, before any migration is journalled (a resumed run
  keeps its journal's hashes and the next clean run refreshes); an already-current run that refreshes
  it prints `refreshed $schema: <from> -> <to>` and `nothing else was written` and runs the
  self-check, and an applying run records the same line in its CHANGES report.
- **`/pnp:roles --show` no longer forces its exit (PLB-004)** - `aiwf-roles.mjs --show` ended with
  `process.exit(0)`, which can cut its own pending stdout short on a POSIX pipe; it now returns
  status 0 through `process.exitCode`, with the write path in its own branch so the table is never
  printed twice. The setup suite's exit pin now also refuses `process.exit(0);` in that file.

## [0.2.18] - 2026-10-15

Doctrine text tightened where consumers found it silent or wrong: shell edits, dialogs, how passes
are counted and named, a paid pass that dies, who commits what, and what a ticket's close leaves
behind.

### Changed

- **Editing is not a shell job (STAB-001)** - tracked files change through Edit/Write; scan agents
  answer in their reply; a procedure agent writes only under the scratch directory; a permission
  gate is tested on a copy, never weakened.
- **Dialogs and the operator channel (STAB-001)** - a question stops work only when the ticket
  cannot continue; dialogs are named by what they approve; passes by role, number and engine;
  verdicts by who gave them.
- **Passes (STAB-001)** - a correction round counts from a verdict; a small code round after a
  Reviewer fail needs no verification pass outside migration, access policy, grants, auth and the
  permission model, and a QA fail is closed only by a QA run; a dead paid pass resumes on the
  operator's word; the review brief is written before the dispatch.
- **Plans and close (STAB-001)** - a ticket's COO routing line; the Writer commits code and the COO
  its records; the close cleans the scratch directory and recommends the session; relayed claims
  are checked or marked unverified.
- **Smaller rules (STAB-001)** - parallel Writers over disjoint files, background long commands,
  tests that cannot fail, the resume point rewritten whole, incidents in the ledger, host refusals
  of self-modifying writes.
- **Migration `0022_stab-prose` (STAB-001)** - re-renders the managed CLAUDE.md region, the Writer
  agent, ORCHESTRATOR.md and, where present, the Reviewer agent.

## [0.2.17] - 2026-10-14

The readiness cycle is leaner and sharper: one scan agent per ticket, no counter pair, a
class for the race left as an "accepted residual", an own pass that opens what the Writer acts on,
a plan that carries `file:line` where someone acts, and a self-check that sees a plansDir under the
scratch directory.

### Added

- **Readiness class 15 (LEAN-001)** - `docs/READINESS_CLASSES.md`: a concurrency decision left as an
  accepted residual is an open decision, and no pass accepts it; readiness check 3 names, for every
  write the plan adds or changes, the lock that holds it and what runs beside it - in
  `docs/WORKFLOW.md`, in the fact-check instruction and in the own pass's `discovery` cell.
- **plansDir under the scratch directory is observed (LEAN-001)** - the self-check's fourth
  `(observed)` row says `under the scratch directory` or `outside the scratch directory` (a note,
  never a failure), and `/pnp:setup` warns at the plans question - a lexical prefix test over the
  configured paths, folding case and backslashes on a project whose `os` is windows; any other
  ignored path is detected by neither.

### Changed

- **One scan agent per ticket (LEAN-001)** - `/pnp:review` Step 2a dispatches one scan-tier agent
  that returns the behavior ledger and the consequence scan as two tables from one context; the
  files stay two and the plan gate is untouched; Step 2c describes the second table and the delta
  scan before a further pass. `.claude/aiwf-native/ORCHESTRATOR.md` is re-rendered by migration
  `0021_lean-readiness`.
- **The own pass opens what the Writer acts on (LEAN-001)** - Step 2d and `docs/WORKFLOW.md` § Plan
  readiness review: every pointer the Writer acts on opened, the ledger rows read as behavior, every
  instrument run with valid AND broken input - in place of "every `file:line` opened".
- **Pointer discipline (LEAN-001)** - `docs/WORKFLOW.md` § Ticket brief contract and § Plan readiness
  review: a plan carries `file:line` where the Writer acts or an acceptance check reads; context
  cites the section and the symbol.

### Removed

- **The counter start/stop pair (LEAN-001)** - `templates/PNP_CANDIDATES.md.tmpl` and the skeleton
  in `docs/WORKFLOW.md` § The transfer surface: a Pass statistics row records which pass it was and
  what it cost as the engine reported it, and nothing asks the operator for a counter; § Branch
  policy loses the "one live auditor" clause that held only while a pair was being recorded.

## [0.2.16] - 2026-10-04

A plan's draft and its readiness history live in the repository; the scratch directory carries the
live loop mechanics only.

### Changed

- **Readiness artifacts live under plansDir (DRAFTS-001)** - `/pnp:review` Step 2e: a draft is
  `<plansDir>/drafts/PLAN_<ABBR>.draft.md`, untracked, and is moved to `active/` at landing; the
  behavior ledger, the consequence scan, the fact-check ledgers, the own pass and the revisions land
  in `<plansDir>/readiness/<ABBR>/` with the plan's docs commit and stay there; the scratch directory
  stands in only while Gate 3 holds the main session out of plansDir, and the landing checks the
  fixed names before `git add`. `/pnp:setup` creates `drafts/` and `readiness/`; an older installation creates them on
  first use, and the self-check observes them as a note. Doctrine and the plansDir description say
  "parent of active/, archive/, drafts/ and readiness/".
- **"Gitignored" is the project's own doing (DRAFTS-001)** - none of the six sentences that called
  the scratch directory, the route state or the E2E artifact directory gitignored survives: four
  now say the project's own `.gitignore` keeps the path out of git (three of them that setup writes
  no ignore entry), and the two that placed the behavior ledger and the consequence scan name their
  readiness files instead; the self-check observes, as a note, whether git ignores the scratch
  directory at all.
- **The CLAUDE.md region says "lands in active/" (DRAFTS-001)** - re-rendered by migration
  `0020_drafts-in-repo`: the plan is moved there from its draft, not copied.

## [0.2.15] - 2026-10-02

A paid readiness pass no longer starts on an own pass nobody wrote down: the consequence scan and
the COO's own pass are files the brief names, and a plan-class pass refuses to start without them.

### Added

- **Consequence scan (RGATE-001)** - `/pnp:review` Step 2c: before every paid readiness pass, one
  scan-tier agent per ticket searches the tree for surfaces that can violate each decision of the
  plan; the COO closes every row in a file before the pass, and the scan runs again over what each
  revision changed.
- **The own pass as a file (RGATE-001)** - Step 2d: the COO's own pass is the last act over the
  plan - one row per audited ticket against the six readiness checks, every instrument run on valid
  and on broken input - stamped with the plan's SHA-256 (`scripts/engine/plan-gate.js --hash`).
- **Plan-pass gate (RGATE-001)** - `scripts/engine/plan-gate.js` checks the brief's `Class:`,
  `PLAN:`, `TICKETS:`, `CONSEQUENCE SCAN:` and `OWN PASS:` lines; `codex-review.ps1` / `codex-review.sh`
  refuse a plan-class run (by the class flag or the brief's `Class: plan` line) with exit 2 and
  Gate 2 denies a Claude reviewer dispatch whose brief carries that line when an artifact is
  missing, a row is open, a ticket is uncovered, an
  instrument cannot fail or the plan changed after the stamp. It proves presence and shape, not
  quality.

### Changed

- **Readiness order (RGATE-001)** - `docs/WORKFLOW.md` and the rendered
  `.claude/aiwf-native/ORCHESTRATOR.md` (re-rendered by migration `0019_plan-readiness-gate`): the
  behavior ledger, the consequence scan, the fact-check gate, then the COO's own pass - last.

## [0.2.14] - 2026-09-30

A reported verdict is no longer a stop: the COO reports it on its own and goes on in the same turn.

### Changed

- **A verdict gets its own message, not its own turn (HARD-022)** - the Orchestrator rule "a verdict
  and the next dispatch never share one message" was read as "stop after a verdict" and halted the
  loop at steps that need no operator word; it now says the verdict is reported on its own, the COO
  goes on in the same turn, and the loop halts only where the doctrine puts a halt.

## [0.2.13] - 2026-09-30

A readiness pass stops paying for what the plan's author remembered wrong about the code: the code
is read by a second context before the pass, and the fact-check gate reports on every claim.

### Added

- **Readiness classes (RDY-001)** - `docs/READINESS_CLASSES.md` lists fourteen blocker classes a
  readiness pass keeps finding, one question each; the fact-check agent applies every class to
  every ticket before a readiness pass and names a gap by class number.
- **Behavior ledger (RDY-001)** - `/pnp:review` Step 2a: before the first paid readiness pass (and,
  with no auditor pass configured, before execution approval) one scan-tier agent per ticket reads
  every link of the ticket's chains in the code and returns one row per link - what it does with
  the plan's input, what it closes over, what it does at N rows and under concurrency, what the
  library underneath does; a link the plan creates is a `NEW` row, an unopened one an `UNREAD` row.

### Changed

- **The fact-check gate returns a ledger per claim (RDY-001)** - `/pnp:review` Step 2b now returns
  one row per claim (verified, false or unverifiable) and a `CLAIMS:` count line; sampling is a
  contract violation that re-dispatches the section, a claim not opened is unverifiable, and a hook,
  engine or library claim is verified in code, never in a document that describes it. Over a plan
  the document is split into one agent per ticket section plus one for the shared sections.
- **Behavior ledger duty replaces the chain-trace duty (RDY-001)** - the rendered
  `.claude/aiwf-native/ORCHESTRATOR.md` (re-rendered by migration `0017_behavior-ledger`) now owes
  the ledger of Step 2a before a paid readiness pass, and also when no auditor pass is configured.
- **WORKFLOW describes the same gate (RDY-001)** - `docs/WORKFLOW.md` names the per-claim ledger,
  the own pass over the behavior ledger, and one new rule: the revision after a pass closes the
  blockers it was handed and adds nothing new.

## [0.2.12] - 2026-09-28

The fact-check gate now hands the COO the readiness gaps a paid pass would otherwise be spent on, and the self-check stops pinning doctrine sentences.

### Changed

- **The fact-check gate reads a plan for readiness gaps, not only for false facts (HARD-020)** -
  before a readiness pass, the scan-tier fact-check agent now applies the six readiness checks
  adversarially and returns a second list of gaps (A: the Writer cannot execute, or the check
  cannot fail or cannot pass; B: a false or unverifiable claim; C: consistency) beside the false
  claims, with no verdict; the COO closes every A and B item before the paid pass. The list is not
  the COO's own pass and is never counted as a pass: `docs/WORKFLOW.md` § Plan readiness review
  says so, adds that the own pass runs every command on the real tree rather than on a stub, and
  no longer describes the gate as returning only claims or as unable to see process.
- **The self-check stops pinning doctrine sentences (HARD-021)** - of 96 doctrine checks it keeps
  9: five operator-gate sentences, one home each (one word per pass, the audit-pass question for a
  newborn ticket, the doctrine-write gate, host-directive precedence, a warm readiness pass only on
  the operator's word) and four mechanical checks (the two `git -C` ruleset forms, the
  model-agnostic Orchestrator template, the shipped-commands index). Prose in `docs/` and `skills/`
  is read in place by the installed skills and is never rendered into a project, so a prose change
  is a version bump, a CHANGELOG line and a note-only migration - verified by CI on the pushed
  commit, not by a local run of every suite.

## [0.2.11] - 2026-09-24

A Claude-hosted Reviewer or QA can be pinned to an exact model id, the way the Writer always could,
and a real release stops rewriting the example project.

### Changed

- **A real release no longer touches examples/ (HARD-019)** - the example project's simulated bump
  used to be a numbered migration fixture that had to be renamed at every release, so every version
  bump rewrote `examples/`. The fixture is now an unnumbered template (`bump/example-bump/`), and
  `scripts/ci/example-bump.mjs` numbers it at run time against the payload it lands in, reading the
  whole template into memory before it writes anything - a refused build leaves the payload intact
  and can simply be run again.

### Fixed

- **A Claude-hosted Reviewer/QA can be pinned to an exact model id (HARD-018)** - a claude-hosted
  `roles.reviewer`, `roles.qa` and audit-table row took `fable|opus|sonnet|haiku` only, and an alias
  silently moves to a newer model with every model release. They now take a tier alias or an exact
  id (e.g. `claude-opus-5-5`): `/pnp:review` and `/pnp:qa` pass `model` to the Agent tool only for
  an alias and omit it for an exact id, so the rendered agent's frontmatter pin runs - the Writer's
  pattern. A claude row shares the ONE reviewer agent file, so it takes an alias or exactly
  `roles.reviewer.model`; one function (`scripts/setup/role-rules.mjs` `claudePinErrors`) enforces
  that for setup, `/pnp:update` preflight and `/pnp:roles` before any write, and `/pnp:review` fails
  closed at dispatch on a pin mismatch. An exact id is never ranked: `/pnp:roles --show` marks it
  `(exact id - tier not ranked)` and the fact-check gate always runs before a pass on it. No config
  valid before this release becomes invalid; migration `0015_exact-model-pin` re-renders the agent
  files that state the dispatch contract.

## [0.2.10] - 2026-09-24

The audit table stops being stricter than the engines it dispatches to: a review row's `effort` is
any non-empty string, exactly like a role's.

### Fixed

- **The audit-table rows take any effort the engine takes (HARD-017)** - `review.plan|code|docs`
  pinned `effort` to `low|medium|high`, so an auditor measured at an effort a newer engine release
  accepts could not be written down: `/pnp:roles --set code.effort=<value>` exited 1 and the only
  way to use that configuration was to go around the wrapper. The three rows are now
  `{"type": "string", "minLength": 1}`, the shape `roles.*.effort` always had - the engine owns the
  vocabulary and rejects an unknown value visibly at call time, and `--set <row>.engine=codex` can
  now copy a codex Reviewer whose own effort no list of ours anticipated. The empty value, the
  refusal on a claude row and every configuration valid before this release are unchanged.

## [0.2.9] - 2026-09-22

The two defects the 0.2.8 arbitration surfaced are fixed: the operator's two session doors now
read the same four documents the managed CLAUDE.md region requires, and nothing /pnp:setup
prints contradicts the doctrine it reinforces.

### Fixed

- **The session doors' doctrine preflight names all four documents (HARD-015)** - /pnp:mission
  and /pnp:work listed three, and a consumer session worked a full day on a stale preflight;
  both skills now carry the managed region's wording for the rendered standing rules, and the
  self-check pins the enumeration's three payload homes with a per-home negative control.
- **The dispatch-waits-for-operator-word seed no longer prints a revoked reading (HARD-016)** -
  the seed restated "a notification, not a question"; it now points at guard (b). Guard (b)
  says the loop runs to the end of what the word covers - every further paid pass takes its
  own word; guard (g) now states when an operator remark becomes a standing rule (read the
  guard - the mechanism lives there, not here); the planning-lock memory sentence defers to
  guard (g) for rule-bearing writes; the memory-seeds directory joins tripwire (4)'s
  closing-grep homes.

## [0.2.8] - 2026-09-21

The main session gets a rendered rules file of its own, and the re-render operation learns how to
put a brand-new artifact on an installation that has never had one. The Orchestrator role is the
COO's standing rules as DATA, in two kinds: a rule whose home is a payload document is pointed at
rather than restated, while the COO's own working rules have no other home and are stated there in
full - with no model pinned anywhere in it, because who audits what is the audit table's answer. It
reaches an existing installation through `createIfAbsent`, the new optional field on
`rerender-managed-region`, which relaxes nothing about adoption: it renders and stamps where nothing
is on disk, and it STOPS where a file this engine never wrote is already standing.

### Added

- **The rendered Orchestrator role (CONS-008)** - `.claude/aiwf-native/ORCHESTRATOR.md`, a managed
  artifact rendered from `templates/ORCHESTRATOR.md.tmpl` on every installation: unconditional (a
  project has a main session whatever its review hosts are), without frontmatter (nothing dispatches
  it), and model-agnostic by contract - the template reads no `config.roles.*` key, and the
  self-check holds all three of those as negatives over the file. It STATES the COO's own working
  rules, five of them pinned literally by the self-check with a control each: data discipline, the
  separation of a verdict from the next dispatch, the honest limit of the chain-table form check,
  the duals law, and the event-ledger row format. The rules whose home is a payload document are
  named and pointed at rather than restated.
- **`createIfAbsent` on the rerender operation (CONS-008)** - an optional boolean on
  `rerender-managed-region` for an artifact the payload has only just started rendering. No record
  and no file: rendered, written and stamped, and reported as `created (no record, no file)` in the
  `CHANGES` report, on the operation that created it. No record but a file already standing there
  whose content IS the render: that is this engine's own write - the artifact lives in the plugin's
  own folder - so nothing is written over it and it is simply recorded. No record and a file that
  DIFFERS: the run stops, at planning, at the last read before the write, at the write itself (a
  creation publishes NO-CLOBBER at the syscall, so a file that appears in between fails with EEXIST
  and gets the same sentence) and in the recovery of an interrupted creation, because an update
  never adopts a file it did not write. A record already there: the ordinary re-render, with the
  field invisible. It is refused for a
  region-scoped operation (a region cannot be created into a file that does not exist), and it may
  not travel in one operation with `ifRecorded`, whatever the two values are - they answer the same
  question in opposite directions, and the validator refuses the pair rather than inventing a
  precedence between them.

- **`/pnp:arbiter` - the escalation session (CONS-009)** - a twelfth command, and the only one that
  is opened cold on purpose: it loads the escalation rule, reads the **Ruling ledger** section of the
  transfer surface (the configured `paths.transferSurface`, or `<plansDir>/PNP_CANDIDATES.md` when
  the key is absent), takes the brief the COO parked at
  `<scratchDir>/arbiter-brief.txt` and returns ONE ruling as a message. Without that brief it
  refuses in one line rather than reconstructing the case from the conversation, and the last parked
  brief overwrites the previous one - one open case at a time. It is read-only on the tree by the
  construction of its own steps: it writes nothing, dispatches nothing, and does not write the ledger
  row it hands over ready to paste, because the executing session is the one accountable for what
  lands in the tree.
- **Escalation and the arbiter in `docs/WORKFLOW.md` (CONS-009)** - the four countable triggers (a
  reversed plan-recorded decision, an access-policy/tenancy/security-definer surface, a blast radius
  that crosses the ticket, two sessions or roles disagreeing in writing), and the rule that a fired
  trigger makes the escalation MANDATORY with no word gating it. Where a second-view session is live
  the COO sends the brief to it directly and the operator is never a courier; where none is, the
  operator's part is purely physical - one command - and a solo installation escalates to the
  operator. The ruling returns as a message and the executing session writes the
  `{ question / ruling / evidence pointer }` row.
- **COO routing (CONS-009)** - a subsection of § Routes with four countable checks deciding whether a
  ticket is driven by a COO at the top tier or by the cheap one: any "yes" routes upward, all "no"
  routes cheap, and two sessions reading the same ticket compute the same answer. Beside them the
  dynamic clause (a trigger surfacing mid-ticket suspends the ticket) and the invariant that makes
  the cheap route survivable - the routing moves the COO and nothing else, so the Writer's pin and
  the audit table do not follow it down. The hardening principle rides with them as an ECONOMICS
  NOTE rather than as a fifth check: it says where the saving of a cheap COO comes from and where it
  evaporates - work routed cheap without a readiness cycle behind it keeps the same routing and pays
  the difference later, in correction rounds - and it changes no answer of the four checks and names
  no kind of work. The four checks are the whole rule. The term is "COO routing"; "tier" stays
  reserved for the model vocabulary. What the self-check buys here is text,
  not behaviour: it holds these SENTENCES in `docs/WORKFLOW.md` and holds the retired "COO tier"
  spelling as a negative over `docs/`, `skills/` and `templates/` - a routing rule has no runtime
  surface, and nothing here proves how a session routed.

### Changed

- **A disputed design decision stops the loop instead of being implemented (CONS-009)** - the
  rendered Orchestrator role and `/pnp:review` Step 4 now say the same thing in their own registers:
  where the Reviewer disputes a DESIGN decision the COO made, rather than naming a defect, the COO
  writes the disagreement down in two or three sentences and takes it to the operator; the
  correction round waits for the word. A round that implements a disputed blocker settles a design
  question by spending a pass, with the party tempted to skip the escalation deciding. Pinned in both
  homes, by count.
- **The index of shipped commands gets a second instrument (CONS-009)** - the literal pin on
  `skills/README.md`'s `Shipped:` line catches a rewording and nothing else, so a skill could ship
  without ever being written into the line. It is now also read structurally, in both directions:
  every directory under `skills/` is named, and every name is a directory. Both counts of twelve -
  the prose line and the command table in `README.md` - were updated with it.
- **The managed CLAUDE.md region's preflight names the rendered role (CONS-008)** - the
  doctrine-preflight bullet inside the `aiwf-core` markers now lists
  `.claude/aiwf-native/ORCHESTRATOR.md` beside the two payload documents and the project's overrides
  document. That is the whole delta of the region; migration `0012_orchestrator-role` re-renders it.

## [0.2.7] - 2026-09-17

An installation gets one operator-owned page, and a release note gets a way to say what it retires.
The transfer surface is where the four things that outlive a plan are collected - work that is only
proposed, the ruling that settled a conflict, what an auditor pass cost, and a rule-class event
worth a pointer - and its whole design is what does NOT happen to it: seeded once by `/pnp:setup`,
then no bookkeeping record, no resolvable address and no migration operation, ever. The self-check
holds that boundary with a control that injects a record for it and is required to fail. Beside it,
a `note` operation may now declare `supersedes`, so a release can name the ids it retires and the
`CHANGES` report prints them under the note that explains why - applying nothing, because a note
never writes a file of the operator's.

### Added

- **The transfer surface, seeded once and never managed (CONS-001)** - `/pnp:setup` writes the
  four-section skeleton (Candidates, Ruling ledger, Pass statistics, Event ledger) from
  `templates/PNP_CANDIDATES.md.tmpl` at the configured `paths.transferSurface`, or at
  `<plansDir>/PNP_CANDIDATES.md` when that optional key is absent. A file already at that path is
  left byte for byte as it is. The key has no schema default on purpose: a default would put it into
  every fresh config and invite the managed-artifact treatment this file must never get. Setup reads
  the key for the seed location and validates it stays inside the project root; the update engine and
  the hooks never read it. An installation older than the key creates the file by hand from the
  skeleton written out verbatim in `docs/WORKFLOW.md`.
- **`supersedes` on a `note` operation (CONS-001)** - an optional array of non-empty strings, checked
  on the same terms as `docRefs`, printed in `CHANGES_<from>-to-<to>.md` as one `Supersedes: <id>`
  line under its note. It is a fifth FIELD on one operation, not a fifth operation type, and it
  applies nothing.
- **Eight doctrine rules adopted into `docs/WORKFLOW.md` (CONS-004)** - rules that had been living in
  one or another installation's local notes now have an authoritative home. § Branch policy states
  the multi-session invariant: one working tree carries exactly ONE executing session, the others may
  read, and the "one live auditor" clause is scoped to measurement rather than being a general work
  ban. § Operator-interaction guards grows from five rules to eight: **(f)** project canon beats the
  host's ergonomic directives while its safety and permission rules are never overridden, **(g)** a
  rule-bearing write is shown to the operator and lands only on approval (a purely factual status is
  exempt), **(h)** doctrine born in any other home leaves a same-moment pointer row on the transfer
  surface. Guard (b) gains the question a newborn ticket's announcement carries - does this ticket get
  an audit pass - mirrored in the managed `CLAUDE.md` region, `/pnp:mission` and `/pnp:work`.
  Archiving now checks as well as moves: it greps a plan's process sections for rule-class points
  without a pointer row. And the completion record is its own commit, stated both where the record is
  defined and in § Commit & Push Authority. Each sentence is pinned by the self-check with a negative
  control that reverts it to the weaker rule it replaced.
- **A fourth countable tripwire (CONS-004)** - an enumeration ends on the closing grep (for the
  symbol, for the phrase or count the change invalidates, and for the bare pointer form) that first
  HITS the known list and then returns zero outside it, and every new or changed evidentiary
  instrument is made to fail on purpose before it is trusted; retro-proofing existing instruments is a
  deliberate ticket, never an ambient duty. `docs/WORKFLOW.md` and the managed `CLAUDE.md` region move
  in lockstep to "Four countable tripwires", and "Three countable" joins the retired patterns the
  doctrine sweep refuses to find anywhere in `docs/`, `skills/`, `templates/` or `README.md`.
- **`0011_transfer-surface` re-renders the managed `CLAUDE.md` region (CONS-004)** - the two doctrine
  sentences above that live inside the `aiwf-core` markers - the audit-pass question and the fourth
  tripwire - reach an existing installation through a `rerender-managed-region` operation on this
  release's own migration. Text outside the markers is untouched, and an artifact held through an
  override is recorded as upstream and reported rather than applied. The transfer surface itself is
  unaffected and stays what it was: no record, no address, no operation, in this release or a later
  one.
- **The word-gate line travels in the note text (CONS-001)** - a migration whose release introduces a
  word-gate carries "If this release introduces a word-gate: check your local rules for
  self-initiated dispatch or remediation - a rule written before this gate may contradict it."
  verbatim in its note, because the note text is the only thing that reaches the operator's `CHANGES`
  report. The convention is written down in `migrations/README.md`.
- **Three contract clauses for a review pass (CONS-005)** - `/pnp:review` now says what a pass is
  handed. A readiness fact-check carries the chain-table line beside the acceptance-command one
  (every Outcome sentence has a row, every link resolves at its `file:line`, endpoints are source or
  render-or-DB-write surfaces, chains start at the entry point); `docs/WORKFLOW.md` § Plan readiness
  review moves with it and names the same two instructions. The plan-readiness brief shape - the
  brief a readiness pass is actually written from - carries the previous pass's blockers as a fixed
  field, verbatim, and states that their absence from pass 2 on is a contract violation the Reviewer
  reports separately; that is the input side of the carry mechanism `docs/WORKFLOW.md` § Fail
  aggregation already required, and the implementation-diff template keeps the field but points at
  the rule rather than restating it, so the contract has one home. And a first `code`-class pass
  carries an evidence pack: the `file:line` evidence the COO already holds, handed over so the pass
  is spent on judgment rather than on rediscovery - with the limit that keeps it honest written
  beside it, that the pack is the audited side's own selection, so the Reviewer keeps the right and
  the duty to read past it and an incomplete pack is itself a finding. The claim for the pack is
  qualitative and stays that way: it is not a promise of a cheaper pass.
- **When a pass may resume, beside the mechanics that already said how (CONS-005)** - `/pnp:review`
  and `/pnp:qa` document the resume flag, the per-role state file and the refusals; each now also
  states the policy, in the same place, so the two cannot drift apart. One question decides it -
  resume answers "is the DELTA sound", cold answers "is the WHOLE still sound" - and from it: a
  plan-readiness pass 1 is always cold, for independence rather than for economy; a verification
  pass after a correction round resumes by default; a round that re-architected rather than closed
  the blockers reverts to cold or to the operator's call; a readiness pass after the first resumes
  only with its compensations and only on the operator's word; and a warm session is retired at its
  first compaction. With them, the recovery an interruption gets: a killed pass ends a process, not
  the work, so the default is a bare resume plus a short continuation prompt rather than a fresh
  dispatch of the whole brief. All three background-run paragraphs - both skills and
  `docs/CODEX_REVIEW_QA_RECIPE.md`, which had been declaring a pass lost two lines above the section
  documenting its recovery - stop calling such a pass lost: the run ends and no verdict arrives,
  which is unchanged, but what it had already read is recoverable. The case against running a pass in
  the foreground is left exactly as strong, because recovery costs a further dispatch and the
  operator's attention. Every rule above is pinned by the self-check with a negative control that
  loosens it back to the practice it replaced - one entry per file for a rule that stands in two -
  and the wording the fatalism is gone from is pinned the only way a removal can be: as an absence,
  in the retired-phrase sweep that refuses to find it anywhere in `docs/`, `skills/`, `templates/`
  or `README.md`.

### Fixed

- **The self-check's output no longer truncates on POSIX (CONS-011)** - a red self-check printed its
  report and then lost the tail of it, so the operator read half a failure list. The place is the
  CALLERS' exit: `finishWithSelfCheck` writes the child's captured stdout into the caller's own
  stdout, which is synchronous on Windows but an asynchronous pipe on POSIX, and all four callers -
  `scripts/update/aiwf-update.mjs`, `scripts/setup/generate.mjs`, `scripts/setup/interview.mjs`,
  `scripts/setup/aiwf-roles.mjs` - turned the returned code into `process.exit(<code>)`, which forces
  the exit with that write still pending. Each now assigns it to `process.exitCode` instead; the exit
  codes themselves are unchanged, byte for byte. POSIX-005 was recorded as a known limit in 0.2.2:
  that entry named this mechanism, pointed at the `spawnSync` CAPTURE of the child's output, and said
  honestly that the exact site was unpinned - the site is the callers' exit. macOS had been showing
  the same defect since 0.2.0, and Linux joined it when the self-check's own output grew. The setup
  suite pins the four exit statements byte for byte - the compliant form present once, the forced
  form absent - and pins the count of `finishWithSelfCheck(` call sites across the payload's scripts
  at five; a new caller is not discovered by that pin, and is the reason the count is pinned.
- **`skills/README.md` lists every shipped command (CONS-005)** - the index line named ten of them
  and omitted `roles`, so the directory's own index disagreed with the directory. The corrected line
  is pinned, with a control that reverts it to the ten-name list.

## [0.2.6] - 2026-09-15

The audit table stops reading like a list of settings and starts reading like what it is. The one
screen that answers "who audits this work, on which engine, with how many passes" was printing four
different KINDS of row - the roles, the review classes, the fact-check gate and R1 - as one
undifferentiated stream, where a structural blank and an unset value look identical. It now prints
as four labelled blocks under the same header, with every value, marker and column width unchanged
to the byte. The two rows nothing configures are pinned by the self-check with a control that
removes one of them, because a session re-rendering the table came back with seven rows and the
missing two had no setting anywhere to give them away. The renderer and the skills that print it are
payload, so that half of the release arrives with `/plugin update` and has no operation to apply.
The other half does: the doctrine now states one prefix per plan, and
`0010_plan-prefix-legibility` carries both the release note and a re-render of the `aiwf-core`
region of your `CLAUDE.md`, where the rule about a ticket born after a standing word is written.

### Added

- **One prefix per plan: the ref is a lookup, not a description (HARD-009)** - a plan file is
  `PLAN_<ABBR>.md` with `<ABBR>` written as 2 to 8 uppercase letters, every ticket in it carries the
  Ticket Ref `<ABBR>-<NNN>` with the same abbreviation and a three-digit sequential number that is
  never reused, a ticket born while other work is in
  flight takes that same abbreviation and the next free number, and a candidate has no ref until it
  is written into a plan. From `ABC-007` the plan file is known without a search, which is what
  makes the ref worth having. The convention is not retroactive: existing plans and refs keep their
  names.
- **Gate 2 looks the ticket up by address, with the scan as a fallback (HARD-009)** - in `off-plan`
  mode the dispatch gate derives `<ABBR>` from the ref and reads `PLAN_<ABBR>.md` directly; only
  when that file does not exist, cannot be read, or does not carry the ref does it fall back to
  reading every `PLAN_*.md` in the active directory - which is how a plan named before the
  convention is still found. The ask/silent decision is unchanged in both directions; only which
  files are read is. A targeted hit still lists the active directory before clearing the ref, and
  still raises the old dialog when it cannot, because a directory the gate cannot read has never
  been a silent pass.
  The gate now exports that lookup, so the self-check exercises the production helper: with a decoy
  plan that sorts FIRST and also mentions the ref, the targeted path must report having read exactly
  one file.
- **The self-check asserts the naming rule, with a two-leg control (HARD-009)** - for every
  `PLAN_<ABBR>.md` in the project's active plans, each `<PREFIX>-<NNN>` ticket heading must carry
  that plan's own abbreviation. The check prints how many files and headings it examined, so an
  empty directory cannot read as a pass; a clean fixture must produce no finding and a sabotaged
  copy carrying a foreign prefix must fail. Plan files whose names predate the convention are
  excluded by construction and reported as an observation rather than silently passed.

### Changed

- **The audit table reads as four kinds of row (HARD-008)** - `/pnp:roles --show` prints its header,
  then `-- roles (who does the work) --`, `-- review classes (what gets audited, how many passes) --`,
  `-- always-on gate --` and `-- routes --`, one blank line between blocks. The nine data lines are
  byte-for-byte what they were - the same cells, the same `(below the top tier)` and
  `(the Reviewer's - Claude rows share the agent file)` markers, the same column widths - because the
  block labels are emitted outside the column padding rather than through it. The point is the empty
  cell: a dash in a role's `passes` column, a dash on the fact-check row's `effort` and R1's
  `0 / no auditor` are three different structural facts, and one stream could not say so. Nothing
  about who audits what, or how `--set` and `--reset` address a row, changes. The self-check's
  `--show` pins are rewritten to the new shape (header first, the four labels in order, every row
  under its own block) and gain one of their own: BOTH non-configurable rows present, with a
  two-leg control - the relocated pristine renderer must still satisfy the assertion, and a copy with
  only the fact-check row removed must fail with exactly that one finding. `/pnp:roles`'s own
  "How to read the table" sample shows the new format, with its data lines unchanged.
- **`/pnp:work` and `/pnp:setup` print the audit table verbatim (HARD-008)** - both said "print the
  audit table" while `/pnp:mission` and `/pnp:roles` already said the tool's literal output. A table
  retold from memory is a table whose cells nobody verified, which is exactly how the two missing
  rows above were observed.

### Fixed

- **The update report no longer claims a dialog-free apply that never happened (HARD-008)** - every
  `CHANGES_*.md` carried the sentence "An unheld artifact you had not edited, whose payload render
  changed, was applied without a dialog; edited ones were asked about; held ones were recorded, not
  applied." unconditionally, including for a release whose migration renders nothing of yours. It is
  a legend for managed-artifact renders, so `assembleChanges` now prints it only when the run really
  carried one - a `rerender-managed-region` whose artifact this installation actually has - and the
  wording for such a run is unchanged, word for word. The defect was visible first on this release's
  migration while it still carried only a note; the update suite pins both directions, because a
  conditional with only its true branch asserted is indistinguishable from a constant.

## [0.2.5] - 2026-09-14

Live operator corrections and one consumer proof become payload rules, and they all land on the
same surface: what surrounds an audit pass, and what a plan owes before one is paid for. A verdict
now reaches the operator in substance rather than as half a line on the way to the next dispatch.
The default that let a LATER auditor pass ride the word given for the ticket is revoked: pass 1
rides that word, every further pass takes one of its own. Fail aggregation inside the
plan-readiness cycle stops being a bare ban and becomes a mechanism - the next pass is handed the
previous pass's blocker list, and a new blocker declares why that pass could not see it. And a
durable plan now owes an inventory of consumers and adjacent contracts before its first draft, a
walk of the ticket's own process against the gates before every paid pass, verification commands
that are written rather than described, and the contract that has to move with the change inside
the scope of the change. `0009_readiness-discipline` re-renders the managed artifacts that stated
the revoked default in writing: the `aiwf-core` region of your `CLAUDE.md`, and - where one was
rendered at all - `.claude/agents/reviewer.md`, which a Claude-hosted Reviewer reads instead of the
doctrine. Nothing else of your project changes.

### Added

- **Every Reviewer/QA verdict is reported in substance (HARD-012)** - `docs/WORKFLOW.md` § How the
  COO speaks to the operator gains a fourth point, and `/pnp:review` and `/pnp:qa` carry it at the
  step that relays the verdict: the COO reports the verdict plus one or two sentences of its
  substance, before the next dispatch - what the pass confirmed, or what its blockers and notes
  are. Verbatim to the COO, two sentences to the operator. The observed defect was the opposite of
  a wall of text: a bare "pass, moving on" that hid an audit the operator had paid for, and the
  rule that fixed it lived in one session's memory until now. The verdict vocabulary is untouched
  (`pass` / `pass-with-notes` / `fail`, `PASS` / `NEEDS-FIX`); the self-check pins the sentence at
  all three sites, each with a control that rewords it back into a one-line status.
- **Fail aggregation becomes an instrumented contract (HARD-005)** - the rule that a later round may
  not raise an already-visible blocker was a ban and nothing else, and a ban was measured to fail
  twice. In the plan-readiness cycle it becomes a mechanism instead: the brief of the next pass hands
  the Reviewer the blocker list the previous pass returned, and any blocker that is new must name its
  origin - why a pass earlier could not see it - with an undeclared one reported as a broken contract
  rather than folded into the verdict. The contract sentence itself is stated at the three sites that
  dispatch or judge a readiness pass (`/pnp:review` plan-readiness mode, `docs/WORKFLOW.md`
  § Fail aggregation, with a cross-reference from the readiness cycle, and `docs/REVIEW_CHECKLIST.md`),
  each pinned by the self-check with a control that collapses it back into the bare ban; the rendered
  `reviewer` agent states the same duty in its own voice, so a Claude-hosted auditor meets it where it
  works. The same mechanism now also pins the sentence that states the honest limit of the commit
  click - that the click approves the invocation rather than the tree that finally lands - at its two
  sites (`docs/LOOP.md` § Commit gate, `docs/WORKFLOW.md` § Commit & Push Authority), which until now
  could rot silently. Implementation reviews are untouched, and so are pass counts and every existing
  pass contract.
- **The consumer inventory becomes a readiness precondition (HARD-006)** - a durable plan now owes a
  scan before it owes a draft: one scan-tier agent harvests, for everything the plan touches - a
  column, a permission, a command, a contract - who consumes it and which contracts sit next to it,
  and the draft answers that list before the first paid review pass. In a measured readiness cycle
  the blockers were dominated by integration defects sitting a grep away from the author; a paid
  pass that discovers them buys at the most expensive tier what the cheapest one proves. The
  requirement is stated in `docs/WORKFLOW.md` § Plan readiness review, immediately before the COO's
  own pass, and in `/pnp:review` plan-readiness mode as a precondition on the COO rather than a
  check of the pass; the self-check pins both sites, each with a control that dissolves the
  specific requirement back into the generic discovery rule. No new skill and no new tool - this is
  doctrine over the scan mechanism that already exists.
- **Three rules of plan precision (HARD-007)** - what a consumer proof paid for in correction rounds
  is now stated where plans are written and judged, all three in `docs/WORKFLOW.md`. First, a
  verification command in a PLAN document is literal and can fail: readiness check 5 asks for a
  command runnable as written, with a named output that would mean "broken", instead of criteria
  that are "real and sufficient" - and § Proof-surface feasibility says the same about the plan
  itself, so a proof nobody can write as a command is a discovery item rather than an acceptance
  criterion. Second, before every paid readiness pass the COO walks the ticket's PROCESS against the
  gates it will hit, in order - the word that starts it, the tree its commands assume, each pass that
  needs a word of its own, the commit click, the tag and the push - because the fact-check gate reads
  claims and a wrong ORDER of correct steps leaves every claim true. Third, the brief-authoring list
  grows a sixth failure: the contract that has to move with the change is scoped beside it, a
  dependency pin bringing its lockfile and a deploy change its deployment canon. The self-check pins
  each of the three at its site, with a control that weakens it back into the rule it replaced -
  described proofs, a process folded into the fact-check gate, and "keep the scope tight".

### Changed

- **One word per pass replaces the standing-word default (HARD-012)** - the doctrine used to say
  that "the passes the route already prescribes run on the ticket's standing word", which let the
  COO spend a paid pass - external quota on a Codex host, top-tier tokens on a Claude one - without
  asking. From this release only the FIRST auditor pass of a route rides the ticket's word. Every
  further pass - a further configured readiness pass, the verification pass after a correction
  round that touched code, a pass beyond the review contract, a round past the correction cap - is
  dispatched on the operator's own explicit word, one word per pass. `review.<class>.passes` is
  therefore a CEILING rather than a budget, and `passes + 1` remains the hard maximum for plan
  readiness. Rewritten everywhere it was stated: `docs/WORKFLOW.md` (operator gates, loop shape,
  the readiness cycle and the sentence that used to start the whole cycle without a word),
  `docs/REVIEW_CHECKLIST.md`, `docs/OPERATOR_PROTOCOL.md`, `README.md`,
  `templates/CLAUDE.md.tmpl`, `templates/PROJECT_OVERRIDES.md.tmpl`,
  `templates/agents/reviewer.md.tmpl`, `/pnp:review`, `/pnp:roles`,
  `/pnp:work`, the config schema's `review.plan` description and both role-resolver headers - a
  rule left standing in the skill that dispatches the pass would keep instructing the revoked
  default. Unchanged: the correction-round cap, the pass COUNTS in your audit table, and the
  prose exception - a correction round whose whole delta is prose still warrants no pass at all,
  being covered by the fact-check gate plus the COO's own verification. Your overrides document
  keeps its seeded wording: that file is yours and no update rewrites it;
  `0009_readiness-discipline`'s notes say which line to correct if you want it true.

## [0.2.4] - 2026-09-13

Setup stops adopting a plans directory in silence. An install pointed at a project whose
`<plansDir>/active/` already holds `PLAN_*.md` files was handing Gate 2's `off-plan` mode a set of
plans nobody in this loop had approved, and saying nothing about it. The commit gate stops
overstating itself in the same release: the click approves an invocation, not a final tree.
`0008_consumer-correctness` is a note-only migration: nothing already installed changes.

### Added

- **Setup warns about a pre-existing plans directory (HARD-003)** - the `paths.plansDir` question now
  checks the candidate path before it is answered (the offered default first, then whatever is typed)
  and prints `N existing PLAN_*.md in <path>/active - Gate 2 off-plan will read them as active pnp
  plans; pick another paths.plansDir if they are not.` The count is exactly the set Gate 2 reads - a
  real file matching `PLAN_*.md` - so a directory with that name, or a `notes.md` beside the plans,
  is not counted. It matters because in `off-plan` mode Gate 2 stays SILENT on a Writer dispatch
  whose `Ticket: <REF>` appears in one of those files: pointed at somebody else's plans, the dispatch
  gate goes quiet on refs this loop never approved. The generator repeats the line as a `note` in its
  plan and report, so `--dry-run` and the non-interactive `--answers-file` install - which never sees
  a question - show it too. It is a WARNING, never a blocker: an operator may want that directory on
  purpose, and no install is refused over it. The schema defaults are untouched.
- **Setup says when the overrides document is already there (HARD-003)** - the same treatment on
  `paths.overridesDoc`, for the opposite reason: setup seeds that file once and never rewrites it, so
  pointing it at an existing file means this install writes no template there at all. Correct
  behaviour that produced no output, and was therefore indistinguishable from having been written.
- **The commit click's honest limit is written down (HARD-004)** - `docs/LOOP.md` § Commit gate and
  `docs/WORKFLOW.md` § Commit & Push Authority now both say that the click **approves the
  invocation**, not the final tree content. On a project carrying commit automation - a
  `post-commit` hook that amends, a `pre-commit` formatter, a version stamper - the approved tree
  and the tree that lands diverge silently; measured on a real consumer, an unstaged version file
  was amended into the commit the operator had just approved. Every guard of the form "this ticket
  touched exactly these files", including a brief's HEAD-at-dispatch anchor, is wrong by
  construction there. Binding the click to content (a token, a state file, a HEAD hash) stays
  refused by design, so the limit is stated instead of hidden.
- **The self-check reports commit automation as a `[NOTE]` (HARD-004)** - a new COMMIT AUTOMATION
  section reads the inspected project for an active `pre-commit`/`post-commit` hook (git's own
  `.sample` files are inert and never counted) and for a `core.hooksPath` that moves them, and
  prints the limit above as a `[NOTE]`. Never a failure and never a blocker: such a hook is a
  legitimate project choice, and a note is deliberately not counted in the pass/fail tally. The
  lookup follows git rather than a guess at it: a linked worktree is resolved through its
  `commondir` to the common directory where git really keeps hooks and config, and the effective
  `core.hooksPath` is layered as git layers it - `[core "sub"]` is not `[core]`, the last assignment
  wins, plain `[include]` files are followed to a 3-hop cap, and a per-worktree `config.worktree`
  overrides the shared config. The value itself is read as git reads one - a comment starts at an
  unquoted `#` wherever it stands, `\"` `\\` `\n` `\t` `\b` are escapes, a trailing backslash
  continues the value on the next line, `~/` expands against the home directory, and a value git
  would refuse is read as no value rather than as a guess. A `hooksPath` armed only through a
  conditional `[includeIf]`, and a `~user/` path, are deliberately not resolved; the self-check's
  COVERAGE text names both as non-claims. Both directions are asserted on repositories the section
  builds itself, including the inverse for the worktree case: a hook planted where git never looks
  must not be reported.

## [0.2.3] - 2026-09-13

The gate that was addressed to one shell tool now covers both. A permission rule names a TOOL, and a
Windows session carries a `PowerShell` tool next to `Bash` - so until now the whole ask list and
Gate 4 alike stopped at `Bash`, and the same commit, push, reset or recursive delete run through the
other tool raised no dialog at all. `0007_powershell-ask-ruleset` adds the 54 mirror rules to your
`.claude/settings.json`; rules you wrote or removed yourself are untouched.

### Added

- **The update names the payload rules it did not add and does not own (HARD-002)** - a payload ask
  rule your project already carries in the payload's own spelling is left alone forever: not added
  (it is there), not removed (it is not owned), not tombstoned (nobody removed it). That correct
  behaviour used to be invisible, because it produces no diff, and an operator reasonably read the
  silence as coverage. `planAskRules` now measures the set - `(desired n actual) - owned` - the
  reconcile summary reports it as `N payload rule(s) present but not owned here - hand-edited, the
  engine will never touch them`, and the `CHANGES_<from>-to-<to>.md` report lists those rules by name
  under the `reconcile-ask-ruleset` entry. Zero such rules, and the line is absent rather than zero.
  Nothing about what the reconcile adds, removes or tombstones changed: the add half never consulted
  ownership, and a project that owns nothing still receives every payload rule it is missing - now
  proven by the acceptance suite on the real entrypoint rather than described.
- **A `PowerShell(<X>)` mirror for every ask rule (HARD-001)** - `templates/settings.ask-ruleset.json`
  carries 54 pairs instead of 54 rules: the git verbs (including the three `git.exe` forms and the
  three rendered `git -C <projectRoot>` forms), the package-manager, migration-tool and container
  rules, and the four delete commands, each in a `Bash(<X>)` and a `PowerShell(<X>)` spelling, plus
  `PowerShell(*)` next to `Bash(*)` in the factory allow posture. The mirror is an invariant, not a
  convention: the self-check asserts it in BOTH directions - a `Bash` rule with no PowerShell twin
  leaves that tool unguarded, and an orphan `PowerShell` rule with no `Bash` base reads as coverage
  while gating one tool only - each direction with its own flipping control on a sabotaged copy. On a
  session with no PowerShell tool the new rules are inert, by the same prefix-matching argument that
  already lets one OS-neutral ruleset carry `Remove-Item` and `rm` side by side.
- **Gate 4 runs on both shell tools (HARD-001)** - the hook is wired on matcher `Bash|PowerShell` (a
  matcher of letters, digits, `_`, `-`, space, `,` and `|` is an exact alternation list, not a regex)
  and reads `tool_name` from the payload to judge each command in that tool's dialect. The deny
  branch is identical on both and still runs before the form is looked at: a non-writer subagent
  cannot reach a gated git verb by CHOOSING the other shell any more.
- **The PowerShell dialect is modelled as LESS, never as the same (HARD-001)** - three documented
  differences, each resolved towards asking. Its AST split is `;`, `|` and PS7's `&&` / `||`, so `&`
  stays the call operator it is and `& git push` matches no rule form; no wrapper or `NAME=value`
  stripping is documented for it, so `timeout 30 git commit` asks there while staying silent on Bash;
  and its matching is case-insensitive, so recognition folds case (`GIT Push` is recognised, and a
  background subagent is denied for it) while the byte-exact rule test folds case on neither tool - a
  passthrough may not rest on a rewrite this repository cannot observe. An unknown `tool_name`
  resolves to the PowerShell dialect, the stricter of the two on every axis.

### Changed

- **Every deny and ask names the REAL tool (HARD-001)** - the diagnostics said "Blocked Bash command"
  for every payload, which on a PowerShell command sent the reader to the wrong half of the ruleset;
  they now carry the tool from the payload, and a payload too malformed to name one says "shell"
  rather than inventing a name. Asserted on both tools with the other as the flipping control, in the
  spike matrix and in the self-check.
- **The honest limit is now a class, not a named hole (HARD-001)** - `README.md`,
  `docs/LOOP.md`, `docs/WORKFLOW.md`, `docs/OPERATOR_PROTOCOL.md`, `skills/loop/SKILL.md` and the two
  engine headers said "this gate sees one shell tool" and "every rule is a `Bash(...)` rule". Both
  layers now cover both shells, `Monitor` is documented as running under the Bash rules, and what
  remains is stated as the class it is: a tool NEITHER layer names, closable in two lines for any
  tool that exists, unclosable in advance for one nobody has named.
- **Branch policy states the cross-repository rule (HARD-001)** - a session does not run a mutating
  git or filesystem operation against a repository outside its own project root without the
  operator's explicit word for that exact operation. The `-C` forms ask by construction on both
  tools; the dialog is the backstop, the word is the rule.
- **The example fixture's negative control is relative (HARD-001)** - the self-check's
  `example-bump-id` sabotage hardcoded `0009_example-bump` against a fixture at `0007`. The fixture
  ascends by 1 with every shipped migration, so that constant would have become a VALID id two
  releases on and the control would have gone green while proving nothing. It now renumbers one past
  whatever the fixture currently is.

### Security

- The commit / push / merge / rebase / destructive boundary no longer depends on which shell tool an
  agent reaches for. Both the declarative `ask` rules and the hook behind them cover `Bash` and
  `PowerShell`; a background subagent is denied an ask-class git verb on either. This was the widest
  gap in that boundary, because unlike every other residual it needed no unusual command form - only
  the other tool.

## [0.2.2] - 2026-09-09

A third enforcement hook, for the two things a permission rule cannot do on its own: a background
agent's dialog reaches nobody, and a rule only covers the form it spells out - `git.exe reset
--hard`, `git -C <path> reset --hard` and `sudo git reset --hard` matched none of them. Nothing in
your project changes - `0006_git-verb-gate` carries a single note.

### Added

- **Gate 4, the git-verb guard (GATE-001)** - `scripts/engine/pretooluse-git-verb-guard.js`, wired
  on matcher `Bash`. It recognises `git` / `git.exe` (with an optional global `-C <path>` or
  `-c <k=v>`) followed by an ask-class verb anywhere in the command and then decides by identity:
  a subagent that is not the Writer is **denied**, naming the verb; the main session and the Writer
  pass through **silently** only where a rule the payload really ships matches the subcommand byte
  for byte (`git <verb> ...`, and `git.exe push|merge|rebase ...`), and are **asked** on everything
  else it recognised: `git.exe` outside those three verbs, **any** `git -C <path> <verb>` (the rule
  names `<projectRoot>`, and a hook that reads no project directory cannot confirm a path), a
  wrapper Claude Code does not strip (`sudo`, `npx`, `docker exec`, a flagged `xargs`, a
  `command -v` query), a nested shell (`bash -c "... git reset --hard"`), and irregular whitespace on
  either side of the verb - a tab or a second space where a rule spells out exactly one. Those forms
  matched no rule and raised nothing at all before. The default is
  inverted on purpose - confirm a real rule match or ask - because a guess about which forms "look
  gated" turns every looseness into a silent bypass, while asking is free: a hook decision does not
  bypass the permission rules, and a hook `ask` beside a matching `ask` rule is one dialog, not two.
  It fails closed like Gate 1, with the wider blast radius of matcher `Bash` named in its own
  header: it reads its stdin payload and nothing else - no config, no files, no project directory.
- **What the harness already does is left alone (GATE-001)** - Claude Code's permission documentation
  describes an operator-aware matcher: rules are tested against each subcommand of a chained command
  (`&&`, `||`, `;`, `|`, `|&`, `&`, newlines), the `timeout` / `time` / `nice` / `nohup` / `stdbuf` /
  `command` / `builtin` / `noglob` / flagless-`xargs` wrappers are stripped first, and matching
  continues past leading `NAME=value` assignments. So
  `cd <path> && git commit -m x`, `timeout 30 git commit -m x` and `FOO=bar git push` were never
  holes; Gate 4 stays silent on them and this release's doctrine says so instead of claiming
  otherwise.
- **The verb list is cross-checked, not proof-read (GATE-001)** - the hook carries one constant and
  the self-check parses `templates/settings.ask-ruleset.json` and requires every git verb those
  rules gate to be one the hook knows, with a control that adds a verb to a copy of the ruleset and
  requires the assertion to fail. A rule added to the ruleset can no longer outrun the gate in
  silence. Every shipped git rule is also parsed into its literal invocation FORM and held against
  the hook's own accept-space in both directions - each modelled form must be accepted, each accepted
  form must be carried by a rule, the `-C` forms must be refused - so deleting `Bash(git.exe push:*)`
  from the ruleset while the hook still accepts that form is now a failure rather than a green suite.
  The three gate branches are asserted as pairs - the same command from two identities, the
  same identity on two verbs, and every bypass shape (`.exe`, `-C`, `sudo`, `npx`, a flagged
  `xargs`, `command -v`, a nested `bash -c`, a tab or a second space on either side of the verb, a
  leading space, a newline split, a `$(...)` or `` `...` `` substitution, a verb glued to a `;`, a
  `)` or a backtick) against the
  nearest form a rule really matches - in the spike matrix and in the self-check, both of which run
  the shipped hook as the harness runs it. The verb token's reduction is a whitelist of the
  characters a verb is made of, and the self-check pins all 26 enumerated shell metacharacters as
  terminators, because a blacklist of them had already been wrong twice.

### Changed

- **The payload stops contradicting itself about second-layer shell hooks (GATE-001)** -
  `docs/LOOP.md` claimed one was deliberately not attempted while `scripts/engine/aiwf-lib.js`
  recorded that one had been tried and removed. Both now say the same thing: emulating shell
  escape/continuation semantics for every command remains out of scope, the removal record stands,
  and Gate 4 is the narrower thing that recognises verbs and decides on identity. The hook count
  moves from two to three across the README, the doctrine, the skills and the self-check's own
  wiring assertions, and the counted facts got a control that sabotages a copy of `hooks.json`.
- **The doctrine describes the harness's real matching (GATE-001)** - `docs/LOOP.md`,
  `docs/WORKFLOW.md` and `docs/OPERATOR_PROTOCOL.md` now state that permission rules are matched per
  subcommand, past the stripped wrapper set and past `NAME=value` prefixes, and that a hook decision
  never bypasses a rule. "Prefix matching" alone had been describing something weaker than what the
  harness actually does.
- **macOS is officially unsupported, and the payload says so (POSIX-005)** - supported channels are
  windows and linux. Nothing is removed and no configuration changes: macOS keeps its place in the
  `os` enum, keeps installing on the bash channel it shares with linux, and keeps its full CI leg
  running every gate. What changes is the promise, which had been wider than the evidence - the
  README's status section names the support tier, and the macos CI leg is now advisory
  (non-blocking) over the known defect below instead of blocking a merge on a platform nobody
  operates this loop on. The README's claim that no CI leg is advisory went with it.

### Fixed

- **The setup suite's section 23 control on macOS (POSIX-003)** - the entrypoint-identity section
  built its "direct" fixture inside the suite's own temp directory, which on macOS already sits
  behind a `/var` symlink, so the control that must prove "the link really defeats the naive guard
  here" was comparing a link against a link and failed on the premise it could not hold. Every
  fixture in that section now hangs off the resolved temp path, leaving the explicit junction as the
  only link in the picture.
- **The self-check reports even when it crashes (POSIX-004)** - a section that THREW escaped
  `main()` uncaught, so the tally, the `FAILURES:` block and the exit code never ran and the only
  thing the operator saw was output that stopped mid-run. An uncaught throw is now caught, printed
  on the same stream as the rest of the report - an `Error` with its full stack, any other thrown
  value rendered field by field rather than flattened or lost - counted as one `(uncaught)`
  failure - so the run exits 1 and keeps every assertion that ran before the crash - and announced
  as an INCOMPLETE RUN above the coverage text, which describes a complete one. The update
  acceptance suite stopped truncating the evidence in the same breath: a failing spawn's detail was
  its last three lines cut at 260 characters, and is now its complete output, printed only for the
  checks that fail.

### Known limits (stated, not hidden)

- **The git boundary covers ONE shell tool.** Every rule in `templates/settings.ask-ruleset.json` is
  a `Bash(...)` rule and Gate 4 is wired on the `Bash` matcher, so a harness that exposes a second
  shell tool - a Windows session carries a `PowerShell` tool next to `Bash` - runs commit, push,
  merge, rebase and reset through a tool neither layer sees, with no dialog at all - both halves of
  that are readable here, in the ruleset and in `hooks/hooks.json`. This is weaker than the
  recognition residuals below,
  because it costs no cleverness with the command - a subagent whose tool allowlist includes the
  other shell only has to choose it, so Gate 4's deny is bypassable by tool choice. What Gate 4 does
  on the `Bash` tool, it does as described above.
- **The passthrough branch rests on host behaviour this repository cannot test.** The operator-aware
  matching above is Claude Code's documented behaviour, not something any suite here pins - every
  assertion runs the hook against an assumed harness. If the host stopped matching per subcommand,
  the forms Gate 4 passes through (`cd <path> && git commit -m x` first) would silently stop being
  gated by anything and no test here would go red. The deny, the byte-exact rule test and the ask are
  the plugin's own behaviour and are covered.
- Gate 4 recognises, it does not parse a shell: an alias, a verb assembled from a variable
  (`git $VERB`) and an **escaped** verb (`git \push`) are not seen. A **quoted** verb is -
  `git 'push'` and `git "reset"` are recognised, because a verb token's surrounding quotes come off
  before the lookup - and so is a gated verb inside a quoted string, which costs a click. The
  decomposition does not mirror the harness's reach into subshells and command substitutions, so
  `` `git push` `` and `$(git reset --hard)` resolve to an ask rather than a pass.
- **The self-check's output truncates on macOS, and the cause is not pinned (POSIX-005).** On the
  macos runner the captured self-check output stops mid-line shortly after the role-resolver
  section, and the run ends with no tally and no `FAILURES:` block. It is not a JS throw: the catch
  added above prints nothing at all - no stack, no `(uncaught)` failure - so nothing threw. The
  capture in `scripts/selfcheck/run-selfcheck.mjs:49` is a `spawnSync` with no `maxBuffer`, and the
  self-check's `main()` ends by setting `process.exitCode` rather than exiting, which is consistent
  with buffered stdout being dropped when a process ends while its stdout pipe is asynchronous - as
  a pipe is on POSIX and is not on windows. That is a hypothesis with evidence behind it, not a
  diagnosis: the exact site is unpinned, pinning it needs a macOS host, and there is none. Tracked,
  not fixed; the macos CI leg is advisory for exactly this reason.

## [0.2.1] - 2026-09-03

A code-only release with an uncomfortable cause: the CI matrix had a Linux and a macOS leg since it
was written, both were red from their first run, and they were read for the first time after 0.2.0
was pushed. Nothing here changes your project - no config key, no managed region, no agent file -
and `0005_posix-legs` exists only because a version bump still needs a manifest entry.

### Fixed

- **Entrypoint identity behind a symlinked path (POSIX-001)** - every CLI entrypoint decided whether
  it was started directly or imported by comparing the invoked path with its own module path, and
  Node resolves an entry file to its real path before loading it. On a host whose temp directory sits
  behind a symlink - the normal case on macOS - an entrypoint spawned from a payload copy under temp
  concluded it was not the main module, did nothing, and exited 0. The suites read that 0 as success:
  sabotage controls came back green because nothing had run. All six entrypoints now compare real
  paths on both sides, and the self-check carries an entrypoint-identity assertion with a
  constructed-input control. Reproduced on Windows through a directory junction before the fix.
- **The Linux and macOS CI legs (POSIX-001)** - every defect that kept them red is fixed; the 0.2.1
  push's CI run is the proof. Besides the entrypoint defect: the `codex-qal.sh` cleanup function
  that only a `trap` ever calls is now exempted from BOTH shellcheck codes that report it (two
  ShellCheck generations name the same false positive differently), `actions/checkout` and
  `actions/setup-node` are pinned at `@v5`, and the workflow header no longer claims those legs have
  never executed. macOS itself is proven by CI on the 0.2.1 push - this repository has no macOS host.
- **A test expectation built with the host's separator (POSIX-001)** - the setup suite compared a
  rendered path against a string assembled with the separator of the machine running the test, while
  the product deliberately renders the separator of the CONFIGURED channel. The expectation is now
  built from the channel too.
- **The provenance scan ignores the harness's plugin-cache metadata (POSIX-002)** - when the plugin
  is installed from a marketplace, the payload root is a directory inside Claude Code's plugin cache,
  and the harness keeps `.in_use/<pid>` and `.orphaned_at` in it. The self-check's provenance scan
  fails on files whose type it does not know, so a perfectly clean marketplace installation reported
  four failures about the harness's own bookkeeping. Both names are skipped now - at the payload root
  only, by exact name, and only those two: a `.in_use` directory deeper in the payload is still
  scanned, an unclassified root file of any other name still fails, and two controls prove both
  directions.

## [0.2.0] - 2026-09-02

Who audits what stops being doctrine text and becomes a table in your config: three review classes
(`plan`, `code`, `docs`), each with its own pass count and, if you want one, its own host. One
command shows the whole picture and changes any of it without a re-interview.

### Added

- **The audit table (AUD-001)** - `review.plan`, `review.code` and `review.docs` in
  `aiwf.config.json`, factory `2 / 1 / 1` passes. A row carries only `passes` and INHERITS the
  Reviewer role whole (engine, model and effort together), or names its own host in one of exactly
  two shapes: `{ passes, engine: "claude", model }` or
  `{ passes, engine: "codex", model, effort }`. There is no field-by-field inheritance, so no
  configuration can compose a Claude tier with a Codex model id. The effective rows are rendered
  into `.claude/aiwf-native/roles.json`.
- **`/pnp:roles` (AUD-001)** - `scripts/setup/aiwf-roles.mjs`: `--show` prints the table (every
  role, every class, the fact-check gate and R1); `--set <target>.<field>=<value>` and
  `--reset <plan|code|docs>` change it and re-render `roles.json` and the agent files. Two phases:
  everything is decided and validated before a single byte is written, so a refusal leaves the
  project exactly as it was. It is plan-before-write, not a transaction - an interrupted run is
  finished by re-running the same command. Exit 0 written, 1 refused, 2 could not start.
  `/pnp:mission`, `/pnp:work` and `/pnp:setup` print the table in their reports.
- **The role resolver takes an optional review class (AUD-001)** - `-Class plan|code|docs`
  (`--class` on the bash channel), reviewer-only, in both channels: JSON gains `class` and
  `passes`, the plain form prints four tokens. Without the flag the output is byte-identical to
  0.1.2. The Codex review wrappers take the same flag and use the row's model and effort.
- **`ifRecorded` on `rerender-managed-region` (AUD-001)** - a migration can now re-render an
  artifact that exists on SOME installations only (`.claude/agents/reviewer.md` is rendered for a
  claude-hosted host and does not exist at all on a codex-configured project). Without a record it
  is reported as `not on this installation (no record) - skipped` instead of aborting the run. No
  adoption, no write, no new bookkeeping entry.
- **A third countable tripwire (AUD-002)** - running a mechanical procedure (a helper script, a bulk
  find/replace, a verify cycle over a fixed list, debugging a helper written a minute ago) is a
  `general-purpose` subagent's job with exact inputs and an output contract, not the orchestrator's.
  The countable moment is the SECOND inline fix of the same helper in one session. It is in
  `docs/WORKFLOW.md` and in the managed `CLAUDE.md` region, so it travels to installed projects.
- **The COO's own readiness pass, before any paid one (AUD-002)** - `docs/WORKFLOW.md` § Plan
  readiness: a finished draft is re-read in a separate turn against the six readiness checks, every
  `file:line` opened and every command executed on the recorded OS channel, before an auditor is
  dispatched. A paid pass verifies decisions; precision is paid for on the author's own account.
- **A fifth brief-authoring failure: a scope guard is anchored to HEAD at dispatch (AUD-002)** -
  never to the previous ticket's commit, which silently includes everything committed in between
  (typically the orchestrator's own completion-record commit) and manufactures a VERIFY failure the
  Writer cannot and must not fix. Guards that intentionally span several tickets keep their named
  base and say so.
- **Public install path (PUB-001)** - the plugin installs from the GitHub marketplace this
  repository serves: `/plugin marketplace add divels-studio/promptandpray` +
  `/plugin install pnp@promptandpray`, and `/plugin marketplace update` +
  `/plugin update pnp@promptandpray` + `/reload-plugins` + `/pnp:update` for a newer version.
  `README.md`, `docs/README.md` and `dev/README.md` put that path first and keep the local checkout
  as the alternative; `plugin.json` now names its `repository` and `homepage`. `/reload-plugins` is
  spelled out at every one of those places because a running session keeps the version it loaded at
  startup - the update lands on disk, and `/plugin list` is what says which version is live.

### Changed

- **A Claude auditor is never below the author (AUD-001)** - one rendered `reviewer` agent file per
  installation, whose `model` is the Reviewer's own when the Reviewer is claude-hosted and `fable`
  otherwise, and whose `effort` is always `roles.reviewer.effort` (the Agent tool has no
  per-invocation effort, so a Claude row carries none of its own). The file is now rendered when
  the Reviewer role OR any review row is claude-hosted. `/pnp:roles --show` marks a Claude auditor
  below the top tier; QA is deliberately not marked - it compares artifacts against acceptance
  criteria rather than auditing decisions.
- **The doctrine reads the table instead of stating rules (AUD-002)** - `docs/WORKFLOW.md`,
  `docs/LOOP.md`, `docs/REVIEW_CHECKLIST.md`, `docs/OPERATOR_PROTOCOL.md`, `/pnp:review`,
  `/pnp:work`, the `README`, the reviewer agent template, the overrides template and the managed
  `CLAUDE.md` region no longer hardcode "two passes", "a third pass", a docs-class host or a model.
  The review brief carries `Class: plan | code | docs`, `/pnp:review` resolves that row through the
  resolver's `-Class`, plan readiness runs `review.plan.passes` with `review.plan.passes` + 1 as the
  hard maximum, and a docs-class ticket on a Claude host is a configuration `/pnp:roles` shows.
- **The fact-check gate guards the expensive pass, whichever engine hosts it (AUD-002)** - it runs
  before every reviewer pass above the scan tier (a Codex pass, or a Claude reviewer on
  `opus`/`fable`), over a diff **or over a plan**, and may be skipped only when the reviewer itself
  runs on a scan-tier model. The old wording skipped it whenever the Claude branch resolved, which
  was wrong the moment a Claude auditor became the expensive one.

### Removed

- **The ad-hoc `opus` reviewer for docs-class diffs (AUD-001)** - "a docs-class ticket goes to a
  Claude host regardless of the configured engine" is no longer a rule with a hardcoded model. It
  is `review.docs`, which starts out inheriting the same auditor as `review.code` and is one
  `/pnp:roles --set` away from anything else. A Claude-hosted row now dispatches the project's
  rendered `reviewer` agent, which exists whenever the Reviewer role or any row is Claude-hosted.
- **The plan pre-pass as a separate step (AUD-002)** - it was the fact-check gate under a second
  name, run over a plan instead of a diff. There is now one rule: fact-check before every pass above
  the scan tier, over a diff or a plan.

## [0.1.2] - 2026-08-31

The first consumer update (0.1.0 -> 0.1.1 on a real installation) produced two take-new dialogs for
artifacts the operator had never opened. A question that cannot be answered wrongly is not a gate, so
the update engine now asks only where there is operator content to lose - and says in the CHANGES
report what happened to every managed artifact.

### Changed

- **A payload change alone is no longer a conflict (P9)** - `scripts/update/migrate.mjs`: an unheld
  artifact the operator has not edited, whose payload render changed, is applied WITHOUT a dialog,
  through the same take-new path an operator decision goes through (same journal, same stage, same
  resume). The run says why: `<key>: the payload version applied (you had not edited it)`. A dialog is
  still raised - and the file still left untouched - when the operator edited the artifact, when it is
  GONE, and when a held artifact was edited again; a held, untouched artifact is still recorded as
  upstream and never re-applied. `/pnp:update`'s dry run now stops only where a decision is genuinely
  needed (a config key that asks, or a real edit of yours).
- **The CHANGES report names each artifact's final state (P9)** - every `rerender-managed-region`
  line in "Applied" carries `payload-current` or `held (your version kept)`, derived from the final
  bookkeeping only, so the report is identical whether the update ran in one process or resumed after
  a crash. One header sentence says which artifacts were applied without a dialog, which were asked
  about and which were only recorded. Accepted boundaries, stated in
  `migrations/0003_quiet-rerender/NOTES.md`: auto and operator take-new are not distinguished, and
  neither are applied and already-current.
- **Plan-readiness reviews always run on the configured engine (P9)** - the docs-class engine
  override from 0.1.1 applies to IMPLEMENTATION diffs only (`/pnp:review` Step 0c and its
  plan-readiness mode, `docs/WORKFLOW.md`, `docs/LOOP.md`). A cheap Claude pre-pass before the first
  pass is allowed, without a verdict, exactly like the fact-check gate.
- **The quota gate names its mechanics (P9)** - `docs/WORKFLOW.md` and the managed
  `CLAUDE.md#aiwf-core` region listed "expensive-quota passes" as an operator gate with no mechanics,
  which read literally made the orchestrator ask before EVERY paid pass. The gate is now the passes
  BEYOND the review contract - a third plan-readiness pass, a correction round past the cap - while
  the passes the route already prescribes run on the ticket's standing word. `0003_quiet-rerender`
  carries that region re-render, which on an unedited region applies with no dialog at all: the new
  conflict rule's first proof on a real installation.
- **The example cycle proves both halves of the rule (P9)** - `0004_example-bump` (renumbered from
  `0003_example-bump`, which the ascend-by-1 rule requires now that the payload ships a third
  migration) gains a second `rerender-managed-region`, over an artifact the cycle never edits: zero
  dialogs for it, `payload-current` in the report, and the hand-edited region still takes the
  keep-mine path.

### Fixed

- **The 0.1.0 entry below overstated the example cycle (P9)** - it exercises `keep-mine` and
  `take-new` (`merge` lives in the update suite) and contains no crash injection (resume after an
  interrupted migration is proven in the update suite, section 9). Corrected in place.
- **The self-check pins the new rule and the readiness carve-out (P9)** - `/pnp:update`'s conflict
  sentence and the plan-readiness clause are asserted as text with their own flipping controls,
  `/pnp:update` joins the six skills carrying the canonical "reading is not a shell job" sentence,
  and the example-fixture controls read the bump's id from `bump.json` instead of hardcoding a number
  that legitimately moves.

## [0.1.1] - 2026-08-30

Hygiene from the first real run of the loop through the plugin, one doctrine correction learned
from an observed violation, and the first migration with operations
(`0002_operator-word-and-hygiene`) - so an installed project takes all of it through
`/plugin update` + `/pnp:update`.

### Added

- **A ticket born after a standing word waits for its own word (P8)** - `docs/WORKFLOW.md` guard
  (b), the managed `CLAUDE.md` region, `/pnp:mission` and `/pnp:work`: a NEW ticket (one not in the
  PLAN's recorded execution order) is written into the PLAN, announced in ONE sentence, and STOPS -
  zero mutations on it until the operator's word for THAT ticket. The earlier reading, "the
  announcement is a notification, not a question", is explicitly REVOKED: it allowed a ticket to be
  born and started in the same turn without a word.
- **Review engine by ticket class (P8)** - the review brief carries `Class: docs | code` (`code`
  when absent) and `/pnp:review` Step 0c branches on it: a docs-class ticket is reviewed by the
  `reviewer` Claude subagent whatever `roles.reviewer.engine` says, a code-class one by the
  configured engine.
- **Fact-check gate before a paid pass (P8)** - `/pnp:review` Step 2b: one cheap read-only scan
  agent over the PROSE of the diff, returning only the false or unverifiable claims with
  `file:line`, before any pass on a paid external engine. The Reviewer verifies decisions; it is
  not the mechanism that discovers a wrong path or a wrong count.
- **A second paid pass only when the correction round touched code (P8)** - in the not-configurable
  half of `docs/WORKFLOW.md` § "Loop shape and its overrides". Prose-only corrections are verified
  by the fact-check gate plus the COO's own first-hand check, recorded in the completion record; the
  operator may always ask for a paid pass explicitly.
- **"Reading is not a shell job" as a skill instruction (P8)** - one identical sentence in Step 0 of
  `/pnp:mission`, `/pnp:work`, `/pnp:setup`, `/pnp:review`, `/pnp:qa` and `/pnp:loop`, and in the
  writer agent.
- **A `## VERIFY` section in the writer agent (P8)** - run every VERIFY command literally, report
  the exact exit code the harness shows, never append `; echo "X=$?"`.
- **Worktrees and memory (P8)** - a short section in `docs/OPERATOR_PROTOCOL.md`: a git worktree is
  a separate project path and therefore a separate memory directory; copying and merging memory is
  manual, and it is a harness fact, not a plugin mechanism.
- **A PAYLOAD DOCTRINE section in the self-check (P8)** - the rules that exist only as text are
  asserted as text, each with its own flipping control (including one that only REWORDS a rule), and
  the project layer now proves an owned ask rule belongs to the ruleset rendered for the CURRENT
  project root.

### Changed

- **The template-contract comment is stripped from every render (P8)** - `<!-- TEMPLATE CONTRACT`
  blocks are notes for whoever edits a template and no longer reach the rendered agent, overrides
  document or managed region. Both engines render through one shared context builder, so setup and
  update cannot disagree about the bytes.
- **`0002_operator-word-and-hygiene` re-renders the managed `CLAUDE.md` region and
  `.claude/agents/writer.md` and reconciles the ask ruleset (P8)** - deliberately with no op for
  `agents/reviewer.md` / `agents/qa.md`, which are absent on a codex-hosted install; the migration's
  `NOTES.md` states that limit and the two ways to re-render them.
- **The Gate 2 dialog spike is recorded as OBSERVED (P8)** - `scripts/spike/README.md`: the native
  Yes/No dialog was seen in `always` mode carrying the `[plugin:pnp]` tag, and a dispatch naming an
  on-plan ticket passed silently in `off-plan`. The procedure stays as the reproduction recipe.

### Fixed

- **A re-run no longer keeps ask rules rendered for a project root that is gone (P8)** - the
  to-remove half of the reconcile formula now lives in `planAskRules` itself, so setup and update
  apply it identically: an owned rule that is not in the desired set for the CURRENT root leaves
  `settings.json` and `ownedAskRules`. It is NOT tombstoned - a tombstone means the operator removed
  it - and a foreign rule that merely mentions the old path is untouched.
- **The blanket `Bash(git -C:*)` ask rule is gone from the factory ruleset (P8)** - it gated every
  `-C` form of every git command, read-only ones included, while adding nothing to the
  push/merge/rebase gate, which keeps its three rendered `Bash(git -C <projectRoot> ...)` forms.
  Consumers lose it through the migration's `reconcile-ask-ruleset` op only where the plugin
  inserted it.
- **The rendered writer agent no longer carries the template-contract comment or a mixed-slash
  overrides path (P8)** - the overrides document is now one absolute path in the native separator of
  `config.os`.

### Known limits (stated, not hidden)

- The hooks trust the harness identity fields and the permission rules match by command prefix:
  accident-grade, not adversary-proof. Mutations performed through shell commands are doctrine,
  not enforcement.
- On a claude-hosted reviewer or qa role, `agents/reviewer.md` / `agents/qa.md` keep the
  template-contract comment until they are re-rendered by `/pnp:setup` or
  `/pnp:update --resolve <key>` - see the migration's `NOTES.md`.

## [0.1.0] - 2026-08-29

First tagged version. Pre-release, private, not published to any marketplace. Extracted from a
production project's native AIWF working loop and genericized; proven by a dogfood installation in
that project (adopt mode, two Writer dispatches through the plugin-hosted loop, one real ticket).

### Added

- **Plugin skeleton** - `.claude-plugin/plugin.json` (`name: pnp`), `hooks/hooks.json` wired
  through `${CLAUDE_PLUGIN_ROOT}`, LF normalization via `.gitattributes`.
- **Two enforcement hooks, three responsibilities.** Gate 1 (`pretooluse-mutation-guard.js`):
  the Edit/Write family is allowed only for the true main session or the `writer` subagent.
  Gate 3 (same file, `enforcement.routeWriteGuard`): while `.aiwf/route-state.json` names an
  R2/R3 route the main session writes only `docs/**`, `.aiwf/**` and root `*.md`. Gate 2
  (`pretooluse-dispatch-gate.js`): the Writer dispatch through the Agent tool becomes a native
  Yes/No dialog - on every dispatch (`enforcement.dispatchGate: "always"`, factory default) or
  only when the brief's `Ticket: <REF>` line names no ticket in an active PLAN (`"off-plan"`).
  Every unreadable or malformed state of either key fails towards the dialog, never towards
  silence.
- **Ten skills** - `/pnp:loop`, `brief`, `mission`, `work`, `review`, `qa`, `qal`, `setup`,
  `update`, `selfcheck` - sharing one Step 0 (project root via `git rev-parse --show-toplevel`,
  config read, version interlock); `update` and `selfcheck` are the documented interlock
  exceptions.
- **Engine-neutral review roles.** Role resolver plus three Codex wrappers with locked flags
  (Reviewer and QA under `--sandbox read-only`, QAL operator-gated without a sandbox), on two
  mirrored OS channels: `scripts/native/ps/` (Windows, PowerShell 5.1-compatible, ASCII-only)
  and `scripts/native/sh/` (Linux/macOS, bash; brief on stdin only, NUL-delimited resolver
  transport). The Claude-hosted alternative renders `reviewer`/`qa` subagents held read-only by
  tool allowlist + Gate 1.
- **Config schema v1** (`schema/aiwf.config.schema.json`, draft 2020-12) as the single authority
  for `aiwf.config.json`; a schema-driven validator that fails loudly on any unknown keyword.
- **Setup engine** (`scripts/setup/`): interview (interactive or `--answers-file`), plan-then-write
  generator (a blocker means zero bytes written), three-state hash bookkeeping for the managed
  artifacts (`roles.json`, `agents/*.md`, the `aiwf-core` region of `CLAUDE.md`), ask-ruleset
  ownership without takeover and with tombstones (`_aiwf.ownedAskRules` /
  `_aiwf.suppressedAskRules`), a hand-owned `PROJECT_OVERRIDES.md` that is never rewritten, memory
  seeds printed rather than written.
- **Adopt mode** (`/pnp:setup --adopt --adopt-file`): installs into a project that already carries
  the loop by hand - identical artifacts are recorded clean, differing ones take an explicit
  per-artifact `keep-mine` / `take-new` decision, nothing is ever deleted, superseded legacy files
  are listed advisory-only; refused on a project that already has an installation.
- **Update engine** (`scripts/update/`): migration manifest (`migrations/index.json`, ops per
  version), fail-closed payload validator, migrator with a write-ahead journal and durable staging
  under `.claude/aiwf-native/update-stage/`, deterministic crash recovery, the
  `take-new` / `keep-mine` / `merge` conflict machine with an `override` that is never re-applied,
  read-through dry-run preview, CHANGES report, `--check` interlock, `--resolve <key>` outside a
  version bump.
- **Self-check** (`scripts/selfcheck/`): payload invariants (both hooks executed at their real
  entrypoints, resolver parity across both channels, wrapper flag locks byte-level), the project
  layer (bookkeeping, rendered artifacts, ask ownership, paths), a provenance scan of the whole
  payload (origin-project names, e-mail addresses, Cyrillic code points, absolute drive paths
  outside an allowlist), and negative controls proving every assertion can fail. It is the final
  step of `setup` and `update`; a red self-check after a successful write exits 1 and says so.
- **Example project and CI** (`examples/example-project/`, `.github/workflows/ci.yml`): the full
  setup -> simulated bump -> update -> self-check cycle, exercising `keep-mine` and `take-new`
  (`merge` and crash-resume are proven in the update suite, not here); OS matrix
  Windows / Linux / macOS (shellcheck on the bash channel). (Corrected in 0.1.2 - the original entry
  claimed all three conflict decisions and resume after an interrupted migration.)
- **Doctrine as payload** (`docs/`): `WORKFLOW.md`, `LOOP.md`, `REVIEW_CHECKLIST.md`,
  `OPERATOR_PROTOCOL.md`, `SESSION_BRIEF_RECIPE.md`, `CODEX_REVIEW_QA_RECIPE.md`,
  `QA_BROWSER_INVESTIGATION.md` - read under the installed plugin root, never copied into a
  project.

### Fixed

- Gate 2 (`off-plan`): ticket-ref boundaries use the whole identifier alphabet
  (`(?<![A-Za-z0-9_-])...(?![A-Za-z0-9_-])`) - a `\b` boundary let `DEMO-1` pass silently
  against a plan that only carried `DEMO-1-EXTRA`.

### Known limits (stated, not hidden)

- The hooks trust the harness identity fields and the permission rules match by command prefix:
  accident-grade, not adversary-proof. Mutations performed through shell commands are doctrine,
  not enforcement.
- Ask-rule reconciliation on re-run is additive: an owned rule that is no longer desired - a rule
  the payload dropped, or one rendered for a project root that has moved - stays in
  `settings.json`. (Fixed in 0.1.1.)
- The factory ruleset carries a blanket `Bash(git -C:*)` ask rule that a project with a
  deliberately silent sibling repository will want to remove. (Fixed in 0.1.1.)
- The `writer` template renders its template-contract comment and a mixed-slash overrides path
  into the project's `agents/writer.md` (cosmetic). (Fixed in 0.1.1.)

[0.2.6]: https://github.com/divels-studio/promptandpray/releases/tag/v0.2.6
[0.2.5]: https://github.com/divels-studio/promptandpray/releases/tag/v0.2.5
[0.2.4]: https://github.com/divels-studio/promptandpray/releases/tag/v0.2.4
[0.2.3]: https://github.com/divels-studio/promptandpray/releases/tag/v0.2.3
[0.2.2]: https://github.com/divels-studio/promptandpray/releases/tag/v0.2.2
[0.2.1]: https://github.com/divels-studio/promptandpray/releases/tag/v0.2.1
[0.2.0]: https://github.com/divels-studio/promptandpray/releases/tag/v0.2.0
[0.1.2]: https://github.com/divels-studio/promptandpray/releases/tag/v0.1.2
[0.1.1]: https://github.com/divels-studio/promptandpray/releases/tag/v0.1.1
[0.1.0]: https://github.com/divels-studio/promptandpray/releases/tag/v0.1.0
