# Silerax (D:\Stratex) - evidence for the pnp-measure evaluation, collected 2026-11-29

Read-only. Nothing was written in D:\Stratex. Path shorthand: A = `D:\Stratex\dev\backlogs\archive`, R = `D:\Stratex\dev\backlogs\readiness`.
Everything quoted was opened, except where the word UNVERIFIED stands.

## 1. Version facts

- `D:\Stratex\.claude\aiwf-native\aiwf.config.json:4` - `"installedPluginVersion": "0.3.25"`; `:5` `"lastMigrationApplied": "0050_audit-loss"`; `:201` `"plansDir": "dev/backlogs"`; `:203` `"transferSurface": "dev/backlogs/LEDGER.md"`.
- Became 0.3.25: commit `3fb6e55a4`, 2026-11-24 12:19:27 +0200, "chore(pnp): update 0.3.24 -> 0.3.25 (migration 0050_audit-loss) - review.md, plan.md and ticket.md re-rendered with their project additions carried, the config's schema pointer refreshed; project self-check PASS 34/34".
- Previous version change: `432a965df` 2026-11-23 (0.3.24). No version change after 3fb6e55a4 (`git log` on the config file: 3fb6e55a4 is the newest commit).
- The PRCCB plan row says the release came in the middle of that planning (A\101_PLAN_PRCCB_2026-11-25\PLAN_PRCCB.md:237-245).
- Working tree is not clean in one place: `git status --short dev/backlogs/active` shows ` M dev/backlogs/active/QTYU/DECISIONS.md` and ` M dev/backlogs/active/QTYU/tickets/QTYU-001.md` (uncommitted edits to the active plan).

## 2. Plan inventory (landing on or after 2026-11-24 12:19)

Eight plan folders landed after the update; six of them carry a plan row (the operator's "six"). PRCCAA (landed 2026-11-23 20:32, `ea8d55090`, before the update) was closed on 2026-11-24 07:51 / 10:08, also before the update (under 0.3.24); it has no pnp-measure row and is listed last for completeness.

| ABBR | title | landing commit and date | stands | tickets total / closed (record files) | planned by, as the plan's own row states it |
|---|---|---|---|---|---|
| PRCCB | PRC-C phase 2, the transport purchase by hand | `ee9d6b0ea` 2026-11-24 14:34 | archived 101, 2026-11-25 (`e8eb82aee`) | 3 / 3 - A\101_PLAN_PRCCB_2026-11-25\records\PRCCB-001.md, -002.md, -003.md | COO claude-fable-5-2 / planner claude-opus-5-5 high |
| D511 | ad-hoc one-ticket folder (roadmap D-511, D-512), born and closed in one go | landing = close commit `38fdcc4e6` 2026-11-25 13:15 | archived 102, 2026-11-25 | 1 / 1 - A\102_PLAN_D511_2026-11-25\records\D511-001.md | no plan row; the ledger's Plans line says "COO Opus" (LEDGER.md:687) |
| PRCCC | PRC-C phase 3, the transport cost from the purchases | `3db8097cd` 2026-11-25 13:31 | archived 103, 2026-11-26 (`6bce837c5`) | 4 / 4 - A\103_PLAN_PRCCC_2026-11-26\records\PRCCC-001.md .. -004.md | COO claude-opus-5-5 / planner claude-opus-5-5 high (an index planner and one per ticket) |
| PRCCD | PRC-C phase 4, the import of the carrier's list | `bc7680ef5` 2026-11-26 12:54 | archived 104, 2026-11-27 (`a3b54b188`) | 3 / 2 closed, PRCCD-003 cancelled (D-29) - A\104_PLAN_PRCCD_2026-11-27\records\PRCCD-001.md, -002.md, -003.md (-003 is the cancel record) | COO claude-fable-5-2 / planner claude-opus-5-5 high |
| PRCCE | PRC-C phase 4, the import screens | `167348317` 2026-11-27 13:56 | archived 105, 2026-11-27 (`ec75a7345`) | 2 / 2 - A\105_PLAN_PRCCE_2026-11-27\records\PRCCE-001.md, -002.md | COO claude-opus-5-5 / planner claude-opus-5-5 high |
| PREF | Stage 1 batch 1.7 (roadmap D-172, D-474), ad-hoc one-ticket folder | landing = close commit `b61dd3b18` 2026-11-28 14:41 | archived 106, 2026-11-28 | 1 / 1 - A\106_PLAN_PREF_2026-11-28\records\PREF-001.md | no plan row; LEDGER.md:731-733 gives no planner model (UNVERIFIED as to model) |
| PRCR | the eight S0 remarks D-517 - D-524 of the live look at v1.17.0 | `a755ebe9b` 2026-11-28 14:55 | archived 107, 2026-11-29 (`e1702c9ed`) | 4 / 4 - A\107_PLAN_PRCR_2026-11-29\records\PRCR-001.md .. -004.md | COO claude-opus-5-5 / planner claude-opus-5-5 high |
| QTYU | the transfer import's quantity units | `f2a4ac09d` 2026-11-28 17:18 | ACTIVE (`D:\Stratex\dev\backlogs\active\QTYU`) | 3 / 0 closed - QTYU-001, -002, -003 all `open` (PLAN_QTYU.md:58-60); no `records\` folder | COO claude-opus-5-5 / planner claude-opus-5-5 high |
| PRCCAA (before the update) | PRC-C phase 1, the mark "Оригинал" | `ea8d55090` 2026-11-23 20:32 | archived 100, 2026-11-24 (`2a7e914a1`) | 2 / 2 - A\100_PLAN_PRCCAA_2026-11-24\records\PRCCAA-001.md, -002.md | no pnp-measure row anywhere in it |

`readiness/` holds one folder per plan above (R\PRCCB, R\D511, R\PRCCC, R\PRCCD, R\PRCCE, R\PREF, R\PRCR, R\QTYU, R\PRCCAA); no further plan in progress was found in `active/` (only QTYU) or `drafts/` (the 2026-11-28 ledger row speaks of untracked drafts `drafts/PRCC/` and `drafts/QTYU/`, LEDGER.md:762 - not opened).

## 3. Every pnp-measure row

Grep for the literal `pnp-measure` over all of `D:\Stratex` returned hits only under `dev\backlogs\archive` and `dev\backlogs\active` (none in LEDGER.md, ROADMAP.md, readiness/, the doctrine files or PROJECT_OVERRIDES.md).

### 3a. Plan rows (6)

1. `A\101_PLAN_PRCCB_2026-11-25\PLAN_PRCCB.md:235`
`| pnp-measure | plan | PRCCB | planned by: COO claude-fable-5-2 - / planner claude-opus-5-5 high | readiness passes 3 | revisions 3 | pass 1: loss named 22 / no loss named 0 / rejected 0 | auditor tokens 279,604 (pass 1); 400,928 cumulative after pass 2; 506,271 cumulative after pass 3 - one Codex session, as the round headers print them | research and planner agents: research code 283,727; research tests / docs 203,412; planner 371,889 (first run), then 422,047, 423,741, 562,246, 630,553, 648,069 as each resumed run's completion report printed (whether a resumed figure is that run's or the agent's cumulative total the report does not say); runnability pre-pass 101,127 |`
Note under it (PLAN_PRCCB.md:237-245): "The PnP release 0.3.25 arrived in the MIDDLE of this planning (the operator: „това го отбележи накрая при измерването за да се знае че релийза е дошъл по средата"), so this row is not a clean 0.3.25 measurement. Under 0.3.24: the doctrine preflight, the research, the operator's dialogs and DECISIONS D-01 - D-22. Then the cycle waited for the release; `/pnp:update` 0.3.24 -> 0.3.25 was applied (`3fb6e55a`), the COO re-read the stage files, the skill and the brief templates and dispatched the planner right after, without replaying the decisions written before the update against edge cases. Under 0.3.25: the planner and readiness briefs, the plan, the gate, the pre-pass, the three passes and the three revisions. Pass 2 and pass 3 ran on the operator's own words („втори топъл пас", „пусни още един топъл пас" - pass 3 beyond the ceiling of two), revision 3 on his „ревизия много ясно" (beyond the cap of two; not re-audited). Pass 2: CLOSED 17, OPEN 5, new blockers 2; pass 3: CLOSED 5, OPEN 1, new blockers 0 (`dev/backlogs/readiness/PRCCB/round-1.md`, `round-2.md`, `round-3.md`, `ledger.md`)."

2. `A\103_PLAN_PRCCC_2026-11-26\PLAN_PRCCC.md:316`
`| pnp-measure | plan | PRCCC | planned by: COO claude-opus-5-5 - / planner claude-opus-5-5 high (an index planner and one planner per ticket, at once - the operator: „Индекс + по 1 на тикет") | readiness passes 2 | revisions 2 | pass 1: loss named 12 / no loss named 0 / rejected 0 | auditor tokens 334,224 (pass 1, cold); 452,023 cumulative after pass 2 (resumed) - one Codex session, as the round headers print them | research and planner agents: research code 154,253; research deal / alarms / tests 142,936; closing-grep count 225,084; planner index 235,632; planner PRCCC-001 306,683; PRCCC-002 303,663; PRCCC-003 273,185; PRCCC-004 189,618 (each the last figure its resumed runs' completion reports printed - whether cumulative the reports do not say); runnability pre-pass 92,237 |`

3. `A\104_PLAN_PRCCD_2026-11-27\PLAN_PRCCD.md:195`
`| pnp-measure | plan | PRCCD | planned by: COO claude-fable-5-2 - / planner claude-opus-5-5 high | readiness passes 2 | revisions 2 | pass 1: loss named 23 / no loss named 0 / rejected 0 | auditor tokens 268,879 (pass 1, cold) + 241,637 (pass 2, cold) | research and planner agents: research 220,809 + 232,414; samples measurement 254,118; AI-read cost measurement 135,666; planner 629,892; runnability pre-passes 151,601 + 129,541 (subagent tokens as their completion reports print them) |`

4. `A\105_PLAN_PRCCE_2026-11-27\PLAN_PRCCE.md:81`
`| pnp-measure | plan | PRCCE | planned by: COO claude-opus-5-5 - / planner claude-opus-5-5 high | readiness passes 2 | revisions 2 | pass 1: loss named 13 / no loss named 0 / rejected 1 | auditor tokens 312,506 (pass 1, cold) / 686,780 cumulative (pass 2, resumed) | research and planner agents 109,762 + 122,015 (research A, B) + 65,505 (canon scan) + 75,752 (runnability pre-pass) + 307,160 (planner, its last completion report) |`

