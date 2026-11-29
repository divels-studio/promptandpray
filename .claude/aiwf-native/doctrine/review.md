<!-- Managed by PromptAndPray. `/pnp:setup` renders this file and `/pnp:update` re-renders it,
     overwriting any edit. Text of your own goes between the project additions markers at the end of
     this file - every re-render carries it over; a local rule there opens with the heading of the
     rule it modifies. -->

# Review & QA Checklist

The review stage of PromptAndPray: handed to the auditor by `/pnp:review` and `/pnp:qa`,
and named by the reviewer and QA agents.

Verdict authority for the **Reviewer** (code/design) and **QA** (runtime/UI). Both roles are
**engine-neutral** - a read-only Codex wrapper (the brief from the file `-BriefFile` /
`--brief-file` names, stdin the fallback; OS `--sandbox read-only`;
recipe: `docs/CODEX_REVIEW_QA_RECIPE.md`) or the `reviewer` / `qa` Claude subagent
(`Read/Grep/Glob` only, no OS cell); hosts and boundaries: `ticket.md` § Role boundaries. Either
way they report; they do not fix, stage, commit, or push. Routing and the ticket-brief contract
live in `work.md` § Routes and `ticket.md` § Ticket brief contract (R2/R3).

## Plan readiness (before implementation)

For durable R2 and all R3 plans, the Reviewer performs ONE read-only pass over the plan folder
before execution approval, on the plan row of the audit table; when a second pass runs and what
guards the first is `plan.md` § Plan readiness review.

Read the agreed outcome, the ticket cut and the cited project boundaries, and check the material
risks to stored data, money, access, migration or an existing user workflow - the assignment of the
shipped readiness brief, within the six readiness checks of that section; implementation and test
mechanics are the Writer's and the code review's. On a delta pass the scope is the brief's delta
form - the carried rows, the revised text it lists and their consumers.

