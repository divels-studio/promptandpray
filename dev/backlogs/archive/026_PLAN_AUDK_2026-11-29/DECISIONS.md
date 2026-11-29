# AUDK - decisions

Source of the content: the evaluation `dev/changes/measure-evaluation-2026-11-29.md` and the operator's words of 2026-11-29 in
the session that wrote it - „какво предлагаш?", then, on the COO's three-part answer, „пиши план" (ROADMAP § AUDITRULE lines
(18), (19)). The rule TEXTS below (D-03 .. D-05) are shown to the operator in Bulgarian and enter the tree in English only on
his approval (`ORCHESTRATOR.md` guard (g)) - APPROVED 2026-11-29 in one dialog of three questions, after the both-ways check
(`readiness/AUDK/both-ways-check.md`) and with part 3's price and the corrected pass estimate stated above it: part 1
„Одобрявам (Препоръчано)" (the auditor's backstop included), part 2 „Одобрявам (Препоръчано)" (the delta pass included), part 3
„Одобрявам (Препоръчано)" (on the floor too). Readiness round 1 (`readiness/AUDK/round-1.md`) then amended D-04's two texts,
D-05's "before the paid pass" text and item 6, D-03's row-9 sentence, and added D-09 .. D-11; the amended and added sentences
were shown to him in Bulgarian and approved in a dialog the same day - „Одобрявам, но искам втори одит". The texts below are as
amended. These texts are the Writer's to copy, never to reword.

## The three questions (answered from the research)

- Real inputs: the 182 readiness rows of six consumer plans on 0.3.25, one table row each with the auditor's loss sentence
  (`dev/changes/measure-evaluation-2026-11-29-readiness.md`); the 6 plan rows and 18 ticket rows with their records' sentences
  (`-rows.md`); the consumer's local rules on the product dialog (RESEARCH § 4).
- What must stay: the floor and every money, access and tenancy check (`review.md` § The project's test policy and the
  auditor); the code pass's contract whole - the proof clause included (RESEARCH 2.2); behaviour on an unwritten input as a
  BLOCKER at readiness (ROADMAP line (19) "Not in it"); the line `BLOCKERS: <n> INFO: <m>` (RESEARCH 2.1, its prose readers
  3); each pass beyond the first on the operator's own word and the ceiling `review.plan.passes` (RESEARCH 2.7); the plan rows
  consumers have already written.
- What retires: at readiness only, the proof clause for a test the ticket has yet to write (RESEARCH 2.2, 2.4); the total as
  what the report leads with (RESEARCH 2.9); a shape of what the user sees offered as one option (RESEARCH 2.13); the pointer
  "class 16, under check 4 below" (RESEARCH 2.10).

## Decisions

- **D-01** One release, one ticket: the three parts, the pointer fix of D-06, the migration, the manifest entry and the version
  bump ship together as AUDK-001 - one shippable piece with one code commit; a part shipped alone would leave the brief and
  the stage files saying different things. Route R2: the Writer writes every payload file; the COO writes the `CHANGELOG.md`
  block and the `README.md` version line as its prose, as in 0.3.25 (`AUDR/D-01`). One code audit on the `review.code` row,
  riding the ticket's word; no QA - no observable runtime or UI behaviour. plan: AUDK
- **D-02** Part 3 narrows `AUDR/D-03` at readiness: its loss list keeps "a proof that does not test the ticket's own product
  property" for the code pass, and D-03 below makes a test the ticket has yet to write a note at readiness. A plan-recorded
  decision is reversed in part - escalation trigger 1 (`ORCHESTRATOR.md` § Escalation); with no second session the target is
  the operator, and his word „пиши план" was given on the proposal that named exactly this. The accepted price, stated to him
  with the text: a weak test on money or permissions is judged at the code audit, not at the plan. plan: AUDK
