# AUDK-001 - the three parts, the pointer fix, migration 0051, manifest entry and bump to 0.3.26

## What landed

- `e293aa4` (the Writer's code commit, `Refs: AUDK-001`): `templates/ORCHESTRATOR.md.tmpl` (a shape of what the user sees is
  never offered alone; rule 6 by kind), `templates/doctrine/review.md.tmpl` (the two readiness notes in the dual, the
  loss-word pointer, the auditor's backstop, the delta scope), `templates/doctrine/plan.md.tmpl` (the two cycle clauses, an
  `asked` row closed by the answer, the pass-2 trigger, the report paragraph, the class-16 pointer, the delta scope of the
  pass), `templates/doctrine/ticket.md.tmpl` (a test yet to write is a note at readiness), `templates/agents/reviewer.md.tmpl`
  (the delta form as scope, the `outside the delta:` lines), `templates/briefs/{readiness-codex,planner}.md`,
  `skills/plan/SKILL.md`, `skills/review/SKILL.md`, `docs/READINESS_CLASSES.md` (classes 1 and 9),
  `migrations/0051_audit-kinds/{ops.json,NOTES.md}`, `migrations/index.json`, `.claude-plugin/plugin.json` 0.3.26; the COO's
  prose in the same commit: the `CHANGELOG.md` 0.3.26 block and `README.md:22`.
- `0dabf42` (the COO's commit): the self-install - `/pnp:update --apply` 0.3.25 -> 0.3.26, 6 operations, the core and the
  three stage files re-rendered, the Reviewer agent skipped (not recorded here), the `aiwf.config.json` stamps.
- The record commit: this record, the ticket's amendment line, the index row, the code-pass brief kept under
  `readiness/AUDK/`, the plan's ledger rows, ROADMAP, LEDGER, the archive.

## Decisions and deviations

- Correction round 1 went outside the worklist W01-W43 on the code audit's five blockers: eight sites (C1-C8, the ticket's
  amendment line). The four new rule sentences were shown to the operator in Bulgarian and approved in one dialog
  2026-11-29, four questions, each answered „Одобрявам (Препоръчано)": the delta scope at the whole-plan sites (C1-C4); an
  OPEN row blocks the landing on pass 2 and every later pass, and the skill's Output names the `outside the delta:` lines
  (C5); a carried `asked` row is CLOSED also when the operator's answer shows the loss is not there (C6); the consumer
  question's compile / type-check exception (C7). C8 (the wording of `NOTES.md`) and the COO's CHANGELOG corrections are no
  rule text and were not asked.
