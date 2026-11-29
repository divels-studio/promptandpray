# Silerax (D:\Stratex) readiness evidence - collected 2026-11-29 (read-only)

Conventions. Paths are under `D:\Stratex\dev\backlogs\readiness\<ABBR>\` (plansDir = `dev/backlogs`, read in `D:\Stratex\.claude\aiwf-native\aiwf.config.json:201`). `file:line` = a line I opened. "Loss quote" = a verbatim sentence from the auditor's cell (property / evidence cell of the round file) that says what goes wrong; I did not judge whether it is a loss in the 0.3.25 sense. "none named" = the auditor's cell holds only a requirement or a plan-internal inconsistency and no sentence about what is stored, shown, refused or can fail (the nearest sentence is then given in the "asks" cell). That is my literal reading, not the COO's: for example PRCCD `round-1.md:39` prints the COO's own count "loss named 23 / no loss named 0", mine differs (2) - both are given.
Where a round file's blocker table is an abbreviated copy of the auditor's (QTYU), I quoted from the verbatim verdict file `round-N-verdict.txt` and give both lines.
Carried-OPEN rows of a later round are tabled and marked `carried`; rows marked `new` are the ones the round's own `BLOCKERS: n` line counts.

## 0. Which plans (item 1)

- `installedPluginVersion` became `0.3.25` at commit `3fb6e55a4`, 2026-11-24 12:19:27 +0200, "chore(pnp): update 0.3.24 -> 0.3.25 (migration 0050_audit-loss)" (found with `git log -S"0.3.25" -- .claude/aiwf-native/aiwf.config.json`). Current config: `aiwf.config.json:4` `"installedPluginVersion": "0.3.25"`, `:5` `"lastMigrationApplied": "0050_audit-loss"`.
- Folders under `readiness/` with round files dated on or after it (six, as the operator said): **PRCCB** (2026-11-24, 3 rounds), **PRCCC** (2026-11-25, 2), **PRCCD** (2026-11-26, 2), **PRCCE** (2026-11-27, 2), **QTYU** (2026-11-28, 2), **PRCR** (2026-11-28, 3). Archive/active locations: PRCCB `archive/101_PLAN_PRCCB_2026-11-25`, PRCCC `archive/103_PLAN_PRCCC_2026-11-26`, PRCCD `archive/104_PLAN_PRCCD_2026-11-27`, PRCCE `archive/105_PLAN_PRCCE_2026-11-27`, PRCR `archive/107_PLAN_PRCR_2026-11-29`, QTYU `active/QTYU`.
- Other post-install folders with NO round files (not readiness reviews): `readiness/D511/ledger.md:1` ("an ad-hoc one-ticket folder; no readiness pass"), `readiness/PREF/ledger.md` (code passes only, plan `archive/106_PLAN_PREF_2026-11-28`), `readiness/SGRD/ledger.md`, `readiness/NDIG/ledger.md` (not opened beyond existence).
- PRCCB's own ledger records that 0.3.25 arrived mid-planning (`PRCCB/ledger.md:19-27`): "The PnP release 0.3.25 arrived in the MIDDLE of this planning. Under 0.3.24: the doctrine preflight, the research, the operator's dialogs and DECISIONS D-01 - D-22. Then the operator paused the cycle for the release; `/pnp:update` 0.3.24 -> 0.3.25 was applied (`3fb6e55a`) ... Under 0.3.25: the planner brief ..., the planner, the gate, the pre-pass, readiness pass 1 (the blocker contract "a blocker names a loss") and everything after."

---

## 1. PRCCB (planned 2026-11-24; 3 passes; 3 revisions)

Planner (`archive/101_PLAN_PRCCB_2026-11-25/PLAN_PRCCB.md:235`, verbatim): `| pnp-measure | plan | PRCCB | planned by: COO claude-fable-5-2 - / planner claude-opus-5-5 high | readiness passes 3 | revisions 3 | pass 1: loss named 22 / no loss named 0 / rejected 0 | auditor tokens 279,604 (pass 1); 400,928 cumulative after pass 2; 506,271 cumulative after pass 3 - one Codex session, as the round headers print them | research and planner agents: research code 283,727; research tests / docs 203,412; planner 371,889 (first run), then 422,047, 423,741, 562,246, 630,553, 648,069 as each resumed run's completion report printed (whether a resumed figure is that run's or the agent's cumulative total the report does not say); runnability pre-pass 101,127 |`
Revisions between passes: revision 1 after pass 1, revision 2 after pass 2 ("the last of the cap", `round-2.md:51`), revision 3 after pass 3 on the operator's word, not re-audited (`round-3.md:11`).

### Round 1 (`round-1.md`)
Header (`round-1.md:3`): "codex, gpt-6.2-sol, xhigh, cold; tokens used 279,604 (as the wrapper printed); `BLOCKERS: 22 INFO: 6`; session `01a20d31-b6b2-7273-9a62-e54f0d7b880d`". Date 2026-11-24 (`round-1.md:5`, log name 20261124-125451). Counts: blockers 22, notes 6 (I1-I6). `round-1.md:5`: "Every BLOCKER row names a loss". `round-1.md:40`: "22 `fixed` (2 of them after the operator's dialog answers - B6, B7), 0 rejected, 0 deferred; INFO - 4 `note: land`, 2 `note: drop`."

| id | asks | loss quote | disposition | line |
|---|---|---|---|---|
| B1 | restrict transport-row table access to the app role on DEV/PROD | "those grants would let a company member bypass the purchase write gate, change billed figures, or release a truck claim." | fixed | round-1.md:9 |
| B2 | one lock order between transport save and company reset | "so PostgreSQL aborts one transaction." | fixed | :10 |
| B3 | server actions must check both purchase rights | "so a write-only session refused by the page can still create or edit an invoice and can list free transfers if it has transfers read." | fixed | :11 |
| B4 | define live transfer metadata exposed in purchase detail by permission scope | "The proposed join sends transfer IDs, unloading dates and locations to purchase readers, including readers with no transfers read or whose `own` scope excludes the truck." | fixed | :12 |
| B5 | source of location choices for the by-location workflow | "A user can see eligible trucks and still be unable to form their location group." | fixed | :13 |
| B6 | transfer with NULL plate: same outcome in picker and writer | "the writer copies NULL into a required, nonblank invoice-row column and the whole save rolls back." | fixed (asked) | :14 |
| B7 | explicit unit rule for grouped rate and tonnes | "causing a wrong group quantity and wrong billed trip amounts." | fixed (asked) | :15 |
| B8 | remove and re-add a truck in one edit | "so the immediate unique index refuses the replacement against that invoice's own existing claim." | fixed | :16 |
| B9 | both writers map unique violations | "A duplicate invoice number on edit therefore reaches the generic `UNKNOWN` path." | fixed | :17 |
| B10 | warnings confirmed must match rows server saves | "so the save can commit a discrepancy the operator never confirmed." | fixed | :18 |
| B11 | which selected trucks get a group rate across pages/filters | "Either can change which trips are billed at the entered rate." | fixed | :19 |
| B12 | tie behaviour for a hand row added during edit | "the new linked-row variant would replace its typed plate and quantity with the transfer’s values." | fixed | :20 |
| B13 | row order after remove + append | "makes the appended row appear before it in detail and edit." | fixed | :21 |
| B14 | trip arithmetic half-up and overflow bounds | "turning a save into a generic database error." | fixed | :22 |
| B15 | edit path after carrier deactivated | "so a paid invoice whose carrier picker is locked cannot even save a head-only correction." | fixed | :23 |
| B16 | note-form loader refuses transport invoices | "where the user can fill a draft that cannot save." | fixed | :24 |
| B17 | tenant proof must distinguish composite FK from parent RLS | "The planned refusal can stay green if the composite FK is removed." | fixed | :25 |
| B18 | tie-visibility proof must fail when a lock-query condition is dropped | "so the refusal and no-INSERT assertions can remain green with the condition missing." | fixed | :26 |
| B19 | detach proofs must observe row and row set | "Both stay green if the detach targets the wrong transfer, omits the company restriction, or writes the wrong value." | fixed | :27 |
| B20 | VAT and payable sync on edit must be observed | "can pass when valid VAT is omitted or an updated invoice leaves the payable at its previous amount." | fixed | :28 |
| B21 | detail alarm and visible rows from one state | "can return an unlinked row with no alarm on the same response." | fixed | :29 |
| B22 | alarm proof must separate it from `noOriginal` and excluded records | "so the clean invoice can still have the original-warning triangle." | fixed | :30 |

Notes (6): I1 closing-grep inventory omits sets (note: land, :31); I2 research function-level rows (note: drop, :32); I3 Drizzle schema vs SQL-owned delete action (note: land, :33); I4 acceptance greps are prose (note: drop, :34); I5 two specs in one invocation (note: land, :35); I6 name E2E readers (note: land, :36).

### Round 2 (`round-2.md`)
Header (`round-2.md:3`): "codex, gpt-6.2-sol, xhigh, resumed on pass 1's session `01a20d31-b6b2-7273-9a62-e54f0d7b880d` ... tokens used 400,928 cumulative over the session (as the wrapper printed; pass 1 alone 279,604, `round-1.md`); `BLOCKERS: 2 INFO: 4`, `CLOSED: 17 OPEN: 5`". Date 2026-11-24. Counts: blockers 2 new (N1, N2) + 5 carried OPEN (B2, B10, B14, B19, B22); closed 17; open 5; notes 4 (NI1-NI4). `round-2.md:51`: "Carried OPEN rows: 22 after pass 1 -> 5 after revision 1 ... of the 5 - 4 `fixed` in revision 2, 1 `rejected` (B2). New: N1 born of the revision, N2 a fact pass 1 did not open - both `fixed` in revision 2."

| id | asks | loss quote | disposition | line |
|---|---|---|---|---|
| B2 carried | hand-only create vs reset deadlock | "a hand-only create can still deadlock with reset." | rejected | round-2.md:10-11 |
| B10 carried | kept row's quantity check on a transfer deleted after form load | "can leave the row unlinked before the edit saves, without the operator confirming the required warning." | fixed | :19-20 |
| B14 carried | validator vs production writer arithmetic | "the prescribed `recalcPurchaseTotals` produces `10000000000000.00`, which overflows." | fixed | :24-25 |
| B19 carried | bulk detach proof checks SET and company only | "It remains green if the bulk writer drops `deleted_at IS NULL` and clears links from historical rows." | fixed | :30-31 |
| B22 carried | alarm proof, released row | "An active invoice with a released unlinked row would warn in detail while the list and filter exclude it." | fixed | :34-35 |
| N1 new | free-transfer reader visibility contract | "Rebuilding without that value exposes other users’ trucks and choices under `own`." | fixed | :41 |
| N2 new | carrier search permission boundary for `transport` scope | "The inherited `purchases.write OR deals.write` gate lets a deals-only session retrieve transporter-only records with EIK, VAT number and matched settlement" | fixed | :42 |

Notes (4): NI1 E2E fixture truck unit restore (note: land, :43); NI2 research lock map (note: drop, :44); NI3 closing-grep sets for note loader and supplier-origin reader (note: land, :45); NI4 alarm helper strict-type input (note: land, :46).

### Round 3 (`round-3.md`)
Header (`round-3.md:3`): "codex, gpt-6.2-sol, xhigh, resumed on the same session ... (the operator's word „пусни още един топъл пас"; a pass beyond the ceiling `review.plan.passes` = 2); tokens used 506,271 cumulative over the session ... `BLOCKERS: 0 INFO: 3`, `CLOSED: 5 OPEN: 1`". Date 2026-11-24. Counts: new blockers 0; closed 5; open 1 (B10); notes 3 (PI1-PI3).

| id | asks | loss quote | disposition | line |
|---|---|---|---|---|
| B10 carried | residual race: transfer delete after the unlocked read | "The edit then commits with an unlinked row the operator never confirmed." | fixed (D-30, not re-audited) | round-3.md:10-11 |

Notes (3): PI1 bigint literals under ES2017 (note: land, :22); PI2 tie-form test payload shape (note: land, :23); PI3 closing-grep set 10 (note: land, :24).

