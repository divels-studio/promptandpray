# AUDK-001 [R2] - the three parts, the pointer fix, migration 0051, manifest entry and bump to 0.3.26

Implements: D-01, D-02, D-03, D-04, D-05, D-06, D-07, D-09, D-10, D-11.
COO: Fable - because check 3 - the diff rewrites the text of a plan-recorded decision, `AUDR/D-03` (the dual of `templates/doctrine/review.md.tmpl:95-101` and its copy `templates/briefs/readiness-codex.md:65-71`), the class of escalation trigger 1.
Escalation: trigger 1 - the ticket carries D-02, which narrows `AUDR/D-03` at readiness (a plan-recorded decision reversed in part); escalated during the planning with no second session, so to the operator, whose word and the accepted price D-02 and `dev/backlogs/readiness/AUDK/ledger.md` record - nothing is left open for the dispatch.
Branch: `main`. Depends on: the plan landed (`dev/` only). Scope guard: `HEAD <hash>` the dispatch brief names (HEAD at the dispatch, after the landing commit). `E2E: no` - because the diff is prose, a migration and a version; no observable runtime or UI behaviour (D-01).

Amended at the close (2026-11-29, correction round 1 on the code audit's five blockers; the four rule sentences approved by the operator in one dialog, each „Одобрявам (Препоръчано)"): eight sites outside W01-W43 - C1 `templates/briefs/readiness-codex.md` the delta block also sets aside YOUR TASK's "the complete plan"; C2, C3 `skills/review/SKILL.md` Step 1 and the plan-mode Scope bullet name the delta scope; C4 `templates/doctrine/plan.md.tmpl` "The pass and the blocker contract" names it too (S16's "stays" is superseded); C5 the brief's output line and RISK THRESHOLD read "pass 2 and every later pass", the skill's Output bullet names the `outside the delta:` lines; C6 the brief's carried-row rule closes a row on the operator's answer beside an `asked` row, and the migration note carries D-10's whole clause; C7 YOUR TASK's consumer question excepts a break the compile or type-check step reports; C8 `migrations/0051_audit-kinds/NOTES.md` - the Reviewer bullet and § What it leaves alone state what the engine does. The record: `records/AUDK-001.md`.

## Outcome

Every rule text D-03 .. D-05 and D-09 .. D-11 approve stands at its home, copied verbatim from `DECISIONS.md` as amended
by readiness rounds 1 and 2 (blockquote markers dropped, line breaks the Writer's, no word changed); the old sentences those texts
retire are gone (Acceptance); the pointer of D-06 is fixed; the release is cut - migration `0051_audit-kinds`, its manifest
entry, version 0.3.26 (D-07). Homes, as in `AUDR/D-03`: `review.md` § A blocker names a loss is the one home of the blocker
contract and the readiness brief carries its text because the readiness auditor is not handed `review.md`; the loss words
live in the readiness brief's output shape; the report paragraph lives in `plan.md` § Plan readiness review and `/pnp:plan`
Step 6; the delta form lives in the readiness brief; every other site points.

## Scope

Anchors at HEAD `c722112`, re-read at the guard HEAD; an anchor that no longer matches is a STOP (Stop condition).
`DEC` = `dev/backlogs/active/AUDK/DECISIONS.md` after the landing (line numbers as in the draft after readiness round 2).
"Copy" = verbatim from the DEC lines named; "pointer" / "clause" = the literal text given here. Each marker sits on ONE
line of the file (the Writer keeps it unbroken when wrapping).

| row | file:line - home | what lands | marker (count in that file) |
|---|---|---|---|
| W01 | `templates/doctrine/review.md.tmpl:97-98` - § A blocker names a loss, the suppression dual | D-03: after "it fails at the run." (`:98`), before "Nothing here lowers the floor", copy DEC:43-50 ("At readiness two more findings are notes ... no compile or type-check step.") | `two more findings are notes` (1); `A proof the ticket has yet to write` (1); `stops the Writer's first run` (1); `Neither reaches:` (1) |
| W02 | `templates/briefs/readiness-codex.md:67-68` - THE BLOCKER CONTRACT, its dual | D-03: the same copy, at the same place (after "it fails at the run.", before "Nothing here lowers the floor") | as W01, each (1) |
| W03 | `templates/briefs/readiness-codex.md:91-92` - the INFO examples | D-03 (DEC:53-55): two bullets after `:91`, before "A pass that returns zero INFO" (`:92`): "- the described assertion of a test the ticket has yet to write, which could stay green;" and "- a break the project's compile or type-check step reports." (the list's end punctuation the Writer's) | `^- the described assertion of a test the ticket has yet to write` (1); `^- a break the project's compile or type-check step reports` (1) |
| W04 | `templates/doctrine/ticket.md.tmpl:120` - § Proof-surface feasibility | D-03 (DEC:52-53): after "not an execution-time note;" the clause "a test the ticket has yet to write whose described assertion could stay green is a note there, judged at the code pass;" - the rest of `:118-121` stays | `whose described assertion could stay green` (1); `a test the ticket` unbroken, right after the `;` |
| W05 | `docs/READINESS_CLASSES.md:20` (row 1), `:28` (row 9) - the question cells | D-03 (DEC:55-58, row 9 as amended, round 1 I6): row 9 gains "For a test the ticket has yet to write this is a note at readiness, judged at the code pass; an existing test the plan relies on and a proof no in-scope surface can observe keep the class."; row 1 gains "A reader the project's compile or type-check step reports is a note." | `a proof no in-scope surface can observe keep the class` (1, row 9); `type-check step reports is a note` (1, row 1) |
| W06 | `templates/briefs/readiness-codex.md:98`, `:102-104` - OUTPUT SHAPE | D-04: the example row `:98` becomes the copy of DEC:72, `\| B1 \| BLOCKER <loss word> \| Class <n>: ... \| file:line; ... \| ... \|`; after `:102` and W41's new line, before `STOP CONDITION.` (`:104`), a paragraph: copy DEC:64-70 as amended ("The class cell of a BLOCKER row carries ... is never filed under behaviour."). The `BLOCKERS:` line `:101` and the pass-2 line `:102` stay | `\| B1 \| BLOCKER <loss word> \|` (1); `ONE loss word from this list and no other` (1); `fits none of them names no loss` (1); `names more than one loss carries the first that applies` (1); `so a loss on the structure is never filed` (1) |
| W07 | `templates/doctrine/review.md.tmpl:45-48` - § Plan readiness, the output sentence | Two edits of one sentence, in this order. First D-09 (DEC:191-194, round 3 B11): "`BLOCKERS: <n> INFO: <m>`, nothing else (pass 2 adds `CLOSED: <k> OPEN: <j>`)" becomes "`BLOCKERS: <n> INFO: <m>`, nothing else (pass 2 adds `CLOSED: <k> OPEN: <j>`; a delta pass adds, under them, the `outside the delta:` lines its brief asks for)". Then D-04, pointer: after that sentence's closing ")." the sentence "The class cell of a BLOCKER row carries one loss word, listed in the shipped readiness brief's output shape." | `carries one loss word` (1); ``adds, under them, the `outside the delta:` lines its brief asks for`` (1); `BLOCKERS: <n> INFO: <m>` (1, unchanged) |
| W08 | `templates/doctrine/plan.md.tmpl:133` - **Pass economy** | D-04 (DEC:91-92): "or the COO names a risk - security, tenancy, concurrency, transactions - after a substantive revision" becomes "or the COO names a risk - security, tenancy, concurrency, transactions: the `data`, `access`, `migration` and `race` rows - after a substantive revision" | ``transactions: the `data`, `access`, `migration` and `race` rows`` (1) |
| W09 | `templates/doctrine/plan.md.tmpl:144-146` - after **Pass economy** (ends `:144`), before **The session rule.** (`:146`) | D-04: a new paragraph, copy DEC:77-87 as amended ("**The result is reported by kind, never by its total.** ... is cold by its own rule.") | `**The result is reported by kind, never by its total.**` (1); `about how the thing is built` (1); `readiness brief's delta form, resumed where the host resumes` (1); `never a second cold read of the whole` (1); `the cost gate is his` (1) |
| W10 | `skills/plan/SKILL.md:255-257` - Step 6, after **Revision.** (ends `:255`), before **Pass 2** (`:257`) | D-04: the same copy as W09 | as W09, each (1) |
| W11 | `skills/plan/SKILL.md:259` - **Pass 2** | D-04: "or the COO names a risk (security, tenancy, concurrency, transactions) after a substantive revision" becomes the W08 text | as W08 (1) |
| W12 | `skills/plan/SKILL.md:267` - **Approval.** | D-04 (DEC:94-95): "the passes run with their BLOCKER counts and dispositions" becomes "the passes run, each with its BLOCKER rows by kind and their dispositions" | `each with its BLOCKER rows by kind` (1) |
| W13 | `skills/plan/SKILL.md:274` - the plan row | D-04 (DEC:96): the cell `pass 1: loss named <n> / no loss named <n> / rejected <n>` becomes `pass 1: loss named <n> (data <n>, access <n>, migration <n>, race <n>, user <n>, decision <n>, proof <n>) / no loss named <n> / rejected <n>`; the row stays one line; `:276-277` stay | `loss named <n> (data <n>, access <n>, migration <n>, race <n>, user <n>, decision <n>, proof <n>)` (1) |
| W14 | `skills/review/SKILL.md:332-335` - plan-readiness mode, **Output.** | D-04 (DEC:97-99), pointer: "carried whole by the readiness brief; INFO never causes a revision." becomes "carried whole by the readiness brief; its class cell carries one loss word of that brief's OUTPUT SHAPE; INFO never causes a revision. The COO reports the result by kind, never by its total (`plan.md` § Plan readiness review)." | `carries one loss word` (1); `reports the result by kind` (1) |
| W15 | `skills/review/SKILL.md:339-340` - **One invocation = ONE pass** | D-04: "or the COO names a risk (security, / tenancy, concurrency, transactions) after a substantive revision" (line-broken) becomes the W08 text | as W08 (1) |
| W16 | `templates/ORCHESTRATOR.md.tmpl:309` - § The operator does not arbitrate engineering decisions | D-05: after "...takes the strict reading of the existing rule." (`:309`), before "One class always stops:", copy DEC:106-108 ("A shape of what the user sees ... names the one it set aside and why.") | `A shape of what the user sees` (1); `is never offered alone` (1); `when the COO sees no second shape worth building` (1) |
| W17 | `skills/plan/SKILL.md:139-140` - Step 3, before "When the section reads `None.`, go on." (`:140`) | D-05: a new paragraph, copy DEC:113-118 ("**What the user sees - before the planner.** ... is cited, not asked again.") | `**What the user sees - before the planner.**` (1); `a shape the operator already set in his own words` (1) |
| W18 | `skills/plan/SKILL.md:200-202` - Step 5, after **Runnability pre-pass.** (ends `:200`), before `## Step 6` (`:202`) | D-05: a new paragraph, copy DEC:123-129 as amended by rounds 1 and 2 ("**What the plan decided for the operator - before the paid pass.** ... nothing is asked.") | `**What the plan decided for the operator - before the paid pass.**` (1); `among its questions (its handoff, items 4 and 6)` (1); `a new one where the question` (1); `live planner, and the folder is stamped again` (1); `the agreed thing is built is never on the list` (1); `says so in one line and nothing is asked` (1) |
| W19 | `templates/doctrine/plan.md.tmpl:76`, `:82-83` - **The cycle.** | D-05, two clauses: after "an unknown is never written down as an assumption" (`:76`) insert " -> where the plan changes what the user sees, its shape shown to the operator with an alternative and its cost, before the planner (`/pnp:plan` Step 3)"; "-> the mechanical gate -> ONE readiness pass" (`:82-83`) becomes "-> the mechanical gate -> every decision about what the user sees that carries no operator word put to him (`/pnp:plan` Step 5) -> ONE readiness pass" | `its shape shown to the operator` (1); `carries no operator word put to him` (1) |
| W20 | `templates/briefs/planner.md:78`, `:85` - HANDOFF | D-05 (DEC:134-138, item 6 as amended): "at most ~25 lines" becomes "at most ~30 lines"; after item 5 (`:85`) item 6, copy DEC:136-138 ("6. What the user sees: every choice in a ticket, and every question of item 4, ... `none` when there is none.") | `at most ~30 lines` (1); `^6\. What the user sees: every choice in a ticket, and every question of item 4` (1) |
| W21 | `templates/briefs/readiness-codex.md:73-75` - after the out-of-scope paragraph (ends `:75`, "the finding is the property."), before `:77` | D-05: copy DEC:142-144 ("At readiness "a decision left to the Writer" includes ... stays out of scope.") as the paragraph's last sentences; `:73-75` stay | `At readiness "a decision left to the Writer" includes` (1); `which the COO disposes` (1) |
| W22 | `templates/doctrine/review.md.tmpl:43-45` - § Plan readiness, after "the hint is a hint, never the finding." (`:45`), before "The output is one findings table" | D-05: the same copy as W21 | as W21, each (1) |
| W23 | `templates/doctrine/plan.md.tmpl:125-126` - Triage, the cut question | D-06 (DEC:147-149): "(`docs/READINESS_CLASSES.md` class 16, under check 4 below)" becomes "(`docs/READINESS_CLASSES.md` class 16)" | `under check 4` (0) |
| W24 | `migrations/0051_audit-kinds/ops.json`, `migrations/0051_audit-kinds/NOTES.md` - new, on the shape of `migrations/0050_audit-loss/` | D-07 (DEC:150-160, as amended by round 2): `"migration": "0051_audit-kinds"`, `"targetPluginVersion": "0.3.26"`; five `rerender-managed-region` ops, `"region": null`: `.claude/aiwf-native/ORCHESTRATOR.md` from `templates/ORCHESTRATOR.md.tmpl` (the shape of `migrations/0033_doctrine-stages/ops.json:10`), then `doctrine/review.md`, `plan.md`, `ticket.md` (the shape of `migrations/0050_audit-loss/ops.json:5-7`), then `.claude/agents/reviewer.md` from `templates/agents/reviewer.md.tmpl` with `"ifRecorded": true` (the exact shape of `migrations/0050_audit-loss/ops.json:8`); one `note`, id `audit-kinds-0-3-26`, whose text names, one sentence each, the three parts, the delta form of the readiness brief (D-09), an `asked` row answered by the operator (D-10), the core's summary rule by kind (D-11) and the pointer fix, names the four re-rendered files (each additions block carried) and the Reviewer agent where one was rendered, says a Claude-hosted Reviewer whose `.claude/agents/reviewer.md` the update did not re-render is re-rendered by a `/pnp:roles --set` or `--reset` run, says a plan row already written keeps its 0.3.25 cells, and says a local rule of the project's own on the product dialog stays its own and is never rewritten; `docRefs`: `CHANGELOG.md`, `skills/plan/SKILL.md`, `skills/review/SKILL.md`, `templates/briefs/readiness-codex.md`, `templates/briefs/planner.md`, `docs/READINESS_CLASSES.md`. `NOTES.md` on the sections of `migrations/0050_audit-loss/NOTES.md` (What changes / What this migration does / What it leaves alone / Superseded local rules - none) | ops: 5 `rerender-managed-region` (1 with `ifRecorded`), 1 `note` |
| W25 | `migrations/index.json:51` | D-07: a last entry `{ "id": "0051_audit-kinds", "targetPluginVersion": "0.3.26" }` after `:51` (comma on `:51`) | `0051_audit-kinds` (1) |
| W26 | `.claude-plugin/plugin.json:3` | D-07: `"version": "0.3.26"` | `"version": "0.3.26"` (1) |
| W27 | `templates/briefs/readiness-codex.md:23-24` - the later-pass block | D-09: as its first lines, after the opening line `<pass 2 only - delete on pass 1:` (`:23`), before `YOUR PASS-1 FINDINGS` (`:24`), copy DEC:169-173 as amended by round 2 ("<delta pass only - delete on pass 1 and on a cold later pass: ... uncounted.>"); the rest of `:23-32` stays | `<delta pass only - delete on pass 1 and on a cold later pass:` (1); `THIS IS A DELTA PASS.` (1); `REVISED: <COO-filled - the files and sections the revision changed>` (1); `is no row: name it in one line under the table` (1) |
| W28 | `skills/plan/SKILL.md:257-263` - Step 6, **Pass 2** | D-09 (DEC:175-176): at the end of the paragraph, after "...and its compensations (`/pnp:review` Step 3)." (`:263`), the sentence "A pass the COO offers uses the brief's delta form; a pass the operator asks for cold, and a restarted count, use the whole-plan form." | `A pass the COO offers uses the brief's delta form` (1) |
| W29 | `skills/review/SKILL.md:470-473` - Step 3, the resume-policy bullet | D-09 (DEC:176-177): the bullet "**A readiness pass after the first may resume only with its compensations, and only on the operator's word** - ... and an independent search for consumers." gains, at its end before the full stop, "; its brief is the delta form of the readiness brief" | `its brief is the delta form of the readiness brief` (1) |
| W30 | `skills/review/SKILL.md:524-528` - Step 3, claude branch, **The plan-class variant.** | D-09 (DEC:178-179): at the end of the paragraph, after "...its stamp is stale." (`:528`), the sentence "A delta pass on this host is a fresh `reviewer` dispatch with the brief's delta form: a Claude reviewer has no session to resume, and the delta is the brief's scope, not a session's memory." | `A delta pass on this host is a fresh` (1); `not a session's memory` (1) |
| W31 | `templates/doctrine/plan.md.tmpl:115-116` - **Triage and the round file** | D-10: after "A finding that disputes a recorded decision goes to the operator, not into a revision." (line-broken at `:115-116`), before "The planner writes the fix.", copy DEC:209-211 as amended by round 2 ("An `asked` row is answered by the operator: ... the answer shows it is not there.") | `` An `asked` row is answered by the operator`` (1); `goes to the live planner with the revision, before the approval` (1); `The answer settles the choice` (1); `stays the row's until the revised plan removes it` (1) |
| W32 | `skills/plan/SKILL.md:248-250` - Step 6, **Triage.** | D-10: after "...it goes to the operator in plain words, not into a revision." (line-broken at `:249-250`), the same copy as W31 | as W31, each (1) |
| W33 | `templates/briefs/planner.md:26-28` - the ROUND FILE slot | D-10 (DEC:215-216): the slot's "fix every row whose disposition is `fixed`, and land every row whose disposition is `note: land`; touch nothing else" becomes "fix every row whose disposition is `fixed`, land every row whose disposition is `note: land`, and apply the answer written beside every `asked` row; touch nothing else"; its opening "<on a revision or a notes-only handoff: ROUND FILE: <plansDir>/readiness/<ABBR>/round-<N>.md - " stays | `` and apply the answer written beside every `asked` row`` (1); `a notes-only handoff` (1) |
| W34 | `templates/ORCHESTRATOR.md.tmpl:344-345` - § How the COO speaks to the operator, rule 6 | D-11 (DEC:217-219): "the audits passed, the blocker and correction counts, the gates left" becomes "the audits passed, the readiness rows by kind (`plan.md` § Plan readiness review) and the correction counts, the gates left" | `readiness rows by kind` (1); `the blocker and correction counts` (0) |
| W35 | `templates/doctrine/review.md.tmpl:37-39` - § Plan readiness | D-09 (DEC:180-183): after "Read the complete folder against the tree and check only the six readiness checks of that section - the classes of `docs/READINESS_CLASSES.md` (class 15: for every write, the lock and what runs beside it)." (`:37-39`), the sentence "On a delta pass the scope is the brief's delta form - the carried rows, the revised text it lists and their consumers - not the complete folder." | `the scope is the brief's delta form` (1) |
| W36 | `templates/agents/reviewer.md.tmpl:92-100` - `## Plan-readiness mode` | D-09 (DEC:183-185): at the end of the paragraph, after "...why pass 1 could not see it (`review.md` § Fail aggregation (both roles))." (`:100`), the sentence "When the brief carries its delta form (`THIS IS A DELTA PASS`), that form is your scope: read the carried rows, the revised text it lists and their consumers, not every file of the folder." | `When the brief carries its delta form` (1); `that form is your scope` (1) |
| W37 | `skills/plan/SKILL.md:235-236` - Step 6, the read of the `-o` file | D-09 (DEC:185-187): "read THAT file with Grep - the `^BLOCKERS:` line and the table rows - never whole" (line-broken at `:235-236`) becomes "read THAT file with Grep - the `^BLOCKERS:` line, the table rows and, on a delta pass, every `outside the delta:` line - never whole" | ``table rows and, on a delta pass, every `outside the delta:` line`` (1) |
| W38 | `skills/plan/SKILL.md:248-250` - Step 6, **Triage.**, the paragraph's end | D-09 (DEC:187-188, its ending as amended at DEC:202-204, round 3 I3): after W32's copy, at the end of the paragraph, the sentence "An `outside the delta:` line is written under the round file's table, uncounted, and settled like an out-of-scope finding (`ORCHESTRATOR.md` § Out-of-scope failures found during work), its destination asked with the approval report." | `line is written under the round file's table, uncounted` (1); `its destination asked with the approval report` (1) |
| W39 | `skills/review/SKILL.md:569-570` - Step 4 | D-09 (DEC:188-190): "(for a **plan-readiness** pass, relay the findings table and its `BLOCKERS:` line instead)" becomes "(for a **plan-readiness** pass, relay the findings table, its `BLOCKERS:` line and any `outside the delta:` line instead)" | ``its `BLOCKERS:` line and any `outside the delta:` line`` (1); `relay the findings table and its` (0) |
| W40 | `templates/agents/reviewer.md.tmpl:96` - `## Plan-readiness mode`, the output sentence | D-09 (DEC:194-196, round 3 B11): "`BLOCKERS: <n> INFO: <m>`, nothing else - the contract is ..." becomes "`BLOCKERS: <n> INFO: <m>`, nothing else but, on a delta pass, the `outside the delta:` lines its brief asks for - the contract is ..."; W36's sentence at `:100` is the other edit of this paragraph | `nothing else but, on a delta pass, the` (1); `BLOCKERS: <n> INFO: <m>` (1, unchanged) |
| W41 | `templates/briefs/readiness-codex.md:102` - OUTPUT SHAPE | D-09 (DEC:196-197, round 3 B11): right after the line "<pass 2 adds: CLOSED: <k> OPEN: <j> - n counts NEW blockers, j the pass-1 blockers still OPEN>" (`:102`), a new line "<a delta pass adds, under the counts, one line per finding outside its scope: outside the delta: ...>"; W06's paragraph follows it, before `STOP CONDITION.` | `^<a delta pass adds, under the counts, one line per finding outside its scope:` (1) |
| W42 | `templates/briefs/readiness-codex.md:23-32` - the later-pass block, its end | D-09 (DEC:198-200, round 3 B12): as the block's last line before its closing bracket (`:32`, "... reported separately below the table.>"), the sentence "A pass after the second runs on this same block: the preceding pass's round file and table stand where round-1.md and its table stand, "the preceding pass" where "pass 1" stands, and that table carries every row still open from the passes before it." - the closing `>` moves to its end | `the second runs on this same block` (1); `and that table carries every row still open from the passes before it` (1) |
| W43 | `skills/plan/SKILL.md:257-263` - Step 6, **Pass 2**, after W28's sentence | D-09 (DEC:201-202, round 3 B12): the sentence "A pass beyond the second, on the operator's own word, fills the same block from the preceding round file - it carries every row still open - and the REVISED slot from the current revision." | `A pass beyond the second, on the operator's own word, fills the same block` (1); `and the REVISED slot from the current revision` (1) |

Not the Writer's (D-01, D-07): the `CHANGELOG.md` 0.3.26 block (ending `Retires local rules: none`) and `README.md:22`, the
COO's prose, written at the handoff into the same code commit.

## Acceptance

Host: PowerShell 7 (`pwsh`), from the repository root, at the handoff (working tree against the guard). The first line
binds the guard: `$guard = '<the dispatch HEAD hash>'`. A pattern is single-quoted; a double quote inside an rg pattern is
written `\x22`, an apostrophe `.`. The output after the dash means broken. A count is lines, per file. The markers prove a
text is placed, not that it is whole: the word-for-word comparison with DEC is the COO's at the handoff (index step 3).

- `git status --porcelain` - a path outside `dev/` other than the Code Map's files (the new folder shows as one
  `?? migrations/0051_audit-kinds/` line), `CHANGELOG.md` and `README.md`; any path under `.claude/` is broken.
- `git status --porcelain --untracked-files=all -- migrations` - a new file other than
  `migrations/0051_audit-kinds/ops.json` and `migrations/0051_audit-kinds/NOTES.md`.
- `git diff --name-only $guard -- templates/CLAUDE.md.tmpl docs/CODEX_REVIEW_QA_RECIPE.md` - any line.
- Provenance: `git grep -nP "[\x{0400}-\x{04FF}]" -- docs skills templates scripts schema hooks migrations examples README.md` - any line;
  `rg -n '\p{Cyrillic}' migrations/0051_audit-kinds` - any line (the two files are untracked at the handoff).
- D-03 (W01, W02): `foreach ($m in 'two more findings are notes','A proof the ticket has yet to write','stops the Writer.s first run','Neither reaches:') { rg -c $m templates/doctrine/review.md.tmpl templates/briefs/readiness-codex.md }`
  - a count other than 1, or a file missing from a marker's output;
  `rg -U -c 'fails at the run\.\s+At readiness two more findings are notes' templates/doctrine/review.md.tmpl templates/briefs/readiness-codex.md` - not 1 per file.
- D-03 (W03-W05): `rg -c '^- the described assertion of a test the ticket has yet to write|^- a break the project.s compile or type-check step reports' templates/briefs/readiness-codex.md` - not 2;
  `rg -U -c 'execution-time note;\s+a test the ticket' templates/doctrine/ticket.md.tmpl` - not 1;
  `rg -c 'whose described assertion could stay green' templates/doctrine/ticket.md.tmpl` - not 1;
  `rg -c '^\| 9 \|.*an existing test the plan relies on and a proof no in-scope surface can observe keep the class\.' docs/READINESS_CLASSES.md` - not 1;
  `rg -c '^\| 1 \|.*A reader the project.s compile or type-check step reports is a note\.' docs/READINESS_CLASSES.md` - not 1.
- D-03, what stays: `rg -n 'proof that does not test' docs skills templates` - not exactly the 2 hits of S2
  (`templates/briefs/readiness-codex.md`, `templates/doctrine/review.md.tmpl`).
- D-04 (W06, W07, W14): `rg -c '\| B1 \| BLOCKER <loss word> \|' templates/briefs/readiness-codex.md` - not 1;
  `rg -n '\| B1 \| BLOCKER \|' templates` - any hit;
  `foreach ($m in 'ONE loss word from this list and no other','fits none of them names no loss','names more than one loss carries the first that applies','so a loss on the structure is never filed') { rg -c $m templates/briefs/readiness-codex.md }` - not 1;
  `rg -c 'carries one loss word' templates/doctrine/review.md.tmpl skills/review/SKILL.md` - not 1 per file;
  `rg -c 'reports the result by kind' skills/review/SKILL.md` - not 1;
  `rg -n 'BLOCKERS: <n> INFO: <m>' docs skills templates` - not exactly the 5 hits of S1.
- D-04 (W09, W10): `foreach ($m in '\*\*The result is reported by kind, never by its total\.\*\*','about how the thing is built','readiness brief.s delta form, resumed where the host resumes','never a second cold read of the whole','the cost gate is his') { rg -c $m templates/doctrine/plan.md.tmpl skills/plan/SKILL.md }`
  - a count other than 1, or a file missing;
  `rg -n '^\*\*(Pass economy|The result is reported by kind|The session rule)' templates/doctrine/plan.md.tmpl` - not three lines in this order;
  `rg -n '^\*\*(Revision|The result is reported by kind|Pass 2)' skills/plan/SKILL.md` - not three lines in this order.
- D-04 (W08, W11, W15): `rg -c 'transactions: the .data., .access., .migration. and .race. rows' templates/doctrine/plan.md.tmpl skills/plan/SKILL.md skills/review/SKILL.md`
  - not 1 per file; `rg -n 'concurrency, transactions\)|concurrency, transactions - after' docs skills templates` - any hit.
- D-04 (W12, W13): `rg -n 'BLOCKER counts and dispositions|pass 1: loss named <n> /' docs skills templates` - any hit;
  `rg -c 'each with its BLOCKER rows by kind' skills/plan/SKILL.md` - not 1;
  `rg -c 'loss named <n> \(data <n>, access <n>, migration <n>, race <n>, user <n>, decision <n>, proof <n>\) / no loss named <n> / rejected <n>' skills/plan/SKILL.md` - not 1.
- D-05 (W16): `foreach ($m in 'is never offered alone','when the COO sees no second shape worth building') { rg -c $m templates/ORCHESTRATOR.md.tmpl }` - not 1;
  `rg -U -c 'strict reading of the existing rule\.\s+A shape of what the user sees' templates/ORCHESTRATOR.md.tmpl` - not 1.
- D-05 (W17, W18): `foreach ($m in '\*\*What the user sees - before the planner\.\*\*','a shape the operator already set in his own words','\*\*What the plan decided for the operator - before the paid pass\.\*\*','among its questions \(its handoff, items 4 and 6\)','a new one where the question','live planner, and the folder is stamped again','the agreed thing is built is never on the list','says so in one line and nothing is asked') { rg -c $m skills/plan/SKILL.md }`
  - not 1;
  `rg -n '^\*\*What the user sees - before the planner|^When the section reads .None\.., go on|^## Step 4' skills/plan/SKILL.md` - not three lines in this order;
  `rg -n '^\*\*Runnability pre-pass|^\*\*What the plan decided for the operator|^## Step 6' skills/plan/SKILL.md` - not three lines in this order.
- D-05 (W19, W20): `foreach ($m in 'its shape shown to the operator','carries no operator word put to him') { rg -c $m templates/doctrine/plan.md.tmpl }` - not 1;
  `rg -c 'at most ~30 lines' templates/briefs/planner.md` - not 1; `rg -n 'at most ~25 lines' docs skills templates` - any hit;
  `rg -n '^5\. Bytes per ticket file|^6\. What the user sees: every choice in a ticket, and every question of item 4' templates/briefs/planner.md` - not two lines in this order.
- D-05 (W21, W22): `foreach ($m in 'At readiness .a decision left to the Writer. includes','which the COO disposes') { rg -c $m templates/briefs/readiness-codex.md templates/doctrine/review.md.tmpl }`
  - a count other than 1, or a file missing;
  `rg -n 'design choices the decisions record' docs skills templates` - not exactly the 2 hits of S9.
- D-06 (W23): `rg -n 'under check 4' docs skills templates` - any hit;
  `rg -c 'READINESS_CLASSES\.md. class 16\)' templates/doctrine/plan.md.tmpl` - not 1.
- D-09 (W27-W30, W35-W39): `foreach ($m in '<delta pass only - delete on pass 1 and on a cold later pass:','THIS IS A DELTA PASS\.','REVISED: <COO-filled - the files and sections the revision changed>','is no row: name it in one line under the table') { rg -c $m templates/briefs/readiness-codex.md }` - not 1;
  `rg -c 'the scope is the brief.s delta form' templates/doctrine/review.md.tmpl` - not 1;
  `foreach ($m in 'When the brief carries its delta form','that form is your scope') { rg -c $m templates/agents/reviewer.md.tmpl }` - not 1;
  `foreach ($m in 'table rows and, on a delta pass, every .outside the delta:. line','line is written under the round file.s table, uncounted') { rg -c $m skills/plan/SKILL.md }` - not 1;
  `rg -c 'its .BLOCKERS:. line and any .outside the delta:. line' skills/review/SKILL.md` - not 1;
  `rg -n 'relay the findings table and its' skills` - any hit;
  `rg -U -c '<pass 2 only - delete on pass 1:\s+<delta pass only' templates/briefs/readiness-codex.md` - not 1;
  `rg -c 'A pass the COO offers uses the brief.s delta form' skills/plan/SKILL.md` - not 1;
  `foreach ($m in 'its brief is the delta form of the readiness brief','A delta pass on this host is a fresh','not a session.s memory') { rg -c $m skills/review/SKILL.md }` - not 1.
- D-09, round 3 (W07, W38, W40-W43): `rg -c 'adds, under them, the .outside the delta:. lines its brief asks for' templates/doctrine/review.md.tmpl` - not 1;
  `rg -c 'nothing else but, on a delta pass, the' templates/agents/reviewer.md.tmpl` - not 1;
  `rg -n 'nothing else - the contract is' templates/agents/reviewer.md.tmpl` - any hit;
  `rg -U -c 'still OPEN>\s+<a delta pass adds, under the counts, one line per finding outside its scope:' templates/briefs/readiness-codex.md` - not 1;
  `foreach ($m in 'the second runs on this same block','and that table carries every row still open from the passes before it') { rg -c $m templates/briefs/readiness-codex.md }` - not 1;
  `rg -U -c 'passes before it\.>\s+TEST POLICY:' templates/briefs/readiness-codex.md` - not 1;
  `foreach ($m in 'A pass beyond the second, on the operator.s own word, fills the same block','and the REVISED slot from the current revision','its destination asked with the approval report') { rg -c $m skills/plan/SKILL.md }` - not 1.
- D-10 (W31-W33): `foreach ($m in 'An .asked. row is answered by the operator','goes to the live planner with the revision, before the approval','The answer settles the choice','stays the row.s until the revised plan removes it') { rg -c $m templates/doctrine/plan.md.tmpl skills/plan/SKILL.md }`
  - a count other than 1, or a file missing;
  `rg -c 'and apply the answer written beside every .asked. row' templates/briefs/planner.md` - not 1;
  `rg -n ', and land every row whose disposition' docs skills templates` - any hit;
  `rg -c 'a notes-only handoff' templates/briefs/planner.md` - not 1.
- D-11 (W34): `rg -c 'readiness rows by kind' templates/ORCHESTRATOR.md.tmpl` - not 1;
  `rg -n 'the blocker and correction counts' docs skills templates` - any hit.
- D-07 (W24-W26): `rg -c 'rerender-managed-region' migrations/0051_audit-kinds/ops.json` - not 5;
  `rg -c '\x22op\x22: \x22note\x22' migrations/0051_audit-kinds/ops.json` - not 1;
  `rg -c '\x22id\x22: \x22audit-kinds-0-3-26\x22' migrations/0051_audit-kinds/ops.json` - not 1;
  `rg -c '\x22targetPluginVersion\x22: \x220.3.26\x22' migrations/0051_audit-kinds/ops.json` - not 1;
  `rg -c 'ORCHESTRATOR\.md\x22, \x22region\x22: null, \x22template\x22: \x22templates/ORCHESTRATOR\.md\.tmpl' migrations/0051_audit-kinds/ops.json` - not 1;
  `foreach ($s in 'review','plan','ticket') { rg -c "doctrine/$s\.md\x22, \x22region\x22: null, \x22template\x22: \x22templates/doctrine/$s\.md\.tmpl" migrations/0051_audit-kinds/ops.json }` - not 1 each;
  `rg -c '\x22file\x22: \x22\.claude/agents/reviewer\.md\x22' migrations/0051_audit-kinds/ops.json` - not 1;
  `rg -c '\x22file\x22: \x22\.claude/agents/reviewer\.md\x22, \x22region\x22: null, \x22template\x22: \x22templates/agents/reviewer\.md\.tmpl\x22, \x22ifRecorded\x22: true' migrations/0051_audit-kinds/ops.json` - not 1 (the key order of `migrations/0050_audit-loss/ops.json:8`);
  `rg -c 'pnp:roles' migrations/0051_audit-kinds/ops.json` - not 1;
  `rg -n '0051_audit-kinds' migrations/index.json` - not on the entry before the closing `]`;
  `rg -c '\x22version\x22: \x220.3.26\x22' .claude-plugin/plugin.json` - not 1.

No test is added and no reset is needed: the diff is prose, a migration and a bump, and no suite asserts this wording
(RESEARCH § 3). The migration is proven by the VERIFY rows below; a red-then-green proof is owed only as `review.md`
§ Test quality says.

## Risk threshold

Block on: an approved text of D-03 .. D-05 or D-09 .. D-11 reworded, cut or missing at a named site; an old sentence left
beside its replacement so two rules contradict (the old trigger, the old approval sentence, the old pass-1 cell, "under
check 4", "~25 lines", the old ROUND FILE slot, the core's "blocker and correction counts"); a site changed outside the
worklist; the code pass's proof clause or the `BLOCKERS:` line moved; a migration op, the manifest entry or the version
that does not match D-07, or a re-render op for the Reviewer agent without `ifRecorded`; a Cyrillic character in the payload. Note only: line
wrapping, the wording of the pointer sentences and clauses given here (W07, W14, W19), the end punctuation of a list.

## Stop condition

Stop when W01 .. W43 stand and every Acceptance line is clean. STOP and ask the COO, before writing that row, when an
anchor does not match at the guard HEAD, when a text cannot be placed without rewording an approved one, or when a site
outside the worklist carries a sentence that would contradict the new text (another restatement of the pass-2 trigger, of
the approval report, of the loss list or of the readiness summary).

## Verify

Which rows this diff owes, once, and how: `dev/PROJECT_OVERRIDES.md` § Test policy ("VERIFY is proportional to the
change" - the update engine / migrations row) and `dev/VERIFY_RUNBOOK.md`; the COO runs them at the handoff, in parallel
with the diff read. Rows by their names in `verify.commands`: `validate-payload`, `update-suite`, `selfcheck`; beside them
the one render dry-run on a scratch copy that the same section owes for a template change (`dev/PROJECT_OVERRIDES.md:158`).
After the commit: the self-install `/pnp:update --apply` with its embedded self-check (D-07). The Writer runs none of them.

## Code Map

| path | role |
|---|---|
| `templates/ORCHESTRATOR.md.tmpl` | W16, W34: a shape of what the user sees is never offered alone; rule 6 reports the readiness rows by kind |
| `templates/doctrine/review.md.tmpl` | W01, W07, W22, W35: the two notes in the dual, the loss-word pointer, the auditor's backstop, the delta scope |
| `templates/agents/reviewer.md.tmpl` | W36, W40: the Claude-hosted Reviewer takes the delta form as its scope and returns its `outside the delta:` lines |
| `templates/doctrine/plan.md.tmpl` | W08, W09, W19, W23, W31: the pass-2 trigger, the report paragraph, the two cycle clauses, the class-16 pointer, an `asked` row closed by the answer |
| `templates/doctrine/ticket.md.tmpl` | W04: a test yet to write is a note at readiness |
| `templates/briefs/readiness-codex.md` | W02, W03, W06, W21, W27, W41, W42: the carried dual, two INFO examples, the loss words and their order, the backstop, the delta form, the `outside the delta:` output line, the block for a pass after the second |
| `templates/briefs/planner.md` | W20, W33: the handoff cap and item 6; the ROUND FILE slot applies `asked` answers |
| `skills/plan/SKILL.md` | W10-W13, W17, W18, W28, W32, W37, W38, W43: a pass beyond the second filled from the preceding round file; the report paragraph, the trigger, the approval report, the plan row, the two dialogs, the delta form of an offered pass, an `asked` row answered, the `outside the delta:` lines read and recorded |
| `skills/review/SKILL.md` | W14, W15, W29, W30, W39: the loss-word and report pointers, the trigger, the delta form at resume and on the Claude host, the `outside the delta:` line relayed |
| `docs/READINESS_CLASSES.md` | W05: rows 1 and 9 |
| `migrations` | W24-W25: `0051_audit-kinds/` and its manifest entry |
| `.claude-plugin/plugin.json` | W26: the version 0.3.26 |
