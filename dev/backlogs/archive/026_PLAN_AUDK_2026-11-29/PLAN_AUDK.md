# PLAN AUDK - the readiness result by kind, product decisions before the audit, two findings that are notes (release 0.3.26)
Tickets: 1 - one release: the three parts, the pointer fix, the migration, the manifest entry and the bump ship as one piece with one code commit (D-01)

## Goal

One PromptAndPray release, 0.3.26, of the three parts of ROADMAP § AUDITRULE line (19): (1) the product decisions reach
the operator before the plan is audited - a shape of what the user sees is never offered alone, it is shown before the
planner, and what the plan decided for him is put to him before the paid pass, with the auditor's backstop (D-05); (2)
the plan-readiness result is reported by kind, never by its total - one loss word in the BLOCKER row's class cell - and a
further pass is offered only on the existing triggers, as a delta pass (D-04) run on the readiness brief's delta form
(D-09), an `asked` row is closed by the operator's answer (D-10), and the core's summary rule follows the report (D-11); (3) two readiness findings become notes - a
proof the ticket has yet to write, and a break the project's compile or type-check step reports (D-03, narrowing
`AUDR/D-03` per D-02) - plus the pointer fix of D-06, shipped with migration `0051_audit-kinds`, its manifest entry and the
version bump (D-07), as one ticket and one code commit (D-01). The approved rule texts of D-03 .. D-05 and D-09 .. D-11,
as amended by readiness rounds 1 and 2, enter the tree verbatim, after the both-ways check of D-08 (`dev/backlogs/readiness/AUDK/both-ways-check.md`).

## Scope

In:
- the payload sites of D-03 .. D-06 and D-09 .. D-11 named in AUDK-001's worklist (`templates/ORCHESTRATOR.md.tmpl`,
  `templates/doctrine/review.md.tmpl`, `templates/doctrine/plan.md.tmpl`, `templates/doctrine/ticket.md.tmpl`,
  `templates/briefs/readiness-codex.md`, `templates/briefs/planner.md`, `skills/plan/SKILL.md`, `skills/review/SKILL.md`,
  `docs/READINESS_CLASSES.md`);
- `templates/agents/reviewer.md.tmpl` - D-09's one sentence in its plan-readiness paragraph, and a fifth re-render op for
  `.claude/agents/reviewer.md` with `"ifRecorded": true` (D-07 as amended by readiness round 2);
- the release mechanics of D-07: `migrations/0051_audit-kinds/`, `migrations/index.json`, `.claude-plugin/plugin.json`;
- the COO's prose of D-01 in the same code commit: the `CHANGELOG.md` 0.3.26 block ending `Retires local rules: none`
  (D-07) and the `README.md` version line (`README.md:22`).

Out (DECISIONS § Deferred and § The three questions "what must stay"):
- `templates/CLAUDE.md.tmpl`'s "two or more options" sentence; a count line of the kinds or a script that counts them;
  the planner's "a test is an enumerated matrix" and ROADMAP § AUDITRULE line (13) - all deferred (DECISIONS § Deferred);
- § Product stage filled ahead - dropped, not deferred (DECISIONS § Deferred);
- the code pass's blocker contract whole - the proof clause `templates/doctrine/review.md.tmpl:82`,
  `templates/briefs/readiness-codex.md:52` stays; the floor; behaviour on an unwritten input stays a BLOCKER at readiness;
  the line `BLOCKERS: <n> INFO: <m>` and pass 2's `CLOSED` / `OPEN`; the ceiling `review.plan.passes` and each pass beyond
  the first on the operator's own word; the plan rows consumers have already written (DECISIONS § The three questions);
- `docs/CODEX_REVIEW_QA_RECIPE.md:232` (names the `BLOCKERS:` line, which does not change);
- a consumer's broader local rules on the deliverable (RESEARCH § 4) - not carried; the 0051 note says a local rule of its
  own on the product dialog stays its own (D-07).

## Tickets

| ref | title | implements | status | record |
|---|---|---|---|---|
| AUDK-001 | The three parts, the pointer fix, migration 0051, manifest entry and bump to 0.3.26 | D-01, D-02, D-03, D-04, D-05, D-06, D-07, D-09, D-10, D-11 | closed 2026-11-29 (`e293aa4`, self-install `0dabf42`) | `records/AUDK-001.md` |

Order and gates (one ticket, in order):

1. Landing - the COO, on the operator's approval word: the folder moves to `dev/backlogs/active/AUDK/` and is committed
   through its own commit dialog.
2. AUDK-001 starts on the operator's own word for the ticket; the Writer dispatch carries `Ticket: AUDK-001` (Gate 2
   off-plan: silent for a ticket of an active plan). Route R2 (D-01): the Writer writes every payload file.
3. At the Writer's handoff the COO writes the `CHANGELOG.md` 0.3.26 block and the `README.md:22` version line (D-01,
   D-07), then runs the ticket's VERIFY rows once, in parallel with the diff read (`dev/PROJECT_OVERRIDES.md` § Test
   policy). In the diff read the COO compares every copied text word for word with DECISIONS.md - the Acceptance markers
   prove a text is placed, not that it is whole (readiness round 1, I3).