### PRCCB ledger.md - rows verbatim (`readiness/PRCCB/ledger.md`)
Line 5 header `| date | question | ruling | evidence pointer |`. Rows:
- :7 `| 2026-11-24 | The plan's abbreviation (`drafts/PRC/PHASES.md`: "its abbreviation is the operator's to give") | PRCCB - the operator's dialog answer „PRCCB (Препоръчано)" | this planning session, 2026-11-24 |`
- :8 `| 2026-11-24 | The boundary between phases 2 and 3 (`drafts/PRC/PHASES.md` § How firm the table is) and a returned truck | The deal's „с включен транспорт" - „Остава за фаза 3"; the alarm of a row with no transfer - „Във фаза 2"; a returned truck in the free transfers - „Предлага се" (dialog answers) | `drafts/PRCCB/DECISIONS.md` D-10, D-15, § Deferred 2 |`
- :9 `| 2026-11-24 | A transfer deleted while in a transport invoice; a transfer's quantity changed after it; the VAT of the head | „Редът остава без трансфер", „Остава както е фактурирано", „Както всяка фактура" (dialog answers) | `drafts/PRCCB/DECISIONS.md` D-06, D-07, D-09 |`
- :10 `| 2026-11-24 | A filter tick „С ред без трансфер" in the purchases list (the COO's offer, not added on its own) | In - the operator in chat: „направо го слагай тоя филтър" | `drafts/PRCCB/DECISIONS.md` D-15 |`
- :11 `| 2026-11-24 | The deliverable before the planner (`plan.md` project additions, § Planning lock): production code; the screen against the mockup shown as kept / from the real form / dropped / new; the ticket count; the passes - standard, lighter (no readiness), heavier (2 readiness) | Three tickets - „3 тикета (Препоръчано)": the table and the writers; the screen; the alarm and the filter. Standard - „Стандарт (Препоръчано)": one readiness pass (Codex), one code pass (Codex) per ticket, QA (Claude) on the two tickets with a screen; a second readiness pass only on his own word. The planner split (one planner per ticket) is not offered - under four tickets | this planning session, 2026-11-24 |`
- :13 `| 2026-11-24 | The planner's two screen questions after its first run: how a row with no transfer is tied on an edit; a carrier's purchases in the party dossier and in the list's supplier filter | „Отметка + бутон на реда (Препоръчано)"; „Да, и двете (Препоръчано)" (dialog answers) | `drafts/PRCCB/DECISIONS.md` D-23, D-24 |`
- :14 `| 2026-11-24 | Readiness round 1, the two rows that are what the user sees: B7 (a transfer in a unit other than the tonne), B6 (a transfer with no plate) | „Само тонове (Препоръчано)"; „Предлага се" (dialog answers) | `drafts/PRCCB/DECISIONS.md` D-26, D-27; `round-1.md` |`
- :15 `| 2026-11-24 | A second readiness pass after revision 1 (pass 1: 22 BLOCKERs, all `fixed`; the COO's named risk - the revision moves the lock order, the cloud grants of the new table and who sees a transfer's data) | Pass 2, resumed on pass 1's session - the operator's word „втори топъл пас"; its compensations: `round-1.md` carried verbatim, the folder re-read from disk, an independent consumer search | this planning session, 2026-11-24 |`
- :16 `| 2026-11-24 | A third readiness pass, beyond the ceiling `review.plan.passes` = 2, after revision 2 (the last of the cap; asked by the operator at the approval report, not proposed by the COO) | Pass 3, resumed on the same session - the operator's word „пусни още един топъл пас"; its compensations: `round-2.md` carried verbatim, the folder re-read from disk, an independent consumer search | this planning session, 2026-11-24 |`
- :17 `| 2026-11-24 | After pass 3 (0 new blockers, 1 carried row OPEN - B10's residual race, 3 notes): a third revision beyond the cap of two, or the approval with the residual recorded | Revision 3 - the operator's word „ревизия много ясно": the live planner lands D-30 and the three notes; not re-audited | `round-3.md`; `drafts/PRCCB/DECISIONS.md` D-30 |`
- :19-27 prose section "For the measurement row" (quoted in section 0 above); :29-59 prose "The five COO checks before readiness pass 1" (not reproduced; :59 `The mechanical gate: stamped (2026-11-24).`).
- Passes table: :65 `| 1 | 2026-11-24 | codex, gpt-6.2-sol, xhigh | cold | 279,604 | BLOCKERS: 22 INFO: 6 (`round-1.md`; 22 fixed, 4 notes landed, 2 dropped) | `01a20d31-b6b2-7273-9a62-e54f0d7b880d` |`; :66 `| 2 | 2026-11-24 | codex, gpt-6.2-sol, xhigh | resumed | 400,928 cumulative over the session | BLOCKERS: 2 INFO: 4; CLOSED: 17 OPEN: 5 (`round-2.md`; 4 open + 2 new fixed in revision 2, B2 rejected, 3 notes landed, 1 dropped) | `01a20d31-b6b2-7273-9a62-e54f0d7b880d` |`; :68 `| 3 | 2026-11-24 | codex, gpt-6.2-sol, xhigh | resumed | 506,271 cumulative over the session | BLOCKERS: 0 INFO: 3; CLOSED: 5 OPEN: 1 - B10's residual race (`round-3.md`) | `01a20d31-b6b2-7273-9a62-e54f0d7b880d` |`; :70 `After pass 2: revision 2 (the last of the cap). Pass 3, beyond the ceiling, ran on the operator's own word over revision 2.`
- Code/QA pass rows, line number and first cells only (rows continue with verdict text, not reproduced): :72 PRCCB-001 code pass 1, 2026-11-24, codex gpt-6.2-sol xhigh, cold, 239,479, "fail - 6 blockers, 3 required test notes"; :73 PRCCB-001 code pass 2, resumed, 326,092 cumulative, "fail - carried: 3 closed, 3 open ..."; :74 PRCCB-001 code pass 3, resumed, 350,109 cumulative, "pass-with-notes"; :75 PRCCB-002 code pass 1, 2026-11-25, cold, 232,582, "fail - 4 blockers"; :76 PRCCB-002 code pass 2, resumed, 277,382 cumulative, "fail - carried 4 + the note CLOSED; 1 new"; :77 PRCCB-002 QA, claude opus high, 84,395, "pass-with-notes"; :78 PRCCB-003 code pass 1, cold, 179,521, "fail - 1 blocker"; :79 PRCCB-003 QA, claude opus high, 60,368, "pass-with-notes". Events table :83-84 empty.

---

## 2. PRCCC (planned 2026-11-25; 2 passes; 2 revisions)

Planner (`archive/103_PLAN_PRCCC_2026-11-26/PLAN_PRCCC.md:316`, verbatim): `| pnp-measure | plan | PRCCC | planned by: COO claude-opus-5-5 - / planner claude-opus-5-5 high (an index planner and one planner per ticket, at once - the operator: „Индекс + по 1 на тикет") | readiness passes 2 | revisions 2 | pass 1: loss named 12 / no loss named 0 / rejected 0 | auditor tokens 334,224 (pass 1, cold); 452,023 cumulative after pass 2 (resumed) - one Codex session, as the round headers print them | research and planner agents: research code 154,253; research deal / alarms / tests 142,936; closing-grep count 225,084; planner index 235,632; planner PRCCC-001 306,683; PRCCC-002 303,663; PRCCC-003 273,185; PRCCC-004 189,618 (each the last figure its resumed runs' completion reports printed - whether cumulative the reports do not say); runnability pre-pass 92,237 |`
Revisions: revision 1 after pass 1 (`round-1.md:34` "Carried OPEN blockers into revision 1: 11 (B8 asked and answered)"), revision 2 after pass 2 (`round-2.md:30` "Carried OPEN into revision 2: 1 (B3 ...)").

### Round 1 (`round-1.md`)
Header (`round-1.md:3-5`): "Engine codex, model gpt-6.2-sol, effort xhigh, cold; tokens used 334,224; verdict `BLOCKERS: 12 INFO: 12`; session `01a2123c-61ba-7450-bb09-b71aa10b57ed`" ; brief "COVERED BY the operator's „Фаза 3 на PRC-C (Препоръчано)", 2026-11-25". Counts: blockers 12, notes 12.

| id | asks | loss quote | disposition | line |
|---|---|---|---|---|
| B1 | one truck-lock order for batch move and purchase save | "A purchase save can already hold A and be waiting for B, deadlocking one save." | fixed | round-1.md:9 |
| B2 | ownership check before invoice refusal on relink | "can return another owner’s plate and invoice status before the existing `own` write check." | fixed | :10 |
| B3 | exact scale check on agreed price | "PostgreSQL would round the accepted input on write." | fixed | :11 |
| B4 | dossier price at four decimals | "displays an agreed `1.2345` as `1.23` in the header." | fixed | :12 |
| B5 | deal action result union admits new code | "fails type-check against the explicit `DealActionResult.errorCode` union." | fixed | :13 |
| B6 | both transfer edit mounts must still build after props dropped | none named (nearest: "The edit page and the deal's edit dialog both consume `currencies`, `defaultCurrencyId` and `transporters` from that loader and pass them explicitly to the form.") | fixed | :14 |
| B7 | deals-list transport tile includes returned trucks | "The tile would omit billed costs that D-19 requires it to include." | fixed | :15 |
| B8 | transport totals keep cents through display | "can show `100000000000000.00` for a valid total of `99999999999999.99` even after exact BigInt summation." | asked | :16 |
| B9 | split-cost read one consistent snapshot | "The requested share disappears, and the specified equal-share fallback has a zero divisor if invoked." | fixed | :17 |
| B10 | money proof must separate stored amount from recalculation | "every tested surface could still pass using current unloaded weight." | fixed | :18 |
| B11 | rule for the dossier's "last transfer" date | "A newly returned truck can then replace the latest active transfer on screen" | fixed | :19 |
| B12 | normalise retired carrier hints before structure agreement | "A third counterparty then loses the remembered non-carrier mappings, manual clears and quality assignments, and can fall back to an embedding call." | fixed | :20 |

Notes (12): I1 count 38 vs 42 (note: land, :21); I2 closing searches omit contracts (note: land, :22); I3 research rows deal/transfer (note: drop, :23); I4 research purchase tie callers (note: drop, :24); I5 research PRCCC-002/003 (note: drop, :25); I6 research import RPC (note: drop, :26); I7 name retained RIR properties (note: land, :27); I8 zero-hit grep prefix (note: land, :28); I9 zero-hit checks reject required code (note: land, :29); I10 placeholder in unit command (note: land, :30); I11 reconcile resolved discovery (note: land, :31); I12 uncommitted D511 changes in worktree (note: drop, :32).

### Round 2 (`round-2.md`)
Header (`round-2.md:3-5`): "Engine codex, model gpt-6.2-sol, effort xhigh, resumed `01a2123c-61ba-7450-bb09-b71aa10b57ed` (the operator: „Да, втори топъл пас (Препоръчано)", 2026-11-25); tokens used 452,023 cumulative over the session; verdict `BLOCKERS: 3 INFO: 5`, `CLOSED: 11 OPEN: 1`". Counts: new blockers 3 (B13, B14, B15) + 1 carried OPEN (B3); closed 11; notes 5 (I13-I17).

| id | asks | loss quote | disposition | line |
|---|---|---|---|---|
| B3 carried | scale enforced before conversion in the form | "The new validator accepts and stores the rounded price." | fixed | round-2.md:11 |
| B13 new | one lock order for ticked and unticked deal moves | "Both paths lock only their own target deal, so moves to different targets can deadlock." | fixed | :21 |
| B14 new | contract totals: selection and cost read in one snapshot | "The contract shows zero for a truck whose invoice still exists." | fixed | :22 |
| B15 new | deal dossier handoff of transport total and missing-invoice count | none named (nearest: "The worklist names the page and both children but omits the handoff.") | fixed | :23 |

Notes (5): I13 closing count 15 lines (note: land, :24); I14 FORBIDDEN row expectation (note: land, :25); I15 literal grep commands (note: land, :26); I16 D-15(a) currency wording (fixed by the COO, :27); I17 nullable `is_active` in predicate (note: land, :28).

