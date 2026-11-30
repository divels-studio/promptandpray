# Readiness classes - the blockers a readiness pass keeps finding

The classes below were measured on the readiness cycles of consumer projects: the first thirteen
classes were each a paid pass-1 blocker at least once, most of them in more than one project; the
fourteenth was measured between passes, on the blockers a revision itself created; the fifteenth on
a second pass, where two of the four blockers born of the revision were a race or a lock decision the
plan had left as an accepted residual. The sixteenth is not a measurement: it is the cut a plan's
declared ticket count (`Tickets: <n> - <reason>` in its index) leaves to the auditor. The
seventeenth and the eighteenth were measured on consumer plans after a pass, as blockers no pass had
named: a predicate whose NULL case nobody stated, and a replaced reader whose old contract nobody
wrote down. Eighteen classes in all.

The readiness brief `/pnp:plan` sends (`templates/briefs/readiness-codex.md`) cites this file: where
a class fits a material finding the auditor has already identified, it names the class by number.
The classes are a vocabulary for such findings, not a list of questions to put to every ticket. The
list grows with a release, never with a session.

## Classes for material findings already identified

| # | class | the question it names |
|---|---|---|
| 1 | unread consumer | Which code reads the column, permission, command or contract this ticket changes - and has every one of those readers been opened? A reader the project's compile or type-check step reports is a note. |
| 2 | library or hook behavior asserted from memory | Is every claim about what a library or a hook does verified in its code (the installed package, the hook source), not in a document or in recollection? |
| 3 | closure / memo / lifecycle | What state does each touched function, memo or module capture, when is it recreated, and does the plan's change survive that lifecycle? |
| 4 | concurrency / lock order | What happens when two callers run the changed path at once - which lock is taken first, and can the order invert anywhere else? |
| 5 | state enumeration (empty / one / N / error / rerun / open-closed) | Does the plan say what happens at empty, one and N, on the error path, on a rerun, and in the open and the closed state? |
| 6 | data shape the read path already admits | Which shapes does the existing read path already accept - legacy rows, nulls, older formats - and does the change handle every one of them? |
| 7 | identifier that does not exist | Does every file, function, key, flag, command and table the plan names exist in the tree today, or is it declared as created by this ticket? |
| 8 | command not literal or cannot fail | Is every verification command runnable as written, and is there a named output that would mean broken? Read only what the plan itself introduces; the project's cited procedure is not re-audited. |
| 9 | test that cannot prove (a mock stands in for the property) | Does each proof test exercise the property through the production path, or does a mock stand in for exactly what it claims to prove? For a test the ticket has yet to write this is a note at readiness, judged at the code pass; an existing test the plan relies on and a proof no in-scope surface can observe keep the class. |
| 10 | permission / render-gate consistency across surfaces | Where one surface gates or hides something, do all the other surfaces that reach the same thing gate it the same way? |
| 11 | process order / actor | Is every step done by the actor allowed to do it, in an order where the state it assumes is the state the previous step leaves? Read only what the plan itself introduces; the project's cited procedure is not re-audited. |
| 12 | open decision left to the Writer | What would the Writer still have to decide that changes what is saved, billed, disclosed, refused or available to the user, and that the plan does not fix? A label, a column's place or the reuse of an existing component is the Writer's. |
| 13 | acceptance misses a risk-threshold item | Does every item of the risk threshold have an acceptance check that observes it? |
| 14 | fix after a pass adds new surface | Does the revision after a pass only close the blockers it was handed, or does it open surface the previous pass never saw? |
| 15 | the state that must stay true | Where a change can leave money, access or stored data materially wrong, does the plan name the state that must stay true? An explicit lock is owed only where the database's own guarantees (transaction, unique key, foreign key, an atomic conditional update) do not keep it. |
| 16 | ticket cut | Is every ticket one shippable piece with one code commit, and is the plan one mission? The cut is judged against the approved release boundary: tickets released together need not each ship alone, and a coordinated release does not by itself demand old / new coexistence. Two tickets that are really one, or a plan that is really two missions, is a BLOCKER when one of them cannot ship within that boundary without a loss - something the user or the data would lose; otherwise a note. |
| 17 | NULL case of a boolean predicate | For every boolean predicate the plan adds or changes over a nullable column: does the plan name what the predicate yields when the column is NULL? |
| 18 | replaced reader | When the plan replaces a reader - a query, an endpoint, a list - does it name the old reader's row contract, sort keys, search semantics and permission gate, and where the new one differs from each? |

This is a corpus, not a theory - a class not listed is not proven absent.