4. One code audit on the `review.code` row: pass 1 rides the ticket's word. A pass beyond the first takes its own word.
   No QA: the ticket has no observable runtime or UI behaviour (`E2E: no`, D-01).
5. The code commit - the Writer, by explicit paths, body `Refs: AUDK-001`, no attribution lines; the operator's commit
   dialog.
6. The live-copy refresh (root `CLAUDE.md` § This repository is the plugin), then the self-install
   `/pnp:update --apply` on this repository with its embedded self-check (D-07). After the apply the COO greps each
   re-rendered file for one marker its own template adds - `.claude/aiwf-native/ORCHESTRATOR.md` `is never offered alone`,
   `.claude/aiwf-native/doctrine/review.md` `two more findings are notes`, `.claude/aiwf-native/doctrine/plan.md`
   `The result is reported by kind, never by its total`, `.claude/aiwf-native/doctrine/ticket.md`
   `whose described assertion could stay green` - a count of 0 is broken; the fifth op, the Reviewer agent, is reported
   skipped here, because this repository records no `.claude/agents/reviewer.md` (D-07). The re-rendered files and
   `.claude/aiwf-native/aiwf.config.json` go through the COO's own commit dialog. Before the tag:
   `rg -n '\x22installedPluginVersion\x22: \x220.3.26\x22|\x22lastMigrationApplied\x22: \x220051_audit-kinds\x22' .claude/aiwf-native/aiwf.config.json`
   - fewer than 2 lines is broken (PowerShell 7, `pwsh`).
7. The record `records/AUDK-001.md` with its `pnp-measure` ticket row; the docs commit dialog.
8. The tag `v0.3.26` created locally on the record commit and pushed with `main` in one push: the tag word and the push
   word, one dialog (`dev/PROJECT_OVERRIDES.md` § Hard rules, Release discipline).

D-08 (the both-ways check of D-03's and D-05's texts) ran during this planning, before the operator approved the texts; its
result is `dev/backlogs/readiness/AUDK/both-ways-check.md`, and the texts the ticket copies are DECISIONS.md as approved.

## Closing greps