- **D-03** PART 3 - TWO READINESS FINDINGS ARE NOTES. In `review.md` § A blocker names a loss and in the readiness brief's copy
  of it, the suppression dual gains, after "a test the change breaks is a note at readiness, because it fails at the run.":

  > At readiness two more findings are notes, because each is caught later at no loss. A proof the ticket has yet to write -
  > the plan's description of a new test whose assertion could stay green, or that probes another object - is judged at the
  > code pass, where the test exists; the planner lands the sharper description as a note. A break the project's own compile
  > or type-check step reports - a type that does not admit a new value, a caller that does not pass a new argument, a removed
  > field a caller still reads - stops the Writer's first run. Neither reaches: a floor behaviour for which the plan names no
  > proof at all; an existing test the plan relies on as its proof; a proof no in-scope surface can observe (`ticket.md`
  > § Proof-surface feasibility); a reader that breaks only when the product runs; a project whose verify commands carry no
  > compile or type-check step.

  With it: `ticket.md` § Proof-surface feasibility gains, after "not an execution-time note;", the clause "a test the ticket
  has yet to write whose described assertion could stay green is a note there, judged at the code pass;". The readiness brief's
  INFO examples gain two lines: "the described assertion of a test the ticket has yet to write, which could stay green" and "a
  break the project's compile or type-check step reports". `docs/READINESS_CLASSES.md` row 9 gains "For a test the ticket has
  yet to write this is a note at readiness, judged at the code pass; an existing test the plan relies on and a proof no
  in-scope surface can observe keep the class." (round 1, I6);
  row 1 gains "A reader the project's compile or type-check step reports is a note." plan: AUDK