5. `A\107_PLAN_PRCR_2026-11-29\PLAN_PRCR.md:133`
`| pnp-measure | plan | PRCR | planned by: COO claude-opus-5-5 - / planner claude-opus-5-5 high | readiness passes 3 (pass 3 beyond the ceiling on the operator's word, delta-only) | revisions 3 (the third on the operator's word, no pass after it) | pass 1: loss named 22 / no loss named 0 / rejected 1 | auditor tokens 313,844 (pass 1); 478,862 (pass 2, cumulative over the resumed session); 671,332 (pass 3, cumulative) | research and planner agents 184,332 + 180,090 (research); 528,723 (planner, cumulative over its revisions); 134,359 (runnability pre-pass); 100,268 (the Excel grid probes, 22 paid reads, $0.0068) |`

6. `D:\Stratex\dev\backlogs\active\QTYU\PLAN_QTYU.md:155`
`| pnp-measure | plan | QTYU | planned by: COO claude-opus-5-5 - / planner claude-opus-5-5 high | readiness passes 2 | revisions 2 | pass 1: loss named 17 / no loss named 0 / rejected 0 | auditor tokens 294,246; 271,162 (round-1.md, round-2.md headers) | research and planner agents: delta research 178,302; PDF inspection 73,869; the paid AI probe 125,029 (70 calls, $0.02773); closing greps 93,127; write rows 87,349; runnability pre-passes 134,760 / 153,573 / 155,991; planner 726,910 (cumulative, its last report) |`

### 3b. Ticket rows (18)

PRCCB
- `A\101_PLAN_PRCCB_2026-11-25\records\PRCCB-001.md:130` `| pnp-measure | ticket | PRCCB-001 | code pass: code defect 8 / test defect 0 / record or form only 0 | correction rounds 2 | effort: test Writers - / production Writers A 197,607, B 527,737, C 241,793 (each group wrote its own tests) / fact-check 301,789 | defects after the close 0 | plan wrong at execution 4 |`
- `...\PRCCB-002.md:134` `| pnp-measure | ticket | PRCCB-002 | code pass: code defect 5 / test defect 0 / record or form only 0 | correction rounds 2 | effort: test Writers - / production Writers A 353,274, B 552,559 (each group wrote its own tests) / fact-check 161,037 | defects after the close 0 | plan wrong at execution 1 |`
- `...\PRCCB-003.md:119` `| pnp-measure | ticket | PRCCB-003 | code pass: code defect 0 / test defect 0 / record or form only 1 | correction rounds 1 | effort: test Writers - / production Writers A 185,530, B 171,603 (each group wrote its own tests) / fact-check 173,483 | defects after the close 0 | plan wrong at execution 2 |`

D511
- `A\102_PLAN_D511_2026-11-25\records\D511-001.md:92` `| pnp-measure | ticket | D511-001 | code pass: code defect 2 / test defect 0 / record or form only 1 | correction rounds 1 | effort: test Writers - / production Writers 217,507 (one Writer, its own tests) / fact-check - | defects after the close 0 | plan wrong at execution 0 |`

PRCCC
- `A\103_PLAN_PRCCC_2026-11-26\records\PRCCC-001.md:135` `| pnp-measure | ticket | PRCCC-001 | code pass: code defect 5 / test defect 0 / record or form only 0 | correction rounds 3 | effort: test Writers - / production Writers A 601,317, B 374,783 (each group wrote its own tests) / fact-check - | defects after the close 0 | plan wrong at execution 3 |`
- `...\PRCCC-002.md:119` `| pnp-measure | ticket | PRCCC-002 | code pass: code defect 1 / test defect 4 / record or form only 0 | correction rounds 1 | effort: test Writers - / production Writers A 498,178, B 362,228, C 566,721 (each group wrote its own tests; the last figure each agent's notifications printed) / fact-check - | defects after the close 0 | plan wrong at execution 2 |`
- `...\PRCCC-003.md:125` `| pnp-measure | ticket | PRCCC-003 | code pass: code defect 2 / test defect 0 / record or form only 1 | correction rounds 1 | effort: test Writers - / production Writers A 358,475, B 504,497 (each group wrote its own tests; the last figure each agent's notifications printed) / fact-check - | defects after the close 0 | plan wrong at execution 2 |`
- `...\PRCCC-004.md:113` `| pnp-measure | ticket | PRCCC-004 | code pass: code defect 0 / test defect 0 / record or form only 1 | correction rounds 0 | effort: test Writers - / production Writers A 228,426, B 224,191 (each group wrote its own tests; the last figure each agent's notifications printed) / fact-check 112,577 | defects after the close 0 | plan wrong at execution 2 |`

PRCCD
- `A\104_PLAN_PRCCD_2026-11-27\records\PRCCD-001.md:96` `| pnp-measure | ticket | PRCCD-001 | code pass: code defect 10 / test defect 2 / record or form only 0 | correction rounds 2 | effort: test Writers - / production Writers 402,168 / fact-check 158,444 | defects after the close 0 | plan wrong at execution 1 |`
- `...\PRCCD-002.md:98` `| pnp-measure | ticket | PRCCD-002 | code pass: code defect 1 / test defect 2 / record or form only 0 | correction rounds 2 | effort: test Writers - / production Writers 205,099 / fact-check 95,923 + 93,133 + 84,342 | defects after the close 0 | plan wrong at execution 1 |`
- `...\PRCCD-003.md:63` `| pnp-measure | ticket | PRCCD-003 | code pass: code defect 12 / test defect 2 / record or form only 0 | correction rounds 4 | effort: not recorded by the other session | defects after the close - (cancelled) | plan wrong at execution 3 |`

PRCCE
- `A\105_PLAN_PRCCE_2026-11-27\records\PRCCE-001.md:118` `| pnp-measure | ticket | PRCCE-001 | code pass: code defect 3 / test defect 0 / record or form only 0 | correction rounds 1 | effort: test Writers - / production Writers 210,987 (A) + 221,175 (B) / fact-check 295,712 | defects after the close 0 | plan wrong at execution 2 |`
- `...\PRCCE-002.md:147` `| pnp-measure | ticket | PRCCE-002 | code pass: code defect 3 / test defect 0 / record or form only 0 | correction rounds 1 | effort: test Writers - / production Writers 330,805 (A) + 254,305 (B) + 165,632 (C) / fact-check 110,023 + 178,577 + 90,149 | defects after the close 0 | plan wrong at execution 1 |`

PREF
- `A\106_PLAN_PREF_2026-11-28\records\PREF-001.md:116` `| pnp-measure | ticket | PREF-001 | code pass: code defect 3 / test defect 0 / record or form only 0 (pass 2: 1 carried narrowed, not built; 1 required test note fixed) | correction rounds 1 | effort: - (each Writer wrote its own code and tests) | defects after the close 0 | plan wrong at execution 2 |`

PRCR
- `A\107_PLAN_PRCR_2026-11-29\records\PRCR-001.md:121` `| pnp-measure | ticket | PRCR-001 | code pass: code defect 0 / test defect 0 / record or form only 1 | correction rounds 0 | effort: Writer A 310,690 / Writer B 636,467 / Writer C 473,909; fact-check extraction 301,416 + verifiers 139,858, 139,594, 115,085, 102,964, 127,122, 109,952, 109,640, 91,114 | defects after the close 0 | plan wrong at execution 1 |`
- `...\PRCR-002.md:117` `| pnp-measure | ticket | PRCR-002 | code pass: code defect 4 / test defect 3 / record or form only 1 | correction rounds 1 | effort: Writer A 373,321 / Writer B 289,447; scans 148,303 + 144,472 + 140,576; baselines 50,001 + 53,808; check runs 70,057 + 61,278; fact-check 253,613 | defects after the close 0 | plan wrong at execution 2 (the `PRCCE/D-36` pointer; the reader's DB import through carrier-match) |`
- `...\PRCR-003.md:123` `| pnp-measure | ticket | PRCR-003 | code pass: code defect 2 / test defect 1 / record or form only 0 | correction rounds 1 | effort: test Writers - / production Writers A 149,351, B 311,534 (each wrote its own tests) / fact-check 165,210 | defects after the close 0 | plan wrong at execution 2 |`
- `...\PRCR-004.md:128` `| pnp-measure | ticket | PRCR-004 | code pass: code defect 4 / test defect 0 / record or form only 0 | correction rounds 2 | effort: test Writers - / production Writers A 169,709, B 433,588 (each wrote its own tests) / fact-check 178,967 | defects after the close 0 | plan wrong at execution 4 |`

### 3c. Gaps

- Plans in the inventory with no plan row: D511 (ad-hoc, no planning cycle), PREF (ad-hoc, no planning cycle). PRCCAA (before the update) also has none.
- Closed tickets with no ticket row: none among the 18 closed tickets of PRCCB, D511, PRCCC, PRCCD, PRCCE, PREF, PRCR. PRCCAA-001 and PRCCAA-002 (closed 2026-11-24, before the update commit) have no row. QTYU-001/-002/-003 are open (no row owed yet).
- No ticket row says "or no auditor"; every row names counts of the three classes.

## 4. Per closed ticket

Terms: "verdict" = Codex gpt-6.2-sol xhigh code pass, from the record's Verification section and the verdict file; QA = Claude opus. Column "loss named by the auditor": in every code-pass verdict file listed below the blocker heading carries only a severity label (P1/P2, or none) and a defect sentence; I found no field or sentence that names a "loss" as such. Grep for `loss|lose|lost` over all verdict files of these plans hit only incidental wording (PRCCC-002-verdict-pass1.txt:14 "lost its explicit company predicate", PRCR-003-review-verdict-pass1.txt:14 "if `super_admin` lost access", PRCR-001-qa-verdict.txt:25 "Notes (form of proof, no loss):") plus three long lines I did not open (PRCCE-002-verdict-pass1.txt:5 and :9, PRCR-002-review-verdict-pass1.txt:12 - UNVERIFIED whether they carry a loss sentence; line 5/9 are the headings of blockers 1 and 3 "...silently lose selected pages"). The records' own "no loss named" phrase appears at PRCCC-002.md:83, PRCCC-003.md:88, PRCCC-004.md:77. Because of that the column reads `none named` unless a verdict sentence is quoted. Blocker titles are quoted verbatim from the verdict file; ids are the verdict's numbering. Verdict files live under R\<ABBR>\<REF>\.

