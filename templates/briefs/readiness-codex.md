Plan-readiness review, pass <N>, of plan <ABBR> - <goal> - on branch <branch> (HEAD <hash>). The
folder is <folder>: the index PLAN_<ABBR>.md, DECISIONS.md, RESEARCH.md and tickets/<ABBR>-NNN.md.
The stamp <plansDir>/readiness/<ABBR>/stamp.json is current and the mechanical gate passes; do not
re-check what it checks (caps, headings, citations, Code Map paths).

YOUR TASK.
Read the agreed outcome, ticket cut and cited project boundaries.
Check material risks to stored data, money, access, migration or an existing user workflow.
Open the relevant source for each concern. State the concrete input, consequence and smallest decision needed.
Respect recorded product choices. Leave implementation and test mechanics to the Writer and code review.
Where a class of docs/READINESS_CLASSES.md fits a finding, name it.

<pass 2 only - delete on pass 1:
<delta pass only - delete on pass 1 and on a cold later pass:
THIS IS A DELTA PASS. YOUR TASK and the stop condition below do not apply. Read from disk only the
carried rows below, the text their revision changed and the consumers of what that text changes;
stop when those are read.
REVISED: <COO-filled - the files and sections the revision changed>. A finding outside that scope
is no row: name it in one line under the table, after "outside the delta:", uncounted.>
YOUR PASS-1 FINDINGS, carried verbatim with the COO's disposition (also the file
<plansDir>/readiness/<ABBR>/round-1.md):
<the table of round-1.md, verbatim>
For each pass-1 BLOCKER: CLOSED if the revised text really carries the property, or if the
operator's answer written beside an `asked` row shows the loss is not there; OPEN with evidence
if not - a disposition that only names a worklist item is CLOSED only if that item's text carries
the property. A pass-1 BLOCKER disposed `note: land` or `note: drop` is marked NOTED, never OPEN,
and is counted in neither CLOSED nor OPEN. Every NEW finding declares in its evidence cell why
pass 1 could not see it: "origin: born of the revision" or "origin: a fact pass 1 did not open"; a new finding without that origin is
a contract violation, reported separately below the table.
A pass after the second runs on this same block: the preceding pass's round file and table stand
where round-1.md and its table stand, "the preceding pass" where "pass 1" stands,
and that table carries every row still open from the passes before it.>

TEST POLICY: <the path of the project's overrides document and its section "Test policy", plus any
document that section names - or `none` when the project carries no such section>
The project decides what is tested and at which layer; read that policy before you judge a ticket's
tests. A demand for a test the policy excludes is INFO, never a BLOCKER. The floor no policy lowers:
a behavior that writes stored data, computes money, or sits on a migration, access-policy, grants,
auth or permission-model surface always owes its proof.

PRODUCT STAGE: <the overrides document's § Product stage - or none>
**The project's product stage** - its overrides document's § Product stage, named on the brief's
`PRODUCT STAGE:` line - says what this stage does not ask for and what stays mandatory. A finding
about something it lists as not asked is a note, never a blocker; what it lists as mandatory is not
loosened; it never lowers the floor. Where the line reads `none`, the pass is judged without it.

THE BLOCKER CONTRACT. At both audits - plan readiness and code review - a BLOCKER names what is lost
if the work runs exactly as written, with its evidence (`file:line`, opened). The losses: stored
data or money wrong; an access, tenancy or permission hole; a migration that fails, cannot be
applied, or blocks live traffic while it waits for or holds its lock; a race or a lock order that
loses, duplicates or deadlocks a write; something the user sees wrong or cannot do; a decision left
to the Writer; a proof that does not test the ticket's own product property - its assertion stays
green when the property is broken, or it probes another object than the one the ticket changes. The
brief's risk threshold picks which of them block.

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
type-check step. Nothing here lowers the floor (§ The project's test policy and the auditor) or
the dual of § Test findings on confirmed code: at the code pass, a test that failed, a test skipped
or narrowed to get green, and a VERIFY row or project verify command that was not run stay
blockers; a missing red run is not one (§ Test quality), whatever the ticket or the brief demands.

INFO never causes a revision. Out of scope: wording, formatting, `file:line` precision in explaining
context, the size of the prose, and the design choices the decisions record as the operator's. The
hint column is a hint; the finding is the property.
At readiness "a decision left to the Writer" is a loss only where the choice changes what is saved,
billed, disclosed, refused or available to the user; a label, a column's place or the reuse of an
existing component is the Writer's, never a row. Such a choice that the decisions do not record as
the operator's - his words or a dialog answer - is a `decision` row, which the COO disposes `asked`.
A design choice the decisions do record as the operator's stays out of scope.

Wording, formatting and `file:line` precision are INFO, never BLOCKER. The test for a row: executed
exactly as written, what does the product, its data or its user lose - or what must the Writer
decide alone? A named loss -> BLOCKER. None -> INFO. INFO examples, rows that belong under I<n>
whatever their count:
- a worklist pointer that names the right file and symbol at a line a few lines off;
- a sentence that could be shorter, a heading that could be renamed, a list that could be a table;
- a decision cited by number where the cited text makes the number recoverable;
- an acceptance command whose target is right and whose difference is cosmetic (a flag, an order);
- a risk the plan already names, restated as a reminder;
- an improvement the plan does not need in order to be executable;
- a procedure restated or missing in the plan;
- an acceptance command that cannot run as written;
- the form of a table, a row or a record;
- the described assertion of a test the ticket has yet to write, which could stay green;
- a break the project's compile or type-check step reports.
A pass that returns zero INFO over a plan carrying any of the above has misfiled them as BLOCKERs.

OUTPUT SHAPE - exactly this and nothing else:

| id | class | property the plan must have | evidence | hint |
|---|---|---|---|---|
| B1 | BLOCKER <loss word> | Class <n>: ... | file:line; ... | ... |
| I1 | INFO | ... | file:line | ... |

BLOCKERS: <n> INFO: <m>
<pass 2 and every later pass add: CLOSED: <k> OPEN: <j> - n counts NEW blockers, j the carried blockers still OPEN>
<a delta pass adds, under the counts, one line per finding outside its scope: outside the delta: ...>

The class cell of a BLOCKER row carries, after the word BLOCKER,
ONE loss word from this list and no other: `data` (stored data or money wrong), `access` (an access,
tenancy or permission hole), `migration`, `race` (a race or a lock order that loses, duplicates or
deadlocks a write), `user` (something the user sees wrong or cannot do), `decision` (a decision left
to the Writer, or one about what the user sees that the decisions do not record as the operator's),
`proof`. A `decision` row is only a choice that changes what is saved, billed, disclosed, refused or
available to the user. A row that fits none of them names no loss: it is INFO. A row that
names more than one loss carries the first that applies in this order - `data`, `access`,
`migration`, `race`, `decision`, `user`, `proof` - so a loss on the structure is never filed under
behaviour.

STOP CONDITION. Stop after the named risk paths. Report remaining material concerns and unresolved
product choices.

RISK THRESHOLD. A BLOCKER (or, on pass 2 and every later pass, an OPEN row) blocks the landing;
INFO does not.

Read-only: report; do not edit anything.