- C1 adds five words to an approved D-09 text (the delta block's first sentence now also sets aside YOUR TASK's "the complete
  plan"); C4 changes the sentence the plan's closing grep S16 recorded as "stays: it describes pass 1"
  (`templates/doctrine/plan.md.tmpl`, "The auditor reads the complete folder against the tree") - both inside the dialog's
  first answer.
- VERIFY ran once, at the handoff, with no baseline run at HEAD before the dispatch (`dev/PROJECT_OVERRIDES.md` § Test
  policy: the row's suite runs once); with zero failures at the handoff the bar "zero new failures by name" holds without one.
- VERIFY ran the self-check in its CI form (`--plugin-root .`), not the fixture form of `verify.commands`: a bump reds the
  fixture form's version row until the self-install (`dev/VERIFY_RUNBOOK.md` § Portion 1); the self-install's project-scope
  self-check proved the project layer after the commit.
- The Writer's accepted deviations: its own line wrapping (a few lines over 100 characters); W21 as the paragraph's last
  sentences without a blank line; the wording of the migration note and of `NOTES.md` on the ticket's brief.
- The operator's „da" after the mission report was taken as the word for AUDK-001 only (the report had asked for two words);
  the push word came later in his own message - „давай пушвай че те чакат консуматорите".
- At the archive the COO read the index's process section (Order and gates, steps 1-8) for a rule-class point born there
  without a pointer row: none - the steps restate standing rules and this ticket's own sequence; the read was by eye, with
  no grep and no positive control run.
- The self-install apply ran on the ticket's word: the plan's order-and-gates step 6, which the operator approved with the
  plan, names it.

## Events

| 2026-11-29 | `ORCHESTRATOR.md` § Verifying failure claims (no pipe into head) | catch | the COO's `rg --version \| Select-Object -First 1` denied by the Gate 4 habit guard; the command re-run without the pipe (this session) |

## Verification (what actually ran)

- Handoff, one parallel batch, once, logs under the session scratchpad: `node scripts/update/validate-payload.mjs
  --plugin-root .` exit 0 (`valid: 51 migration(s) in D:\promptandpray, payload version 0.3.26`); `node
  scripts/update/test-update.mjs` exit 0 (`checks: 495, failures: 0`); `node scripts/selfcheck/aiwf-selfcheck.js
  --plugin-root .` exit 0 (`==== 1809/1809 assertions passed ====`); render dry-run `node scripts/update/aiwf-update.mjs
  --dry-run --project-root . --plugin-root .` exit 0 (`dry run: 0.3.25 -> 0.3.26, 6 operation(s) planned`).
- The ticket's Acceptance lines (PowerShell 7, the Writer's script re-run by the COO to its own log): every line clean at the
  handoff; after round 1 only line numbers moved against the handoff log (`Compare-Object`). The nine round-1 markers print 1
  (the C2/C3 phrase 2); the old pass-2 forms and "has no such file" print nothing.
- Provenance grep `git grep -nP "[\x{0400}-\x{04FF}]" -- docs skills templates scripts schema hooks migrations examples
  README.md CHANGELOG.md` and `rg -n '\p{Cyrillic}' migrations/0051_audit-kinds`: no hits (handoff, after round 1, after the
  micro-round).
- After round 1 and again after the micro-round: `validate-payload` exit 0, the same line; the render dry-run exit 0.
- Fact-check gate (sonnet): handoff `CLAIMS: total=85 verified=85 false=0 unverifiable=0`; round 1
  `CLAIMS: total=32 verified=31 false=1 unverifiable=0` - the false row closed by a micro-round (§ Diff review).
- Code audit: pass 1, Codex gpt-6.2-sol xhigh, cold, `tokens used 145,158`, session
  `01a227b7-1b27-7550-9a58-3aa7a7fcc150` - `fail`, 5 blockers, 1 note. Correction round 1 was prose only: no verification
  pass (`ticket.md` § Loop shape and its overrides), verified by the fact-check gate and the COO's first-hand read.
- Self-install: `node "D:/pnp-live/scripts/update/aiwf-update.mjs" --apply --project-root "D:/promptandpray"` exit 0 -
  `updated: 0.3.25 -> 0.3.26, 6 operation(s) applied.`, `self-check: PASS - ==== 31/31 assertions passed ====`; the stamps
  `"installedPluginVersion": "0.3.26"` and `"lastMigrationApplied": "0051_audit-kinds"` grep-found in `aiwf.config.json`
  (lines 4, 5); the markers `is never offered alone` (ORCHESTRATOR.md:296), `two more findings are notes` (review.md:92),
  `The result is reported by kind, never by its total` (plan.md:139), `whose described assertion could stay green`
  (ticket.md:109) grep-found in the re-rendered files; the Reviewer agent reported "not on this installation (no record) -
  skipped".

## Remaining debt

- `skills/plan/SKILL.md`: the report paragraph names "the two triggers of **Pass economy**", a heading that stands in
  `plan.md` only (the skill's own paragraph is **Pass 2**) - ROADMAP § AUDITRULE line (20), the operator's dialog answer
  „В пътната карта (Препоръчано)".
- `templates/agents/reviewer.md.tmpl`, the plan-readiness paragraph: "On a pass 2 ..." names neither a later pass nor the
  closure by the operator's answer; the brief the Claude-hosted Reviewer is handed carries both - ROADMAP § AUDITRULE
  line (21), the same answer.
- The notes of the earlier migrations (`migrations/0050_audit-loss/NOTES.md` and before) carry the two sentences corrected
  in 0051's ("has no such file", "Every config key") - shipped history, not re-issued; the same answer.

## Diff review

The COO's reading of the whole diff (`.aiwf/AUDK-001-diff-review.md`, folded here):

- Read whole against the guard `3bc721f`: the 13 tracked payload files, `migrations/0051_audit-kinds/{ops.json,NOTES.md}`
  whole, the COO's `CHANGELOG.md` block and `README.md:22`. Every copied text compared word for word with `DECISIONS.md` by
  its `DEC:<lines>` pointer (W01-W23, W27-W43): identical. W24-W26: five `rerender-managed-region` ops in D-07's order,
  `ifRecorded: true` only on the Reviewer agent in the key order of `migrations/0050_audit-loss/ops.json:8`, one `note`
  `audit-kinds-0-3-26` with six docRefs, the manifest's last entry, `"version": "0.3.26"`.
- Before the pass: the row `class=code -> review.code: codex gpt-6.2-sol/xhigh, 1 pass` (resolver); no test file in the
  diff, so no skip / only / todo / reduced set to decide on; one line per acceptance criterion naming the defect its proof
  would see (a text missing, doubled or misplaced; an old sentence left; the proof clause or the `BLOCKERS:` line moved; a
  wrong op, id, version or manifest order).
- Pass 1's five blockers, each opened by the COO and found true: B1 a whole-plan read still ordered on a delta pass
  (the brief's YOUR TASK; the review skill's Step 1 and plan-mode Scope bullet; `plan.md` "The pass and the blocker
  contract"); B2 the later-pass output line and the landing threshold said "pass 2" only, and the skill's Output bullet named
  no `outside the delta:` line; B3 the carried-row rule had no closure by the operator's answer (D-10), and the migration
  note dropped that clause; B4 YOUR TASK's consumer question still blocked a compile-reported break (D-03), and the COO's
  CHANGELOG listed "an existing test the plan relies on" as a blocker outright; B5 `NOTES.md` said an all-Codex project "has
  no such file" (the skip reads the record, `scripts/update/migrate.mjs`:443-445) and "Every config key" is left alone (an
  apply writes the stamps, :890-891, and may refresh `$schema`, :743-746).
- Round 1, read back at its sites: C1 `readiness-codex.md`:26-27, C7 :15-17, C6a :34-36, C5b :128, C5c :145-146; C2
  `skills/review/SKILL.md`:141-143, C3 :316-318, C5a :335-336; C4 `plan.md.tmpl`:108-109; C6b the note (both sentences
  found by one grep); C8 `NOTES.md` whole. The audit's three scenarios walked over the corrected text: an offered delta
  pass (the block sets aside the first paragraph, YOUR TASK and the stop condition; the skill, `plan.md`, `review.md` and
  the Reviewer agent all name the delta form); a third pass with a carried OPEN row (the block's "a pass after the second"
  sentence, the output line and the threshold agree that the row blocks the landing); an `asked` row whose answer refutes
  the loss (the carried-row rule closes it on the answer written beside the row, as `plan.md`'s triage says).
- The round-1 fact-check's one false row: `NOTES.md` § What it leaves alone said the apply "leaves every other config key
  alone" - on load the engine normalises a config in the legacy bookkeeping shape (`scripts/setup/generate.mjs`:520-537,
  called at `scripts/update/migrate.mjs`:254) and writes the file in canonical key order (`migrate.mjs`:705-707), both
  opened by the COO; closed by a micro-round to the live Writer with the COO's text, read back at `NOTES.md`:72-80.
- The audit's note: the evidence pack said 13 tracked payload files and listed 14 paths (the COO's `CHANGELOG.md` and
  `README.md` counted in the list, not in the number) - the pack's own miscount, nothing in the tree.

## Scratch

- `.aiwf/AUDK-001-diff-review.md` - folded into § Diff review above, then deleted.
- `.aiwf/AUDK-001-review-brief.txt` - moved to `dev/backlogs/readiness/AUDK/AUDK-001-review-brief.txt`.
- `.aiwf/last-review-session.AUDK-001.txt` - its id stands in § Verification above, then deleted.
- `.aiwf/route-state.json` - cleared to `{}`; `.aiwf/checkpoint.md` - the live gate checkpoint (overrides § Loop shape), kept.

## Closing checklist

- the operator's own run on a real input - n/a: the outcome is the planner's, the auditor's and the COO's behaviour in a
  consumer session; it is first seen when the operator plans the next consumer plan on 0.3.26, and the `pnp-measure` rows
  record it;
- the diff review folded in above - yes;
- the ticket's finding lines on their roadmap area entry - ROADMAP § AUDITRULE line (19) marked `done e293aa4`, and the
  class-16 pointer line of 2026-11-24 marked `done e293aa4` (D-06);
- every out-of-scope finding registered - § Remaining debt: lines (20) and (21) on ROADMAP § AUDITRULE, the third left as
  history, all on the operator's dialog answer at the close; the plan's two open Deferred items moved to the roadmap as
  lines (22) and (23) (`dev/PROJECT_OVERRIDES.md` § Workflow);
- every scratch file found standing in the tree or moved into git before its delete - § Scratch;
- the next ticket: none in this plan; the tag `v0.3.26` goes on this record's commit and is pushed with `main`.

## Measurements

| pnp-measure | ticket | AUDK-001 | code pass: code defect 5 / test defect 0 / record or form only 0 | correction rounds 1 | effort: test Writers / production Writers / fact-check - | defects after the close 0 | plan wrong at execution 2 |

- Plan wrong at execution (1): the plan's closing greps enumerated the phrases the new texts replace, not the untouched
  sentences that state a rule the new texts contradict - the whole-plan instructions a delta pass still met (one of them
  recorded by S16 as "stays"), the "pass 2" wording of the output line and the landing threshold, the carried-row rule
  without D-10's closure, YOUR TASK's consumer question against D-03. The code audit found them; they cost one prose
  correction round and four operator dialog answers. The same kind of miss as AUDR-001's.
- Plan wrong at execution (2): W24 told the Writer to write `NOTES.md` on the sections of `migrations/0050_audit-loss/NOTES.md`,
  which carries two statements the engine does not make true; they were copied, the audit and the round-1 fact-check found
  them, and they cost part of round 1 and one micro-round.
- Sources: the code-pass kinds from the verdict as returned (five blockers: four contradictions in the product's doctrine
  text, one false statement in the release's own notes); one Writer for the whole ticket, so the effort split is `-` (its
  agent usage: 199,890 tokens, the last notification; the two fact-check agents 85,978 and 77,683).
