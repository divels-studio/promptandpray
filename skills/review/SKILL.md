---
name: review
description: Run the Reviewer (engine-neutral - Codex or Claude per roles.json) over the current working diff, or over a plan folder in plan-readiness mode. Read-only; returns pass / pass-with-notes / fail, or a findings table for a plan.
allowed-tools: Read, Grep, Glob, Bash, Agent
---

# /pnp:review - Code Reviewer (engine-neutral)

Adversarial, **read-only** code/design review of the Writer's diff. The Reviewer role is
**engine-neutral**: its host is data in the project's `.claude/aiwf-native/roles.json` - the
**audit table**, one row per review class - resolved by the plugin's role resolver -
`scripts/native/ps/aiwf-roles.ps1` on os `windows`,
`scripts/native/sh/aiwf-roles.sh` on os `linux`/`macos` (`{{config.os}}`, read in Step 0, decides
which; the two channels have the same CLI contract and the same exit codes). This skill resolves the
row for the ticket's class once and dispatches one of two branches:

- **engine `codex`** -> the canonical wrapper for this OS channel,
  `${CLAUDE_PLUGIN_ROOT}/scripts/native/ps/codex-review.ps1` or
  `${CLAUDE_PLUGIN_ROOT}/scripts/native/sh/codex-review.sh` (`docs/CODEX_REVIEW_QA_RECIPE.md`) -
  read-only by a **hard OS `--sandbox read-only` cell**; the wrapper locks the flags and reads the
  brief from the per-ticket file `-BriefFile` / `--brief-file` names (stdin is the fallback).
- **engine `claude`** -> the `reviewer` subagent via the **Agent tool** (the project's rendered
  reviewer agent) - read-only by a `Read/Grep/Glob`-only tool allowlist. **Gate 1 catches the
  Edit/Write family; the Claude review path is tool-availability + convention + git reversibility,
  with NO OS cell; the hard OS boundary applies only on the codex read-only path.**

Either way the Reviewer reports; it never edits, commits, or pushes.

Arguments: the ticket ref and an optional scope hint.

## Step 0 - Project context (mandatory for every `/pnp:*` skill)

1. **Resolve the project root.** Run `git rev-parse --show-toplevel`. If that fails (not a git
   worktree), fall back to `project.root` in the config below. If neither resolves, stop and say
   so - no skill guesses a root. `<root>` below means this path.
2. **Read the config.** `<root>/.claude/aiwf-native/aiwf.config.json`. If it is missing, stop with
   one line: *PromptAndPray is not installed in this project - run `/pnp:setup`.*
3. **Version interlock.** Run
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/update/aiwf-update.mjs" --check --project-root "<root>"`.
   Exit 0 = this project is current. Any non-zero exit = migrations are pending: **stop** and point
   the operator at `/pnp:update`. The command reads only.
   Two skills are documented exceptions and run anyway: `/pnp:update` and `/pnp:selfcheck`.
4. **Reading is not a shell job.** Read or inspect files with the Read/Grep/Glob tools - never
   `cat`/`grep`/`ls`/`head`/`node -e` through the shell for reading; the shell is for execution
   (tests, git, build).

Notation: `{{config.some.key}}` in this document means *substitute the value you read in step 2*.

## Step 0.5 - Doctrine read

Read `.claude/aiwf-native/ORCHESTRATOR.md` (the core) and `.claude/aiwf-native/doctrine/ticket.md`
(the ticket stage: the brief contract, the roles' boundaries, the loop's shape, fail aggregation)
IN FULL before Step 0b, and note `git rev-parse HEAD` at that read - a session that starts cold on
this skill reads its stage by construction.

**Its suppression dual.** Skip the read when this session already read the current text of both:
`git diff <the HEAD noted at that read> -- .claude/aiwf-native/ORCHESTRATOR.md
.claude/aiwf-native/doctrine/ticket.md` returns empty - the case of a session that entered by
`/pnp:work` or `/pnp:mission`. Any other result - a line of diff, or an error - means read them
again. After a context compaction both are read again, whatever the diff says.

## Step 0b - Resolve the row for this ticket's review class (run the resolver once)

Two reads, one command. **First** take the `Class:` line of the ticket brief the COO authored -
`Class: plan | code | docs`, and **`code` when the line is absent** (Step 0c says what each class
covers). **Then** run the channel `{{config.os}}` selects, passing that class: the resolver returns
the audit table's effective row - engine, model, effort and `passes` - for that class alone. Both
channels print the same snapshot object.

**os `windows`:**

```powershell
$row = pwsh -NoProfile -File "${CLAUDE_PLUGIN_ROOT}/scripts/native/ps/aiwf-roles.ps1" `
  -Role reviewer -Class <class> -RolesPath "<root>/.claude/aiwf-native/roles.json" -AsJson `
  | ConvertFrom-Json
# $row.engine -> 'codex' or 'claude';  $row.model -> the model that engine runs;
# $row.passes -> this class's configured pass CEILING (pass 1 rides the ticket's word;
#                every further pass takes the operator's own word)
```

