# AUDK - research (2026-11-29, HEAD c722112) - the DELTA over `archive/025_PLAN_AUDR_2026-11-24/RESEARCH.md`

Two sonnet scan agents (the audit side; the planning side with a consumer's local rules). The COO opened every pointer below
that carries no mark; AGENT = the agent's pointer, not re-opened. Content authority: ROADMAP § AUDITRULE lines (18), (19);
`dev/changes/measure-evaluation-2026-11-29.md` (the counts) with its evidence files `-rows.md`, `-readiness.md`.

## 1. Code Map

| file | role today |
|---|---|
| `templates/doctrine/review.md.tmpl` | review stage: § Plan readiness (the output contract), § A blocker names a loss (the loss list, the notes, the dual), the verdicts |
| `templates/briefs/readiness-codex.md` | the readiness brief: questions, the pass-2 slot, TEST POLICY / PRODUCT STAGE, a whole copy of the blocker contract, INFO examples, the output shape |
| `templates/doctrine/plan.md.tmpl` | plan stage: the cycle paragraph, the pass and the blocker contract, triage, pass economy, the six checks |
| `templates/doctrine/ticket.md.tmpl` | ticket stage: § Proof-surface feasibility (a proof that cannot observe the property is a readiness blocker) |
| `templates/ORCHESTRATOR.md.tmpl` | the core: the four operator gates, the product-dialog sentences, rule 9 (a question is a dialog) |
| `skills/plan/SKILL.md` | the planning cycle: Step 2's three questions, Step 3's decisions, Step 4's planner, Step 6's triage, pass 2, approval report, `pnp-measure` plan row |
| `skills/review/SKILL.md` | plan-readiness mode (the output line, the round file), Step 3's resume policy |
| `templates/briefs/planner.md` | the planner brief: slots, folder contract, the five-item handoff |
| `templates/agents/reviewer.md.tmpl` | the Claude-hosted reviewer's plan-readiness paragraph |
| `docs/READINESS_CLASSES.md` | the 18 classes; rows 1 (unread consumer) and 9 (test that cannot prove) |
| `migrations/0050_audit-loss/` | the pattern of the last release: re-render ops + one note |
| `migrations/index.json`, `.claude-plugin/plugin.json`, `CHANGELOG.md`, `README.md` | the manifest, the version source, the block, the version line |

## 2. What the code does today

1. The readiness output is one table `| id | class | property the plan must have | evidence | hint |` and one line
   `BLOCKERS: <n> INFO: <m>` (pass 2 adds `CLOSED: <k> OPEN: <j>`): `readiness-codex.md`:94-102; the class cell holds the word
   BLOCKER or INFO, the property cell opens `Class <n>:` (:98). No kind, no split. Restated as a pointer in
   `review.md.tmpl`:45-47 (AGENT), `plan.md.tmpl`:105-107, `skills/review/SKILL.md`:333, `reviewer.md.tmpl`:96.
2. The loss list, two whole copies: `review.md.tmpl`:75-101 (AGENT; the rendered copy read: `.claude/aiwf-native/doctrine/review.md`:63-89)
   and `readiness-codex.md`:47-71. Seven losses - stored data or money wrong; an access, tenancy or permission hole; a migration;
   a race or a lock order; something the user sees wrong or cannot do; a decision left to the Writer; "a proof that does not test
   the ticket's own product property - its assertion stays green when the property is broken, or it probes another object than
   the one the ticket changes" (`readiness-codex.md`:51-53).
3. The dual already makes one run-time catch a note: "a test the change breaks is a note at readiness, because it fails at the
   run" (`readiness-codex.md`:67-68). No sentence anywhere about a test the ticket has yet to write, and none about a compile or
   type-check break at readiness (AGENT: 0 hits for `type-?check|compile|tsc` in templates / skills / docs except the code-pass
   `review.md.tmpl`:272).
4. `ticket.md.tmpl`:118-121: "A proof that cannot observe the ticket's own property is a **readiness blocker**
   (`review.md` § A blocker names a loss), not an execution-time note; a verify command whose path, project or flags are only
   wrong as written is a note there".
5. INFO examples in the brief: eleven lines, `readiness-codex.md`:81-91; "A pass that returns zero INFO over a plan carrying any
   of the above has misfiled them as BLOCKERs" (:92). Out of scope: "the design choices the decisions record as the operator's"
   (:73-75).
6. Class rows: 1 unread consumer (`READINESS_CLASSES.md`:20), 9 "test that cannot prove (a mock stands in for the property)"
   (:28), 12 open decision left to the Writer (:31). No row for a compile break. "The list grows with a release, never with a
   session" (:15-16).
7. Pass economy: a second pass "only on the operator's own explicit word, and only when pass 1 returned a BLOCKER that reverses
   a decision the operator made ... or the COO names a risk - security, tenancy, concurrency, transactions - after a substantive
   revision" (`plan.md.tmpl`:130-134; `skills/plan/SKILL.md`:257-263 "Ask for it in one sentence naming the trigger").
   Trigger-based; nothing says how the result is reported or that a pass is never offered on the count.
8. Resume policy: "resume answers 'is the DELTA sound'; cold answers 'is the WHOLE still sound'"; a readiness pass after the
   first may resume only with its compensations and on the operator's word (`skills/review/SKILL.md`:457-476, AGENT).
9. The approval report: "the passes run with their BLOCKER counts and dispositions" (`skills/plan/SKILL.md`:265-268) - the
   total, per pass. The only split by kind is the plan row's `pass 1: loss named <n> / no loss named <n> / rejected <n>`
   (:274-277), written into the index, not reported.
10. `plan.md.tmpl`:125-126: "The auditor's cut question (`docs/READINESS_CLASSES.md` class 16, under check 4 below)" - check 4
    is the dependency order (`plan.md.tmpl`:154-165, AGENT) - ROADMAP § AUDITRULE line (14).
11. The operator-question path of the cycle: Step 1 asks nothing; Step 2's three questions (real inputs, what stays, what
    retires) go to him in ONE dialog only where unanswered (`skills/plan/SKILL.md`:115-121); Step 3: an open question stops the
    skill, "Engineering choices are the COO's: they are decisions with a one-line why, never questions" (:134-138). Nothing
    asks for an alternative, a cost, or a list of what the plan decided about what the user sees.
