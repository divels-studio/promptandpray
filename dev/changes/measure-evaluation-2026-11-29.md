# The pnp-measure evaluation after the Silerax phases on 0.3.25 - the PnP mission session, 2026-11-29

ROADMAP § AUDITRULE line (15): the evaluation the operator ordered on 2026-11-23 ("имам 4 фази да планирам и изпълнявам и след
тях да се направи нова оценка", `opus-experiment-2026-11-23.md` § 9 part 4). Its occasion, the operator's message of 2026-11-29:
"четирите фази минаха + допълнително два плана, блокерите бият световни рекорди, повечето планове умишлено ги планувах с Опус".

Read-only on Silerax (`D:\Stratex`). NOTHING here is a decision: §§ 1-5 are counts and what they show, § 6 is the session's
reading, § 7 the candidates - none discussed with the operator, none decided. A change to the audit's rules is a new plan on
his word.

## 0. Sources and method

- Two scan agents (sonnet, read-only) collected the rows and the round tables; their hand-backs are kept whole beside this
  file: `measure-evaluation-2026-11-29-rows.md` (the 24 `pnp-measure` rows, the 18 ticket records' blockers, events and "plan
  wrong at execution" sentences, the Silerax ledger rows since 2026-11-24, the local rules added since the update) and
  `measure-evaluation-2026-11-29-readiness.md` (the 14 readiness rounds of the six plans, one table row per blocker with the
  auditor's loss sentence quoted, the plans' ledgers).
- Checked by this session against the Silerax tree: every `pnp-measure` row's leading cells (one Grep over
  `D:\Stratex\dev\backlogs`, 6 plan rows + 18 ticket rows), every round file's `BLOCKERS:` line (one Grep over
  `readiness/{PRCCB,PRCCC,PRCCD,PRCCE,QTYU,PRCR,PRCCAA,PRCA,PRCI}/round-?.md`), and the PRCCD-003 record read whole.
- NOT re-checked by this session, relayed from the agents' files: the "plan wrong at execution" figures (the last cell of
  the ticket rows) and their sentences; the per-blocker loss quotes; the agent's literal count of rows with no loss sentence.
- The kinds in § 2 and § 4 (a proof that could stay green; rejected or not built; cheap or costly) are this session's
  classification over the agents' tables, by reading - a count by hand, not a measurement.