**os `linux` / `macos`:**

```bash
bash "${CLAUDE_PLUGIN_ROOT}/scripts/native/sh/aiwf-roles.sh" \
  --role reviewer --class <class> --roles-path "<root>/.claude/aiwf-native/roles.json" --as-json
# prints one JSON object, whose fields you read:
# {"role":"reviewer","class":..,"engine":..,"model":..,"effort":..,"passes":..}
```

`-RolesPath` / `--roles-path` is mandatory: the plugin payload has no project of its own, so the
path is built from the root resolved in Step 0.

`-Class` / `--class` is a **reviewer-only** flag, and it is judged on being PASSED rather than on
its value - an empty string is an error, not a quiet fall-back to the classless form, which is a
different contract with a different output. The resolver prints one line to stderr and exits **2**
when the class is not one of `plan|code|docs`, when it is combined with another role, and when the
project's `roles.json` carries no `review.<class>` record - that last one naming `/pnp:update`,
because a `roles.json` rendered before the audit table is an installation one update behind, not a
row to guess at. On any non-zero exit, stop and report the misconfiguration to the COO; do not guess
a host. The one exception is a MISSING `roles.json`: the resolver returns the factory fallback
(`claude` / `opus` / `high`) with the factory pass count and exits 0 - a broken installation running
read-only on Claude, never a paid engine nobody chose.

`$row.engine` selects the branch in Step 3; `$row.model` is the model that branch runs.

## Step 0c - What the class selects (a configuration you can see, not a rule)

The class names a ROW of the **audit table** - `review.plan`, `review.code`, `review.docs` in
`aiwf.config.json`, rendered into `roles.json` - and the row carries the host and the pass count.
Nothing in this skill hardcodes which engine audits what: `/pnp:roles` prints the whole table and
changes it.

- **`Class: code`** - anything that runs, is imported, or is tested. Row `review.code`.
- **`Class: docs`** - the overrides document, README, skill/doc prose, any implementation diff with
  **no executable artifact** in it. Row `review.docs`. It starts out inheriting the same auditor as
  `review.code`: "a docs-class diff goes to a Claude host" is a value the operator can read and
  change, not a rule this document carries.
- **`Class: plan`** - a plan-readiness pass over a durable R2/R3 plan before implementation. Row
  `review.plan`, whose `passes` is the ceiling of readiness passes (see "Plan-readiness mode").

`$row.passes` is that class's configured pass CEILING, not a budget the COO may spend on its own:
pass 1 runs on the ticket's standing word, and EVERY further pass is dispatched only after the
operator's own explicit word, one word per pass. For `code` and `docs`: `1` = one Reviewer pass
(the factory value); `2` = a second full pass available after the first returns `pass`, dispatched
only once the operator says so; `0` = **no auditor** - the COO
reviews first-hand and the fact-check gate still runs. `/pnp:roles --show` prints a zero row as
`no auditor`, so it can never be a silent omission. For `plan`, see "Plan-readiness mode".

Say in one line which row you took and where it came from (`class=docs -> review.docs: codex
gpt-5.6-sol/high, 1 pass`), so the COO's record shows the host was resolved, not defaulted. A
docs-class ticket that gained an executable artifact is code class - the same rule that ends R1
(`work.md` § Routes).

## Step 1 - Gather the review scope (read-only)

