# BYTECAP-001 - the COO's diff reading (HEAD 57d8f89)

- `scripts/engine/plan-gate.js` (+30 -1): `stampedTicketNames(model)` - empty unless the folder's parent dir is `active`; reads the on-disk stamp's `files` keys; any read/parse error, non-object stamp, non-object `files` -> empty (stricter direction). `examine()` builds `capExempt` once; byte check `bytes > byteCap && !capExempt.has(t.rel)`. Keys are folder-relative (`contractOf()` uses the same `rel`), so `tickets/FIX-001.md` matches. Stamp verification and xrefs untouched. Header comment: two sentences.
- `scripts/selfcheck/aiwf-selfcheck.js` (+78 -19): `PG_DRAFT` copy of the stamped fixture; M7, M44, M46, M47 on the draft with unchanged expectations; L1-L5 as briefed; sabotage `ctl-cap-landed` (exemption for every folder) -> L4 red.
- Deviation, accepted: M8, M43, M45 (passing twins) also moved to the draft - left in active/ they pass under any byte count and make ctl-8, ctl-31, ctl-cap-config vacuous; expectations unchanged.
- Acceptance A1 (L1-L5 + sabotage + moved four): the defect each proof sees - L1: a landed ticket refused after a cap cut (QTYU); L2/L3/L4: an exemption leaking to a new ticket / a never-stamped folder / a draft; L5: a landed ticket edited without the stamp noticing.
- VERIFY (Writer's run, read from its logs): selfcheck exit 1, 1812/1813 - the one red row is the baseline "installedPluginVersion equals the payload version" (bump before self-install); spikes exit 0 PASS; validate-payload exit 0, 53 migrations, 0.3.28. Red run: exemption removed -> L1, L5, ctl-cap-landed red (1809/1813).
- Baseline note: scope-S1/S2 were red in the COO's baseline (run beside the spikes) and green in the Writer's runs - environment, out of scope.
- Narrowed-test grep: no skip/only/todo added.
- Open question from the Writer (not blocking): require stamp.plan === ABBR for the exemption - not added; the stamp path already carries the ABBR.