### PRCCC ledger.md - rows verbatim (`readiness/PRCCC/ledger.md`)
Rulings table (header :5): 
- :7 `| 2026-11-26 | PRCCC-004 Codex pass 2 blocker P2 (escalation trigger 2, tenancy): scope `getCompanyPrimaryCurrency`'s lookup to system and own-company currencies? | No - rejected as no defect: a company never creates a currency; it selects from the one system list and names its primary (operator: „добави „своя валута на фирма“ -> това не е предвидено и няма да се направи, фирмите избират валутите с които че работят в настройки и посочват основната. В бъдеще ще има превалутиране и курсове за избраните от фирмата валути, но това е всичко. Неможе фирма да създаде валута която сама си избере"); the COO's check: no code inserts into `currencies`, the seed inserts only `company_id NULL` rows (`supabase/seed.sql:65-70`) | `.aiwf/PRCCC-004-review-verdict-pass2.txt` -> `readiness/PRCCC/PRCCC-004/` |`
- :8 `| 2026-11-25 | The five COO checks before the paid pass (`plan.md` project additions) | (1) 4 tickets, 4 read whole. (2) Opened: `transport/visibility.ts:33-44` (the one composer), `transport/service.ts:49-64,96-134` (the taken rule; the lock with no re-read - 001 adds it), `deals/service.ts:1517-1521` (FOR NO KEY UPDATE), `transfers/service.ts:344,354,365` (physical list, tonnes, free), the transfer currency's sole transport use (`transfer-form.tsx:930`, `transfers/service.ts:591`). (3) Money played: 25.920 t x 12 = 311.04; split 35.240 t x 21 = 740.04 -> 416.22 + 323.82; unloaded later 35.000 (19.580 / 15.420) -> 414.01 + 326.03 = 740.04 (remainder cent to the larger fraction), mismatch alarm on; two currencies -> two sums; cancel -> released, no cost, alarm back; hand row -> invoice only; returned -> counts (D-19). (4) 11 closing-grep sets + the Set 3 addendum, counted at `99965ec8`. (5) Each ticket alone: 001 tick with today's figures; 002 columns unread; 003 dropped; 004 alarms - no broken screen. | this row |`
- :9 `| 2026-11-25 | The import-path baseline rule (`plan.md` project additions, "A plan that replaces a path records the old path's behaviour first") applies to PRCCC-003 (a mappable field leaves) | the baseline is the measured RIR instrument - `src/lib/import-core/__eval__/rir-baseline.json`, `rir-baseline-v3.json` and `src/lib/import-core/__tests__/rir-baseline-compare.test.ts`; 003 may move only the carrier's entries (its item 18, Risk threshold); the import path's named E2E specs run at the landing | `tickets/PRCCC-003.md` item 18 |`
- :10 `| 2026-11-25 | The import path's named spec at the landing (the baseline rule above) | run after the executing session had ended and on the operator's „пускай си тестовете, средата е свалена" (the first stack check stopped by him: „а забрави ли че има активна сесия"): `up.ps1` with a build (the build of 12:50 was older than the code commit of 13:00), then `import-learning-loop.authenticated.spec.ts` at HEAD `38fdcc4e` - 5 passed (1.8m), exit 0 | `landing-import-learning-loop.log` |`
- :11 `| 2026-11-25 | The second measurement of the planner split (`readiness/PRCF/ledger.md` § Rulings, PRCF's single planner: 5 tickets, 33 min, 492,188 tokens) | PRCCC: one index planner + four ticket planners at once, 4 tickets; tokens as their last completion reports printed - index 235,632, 001 306,683, 002 303,663, 003 273,185, 004 189,618 (the reports do not say whether resumed figures are cumulative); wall time not measured | `PLAN_PRCCC.md` § Measurements |`
- :12 `| 2026-11-25 | The deliverable before the planner (`plan.md` project additions, "The deliverable is agreed before the planner") | 4 tickets - „4 тикета (Препоръчано)"; one readiness pass (Codex), one Codex code pass per ticket, QA on the tickets with a screen; the tickets written by an index planner and one planner per ticket - „Индекс + по 1 на тикет (Препоръчано)" (the second measurement beside `readiness/PRCF/ledger.md` § Rulings) | the dialog of 2026-11-25; `drafts/PRCCC/DECISIONS.md` D-14 |`
Passes table (header :16):
- :18 `| 2026-11-25 | readiness 1, cold | codex gpt-6.2-sol xhigh | `01a2123c-61ba-7450-bb09-b71aa10b57ed` | BLOCKERS 12, INFO 12; tokens 334,224 | `round-1.md`; brief `.aiwf/PRCCC-review-brief-pass1.txt` |`
- :19 `| 2026-11-25 | readiness 2, resumed (the operator: „Да, втори топъл пас (Препоръчано)") | codex gpt-6.2-sol xhigh | `01a2123c-61ba-7450-bb09-b71aa10b57ed` | BLOCKERS 3, INFO 5, CLOSED 11, OPEN 1; tokens 452,023 cumulative | `round-2.md`; brief `.aiwf/PRCCC-review-brief-pass2.txt` |`
- Code/QA rows (line + first cells only): :20 PRCCC-001 code 1 cold, 245,076, "fail - blockers 2"; :21 PRCCC-001 code 2 resumed, 577,704 cumulative, "fail"; :22 PRCCC-001 code 3 resumed, 641,234 cumulative, "fail ... the cap of 2 rounds exhausted"; :23 PRCCC-001 code 4 resumed, 680,151 cumulative, "pass-with-notes"; :24 PRCCC-001 QA 1 claude opus high "pass"; :25 PRCCC-002 code 1 cold 257,835 "fail - blockers 2"; :26 PRCCC-002 code 2 resumed 545,269 cumulative "pass-with-notes"; :27 PRCCC-004 code 2 resumed 227,864 cumulative "fail - 1 blocker ... REJECTED"; :28 PRCCC-004 code 1 cold 156,347 "pass-with-notes"; :29 PRCCC-003 code 1 cold 214,921 "fail - blockers 3"; :30 PRCCC-003 code 2 resumed 244,249 cumulative "pass-with-notes"; :31 PRCCC-003 QA 1 "pass-with-notes"; :32 PRCCC-002 QA 1 "pass-with-notes".
- Events: :38 `| 2026-11-25 | `dev/PROJECT_OVERRIDES.md` § Hard rules (SELECTs are the COO's own) | catch | the host's auto-mode classifier refused the COO's read-only PROD SELECT written with a `PGOPTIONS` prefix and three `-c` queries; the same SELECT in the recorded one-query form `psql "$prod" -X -A -t -c ...` ran on the operator's „да" |`

---

## 3. PRCCD (planned 2026-11-26; 2 passes; 2 revisions)

Planner (`archive/104_PLAN_PRCCD_2026-11-27/PLAN_PRCCD.md:195`, verbatim): `| pnp-measure | plan | PRCCD | planned by: COO claude-fable-5-2 - / planner claude-opus-5-5 high | readiness passes 2 | revisions 2 | pass 1: loss named 23 / no loss named 0 / rejected 0 | auditor tokens 268,879 (pass 1, cold) + 241,637 (pass 2, cold) | research and planner agents: research 220,809 + 232,414; samples measurement 254,118; AI-read cost measurement 135,666; planner 629,892; runnability pre-passes 151,601 + 129,541 (subagent tokens as their completion reports print them) |`
Revisions: revision 1 after pass 1 (`round-1.md:41` "Revision 1 follows"), revision 2 after pass 2 (`round-2.md:57` "Revision 2 follows ... the last the cycle allows. No pass 3").

### Round 1 (`round-1.md`)
Header (`round-1.md:3`): "Pass 1: engine codex, model gpt-6.2-sol, effort xhigh, cold; tokens used 268,879; verdict `BLOCKERS: 23 INFO: 6`; session `01a21732-8b4f-7ef2-97f0-29fe65f1f6ec`". Date 2026-11-26. Counts: blockers 23, notes 6. `round-1.md:39`: "Counted by kind (the COO's, for the index's Measurements): loss named 23 / no loss named 0 / rejected 0. Of the 23: 4 fall with the operator's decision that no transfer plate is corrected (B1, B5, B6, B10 in part); 3 with the files' own table (B2, B4, B22); 16 are closed by a property written into the tickets."

| id | asks | loss quote | disposition | line |
|---|---|---|---|---|
| B1 | correction on split truck vs admin bulk lock order | "so they can hold a lower-ID part while waiting for its parent and deadlock the save." | asked (fixed by removal) | round-1.md:7 |
| B2 | reimport after reset downloadable | "so a new purchase can link to a missing file." | fixed | :8 |
| B3 | download action scoped to current company | "so permissions from the selected company can be used to read a foreign file path and return it in a signed URL." | fixed | :9 |
| B4 | attached files bound to the accepted carrier upload | "This can put the wrong source document on an invoice and expose it through purchases read." | fixed | :10 |
| B5 | transport edit page keeps compiling with new prop | none named (nearest: "The edit page mounts the same component.") | fixed | :11 |
| B6 | correction offered only for writable trucks | "Accepting that offer then causes the entire purchase save to be refused." | fixed by removal | :12 |
| B7 | retry keeps carrier plate and billed quantity | "The service then bills the newly accepted locked quantity even if it differs from the carrier’s trip." | fixed | :13 |
| B8 | collision resolution keeps billed quantity | "Selecting the remaining 20 t truck then saves 20 t for the 30 t trip." | fixed | :14 |
| B9 | path to save a trip with unreadable plate | "The row table offers removal but no plate entry." | fixed | :15 |
| B10 | corrected plate nonempty canonical | "The new writer can then replace a valid transfer plate with an empty value." | fixed | :16 |
| B11 | suffix rule single answer | "so confirming a transfer with suffix `HT` can save the list’s bare `A8995` and offer to strip the transfer’s suffix." | fixed | :17 |
| B12 | read VAT vs stored total visible | "so the confirmed invoice can owe a different amount from the document." | fixed | :18 |
| B13 | arithmetic message identifies a real discrepancy | "It can make the same claim for Excel, which has no invoice base." | fixed | :19 |
| B14 | blank page vs provider failure in carrier OCR | "A blank page can therefore reject an otherwise readable scan, and an all-blank upload returns `READ_FAILED` instead of `NO_TEXT`." | fixed | :20 |
| B15 | six-page limit when page count unknown | "The plan leaves that branch without a limit or refusal." | fixed | :21 |
| B16 | upload size limit reaches action or named refusal | "so a PDF allowed by the plan can fail before the app can respond." | fixed | :22 |
| B17 | OCR page must fit Vision request | "A rendered PNG above roughly 7.5 MB exceeds the 10 MB JSON limit independently of the uploaded PDF’s size." | fixed | :23 |
| B18 | Preview check needs a deployable build | none named (nearest: "The planned sequence leaves no PRCCD-003 code for Preview to build.") | fixed | :24 |
| B19 | fixture acceptance detects wrong per-trip rates | "Swapping different rates between equal-quantity trips preserves those assertions while assigning the wrong amounts to both transfers." | fixed | :25 |
| B20 | sample 007 proof exercises recorded behaviour | "It stays green if the unmodified 007 response never produces a recomputation" | fixed | :26 |
| B21 | no-paid-call proof detects live Vision | "so the test stays green if Vision runs live while OpenAI stays stubbed." | fixed | :27 |
| B22 | repeated file within one upload | "A successful read can therefore leave a purchase with an unsavable attachment payload." | fixed | :28 |
| B23 | paid recording enforces $1 cap before next charge | "one page-read call alone permits $0.64 in output charges." | fixed | :29 |

Notes (6): I1 count 120 vs 125 (note: land, :30); I2 closing inventory omits sets (note: land, :31); I3 research rows (note: land, :32); I4 prerequisite completed during review (note: land, :33); I5 prose greps (note: land, :34); I6 reset listed twice / stale server (note: land, :35).

### Round 2 (`round-2.md`)
Header (`round-2.md:3`): "Pass 2: engine codex, model gpt-6.2-sol, effort xhigh, COLD (the operator's word: „втори студен пас"); tokens used 241,637; verdict `BLOCKERS: 16 INFO: 5` / `CLOSED: 16 OPEN: 7`; session `01a21752-a94b-7301-9eb6-9df59a9e4143`". Date 2026-11-26. Counts: new blockers 16 (B24-B39) + 7 carried OPEN (B2, B4, B7, B10, B14, B21, B23); closed 16 (B1, B3, B5, B6, B8, B9, B11, B12, B13, B15, B16, B17, B18, B19, B20, B22 - listed at :7,9,11,12,14,15,17,18,19,21,22,23,24,25,26,28 as "CLOSED", not tabled here); notes 5 (I7-I11). The table cells in the file for carried rows are prefixed "OPEN. Class N." `round-2.md:55` (COO): "13 are fixed in revision 2 (D-23), 1 is rejected (B33), 9 are not built on the operator's word (D-22; B24 also a roadmap line)."