12. The planner: "You do not decide anything the decisions do not already decide" (`planner.md`:4); its handoff has five items
    (:78-85) - none lists a choice it made about what the user sees.
13. The core's product sentences (`ORCHESTRATOR.md.tmpl`:303-312): the gate "product/UX choices (what the user sees or loses as
    functionality)"; "A product dialog names the exact field or behaviour the user loses and the definition that makes it so";
    "One class always stops: the user sees less than before". `templates/CLAUDE.md.tmpl`:134-135 (AGENT): "On a product or UX
    choice with two or more options, STOP and wait" - a shape offered as ONE option meets neither sentence.
14. `plan.md.tmpl`:68-70: the COO "asks the operator only when an unresolved alternative would materially change product
    intent, an architecture boundary, security/external risk or cost, or an irreversible outcome".
15. Release pattern: `migrations/0050_audit-loss/ops.json` - `rerender-managed-region` for `doctrine/review.md`, `plan.md`,
    `ticket.md`, the reviewer agent with `ifRecorded: true`, one `note` (`id`, `text`, `docRefs`); `targetPluginVersion`. The
    core is re-rendered by the same op (`migrations/0033_doctrine-stages/ops.json`:10:
    `{ "op": "rerender-managed-region", "file": ".claude/aiwf-native/ORCHESTRATOR.md", "region": null, "template": "templates/ORCHESTRATOR.md.tmpl" }`).
    `migrations/index.json`:51 last entry `0050_audit-loss` -> 0.3.25; `.claude-plugin/plugin.json`:3 (AGENT); `README.md`:22
    `**v0.3.25. Public since 0.2.0.**` (AGENT).
16. The migration's write sequence (readiness round 1, I5): the update engine applies a migration's operations one by one -
    each `rerender-managed-region` replaces its file - and then writes the config ONCE per migration, stamping
    `lastMigrationApplied` and `installedPluginVersion` (`scripts/update/migrate.mjs`:879-892). 0051 adds no statement to that
    sequence: four file replacements, a fifth - the Reviewer agent - only where that file is recorded (an op with
    `ifRecorded: true` and no record is skipped: `scripts/update/migrate.mjs`:441-446; readiness round 3, I2), the note, the
    one config write. What runs beside an apply - a planning session and its
    audit - is unstated for every migration and stays ROADMAP § AUDITRULE line (12); this plan does not change it.
17. The core's summary rule: "Never a whole plan in front of the operator: a few lines - the tickets and their order, the
    audits passed, the blocker and correction counts, the gates left - and the path" (`templates/ORCHESTRATOR.md.tmpl`:344-345).
18. The Claude host's plan-class variant dispatches a `reviewer` with the readiness brief and names no continuation
    (`skills/review/SKILL.md`:524-528); the resume flag and policy are the codex branch's (:427-476).
19. Who tells the auditor to read the whole folder, and who reads its result (readiness round 2, B3, B11): the Reviewer
    agent's plan-readiness paragraph - "read every file of that folder from disk" (`templates/agents/reviewer.md.tmpl`:92-97);
    the review stage - "Read the complete folder against the tree" (`templates/doctrine/review.md.tmpl`:37); the COO reads the
    `-o` file "with Grep - the `^BLOCKERS:` line and the table rows" (`skills/plan/SKILL.md`:235-236); `/pnp:review` Step 4
    relays "the findings table and its `BLOCKERS:` line" (`skills/review/SKILL.md`:569-570). The Reviewer agent is re-rendered
    only where it is recorded (`migrations/0050_audit-loss/ops.json`:8, `"ifRecorded": true`).

## 3. Consumers and adjacent contracts

- One more short restatement of the pass-2 trigger that stays (readiness round 2, I1): `docs/OPERATOR_PROTOCOL.md`:113-114.