- **D-04** PART 2 - THE READINESS RESULT BY KIND. Three texts.

  The output (the readiness brief's OUTPUT SHAPE; pointed at from `review.md` § Plan readiness; the line
  `BLOCKERS: <n> INFO: <m>` and pass 2's `CLOSED` / `OPEN` do not change):

  > The class cell of a BLOCKER row carries, after the word BLOCKER, ONE loss word from this list and no other: `data` (stored
  > data or money wrong), `access` (an access, tenancy or permission hole), `migration`, `race` (a race or a lock order that
  > loses, duplicates or deadlocks a write), `user` (something the user sees wrong or cannot do), `decision` (a decision left
  > to the Writer, or one about what the user sees that the decisions do not record as the operator's), `proof`. A row that
  > fits none of them names no loss: it is INFO. A row that names more than one loss carries the first that applies in this
  > order - `data`, `access`, `migration`, `race`, `decision`, `user`, `proof` - so a loss on the structure is never filed
  > under behaviour.

  The table's example row becomes `| B1 | BLOCKER <loss word> | Class <n>: ... | file:line; ... | ... |`.

  The report (`plan.md` § Plan readiness review, a new paragraph after **Pass economy**; `/pnp:plan` Step 6 carries the same
  text before **Pass 2**):

  > **The result is reported by kind, never by its total.** After a pass the COO tells the operator, in this order: the rows
  > on the structure - `data`, `access`, `migration`, `race` - each in one clause; the product questions - the `decision`
  > rows about what the user sees, does or loses - which reach him as dialogs; the rows of behaviour and proof - `user`,
  > `proof` - with the `decision` rows about how the thing is built, which are the COO's (`ORCHESTRATOR.md` § The operator does
  > not arbitrate engineering decisions), as one count, which the planner closes in the revision. The total is not a verdict
  > on the plan: a pass at full depth returns another batch on every cold read, so the count measures the auditor's depth, not
  > the plan. A further pass is offered only on the two triggers of **Pass economy**, in one sentence naming the trigger and
  > its rows, never on the count; the pass offered is the delta pass - over those rows and what their revision touched, on the
  > readiness brief's delta form, resumed where the host resumes a session (`/pnp:review` Step 3) - never a second cold read of the whole
  > plan. **Its suppression dual:** a pass the operator asks for in his own words runs as he asks - the cost gate is his; a
  > restarted count (**Pass economy**) is cold by its own rule.

  (Amended by readiness round 1: B6 - the two sorts of `decision` row; B2, B3 - the delta form and the host.)

  In **Pass economy** the second trigger reads "or the COO names a risk - security, tenancy, concurrency, transactions: the
  `data`, `access`, `migration` and `race` rows - after a substantive revision" (`plan.md`, `/pnp:plan` Step 6 **Pass 2**).

  The approval report and the plan row (`/pnp:plan` Step 6): "the passes run with their BLOCKER counts and dispositions"
  becomes "the passes run, each with its BLOCKER rows by kind and their dispositions"; the plan row's pass-1 cell becomes
  `pass 1: loss named <n> (data <n>, access <n>, migration <n>, race <n>, user <n>, decision <n>, proof <n>) / no loss named <n> / rejected <n>`.
  The plan-mode bullets of `/pnp:review` (`skills/review/SKILL.md` - the output, the pass-2 trigger) restate these today and
  move with them: the loss word named in the output bullet, the second trigger in the same words as `plan.md`, one pointer to
  the report paragraph. plan: AUDK
- **D-05** PART 1 - THE PRODUCT DECISIONS REACH THE OPERATOR BEFORE THE PLAN IS AUDITED. Four texts.

  The core (`ORCHESTRATOR.md` § The operator does not arbitrate engineering decisions, after "A product dialog names the exact
  field or behaviour the user loses and the definition that makes it so; a case no fixture and no operator word shows takes
  the strict reading of the existing rule."):

  > A shape of what the user sees - a screen, a step, a document, a message - is never offered alone: the dialog carries at
  > least one real alternative and what each costs, and when the COO sees no second shape worth building it names the one it
  > set aside and why.

  Before the planner (`/pnp:plan` Step 3, a new paragraph before "When the section reads `None.`, go on."; `plan.md`'s cycle
  paragraph names the step in one clause):

  > **What the user sees - before the planner.** When the plan changes what the product's user sees or does, the COO shows
  > the operator its shape before the planner is dispatched, in a dialog (rule 9) that carries at least one real alternative
  > and what each costs - what the user does differently, how many tickets (`ORCHESTRATOR.md` § The operator does not
  > arbitrate engineering decisions). His answer is a decision carrying his words. **Its suppression dual:** a plan that
  > changes nothing the user sees asks nothing; a shape the operator already set in his own words for this plan is cited, not
  > asked again.

  Before the paid pass (`/pnp:plan` Step 5, a new paragraph after the runnability pre-pass; `plan.md`'s cycle paragraph names
  the step in one clause):

  > **What the plan decided for the operator - before the paid pass.** Every decision about what the user sees, does or loses
  > that carries neither the operator's words nor a dialog answer - the COO's in `DECISIONS.md`, the planner's in a ticket or
  > among its questions (its handoff, items 4 and 6) - is put to him before the readiness pass, in dialogs (rule 9), the
  > choice made first and its alternative beside it. His answer is written into the decision - a new one where the question
  > had none - an answer that changes or adds a behaviour goes to the live planner, and the folder is stamped again. How
  > the agreed thing is built is never on the list. **Its suppression
  > dual:** when there is none, the plan's `readiness/<ABBR>/ledger.md` says so in one line and nothing is asked.

  (Amended by readiness round 1: B4 - the planner's questions; B1 - the stamp after every recorded answer; by round 2: B9 -
  a first answer makes a new decision and reaches the planner.)

  The planner brief's handoff gains item 6, and "at most ~25 lines" becomes "at most ~30 lines":

  > 6. What the user sees: every choice in a ticket, and every question of item 4, that changes what the product's user sees,
  >    does or loses and that no decision carries in the operator's words - one line each, with the alternative you set aside
  >    or the options you see; `none` when there is none.

  The auditor's backstop (the readiness brief, after the loss list; `review.md` § Plan readiness carries the same sentence):

  > At readiness "a decision left to the Writer" includes a decision about what the user sees, does or loses that the
  > decisions do not record as the operator's - his words or a dialog answer: a `decision` row, which the COO disposes
  > `asked`. A design choice the decisions do record as the operator's stays out of scope.

  plan: AUDK
- **D-06** The pointer of ROADMAP § AUDITRULE line (14): in `plan.md` § Plan readiness review, "(`docs/READINESS_CLASSES.md`
  class 16, under check 4 below)" becomes "(`docs/READINESS_CLASSES.md` class 16)" - check 4 is the dependency order, and the
  cut is no numbered check; the line's own condition ("rides the next release that re-renders plan.md") is met. plan: AUDK
- **D-07** Release mechanics: version 0.3.26; migration `0051_audit-kinds` re-renders `.claude/aiwf-native/ORCHESTRATOR.md`,
  `doctrine/review.md`, `doctrine/plan.md` and `doctrine/ticket.md` (each project additions block carried; the op forms of
  RESEARCH 2.15) and carries one `note` (`id`, `text`, `docRefs`) that tells an existing project what changed and that a local
  rule of its own on the product dialog stays its own; the manifest entry; the bump in `.claude-plugin/plugin.json`; the
  `CHANGELOG.md` block ending `Retires local rules: none` - the consumer's broader rules on the deliverable (RESEARCH § 4) are
  not carried whole - and the `README.md` version line, both the COO's prose in the same code commit. Amended by readiness
  round 2 (B3): `templates/agents/reviewer.md.tmpl` IS changed (D-09's one sentence in its plan-readiness paragraph - it tells
  the Reviewer to read every file of the folder), so the migration carries a fifth re-render op, `.claude/agents/reviewer.md`
  from that template with `"ifRecorded": true` (the op of `migrations/0050_audit-loss/ops.json`:8), and its note says a
  Claude-hosted Reviewer whose file the update did not re-render is re-rendered by `/pnp:roles`. Self-install by
  `/pnp:update --apply` after the commit. plan: AUDK
- **D-08** The both-ways check of D-03's and D-05's texts runs during this planning, before the operator approves them, by the
  COO itself over the recorded rows (no agent, no paid pass): the 18 "proof could stay green" rows and the 5 compile-break rows
  of the six plans must come out as notes; every other first-pass row must stay a BLOCKER with one loss word of D-04; PRCCD's
  three unasked product decisions must be reached by D-05. Its result: `dev/backlogs/readiness/AUDK/both-ways-check.md`.
  plan: AUDK
- **D-09** THE DELTA FORM OF THE READINESS BRIEF (readiness round 1, B2, B3). D-04 offers a delta pass; the brief that carries
  it says so. In `templates/briefs/readiness-codex.md` the later-pass block gains, as its first lines:

  > <delta pass only - delete on pass 1 and on a cold later pass:
  > THIS IS A DELTA PASS. The first paragraph's "every file of the folder" and the stop condition below do not apply. Read
  > from disk only the carried rows below, the text their revision changed and the consumers of what that text changes; stop
  > when those are read. REVISED: <COO-filled - the files and sections the revision changed>. A finding outside that scope
  > is no row: name it in one line under the table, after "outside the delta:", uncounted.>

  `/pnp:plan` Step 6 **Pass 2** gains the sentence "A pass the COO offers uses the brief's delta form; a pass the operator
  asks for cold, and a restarted count, use the whole-plan form." `/pnp:review` Step 3: the resume-policy bullet "A readiness
  pass after the first may resume only with its compensations" gains "; its brief is the delta form of the readiness brief",
  and the claude branch's plan-class variant gains "A delta pass on this host is a fresh `reviewer` dispatch with the brief's
  delta form: a Claude reviewer has no session to resume, and the delta is the brief's scope, not a session's memory."
  Readiness round 2 (B3, B11) extends it to every reader of the scope and of the result: `review.md` § Plan readiness, after
  "Read the complete folder against the tree and check only the six readiness checks of that section ...", gains "On a delta
  pass the scope is the brief's delta form - the carried rows, the revised text it lists and their consumers - not the
  complete folder."; the Reviewer agent's plan-readiness paragraph (`templates/agents/reviewer.md.tmpl`) gains, at its end,
  "When the brief carries its delta form (`THIS IS A DELTA PASS`), that form is your scope: read the carried rows, the revised
  text it lists and their consumers, not every file of the folder."; `/pnp:plan` Step 6 reads "the `^BLOCKERS:` line, the
  table rows and, on a delta pass, every `outside the delta:` line" where it reads "the `^BLOCKERS:` line and the table rows"
  today, and its **Triage** gains "An `outside the delta:` line is written under the round file's table, uncounted, and
  settled like an out-of-scope finding (`ORCHESTRATOR.md` § Out-of-scope failures found during work)."; `/pnp:review` Step 4
  relays "the findings table, its `BLOCKERS:` line and any `outside the delta:` line" where it relays "the findings table and
  its `BLOCKERS:` line" today.
  Readiness round 3 (B11, B12, I3) closes the two ends it left: every output contract admits the notice, and the block serves
  any later pass. In `review.md` § Plan readiness, "`BLOCKERS: <n> INFO: <m>`, nothing else (pass 2 adds
  `CLOSED: <k> OPEN: <j>`)" becomes "`BLOCKERS: <n> INFO: <m>`, nothing else (pass 2 adds `CLOSED: <k> OPEN: <j>`; a delta
  pass adds, under them, the `outside the delta:` lines its brief asks for)"; in the Reviewer agent's plan-readiness paragraph,
  "`BLOCKERS: <n> INFO: <m>`, nothing else" becomes "`BLOCKERS: <n> INFO: <m>`, nothing else but, on a delta pass, the
  `outside the delta:` lines its brief asks for"; in the readiness brief's OUTPUT SHAPE, after the line "<pass 2 adds:
  CLOSED: <k> OPEN: <j> ...>", a line "<a delta pass adds, under the counts, one line per finding outside its scope:
  outside the delta: ...>". The brief's later-pass block gains, as its last line before its closing bracket, "A pass after
  the second runs on this same block: the preceding pass's round file and table stand where round-1.md and its table stand,
  "the preceding pass" where "pass 1" stands, and that table carries every row still open from the passes before it."; and
  `/pnp:plan` Step 6 **Pass 2** gains "A pass beyond the second, on the operator's own word, fills the same block from the
  preceding round file - it carries every row still open - and the REVISED slot from the current revision." The **Triage**
  sentence of this decision ends "... and settled like an out-of-scope finding (`ORCHESTRATOR.md` § Out-of-scope failures
  found during work), its destination asked with the approval report." plan: AUDK