- Confirm the branch and tree state you intend to review. Run git **bare** from `<root>` (which is
  the session's cwd): `git rev-parse --abbrev-ref HEAD` and `git status --short`.
- Capture the diff (working diff by default; a named base/paths if the scope hint says so), e.g.
  `git diff` (+ `--cached`) or `git diff <base>...HEAD`.
- **Plan-readiness variant:** for a plan-readiness check (a durable R2/R3 **plan** before
  implementation - see "Plan-readiness mode"), the scope is the **whole plan folder + the repo
  prerequisites it claims**, not a diff; on a delta pass it is the brief's delta form -
  the carried rows, the revised text it lists and their consumers - not the whole folder.
- Do **not** modify anything; this is a read/review step.

## Step 2 - Build the brief

Fill this template (implementation-diff review). **Risk threshold** and **stop condition** are
mandatory (without them the Reviewer can loop forever) - take them from the ticket brief the COO
authored. **For a plan-readiness check, use the readiness brief shape below instead.**

```
COVERED BY: operator word "<quote>", <date>
  (the first line of the brief: the operator's word this pass rides, quoted verbatim - the
  ticket's standing word for a first pass, the pass's own word for any later one)
Review the diff for ticket <TICKET_REF> on branch <branch>.

Class: plan | code | docs
  (the COO fills this in - `code` is the default when the line is absent; it names the row of the
  audit table that Step 0b resolves, and it is what "an executable artifact ends docs class" is
  judged against)
Ticket: <TICKET_REF>
  (a line of its own, first column: the wrapper keys the Reviewer's session-state file by it, so a
  pass of another ticket or a plan's readiness pass on the same tree never overwrites this pass's
  resume id; `<TICKET_REF>` is `A-Za-z0-9_.-`, 1-64 characters)

SCOPE / DIFF:
<the exact diff or a precise description of the files+ranges to review>
  - codex branch: you MAY paste the diff OR name the git command that reproduces it (Codex runs
    read-only in the repo and can reproduce it).
  - claude branch: you MUST paste the FULL diff here - the Claude reviewer has only Read/Grep/Glob
    and cannot run git, so the "name the git command" shortcut is codex-branch-only.

CARRIED BLOCKERS
<the previous pass's blocker list, quoted exactly as it was returned - or `none - this is pass 1`.
A verification pass after a correction round fills this in, and every NEW blocker it raises
declares why the previous pass could not see it (`ticket.md` § Fail aggregation).>

EVIDENCE PACK (a first `code`-class pass carries one; see below for what it is and is not):
<the file:line evidence the COO already holds - the worklist pointers and the anchors the ticket
was authored against. The pack is a selection made by the audited side: read the tree past it, run
your own probes, and report an incomplete pack as a finding. For a ticket whose brief says
`E2E: yes`, the pack names the log path of the green E2E run made at the handoff and, beside it,
the copy of its JSON report, `<scratchDir>/<REF>-e2e-report-<N>.json` (`/pnp:qa` Step 2).>

PRODUCT BOUNDARY CHECKS:
<one line per entry of `config.review.productBoundaryChecks`, verbatim - or `none`. A Codex host
reads no `.claude/agents/` file, and the root `AGENTS.md` it reads is role-free, so this slot is
how the project's boundaries reach it.>

TEST POLICY: <`{{config.paths.overridesDoc}}` § Test policy, plus any document that section names -
or `none` when the project carries no such section. The project decides what is tested and at which
layer; you decide whether a test that exists is honest and whether the code is correct. The absence
of a test the policy excludes is never a finding. The floor no policy lowers: a behavior that writes
stored data, computes money, or sits on a migration, access-policy, grants, auth or permission-model
surface always owes its proof (the stage file's "The project's test policy and the auditor").>

PRODUCT STAGE: <the overrides document's § Product stage - or none>

RISK THRESHOLD: <which defect severity blocks - e.g. "block on correctness/security/data-loss;
note-only for style">
STOP CONDITION: <when you have enough evidence and must stop - e.g. "stop once every changed
file is reviewed against the acceptance criteria; do not propose redesigns">
BUDGET TARGET: keep the brief dense and return ALL material blockers in ONE round - aim for a
single round. (This is a throughput target only; it does NOT change the authority minimums -
the correction-round cap and the `review.plan.passes` ceiling are unchanged.)

OUTPUT CONTRACT (single round - return ALL material blockers at once; a later round may not
raise a blocker that was already visible):
  First line: exactly one of `pass` / `pass-with-notes` / `fail`
  (per the review stage file at <absolute path of <root>/.claude/aiwf-native/doctrine/review.md>,
  read IN FULL before the pass - plan readiness returns its own findings table instead - see
  "Plan-readiness mode").
    - `pass`            = no blocker at or above the risk threshold; nothing left to note.
    - `pass-with-notes` = acceptable now; only notes on tests (the stage file's "Test findings on
                          confirmed code": a weak or missing test over code you confirmed correct
                          is a note, never a blocker; on the floor of the TEST POLICY slot it is a
                          REQUIRED note - list those under their own heading) or narrow, local,
                          non-blocking notes remain.
    - `fail`            = at least one blocker at/above threshold. List blockers first (each with
                          file:line and why it blocks), then non-blocking notes, then the exact
                          next action.
  Do not fix anything - you are read-only. Report only.
```

Substitute the checklist path when you write the brief: the Reviewer runs outside this session and
cannot expand `${CLAUDE_PLUGIN_ROOT}` itself, so paste the resolved absolute path.

**Before the dispatch, grep the diff for narrowed tests:** `skip`, `only`, `todo` and reduced test
sets, with one decision recorded per hit in `<scratchDir>/<REF>-diff-review.md` - green by narrowing
is not accepted (`review.md` § Test quality).

**The evidence pack, and the one thing it is not.** A first `code`-class pass carries an evidence
pack: the `file:line` evidence the COO already holds from authoring the ticket - the worklist
pointers, the anchors, the surfaces it read first-hand - handed over so the pass is spent on
JUDGMENT instead of on rediscovering where the change lives. That claim is qualitative and it stops
there: the pack is not a cost promise, and nothing here says a pass that carries one is cheaper or
shorter than a pass that does not. In the same breath, the pack is a SELECTION MADE BY THE AUDITED
SIDE, so the Reviewer keeps the right and the duty to read the tree beyond it, to run its own
probes, and to raise what the pack does not mention - a pack that turns out to be incomplete is
itself a finding.

## Step 2b - Fact-check gate before every diff pass above the scan tier

**Before dispatching any diff pass whose model is above the scan tier - a codex pass, or a
claude reviewer on anything but a scan-tier alias: `opus`, `fable`, or ANY exact model id - the COO
runs ONE cheap read-only scan agent over the PROSE of the diff.** An exact id (e.g.
`claude-opus-5-5`) always counts as above the scan tier: PnP does not rank exact ids against the
tiers, so it takes the safe direction and runs the gate. Such a pass costs the operator either
external quota or top-tier tokens, and the Reviewer's job is to verify DECISIONS - not to discover
that a path, a line number, a count or a command in the text does not exist. Those are checkable by
anything that can read the tree, and finding them at review price is the most expensive way to find
them (`ticket.md` § The COO write boundary runs along artifact class, not size - "COO-authored text
is reviewed like the Writer's").

**What the gate checks, by class.** On `Class: docs` every factual claim of the prose. On `Class:
code` only the CROSS-REFERENCE claims: a pointer into another file (a `file:line`, a symbol, a
decision id), a fixture fact a test asserts, a count, a command, a claim about how an engine, a hook
or a library behaves - a comment that only describes the line under it is the auditor's to read, not
the gate's. **Its suppression dual:** a prose delta of a few lines carrying no pointer - a reworded
sentence, a comment - is the COO's own first-hand read, recorded as one line in
`<scratchDir>/<REF>-diff-review.md`; no agent is dispatched for it.

**One agent for a short diff, two for a long one.** When the prose of the diff runs past roughly a
hundred claims, a `haiku` scan first EXTRACTS the claim list - one row per claim: the doc line, the
claim shortened, the file it points at; no verification - and the `sonnet` scan below then verifies
THAT LIST (handed to it under DOCUMENT in place of the diff), so the judgement runs over a list
instead of over the whole diff; a shorter diff takes the one `sonnet` scan with the diff pasted.
Either way the verifying agent is dispatched with the **Agent tool**, `subagent_type: "Explore"` (or
whichever read-only scan agent this harness ships), `model: sonnet`, and exactly this task - written
here so it is reusable verbatim:

```
Verify EVERY factual claim in the prose of this document - path, line number, count, command,
identifier, engine/hook behavior, library behavior - against the tree as it is now. A claim about
a hook or an engine is verified in the code that implements it (scripts/, hooks/),
never in a document that describes it; a claim about a library is verified in node_modules (or the
installed package), never from memory. Return a LEDGER with one row per claim, in document order:
<doc line> | <claim, shortened> | VERIFIED <file:line> | FALSE <correct value> | UNVERIFIABLE <why>
Compress the reply, not the work: every FALSE and UNVERIFIABLE row in full, in document order;
the VERIFIED rows folded per target file into one line each,
VERIFIED <file>: <n> claims (doc lines <a>, <b>, ...) - every claim is still opened.
No sampling, no spot-checking, no "everything else resolved": a claim you did not open is
UNVERIFIABLE with the reason "not opened". End with
CLAIMS: total=<n> verified=<n> false=<n> unverifiable=<n>. No verdict, no review, no suggestions.

DOCUMENT:
<the diff the review brief carries>
```

The gate runs over a DIFF only. A plan gets no fact-check agent: its facts are the research's
pointers, and its pass is guarded by the mechanical plan gate instead (Plan-readiness mode below).

**Sampling breaks the contract.** An output that says "spot-checked", "deeply on", "the rest is
fine" - or that carries no `CLAIMS:` line - is not a result: the same diff is re-dispatched, and
the pass waits for it.

Then: the COO fixes every FALSE row and closes every UNVERIFIABLE one, and **only then** dispatches
the pass over the corrected tree. The gate may be skipped only when the reviewer itself runs on a
scan-tier model (`haiku`/`sonnet`) - there is nothing more expensive than the gate to protect -
and even then it is cheap enough to be worth running on a prose-heavy diff. That skip is read off a
scan-tier ALIAS, never off an exact model id.

The fact-check agent is **not** a review: it returns no verdict, it is never counted as a pass, and
it never replaces the Reviewer's pass.

## Plan-readiness mode (a plan folder, before execution)

The cycle around this pass - research, decisions, the planner, the stamp, the triage, the revision,
the approval and the landing - is `/pnp:plan`. This mode is the pass itself, and only that:

- **Host:** the `review.plan` row - Step 0b resolved it with `-Class plan`; `/pnp:roles` shows and
  changes it. What is NOT configurable: the planner and the COO never approve their own plan, and a
  plan-class pass does not start while the folder fails its mechanical contract.
- **Scope** is the plan FOLDER the brief names - the index, `DECISIONS.md`, `RESEARCH.md`,
  `tickets/` - read against the repository, not a diff. On a delta pass the scope is the brief's
  delta form - the carried rows, the revised text it lists and their consumers - not the complete
  folder. No fact-check agent runs before it (Step 2b is for a diff).
- **Brief.** Three fixed lines, each at the first column, exactly once, the paths plain ASCII and
  relative to `<root>`, then the text of `${CLAUDE_PLUGIN_ROOT}/templates/briefs/readiness-codex.md`,
  filled - the blocker contract, the risk threshold, the stop condition and the output shape live
  there, not in the diff template above:

      COVERED BY: operator word "<quote>", <date>
      Class: plan
      PLAN: <plansDir>/drafts/<ABBR>

  `scripts/engine/plan-gate.js` reads `Class:` and `PLAN:` and checks the folder exactly as
  `--check` does, stamp included: the codex wrapper refuses (exit 2) before the engine starts, and on
  the claude branch Gate 2 denies the `reviewer` dispatch. A refusal spends nothing - fix what it
  names, stamp the folder again, dispatch again. **Honest limit:** the gate proves the folder's
  shape, its citations and that the text is the stamped one; it cannot prove the plan is good, and
  it recognises a plan pass only by the class flag or the `Class: plan` line.
- **Output.** The findings table `| id | class | property the plan must have | evidence | hint |`
  and one line `BLOCKERS: <n> INFO: <m>` (pass 2 and every later pass add `CLOSED:` / `OPEN:`; a
  delta pass adds its `outside the delta:` lines) - not
  `pass`/`pass-with-notes`/`fail`. A BLOCKER names a loss - the stage file's
  "A blocker names a loss", carried whole by the readiness brief; its class cell
  carries one loss word of that brief's OUTPUT SHAPE; INFO never causes a revision. The COO
  reports the result by kind, never by its total (`plan.md` § Plan readiness review).
- **One invocation = ONE pass**, and the pass economy reads the row unchanged: `$row.passes` is the
  ceiling (factory 2); `0` means no auditor, a configuration `/pnp:roles` prints as `no auditor`.
  Pass 1 rides the plan's standing word. Pass 2 runs only on the operator's own word, and only when
  pass 1 returned a BLOCKER that reverses a decision the operator made, or the COO names a risk -
  security, tenancy, concurrency,
  transactions: the `data`, `access`, `migration` and `race` rows - after a substantive revision. Its
  brief carries
  `readiness/<ABBR>/round-1.md` verbatim - findings and dispositions - and every NEW finding declares
  why pass 1 could not see it (`ticket.md` § Fail aggregation). This skill does not loop the
  passes itself.
- **The round file.** The COO writes `<plansDir>/readiness/<ABBR>/round-<N>.md`: the findings table
  verbatim plus a disposition column (`fixed` / `rejected: <why>` / `deferred` / `asked` /
  `note: land` / `note: drop` (a BLOCKER row that names no loss, landed or dropped like INFO,
  with no revision counted; a notes-only handoff to the live planner is no counted revision)).
- Read-only: report to the COO; do not edit the plan.

The implementation-review contract above is unchanged; this branch applies only to plan readiness.

## Step 3 - Dispatch on the resolved engine

### Step 3 - codex branch (`$row.engine -eq 'codex'`) - invoke the wrapper (brief through its file)

Deliver the brief to the wrapper through its **brief file** - the path after `-BriefFile` /
`--brief-file` - never as a positional/argv argument; the wrapper hands it to the engine on stdin.
The wrapper calls the resolver itself, so no model is passed here - but **pass the class**: with `-Class` /
`--class` the wrapper reads the model and the effort of that ROW instead of the Reviewer role's own
triple. `/pnp:review` passes the class on every invocation.

**Write the brief to the per-ticket file `<root>/{{config.paths.scratchDir}}/<key>-review-brief.txt`**
(Write tool), `<key>` being exactly the key the wrapper reads for the session-state file below - the
brief's `Ticket: <REF>` value, a plan pass the `PLAN:` folder's last segment - then invoke the
wrapper of this project's OS channel (`{{config.os}}`) with exactly that command, character for
character:

**os `windows`:**

```powershell
& "${CLAUDE_PLUGIN_ROOT}/scripts/native/ps/codex-review.ps1" -ProjectRoot '<root>' -Class <class> -BriefFile '<root>/{{config.paths.scratchDir}}/<key>-review-brief.txt'
```

**os `linux` / `macos`:**

```bash
bash "${CLAUDE_PLUGIN_ROOT}/scripts/native/sh/codex-review.sh" --project-root '<root>' --class <class> --brief-file '<root>/{{config.paths.scratchDir}}/<key>-review-brief.txt'
```

The command keeps a **constant prefix on purpose**. A permission rule matches a command by its
prefix, so an invocation whose text changes at its start - an inline here-string carrying the
brief, a pipe in front of the wrapper - must prompt the operator on every single dispatch and can
never be allowlisted. Everything before the brief path is constant: `<root>` and the plugin root
are constants *for this project*, and `-Class` / `--class` takes one of exactly three literal
tokens; only the path after the flag varies, per ticket. A local allow rule is written on that
prefix (the payload ships only the blanket allow). The brief file is per ticket - keyed like the
session-state file - so two tickets' passes never overwrite each other's brief, and a readiness
pass beside a ticket's pass writes its own. Do not inline the brief into the command and do not put
a pipe in front of the wrapper: either change silently reintroduces a dialog on every review. The
stdin form (`Get-Content '<file>' -Raw | & ...` / `cat '<file>' | bash ...`) still works as the
fallback; the wrapper refuses the flag together with a non-empty stdin (exit 2).

The brief must never be empty - an empty, whitespace-only, missing or unreadable brief file makes
the wrapper exit 2 before any paid call. Write the file first and
invoke in a LATER tool call, never in the same message: calls in one message may start together,
and a wrapper that reads the file before the write lands audits the previous brief.

The wrapper passes every brief through the plan gate (Plan-readiness mode) before the engine
starts: for `-Class plan` / `--class plan`, or a brief carrying the `Class: plan` line, it refuses
(exit 2), naming every problem, while the plan folder fails its contract or its stamp is stale; a
refusal spends nothing - fix what it names, stamp again and invoke again.

`{{config.paths.scratchDir}}` is kept out of git by the project's own `.gitignore` (setup writes no
ignore entry), so the brief never enters a commit. Between the dispatches of one ticket the file
is not deleted - `rm` is an `ask` rule and a cleanup per pass would pop the very dialog this
arrangement removes; the next dispatch overwrites it, and keeping it lets a correction round
re-dispatch without retransmitting the brief. At the ticket's close it IS deleted, by the ticket-end
cleanup of the record skeleton's closing checklist - that one delete dialog is the gate.

Two dispatches for the SAME ticket in the same second would overwrite each other's brief (another
ticket's or plan's pass writes another file). That is an accepted, visible failure mode: a
re-dispatch, not a silent wrong verdict.