- The "before" figures are the recorded ones: PRCCA 11 = 4 real / 4 procedure / 2 form / 1 rejected and PRCCAA 13 = 5 / 3 / 5 /
  0 (ROADMAP § AUDITRULE line (10), the arbiter's classification); the code pass's 12 record-only blockers of 32 (line (1)'s
  casus, the arbiter's count of 2026-11-21) - not re-counted. `readiness/PRCCA/` no longer exists in Silerax; PRCCAA's round 1
  reads 13 blockers there (the agent's quote of `round-1.md:3`).
- Silerax took 0.3.25 at `3fb6e55a4`, 2026-11-24 12:19. PRCCB's planning straddles it (its own note: the decisions under
  0.3.24, the planner and the three passes under 0.3.25) - not a clean measurement.

## 1. What was measured

Six plans with a readiness cycle and a plan row: PRCCB, PRCCC, PRCCD, PRCCE, PRCR (archived 101, 103, 104, 105, 107) and QTYU
(active, 0 of 3 tickets closed). Two ad-hoc one-ticket folders with no readiness pass and no plan row: D511, PREF. Eighteen
ticket rows: PRCCB 3, D511 1, PRCCC 4, PRCCD 3 (PRCCD-003 cancelled, never committed), PRCCE 2, PREF 1, PRCR 4. No closed
ticket lacks its row. All auditor passes: Codex gpt-6.2-sol xhigh.

| plan | COO / planner | tickets | pass 1 | later passes: new blockers | passes | revisions | INFO pass 1 |
|---|---|---|---|---|---|---|---|
| PRCCB | Fable / Opus | 3 | 22 | 2 (resumed), 0 (resumed) | 3 | 3 | 6 |
| PRCCC | Opus / Opus (index + one per ticket) | 4 | 12 | 3 (resumed) | 2 | 2 | 12 |
| PRCCD | Fable / Opus | 3 | 23 | 16 (cold) | 2 | 2 | 6 |
| PRCCE | Opus / Opus | 2 | 14 | 3 (resumed) | 2 | 2 | 10 |
| QTYU | Opus / Opus | 3 | 17 | 7 (cold, counted as a restarted pass 1) | 2 | 2 | 11 |
| PRCR | Opus / Opus | 4 | 23 | 9 (resumed), 1 (resumed, delta-only) | 3 | 3 | 10 |
| sum | | 19 | 111 | 41 | 14 | 14 | 55 |

152 blockers over 14 passes. Every plan row prints "no loss named 0". Every pass beyond the first ran on the operator's own
word (PRCCD's ledger: "втори студен пас, 23 блокера са скандално много - би предния рекорд от 22 блокера").

## 2. Question 1 - did the blockers with no loss named fall

Yes, at both audits.

- Readiness: of 182 tabled rows (152 new + 30 carried open) the agent's literal reading finds 9 whose cell holds no sentence
  about what is stored, shown, refused or fails (PRCCC B6, B15; PRCCD B5, B18, B37; QTYU B17 carried; PRCR B24 twice, B30) -
  about one in twenty. Before: 6 of 11 (PRCCA) and 8 of 13 (PRCCAA) were procedure or form. The form findings now arrive as
  INFO rows (55 on the six first passes: closing-grep inventories, research rows, prose greps, placeholders) and were landed
  as notes with no revision counted.
- Code pass: 6 of 85 findings are "record or form only" (PRCCB-003, D511-001, PRCCC-003, PRCCC-004, PRCR-001, PRCR-002), and
  three of the six are one kind - the handoff's scoped unit run left files out (a VERIFY row not run, which the contract keeps
  a blocker). Before: 12 of 32.
- Still over-classified, by this session's reading: about five readiness blockers are compile breaks (a union that does not
  admit a new code, a prop a second mount does not pass, a removed field a loader still reads) - they fail at the Writer's
  type-check at no cost, the same class as "a test the change breaks is a note at readiness".

## 3. Question 2 - did the real findings hold their level

They did not hold - they rose. Pass 1: 11 and 13 before, then 22, 12, 23, 14, 17, 23 (mean 18.5). With the later passes a plan
drew 15 to 39 blockers (PRCCB 24, PRCCC 15, PRCCD 39, PRCCE 17, QTYU 24, PRCR 33).

What the 111 first-pass blockers are, by this session's reading of the tables:

- behaviour of the flow on an input or a sequence the plan did not write down - an empty plate, a blank page, the same file
  twice, a retry after a refusal, Back and Forward, a second request in flight, a remembered structure - the bulk, more than
  half;
- "the proof stays green when the property is broken" - about one in six (PRCCB B17-B22, PRCCC B10, PRCCD B19-B21, PRCCE
  B3-B6 and B14, QTYU B13, PRCR B3, B11, B23): a judgment of tests that are not written yet;
- access, tenancy, permission scope - seven or eight (PRCCB B1, B3, B4; PRCCC B2; PRCCD B3, B4; PRCR B13);
- lock order and deadlocks - about six on the first passes, more on the later ones; four of them against the admin reset,
  which the operator ruled out as legacy on 2026-11-28;
- scale and money bounds - an overflow at fourteen digits, upload and render size limits, a budget cap on a paid recording.

The count does not converge. A cold second pass over a revised plan returned 16 new blockers and 7 still open (PRCCD) and 7
new and 5 open (QTYU); the resumed second passes returned 2, 3, 3 and 9 new. Silerax's own ledger says why the plan-side
checks did not pre-empt them: "the checks read the decisions and the arithmetic, not a wrong input (a blank page, an empty
plate, a file twice), the rights of a user in two companies, or a retry after a refused save" (`readiness/PRCCD/ledger.md`
§ Events).

What the operator did with them: about one in eight of the 152 was rejected or not built on his word - nine of PRCCD's round
2 as "beyond a level that lets the work be done" (D-22), the reset races (PRCCB B2, PRCCE B1, B15), the budget caps (QTYU
B17, PRCR B24 - first built, then removed with the rule "no budget cap on paid calls"), a double paid read (PRCR B5), three
plain rejections (PRCCD B33, PRCR B8, B33). About twenty-five reached him as product questions and were answered in dialogs.
Two entries of Silerax's § Product stage were born this way, each after the auditor had raised the same thing in several
plans: the admin reset, the budget caps.

