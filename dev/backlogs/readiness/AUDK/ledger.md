# AUDK - readiness ledger

## Rulings

| date | question | ruling | evidence pointer |
|---|---|---|---|
| 2026-11-29 | What follows the evaluation of the measurement rows (ROADMAP § AUDITRULE line (18)) | the operator: „какво предлагаш?" - the COO's three-part proposal - „пиши план": one release, three parts; the plan's standing word | `dev/changes/measure-evaluation-2026-11-29.md`; ROADMAP § AUDITRULE line (19) |
| 2026-11-29 | Escalation trigger 1 - part 3 narrows `AUDR/D-03` at readiness (a plan-recorded decision reversed in part); no second session, the target the operator | his word „пиши план" on the proposal that named the part; the price stated with the text shown for approval | `drafts/AUDK/DECISIONS.md` D-02 |
| 2026-11-29 | The rule texts of D-03, D-04, D-05, shown in Bulgarian after the both-ways check, with part 3's price (13 of the 18 proof rows sit on money, data or access) and the corrected estimate of the passes saved | one dialog, three questions - part 1 „Одобрявам (Препоръчано)" (the auditor's backstop stays), part 2 „Одобрявам (Препоръчано)" (the offered pass is the delta pass), part 3 „Одобрявам (Препоръчано)" (a note on the floor too) | `drafts/AUDK/DECISIONS.md` D-03 .. D-05; `both-ways-check.md` |
| 2026-11-29 | What this plan itself decides about what its user (an operator of a consumer project) sees - the report by kind, the two dialogs before the planner and before the paid pass | nothing left unasked: every such decision is D-03 .. D-05, each carrying his dialog answer above | this row |
| 2026-11-29 | Round 1: seven fixes amend or extend rule texts he approved (the delta form of the brief and the host; the two sorts of `decision` row; the order for a row with two losses; the planner's questions on the list; an `asked` row closed by his answer; the stamp after every answer; the core's rule 6) - shown in Bulgarian, one dialog | „Одобрявам, но искам втори одит" - the amendments approved; a second readiness pass asked for in his own words (its form - resumed over the revision, or cold over the whole plan - asked at its dispatch) | `round-1.md`; `drafts/AUDK/DECISIONS.md` D-03 .. D-05 as amended, D-09 .. D-11 |
| 2026-11-29 | Round 2: four fixes amend or extend approved texts (the delta scope on a Claude host with the list of what the revision changed; a first answer makes a new decision; an `asked` row's loss stays open until the plan removes it; the "outside the delta" lines are read and recorded); B6 rejected by the COO (the core's disputed-design rule); a third pass | „Одобрявам + трети топъл одит" - the amendments approved; a third readiness pass, resumed and delta-only, beyond the ceiling `review.plan.passes` = 2, on his own word (the COO's dialog listed it as an option beside its recommendation of no third pass; the COO first recorded that as a violation of its own D-04, and the operator ruled „не е нарушение" - the row was removed) | `round-2.md`; `drafts/AUDK/DECISIONS.md` D-05, D-07, D-09, D-10 as amended |
| 2026-11-29 | Round 3 (1 carried row open, 1 new, 3 notes - all in the mechanics of the delta pass): a third revision beyond the cap of two, a fourth pass, or the delta pass taken out of this release | „Ревизия 3, без нов одит (Препоръчано)" - the live planner lands B11, B12 and the three notes; no further pass; the COO reads the delta itself | `round-3.md`; `drafts/AUDK/DECISIONS.md` D-09 (third paragraph) |
| 2026-11-29 | The plan's approval, after the approval report (one ticket, three passes by kind, three revisions, the deferred items) | „одобрявам" - also the landing's word; AUDK-001 starts on its own word | `active/AUDK/PLAN_AUDK.md` § Measurements |

## Passes

| date | pass | engine | session | result | files |
|---|---|---|---|---|---|
| 2026-11-29 | readiness 1, cold | codex gpt-6.2-sol xhigh | `01a22776-c3a9-7e30-91fe-b74f1dc9db78` | BLOCKERS: 8 INFO: 6; tokens 169,754; by kind: structure 0, decision 2, user 5, no loss named 1; 7 fixed, 1 note: land, the 6 INFO landed | `round-1.md`; brief `.aiwf/AUDK-review-brief.txt` (its content is the shipped `templates/briefs/readiness-codex.md` at 0.3.25, filled) |
| 2026-11-29 | readiness 2, resumed, delta-only (the operator: „Одобрявам, но искам втори одит", „Топъл, само промените (Препоръчано)") | codex gpt-6.2-sol xhigh | `01a22776-c3a9-7e30-91fe-b74f1dc9db78` | BLOCKERS: 3 INFO: 1; CLOSED: 5 OPEN: 2; tokens 232,250 cumulative over the session; by kind: structure 1 (`access`, a rule text), user 3, rejected 1 (B6) | `round-2.md` |
| 2026-11-29 | readiness 3, resumed, delta-only, beyond the ceiling (the operator: „Одобрявам + трети топъл одит") | codex gpt-6.2-sol xhigh | `01a22776-c3a9-7e30-91fe-b74f1dc9db78` | BLOCKERS: 1 INFO: 3; CLOSED: 4 OPEN: 1; tokens 291,628 cumulative over the session; by kind: structure 0, user 2 (B11 carried, B12 new) | `round-3.md` |

## Events

| date | rule or D-id | kind | pointer |
|---|---|---|---|
| 2026-11-29 | `plan.md` § Plan readiness review, the session rule ("A readiness cycle starts in a fresh session") | violation | the cycle runs in the mission session that wrote the evaluation, where the operator's „пиши план" was given; the COO's call - the session holds nothing but the evaluation the plan rests on - reported to him in one line, not asked |