**Run the wrapper in the BACKGROUND - `run_in_background: true`, with a timeout of at least
3600000 ms. This is the default, not an optimisation:** a command expected to run over
about five minutes runs in the background (`ticket.md` § Role boundaries). A foreground shell
call is killed at its cap (10 minutes); an external review engine at
`effort: high` on a real diff routinely runs longer and is killed mid-reasoning (exit 143). The run
ends there and the verdict does not arrive - passes on a paid external engine are an **operator
quota gate**, so a timeout kill has already spent the operator's budget and hands you nothing to
report. What the run had already read is recoverable (the interruption rule below), and that changes
nothing about this rule: recovery costs a further dispatch and the operator's attention, so a pass
that never needed recovering is still the better outcome. Background runs carry
no such cap and the harness notifies you on completion. Never re-run a timed-out pass in the
foreground hoping it will fit this time.

**A verification pass after a correction round may RESUME the previous session instead of paying for
a cold one.** It is the same launch with one flag added at its end, so the command keeps the same
constant prefix a permission rule can match:

**os `windows`:**

```powershell
& "${CLAUDE_PLUGIN_ROOT}/scripts/native/ps/codex-review.ps1" -ProjectRoot '<root>' -Class <class> -BriefFile '<root>/{{config.paths.scratchDir}}/<key>-review-brief.txt' -Resume
```