- Short restatements of the pass-2 trigger that the two triggers still fit, and that stay (readiness round 1, I1):
  `scripts/setup/aiwf-roles.mjs`:577 (the `/pnp:roles` table's note), `skills/roles/SKILL.md`:133-134,
  `templates/PROJECT_OVERRIDES.md.tmpl`:180-182.

- No script parses the output line, the table or a `pnp-measure` row (AGENT: grep `BLOCKERS|INFO|CLOSED:|OPEN:|loss named|pnp-measure`
  over `scripts/ hooks/ schema/ examples/` - one hit, `scripts/selfcheck/aiwf-selfcheck.js`:4817, a wrapper-stdout stub byte
  test, not a contract pin). The wrappers and `plan-gate.js` forward `Class: plan` and check the stamp only (AGENT).
- No test asserts the wording of `review.md`, `plan.md`, `readiness-codex.md`, `planner.md`, `ORCHESTRATOR.md` or the classes
  (AGENT); `scripts/setup/test-setup.mjs`:1644-1649 pins `plan.md.tmpl` § The ledger fence byte for byte (AGENT) - outside every
  site below.
- The blocker contract's copies and pointers that move together: `review.md.tmpl` § A blocker names a loss, `readiness-codex.md`
  :47-71 and :77-92, `ticket.md.tmpl`:118-121, `READINESS_CLASSES.md` rows 1 and 9, `reviewer.md.tmpl`:96-99.
- The output contract's prose readers that move together: `readiness-codex.md`:94-102, `review.md.tmpl`:45-47,
  `plan.md.tmpl`:105-107, `skills/review/SKILL.md`:333, `skills/plan/SKILL.md`:235-237, `reviewer.md.tmpl`:96,
  `docs/CODEX_REVIEW_QA_RECIPE.md`:232 (AGENT).
- The plan row: written at `skills/plan/SKILL.md`:274-277; `planner.md`:50-52 ("You write no `## Measurements`"); read by a
  hand grep only. Rows already written by consumers keep the 0.3.25 cells.
- Release pins are computed, not literal (AGENT: the self-check's manifest check `aiwf-selfcheck.js`:3232-3330, "installedPluginVersion
  equals the payload version" :7753; `validate-payload.mjs` requires a `note` op to carry `id`, `text`, `docRefs`).
- Rendered copies: `.claude/aiwf-native/ORCHESTRATOR.md`, `doctrine/{review,plan,ticket}.md` reach a project only through the
  migration's re-render; `templates/briefs/*` and `skills/*` are read at run time from the plugin root.

## 4. What already exists

- The note mechanism at readiness: INFO rows and the dispositions `note: land` / `note: drop` (`skills/plan/SKILL.md`:245-248,
  `plan.md.tmpl`:111-114) - a landed note still reaches the plan's text; it counts no revision and triggers no pass.
- The trigger rule for a second pass (fact 7) and the delta / whole distinction of a resumed and a cold pass (fact 8).
- The product gate and the dialog form (fact 13; rule 9: one topic, numbered options with the consequence of each, the
  recommendation first, up to four points).
- A consumer's local rules on the same ground (Silerax, read-only, AGENT - quoted in the agent's reply):
  `D:\Stratex\.claude\aiwf-native\doctrine\plan.md`:263-269 "The deliverable is agreed before the planner" - a dialog with the
  lighter and the heavier option and each one's cost, before the planner, a Rulings row as its countable;
  `D:\Stratex\.claude\aiwf-native\ORCHESTRATOR.md`:596-609 "A product decision is never taken as an engineering one";
  :611-615 "A case the UI can settle is settled with the operator"; `plan.md`:323-342 "Five COO checks before a paid readiness
  pass". They are broader than this plan's part 1 (the form of the deliverable, the ticket count, the passes) and stay the
  consumer's.
- The recorded cases the new texts are read against: the 182 readiness rows of the six plans, one table row each, in
  `dev/changes/measure-evaluation-2026-11-29-readiness.md`.

## 5. Paths touched without being named

- This repository's self-install: `.claude/aiwf-native/ORCHESTRATOR.md`, `doctrine/review.md`, `plan.md`, `ticket.md` -
  re-rendered by `/pnp:update --apply` after the code commit, never by hand; `.claude/agents/reviewer.md` is not recorded here.
- `templates/CLAUDE.md.tmpl`:134-135 (the managed region's "two or more options" sentence) - not changed by this plan.
- `templates/memory-seeds/` - no seed on readiness, blockers, passes or product choices (AGENT, both agents).
- `docs/CODEX_REVIEW_QA_RECIPE.md`:232 names the output line (AGENT).

## 6. Unknowns

- None that blocks a decision. Whether PRCCD's D-08 and D-09 carried no operator word is the record's statement
  (`D:\Stratex\dev\backlogs\archive\104_PLAN_PRCCD_2026-11-27\records\PRCCD-003.md`:31-33, read), not re-read in its DECISIONS.