At the code pass: 65 code defects and 14 test defects over 18 tickets, 26 correction rounds (PRCCC-001 three, PRCCD-003 four -
both past the cap on the operator's word). The earlier research counted 15 code defects over 19 tickets; the tickets of these
phases are larger (two or three Writer groups each), so the two figures are not one scale.

## 4. Question 3 - plan mistakes caught only at execution, and their cost

35 over 18 tickets (the ticket rows' last cell: none on D511-001, one to four on every other).

- About half cost nothing or one brief line: caught by the discovery scan, the fact-check gate or the COO's own read before
  the dispatch - a test list that missed the files the change breaks, a pointer to the wrong line or a file that does not
  exist, a prop the ticket did not list. This is the class 0.3.25 accepted ("a wrong command is caught when the ticket runs"),
  and its price stayed small: three code-pass blockers of the kind "the scoped unit run left files out" and one failed handoff
  build (PRCR-001).
- About half cost a code-pass blocker or a correction round: the bulk delete's detach placed before the soft delete, a
  permission composed without the session's company, a lock analysis that left out the existing writers of the same rows
  (PRCCC-001: three blockers over three passes and a round past the cap), FOR SHARE on reads whose policies hide a deleted
  row (PREF-001), a pile with no bound on the row's quantity (PRCCD-002, both code passes).
- The two most expensive were product decisions never put to the operator, and no readiness pass raised them. PRCCD-003: the
  one-screen import (D-01, offered to him as one shape with no alternative), the VAT among the read fields, the second read
  into the same form - five code passes, four correction rounds, the ticket cancelled, a new plan (PRCCE) for the screens;
  the plan had passed two readiness passes with 39 blockers. PRCCD-001: the plan had the AI return the Excel trip rows against
  his rule of 2026-10-23 - "the planning, two readiness passes and the COO's dispatch reading missed it"; micro-round 1 and
  most of two code passes.

Defects after the close: 0 on every row. PRCR is a plan of eight remarks from the operator's live look at v1.17.0 (the PRCCD
and PRCCE tickets) - whether any of the eight is a defect of a closed ticket rather than a product remark was not read here.

## 5. The Opus-for-planning question

The rows cannot separate it by the planner: the planner agent was claude-opus-5-5 high in all six plans. They differ in the
COO - Fable in PRCCB and PRCCD, Opus in the other four. First-pass blockers: Fable-led 22 and 23 (three tickets each);
Opus-led 12, 14, 17 and 23 (four, two, three and four tickets). The three highest counts are two Fable-led plans and one
Opus-led. With PRCCA (Fable, 11) against PRCCAA (Opus, 13) on the same phase: nothing in the rows says the plans drew more
blockers because Opus planned them. Six plans of different content, one of them straddling the release - a direction, not a
proof.

## 6. The session's reading (not discussed with the operator)

- 0.3.25's part 1 did what it was written for: form and procedure left the blocker column at both audits, and the accepted
  price - a wrong command caught at the run - stayed small.
- What fills the column now names a loss, and there is no ceiling on it: a cold pass at xhigh over a plan for a feature with
  writes, permissions and an import finds another batch each time. The count measures the auditor's depth, not the plan's
  quality - and it was the count that bought the eight passes beyond the six planned.
- The readiness pass and the code pass now hunt the same class - behaviour on an unwritten input - once in prose and once in
  code. The rows cannot say how many of the 65 code defects the 152 plan blockers prevented.
- The costliest failures were product decisions taken without the operator. The readiness contract puts "the design choices
  the decisions record as the operator's" out of scope, so a decision recorded as his after a one-option dialog is invisible
  to it. Silerax answered locally ("A case the UI can settle is settled with the operator", 2026-11-27; the mockup before
  the plan, PRCCE).
- A loss the product's stage does not care about still blocks until the project writes it into § Product stage - which
  happened reactively, after the same finding had been paid for in two or three plans.

## 7. Candidates (NOT decided, not discussed)

1. Readiness blocks on what code time cannot repair cheaply - stored data or money wrong, access and tenancy, a migration,
   the ticket cut, a product decision left open or taken without the operator; behaviour on an unwritten input and "the proof
   could stay green" become notes the planner lands, judged again at the code pass where the code and the test exist.
2. The readiness report leads with the kinds, not the total - how many rows are on the floor, how many are open product
   questions, how many are edge cases - so a second pass is asked for on the first two, never on the sum.
3. The product questions before the planner: the deliverable dialog offers the screen's shape with an alternative and its
   cost (Silerax's local rule and its mockup-first practice as the payload candidate).
4. § Product stage filled ahead, from the rows the operator rejected in these six plans (scale bounds, simultaneous double
   requests, legacy surfaces) - a consumer's own act; the payload can only prompt for it at the landing.
5. ROADMAP § AUDITRULE line (5) step 6 (the planner's "enumerated matrix") and line (13) (the two contract-text edges): the
   rows give no case for either - no blocker here turned on them.

## 8. What is not known

- Whether the code pass would have found more without the heavy readiness - no plan ran without it.
- The planner model's effect - it did not vary.
- The hours: no row carries them; the operator's own word on PRCR is "цял ден за 4 тикета план".
- QTYU's execution - none of its three tickets is closed.