| id | asks | loss quote | disposition | line |
|---|---|---|---|---|
| B2 carried | local signer needs `origin` | "the resulting files still cannot be downloaded on the supported local storage profile." | fixed | round-2.md:8 |
| B4 carried | claim the complete file set of one read | "They still let one user attach a subset of an upload or combine files from several successful reads." | asked (not built, D-22) | :10 |
| B7 carried | retry keeps confirmed multi-transfer trip quantity | "A 30 t trip expanded into 10 t and 20 t rows can become a 30 t hand row plus the surviving 20 t tick when only the 10 t transfer changes." | fixed | :13 |
| B10 carried | invalid imported plate must fail schema | "the installed Zod accepts a failed imported branch through the ordinary ticked branch and strips the plate." | fixed | :16 |
| B14 carried | blank page vs per-image error | "The revised carrier path treats that error as blank and can proceed with the rest of the document." | fixed | :20 |
| B21 carried | provider-spy proof on the successful binding | "which stays green if the bound path makes an extra live Vision call." | asked (not built) | :27 |
| B23 carried | $1 preflight uses an estimate as upper bound | "leaves how to account for a billed response that ends in a reader refusal unspecified." | asked (not built) | :29 |
| B24 new | purchase attachment permissions on generic storage routes | "A current member who knows an attachment path can renew download access after losing purchases read, or obtain write access to replace the bytes retained as invoice evidence." | asked (not built, roadmap line) | :30 |
| B25 new | reset vs fresh imports downloadable | "A carrier upload can insert fresh file rows between those steps, after which the sweep removes their objects." | asked (not built) | :31 |
| B26 new | refused upload leaves consistent archival result | "A failure on the second object upload or the DB insert leaves earlier objects behind." | asked (not built) | :32 |
| B27 new | malformed upload reaches a named refusal | "leaving non-file entries and corrupt PDF, image and Excel bytes without a specified exception path." | fixed | :33 |
| B28 new | PDF render bounded before bitmap allocation | "so a small one-page PDF with large page dimensions can terminate the read before that check." | asked (not built) | :34 |
| B29 new | stalled provider gives named refusal within route budget | "The host can end the action before it can return its refusal." | asked (not built) | :35 |
| B30 new | Excel trip dates native `Date` | "The specified parser drops them and matching falls back to chronological order." | fixed | :36 |
| B31 new | Excel upload preserves trips or discloses partial list | "The carrier path can accept a partial list with no invoice base to expose the missing trips." | asked (not built) | :37 |
| B32 new | Excel trip once and in sheet order | "A repeated index can add the same charge twice without an Excel base comparison." | fixed | :38 |
| B33 new | distinguish non-carrier sheet from empty carrier sheet | "The carrier can no longer apply the specified `NOT_A_CARRIER_LIST` refusal." | rejected | :39 |
| B34 new | held-back trip leaves other matches intact | "A row with readable plate and quantity but missing rate can collide with a complete multi-transfer trip and strip that trip’s entire candidate set." | fixed | :40 |
| B35 new | missing plate digits never auto-tie | "the first pile test can treat the two empty keys as a match and auto-tick on quantity alone." | fixed | :41 |
| B36 new | replacing an accepted import must not mix reads | "Replacing invoice A with an Excel list leaves the previous number, date and base populated under the rule to set fields only where read, while the rows and file IDs now come from the Excel upload." | fixed | :42 |
| B37 new | read with VAT but no base leaves form usable | none named (nearest: "The helper immediately parses the base as a numeric operand.") | fixed | :43 |
| B38 new | manual selection respects imported transfers | "`addGroup` can then add the same truck again and make the purchase fail its duplicate-transfer validation." | fixed | :44 |
| B39 new | carrier-selection proof independent of AI reply | "It stays green if the reader substitutes the recipient’s EIK." | fixed | :45 |

Notes (5): I7 consumer sets (note: land, :46); I8 research table (note: land, :47); I9 E2E cleanup (note: land, :48); I10 reset repair independently shippable (note: land, :49); I11 reset inventory metadata (note: land, :50).

### PRCCD ledger.md - rows verbatim (`readiness/PRCCD/ledger.md`)
Rulings (header :5), readiness-related rows; all verbatim:
- :7 `| 2026-11-26 | The deliverable, before the planner (`plan.md` project additions, "The deliverable is agreed before the planner"): the import flow as shown - the upload in the existing transport screen, one wait, the head filled, the rows arriving ticked with a label | the operator: „Да, така (Препоръчано)" (dialog) | `drafts/PRCCD/DECISIONS.md` D-01 |`
- :8 `| 2026-11-26 | Where the user finds the uploaded files | the operator: „На самата покупка (Препоръчано)" (dialog) - no history page | D-11 |`
- :9 `| 2026-11-26 | Which plate the row keeps when the list's plate differs from the transfer's | the operator: „Описа е истината, това съм го казал вече, на потребителя му се вади съобщение и се пита дали да се коригира номера на трансфера. Номерата на трансферите идват от справки на клиент и там сса възможни грешки. Ако в описа има само А8995 а в трансфера има букви след цифрите, се записват А8995HT." (dialog) | D-07 |`
- :10 `| 2026-11-26 | How many tickets; the auditor passes (one readiness pass on the plan, one code pass per ticket, QA where there is a screen) | the operator: „3 тикета (Препоръчано)" (dialog) | D-16 |`
- :11 `| 2026-11-26 | The limit of the reading (the threshold), shown with the samples' measurement before the dialog | the COO's, on the operator's word of the same day („това е твоя работа, но като реална преценка и с мое знанеие"); no objection in the dialog that followed | D-05; `measurement/samples.md` |`
- :13 `| 2026-11-26 | The five COO checks before the paid readiness pass (`plan.md` project additions) | (1) 3 tickets, 3 read whole, the index too; the D-19 notes re-read in PRCCD-003. (2) The code claims of DECISIONS opened by the COO: `lib/purchases/service.ts:2997-3052`, `import-core/adapters/ocr-adapter.ts:276-387`, `ai-reader/read-spec.ts:10-18`, `db/schema/imports.ts:119`, `lib/transport/plate.ts:67-97`, `lib/transfers/service.ts:165-172, 2652-2689`, `lib/transport/free-transfers.ts:73-92`, `supabase/migrations/00013_import_ai.sql:105-116`, `next.config.ts:46-49`, `lib/parties/supplier-search-action.ts:100`; PROD by the COO's SELECTs (R35, D-19 (f)). (3) The money played: D-19 (h) - 35.240 x 21 = 740.04 = 416.22 + 323.82; the half-cent case 0.02 + 0.02 against 0.03, shown by the sum against the base. (4) The name search: the index's closing greps - 125 hits in 9 files, plus `TransportSaveWarning` 16, `callVisionApi` 7, `includedTransportTruckSql` 5. (5) Each ticket alone: after 001 and after 002 the code compiles and nothing a user sees changes; 003 is whole. The runnability pre-pass: no command that cannot run or cannot fail. | `drafts/PRCCD/` at stamp `readiness/PRCCD/stamp.json` |`
- :15 `| 2026-11-26 | Round 1, B1: is the plate correction offered for a split truck | the operator: „Няма никъде да сменяме номерата на трансферите, вадим само предупреждение за потребителя" (dialog) - no transfer plate is changed anywhere; it replaces his earlier answer's question to correct the transfer | D-20; D-07 (b), (c), D-10, D-12 amended |`
- :16 `| 2026-11-26 | A second readiness pass after the revision (the trigger: tenancy and concurrency after a substantive revision) | the operator: „втори студен пас, 23 блокера са скандално много - би предния рекорд от 22 блокера, няма как на 23 блокера да пуснеш топъл пас" (dialog) - pass 2, cold | `round-1.md` |`
- :17 `| 2026-11-26 | The five COO checks before readiness pass 2 (after revision 1 and two notes-only handoffs) | (1) 3 tickets and the index read whole again after the revision. (2) The code claims of D-20 / D-21 opened by the COO: `settings/admin/service.ts:30-92, 322-383` (the reset's locks, deletes and file prefixes), `lib/purchases/service.ts:2997-3052`; PROD's `import_files` by SELECT (23 Excel files, the largest 34,756 bytes); the samples' sizes by listing (the largest 1,956 KB). (3) The money: no decision of the revision moves money; D-19 (h) stands as played. (4) The name search: the index's closing greps re-counted by the planner at `6bce837c` - 117 occurrences in 9 files - and the consumer sets of `PurchaseDetail`, `PurchaseActionResult`, `deletePurchase`, `resetBusinessData`, the help categories. (5) Each ticket alone: unchanged - 001 and 002 show nothing; 003 is whole and writes no transfer. Read this time for a wrong input, two companies and a retry: one finding of the COO's own (a PDF rendered whole before its page count), landed. The runnability pre-pass: one command that could not fail and one that did not parse in PowerShell, both landed. | `drafts/PRCCD/` at stamp `readiness/PRCCD/stamp.json`, HEAD `7d8be046` |`
- :18 `| 2026-11-26 | Round 2: nine findings the COO read as beyond "a level that lets the work be done" (B4, B21, B23, B24, B25, B26, B28, B29, B31) - built in this plan or not | the operator: „Не се строят (Препоръчано)" (dialog); B24 (the generic file-signing routes) a roadmap line at the landing | D-22; `round-2.md` |`
- :19 `| 2026-11-26 | A third readiness pass after revision 2 | the operator: „Без пас 3 (Препоръчано)" (dialog) - the COO re-reads the folder; each ticket takes its own code audit | D-23; `round-2.md` |`
- :20 `| 2026-11-26 | Where the COO's account of why two passes returned 23 rows each is kept | the operator: „целия този анализ да влезе при измерванията в края на плана" (chat) | the index's `## Measurements`, written at the approval |`
- :21 `| 2026-11-26 | The plan's approval, after the approval report (3 tickets, 2 passes, 2 revisions, D-22's nine not built, no pass 3) | the operator: „одобрявам плана" (chat) - also the word for PRCCD-001's one billed recording run (D-19 (e)) | `archive/104_PLAN_PRCCD_2026-11-27/PLAN_PRCCD.md` § Measurements |`
- :22-37 code-pass rulings (PRCCD-001/002/003, escalations D-24..D-29): line + first cells only, rows continue (not reproduced): :22 "PRCCD-001 code pass 1, B3: an excess-scale figure ... - the operator: „Не (Препоръчано)""; :23 "PRCCD-001 code pass 1, B7: ... 1904 date system ... „Не (Препоръчано)""; :24 verification pass 2 PRCCD-001 „Да, pass 2""; :25 PRCCD-002 pass 2 „Да, ревизия 2""; :26 PRCCD-002 B1 -> D-25; :27 „Без ревизия 3"; :28 „Без pass 3"; :29 PRCCD-003 B1 policies „Остава по фирма"; :30 PRCCD-003 B4(b); :31 „Да, одит №2"; :32 „Да, одит №3"; :33 PRCCD-003 pass 3 B4 -> D-27 (VAT switch); :34 pass 4 -> D-28 ("ONE READ PER FORM"); :35 pass 5 cold; :36 `After PRCCD-003 code pass 5 (cold, `fail` - 4 blockers) ... the COO: stop 003, close the plan at 002 ... D-29`; :37 PRCCD-001 mid-ticket -> D-24 „Да, кодът да определя редовете".
Passes table (header :41): :43 `| 2026-11-26 | readiness 1 | codex gpt-6.2-sol xhigh | cold | 268,879 | BLOCKERS: 23 INFO: 6 | `01a21732-8b4f-7ef2-97f0-29fe65f1f6ec` | `PRCCD-readiness-brief-pass1.txt` (this folder) |`; :44 `| 2026-11-26 | readiness 2 | codex gpt-6.2-sol xhigh | cold (the operator's word) | 241,637 | BLOCKERS: 16 INFO: 5 / CLOSED: 16 OPEN: 7 | `01a21752-a94b-7301-9eb6-9df59a9e4143` | `PRCCD-readiness-brief-pass2.txt` (this folder) |`; code-pass rows :45-:53 (PRCCD-001 code 1 cold 182,039 "fail - 9 blockers"; 001 code 2 resumed 268,014 "fail"; 002 code 1 cold 132,937 "fail - 1 blocker"; 002 code 2 resumed 180,644 "fail"; 003 code 1 cold 210,958 "fail - 7 blockers"; 003 code 2 resumed 266,497; 003 code 3 resumed 295,448; 003 code 4 resumed 321,668; 003 code 5 cold 228,704 "fail - 4 blockers") - first cells only.
Events: :59 `| 2026-11-26 | `plan.md` project additions, "Five COO checks before a paid readiness pass" | violation - the five checks were written and readiness pass 1 still returned 23 blockers with a named loss: the checks read the decisions and the arithmetic, not a wrong input (a blank page, an empty plate, a file twice), the rights of a user in two companies, or a retry after a refused save | `round-1.md` |`; :60 `| 2026-11-26 | the operator on rules | operator-correction - asked whether "a cold pass 2 after that many blockers" is a rule from now on: „не искам правила, няма нужда от тях, никой не ги чете" - for this plan only, no rule written | this row |`

---

## 4. PRCCE (planned 2026-11-27; 2 passes; 2 revisions)