- **D-10** AN `asked` ROW IS CLOSED BY THE ANSWER (readiness round 1, B5). In `plan.md` § Plan readiness review (**Triage and
  the round file**) and in `/pnp:plan` Step 6 **Triage**, after the sentence that sends a finding which disputes a recorded
  decision to the operator:

  > An `asked` row is answered by the operator: the COO writes the answer into the decision and beside the row, and a
  > behaviour it changes goes to the live planner with the revision, before the approval. The answer settles the choice; a
  > loss the row names stays the row's until the revised plan removes it or the answer shows it is not there.

  (Amended by readiness round 2, B10: the answer settles the choice, not a loss the row names.)

  The planner brief's ROUND FILE slot becomes "fix every row whose disposition is `fixed`, land every row whose disposition
  is `note: land`, and apply the answer written beside every `asked` row; touch nothing else". plan: AUDK
- **D-11** The core's own summary rule follows D-04 (readiness round 1, B7): in `ORCHESTRATOR.md` § How the COO speaks to the
  operator, rule 6, "the audits passed, the blocker and correction counts, the gates left" becomes "the audits passed, the
  readiness rows by kind (`plan.md` § Plan readiness review) and the correction counts, the gates left". plan: AUDK

## Deferred

- A count line of the kinds in the auditor's output, or a script that counts them - back when a hand count of a round file is
  found wrong.
- `templates/CLAUDE.md.tmpl`'s "On a product or UX choice with two or more options, STOP" (the managed region) keeps its text -
  back when a one-option product dialog is recorded after 0.3.26.
- § Product stage filled ahead from the rows an operator rejected (the evaluation's candidate 4) - not deferred: DROPPED on
  the operator's word of 2026-11-29 („това са единични случаи!"), after the COO's recount - one or two cases each, except the
  scale class, which the core already carries (`ORCHESTRATOR.md` § The operator does not arbitrate engineering decisions, "A
  blocker that demands more than the product needs"); it does not go to the roadmap at the archive.
- The planner's "a test is an enumerated matrix" and the two contract-text edges (ROADMAP § AUDITRULE lines (5) step 6, (13)) -
  no case in the rows; they stay on the roadmap.

## Open Questions

None.