**os `linux` / `macos`:**

```bash
bash "${CLAUDE_PLUGIN_ROOT}/scripts/native/sh/codex-review.sh" --project-root '<root>' --class <class> --brief-file '<root>/{{config.paths.scratchDir}}/<key>-review-brief.txt' --resume
```

With no id after it, the flag replays the session the wrapper recorded on its OWN last run for THIS
ticket - the Reviewer's own state file, `<root>/{{config.paths.scratchDir}}/last-review-session.<key>.txt`,
keyed by the brief's `Ticket:` line (a plan pass: the `PLAN:` folder's last segment; a brief with
neither line uses the legacy unkeyed file), which a QA run never touches - and sends the new brief
into that same context. The resume brief therefore carries the same `Ticket:` (or `PLAN:`) line as the
pass it resumes; a different key finds no recorded session and refuses. With an explicit id
(`-ResumeId <id>` on PowerShell, `--resume <id>` on bash) it resumes exactly that session instead.
With no recorded session and no id the wrapper refuses (exit 2) rather than quietly running a cold
pass, because a silent cold pass spends the operator's quota on the very thing the resume was
avoiding. The resume form carries no `-C` and no `--sandbox`: `codex exec resume` has neither, so
the read-only posture travels as `-c sandbox_mode=read-only` plus `-c approval_policy=never` and the
wrapper makes the project root its cwd itself. Resuming is for a **verification** pass over the same
ticket; a new ticket, or a pass whose context the previous session never saw, is a cold run.