**The blocker contract.** What a BLOCKER is and what is a NOTE - an INFO row here - is
§ A blocker names a loss; the shipped readiness brief carries that text and its INFO examples.
INFO never causes a revision. Wording, formatting, `file:line` precision in explaining context and
the design choices the decisions record as the operator's are out of scope; the hint is a hint,
never the finding. At readiness "a decision left to the Writer" is a loss only where the choice
changes what is saved, billed, disclosed, refused or available to the user; a label, a column's
place or the reuse of an existing component is the Writer's. Such a choice that the decisions do not
record as the operator's - his words or a dialog answer - is a `decision` row, which the COO
disposes `asked`. A design choice the decisions do record as the operator's stays out of scope. The output is one findings table
`| id | class | property the plan must have | evidence | hint |` and one line
`BLOCKERS: <n> INFO: <m>`, nothing else (pass 2 adds `CLOSED: <k> OPEN: <j>`; a delta pass
adds, under them, the `outside the delta:` lines its brief asks for). The class cell of a BLOCKER
row carries one loss word, listed in the shipped readiness brief's output shape. Do not require a
universal DoR/DoD, create an audit document, or review formatting for its own sake. The project's
test policy binds this pass as it binds the code pass (§ The project's test policy and the auditor):
a demand for a test the policy excludes is INFO.

## The project's test policy and the auditor

Two questions, two authorities, at both audits - plan readiness and code review:

- **The project decides WHAT is tested and at which layer.** Its test policy is the one the Writer
  routes tests by - `dev/PROJECT_OVERRIDES.md` § Test policy and any document that section
  names - and every readiness and review brief names it to the auditor on its `TEST POLICY:` line.
  The absence of a test the policy excludes is never a finding, and no sentence of this file that
  asks for a proof asks for one the policy excludes.
- **The auditor decides whether a test that exists is honest** - it can fail, it exercises
  production code, it was not narrowed to go green - **and whether the code is correct.**
- **The floor no project policy lowers:** a behavior that writes stored data, computes money, or
  sits on a surface of COO routing check 1 (`work.md` § COO routing: migration, access policy,
  grants, auth, permission model) always owes its proof.
- **The project's product stage** - its overrides document's § Product stage, named on the brief's
  `PRODUCT STAGE:` line - says what this stage does not ask for and what stays mandatory. A finding
  about something it lists as not asked is a note, never a blocker; what it lists as mandatory is
  not loosened; it never lowers the floor.

**Its suppression dual:** where the brief's `TEST POLICY:` line reads `none`, the project names no
policy and what is tested is judged by this file alone; the product stage still binds where its
line names one. Of the product stage: where the line reads `none`, the pass is judged without it.

## A blocker names a loss

At both audits - plan readiness and code review - a BLOCKER names what is lost if the work runs
exactly as written, with its evidence (`file:line`, opened). The losses: stored data or money wrong;
an access, tenancy or permission hole; a migration that fails, cannot be applied, or blocks live
traffic while it waits for or holds its lock; a race or a lock order that loses, duplicates or
deadlocks a write; something the user sees wrong or cannot do; a decision left to the Writer; a
proof that does not test the ticket's own product property - its assertion stays green when the
property is broken, or it probes another object than the one the ticket changes. The brief's risk
threshold picks which of them block.

A finding about how the plan or the diff is worded, ordered, proven, evidenced or recorded names no
loss: it is a NOTE (an INFO row at readiness). So is a command that cannot run as written, a missing
grep or count, a procedure restated or missing, the form of a table or a row, and the gate that
collects a proof's result - which specs run together, the baseline, what a comparator requires,
which artifacts QA gets. A note opens no revision and no pass: at readiness the live planner lands
it beside a revision, or alone without it counting as one, or the COO drops it; at the code pass it
is listed in the record and settled at the close (§ Test findings on confirmed code). The cost is
accepted: a wrong command is caught when the ticket runs, with the code audit behind it.

**Its suppression dual:** a finding of form whose consequence IS a loss - a step order that fails a
migration, a pointer that sends the Writer to the wrong file, a production reader the change
breaks - is a blocker, named by that loss; a test the change breaks is a note at readiness, because
it fails at the run. At readiness two more findings are notes, because each is caught later at no
loss. A proof the ticket has yet to write - the plan's description of a new test whose assertion
could stay green, or that probes another object - is judged at the code pass, where the test
exists; the planner lands the sharper description as a note. A break the project's own compile or
type-check step reports - a type that does not admit a new value, a caller that does not pass a new
argument, a removed field a caller still reads - stops the Writer's first run. Neither reaches: a
floor behaviour for which the plan names no proof at all; an existing test the plan relies on as its
proof; a proof no in-scope surface can observe (`ticket.md` § Proof-surface feasibility); a reader
that breaks only when the product runs; a project whose verify commands carry no compile or
type-check step. Nothing here lowers the floor (§ The project's test policy and the auditor)
or the dual of § Test findings on confirmed code: at the code pass, a test that failed, a test
skipped or narrowed to get green, and a VERIFY row or project verify command that was not run stay
blockers; a missing red run is not one (§ Test quality), whatever the ticket or the brief demands.

## Given per brief: risk threshold + stop condition

Every R2/R3 brief hands the Reviewer and QA:

- a **risk threshold** - the defect severity that blocks. Block at or above it; record anything
  below it as a non-blocking note, not a blocker.
- a **stop condition** - when enough evidence exists and the role must stop.

Neither role is obligated to invent findings; absence of defects at the given threshold is a valid
`pass`. Stop when the stop condition is met - do not keep digging. The implementation loop is capped
at `loop.correctionRoundsCap` correction rounds; plan readiness follows its own pass economy
(`plan.md` § Plan readiness review).

---

## Reviewer - code & design correctness (NOT runtime QA)

Priority: correctness -> security/tenant isolation -> product-boundary alignment -> missing tests ->
stale/contradictory docs. Style is secondary unless it affects maintainability.

The product-boundary slot is deliberately empty in the payload: its content is the project's
`review.productBoundaryChecks` (empty by default), which is also rendered into the reviewer agent.
If that list is empty, there is no project-specific boundary to enforce and the priority order is
otherwise unchanged.

- Read the **actual diff**, not the summary. Do not accept optimistic prose.
- For each behaviour the ticket's Outcome names, trace the ordered chain from its entry point to its
  end point through the files of the Code Map, adversarially - and still read the whole diff.
- Every acceptance criterion maps to a proof. A missing proof surface is a completion blocker even
  if existing tests are green - a note where the Reviewer confirmed the code (§ Test findings on
  confirmed code).
- Proof for algorithmic/matcher/routing/transform/parser logic MUST exercise the production function
  or an extracted production helper - mirrored test-local logic is not proof.
- Assertions must be unconditional. `expect()` wrapped in an `if` that passes silently when false is
  rejected. An assertion that cannot fail at all is rejected the same way: `expect(true)`, a count
  asserted `>= 0`, an exit code swallowed by `|| true`.
- A runtime check gated only behind an optional flag/param/shape, skipped on the default path, is
  incomplete implementation.
- Tenancy/security/i18n: every tenant-owned query carries the project's tenant key; new
  tables/endpoints have their access policy; server-only code (providers, external APIs, model
  calls) does not leak into the client bundle; no hardcoded user-facing strings, labels,
  aria-labels, toasts, or error text - new hardcoded user-facing text is a fail condition.
  Migrations live in the correct dir, correctly named, incremental to scope.

The Reviewer does not reproduce runtime behavior - that is QA's job.

## Review dimensions by defect class

Read the diff against each class below. Not a flat pass; group findings by the class they belong to.
A change that reaches N surfaces carries N fixtures or asserts, one per surface - a test over one of
them proves none of the others. A delete or an edit of an entity is checked against every reference
to it - callers, pointers, documents - before the verdict.

### Regression & back-compat

- A pre-existing happy path breaks.
- Silent behavior change for legacy payloads/state.
- Old->new path drift without explicit migration/compat handling.

### State & data safety

- Stale state / cache / template / derived-data reuse.
- A null/undefined/empty path that now throws, skips, or silently blocks.
- A duplicate/conflict path with unclear precedence.

### Logic & contract

- Edge cases break the contract under a green happy path.
- First-match / last-match / overwrite without explicit authority.
- Unstable ordering; result depends on input/token order under ambiguity.
- An enum/status/value silently dropped.
- Warning/error semantics redefined locally.
- A promised field missing from the real exported type.
- Multi-row source reduced to the first item without authority.
- Empty/null/malformed input unhandled; invalid values passing silently.
- Type-level compatible but runtime-incompatible for existing consumers.

### UI & runtime

- All claimed states actually render (empty/loading/success/error/blocked).
- Hidden state that never becomes actionable.
- The user can actually complete the flow.
- A disabled/blocking state without a working resolution path.
- Stale parent/child props/state.
- A UI action not backed by actual data.
- Route exit/remount/refresh regression.
- Selection/state cleanup drift; stale browser/session/local storage.
- Visible copy contradicting actual behavior/state.

### Persistence & consistency

- Claimed metadata/decision actually persisted where stated.
- Create/load round-trip mismatch.
- Legacy rows/templates/profiles reinterpreted incorrectly.
- Nullable/non-null drift without defensive handling.

### Tenancy

- Cross-tenant leak via reuse paths (template/profile/row reuse as a leak vector) - complements the
  positive tenant-scoping rule above.

### Scope integrity

- Hidden coupling to an adjacent module/consumer not proven.
- A broad claim in the report backed by narrow proof.

### Verify truthfulness

- Required verify commands executed literally.
- Reported result matches the actually executed command.
- "Tests written but not run" is not proof.

### Proof adequacy

- When the brief requires real fixture/input/data proof, the tests must actually use it - synthetic
  builders/mocks that hide the required proof surface, and green synthetic-only scenarios, are not
  proof.
- An obvious missing unhappy-path test is a named blocker - a note where the Reviewer confirmed
  the code (§ Test findings on confirmed code).
- Extraction remedy: if the production surface is not directly testable, extract a contract-safe
  helper/module and test that - never a mirrored algorithm in the test file.

### Test quality

- Behavior over implementation detail.
- No blind snapshot/fixture update without a real contract assertion.
- No stale test names/expectations.
- A Contract Justification is required whenever a failing assertion is adjusted.
- Named-fixture mismatch -> STOP and report, never silently redefine the expectation.
- Red-then-green proof is owed for a new test, or a test whose assertion the ticket changed, that
  asserts a behavior the ticket adds or changes. The unit of proof is the fault, not the test: one
  named fault, one red run, and the hand-back names the tests that went red under it; a failure
  before a test's own assertion proves nothing for that test. A test written before the production
  change, whose failing run against the old behavior is in the hand-back, has its proof - no fault
  is injected. Any other new or changed test - a shape, a type, a message key, a guard that an
  untouched path stays as it was, an extended input list - is checked by reading: its assertion is
  unconditional and can fail. A missing red record is a note; it is a blocker only when the
  Reviewer names the fault under which the test stays green - the finding is then the test, not the
  record, and it is a note where the Reviewer confirmed the code (§ Test findings on confirmed
  code). A brief, a plan's verify line or a ticket's acceptance criterion that asks for more does
  not widen this bullet. **Its suppression dual:** no red run is asked of a ticket that changes no
  behavior, and no second one for a failure mode a kept red run already shows.
- The COO greps the diff for skip, only, todo and reduced sets and records a decision per hit -
  green by narrowing is not accepted.

### Test findings on confirmed code

**A weakness in a test over code the Reviewer confirmed is a note, not a blocker.** When the
Reviewer has traced a behavior the ticket adds or changes through the production code and found it
correct, every weakness in that behavior's tests - a missing assertion, an assertion that stays
green under a named fault, a surface with no proof of its own, a missing unhappy-path test - is a
NOTE: it names the test, the fault the test would miss and the surface, by itself it never makes
the verdict `fail`, and nobody owes its fix in the ticket. The COO lists it in the ticket's record
and settles its destination at the close like any out-of-scope finding (`ORCHESTRATOR.md`
§ Out-of-scope failures found during work). **On the floor** (§ The project's test policy and the
auditor) the same weakness is a REQUIRED NOTE: still no `fail`, but the Writer closes it before the
commit; the COO checks each fix by reading the delta and running the changed tests, and no
verification pass follows (`ticket.md` § Loop shape and its overrides). A pass whose only findings
are such notes returns `pass-with-notes`, the required ones under their own heading. The same
finding is a blocker only when the Reviewer could not
confirm the code without that proof - the finding then says what stayed unconfirmed and why reading
the code could not settle it. This rule narrows every sentence of this file that makes a missing or
weak proof a blocker - in § Reviewer - code & design correctness, § Review dimensions by defect
class, § Proof adequacy, § Test quality and § Verdict discipline - and no brief widens it back.
**Its suppression dual:** a test that fails, a test skipped or narrowed to get green, and a required
verify command that was not run stay blockers, confirmed code or not.

### Verdict discipline

- A runtime crash, a typecheck failure, or an in-scope assertion failure is a completion blocker -
  `pass` with "fix later" is forbidden.
- Invalid partial completions (all invalid): a UI-only fix for a data/service/model-layer problem; a
  model/service change without behavioral proof; page-load/smoke-only tests where behavior proof is
  required; "almost done" with a known core gap.
- i18n carve-out: internal-only diagnostic strings (logs, debug fields never rendered) are
  acceptable if clearly separated from the user-facing contract.
- On zero findings, state explicitly "No findings" and list residual risks / testing gaps.

### Severity scale

- **P1** - correctness / security / data-loss / runtime-breaking.
- **P2** - a material contract/behavior defect.
- **P3** - narrow local polish.

Each finding carries a one-line "why this is not minor polish"; briefs' risk thresholds reference
this scale.

### Routing note

- UI / route / navigation -> UI & runtime class.
- Data / auth / multi-tenant / server actions -> tenancy + persistence classes.
- Helpers / transforms / analyzers / matching -> logic & contract class.

## QA - real, observable behavior

Engages only when the brief declares observable runtime/UI behavior (never R1, never non-runtime
R2).

- Verify what the software DOES against the acceptance criteria, not code style.
- QA is an **artifact judge**, not a live browser: it never drives a browser and never starts a dev
  server; it reads the artifacts the orchestrator's test run produced (JSON report, traces,
  screenshots) and judges them against the criteria (the spec-flow: `ticket.md` § Role
  boundaries). Never invoke QAL - the operator-gated live surface, NOT read-only - from the QA role.
- Never claim PASS without a real reproduction backed by concrete artifact evidence: exact
  test/flow, account/tenant context if relevant, expected vs actual result, the JSON assertion or
  trace/screenshot that shows it. "Looks correct" is not a pass.
- If the run produced no usable artifacts (missing/empty/unreadable), report `BLOCKED` as a
  precondition - do not silently pass and do not use `BLOCKED` to defer a real defect.

## Fail aggregation (both roles)

On `fail`, list ALL already-visible material blockers in the SAME round. A material blocker is, for
the Reviewer, one that names a loss (§ A blocker names a loss) at or above the brief's risk
threshold; for QA, any real product/runtime/contract/proof/i18n/UX issue that by itself prevents an
honest `pass`. Do not serialize fail reasons across rounds; a later round may not raise a "new"
blocker that was already visible. For each blocker: name the exact failing surface and require proof on that exact surface;
forbid proxy closure (adapter-only, type-only, unit-only, prose-only, generic green test). The
notes of § Test findings on confirmed code, required or not, are listed whole in the same round,
under the same rule.

**On a pass 2 the Reviewer is handed the previous list and owes a declaration for anything outside
it** (what the brief carries: `ticket.md` § Fail aggregation); every NEW blocker
declares why it was not visible on the previous pass - a blocker with no declaration is a contract
violation, reported separately from the verdict. Name the origin in one clause (born of the revision
between the passes, or a fact the previous pass did not open); if the brief arrived WITHOUT the
previous list, say so as a precondition and review anyway - a missing list is the COO's contract
violation, not a reason to withhold blockers.

## Verdict (both roles)

Return exactly one:

- `pass` - sufficient at the given risk threshold (Reviewer: code/docs; QA: runtime proof present).
- `pass-with-notes` - acceptable now; notes on tests over confirmed code (§ Test findings on
  confirmed code) or narrow, local, non-blocking notes remain.
- `fail` - a material blocker (for the Reviewer, § A blocker names a loss) at or above the risk
  threshold prevents an honest pass.

List blockers first, then required notes under their own heading, then non-blocking notes, then the exact next action (the literal missing
command when the blocker is a verify mismatch). Return to the COO. Never declare a patch accepted
while required runtime proof is missing, a blocker remains, docs contradict the implementation, a
security boundary is only assumed, or a test failure was ignored.

<!-- project additions -->
<!-- /project additions -->