Planner (`archive/105_PLAN_PRCCE_2026-11-27/PLAN_PRCCE.md:81`, verbatim): `| pnp-measure | plan | PRCCE | planned by: COO claude-opus-5-5 - / planner claude-opus-5-5 high | readiness passes 2 | revisions 2 | pass 1: loss named 13 / no loss named 0 / rejected 1 | auditor tokens 312,506 (pass 1, cold) / 686,780 cumulative (pass 2, resumed) | research and planner agents 109,762 + 122,015 (research A, B) + 65,505 (canon scan) + 75,752 (runnability pre-pass) + 307,160 (planner, its last completion report) |`
Revisions: revision 1 after pass 1 (`round-1.md:34` "Revision 1 landed them all (re-stamped). No pass 2 - the operator's word above" - the operator then asked for pass 2, `ledger.md:18`), revision 2 after pass 2.

### Round 1 (`round-1.md`)
Header (`round-1.md:3-5`): "Codex `gpt-6.2-sol`, effort xhigh, cold, 312,506 tokens (the wrapper's `codex-review: tokens used`), `BLOCKERS: 14 INFO: 10`; session `01a21c74-a170-7932-bfea-754faab25267`". Date 2026-11-27. Counts: blockers 14, notes 10. `round-1.md:34`: "Disposition: fixed 11, asked 3 (B1 -> rejected by D-48; B7 -> fixed by D-49; B2 -> admitted by the operator, D-50 (1)); every INFO `note: land`."

| id | asks | loss quote | disposition | line |
|---|---|---|---|---|
| B1 | import vs business reset race | "The sweep can then remove those objects and the save can still claim their rows." | asked (rejected by D-48) | round-1.md:9 |
| B2 | file-lock order for overlapping claims | "so a save can deadlock instead of receiving the promised invalid-file refusal." | asked (admitted, D-50 (1)) | :10 |
| B3 | rejected-claim proof detects partial commit | "so the test can pass even if the purchase, rows, payable, or partially claimed files survive the refusal." | fixed | :11 |
| B4 | reset proof detects delete crossing company boundary | "It stays green if either `company_id` predicate is removed, even though an owner with access to two companies could lose both companies’ file records." | fixed | :12 |
| B5 | migration proof soft-deletes a live file as `app_user` | "It can pass if the UPDATE policy rejects the live-to-deleted transition, which would roll back deletion of an imported purchase." | fixed | :13 |
| B6 | carrier-match proof detects ineligible party | "It stays green if the identifier branch is joined to those eligibility conditions with `OR`, allowing an ineligible party to populate the invoice supplier." | fixed | :14 |
| B7 | step 2 shows per-trip amount discrepancies | "so a bad trip amount can go unmarked when differences cancel in the aggregate or when Excel supplies no invoice base." | asked (fixed by D-49) | :15 |
| B8 | set summary/warning uses stored cents | "Two 0.500 t trucks at 0.03 total 0.04 in storage but show 0.03 on the mockup, suppressing the discrepancy warning against a 0.03 base." | fixed | :16 |
| B9 | truck claimed by one draft row not selectable on another | "The operator can pick the same truck twice and reach a duplicate-transfer refusal only at save." | fixed | :17 |
| B10 | form keeps save state until request resolves | "A user can start another import while the earlier save is in flight and lose the new draft when the earlier save redirects." | fixed | :18 |
| B11 | upload refuses selection over six pages across drops | "the seventh page and its trips disappear silently." | fixed | :19 |
| B12 | which date/place the form shows for an imported trip | "The ticket leaves the Writer to decide whether an untied read or retry loses the trip’s date and place." | fixed | :20 |
| B13 | plate warning covers every tied truck | "Following the mockup can hide a later member’s differing plate or leave the user with no warning for a truck whose plate is missing." | fixed | :21 |
| B14 | retry proof fails on plate-only change | "The old plate-refresh behavior could survive while the named quantity retry and removal checks pass." | fixed | :22 |

Notes (10): I1 closing counts (:23), I2 closing inventory omits sets (:24), I3 scoped unit line (:25), I4 research rows (:26), I5 dispatch-base placeholder (:27), I6 greps cannot establish acceptance (:28), I7 stack prerequisite (:29), I8 legacy reset repair independent (:30), I9 reset retained metadata (:31), I10 marker cleanup of unclaimed rows (:32) - all `note: land`.