### PRCCB-001 (record A\101_PLAN_PRCCB_2026-11-25\records\PRCCB-001.md)
Verdicts: pass 1 cold `fail` (6 blockers + 3 required test notes); pass 2 resumed `fail` (3 closed / 3 open / 2 new); pass 3 resumed `pass-with-notes` (record :90-93). Correction rounds 2. No QA.

| id | what it says | loss named | disposition |
|---|---|---|---|
| P1 #1 | "Bulk soft delete can leave an invoice row linked to a deleted transfer." | none named | fixed in round 1 (record :47-52, B1: detach moved after the transfers' soft delete); pass 2 "CLOSED" |
| P1 #2 | "The tie check can apply one company's transfer permissions to another company." | none named | fixed round 1 (B2, record :50-51); pass 2 CLOSED |
| P1 #3 | "The schemas accept amounts and operands that the ticket requires them to refuse." | none named | fixed round 1 (B3 exact operands); pass 2 CLOSED |
| P2 #4 | "UUIDs accepted by the schema can fail identity checks in the writers." | none named | round 1 (B4 lower-cased ids); pass 2 OPEN (supplierId); fixed round 2 (record :54-55); pass 3 "4 CLOSED" |
| P2 #5 | "A schema-valid invoice can exceed the database driver's bind limit." | none named | round 1 (B5 chunks of 1000); pass 2 OPEN (lock / retirement IN lists); ruled out by the operator as beyond business scale, no code, no cap, no roadmap line (record :56-58) |
| P2 #6 | "New validation refusals bypass localization." | none named | round 1 (B6 translatable keys); pass 2 OPEN; fixed round 2 (local operand schemas); pass 3 "6 CLOSED" |
| P1 new (pass 2) | "Bulk delete can deadlock with a save that ties two late transfers." | none named | roadmap line D-510 on the operator's "Ред до D-508" (record :59-60) |
| P2 new (pass 2) | "The corrected admin detach introduces a bind-limit regression." | none named | ruled out with #5 as beyond scale (record :56-58) |

Also: 3 required test notes (T6 edit visibility, pgTAP child policies, T16 target) closed in pass 2 (R\PRCCB\PRCCB-001\PRCCB-001-review-pass2-verdict.txt:15-17). Roadmap D-509 (13-digit rounding) from the operator's "Ред в роудмапа".
Plan wrong at execution (record :132-136): "(1) item 23 placed the bulk delete's detach BEFORE the transfers' soft delete - the race of pass-1 B1, one correction round; (2) § Shared contracts 3 read a number through `toFixed` as exact - the silent rounding of pass-1 B3; (3) D-25 (c) / item 7 composed the tie's permission without the session's current company - pass-1 B2; (4) item 27's test list missed `deal-summary-union.test.ts:614-620`, which the detach breaks - caught by the discovery scan before the dispatch, no cost."
Events (record :64-69):
```
| date | rule or D-id | kind | pointer |
|---|---|---|---|
| 2026-11-24 | `ticket.md` § Ticket brief contract - the route state is written AT dispatch | catch | the COO wrote `.aiwf/route-state.json` before the dispatch; Gate 3 refused the COO's edit of the ticket (the added test case); the state was cleared to `{}`, the ticket edited, the state rewritten at the dispatch - no cost |
| 2026-11-24 | the commit brief's file count | catch | the COO's commit brief said "44 files"; Writer B counted the 42 listed paths, checked `git status`, committed 42 - the brief's count was wrong, nothing missed |
| 2026-11-24 | `ORCHESTRATOR.md` § The operator does not arbitrate engineering decisions - a blocker beyond the business scope is a product choice | operator-correction | the COO's dialog after Codex pass 2 recommended "fix now" for the ~65 000-id bind limits; the operator: „вие нормални ли сте 65000 камиона в една фактура ????? дай предложение" - the recommendation should have been to reject it as beyond scale (§ Decisions) |
| 2026-11-24 | VERIFY honesty | catch | the COO's round-1 pgTAP re-run failed in `supabase db reset` (LegacyDbSetupError, before any test); not repaired silently - asked; the operator: „Пусни pgTAP пак" -> green (`PRCCB-001-r1b-pgtap.log`) |
```
After the close: row says 0; no later defect found in the record (later commits UNVERIFIED - not searched).

### PRCCB-002 (record ...\PRCCB-002.md)
Verdicts: pass 1 cold `fail` (4 blockers + 1 required test note); pass 2 resumed `fail` (4 + note closed, 1 new); round 2 small, no pass 3; QA `pass-with-notes` (record :85-94). Correction rounds 2.

| id | what it says | loss named | disposition |
|---|---|---|---|
| P1 #1 | "The form silently changes invoice figures before validation." | none named | round 1 B1 (maxDecimals, figures as typed); pass 2 "B1 CLOSED" |
| P2 #2 | "Trucks from the previous filter can be added or tied under the new filter." | none named | round 1 B2; pass 2 "B2 CLOSED" |
| P2 #3 | "A corrected truck can bypass the required retry confirmation." | none named | round 1 B3; pass 2 "B3 CLOSED" |
| P2 #4 | "The form offers confirmation for a payload it already knows cannot save." | none named | round 1 B4; pass 2 "B4 CLOSED" |
| P2 new (pass 2) | "A failed page request removes the way back and forces the operator to discard the current selection to recover." | none named | round 2 small (paging keeps last good total), no pass 3 (record :50-52) |

Plan wrong at execution (record :136-137): "(1) item 13 / 17 asked a NULL plate shown „без номер" through `TransferPlateCell`, which renders it as the empty cell - caught by the discovery scan before the dispatch, one optional prop added to the ticket, no cost."
Events (record :56-61):
```
| date | rule or D-id | kind | pointer |
|---|---|---|---|
| 2026-11-24 | `ticket.md` project additions - look at the E2E screenshot before the audit | catch | `prccb002-1-form.png` (handoff run 1) showed the summary bar hidden under the app header; fixed in micro-round 1 before the paid pass |
| 2026-11-25 | `ORCHESTRATOR.md` § Verifying failure claims - every `file:line` the COO writes is one it opened | violation | the COO's diff review cited line numbers of its diff dump, not of the source; Codex pass 1 and pass 2 noted them stale; corrected (`readiness/PRCCB/PRCCB-002/PRCCB-002-diff-review.md` § Acceptance) |
| 2026-11-25 | the fact-check gate | catch | `free-transfers.ts:65` named `toLocalYmd` in `tab-query.ts` (it is private to `transfers/service.ts`); fixed before the pass (`PRCCB-002-factcheck.md`) |
| 2026-11-25 | Gate 3 - the route state is cleared at the close | catch | the COO's record and plan-row writes were refused while the route state still named PRCCB-002 after the code commit; cleared to `{}`, written - no cost |
```
After the close: 0.

### PRCCB-003 (record ...\PRCCB-003.md)
Verdicts: pass 1 cold `fail` (1 blocker, 2 non-blocking notes), no pass 2; QA `pass-with-notes`; round 1 small (QA note 4, plates through `formatPlateAligned`) (record :74-79, :37-40).

| id | what it says | loss named | disposition |
|---|---|---|---|
| P2 #1 | "Incomplete scoped unit verification." (8 test files not in the scoped run) | none named | closed by running the 8 files (`PRCCB-003-r1-unit-readers8.log`), no pass 2 (record :74-76) |

Plan wrong at execution (record :121-124): "(1) the ticket's test list left out `deal-label.test.ts`, whose positional key lists break when the list's and the deal's selects gain a column - caught by the discovery scan, a ticket line added, no cost; (2) item 12 asked a triangle label carrying the plate, but `list-columns-cells.test.tsx`'s `next-intl` mock drops values - caught by the discovery scan, a ticket line added, no cost."
Events (record :44-48):
```
| date | rule or D-id | kind | pointer |
|---|---|---|---|
| 2026-11-25 | the fact-check gate | catch | `purchases-messages.test.ts:962`, `:969` claimed the en texts were the ticket's; renamed before the paid pass (`readiness/PRCCB/PRCCB-003/PRCCB-003-factcheck.md`) |
| 2026-11-25 | `TESTING.md` § Test policy - the tests that read a changed file | violation | the discovery scan's reader list missed 8 files that mount or mock the changed columns / readers; Codex pass 1's one blocker; closed by running them (`PRCCB-003-r1-unit-readers8.log`) |
| 2026-11-25 | `ticket.md` project additions - look at the E2E screenshot before the audit | catch | run 1's failure screenshot showed the sixth row was the deal's own invoice (a fixture), not a product defect |
```
After the close: 0.

### D511-001 (record A\102_PLAN_D511_2026-11-25\records\D511-001.md)
Verdicts: pass 1 cold `fail` (2 blockers + 2 required notes + 1 note); pass 2 resumed `pass-with-notes` (B1, B2, N1 closed, N2 open, closed by a test-only micro-round); QA `pass-with-notes` (record :53-60). Correction rounds 1.

| id | what it says | loss named | disposition |
|---|---|---|---|
| P2 #1 | "Re-picking the original supplier can leave an incompatible deduction in a new free invoice." | none named | round 1 B1 (record :23-25); pass 2 "B1 CLOSED" |
| P2 #2 | "The transport header can add trucks from a stale page while its refresh is pending." | none named | round 1 B2; pass 2 "B2 CLOSED" |

Plan wrong at execution: the row says 0; no sentence in the record.
Events (record :32-35):
```
| date | rule or D-id | kind | pointer |
|---|---|---|---|
| 2026-11-25 | PRCE D-85 | operator-correction | the operator: „ДДС е изключено по подразбиране и свободно - това е само за фактури по сделки, всички останали следват ДДС на контрагента" - the rule narrowed to the deal invoice (`readiness/D511/ledger.md` § Rulings) |
| 2026-11-25 | PRCCB-002 - the accepted mockup's header tick | catch | the operator's live look of PRCCB-002 found the missing „всички" (roadmap D-512) |
```
After the close: 0.