**Which passes that last sentence lets resume - and which it does not.** The flag and its refusals
are the mechanics above; this is the policy that decides when to reach for them, and it lives here
rather than in a document of its own so the two cannot drift apart. One question settles every case
below: **resume answers "is the DELTA sound"; cold answers "is the WHOLE still sound"**.

- **A plan-readiness pass 1 is ALWAYS cold**, at any budget. The argument is INDEPENDENCE, not
  economy: the independent full reading IS the guarantee that pass buys, and a warm auditor defends
  the verdict it already gave instead of deriving it again.
- **A verification pass after a correction round resumes by default** - the case the paragraph above
  describes, and the one where the delta really is what the previous session was reading.
- **A correction round that RE-ARCHITECTED rather than closed the blockers re-poses the whole
  question, so its verification reverts to cold or to the operator's call** - the delta is no longer
  a delta against the design that was audited.
- **A readiness pass after the first may resume only with its compensations, and only on the
  operator's word** - the carried blocker list (`ticket.md` § Fail aggregation), a re-read
  from disk rather than from the session's memory of the file, and an independent search for
  consumers; its brief is the delta form of the readiness brief.
- **Retire a warm session at its first compaction.** What a resume saves shrinks as the resumed
  session accumulates context of its own, and is gone once that session has been compacted: what
  would be resumed is then no longer the reading that was paid for.