### Round 2 (`round-2.md`)
Header (`round-2.md:3-6`): "Codex `gpt-6.2-sol`, effort xhigh, resumed session `01a21c74-a170-7932-bfea-754faab25267` (on the operator's „искам втори топъл пас"), 686,780 tokens cumulative over the session (the wrapper's figure; pass 1 was 312,506), `BLOCKERS: 3 INFO: 5`, `CLOSED: 12 OPEN: 1`". Date 2026-11-27. Counts: new blockers 3 (B15-B17) + 1 carried OPEN (B9); closed 12 (+ B1 REJECTED); notes 5 (I1-I5 of round 2).

| id | asks | loss quote | disposition | line |
|---|---|---|---|---|
| B9 carried | undo of a partial set | "Applying ordinary candidate filtering can offer a 10 t confirmation for a 30 t trip." | asked (fixed by D-51) | round-2.md:18 |
| B15 new | ordered claim vs reset's DELETE of staged files | "Both then wait on the other file and PostgreSQL aborts one operation." | rejected | :24 |
| B16 new | display of unreadable list amount | "the existing money formatter would show it as zero." | asked (fixed by D-52) | :25 |
| B17 new | per-truck plate warning uses saved-row suffix rule | "A shared comparison or payload plate can produce a false warning or store the first truck’s suffix on the second row." | fixed | :26 |

Notes (5): I1 build-and-start sequence (note: land, :27); I2 Playwright invocations (:28); I3 unit consumers of `PurchaseDetail` (:29); I4 research gaps (:30); I5 closing counts match, descriptions stale (:31).

### PRCCE ledger.md - rows verbatim (`readiness/PRCCE/ledger.md`)
Rulings (header :5):
- :7 `| 2026-11-27 | The deliverable, before the planner (`plan.md` project additions, "The deliverable is agreed before the planner"): the form - a mockup of the screens in the playground first, then the plan from it | the operator: „искам заедно с планирането да се маправи мокъп на екраните по който ще се работи в плейграунда, свгашния мокъп за тр факрира не се пипа" (word); „Първо мокъпът (Препоръчано)", „Като предишния (Препоръчано)" (dialog) | `7cd88e90`, `89f5ee5e`; D-41 |`
- :8 `| 2026-11-27 | How many tickets; the auditor passes (one readiness pass, one Codex code pass per ticket, QA for the screens ticket) | the operator: „2 тикета (Препоръчано)" (dialog) | D-37 |`
- :9 `| 2026-11-27 | Four cases the UI can settle (`ORCHESTRATOR.md` project additions, "A case the UI can settle is settled with the operator"): the steps, a refused read, the files' history, an invoice number over 64 characters | the operator: „Със стъпки (Препоръчано)", „Причина + нов файл (Препоръчано)", „Да, пази ги (Препоръчано)", „Празно + бележка (Препоръчано)" (dialog) | D-30, D-32, D-34, D-35 |`
- :10 `| 2026-11-27 | The trucks changed between the read and the save (the last cold pass's P1 of PRCCD-003) | the operator: „Редовете стават „Без трансфер" (Препоръчано)" (dialog) | D-36 |`
- :11 `| 2026-11-27 | The mockup's remarks while looking | the operator: „оставяме го така, редизайна ще го оправи" (the summary strip); „Нов импорт отваря нова празна форма - тази не се допълва. - >това не ми трабва"; „чиповете под номера намерен и без трансфер като отделна колона"; „Чип + триъгълник (Препоръчано)" (dialog); „бутоните в края на страницата да са стики, искам го едно към едно с импрт на трансфери" | D-33 |`
- :12 `| 2026-11-27 | Canon <-> mockup differences (`plan.md` project additions) - four, each by the register | the operator: „По регистъра (Препоръчано)" x2, „В първа колона", „Бутон и без оцветяване (Препоръчано)" (dialog); no exception, the register unchanged; the mockup corrected `89f5ee5e` | D-44 |`
- :13 `| 2026-11-27 | Two standing COO rulings of PRCCD the mockup does not draw (the planner's Q3): a read currency that differs from the form's; a trip with no readable figure | the operator: „лев не съществува от една година ако за това ме питаш" (the currency note dropped); „Не влиза, изброен е (Препоръчано)" (dialog) | D-45, D-46 |`
- :14 (the five COO checks before the paid pass - long prose row; first cells: `| 2026-11-27 | The five COO checks before the paid readiness pass (`plan.md` project additions) | (1) 2 tickets, 2 read whole, the index too; ...` ; rest not reproduced; it ends `... five checks that could not fully fail fixed by the planner, re-stamped. | `drafts/PRCCE/` at stamp `readiness/PRCCE/stamp.json`, HEAD `89f5ee5e` |`)
- :15 `| 2026-11-27 | Round 1, B1: a business reset racing an upload - built or not | the operator: „Не се строи (Препоръчано)" (dialog) | D-48; `round-1.md` |`
- :16 `| 2026-11-27 | Round 1, B7: how a trip whose list amount differs from quantity x rate is shown | the operator: „Триъгълник + чип (Препоръчано)" (dialog) | D-49; `round-1.md` |`
- :17 `| 2026-11-27 | Round 1, B2: the claim's ordered lock (new surface, `plan.md` § Triage) - admitted or not, and a further readiness pass | the operator: „Заключването остава, без нов одит (Препоръчано)" (dialog) - admitted; no pass 2 | D-50 (1); `round-1.md` |`
- :18 `| 2026-11-27 | A second readiness pass after revision 1 (offered for approval with no pass) | the operator: „искам втори топъл пас" (chat) - pass 2, resumed, with the resume compensations (re-read from disk, independent consumer search, the carried round-1 table) | `round-1.md`; brief `PRCCE-review-brief-pass2.txt` |`
- :19 `| 2026-11-27 | Round 2, B9: „Върни" on a set when a truck of it was tied elsewhere | the operator: „Само „Без трансфер" (Препоръчано)" (dialog) | D-51; `round-2.md` |`
- :20 `| 2026-11-27 | Round 2, B16: how an unreadable list amount is shown | the operator: „„в описа: нечетлива" (Препоръчано)" (dialog) | D-52; `round-2.md` |`
- :21-24 PRCCE-002 mockup comparison and code-pass rulings (D-54, D-55; line + first cells only): :21 "PRCCE-002, the mockup comparison ... the operator: „По мокъпа (Препоръчано)" ..."; :22 "PRCCE-002 code pass 1, B1 - a read base of `2e306` crashing step 2 ... nothing built, no roadmap line"; :23 "PRCCE-002 code pass 2, B3 OPEN ... „Не се строи (Препоръчано)""; :24 "PRCCE-002 QA ... „Пропускам пробата (Препоръчано)"".
Passes (header :28; rows are in file order, newest first): :30 PRCCE-002 QA (Claude opus high, 164,705, pass-with-notes); :31 PRCCE-002 code 2 (resumed, 253,420 cumulative, fail); :32 PRCCE-002 code 1 (cold, 210,697, fail - 3 blockers); :33 PRCCE-001 code 1 (cold, 196,386, fail - 3 blockers); :34 `| 2026-11-27 | readiness 2 (resumed) | Codex gpt-6.2-sol xhigh | `01a21c74-a170-7932-bfea-754faab25267` | 686,780 cumulative | fail - BLOCKERS 3 INFO 5, CLOSED 12 OPEN 1 | `round-2.md`; brief `PRCCE-review-brief-pass2.txt` |`; :35 `| 2026-11-27 | readiness 1 (cold) | Codex gpt-6.2-sol xhigh | `01a21c74-a170-7932-bfea-754faab25267` | 312,506 | fail - BLOCKERS 14 INFO 10 | `round-1.md`; brief `PRCCE-review-brief-pass1.txt` |`
Events: :41 `| 2026-11-27 | `ORCHESTRATOR.md` § Verifying failure claims (every number the COO writes is one it ran) | catch | the five-checks row's closing-grep counts (12, 33, 25) were read off the grep output by eye, not counted; readiness round 1 I1 caught them; recounted by `wc -l` (13, 28, 22) |`

---

## 5. QTYU (planned 2026-11-28; 2 passes; 2 revisions; active)

Planner (`active/QTYU/PLAN_QTYU.md:155`, verbatim): `| pnp-measure | plan | QTYU | planned by: COO claude-opus-5-5 - / planner claude-opus-5-5 high | readiness passes 2 | revisions 2 | pass 1: loss named 17 / no loss named 0 / rejected 0 | auditor tokens 294,246; 271,162 (round-1.md, round-2.md headers) | research and planner agents: delta research 178,302; PDF inspection 73,869; the paid AI probe 125,029 (70 calls, $0.02773); closing greps 93,127; write rows 87,349; runnability pre-passes 134,760 / 153,573 / 155,991; planner 726,910 (cumulative, its last report) |`
Revisions: revision 1 after pass 1 (`ledger.md:13` "after revision 1 and its four follow-up fixes"), revision 2 after pass 2 (per the measure row; plan approved with no third pass, `ledger.md:15`).

### Round 1 (`round-1.md`; verbatim auditor cells in `round-1-verdict.txt`)
Header (`round-1.md:3`): "Engine codex, model gpt-6.2-sol, effort xhigh, cold; tokens used 294,246 (as the wrapper printed); `BLOCKERS: 17 INFO: 11`; session `01a221fc-d386-77e2-b913-97dd941d2f92`". Date 2026-11-28 (`round-1.md:5`). Counts: blockers 17, notes 11 (more than ten: not listed one by one; I1-I11 at `round-1.md:30-40`, all `note: land`).

| id | asks | loss quote (verdict file line) | disposition | line (round-1.md / verdict) |
|---|---|---|---|---|
| B1 | 001 safe to ship alone | "With QTYU-002 absent, that new binding can store an unloaded quantity at one-thousandth of its actual value." | asked -> fixed (D-20) | :13 / v:3 |
| B2 | guard accounts for wrong/unknown AI unit | "A reply with those same column assignments under the new row-free schema would pass the equal-label check and could store mixed-unit quantities." | asked -> fixed (D-21) | :14 / v:4 |
| B3 | row filter keeps parsable dates/quantities | "Either case can remove a transfer before the user reaches mapping." | fixed | :15 / v:5 |
| B4 | recognised Excel meets same row and unit requirements | "A user can also rebind a remembered file to tonnes and kilograms and proceed because both units are absent." | fixed (asked with B2) | :16 / v:6 |
| B5 | browser Forward enforces refusal | "so a closed mapping can reach import." | fixed | :17 / v:7 |
| B6 | conversion change invalidates step-3 parse | "The user sees the previous conversion after selecting a different one." | fixed | :18 / v:8 |
| B7 | repair path keeps unit guard | "Repairing an unrelated column can therefore let an unchanged kg/t mapping proceed." | fixed | :19 / v:9 |
| B8 | clearing an optional conflict is an action on the field | "The specified absence test releases it and silently drops that field from import." | fixed | :20 / v:10 |
| B9 | remembered binding vs fresh conflict | "so step 2 can preload a field the ticket promises will require the user's pick." | fixed (D-22) | :21 / v:11 |
| B10 | recommended column keeps quantity on every row | "A recommendation from kg to tonnes can remove the second row's quantity, leaving that row invalid and unavailable for import unless the user repairs it." | fixed | :22 / v:12 |
| B11 | one active conversion across edits | "leave both columns converted, contrary to D-11, or leave the Writer to decide which unit the buttons use." | fixed | :23 / v:13 |
| B12 | step 3 reads unit a conversion produced | "The payload can store `40 t` and `39 t` instead of `0.040 t` and `0.039 t`." | fixed | :24 / v:14 |
| B13 | conversion proof observes stored values | "All proposed assertions can stay green while the submitted values receive a wrong factor." | fixed | :25 / v:15 |
| B14 | 003 handles rules already in 001's caches | "Reimporting cached bytes can overwrite a valid folded rule with obsolete keys." | fixed | :26 / v:16 |
| B15 | PDF twin must not erase Excel row rule | "A completed PDF import of the same counterparty writes null Excel metadata to the shared key and erases that rule." | fixed | :27 / v:17 |
| B16 | wider-key collisions in one sheet | "A stored loading-place mapping can then land on the wrong column." | fixed | :28 / v:18 |
| B17 | paid test enforces $0.50 before spend | "A final assertion can detect an overrun only after the cost is incurred." | fixed | :29 / v:19 |

### Round 2 (`round-2.md`; verbatim cells in `round-2-verdict.txt`)
Header (`round-2.md:3-5`): "Engine codex, model gpt-6.2-sol, effort xhigh, cold (counted as a restarted pass 1 - D-21's admitted mechanism); tokens used 271,162 (as the wrapper printed); `BLOCKERS: 7 INFO: 6`, `CLOSED: 12 OPEN: 5`; session `01a2222a-7010-7981-928a-a910c88fe419`". Date 2026-11-28. Counts: new blockers 7 (B18-B24) + 5 carried OPEN (B2, B4, B13, B16, B17); closed 12; notes 6.

| id | asks | loss quote (verdict file line) | disposition | line (round-2.md / verdict) |
|---|---|---|---|---|
| B2 carried | bad cell must not disable figures check | "an equal or unknown AI label lets the first row through." | fixed | :14 / v:4 |
| B4 carried | empty-table refusal on structural path too | "can retain the same built fingerprint after filtering and return an empty success." | fixed | :16 / v:6 |
| B13 carried | storage proof must reach both conversion paths | "so the two convert tests still reach `useColumn`." | fixed | :18 / v:15 |
| B16 carried | fold collision check on stored headers too | "A structure learned with those two distinct headers can still match an incoming sheet with two `Place A` headers." | fixed | :20 / v:18 |
| B17 carried | every billed call reserved before it runs | none named (nearest: "The OCR adapter calls Vision independently, once per rendered page, before that wrapper is reached.") | rejected (D-24, the operator removed caps) | :21 / v:19 |
| B18 new | row contradicting the file's units must not be stored | "The tonne payload stores `0.013/13.020`." | asked -> fixed (D-23) | :22 / v:20 |
| B19 new | refusal when figures disagree on which side is kg | "The Writer must choose which unit to tell the user to convert or whether to offer conversion at all." | fixed (D-23) | :23 / v:21 |
| B20 new | Forward jump to Prices must not reuse old Preview | "so they can display and store amounts from the previous column." | fixed | :24 / v:22 |
| B21 new | pointer never proposes a quality-mapped column | "so step 3 can skip the rows because unloaded is unmapped." | fixed | :25 / v:23 |
| B22 new | wrong hint must not drop valid rows | "A wrong date hint on a text column therefore drops rows with a valid date elsewhere, before step 2 can fix the binding." | fixed | :26 / v:24 |
| B23 new | D-17 with an existing remembered structure | "An existing own structure such as `941e1db9` can still supply the old binding on the next workbook without AI." | fixed | :27 / v:25 |
| B24 new | case-4 Preview offers a change it cannot perform | "In case 4 that button remounts the card, which immediately reapplies the same decision and closes." | fixed | :28 / v:26 |

Notes (6, round 2): I12 record audit HEAD (note: land, :29); I13 reconcile closing-grep counts (:30); I14 E2E helper reads `mapping.dataRows` (:31); I15 write inventory (:32); I16 embeddings at completion (:33); I17 `$base` unassigned (:34) - all `note: land`.

### QTYU ledger.md - rows verbatim (`readiness/QTYU/ledger.md`)
Rulings (header :5):
- :7 `| 2026-11-28 | The deliverable before the planner (`plan.md` project additions, "The deliverable is agreed before the planner") | 3 tickets (001 the AI read + one paid live test, 002 the step-2 refusals, 003 the header comparison); one readiness pass (Codex); one Codex code pass per ticket; QA for 002 - the operator: „3 тикета + 1 тест на AI (Препоръчано)" (dialog) | `drafts/QTYU/DECISIONS.md` D-14 |`
- :8 `| 2026-11-28 | A paid probe of the AI read BEFORE the plan (the operator's own proposal: „не е ли по добре да се направи тестова заявка към АИ със сегашния промт ... вместо да планираме на сляпо") | run: 7 files x 5 committed prompt + x 5 probe prompt, cap $0.50 - the operator: „Да, пускай (Препоръчано)" (dialog); spent 70 calls, $0.02773 | `measurement/ai-probe.md` |`
- :9 `| 2026-11-28 | Escalation trigger 1 - the code decides the Excel data rows, reversing `RDR/D-17` in part | the target the operator (no second session); ruled by his dialog answer „Да, в тикет 001 (Препоръчано)" | `drafts/QTYU/DECISIONS.md` D-16 |`
- :10 `| 2026-11-28 | The planner's product points: a converted import remembered? an optional field's two-column conflict released by a clear? the plate? | D-17 „Не се запомня (Препоръчано)"; D-18 „Избор на една или изчистване (Препоръчано)", the plate „Само избор на една колона (Препоръчано)" (dialogs) | `drafts/QTYU/DECISIONS.md` D-17, D-18 |`
- :11 `| 2026-11-28 | A finding outside the plan - a carrier Excel list can be refused for the AI's unused `dataRows` (`page-reader.ts:620-623`, `read-carrier.ts:551`), unconfirmed | sent to the PRCR planning session on the operator's word: „изпрати намереното на Silerax PRCR -> там точно върху това се прави план и промени"; QTYU leaves the carrier unchanged; CLOSED with no change by PRCR's two paid probes (22 carrier grid reads, 0 `schema` failures, 0 out-of-grid indices) and the operator's word there „Нищо, затваря се" (relayed by the PRCR session); PRCR-002 edits `page-reader.ts` `readPagesJson` (~`:679-699`), QTYU-001 `readGridMap` - the second to run rebases on the first | the cross-session message 2026-11-28 (msg `49342bed`); `dev/backlogs/readiness/PRCR/measurement/carrier-grid-probe.md` |`
- :12 (the five COO checks before the paid readiness pass - long prose row; first cells: `| 2026-11-28 | The five COO checks before the paid readiness pass (`plan.md` project additions) | (1) tickets read whole: 3 of 3 + the index, again after the revisions; ...`; ends `... re-stamped, `--check` exit 0 | `readiness/QTYU/stamp.json` |`; middle not reproduced)
- :13 (second five-checks row, "Readiness pass after revision 1 - the operator's word „Да, проход 2 (Препоръчано)"; cold, counted as a restarted pass 1 (`plan.md` § Pass economy: the operator's answers to B2 / B4 admitted a mechanism - the figures check, D-21 - into the plan)"; ends `... Runnability pre-pass round 2: 46 commands, 2 could not run + 2 could fail on a comment - fixed; 0 pointer mismatches of ~90; re-stamped, `--check` exit 0 | `readiness/QTYU/stamp.json`; `round-1.md` |`; middle not reproduced)
- :15 `| 2026-11-28 | A third readiness pass, or the approval? | the plan APPROVED with no third pass; the landing waits - the operator: „одобрявам, но в момента има активна сесия която работи по 0 0 1 на другия план така че приземяването в активния трябва да стане след като тя приключи" (dialog) | `drafts/QTYU/PLAN_QTYU.md` § Measurements, § Roadmap entry |`
Passes: :19 `| 2026-11-28 | readiness pass 1 | Codex gpt-6.2-sol xhigh, cold; tokens 294,246; BLOCKERS 17 INFO 11; session `01a221fc-d386-77e2-b913-97dd941d2f92`; covered by „Да, пускай одита (Препоръчано)" | `round-1.md`, `round-1-verdict.txt`, `QTYU-review-brief-pass1.txt` |`; :20 `| 2026-11-28 | readiness pass 2 (restarted pass 1, cold) | Codex gpt-6.2-sol xhigh; tokens 271,162; BLOCKERS 7 INFO 6, CLOSED 12 OPEN 5; session `01a2222a-7010-7981-928a-a910c88fe419`; covered by „Да, проход 2 (Препоръчано)" | `round-2.md`, `round-2-verdict.txt`, `QTYU-review-brief-pass2.txt` |`
Events: :24 `| 2026-11-28 | `ORCHESTRATOR.md` § The operator-channel filter, question 3 (checked with one Read before raised) | violation | the D-18 dialog listed the plate among the required fields; the code's required set is four (`fields.ts:63-68`); caught by the planner, one more dialog to the operator |`; :25 `| 2026-11-28 | `ORCHESTRATOR.md` § Escalation (announce before the ruling) | violation | D-16 reversed `RDR/D-17` in part; the trigger was named to the operator after his dialog answer, not before; told in the next message |`

---

## 6. PRCR (planned 2026-11-28; 3 passes; 3 revisions)

Planner (`archive/107_PLAN_PRCR_2026-11-29/PLAN_PRCR.md:133`, verbatim): `| pnp-measure | plan | PRCR | planned by: COO claude-opus-5-5 - / planner claude-opus-5-5 high | readiness passes 3 (pass 3 beyond the ceiling on the operator's word, delta-only) | revisions 3 (the third on the operator's word, no pass after it) | pass 1: loss named 22 / no loss named 0 / rejected 1 | auditor tokens 313,844 (pass 1); 478,862 (pass 2, cumulative over the resumed session); 671,332 (pass 3, cumulative) | research and planner agents 184,332 + 180,090 (research); 528,723 (planner, cumulative over its revisions); 134,359 (runnability pre-pass); 100,268 (the Excel grid probes, 22 paid reads, $0.0068) |`
Revisions: 1 after pass 1, 2 after pass 2, 3 after pass 3 ("Малка поправка без нова проверка", `PRCR/ledger.md:40`).

### Round 1 (`round-1.md`)
Header (`round-1.md:3`): "Codex, gpt-6.2-sol, effort xhigh, cold; tokens used 313,844 (the wrapper's line); `BLOCKERS: 23 INFO: 10`; session `01a221dc-fba4-7340-90b2-110a313e697f`". Date 2026-11-28. Counts: blockers 23, notes 10 (I1-I10: closing-grep scope :30, JSON grep quoting :31, `$base` unbound :32, retirement worklist test refs :33, research write inventory :34, independently shippable tickets :35, preflight measurement attribution :36, `company_member` session :37, step-2 lookup setup :38, UI assertions out of scope :39 - all `note: land`).

| id | asks | loss quote | disposition | line |
|---|---|---|---|---|
| B1 | credit-note loader after PurchaseDetail field removed | "The build fails, and the guard would reject valid invoices if the code reached runtime." | fixed | round-1.md:7 |
| B2 | dossier keeps alarm column, retires status sort | "A new ID drops the column." | fixed | :8 |
| B3 | migration acceptance detects broken refusal | "The migration could then silently change which purchases count or which trucks are taken." | fixed | :9 |
| B4 | 002 must not regress old browser | "Until PRCR-003, the user loses the selection and never gets the duplicate filename required by D-02." | fixed | :10 |
| B5 | two requests, one paid read | "A company is charged twice, and the unique index protects only the stored row." | asked (not built, D-15 (a)) | :11 |
| B6 | reordered upload is not a second paid read | "so both providers can run again." | asked (fixed in revision 1) | :12 |
| B7 | cache hit preserves upload validation | "Identical bytes with invalid file metadata can therefore reuse a valid result and reach the attachment write." | fixed | :13 |
| B8 | one Excel with invoice + list supplies head | "The user loses the invoice fields and carrier offer when both parts arrive in one workbook." | rejected | :14 |
| B9 | mixed request tells model which image is which page | "the reader has no explicit image-to-page mapping and can attach the wrong head or rows." | fixed | :15 |
| B10 | two distinct invoice heads in one upload | "The Writer is left to choose whether to refuse, select a head, or combine rows that may belong to different invoices." | asked (fixed, D-15 (c)) | :16 |
| B11 | proof reads PDF head and Excel rows together | "so it can pass without demonstrating the extraction the operator asked for." | fixed | :17 |
| B12 | refused paid read still shows charges | "A later Vision or AI failure can leave earlier paid work unreported." | fixed | :18 |
| B13 | carrier offers respect party row scopes | "The proposed query can disclose the name, EIK or supplier option of an out-of-scope party to a member with `parties.read = own`." | fixed | :19 |
| B14 | read EIK identifies the party for offer/role write | "The user can be offered or select the wrong carrier." | fixed | :20 |
| B15 | NULL `is_active` ineligible | "A legacy NULL row can miss the inactive note or be offered as a carrier the purchase rejects." | fixed | :21 |
| B16 | card drop keeps working after large dropzone disappears | "so its `open()` has nothing to click after the input unmounts." | fixed | :22 |
| B17 | duplicate detection keeps original hash through Back | "The user can hit the generic server refusal and lose the selection instead of seeing the filename." | fixed | :23 |
| B18 | debug panel bound to its attempt | "The panel can show the previous upload’s charges or offer to clear its cache after a different attempt." | fixed | :24 |
| B19 | new entry points supply `companyId` | "The new dialog cannot be mounted through the paths PRCR-004 names without changing those callers." | fixed | :25 |
| B20 | automatic register lookup binds to the requested EIK | "or let the user save the unverified values before the reply arrives." | fixed | :26 |
| B21 | auto-picked party must be an eligible carrier | "The next purchase save fails with `NOT_A_CARRIER`." | fixed | :27 |
| B22 | manual tie single state | "The planned reuse either loses the tie or changes the invoice figures." | fixed | :28 |
| B23 | create-time tie proof observes the alarm | "It can pass while the new tie never raises the promised alarm, or while the test truck and invoice row happen to have equal quantities." | fixed | :29 |

### Round 2 (`round-2.md`)
Header (`round-2.md:3`): "Codex, gpt-6.2-sol, effort xhigh, RESUMED session `01a221dc-fba4-7340-90b2-110a313e697f` ...; tokens used 478,862 cumulative over the session (the wrapper's line; pass 1 was 313,844); `BLOCKERS: 9 INFO: 4`, `CLOSED: 16 OPEN: 7`". Date 2026-11-28. Counts: new blockers 9 (B24-B32, rows :40-:48 - the file prints them after the INFO rows) + 7 carried OPEN (B3, B6, B10, B12, B13, B21, B22); closed 16; notes: 4 new (I11-I14, :49-:52) plus ten NOTED re-judgements of round 1's I1-I10 (:30-:39).

| id | asks | loss quote | disposition | line |
|---|---|---|---|---|
| B3 carried | migration proof catches guard on `cancelled` only | "They would all pass if the guard let a live `awaiting_invoice` purchase through, silently changing the data used by purchase readers." | fixed | round-2.md:9 |
| B6 carried | order-free cache pairs repeated hashes | "A hash-to-position mapping can collapse both occurrences onto one page and mislabel the rows." | fixed | :12 |
| B10 carried | partial identifiers / two heads on one page | "Either case can pass as one invoice." | fixed (identifiers); rejected (two heads on one page) | :16 |
| B12 carried | cost carried through failure | "The proposed fallback to the log can lose the charge because logging is best effort." | fixed | :18 |
| B13 carried | role action enforces read scope | "then returns the other user’s party as a `SupplierOption`." | fixed | :19 |
| B21 carried | dialog allows saving an inactive carrier | "The callback picks that party, then the purchase writer rejects it with `LINK_NOT_ACTIVE`." | fixed | :27 |
| B22 carried | undo restores date and place | "The settled row can keep displaying the truck’s date and place after its tie is undone." | fixed | :28 |
| B24 new | recording cannot pass its own $1.00 dry-run gate | none named (nearest: "D-16 requires a stop there, while PRCR-002 requires 15 recordings to finish.") | asked (fixed in revision 2, D-17) | :40 |
| B25 new | parser exact-key check moves with schema | "Every page carrying the three new identifiers would be rejected as `READ_FAILED`, including the re-recorded stub fixture." | fixed | :41 |
| B26 new | two-invoice refusal ships with list-preserving handler | "which erases all selected files." | fixed | :42 |
| B27 new | Excel invoice head needs complete independent source | "The Writer must supply missing values or weaken the proof." | fixed | :43 |
| B28 new | formatted Excel invoice numbers in cross-format compare | "The same invoice in PDF and Excel can then compare as `0000002909` versus `2909` and be refused as two invoices." | fixed | :44 |
| B29 new | card root must not open picker on remove | "With the new card root, removing a file opens the picker, and the explicit “Добави още файл” handler also bubbles to the root opener." | fixed | :45 |
| B30 new | dispatch base excludes another live ticket's changes | none named (nearest: "A commit staged by path can absorb PREF work or be reviewed against a base that never included it.") | fixed | :46 |
| B31 new | delayed add-role must not overwrite newer carrier | "A user can select a different carrier while add-role is pending and have that choice overwritten." | fixed | :47 |
| B32 new | alarm column restorable through menu | "A hidden alarm column can no longer be restored through the menu." | fixed | :48 |

Notes (new, 4): I11 index gate vs 15 folders (note: land, :49); I12 replay compares full page objects (:50); I13 `00061` fixture values (:51); I14 audit flush timing (:52).

### Round 3 (`round-3.md`)
Header (`round-3.md:3`): "Codex, gpt-6.2-sol, effort xhigh, RESUMED session `01a221dc-fba4-7340-90b2-110a313e697f`, delta-only over revision 2, beyond `review.plan.passes` 2 on the operator's word ...; tokens used 671,332 cumulative over the session (pass 2 ended at 478,862); `BLOCKERS: 1 INFO: 2`, `CLOSED: 13 OPEN: 3`". Date 2026-11-28. Counts: new blockers 1 (B33) + 3 carried OPEN (B3, B12, B24); closed 13; notes 2 new (I15, I16) plus NOTED re-judgements I11-I14. `round-3.md:31`: "Carried OPEN rows: 7 after pass 2 + 9 new = 16 -> 3 OPEN after revision 2 (B3, B12, B24), 1 new (B33, rejected)."

| id | asks | loss quote | disposition | line |
|---|---|---|---|---|
| B3 carried | preflight proof reaches the guard with live `awaiting_invoice` | "the final `00078` CHECKs still reject the fixture’s NULL number and date before the guard runs." | fixed (revision 3) | round-3.md:7 |
| B12 carried | paid refusal shows known cost, preserves unknown | "A failed log write can therefore hide a charge the reader returned." | fixed (revision 3) | :10 |
| B24 carried | 15-folder recording must fit $3.50 gate | none named (nearest: "As written, the dry run stops PRCR-002 before it can record all 15 folders.") | fixed (D-18, caps removed) | :14 |
| B33 new | activating two-invoice refusal preserves 30-day cache | "A valid single Excel list cached by PRCR-002 misses that lookup and incurs another paid read, even though its reader and refusal rules are unchanged." | rejected | :27 |

Notes (new, 2): I15 replay refusal branch (note: land, :28); I16 dialog callback assertions (note: land, :29).

### PRCR ledger.md - rows verbatim (`readiness/PRCR/ledger.md`)
Passes (header :5): 
- :7 `| 2026-11-28 | readiness pass 1, cold | Codex gpt-6.2-sol xhigh | `01a221dc-fba4-7340-90b2-110a313e697f` | BLOCKERS 23, INFO 10; tokens 313,844 | `round-1.md`, `PRCR-review-brief-pass1.txt` |`
- :8 `| 2026-11-28 | readiness pass 2, resumed (the operator: „да пусния я но топла, но спри преди да пуснеш одитора", then „да") | Codex gpt-6.2-sol xhigh | `01a221dc-fba4-7340-90b2-110a313e697f` | CLOSED 16, OPEN 7; new BLOCKERS 9, INFO 4; tokens 478,862 cumulative | `round-2.md`, `PRCR-review-brief-pass2.txt` |`
- :9 `| 2026-11-28 | readiness pass 3, resumed, delta-only, beyond the ceiling (the operator: „Да, топла, само промените (Препоръчано)", „пускай де стига чака") | Codex gpt-6.2-sol xhigh | `01a221dc-fba4-7340-90b2-110a313e697f` | CLOSED 13, OPEN 3; new BLOCKERS 1, INFO 2; tokens 671,332 cumulative | `round-3.md`, `PRCR-review-brief-pass3.txt` |`
- Code-pass rows (line + first cells only): :10 PRCR-001 code 1 cold 280,239 "fail - BLOCKER 1"; :11 PRCR-002 code 1 cold 202,421 "fail - BLOCKERS 4"; :12 PRCR-002 code 2 resumed 262,832 cumulative "fail ... new BLOCKER 1"; :13 PRCR-003 code 1 cold 225,210 "fail - BLOCKERS 3"; :14 PRCR-003 code 2 resumed 323,525 cumulative "pass"; :15 PRCR-004 code 1 cold 205,463 "fail"; :16 PRCR-004 code 2 resumed 280,230 cumulative "fail - ... B3 OPEN".
Events: :22 `| 2026-11-28 | `ORCHESTRATOR.md` project additions, "A product decision is never taken as an engineering one" (cost) | operator-correction | the recording's budget cap was carried over from `PRCCD/D-21` (17) into D-13 ($1.00) by the COO and raised to $3.50 (D-17) instead of being dropped; the operator: „не съм ги определял аз - вие си ги измисляте ... Това е овъринжинеринг"; D-18; `round-3.md` B24 |`; :23 `| 2026-11-28 | `ORCHESTRATOR.md` project additions, "A skipped question is not an answer" | catch | dialog 1's D-521 question came back unanswered; the COO asked in words and the operator answered with his case („имам ПДФ фактура и опис в Ексел - какво правя?"); D-04 |`
Rulings (header :27), all verbatim except the long five-checks row:
- :29 `| 2026-11-28 | The session's boundary | the operator: „не се пише по дървото, ти си само пасивна и планираща сесия"; „пасивна - работиш си по плана без комити и промени извън папката за плана" (word) - this session writes only its plan folders and commits nothing; the landing commit is handed over | `drafts/PRCR/CHECKPOINT.md` |`
- :30 `| 2026-11-28 | Step 1 (dialog 1): the upload's sign, the same file twice, the word „опис", what one upload holds | „Като трансферите (Препоръчано)", „Отказ с вярна причина", „Навсякъде на стъпка 1" (dialog); D-521 by his question „имам ПДФ фактура и опис в Ексел - какво правя?" and „общо файлове 6, комбинации - PDF+snimki, PDF+snimki + до 2 екселски файла, само ексел до 2 файла (опис и фактура примерно)" (word); „4 MB стигат (Препоръчано)" (dialog) | D-01 - D-04 |`
- :31 `| 2026-11-28 | The costs (dialog 2): the cache of the paid read, the debug panel | „Сървърът помни 30 дни (Препоръчано)", „Като в трансферите (Препоръчано)" (dialog) | D-05, D-06 |`
- :32 `| 2026-11-28 | Step 2 (dialog 3): an unknown carrier, a party without the role, the tie's quantity | option 2 with the note „ако не са прочетени правилно текстовите данни име на фирма адрес ... и.т -> какво става", then „Регистърът сам (Препоръчано)"; „Бутон „Добави роля“"; „Остава на описа (Препоръчано)" (dialog) | D-07, D-09 |`
- :33 `| 2026-11-28 | The cancel and the status (dialog 4) | „И от базата", „Остава само с алармите (Препоръчано)", „Да, само с право „изтриване“ (Препоръчано)" (dialog) | D-08 |`
- :34 `| 2026-11-28 | The deliverable, before the planner (`plan.md` project additions, "The deliverable is agreed before the planner"): how many tickets; the auditor passes (one readiness pass, one Codex code pass per ticket, QA for the screens tickets) | the operator: „4 тикета" (dialog) | D-10 |`
- :35 `| 2026-11-28 | The Excel invoice's sample; the recording run's budget | „Нямам, направи тестов образец", „До $1,00 (Препоръчано)" (dialog) | D-12, D-13 |`
- :36 `| 2026-11-28 | The planner's two questions on D-07: the „+" on the manual form; an inactive party with the read EIK | „И в ръчната форма (Препоръчано)", „Бележка с името (Препоръчано)" (dialog) | D-14 |`
- :37 `| 2026-11-28 | Round 1, B5 / B6 / B10: two simultaneous reads of one upload; the same files in another order; two different invoices in one upload | „Не се строи (Препоръчано)"; after his question „искаш да ми кажеш че взимаме под внимание реда на качване при анализа на файловете ли?" and the COO's answer (the analysis is by content; only „Стр. N" and the rows' order follow the order) - „Без ново четене (Препоръчано)"; „евала, най накрая някой да го хване това ... много ясно че е отказ" (dialog) | D-15; `round-1.md` |`
- :38 `| 2026-11-28 | QTYU's finding: a carrier Excel read refused on an out-of-grid `dataRows` index | probe first - „1, после спираш за решение"; then „Пробвай и дълъг опис"; after 22 reads with 0 failures: „Нищо, затваря се" (dialog) - not confirmed, no plan change, no roadmap line | `measurement/carrier-grid-probe.md` |`
- :39 `| 2026-11-28 | Round 2, B24: the recording's $1.00 cap below the eval's worst-case bound (about $2.35 for 11 folders) | „Таван $3,50 най-лош случай (Препоръчано)" (dialog) | D-17; `round-2.md` |`
- :40 `| 2026-11-28 | Round 3: B3, B12, I15, I16 - a small revision with no further pass; B24 - the recording's cap | „Малка поправка без нова проверка (Препоръчано)" (dialog); on the caps: „Аре спрете се с тия тавани, не съм ги определял аз - вие си ги измисляте ... Това е овъринжинеринг" (word), then „да, махай таваните, прави поправкие и да презимяваме" | D-18; `round-3.md` |`
- :41 `| 2026-11-28 | The approval and the landing | „да, махай таваните, прави поправкие и да презимяваме - цял ден за 4 тикета план!!!" (word); who lands: „ти след като ти кажа" | the landing commit |`
- :42 long "five COO checks before the paid readiness pass" row (first cells: `| 2026-11-28 | The five COO checks before the paid readiness pass (`plan.md` project additions) | (1) 4 tickets, 4 read whole, the index too; ...`; ends `... 4 checks that could not catch their claim fixed by the planner, re-stamped. | `drafts/PRCR/` at stamp `readiness/PRCR/stamp.json`, HEAD `71d8930b` |`; middle not reproduced)
- :43 `| 2026-11-28 | PRCR-002 pass 2's new blocker: the read's log rows of a reply with no usage carry null tokens, so the transfer import's cost panel (it shares `readGridMap`) shows dashes instead of 0 there - against `PRCCD/D-03` "the transfer import untouched" (escalation trigger 1, the target the operator) | „Приемам промяната" (dialog) | D-19 |`
- :44 PRCR-003 code pass 1 B1 -> „„Две фактури“ (Препоръчано)" (D-20); :45 PRCR-004 screenshot -> „Кратко „Свържи“ (Препоръчано)" (D-21); :46 PRCR-004 lookup on open -> „Да, показва се (Препоръчано)" (D-22); :47 PRCR-004 code pass 1 B1/B4 -> „Да, в този тикет (Препоръчано)" (D-23) - first cells only.

---

## 7. "Before" reference (item 4): counts only

- `readiness/PRCCA/` DOES NOT EXIST (listed `readiness/PRC*`: PRCA, PRCB, PRCCAA, PRCCB, PRCCC, PRCCD, PRCCE, PRCD, PRCE, PRCF, PRCG, PRCH, PRCI, PRCR; no archive plan named PRCCA either - archive 100 is `100_PLAN_PRCCAA_2026-11-24`). The nearest folder by name is `readiness/PRCA/` (2026-11-08, three rounds); its counts below come from header lines surfaced by a Grep for `BLOCKERS`, the rest of those files not opened, so the lines are UNVERIFIED beyond that grep hit text.
- **PRCCAA** (`readiness/PRCCAA/`; plan landed 2026-11-23, commit `ea8d55090`, 2026-11-23 20:32 - before the 0.3.25 install of 2026-11-24 12:19; round logs `20261123-175140`, `20261123-182423`):
  - round-1.md: blockers 13, notes 3 - `round-1.md:3` "tokens used 224,202 ... BLOCKERS: 13 INFO: 3"; table rows B1-B13 at :8-:20, I1-I3 at :21-:23. Engine "codex, gpt-6.2-sol, effort xhigh, cold".
  - round-2.md: blockers 1 new (B14, :9), notes 2 (I4, I5, :10-:11) - `round-2.md:4` "tokens used 353,328 cumulative over the session ...; BLOCKERS: 1 INFO: 2; CLOSED: 8 OPEN: 5"; resumed ("втори топъл пас", `:5`). The 5 OPEN pass-1 rows: B1, B2, B3, B4, B13 (:17-:22).
  - ledger rows not opened (the file has 54 lines per `wc -l`).
- **PRCA** (nearest to "PRCCA", date 2026-11-08, folder `readiness/PRCA/`): round-1.md:4 "verdict line `BLOCKERS: 15 INFO: 2`"; round-2.md:5 "verdict lines `BLOCKERS: 2 INFO: 3` / `CLOSED: 12 OPEN: 3`"; round-3.md:5 "verdict lines `BLOCKERS: 1 INFO: 1` /" (rest of line cut by grep). Also `readiness/PRCI/` (2026-11-18): round-1.md:4 and :22 `BLOCKERS: 10 INFO: 2`; round-2.md:5 and :15 `BLOCKERS: 2 INFO: 1`, `CLOSED: 10 OPEN: 0`.

---

## 8. Mechanical totals (item 5)

Counts of tabled blocker rows (new + carried-open) per round and of rows whose loss column reads "none named". "New" = what the round's own `BLOCKERS: n` line counts. The COO-printed "no loss named" figure from the plan's `pnp-measure` row is repeated for comparison.

| plan | round | engine / mode | file `BLOCKERS:` (new) | carried-open tabled | rows tabled | "none named" (mine) | notes (INFO) |
|---|---|---|---|---|---|---|---|
| PRCCB | 1 | codex gpt-6.2-sol xhigh, cold | 22 | 0 | 22 | 0 | 6 |
| PRCCB | 2 | same, resumed | 2 | 5 | 7 | 0 | 4 |
| PRCCB | 3 | same, resumed | 0 | 1 | 1 | 0 | 3 |
| PRCCC | 1 | same, cold | 12 | 0 | 12 | 1 (B6) | 12 |
| PRCCC | 2 | same, resumed | 3 | 1 | 4 | 1 (B15) | 5 |
| PRCCD | 1 | same, cold | 23 | 0 | 23 | 2 (B5, B18) | 6 |
| PRCCD | 2 | same, cold | 16 | 7 | 23 | 1 (B37) | 5 |
| PRCCE | 1 | same, cold | 14 | 0 | 14 | 0 | 10 |
| PRCCE | 2 | same, resumed | 3 | 1 | 4 | 0 | 5 |
| QTYU | 1 | same, cold | 17 | 0 | 17 | 0 | 11 |
| QTYU | 2 | same, cold (restarted pass 1) | 7 | 5 | 12 | 1 (B17) | 6 |
| PRCR | 1 | same, cold | 23 | 0 | 23 | 0 | 10 |
| PRCR | 2 | same, resumed | 9 | 7 | 16 | 2 (B24, B30) | 4 (+10 re-judged NOTED) |
| PRCR | 3 | same, resumed, delta-only | 1 | 3 | 4 | 1 (B24) | 2 (+4 re-judged NOTED) |
| **sum** | 14 rounds | | 152 | 30 | 182 | 9 | |

Per plan: PRCCB new 24 (22+2+0), none-named 0; PRCCC new 15, 2; PRCCD new 39, 3; PRCCE new 17, 0; QTYU new 24, 1; PRCR new 33, 3. Pass-1 counts as printed by the plans' `pnp-measure` rows ("loss named / no loss named / rejected"): PRCCB 22/0/0; PRCCC 12/0/0; PRCCD 23/0/0; PRCCE 13/0/1; QTYU 17/0/0; PRCR 22/0/1 - for PRCCE and PRCR the COO's "loss named" is one less than the pass-1 blocker count (14, 23) because the rejected row is separated out; the one PRCCE row is B1 (disposition "asked ... rejected by D-48") and the one PRCR row is B8 (rejected) - UNVERIFIED which row the COO meant, I did not find the sentence.
Disposition totals were NOT mechanically counted; read them per table. Rows whose disposition keyword is `rejected` (as I tabled them): PRCCB R2 B2; PRCCC none; PRCCD R2 B33; PRCCE R2 B15; QTYU R2 B17; PRCR R1 B8, R3 B33 (PRCR R2 B10 is "fixed ... rejected for two heads on one page"). No row carries `deferred`. Rows with disposition `asked` are marked "asked" in the tables.

## 9. Not found / not opened

- `readiness/PRCCA/` and any plan named PRCCA: not found (see section 7).
- The five COO-check rows of PRCCE ledger :14, QTYU ledger :12-:13 and PRCR ledger :42 are long prose rows, reproduced only at their first and last cells.
- Code-pass and QA rows of the ledgers (PRCCB :72-:79, PRCCC :20-:32, PRCCD :45-:53, PRCCE :30-:33, PRCR :10-:16) are given as line + first cells only; their verdict cells were read but not copied.
- Stamp files (`stamp.json`), brief files (`*-review-brief-pass*.txt`) and `PRCR/planning-checkpoint.md` were not opened. `PRCCC/PRCCC-00x/` and `D511/D511-001/` subfolders (code audit artifacts) were not opened.
- Verdict files `round-N-verdict.txt` were opened for QTYU only; for other plans the round files themselves carry the auditor's cells in their `property` / `evidence` columns (PRCCD round 2 and PRCR round 2/3 include the auditor's verbatim cells; the round files say the auditor's table is verbatim - PRCCB `round-1.md:5`, PRCCD `round-1.md:3`, PRCCC none stated).
- Who planned "model and effort": taken from the `pnp-measure` rows only ("COO claude-fable-5-2 / claude-opus-5-5 ... planner claude-opus-5-5 high"); the COO's effort is printed as "-" in every row.
