# SESSION_BRIEF_RECIPE - the session-to-session brief

> Executed by the **`/pnp:brief`** skill. This document is the recipe's authority; the skill only
> applies it to the current state.
>
> **Principle:** *maximum quality at minimum cost / context / tokens.* The session brief carries
> FACTS and POINTERS, not file contents. Everything the new session would otherwise burn tokens
> rediscovering (machine-local facts, commands that work, decisions taken) goes in verbatim;
> everything durable stays in Git / memory and is merely pointed at.

## What a session brief is, and who writes it

The session brief is the prompt with which the operator opens a **fresh session** on the active
mission. The **COO of the current session** writes it (via `/pnp:brief`); the operator only reviews
and pastes it. When the state is durable, no brief is written at all: the next session opens with
`/pnp:mission` (`/pnp:brief` Step 0.5).

- **Language:** the operator channel language from `operator.language`; technical terms in English.
- **A separate rule, do not confuse the two:** the briefs to the AGENTS inside a session
  (Writer/Reviewer/QA) are always in English.
- **Length:** short - a pointer, not a retelling. The rules of the loop are the doctrine's, and the
  new session reads them there.

## What it carries

1. **Title.** Mission + ticket + "(fresh session)".
2. **The pointer to the plan and the ticket** - their paths; the ticket file holds the scope, the
   risk threshold, the stop condition and the verify, which are not copied.
3. **Branch + HEAD SHA + tree state**, so the new session can verify it stands where the brief
   claims.
4. **What is in flight** - an uncommitted diff, a pass running or awaited, a decision spoken but not
   recorded.
5. **The open risk.**
6. **Machine-local facts that already cost a pass**, with their **working commands VERBATIM**
   (copy-paste ready, marked where they are the operator's to run, including why).

## The Writer brief - a pointer to a frozen ticket

The Writer brief is `templates/briefs/writer-dispatch.md`: the `Ticket: <REF>` line, "read
`tickets/<REF>.md` and the files its Code Map names", the payload's standing lines the template
itself carries, and one `Project lines:` slot for this project's own rules (or `none`) - it does not
restate the goal, the files, the decisions, the scope or the VERIFY commands. A handover brief
carries that ticket pointer, never a copy of the ticket. A new durable plan goes through
`/pnp:plan`.

A plan ticket, or the brief of a non-durable R2 that has no plan ticket, carries:

- ticket + branch + working directory;
- the authority documents that BIND it, plus the order: approved fields/semantics are not to be
  "improved"; on a domain ambiguity - return the question, do not decide alone;
- **precedents by path plus what exactly to copy from them** (a schema pattern, an access-policy
  shape, a grants block, a test preamble trick - by name, not "see how it is done over there");
- what it must **NOT touch** (an explicit list) and what it must **NOT run** (the gated commands);
- the required response format: files, VERIFY output, **every deviation flagged explicitly**
  ("deviations are not allowed silently").

The same discipline applies to the review brief: full scope, risk threshold + stop condition from
the ticket, a list of "known and accepted things - do not raise these as blockers", and the OUTPUT
CONTRACT.

## Anti-patterns

- File contents inside the brief - NO; point at paths (the new session has Read/Grep).
- Retelling Git history or already-recorded completion records - NO; point at the PLAN ledger.
- "Work it out yourself" for something the current session already knows - NO; that is a burned pass.
- A missing HEAD SHA or tree state - NO; the new session must be able to verify that it is standing
  where the brief claims.