**An interrupted paid pass is NOT lost work.** A kill or an interruption ends the CLI process, while
the session and the work already done survive in the engine's own session store - so the DEFAULT
recovery is a bare resume plus a SHORT continuation prompt - "continue - you already have the brief
and your progress; produce the verdict" - never a fresh dispatch carrying the full brief again.
The recovery is still a paid dispatch: tell the operator what is known of the dead pass - how long
it ran, and its cost where the engine reported one - and take their word before it; never
re-dispatch on your own. Bare means bare: `-Resume` / `--resume` with no id, off the Reviewer's
own state file above; write the continuation prompt - WITH the pass's `Ticket:` line, which is how
the wrapper finds that pass's state file - into the same `<key>-review-brief.txt` and re-invoke the
block, which keeps the command's constant prefix a permission rule matches.
For a plan-class pass the continuation prompt
carries the three fixed lines of the readiness brief as well - the folder has not changed, so its
stamp still holds, and the plan gate checks the continuation like any other plan brief.

**How the id gets recorded, and when it does not.** The wrapper does **not** read the engine's
output for the id. Codex's stdout and stderr go to the run's own log outside the repository; the
wrapper's stdout is the engine's final message (its `-o` file) byte for byte, and its stderr carries
its own lines in order: `codex-review: run ...` before the engine, then `codex-review: tokens used
...` (the engine's figure, cumulative on a resume), `codex-review: engine refused: capacity, ...`
when it applies, `codex-review: no verdict - ...` when the engine left no final message,
`codex-review: log <path>` - read the log there when the verdict is missing - and
`codex-review: exit ..., session ...`. A
**resumed** run records the id it resumed with (which also repairs the state file after an explicit
`-ResumeId`). A **cold** run identifies its session in Codex's own store (`$CODEX_HOME`, default
`~/.codex`) by mtime plus a fingerprint of this run's brief, and records the id only when exactly
one session matches. If it cannot tell - nothing matched, two sessions did, or the brief was too
short to leave a fingerprint - the state file is CLEARED and the wrapper says so on stderr, so the
next `-Resume` refuses instead of replaying a stale session. Two lines on stderr are worth reading
when they appear: `no session id is recorded now` (the next pass must be cold or explicit) and,
far worse,
`ERROR: ... could NOT be removed` - a stale id survived the clear, so do not resume from it at all.
A `-Resume` against a state file the wrapper cannot write is refused (exit 2) for the same reason.

The block of this project's OS channel is the **only canonical wrapper-invocation path**: on os
`windows` the PowerShell one, on os `linux`/`macos` the bash one. Run it in that shell - from a
foreign shell, start an interactive `pwsh` (or `bash`) session, or put the block in a script file,
and run it there; do not inline it through another shell's quoting. The two channels are mirrors,
not alternatives: never invoke the `.sh` wrapper on a windows install or the `.ps1` on a POSIX one.

### Step 3 - claude branch (`$row.engine -eq 'claude'`) - dispatch the rendered reviewer