### PRCCC-001 (record A\103_PLAN_PRCCC_2026-11-26\records\PRCCC-001.md)
Verdicts: pass 1 cold `fail` (2 blockers + 1 required note); pass 2 resumed `fail`; pass 3 resumed `fail`; pass 4 resumed `pass-with-notes` (one required test note TA11, closed by a test-only micro-round); QA `pass` (record :87-94). Correction rounds 3 (round 3 beyond the cap on the operator's "Round 3 за 1 и 2 + pass 4").

| id | what it says | loss named | disposition |
|---|---|---|---|
| P1 #1 | "Credit-note cancellation or deletion can deadlock with the tick or a bulk move." | none named | round 1 (credit note's ordered prelock); pass 2 "B1 CLOSED for the tick and move" |
| P1 #2 | "The tick refusal exposes a plate outside the caller's read scope." | none named | rounds 1-2 (readable plates + count, operator "Видимите номера + броя на останалите"); pass 2 "B2 OPEN across the transfer writers"; pass 3 "B2 OPEN - The move dialog still exposes a hidden SKU."; round 3 beyond cap; pass 4 "B2 CLOSED" |
| P1 new (pass 2) | "The stronger credit-note lock can deadlock with proforma conversion." | none named | round 2 (prelock FOR NO KEY UPDATE); pass 3 "Credit-note clear versus proforma conversion CLOSED" |
| P1 new (pass 3) | "A move of split parts can deadlock with proforma conversion." | none named | round 3 (proforma's conversion copies links in id order); pass 4 "Move versus proforma conversion CLOSED" |
| P1 new (pass 3) | "A move can deadlock with the bulk soft-delete prelock." | none named | not built; roadmap D-513 on the operator's word (record :98, :128) |

Also: the move's pre-existing `FORBIDDEN` refusal returning SKU and plate -> roadmap D-514 "Ред в roadmap-а (Препоръчано)" (record :43-44, :99-100). Pass 1 required test note TA11-class closed.
Plan wrong at execution (record :137-141): "(1) item 8 forced the new deal's tick false / NULL in the joint save, which the deal form's create with an invoice also uses - a silent loss, caught at the Writers' report (decision 12), no pass spent; (2) § SC 0's lock analysis covered the tick, the tie and the three transfer writers but not the existing writers that lock the same trucks - the credit note's clear, the proforma's conversion, the admin bulk delete - three Codex blockers over passes 1 - 3 and one round beyond the cap; (3) § SC 5's refusal named the trucks' plates with no read-scope rule - Codex B2, open over three passes."
Events (record :54-58):
```
| date | rule or D-id | kind | pointer |
|---|---|---|---|
| 2026-11-25 | `ticket.md` § Ticket brief contract - Gate 3 | catch | the COO's Edit of the ticket file (decisions 12 - 13) while route R3 was open was refused by Gate 3; the text went through `.aiwf/` and Writer A wrote it on an explicit delegation (`readiness/PRCCC/PRCCC-001/PRCCC-001-diff-review.md` § Events) |
| 2026-11-25 | the fact-check gate | catch | round 1's prose justified the writers' `hidden: 0` by "past the ownership check" (the WRITE scope) - flagged before pass 2; the reason reworded, and pass 2 then found the behaviour itself open (B2) |
| 2026-11-25 | `ticket.md` § Loop shape - the correction-round cap | operator-correction | the cap of 2 exhausted after pass 3; one more round on the operator's „Round 3 за 1 и 2 + pass 4" (the ticket's § COO decisions, the extension) |
```
After the close: 0.

### PRCCC-002 (record ...\PRCCC-002.md)
Verdicts: pass 1 cold `fail` (2 blockers + 3 required test notes); pass 2 resumed `pass-with-notes`, all closed; QA `pass-with-notes` (record :75-79). Correction rounds 1. The operator declined the first commit for want of a pass 2 (Events row 1).

| id | what it says | loss named | disposition |
|---|---|---|---|
| P2 #1 | "Transfer writers still compare the retired transport columns." | none named | round 1 (audit snapshots drop the retired keys); pass 2 "B1 CLOSED - Retired transport columns." |
| P2 #2 | "The required handoff unit scope was incomplete." | none named | round 1 (unit line over 229 reader files); pass 2 "B2 CLOSED - Handoff unit scope." |

Plan wrong at execution (record :121-123): "(1) item 18 / 25 / 33 listed a fraction of the tests the change breaks (~25 more found by the discovery, COO decision 8) and the ticket's unit line a fraction of the readers (229 files by the closing scan - Codex B2); (2) item 10's "none written, compared or locked" did not name the generic audit snapshots (Codex B1)."
Events (record :50-53):
```
| date | rule or D-id | kind | pointer |
|---|---|---|---|
| 2026-11-25 | `ticket.md` project additions § Loop shape - "The small code round - no auditor pass 2" | operator-correction | the COO took the small-round dual (no verification pass) after round 1 and went to the commit dialog, though the round touched a file pass 1 had not seen (`move-transfers.test.ts`) - the dual did not hold; the operator declined the commit: „да защото има блокери и има корекционен рунд. никой не ме попита дали искам втори пас"; pass 2 on his „да" (`readiness/PRCCC/PRCCC-002/PRCCC-002-round1.md` § Event) |
| 2026-11-25 | the fact-check gate | catch | 463 claims, 11 false (a lock-order comment naming a removed lock, "nothing reads it", a README CHECK the database does not have, a CMR field that does not exist, ...) - all fixed before Codex pass 1 (`readiness/PRCCC/PRCCC-002/PRCCC-002-diff-review.md` § Fact-check gate) |
```
After the close: 0.

### PRCCC-003 (record ...\PRCCC-003.md)
Verdicts: pass 1 cold `fail` (3 blockers, 2 notes); pass 2 resumed `pass-with-notes` (B1-B3 closed); QA `pass-with-notes` (record :78-81). Correction rounds 1.

| id | what it says | loss named | disposition |
|---|---|---|---|
| #1 | "Re-upload can return a retired hint from an existing canonical cache row." | none named | round 1 (`withoutRetiredFieldHints`); pass 2 "B1 and B2." closed |
| #2 | "The extraction cache can reintroduce the same hint on a canonical cache miss." | none named | round 1; pass 2 closed |
| #3 | "The handoff lacks current type-check and lint-gate results." | none named | re-run after round 1; pass 2 "B3." closed |

Plan wrong at execution (record :127-129): "(1) item 12 and D-17 (e) named the stored-hint readers of the learned memory but not the two caches of stored tables (the standing canonical row, the 30-day extraction cache) - Codex B1, B2; (2) COO decision 7 named `driverName` for the step 1 markers, a column step 1 does not render (Writer B)."
Events (record :53-57):
```
| date | rule or D-id | kind | pointer |
|---|---|---|---|
| 2026-11-26 | the fact-check gate | catch | 287 claims, 21 false (18 line drift in the COO's decisions, a README pointer, a log line, a test title), 13 unverifiable - all closed before Codex pass 1 (`readiness/PRCCC/PRCCC-003/PRCCC-003-diff-review.md` § Fact-check gate) |
| 2026-11-26 | `ORCHESTRATOR.md` § COO owns broad scans, tripwire (3) - a helper agent writes only under `<scratchDir>/agents/` | violation | the COO's round-1 check brief named `.aiwf\` instead of `.aiwf\agents\`; Gate 1 refused the agent's Write and it wrote the args file through PowerShell - a scratch file, no repo change (`readiness/PRCCC/PRCCC-003/PRCCC-003-round1.md` § Round results) |
| 2026-11-26 | `.claude/aiwf-native/doctrine/ticket.md` § Ticket brief contract - Gate 3 | catch | the COO's own edits of the ticket file after the route state was written were refused; the six prose fixes went to the live Writer A by explicit delegation |
```
After the close: 0.

### PRCCC-004 (record ...\PRCCC-004.md)
Verdicts: pass 1 cold `pass-with-notes` (0 blockers, 3 notes); pass 2 resumed `fail` (1 blocker, rejected); QA `pass-with-notes` (record :69-73). Measurement row: correction rounds 0 (the record also lists micro-rounds A-2, B-1, B-2 - B-2 is production code on decision 14).

| id | what it says | loss named | disposition |
|---|---|---|---|
| P2 (pass 2) | "The three strips can label an empty sum with another company's currency." | none named | REJECTED by the operator's product ruling: a company never creates a currency (record :41-42; Events row 1) |

Plan wrong at execution (record :115-116): "(1) Acceptance 3 named only the files of items 2 - 12, while two unchanged purchases files carry the grep's symbols (decision 8); (2) item 13 named the PRCA-005 spec's `:630`, the break was `:641` (decision 9)."
Events (record :46-49):
```
| date | rule or D-id | kind | pointer |
|---|---|---|---|
| 2026-11-26 | `ORCHESTRATOR.md` § Escalation, trigger 2 | catch | Codex pass 2 P2 (tenancy of a currency lookup) escalated to the operator; his ruling rejected it - no company-owned currency exists or will |
| 2026-11-26 | `ORCHESTRATOR.md` § How the COO speaks to the operator - a product dialog names what the choice costs | catch | the COO's first dialog called the empty-sum fix „малка промяна в общата лента"; the scan then showed the shared strip's bare zero is deliberate and spans three lists - the COO restated the scope and its pass before acting, and the operator chose „Оправи трите сега" |
```
After the close: 0.

### PRCCD-001 (record A\104_PLAN_PRCCD_2026-11-27\records\PRCCD-001.md)
Verdicts: pass 1 cold `fail` (9 blockers, 1 required note); pass 2 resumed `fail` (7 closed, 2 open, 1 new, 1 required note); no pass 3 on the operator's "Без pass 3 (Препоръчано)"; no QA (record :62-65). Correction rounds 2. D-24 mid-ticket on the operator's "Да, кодът да определя редовете".

| id | what it says | loss named | disposition |
|---|---|---|---|
| P1 #1 | "Excel can bill a total as a second trip." | none named | round 1; amended by pass 2 (total words) -> round 2 |
| P1 #2 | "Ambiguous Excel mappings silently choose a billed quantity." | none named | round 1 |
| P1 #3 | "Excess decimal places can disappear before validation." | none named | not built on the operator's "Не (Препоръчано)" (record :33-34, "pass 1 B3") |
| P1 #4 | "A malformed Vision reply can escape the named refusal." | none named | round 1 (record lists r1-B4) |
| P2 #5 | "Acceptance 4 fails on the transfer path's `null` Vision response." | none named | round 1 + micro-round 1 ("Reverted: `callVisionApi` on a `null` body") |
| P2 #6 | "AI row indices still control whether valid Excel trips are read." | none named | round 1 for the main part; (b) `readGridMap` range checks "Not changed by the COO" (record :34-35) |
| P2 #7 | "Excel's 1904 date system produces wrong trip dates." | none named | not built on the operator's "Не (Препоръчано)" (record :33-34) |
| P2 #8 | "The upload gates admit unsupported formats." | none named | round 1 (r1-B8); pass 2 new P2 "The new signature gate rejects readable `.xls` workbooks." (R\PRCCD\PRCCD-001\PRCCD-001-verdict-pass2.txt:20) -> round 2 |
| P2 #9 | "A successful page read can omit a page's role." | none named | round 1 (r1-B9) |

Pass 2's two open and its "B8 (an ODS named .xlsx is read correctly - no loss)" are recorded at record :33-35; the pass-2 item ids beyond the .xls heading were not individually opened (UNVERIFIED).
Plan wrong at execution (record :98-100): "the plan had the AI return the Excel trip rows against the operator's rule of 2026-10-23; `010-xlsx`'s recording lost a trip, and the fix (D-24) and its edges cost micro-round 1 and most of the two code passes."
Events (record :43, a single row, no header):
```
| 2026-11-26 | `dev/PROJECT_OVERRIDES.md` § Product truth (the code determines an Excel report's structure, operator rule 2026-10-23) | operator-correction - the plan had the AI return the Excel trip rows, against the rule; the planning, two readiness passes and the COO's dispatch reading missed it; at the failure the COO first recommended a prompt patch and a second billed run that kept the plan over the rule; the operator: „ЧАКАЙ МАЛКО СЕГА, СИКАШ ДА МИ КАЖЕШ ЧЕ ПРАЩАМЕ НА ai ФАЙЛА ЗА ДА НИ КАЖЕ КОИ СА КАМИОНИТЕ ЛИ", „В ДИАЛОГА ТИ МИ ПРЕПОРЪЧА ДРУГО МАК" | D-24; `readiness/PRCCD/ledger.md` § Rulings |
```
After the close: 0.

### PRCCD-002 (record ...\PRCCD-002.md)
Verdicts: pass 1 cold `fail` (1 blocker, 2 required test notes, 2 notes); pass 2 resumed `fail` (B1 open, N1 open, N2 closed); no pass 3 on "Без ревизия 3 (Препоръчано)"; no QA (record :60-65). Correction rounds 2.

| id | what it says | loss named | disposition |
|---|---|---|---|
| P1 #1 | "Pile 3 can exhaust the worker heap before returning a result." | none named | round 1; pass 2 "B1 OPEN." - "The sparse counter still stalls matching on a pool of hundreds."; round 2 + D-25 on the operator's "Ред над 100 t → без трансфер (Препоръчано)" |
| N1 (pass 2) | "`conjuncts()` must reject an outer `OR`." | none named | round 2 (record :60-65, :69) |

Plan wrong at execution (record :100-101): "the plan's pile 3 ("exactly one set", D-06 (3)) set no bound on the row's quantity; the exact count over a large pool cost both code passes and ended in the operator's D-25."
Events (record :40, one row, no header):
```
| 2026-11-26 | `ticket.md` § Role boundaries (reading is not a shell job) | violation - the COO read three roadmap lines through `sed` during the discovery instead of the Read tool; no effect on the work | this row |
```
After the close: 0.

### PRCCD-003 (record ...\PRCCD-003.md) - CANCELLED, never committed
Five Codex passes, all `fail` (record :41-45): pass 1 cold 7 blockers + 1 required note; pass 2 resumed (B4, B5 open); pass 3 resumed (B4 open); pass 4 resumed (1 new); pass 5 cold in a new session (4 blockers, 1 required note). Correction rounds 4 (rounds 3-4 beyond the cap on the operator's word). No QA.

| id | what it says | loss named | disposition |
|---|---|---|---|
| P1 #1 | "Attachment RLS permits access outside the file's lifecycle." | none named | pass 2 "B1 CLOSED by operator disposition." |
| P1 #2 | "An empty E2E stub cookie selects the live reader." | none named | pass 2 "B2 CLOSED." |
| P1 #3 | "A plate-only retry can replace the list plate with the transfer's new plate." | none named | pass 2 "B3 CLOSED." |
| P1 #4 | "An import can silently overwrite user-entered rows and head fields." | none named | pass 2/3 "B4 OPEN."; ticket cancelled (D-29) |
| P1 #5 | "Imported VAT can make a valid manual carrier selection unsaveable." | none named | pass 2 "B5 OPEN."; pass 3 "B5 CLOSED."; VAT out of the import by D-27 |
| P2 #6 | "A failed import can leave committed attachment rows." | none named | pass 2 "B6 CLOSED." |
| P2 #7 | "The download can silently do nothing." | none named | pass 2 "B7 CLOSED." |
| NEW P1 (pass 4) | "A third import can overwrite a manually selected carrier." | none named | cancelled with the ticket (D-28/D-29) |
| pass 5 #1-#4 | "A refused upload leaves the same form open for another upload." / "A form can acquire rows before the upload is sent." / "A save retry restores tonnes the operator removed." / "An overlong invoice number can be saved with a different identifier." | none named | cancelled with the ticket |

Plan wrong at execution (record :65): "D-01 (the one-screen shape), D-08's VAT, D-09 / D-23 (11)'s second read."
Events (record :30-35, rows, no header):
```
| 2026-11-26 | CLAUDE.md § Operator channel (Bulgarian to the operator) | operator-correction - four status messages to the operator written in English; the operator: „къв тоя извратен английски" | the other session's checkpoint, `readiness/PRCCD/PRCCD-003/checkpoint-PRCCD-003.md` |
| 2026-11-26 | `ORCHESTRATOR.md` project additions, "A product decision is never taken as an engineering one" | operator-correction - D-08 put the VAT among the head fields a read fills, and COO decision 7 built a VAT mechanism on it, never put to the operator; three audit findings and two rounds; the operator: „баси глупостите ... пълни ама пълни" | D-27 |
| 2026-11-26 | the same rule | operator-correction - the second read into the same form (D-09's last sentence, D-23 (11) - the COO's planning and readiness rulings) never put to the operator; four blockers and rounds 1 - 3 | D-28 |
| 2026-11-26 | the same rule (the deliverable dialog of the planning) | operator-correction - D-01's dialog offered one shape (the upload in the existing screen, no steps) with no alternative and no cost; the operator: „в плана релвнието всичко става на един вкран бвз стъпки е тоъално грешно и аз бях подведен по време на планирането" | D-29; `HANDOVER_PRCCD-003.md` § 1 - 2 |
| 2026-11-26 | `ticket.md` § Role boundaries (reading is not a shell job) | violation - Writer B read a test file with `sed -n` in round 3 | `readiness/PRCCD/PRCCD-003/PRCCD-003-diff-review.md` |
| 2026-11-26 | `ORCHESTRATOR.md` project additions, "Checkpoint at the gates" | violation - the other session's checkpoint was not rewritten after round 4 and pass 5 (it said "round 4 in flight, pass 5 planned"); the COO of this session relayed "4 passes, ~322 thousand tokens" from it before the chronology showed 5 passes | `HANDOVER_PRCCD-003.md` § 2, the correction under the quote |
```
After the close: "-" (cancelled).

### PRCCE-001 (record A\105_PLAN_PRCCE_2026-11-27\records\PRCCE-001.md)
Verdict: pass 1 cold `fail` (3 blockers, 3 required test notes); no pass 2 (small code round); no QA (record :79-83). Correction rounds 1.

| id | what it says | loss named | disposition |
|---|---|---|---|
| P2 #1 | "A failed import can leave the uploaded document in storage." | none named | REJECTED - the operator's ruling PRCCD/D-22 (6) "Не се строят (Препоръчано)" (record :36-37) |
| P2 #2 | "A loopback request carrying the stub cookie can enter the live reader." | none named | fixed round 1 (record :41-44) |
| P2 #3 | "Signing setup can return the wrong refusal." | none named | fixed round 1 |

Required note N1 (real-database concurrency proof): not built on the operator's "Не, без този тест (Препоръчано)" (record :38-40).
Plan wrong at execution (record :120-122): "(1) item 11 bound the stub to the transfer import's predicate, which lets a loopback server without `PERF_TIMING=1` read live against PRCCD/D-21 (16) - it cost blocker B2 and the round; (2) the plan did not see the baseline red its own mockup commit left in the scoped unit line - item 15 was added at dispatch on the operator's word."
Events (record :51-53, rows, no header):
```
| 2026-11-27 | `ticket.md` § Ticket brief contract ("a brief quotes ... it does not widen it"; the brief's full precision) | violation - the COO's review brief point (3) asked "nothing stored on every refusal and failure path", wider than D-32 and against PRCCD/D-22 (6); the auditor raised B1 on it; rejected, no round spent | `readiness/PRCCE/PRCCE-001/PRCCE-001-review-brief-pass1.txt`, `-verdict-pass1.txt` B1 |
| 2026-11-27 | `ticket.md` § The COO write boundary (the fact-check gate) | catch - the gate found 4 false claims (2 in code comments, 1 in a comment of the patch carried over, 1 in the COO's diff review: `createTransportPurchaseAction` at `:281`, really `:274`) before the paid pass | `readiness/PRCCE/PRCCE-001/PRCCE-001-diff-review.md` § Findings |
| 2026-11-27 | `ticket.md` § Role boundaries (reading is not a shell job) | catch - the habit guard denied the COO's `git diff ... \| sed \| head` read of the round-1 delta; read with Grep / Read instead | this row |
```
After the close: 0.

### PRCCE-002 (record ...\PRCCE-002.md)
Verdicts: pass 1 cold `fail` (3 blockers, 2 required notes); pass 2 resumed `fail` (B1, B2 closed, B3 narrowed open); QA `pass-with-notes` (record :92-102). Correction rounds 1.

| id | what it says | loss named | disposition |
|---|---|---|---|
| P1 #1 | "An out-of-range invoice base can crash step 2 before the user can correct it." | none named | round 1; pass 2 closed; the operator on the same case in the manual form: „стига сте се излагали 10 на 306 ?????? няма токова пари на земята" (record :43-45) |
| P1 #2 | "A confirmed set can show the wrong calculation in the amount warning." | none named | round 1; pass 2 closed |
| P2 #3 | "Overlapping drops can silently lose selected pages." | line 9 of the verdict not opened (long line) - UNVERIFIED beyond its heading | round 1; pass 2 B3 narrowed OPEN; remainder not built on the operator's "Не се строи (Препоръчано)" (D-55, record :41-42) |

Plan wrong at execution (record :149-150): "the ticket listed `wizard-shell.tsx` as read only while D-50 (4) needs „Нов импорт" disabled during a save, which the shared bar could not do - one optional field added at dispatch (ruling 1); it cost nothing beyond that field."
Events (record :56-60, rows, no header):
```
| 2026-11-27 | `ORCHESTRATOR.md` § The operator does not arbitrate engineering decisions ("a blocker that demands more than the product needs - a precision, a scale ... goes to the operator early") | violation, operator-correction | Codex pass 1's B1 rested on a read base of `2e306`; the COO sent it into round 1 as a defect instead of putting the scale to the operator first; the parallel question on the manual form drew „стига сте се излагали 10 на 306 ?????? няма токова пари на земята"; the round's fix stays (already built), nothing more; `readiness/PRCCE/ledger.md` § Rulings |
| 2026-11-27 | `ticket.md` § Ticket brief contract ("a brief quotes ... it does not widen it") | violation | the shared brief's stop rule "any VAT text" was wider than PRCCD/D-27 (the import never READS or WRITES VAT); Writer B dropped the mockup's VAT sentence from the step-2 note; the mockup comparison caught it, D-54 (1) restored it; `PRCCE-002-shared-brief.md` § How you run things, `PRCCE-002-mockup-compare.md` |
| 2026-11-27 | `ticket.md` project additions § The COO write boundary ("The mockup comparison on every redesign ticket") | catch | the scan found four departures no decision covered (the VAT sentence, the included text, the double-counted waiting rows, step 1's Back) plus the file size - settled by D-54 before the paid pass; `PRCCE-002-mockup-compare.md` |
| 2026-11-27 | `ticket.md` project additions § Before the audit pass ("look at the E2E screenshot yourself") | catch | the first `01-choice-dialog.png` caught the dialog mid open-animation, unusable for QA's comparison; a spec-only micro-round, that spec rerun alone (`PRCCE-002-handoff-e2e-1b.log`) |
| 2026-11-27 | `ticket.md` § Role boundaries (reading is not a shell job) | catch | the habit guard denied the COO's `git show ... \| tail` and `ls ... \| tail` twice; read with `--shortstat` and Glob instead |
```
After the close: 0.

### PREF-001 (record A\106_PLAN_PREF_2026-11-28\records\PREF-001.md)
Verdicts: pass 1 cold `fail` (3 blockers); pass 2 resumed `fail` (B1, B3 closed, B2 open narrowed, 1 required test note, 1 pass-1 aggregation omission); no E2E, no QA (record :65-73). Correction rounds 1.

| id | what it says | loss named | disposition |
|---|---|---|---|
| #1 | "A1, A2, A5 - RLS breaks saves that keep a deleted product or bank account." | none named | round 1 (D-11 B1); pass 2 "B1 CLOSED." |
| #2 | "A2 - A request can reuse an exemption after another save removes the link." | none named | round 1 (D-11 B2); pass 2 "B2 OPEN." narrowed to omitted-field snapshot fallbacks, not built on the operator's "Не се строи (Препоръчано)" (D-13, appended to roadmap D-507) |
| #3 | "A4 - The issued-sale edit can deadlock with the business-data reset." | none named | round 1 (D-11 B3); pass 2 "B3 CLOSED on the carried issued-edit path." |
| pass 2 omission | "Pass-1 aggregation omission, separate from this verdict." | none named | ruled out by the operator's rule D-14 (reset is legacy); text in PROJECT_OVERRIDES § Product stage |

Plan wrong at execution (record :118-120, the row's sentence): "The brief was wrong at execution twice: the FOR SHARE on the product and bank-account reads (their UPDATE policies hide a deleted row - pass 1 B1) and the exemptions from the pre-lock snapshot with the issued edit's buyer lock before its sale row (B2, B3) - one correction round and a second paid pass."
Events (record :43-48):
```
| date | rule or D-id | kind | pointer |
|---|---|---|---|
| 2026-11-28 | `ticket.md` § Ticket brief contract - "verify an inherited fact" (PLAN D-06) | violation | the brief put FOR SHARE on the product and bank-account reads without reading their tables' UPDATE policies, which hide a deleted row from a locking read - code pass 1 blocker 1 (`readiness/PREF/PREF-001/PREF-001-review-pass1-verdict.txt`), fixed in round 1 (D-11 B1) |
| 2026-11-28 | `ticket.md` § Ticket brief contract - "the brief carries its full precision" (item 5) | violation | the brief built the edit exemptions from the pre-transaction snapshot (`current`, `refSale`) and placed the issued edit's buyer lock before its sale row - pass 1 blockers 2 and 3, fixed in round 1 (D-11 B2, B3) |
| 2026-11-28 | `review.md` § Reviewer - the auditor's own probes | catch | Codex pass 1 `fail`, 3 blockers; pass 2 CLOSED B1 and B3, narrowed B2 to the omitted-field snapshot fallbacks (D-13, not built) and named a pass-1 aggregation omission (the reset with an invoice from a proforma, ruled out by D-14) |
| 2026-11-28 | `ORCHESTRATOR.md` § Operator-interaction guards (g) | operator-correction | the COO put the reset finding to him as a fix-or-roadmap question; he asked what the reset is, then ruled it out for good as a standing rule (D-14, the text shown and approved) |
```
After the close: 0.

### PRCR-001 (record A\107_PLAN_PRCR_2026-11-29\records\PRCR-001.md)
Verdict: pass 1 cold `fail` - one blocker, 2 required notes, 1 plain note; no pass 2 (no code-behaviour delta); QA `pass-with-notes` (record :76-80). Correction rounds 0.

| id | what it says | loss named | disposition |
|---|---|---|---|
| B1 | "The required scoped unit run omitted 17 files." | none named | closed by running the 17 files (`PRCR-001-unit-missing17.log`, 17 files / 370 tests passed); the 2 required notes closed in test-file micro-rounds |

Plan wrong at execution (record :123-124): "The ticket's E2E list named 12 specs; 16 had to run (four specs read the purchase status the plan's closing greps did not catch), which cost one failed handoff build and a follow-up scan."
Events (record :51-55, rows, no header):
```
| 2026-11-28 | `ORCHESTRATOR.md` § Data discipline | operator-correction | the COO told him the handoff rerun would take "20-30 minutes" - an invented number; his words: „Ами защо ми говориш тогава измислени числа, по-добре нищо не казвай" |
| 2026-11-28 | `ORCHESTRATOR.md` § COO owns broad scans (discovery precedes dispatch; an enumeration is closed by a grep) | violation | discovery scan C missed three E2E specs reading the purchase status (`transport-alarms`, `purchase-new-deal`, `transfers`); caught by the handoff's type-check and scan E (`PRCR-001/PRCR-001-handoff.md`) |
| 2026-11-28 | `ticket.md` project additions § Ticket brief contract / `TESTING.md` § Who runs the checks | catch | the handoff's unit line ran 150 of 167 files (PowerShell read the 17 `[id]` paths as wildcards); auditor pass 1 B1; closed by the run of the 17 (`PRCR-001/PRCR-001-unit-missing17.log`) |
| 2026-11-28 | `ticket.md` § Role boundaries (surgical edits) | violation | Writer C rewrote `purchase-gate-dialog.tsx` whole without announcing it first |
| 2026-11-28 | `ticket.md` § The COO write boundary (fact-check gate is read-only) | violation | fact-check verifier 7 ran a DDL probe on the LOCAL database inside a rolled-back transaction; no harm |
```
After the close: 0.

### PRCR-002 (record ...\PRCR-002.md)
Verdicts: pass 1 cold `fail` (4 blockers, 3 required notes, 1 note); pass 2 resumed `fail` (B1-B4, N1, N3 closed, N2 open, one new blocker, one new required note); no pass 3 (record :73-80). Correction rounds 1.

| id | what it says | loss named | disposition |
|---|---|---|---|
| P1 #1 | "The cost action reports unknown AI spend as a known zero." | none named | round 1; pass 2 "B1 CLOSED" |
| P2 #2 | "Unpaid refusals are written to the cache." | none named | round 1; pass 2 "B2 CLOSED" |
| P2 #3 | "List and other pages can carry invoice identifiers." | line 10 is a long line in the file at :12 area; heading only read; UNVERIFIED beyond heading | round 1; pass 2 "B3 CLOSED" |
| P2 #4 | "The recording continues after a provider funding refusal." | none named | round 1; pass 2 "B4 CLOSED" |
| P2 new (pass 2) | "The B1 correction changes the existing Transfers Excel cost panel." | none named | settled by D-19, the operator's „Приемам промяната" (record :44-45) |

Plan wrong at execution: only the row's parenthesis, "plan wrong at execution 2 (the `PRCCE/D-36` pointer; the reader's DB import through carrier-match)"; Events rows 2 and 3 restate them (below).
Events (record :51-53, rows, no header):
```
| 2026-11-28 | `PROJECT_OVERRIDES.md` § Hard rules ("a script that writes files is forbidden") | violation | Writer A wrote the four new binary fixture files (two PDFs split with pdf-lib, two XLSX with SheetJS) by a one-off script outside the tree - Edit / Write cannot write binaries; the script is kept, `PRCR-002/PRCR-002-compose-fixtures.cjs` |
| 2026-11-28 | `ticket.md` § Ticket brief contract (verify an inherited fact) | catch | the ticket's item 8 pointer `PRCCE/D-36` (a READ_FAILED retry) is about trucks changed between the read and the save; it entered a code comment and the fact-check gate caught it; the shared brief's contract 2 carried a second slip (`filePages` `[]` on a READ_FAILED) caught the same way |
| 2026-11-28 | `ORCHESTRATOR.md` § COO owns broad scans (discovery precedes dispatch) | catch | the discovery did not see that `read-carrier.ts` importing `carrier-match.ts` loads the RLS client; Writer A reported it, micro-round 1 moved the key to a pure module |
```
After the close: 0.

### PRCR-003 (record ...\PRCR-003.md)
Verdicts: pass 1 cold `fail` (3 blockers, 3 required notes, 1 note); pass 2 resumed `pass` (B1-B3, N1-N3 closed, no new finding); QA `pass-with-notes` (record :73-85). Correction rounds 1.

| id | what it says | loss named | disposition |
|---|---|---|---|
| P2 #1 | "Disputed decision A1 on refusal precedence." | none named | settled by D-20, the operator's „„Две фактури“ (Препоръчано)" (record :37-38) |
| P2 #2 | "New Import leaves the old costs and cache-clear action active." | none named | round 1 (attempt cleared) |
| P2 #3 | "The E2E cache deletion can reach a non-loopback database." | none named | round 1 (`assertLoopbackSql`) |

Plan wrong at execution (record :125-128): "The ticket bound the panel to the read id, which a cache hit repeats (cost: one COO ruling before the dispatch, no round); it pointed at `messages/*/imports.json` for the transfer panel's labels, a file that does not exist (cost: one discovery line)."
Events (record :51-53, rows, no header):
```
| 2026-11-28 | `ticket.md` § Ticket brief contract (verify an inherited fact) | catch | the ticket's item 7 bound the panel to "the holder's `readId`"; the COO's read of `purchases/actions.ts:472-481` showed a cache hit returns the original read's id - ruling B3 (an attempt counter) before the dispatch |
| 2026-11-28 | `ORCHESTRATOR.md` § The COO write boundary (the COO reads the whole diff) | catch | the shared brief's ruling B2 omitted `tooManyPages` from the refusals that keep the list (the ticket's item 5 names it); found in the COO's diff read, closed by Writer B's micro-round with a red-first test |
| 2026-11-28 | `ORCHESTRATOR.md` § The operator does not arbitrate engineering decisions (product) | catch | the COO's ruling A1 put the two-invoice refusal after the list checks, against the ticket's "after the parse"; auditor pass 1 B1 disputed it; the operator settled it (D-20) |
```
After the close: 0.

### PRCR-004 (record ...\PRCR-004.md)
Verdicts: pass 1 cold `fail` (4 blockers, 1 required test note, 1 note); pass 2 resumed `fail` (B1, B2, B4 and the note closed, B3 open); QA `pass-with-notes` (record :72-83). Correction rounds 2 (round 2 small, no pass 3).

| id | what it says | loss named | disposition |
|---|---|---|---|
| P1 #1 | "The carrier can be saved to the wrong company." | none named (verdict text: "...the form still carries A's invoice data, but `createPartyAction` replaces the form's company with the current session company and can insert the carrier in B...") | round 1 (D-23, put in this ticket on the operator's „Да, в този тикет (Препоръчано)"); pass 2 closed |
| P1 #2 | "The automatic VAT-only offer can mix two companies' details." | none named | round 1; pass 2 closed |
| P2 #3 | "The edit can silently discard a requested tie." | none named | round 1; pass 2 B3 OPEN (a row valid as both kept and hand row); round 2 (router, 12 lines) |
| P2 #4 | "Concurrent carrier creation can return raw SQL instead of a clear refusal." | none named | round 1 (D-23, pre-existing in the shared party create); pass 2 closed |

Plan wrong at execution (record :130-133): "The ticket's update schema "admits it nowhere" relied on omission, which the stripping objects defeat (cost: ruling A4 before the dispatch, then B3 over two rounds); its submit refusal for `requiredTypes` could not be reached (cost: ruling B2); its add-role offer named `partyId`, the landed offer carries `party` (cost: one brief line); its E2E (a) would have reached the live register (cost: ruling B8)."
Events (record :49-51, rows, no header):
```
| 2026-11-28 | `ticket.md` § Ticket brief contract (verify an inherited fact) | catch | the ticket's update schema "admits it nowhere" - the COO's read of `validations/purchases.ts:446-503` showed the plain objects strip unknown keys, so a tie row would parse silently as a hand row; ruling A4 (an explicit refusal) before the dispatch |
| 2026-11-28 | `docs/guides/TESTING.md` § Test policy ("E2E red builds and the live AI read") | catch | the ticket's E2E (a) would have called the live commercial register (a key in the local profile, scan C); ruling B8 routed it to a fixed reply |
| 2026-11-28 | `ticket.md` project additions § Before the audit pass - the COO's own checks (look at the E2E screenshot) | catch | the screenshots showed the read rows' table past the screen; D-21 before the paid pass |
```
After the close: 0.

Not done for item 4: I did not open the readiness ledgers (`R\<ABBR>\ledger.md`) or `round-N.md` files, the verdicts' prose beyond the headings for PRCCC-001..PRCR-004 (titles taken by `grep -o` of the bold lead), nor search git history for fixes after each close.

## 5. The ledger (D:\Stratex\dev\backlogs\LEDGER.md), rows dated 2026-11-24 or later

Seven table rows (a grep for `2026-11-2[4-9]` also hits the Plans pointer lines 656-756, which are not dated rows; they are listed at the end). Rows verbatim:

`:760`
`| 2026-11-28 | `dev/PROJECT_OVERRIDES.md` § Product stage, "Not asked at this stage" - no budget cap on paid calls | operator rule | the PRCR planning carried a recording cap ($1.00, then $3.50) over from PRCCD/D-21 (17) and asked the operator for numbers; the operator: „Аре спрете се с тия тавани, не съм ги определял аз - вие си ги измисляте и ми предлагате някакви числа, в разработка сме, за какво тавани говорим ... Това е овъринжинеринг, плана вместо да развива продукта строи механизми за защита от някакви 3 долара и тъпче системата с излишен код тестове за някакъв скапан таван ... ако парите свършат - ами свърши ли са, агентите спират и казват няма пари не можем да продължим"; evidence he showed: the Google Cloud account „Free trial status: $299.91 credit and 50 days remaining" - „за 40 дни сме изхарчили 9 цента!!!!"; „PRCR първо, + запис на правило за таваните"; the text shown in Bulgarian and approved - „Да, запиши го така (Препоръчано)" | `dev/backlogs/active/PRCR/DECISIONS.md` D-18; `dev/backlogs/readiness/PRCR/ledger.md` § Events |`

`:762`
`| 2026-11-28 | release | v1.17.0 (`566d7143`, subject `release: v1.17.0` alone) on the operator's word „искам таг 1.16 на съответния комит и след него 1.17 на последния комит, без знсчение пе не са пушнати": PRCCD-001, PRCCD-002, PRCCE-001, PRCCE-002 (the carrier-list import) on `ec75a734`; the commit carries `CHANGELOG.md`, `silerax/package.json`, `silerax/src/lib/version.ts`, `silerax/src/lib/changelog/changelog-source.ts` only; `npm --prefix silerax run version:check` -> `Version OK: 1.17.0`. The annotated tags `v1.16.0` (on `7d8be046`, the release of 2026-11-26 that had none) and `v1.17.0` made locally, not pushed; the two untracked drafts (`drafts/PRCC/`, `drafts/QTYU/`) left out of the commit. On his „давай пуш на дев": the migrations check of `dev` against DEV - top `00076`, `purchase_import_files` absent (the COO's SELECT, the DEV URL guard) - `00077` applied first on his dialog answer „Да, 00077 на DEV (Препоръчано)": the dry run (one migration, `00077_purchase_import_files.sql`), `db push --yes` (exit 0), the SELECT after (top `00077`, the table, RLS on, 4 policies, `app_user` DELETE / INSERT / SELECT / UPDATE and the owner, no API role, 0 rows); then `git push origin 566d7143:refs/heads/dev` (`7d8be046..566d7143`). `main`, `work` and the tags not pushed - PROD stays at `00072` (it takes `00073` - `00077`, each its word, before a push of `main`). His live look at dev the same day left eight remarks - roadmap D-517 - D-524 and the § Order of work line before the Purchases redesign. This row rides the first docs commit after the release, as the rule "A clean release" asks | `CHANGELOG.md` [1.17.0]; commit `566d7143` |`

`:764`
`| 2026-11-27 | `ORCHESTRATOR.md` project additions § The operator does not arbitrate engineering decisions - "A case the UI can settle is settled with the operator" | operator rule | after PRCCD-003's cancel (D-29), at the start of the new import-screens planning, the operator: „всяко решение свързанонс продукта го вземам аз, казуси които могат да бъдат решени чре уи ми се докладват за да ги решим заедно, не е нужно системата да овуринжинерната с неща които просто могат да семразделят в уи"; his dialog answers „Занапред (Препоръчано)" (a standing rule, not this plan's only) and, on the text shown in Bulgarian, „Да, запиши го (Препоръчано)". The same message: a mockup of the new screens in the playground before the plan („Първо мокъпът (Препоръчано)", „Като предишния (Препоръчано)" - client state, the real lists, nothing saved, no tests, no audit), the existing transport-invoice mockup untouched | `archive/104_PLAN_PRCCD_2026-11-27/HANDOVER_PRCCD-003.md` |`

`:766`
`| 2026-11-25 | `/pnp:plan` Step 0.5 - Doctrine preflight | violation, operator-correction | the COO ran `/pnp:plan` Step 0 and went on to Step 1 without the Step 0.5 read of `ORCHESTRATOR.md`, `doctrine/plan.md` and `dev/PROJECT_OVERRIDES.md`: it grepped `ROADMAP.md` § Order of work, relayed it to the operator, reported "Step 0 passed" and asked for the goal, without naming the skipped step; admitted only on the operator's question „did tou read the whole project rules"; the three files, `doctrine/ticket.md` and `docs/guides/TESTING.md` § Test policy then read in full at HEAD `f7074037`; nothing was written or dispatched before the read. Operator: „това е най грубото нарушение от създаването на прсвилата плъгина и работата по проекта!!!!!!!!". Born of it, on his request „искам локално правило. в началото на всяка сесия, независимо със кой скил е стсртиране да ми се казва дали пълните правила са прочетени  изцяло" and his approval of the shown text „Да, запиши го така": the local rule "The doctrine read is reported at session start" (`ORCHESTRATOR.md` project additions § Context and sessions; queued frozen in `.aiwf/` while Gate 3 held the file for the PRCCC-002 route, pasted verbatim once its route state cleared after the code commit `104353a1`) | the `/pnp:plan` session of 2026-11-25 |`

`:768`
`| 2026-11-24 | PnP update + three local rules retired | PnP 0.3.24 -> 0.3.25 on the operator's word „da" (`aiwf-update.mjs --apply` exit 0, 5 operations, migration `0050_audit-loss`, project self-check PASS 34/34; commit `3fb6e55a`, the four files of the update alone - his „само на файловете от ъпдейта искам да го имам като ревърт поинт"). The release's `Retires local rules:` line applied on his word „да, изчисти ги": `plan.md` project additions "The product stage" deleted (the payload's `PRODUCT STAGE:` line of the planner and readiness briefs carries it); `plan.md` project additions "The context size is never asked" deleted (the payload removed the context measurement from `/pnp:plan`); `review.md` project additions "The product stage" narrowed to QA (its readiness and code-review half is the payload's `review.md` § The project's test policy and the auditor) | PnP CHANGELOG [0.3.25]; `.claude/aiwf-native/doctrine/plan.md`, `review.md` project additions |`

`:770`
`| 2026-11-24 | release | v1.15.1 (`8012fa53`, subject `release: v1.15.1` alone) on the operator's word „качи версия 15.1 със всичко до момента на прод и дев, след това започно с тикета": DCF-001, CAPS-001, DOCF-001, SLT-001, NDIG-001, SGRD-001 (Stage 1 items 1.1 - 1.6) and the hidden PRC-C mockup; before it the docs commit `a8a21bcd`. The migrations check before the pushes: PROD top `00072`, DEV top `00072`, the branch's top `00072` (the COO's `select max(version) from supabase_migrations.schema_migrations` on each, both URL guards) - nothing to apply. `npm --prefix silerax run version:check` -> `Version OK: 1.15.1`. Pushed: `git push origin HEAD:main` (`261ddc0d..8012fa53`), the annotated tag `v1.15.1`, `8012fa53:refs/heads/dev` (`8eabe291..8012fa53`), `8012fa53:refs/heads/work` (`94ac8e29..8012fa53`). This row rides the first docs commit of the next work (PRCCAA-001's close), as the rule "A clean release" asks | `CHANGELOG.md` [1.15.1]; commit `8012fa53` |`

`:864`
`| 2026-11-28 | operator-rule | the admin reset „Нулирай бизнес данните" (`resetBusinessData`) is legacy code, to be rewritten from scratch - not considered, and a finding about it is never a blocker; written into § Product stage "Not asked at this stage" so the auditor reads it. Occasion: PREF-001's Codex code pass 2 raised a lock inversion between the reset and an invoice created from a proforma (and pass 1 one with the issued edit). Operator: „Искам в локалните правила да влезе ясно и категорично "Нулирай бизнес данните" -> не се взима  под внимание, това е легаси код и функционалност и ще бъде пренаписана от самото и начало. Блокери свързани с това не са блокери, най добре е да се добави и в етап на проекта за да го чете и одитора"; the text approved „Да, запиши го (Препоръчано)" | `dev/PROJECT_OVERRIDES.md` § Product stage; `readiness/PREF/PREF-001/PREF-001-review-pass2-verdict.txt`; `archive/106_PLAN_PREF_2026-11-28/PLAN_PREF.md` D-14 |`

Plans pointer lines carrying post-update dates (not table rows): LEDGER.md:656 (PRCCAA), :666 (PRCCB), :678 (D511), :688 (PRCCC), :706 (PRCCD), :719 (PRCCE), :731 (PREF), :740 (PRCR), :753-756 (QTYU: "landed 2026-11-28 ... Codex readiness passes 1 cold (17 blockers) and 2 cold - a restarted pass 1 after D-21's admitted mechanism (CLOSED 12 OPEN 5, 7 new); two revisions; no third pass on his word; no budget caps, D-24").
No ledger row was found for any `pnp-measure` event, nor for the 2026-11-24 row about the update beyond :768.

## 6. Local rules added since the update

Block locations (project additions markers) in `D:\Stratex\.claude\aiwf-native\`:
- `ORCHESTRATOR.md:551-738` (`<!-- project additions -->` :551, `<!-- /project additions -->` :738) - 187 lines, NOT copied here (the whole block existed before the update; only the delta below is new).
- `doctrine\plan.md:254-358` - not copied (same).
- `doctrine\ticket.md:400-510` - not copied; `git diff 3fb6e55a4 HEAD --stat` on ticket.md and work.md is empty (no change since the update).
- `doctrine\work.md:140-141` - the block is empty (the two markers adjacent).
- `doctrine\review.md:334-342` - copied whole:
```
<!-- project additions -->
## Silerax additions

### Verdict (both roles)

**The product stage at QA** (operator rule 2026-11-23, narrowed to QA 2026-11-24). Before grading, QA reads
`dev/PROJECT_OVERRIDES.md` § Product stage. A finding about something it lists as not asked is a note, not a blocker; what it
lists as mandatory is not loosened. Ledger: `dev/backlogs/LEDGER.md`, 2026-11-23 and 2026-11-24.
<!-- /project additions -->
```

Commits that changed those files since 2026-11-24 (git log, newest first), with the exact delta (`git diff 3fb6e55a4 HEAD`):

| commit | date | subject (as printed) | file touched |
|---|---|---|---|
| `472d2f380` | 2026-11-27 | docs(doctrine): the operator's rule - a case the UI can settle is settled with him, the system is not built up for what the UI can separate (ORCHESTRATOR project additions); the ledger's row - his words, the dialog answers, and the mockup-first start of the new import-screens planning | ORCHESTRATOR.md |
| `100b3486b` | 2026-11-25 | docs(doctrine): the doctrine read is reported at session start | ORCHESTRATOR.md |
| `3bd428f12` | 2026-11-24 | docs(rules): three local rules retired by PnP 0.3.25 - plan.md "The product stage" and "The context size is never asked" deleted, review.md "The product stage" narrowed to QA; LEDGER: the update's row | plan.md, review.md |
| `3fb6e55a4` | 2026-11-24 | chore(pnp): update 0.3.24 -> 0.3.25 (migration 0050_audit-loss) ... (the update itself; its date/time 12:19:27 +0200) | review.md, plan.md, ticket.md, config |
| `02161a987` | 2026-11-28 | docs(overrides): no budget cap on paid calls (AI, OCR, other providers) - § Product stage, Not asked at this stage (operator rule 2026-11-28, the text approved); LEDGER: the rule row with his words and the account's evidence | dev/PROJECT_OVERRIDES.md |
| `b61dd3b18` | 2026-11-28 | PREF-001 closed and PLAN_PREF archived 106 ... PROJECT_OVERRIDES § Product stage: the admin reset „Нулирай бизнес данните" is legacy, never a blocker (operator rule, text approved) ... | dev/PROJECT_OVERRIDES.md (and the plan close) |

(`3fb6e55a4` is the update commit itself; the others after it are the post-update changes.) Verbatim delta since the update (`git diff 3fb6e55a4 HEAD`):

ORCHESTRATOR.md, added at 608-613 (rule of 2026-11-27):
```
+**A case the UI can settle is settled with the operator** (operator rule 2026-11-27). Every product decision is the
+operator's. A case the screen can settle - a separate step, a separate list, a label, a choice the user makes - is reported to
+the operator and settled together with him; the COO, a planner or a Writer never settles it alone with system logic of its own
+(a rule, a check, a computation, a state). The system is not built up for what the UI can separate. Ledger:
+`dev/backlogs/LEDGER.md`, 2026-11-27.
```
ORCHESTRATOR.md, added at 718-723 (rule of 2026-11-25):
```
+**The doctrine read is reported at session start** (operator rule 2026-11-25). The first reply of every session - whatever
+skill or command opened it, or none - carries one line naming the session's rules and whether each was read IN FULL: the core
+(`ORCHESTRATOR.md`), `dev/PROJECT_OVERRIDES.md` and the stage files its door reads; a file not yet read is named as not read,
+with the step that will read it. The line comes before the first step of work. "Read" is a Read of the whole file in this
+session, never a recollection or a headline. Ledger: `dev/backlogs/LEDGER.md`, 2026-11-25.
```
plan.md, deleted (the update's retired rules; headings "The product stage" and "The context size is never asked" removed from the block; text removed verbatim is in `git diff 3fb6e55a4 HEAD -- .claude/aiwf-native/doctrine/plan.md`, not reproduced). Note: the diff base is the update commit, so the plan.md deletions come from `3bd428f12` (after it).
review.md, changed: heading line "**The product stage** (operator rule 2026-11-23). Before grading, read `dev/PROJECT_OVERRIDES.md` § Product stage. ..." replaced by the "The product stage at QA" paragraph quoted above.

dev/PROJECT_OVERRIDES.md, added after the line "protection against overwriting from a stale open form ... stage before live users" (now ending with `;`):
```
+- the admin reset „Нулирай бизнес данните" (`resetBusinessData`, `silerax/src/lib/settings/admin/service.ts`): legacy code and
+  function, to be rewritten from scratch - not considered; a finding about it (a lock order, a deadlock, a missing step) is never
+  a blocker. Ledger: `dev/backlogs/LEDGER.md`, 2026-11-28.
+- a budget cap on paid calls (AI, OCR, other providers): no cap, no worst-case or dry-run stop, no code or test about a budget,
+  no question to the operator about a cap; when the provider's money runs out, the agent stops and says so; the spend is
+  recorded as a fact. A cap already in the code is removed when a ticket touches its file (operator rule 2026-11-28). Ledger:
+  `dev/backlogs/LEDGER.md`, 2026-11-28.
```

Not collected: the state of the doctrine blocks as of 2026-11-24 12:19 (before `3bd428f12`), i.e. the full wording of the two plan.md rules deleted that day (UNVERIFIED beyond the ledger row :768 and the diff headings).