(run by the COO with the Grep tool on 2026-11-29 at HEAD c722112 over `docs skills templates scripts schema hooks examples`; `migrations/` and `CHANGELOG.md` are history and exempt; hit counts as the tool printed them)
- S1 the readiness output line - `BLOCKERS: <n> INFO: <m>` - 5 hits: `skills/review/SKILL.md:333`, `templates/agents/reviewer.md.tmpl:96`, `templates/briefs/readiness-codex.md:101`, `templates/doctrine/plan.md.tmpl:106`, `templates/doctrine/review.md.tmpl:47`. The line itself stays (D-04); what moves is the class cell of the example row `templates/briefs/readiness-codex.md:98` and the sentence that defines the loss word beside it, with one pointer sentence at `templates/doctrine/review.md.tmpl:45-47` and at `skills/review/SKILL.md:332-335`; `templates/agents/reviewer.md.tmpl:96` and `templates/doctrine/plan.md.tmpl:106` stay (pointers, D-07).
- S2 the loss list's proof clause - `proof that does not test` - 2 hits: `templates/briefs/readiness-codex.md:52`, `templates/doctrine/review.md.tmpl:82` (both stay: the clause is the code pass's).
- S3 the dual's run-time note, after which D-03's text goes - `a test the change breaks is a note` - 2 hits: `templates/briefs/readiness-codex.md:67`, `templates/doctrine/review.md.tmpl:97`.
- S4 the proof-surface sentence - `cannot observe the ticket's own property` - 1 hit: `templates/doctrine/ticket.md.tmpl:119` (D-03's clause goes after "not an execution-time note;" at :120).
- S5 the pass-2 trigger - `security, tenancy, concurrency, transactions` - 2 hits: `skills/plan/SKILL.md:259`, `templates/doctrine/plan.md.tmpl:133`; plus the line-broken restatement `skills/review/SKILL.md:339-340` (grep `tenancy, concurrency` - 1 more hit at `:340`). Three short restatements stay - the two triggers still fit them: `scripts/setup/aiwf-roles.mjs:577`, `skills/roles/SKILL.md:133-134`, `templates/PROJECT_OVERRIDES.md.tmpl:180-182` (readiness round 1, I1); a fourth short restatement stays: `docs/OPERATOR_PROTOCOL.md:113-114` (readiness round 2, I1).
- S6 the approval report and the plan row - `BLOCKER counts and dispositions` - 1 hit: `skills/plan/SKILL.md:267`; `pass 1: loss named` - 1 hit: `skills/plan/SKILL.md:274`.
- S7 the wrong pointer - `under check 4` - 1 hit: `templates/doctrine/plan.md.tmpl:126`.
- S8 the planner's handoff cap - `at most ~25 lines` - 1 hit: `templates/briefs/planner.md:78` (item 6 goes after `:85`).
- S9 the out-of-scope line beside which D-05's backstop sentence goes - `design choices the decisions record` - 2 hits: `templates/briefs/readiness-codex.md:74`, `templates/doctrine/review.md.tmpl:44` (both stay).
- S10 the core's product-dialog sentence, after which D-05's core sentence goes - `dialog names the exact field` - 1 hit: `templates/ORCHESTRATOR.md.tmpl:308` (the sentence runs `:307-309`).
- S11 the release version - `0\.3\.25` over `README.md .claude-plugin migrations/index.json` - 3 hits: `.claude-plugin/plugin.json:3` (moves: the Writer), `README.md:22` (moves: the COO's prose, D-01), `migrations/index.json:51` (stays: the 0050 entry; the 0051 entry is appended after it).
- S12 the core's summary rule - `the blocker and correction counts` - 1 hit: `templates/ORCHESTRATOR.md.tmpl:345` (moves: D-11).
- S13 the planner's ROUND FILE slot - `land every row whose disposition` - 1 hit: `templates/briefs/planner.md:27` (moves: D-10).
- S14 the resume-policy bullet and the Claude host's plan-class variant - `may resume only with its compensations` - 1 hit: `skills/review/SKILL.md:470`; `The plan-class variant` - 1 hit: `skills/review/SKILL.md:524` (both gain D-09's words).
- S15 the triage sentence after which D-10's text goes - multiline grep `not\s+into a revision` (Grep tool, multiline) - 2 hits: `skills/plan/SKILL.md:249-250`, `templates/doctrine/plan.md.tmpl:115-116`.
- S16 who tells the auditor to read the whole folder - `read every file of that folder from disk` - 1 hit: `templates/agents/reviewer.md.tmpl:93` (stays; D-09's sentence is added after `:100`); `Read the complete folder against the tree` - 1 hit: `templates/doctrine/review.md.tmpl:37` (stays; D-09's sentence follows it); `reads the complete folder against the tree` - 1 hit: `templates/doctrine/plan.md.tmpl:105` (stays: it describes pass 1).
- S17 who reads the result - `relay the findings table` - 1 hit: `skills/review/SKILL.md:570` (moves: D-09); the COO's read - multiline grep `line and the\s+table rows` (Grep tool, multiline) - 1 hit: `skills/plan/SKILL.md:235-236` (moves: D-09).
- S18 the output contracts that say "nothing else" - `nothing else` over `templates/doctrine/review.md.tmpl templates/agents/reviewer.md.tmpl templates/briefs/readiness-codex.md skills/review/SKILL.md` - 4 hits: `templates/doctrine/review.md.tmpl:47` (moves: D-09), `templates/agents/reviewer.md.tmpl:96` (moves: D-09), `templates/briefs/readiness-codex.md:94` ("exactly this and nothing else" - stays; the new line of `:102` sits inside the shape it introduces), `skills/review/SKILL.md:535` (stays: the Agent tool's `model` parameter, another subject).
- Not grep sets, new text only (a symbol the plan only adds owes none): the INFO examples `templates/briefs/readiness-codex.md:81-91` gain two lines; `docs/READINESS_CLASSES.md:20` (row 1) and `:28` (row 9) gain one sentence each; `skills/plan/SKILL.md` gains one paragraph before `:140` (Step 3), one after the runnability pre-pass ending `:200` (Step 5) and one before `:257` (Step 6); `templates/doctrine/plan.md.tmpl` gains one paragraph after Pass economy (ending `:144`) and two clauses in the cycle paragraph `:72-84`.

## Measurements

| pnp-measure | plan | AUDK | planned by: COO claude-fable-5-2 - / planner claude-opus-5-5[1m] high | readiness passes 3 (pass 3 beyond the ceiling of two, on the operator's word, resumed and delta-only like pass 2) | revisions 3 (the third beyond the cap, on the operator's word, not re-audited) | pass 1: loss named 7 / no loss named 1 / rejected 0 | auditor tokens 169,754 (pass 1, cold); 232,250 cumulative after pass 2; 291,628 cumulative after pass 3 - one Codex session, as the round headers print them | research and planner agents: research audit side 99,906; research planning side 90,238; planner 119,248 (first run), then 160,685, 196,359, 217,246 as each resumed run's completion report printed (whether cumulative the reports do not say); runnability pre-pass 77,587 |

The passes by kind, as this plan's own D-04 would have the row carry them (applied by hand - the brief in force is 0.3.25's): pass 1 - data 0, access 0, migration 0, race 0, decision 2, user 5, proof 0, no loss named 1; pass 2 - new 3 (access 1, user 2), carried open 2 (user 1, one rejected and upheld at pass 3); pass 3 - new 1 (user), carried open 1 (user). After round 1 every new row was born of a revision's own additions to D-09 (`readiness/AUDK/round-3.md`).

## Roadmap entry

- Goal: every rule an auditor blocks on is seen catching real defects, is measured on a routine, and leaves or narrows when it stops paying
- Why: the red-proof casus of 2026-11-21 - on Silerax's last 17 plans, 12 of 32 code-pass blockers named no defect, only a missing red record (the arbiter session's count, not re-counted here); the rule was narrowed in 0.3.20; the order below is the arbiter's, on the operator's delegation „ти кои препоръчваш ... ПНП е писан от АИ за АИ"