Invoke the **Agent tool** with `subagent_type: "reviewer"`, the ROW's model per the dispatch
contract below, the completed Step-2 brief as the task, and the **FULL diff pasted in** (the Claude
reviewer cannot run git). There is **one** Claude host and it is the project's rendered `reviewer`
agent - no ad-hoc subagent, and no model named in this document.

**The plan-class variant.** For a plan-readiness pass the task is the readiness brief of
Plan-readiness mode, the three fixed lines included, and NO diff: the reviewer reads the folder the
`PLAN:` line names from disk with Read/Grep/Glob and returns the same findings table and
`BLOCKERS:` line a Codex host returns. Gate 2 runs the plan gate on that dispatch and denies it while
the folder fails its contract or its stamp is stale. A delta pass on this host is a fresh
`reviewer` dispatch with the brief's delta form: a Claude reviewer has no session to resume, and
the delta is the brief's scope, not a session's memory.

**The `model` dispatch contract - two halves, decided by `$row.model`:**

- **a tier alias (`fable|opus|sonnet|haiku`) is passed as the Agent tool's `model`** - that
  parameter takes precedence over the agent file's frontmatter, so the row's alias is what runs;
- **an exact model id is NOT passed - `model` is omitted.** The Agent tool's `model` takes a tier
  alias and nothing else, so an exact id is not a value it can carry; with `model` omitted, the
  pin in the rendered agent's frontmatter is what runs - the Writer's pattern (`ticket.md`
  § Role boundaries).

**Fail closed on a pin mismatch.** The reviewer agent file carries ONE pin for every Claude-hosted
row, so before dispatching a row whose model is an exact id, read the `model:` line of
`.claude/agents/reviewer.md`: if it is not exactly `$row.model`, STOP and report the two values -
do not dispatch, and do not pass the id as `model` to force it. Every writer of the config already
refuses such a row (a Claude row takes a tier alias or exactly `roles.reviewer.model`), so a
mismatch here means the file or the config was edited by hand: `/pnp:roles` re-renders the file
from the config.

The agent file is rendered whenever the Reviewer role **OR any row of the audit table** is
Claude-hosted (`templates/agents/reviewer.md.tmpl`), so a Claude-hosted row always has a real agent
to dispatch, including on a project whose Reviewer role runs on Codex. The rendered subagent is
read-only (`Read, Grep, Glob` only; Gate 1 blocks the Edit/Write family from every subagent whose
`agent_type` is not `writer`; Gate 1's own honest limit is that a mutation performed through Bash is
not caught) - weaker than the codex branch's OS cell, and stated as such.

If `subagent_type: "reviewer"` does not exist while a row resolved to `claude`, the project layer is
behind its config - stop and say so; `/pnp:roles` (or `/pnp:setup`) renders it. Do not substitute
another agent: a review dispatched to an agent nobody configured is not the audit the row names.

**Effort (Claude branch):** the Agent tool has **no per-invocation `effort` parameter**, so the
reviewer's reasoning effort comes from its **agent frontmatter** (`effort:` in the rendered
`reviewer` agent), which is `roles.reviewer.effort` - the selfcheck engine asserts they match, and
drift fails it. One file, one effort, shared by every Claude-hosted row: that is why a Claude row
carries no `effort` of its own, why `/pnp:roles --show` prints it as
`the Reviewer's - Claude rows share the agent file`, and why `--set <row>.effort=...` on a Claude
row refuses with exit 1. Pass `model` only as the dispatch contract above says; do **not** try to
pass `effort` to the Agent tool.

## Step 4 - Relay the verdict to the COO

Return the Reviewer's `pass` / `pass-with-notes` / `fail` verdict and its blockers verbatim to the
COO (for a **plan-readiness** pass, relay the findings table, its `BLOCKERS:` line and any `outside the delta:` line instead). Do not act on the findings
yourself - routing corrections back to the Writer (within the correction-round cap), scheduling the
next readiness pass, and any commit gate are the COO's calls, not this skill's. And one class of
finding does not take a correction round at all: **a disputed blocker is parked for the operator, not
implemented in a correction round** - where the Reviewer disputes a DESIGN decision the COO made
rather than naming a defect, the COO writes the disagreement down and takes it to the operator, and
the round waits for the word. **A note on a test over confirmed code takes no correction round and
no second pass** (`review.md` § Test findings on confirmed code): a plain note goes into the
ticket's record and its destination is settled at the close; a REQUIRED note - one on the floor -
is closed by the live Writer in test files, the COO reads the delta against it and runs the changed
tests, and the ticket goes on to its commit (`ticket.md` § Loop shape and its overrides).

The COO then owes the OPERATOR its own report of that verdict:
the verdict plus one or two sentences of its substance, before the next dispatch - what the pass
confirmed, or what its blockers are (`ORCHESTRATOR.md` § How the COO speaks to the operator).
Verbatim to the COO, two sentences to the operator; a bare "pass, moving on" hides an audit the
operator paid for.
