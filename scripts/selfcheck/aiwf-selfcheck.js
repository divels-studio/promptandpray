'use strict';
/*
 * PromptAndPray self-check engine.
 *
 * WHAT THIS IS
 *   A standalone regression that asserts two different things and never confuses them:
 *
 *     A. PAYLOAD INVARIANTS - properties of the plugin itself. All three enforcement hooks are
 *        EXECUTED as the harness launches them (`node <hook>` with a JSON PreToolUse payload on
 *        stdin, decision read from stdout), BOTH role resolvers are EXECUTED at their real
 *        entrypoints (`pwsh -NoProfile -File aiwf-roles.ps1 -Role <r> -RolesPath <p> -AsJson` and
 *        `bash aiwf-roles.sh --role <r> --roles-path <p> --as-json`) over the same fixture matrix,
 *        with the bash channel held to the PowerShell one fixture by fixture, and the Codex
 *        wrappers of both channels are checked STATICALLY for their locked flags. These assertions
 *        hold for every installation, because their subject is the payload.
 *
 *        The EXAMPLE FIXTURE section belongs to this class: examples/example-project/ is committed
 *        DATA the example cycle runs on, and data rots as silently as code - so the answers file is
 *        validated at the config validator's own entrypoint, the simulated version bump is held to
 *        the payload validator's own id/version rules, and the quickstart README, the cycle driver
 *        and the CI workflow are compared against each other in both directions.
 *
 *     B. PROJECT-LAYER INVARIANTS - properties of ONE installed project: the owned-ask-rule
 *        bookkeeping, the rendered artifacts (roles.json / agent frontmatter) agreeing with
 *        aiwf.config.json, and the version bookkeeping. Their subject is the project directory
 *        passed with --project-fixture.
 *
 * WHAT THIS IS NOT
 *   It is NOT - and cannot be - proof that the declarative permission rules are ENFORCED. Those
 *   are enforced by the Claude Code harness, not by anything Node can invoke, so this asserts
 *   their PRESENCE and their bookkeeping, never their enforcement. It is likewise not proof that
 *   the harness renders the Yes/No dialog for `permissionDecision: "ask"`; that rests on the
 *   operator's live observation, recorded with the hook spikes.
 *
 * HONESTY ABOUT THE FIXTURE
 *   When --project-fixture points at a directory this run had to CREATE, the project layer was
 *   authored by this very script, so passing it proves the CHECKER runs - not that some real
 *   install is healthy. Those checks are printed with a `[fixture]` tag, the version-stamp check
 *   is skipped outright as self-confirming, and the NEGATIVE CONTROLS section then mutates a
 *   throwaway copy of the fixture and requires each project-layer check to actually FAIL. A check
 *   that cannot fail is not a check, and this section is what stops this file from becoming one.
 *
 * USAGE
 *   node scripts/selfcheck/aiwf-selfcheck.js [--plugin-root <dir>] [--project-fixture <dir>] [--scope project|full] [--jobs <n>]
 *
 *   --plugin-root <dir>       The plugin payload to check. Default: the repo this file lives in.
 *   --project-fixture <dir>   A project with PromptAndPray installed. If the directory is missing
 *                             or empty, a synthetic TEST fixture is written into it (this is test
 *                             input, NOT the setup generator). If omitted entirely, a temporary
 *                             fixture directory is created and removed at the end.
 *   --keep-fixture            Do not remove an auto-created temporary fixture (for debugging).
 *   --scope project|full      full (the default): every section and every negative control.
 *                             project: only the checks that read the --project-fixture project
 *                             (PROJECT PLAN NAMING, PROJECT LAYER, COMMIT AUTOMATION); no payload
 *                             section, no PowerShell or bash host, no negative control. The run
 *                             setup, update and /pnp:roles embed takes it. Any other value exits 2.
 *   --jobs <n>                The full scope only: the number of child processes of this file the
 *                             four fixed section groups are dealt to (whole groups, round-robin; n
 *                             at or above four = one child per group). Default:
 *                             max(1, min(4, available parallelism - 1)). --jobs 1 runs every
 *                             section in this process, with no child. The report is the same text
 *                             either way; each child's sections are named on one stderr line.
 *                             Accepted and without effect under --scope project. A value that is
 *                             not a whole number of 1 or more, or a bare --jobs, exits 2.
 *
 *   Exit 0 = every assertion held. Exit 1 = at least one failed. Exit 2 = the run could not start.
 */

const { spawn, spawnSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const util = require('util');
const { pathToFileURL } = require('url');

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------
function argValue(flag) {
  const i = process.argv.indexOf(flag);
  return i !== -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : null;
}
const HAS = (flag) => process.argv.indexOf(flag) !== -1;

const PLUGIN_ROOT = path.resolve(argValue('--plugin-root') || path.resolve(__dirname, '..', '..'));
const KEEP_FIXTURE = HAS('--keep-fixture');

function bail(message) {
  console.error(`aiwf-selfcheck: ${message}`);
  process.exit(2);
}

// --scope project|full. Absent = full: today's run, every section and negative control. `project`
// runs only the checks that read the project passed as --project-fixture and probes no PowerShell or
// bash host. Any other value - or the flag with no value - is refused, because a misspelled scope that
// silently ran something else would be a false green.
const SCOPES = ['project', 'full'];
const SCOPE = (() => {
  if (!HAS('--scope')) return 'full';
  const value = argValue('--scope');
  if (value === null || !SCOPES.includes(value)) {
    bail(`--scope takes "project" or "full", got ${value === null ? 'no value' : JSON.stringify(value)}.`);
  }
  return value;
})();

// --jobs <n>: how many children of this file the full scope's section groups are dealt to (see
// SECTION_TABLE below main's helpers). Absent = the default; anything but a whole number of 1 or
// more - or the flag with no value - is refused, for the same reason as --scope. Parsed under every
// scope so a bad value is refused everywhere; the project scope never spawns a group child.
const DEFAULT_JOBS = Math.max(1, Math.min(4,
  (typeof os.availableParallelism === 'function' ? os.availableParallelism() : os.cpus().length) - 1));
const JOBS = (() => {
  if (!HAS('--jobs')) return DEFAULT_JOBS;
  const value = argValue('--jobs');
  if (value === null || !/^[1-9][0-9]*$/.test(value)) {
    bail(`--jobs takes a whole number of 1 or more, got ${value === null ? 'no value' : JSON.stringify(value)}.`);
  }
  return Number(value);
})();

// A GROUP CHILD is a full-scope run of this file spawned by a parent run to execute only the
// sections the marker names (the marker's shape: readChildMarker below). It is read once and
// removed from this process's environment at once, so nothing a section spawns inherits it - a
// grandchild can never mistake itself for a group child. A group child never deals groups itself,
// whatever --jobs says; under --scope project the marker is ignored.
const GROUP_CHILD_ENV = 'AIWF_SELFCHECK_GROUP_CHILD';
const GROUP_CHILD_MARKER = process.env[GROUP_CHILD_ENV];
delete process.env[GROUP_CHILD_ENV];
const IS_GROUP_CHILD = SCOPE === 'full' && GROUP_CHILD_MARKER !== undefined;

if (!fs.existsSync(path.join(PLUGIN_ROOT, '.claude-plugin', 'plugin.json'))) {
  bail(`--plugin-root "${PLUGIN_ROOT}" does not look like a plugin (no .claude-plugin/plugin.json).`);
}

// ---------------------------------------------------------------------------
// Reporting
// ---------------------------------------------------------------------------
const results = [];
const notes = [];
const observations = [];
let currentSection = '(none)';
// Each section's start is recorded so the closing block can print the slowest ones: a section's
// seconds run from its own start to the next section's start (the last one's, to the print).
const sectionStarts = [];

function section(title) {
  currentSection = title;
  sectionStarts.push({ title, at: Date.now() });
  console.log(`\n=== ${title} ===`);
}
// Printed right before the tally line, which stays the report's last line on a pass. The rows are
// indented and never start with `=== `, so SCOPE CONTROLS' title filter cannot take one for a title.
// `childRows` ({ title, ms } each) are the rows a parallel run's children measured, in canonical
// order; this process's own sections (a parallel parent's `(uncaught)` blocks) follow them.
function printSlowestSections(childRows) {
  const end = Date.now();
  const rows = (childRows || []).concat(sectionStarts.map((s, i) => ({ title: s.title, ms: (i + 1 < sectionStarts.length ? sectionStarts[i + 1].at : end) - s.at })));
  rows.sort((a, b) => b.ms - a.ms);
  console.log('\nslowest sections:');
  for (const r of rows.slice(0, 5)) console.log(`  ${(r.ms / 1000).toFixed(1)} ${r.title}`);
  console.log(`  ${process.uptime().toFixed(1)} total`);
}
function check(name, ok, detail) {
  results.push({ section: currentSection, name, ok: !!ok });
  console.log(`  [${ok ? 'PASS' : 'FAIL'}] ${name}${detail ? ' - ' + detail : ''}`);
  return !!ok;
}
// A condition this run could not exercise. Deliberately NOT counted as a pass: an unexercised
// branch that prints PASS is the exact failure mode this engine exists to avoid.
function note(name, why) {
  notes.push({ section: currentSection, name, why });
  console.log(`  [NOTE] ${name} - not exercised: ${why}`);
}
// A fact OBSERVED about the inspected project that is not a pass/fail claim about it - the project
// is within its rights, and the note exists to state a limit the operator would otherwise not see.
// Printed in the same `[NOTE]` class as above and, like it, deliberately not counted as a passed
// assertion; kept in a list of its own so the "not exercised" report stays true - this one WAS
// exercised, it simply asserts nothing.
function observation(name, why) {
  observations.push({ section: currentSection, name, why });
  console.log(`  [NOTE] ${name} - ${why}`);
}

/**
 * Renders whatever a `throw` carried into { headline, detail } - and CANNOT itself throw.
 *
 * `throw` takes ANY value, not only an Error, and the obvious renderings are both traps. `String(e)`
 * throws a TypeError of its own on a value with no path to a primitive (`Object.create(null)` is the
 * short example, and a thrown object from a stripped-down runtime is the real one), and a plain
 * object renders as `[object Object]`, hiding the very fields that would say what happened. Either
 * outcome inside the crash handler recreates the failure this handler exists to prevent: a secondary
 * exception escapes past the synthetic failure, the tally, the FAILURES block and the exit code, and
 * the operator is left with output that stops.
 *
 * So: an Error is rendered from its own message/stack, anything else through `util.inspect` (node
 * core, zero dependency), which never calls the value's own `toString`, handles a null-prototype
 * object, a primitive, a symbol and a circular structure, and keeps the fields visible. Every single
 * read of the value - including `instanceof` and the inspect call, either of which a hostile proxy
 * could still make throw - goes through `safe()`, whose catch returns a literal. There is no
 * expression in here whose failure can reach the caller.
 */
function describeThrowable(e) {
  const safe = (fn, fallback) => {
    try { const v = fn(); return typeof v === 'string' ? v : fallback; } catch (inner) { return fallback; }
  };
  const UNRENDERABLE = '(the thrown value could not be rendered at all)';
  const inspected = safe(() => util.inspect(e, { depth: 4, breakLength: 120 }), UNRENDERABLE);
  const isError = safe(() => (e instanceof Error ? 'yes' : ''), '');
  const stack = isError ? safe(() => (e.stack ? String(e.stack) : ''), '') : '';
  const message = isError ? safe(() => (e.message ? String(e.message) : ''), '') : '';
  const detail = stack || inspected;
  const headline = (message || inspected).split('\n')[0].slice(0, 200);
  return { headline, detail };
}

const readText = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch (e) { return null; } };
const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } };
const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// sha256 over the LF-normalised text (the plan-gate and provenance checks use it).
const sha256 = (text) => crypto.createHash('sha256').update(text.replace(/\r\n/g, '\n'), 'utf8').digest('hex');
// The RAW-BYTE companion, for facts that are about bytes rather than about text: a file whose
// content was rewritten in place is invisible to a hash that normalises line endings first.
const sha256Bytes = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');

// ---------------------------------------------------------------------------
// Managed-artifact presence (a bookkeeping key -> is its subject on disk)
// ---------------------------------------------------------------------------
// A `<file>` key is present when the file exists; a `<file>#<region>` key when the file exists and
// carries BOTH region markers, BEGIN before END. Presence only: an update overwrites managed
// artifacts, so their content is not this engine's business.
function managedArtifactPresent(projectRoot, key) {
  const cut = key.indexOf('#');
  const file = cut === -1 ? key : key.slice(0, cut);
  const region = cut === -1 ? null : key.slice(cut + 1);
  const text = readText(path.join(projectRoot, ...file.split('/')));
  if (text === null) return false;
  if (!region) return true;
  const from = text.indexOf(`<!-- BEGIN ${region} -->`);
  const to = text.indexOf(`<!-- END ${region} -->`);
  return from !== -1 && to !== -1 && to > from;
}

// ---------------------------------------------------------------------------
// Hook execution (exactly as the harness launches a PreToolUse hook)
// ---------------------------------------------------------------------------
// The PROCESS is classified before its OUTPUT, and the order is load-bearing: every decision path
// in these hooks ends in exit 0, so a non-zero exit means the hook DIED - and a dead hook also
// prints nothing, which is indistinguishable from "allow, passthrough" if output is read first.
// Classifying a crashed gate as a silent allow is the most dangerous false green available here.
function runHook(hookPath, payload, projectDir) {
  const env = Object.assign({}, process.env);
  if (projectDir) env.CLAUDE_PROJECT_DIR = projectDir; else delete env.CLAUDE_PROJECT_DIR;
  const res = spawnSync(process.execPath, [hookPath], {
    input: typeof payload === 'string' ? payload : JSON.stringify(payload),
    encoding: 'utf8',
    env,
  });
  if (res.error) return { decision: 'CRASH(spawn)', reason: String(res.error.message), exit: null };
  if (res.signal) return { decision: `CRASH(signal=${res.signal})`, reason: (res.stderr || '').trim(), exit: null };
  if (res.status !== 0) return { decision: `CRASH(exit=${res.status})`, reason: (res.stderr || '').trim(), exit: res.status };
  const out = (res.stdout || '').trim();
  if (out === '') return { decision: 'allow(passthrough)', reason: '', exit: res.status };
  let parsed;
  try { parsed = JSON.parse(out); } catch (e) { return { decision: 'UNPARSEABLE', reason: out, exit: res.status }; }
  const h = parsed && parsed.hookSpecificOutput;
  if (!h || typeof h.permissionDecision !== 'string') return { decision: 'UNEXPECTED-SHAPE', reason: out, exit: res.status };
  return { decision: h.permissionDecision, reason: h.permissionDecisionReason || '', exit: res.status };
}

// ---------------------------------------------------------------------------
// PowerShell host discovery (the resolver is a .ps1 and must run for real)
// ---------------------------------------------------------------------------
function findPwsh() {
  for (const exe of ['pwsh', 'powershell']) {
    const r = spawnSync(exe, ['-NoProfile', '-Command', 'exit 0'], { encoding: 'utf8' });
    if (!r.error && r.status === 0) return exe;
  }
  return null;
}
// Probed only by the full scope: the project scope spawns no host, so it never pays for the probe.
const PWSH = SCOPE === 'full' ? findPwsh() : null;

const RESOLVER = path.join(PLUGIN_ROOT, 'scripts', 'native', 'ps', 'aiwf-roles.ps1');
function resolveRole(role, rolesPath, klass) {
  const args = ['-NoProfile', '-File', RESOLVER, '-Role', role, '-AsJson'];
  if (klass !== undefined && klass !== null) args.push('-Class', klass);
  if (rolesPath !== undefined && rolesPath !== null) args.push('-RolesPath', rolesPath);
  const r = spawnSync(PWSH, args, { encoding: 'utf8' });
  let json = null;
  try { json = r.stdout && r.stdout.trim() ? JSON.parse(r.stdout) : null; } catch (e) { json = null; }
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, json };
}

// ---------------------------------------------------------------------------
// bash host discovery (the other resolver channel is a .sh and must run for real too)
// ---------------------------------------------------------------------------
// Deliberately the SAME posture as the PowerShell host above, because the two channels carry the
// same contract: a host that cannot be found is not an exemption - the section below FAILS and says
// the contract is unproven in this run.
//
// WHICH bash, and why that question is not academic. A Windows machine can carry several programs
// called `bash`, and they are not interchangeable: a Git-for-Windows bash resolves the Windows
// absolute paths this file hands it, while a Linux-subsystem bash lives in a filesystem of its own,
// cannot see those paths, and strips their separators on the way. Which one answers the bare name
// `bash` depends on PATH order, which varies between sessions of the same machine. Three measured
// instances on one development machine, all of them the host and none of them the payload:
//   2026-09-15  52 FAIL, caused by the bash host rather than by anything under check.
//   2026-09-16  1026/1026 PASS, in the session where the Git-for-Windows bash was the one picked.
//   2026-09-16  992 PASS / 52 FAIL, exit 127 and a "/bin/bash: <a Windows absolute path with its
//               separators stripped>" message from the other host.
// So two things below, and neither alone is enough. ORDER: the Git-for-Windows locations are tried
// FIRST and the bare name LAST, so PATH order decides only what is left. PROBE: a candidate is
// accepted only when it FUNCTIONALLY resolves a Windows absolute path that certainly exists - the
// old `bash -c 'exit 0'` test is passed by every one of those hosts, including the one that cannot
// see the paths, which is exactly how the failures above got in.
const BASH_PROBE_PATH = __filename; // an absolute path on this platform that certainly exists

// The path travels as an argv ATOM (read back as $1), never interpolated into the -c string: that
// removes every quoting question a backslash separator would otherwise raise.
function bashProbeArgv(probePath) { return ['-c', 'test -f "$1"', 'aiwf-bash-probe', probePath]; }

// No platform branch on purpose: off Windows the ProgramFiles* variables are absent, so the list is
// exactly ['bash'] and this channel behaves as it always did.
function bashCandidates(env) {
  const out = [];
  const pf = [env['ProgramFiles'], env['ProgramW6432'], env['ProgramFiles(x86)']].filter(Boolean);
  for (const base of pf) {
    out.push(path.join(base, 'Git', 'bin', 'bash.exe'));
    out.push(path.join(base, 'Git', 'usr', 'bin', 'bash.exe'));
  }
  out.push('bash');
  return out;
}

function bashProbe(exe, probePath, spawn) {
  const r = spawn(exe, bashProbeArgv(probePath), { encoding: 'utf8' });
  return !r.error && r.status === 0;
}

// `env`, `candidates`, `probe` and `spawn` are injectable so the BASH HOST section can assert the
// selection in-process: this runs at module load, so the real PATH cannot be rearranged from inside
// the run. The production call below passes nothing and keeps every default.
function findBash(opts) {
  const o = opts || {};
  const env = o.env || process.env;
  const probePath = o.probePath || BASH_PROBE_PATH;
  const probe = o.probe || bashProbe;
  const spawn = o.spawn || spawnSync;
  for (const exe of (o.candidates || bashCandidates(env))) {
    if (probe(exe, probePath, spawn)) return exe;
  }
  return null;
}
// Probed only by the full scope, like PWSH above.
const BASH = SCOPE === 'full' ? findBash() : null;

const SH_RESOLVER = path.join(PLUGIN_ROOT, 'scripts', 'native', 'sh', 'aiwf-roles.sh');
function resolveRoleSh(role, rolesPath, klass) {
  const args = [SH_RESOLVER, '--role', role, '--as-json'];
  if (klass !== undefined && klass !== null) args.push('--class', klass);
  if (rolesPath !== undefined && rolesPath !== null) args.push('--roles-path', rolesPath);
  const r = spawnSync(BASH, args, { encoding: 'utf8' });
  let json = null;
  try { json = r.stdout && r.stdout.trim() ? JSON.parse(r.stdout) : null; } catch (e) { json = null; }
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, json };
}

// ---------------------------------------------------------------------------
// SECTION 0 - which bash this run selected, and why that selection is trustworthy
// ---------------------------------------------------------------------------
// The selection above is the only thing standing between this run and a report about the host
// masquerading as a report about the payload, so it is asserted rather than assumed.
//
// NOTHING HERE MAY DERIVE ITS EXPECTATION FROM THE CODE IT POLICES. The expected probe argv is
// written out BY HAND below as EXPECTED_PROBE_ARGV and the section uses only that: faces that ask
// "is this host path-blind" spawn it directly, and the spawn double recognises the probe by it. The
// earlier shape of this section asked bashProbeArgv() what the argv was and asked bashProbe() which
// hosts were blind, so weakening either one moved the expectation with it - the faces could only
// fail if the probe was DELETED, not if it was made permissive, which is the regression that
// actually happens. The production argv is instead PINNED by face 1, on its own.
//
// Eight faces: two pure (1 pins the argv, 4 the candidate order), two against the binaries really
// present on this machine (2, and 3 which is the only machine-dependent face - it reports a NOTE
// where no path-blind host is reachable), and four in-process against a spawn double (5, 6 and the
// two controls 7 and 8). The controls flip different things: FACE 7 restores the pre-fix shape - the
// old `-c 'exit 0'` check - and requires it to select the path-blind host, while FACE 8 keeps the
// PRODUCTION probe and requires it to yield no host at all rather than a broken one.
//
// Faces 5 to 8 need a double at all because findBash() runs at module load - the real PATH cannot be
// rearranged from in here - and a stub executable is not a reliable subject on Windows (an
// extension-less script is not run by the loader and Node refuses a .cmd/.bat without a shell). WHAT
// each of them substitutes differs, and the difference is the point:
//   FACE 5 doubles the ENVIRONMENT only (`env` + `spawn`), so bashCandidates and bashProbe both
//     really run; and because both of its hosts answer that probe, the ORDER is the only thing left
//     that can decide the answer. It is the one face that proves the candidate construction.
//   FACES 6 and 8 inject the candidate LIST (+ `spawn`), so the production probe is exercised over a
//     list chosen here rather than over the one bashCandidates builds.
//   FACE 7 injects the list AND the probe, because restoring the pre-fix shape is the whole point of
//     that control: neither production function runs inside it.
const BASH_PROBE_TIMEOUT_MS = 15000;

// Every bash reachable from this process: the PATH entries and the Git-for-Windows locations. Used
// only to find a subject for face 3 - the selection itself never consults this list.
function reachableBashHosts(env) {
  const out = [];
  const seen = new Set();
  const add = (p) => {
    const key = p.toLowerCase();
    if (seen.has(key)) return;
    try { if (!fs.statSync(p).isFile()) return; } catch (e) { return; }
    seen.add(key);
    out.push(p);
  };
  for (const dir of String(env.PATH || env.Path || '').split(path.delimiter).filter(Boolean)) {
    for (const name of ['bash.exe', 'bash']) add(path.join(dir, name));
  }
  for (const cand of bashCandidates(env)) if (cand !== 'bash') add(cand);
  return out;
}

// The bare name as PATH really resolves it. A selected host may be the literal `bash`, and comparing
// that string with the absolute paths the enumeration above returns can never match - a comparison
// that cannot match is a face that cannot fail. A name that already carries a separator is its own
// answer; an unresolvable name is returned unchanged, so the comparison stays conservative.
function resolveBashOnPath(exe, env) {
  if (!exe) return null;
  if (exe.includes('\\') || exe.includes('/')) return exe;
  for (const dir of String(env.PATH || env.Path || '').split(path.delimiter).filter(Boolean)) {
    for (const name of [exe, `${exe}.exe`]) {
      const p = path.join(dir, name);
      try { if (fs.statSync(p).isFile()) return p; } catch (e) { /* keep looking */ }
    }
  }
  return exe;
}

function sectionBashHost() {
  section('BASH HOST - chosen by a functional probe and by order, never by PATH order alone');
  // The row that says which binary every bash-channel finding below was produced by. An
  // observation, not an assertion: the two gates that FAIL on a missing host are elsewhere.
  observation('bash host selected for this run',
    BASH ? `${BASH} - accepted by the functional probe` : 'no bash host passed the functional probe in this run');

  // THE INDEPENDENT EXPECTATION. Written out here by hand, never read back from bashProbeArgv():
  // every face below spells the probe this way, so a production argv that stops proving path
  // visibility makes faces go RED instead of quietly moving with it.
  const EXPECTED_PROBE_ARGV = ['-c', 'test -f "$1"', 'aiwf-bash-probe', BASH_PROBE_PATH];

  // A spawn with a ceiling, for the real-binary faces: a host that never answers must not hang the
  // run.
  const timedSpawn = (exe, argv, opts) => spawnSync(exe, argv, Object.assign({ timeout: BASH_PROBE_TIMEOUT_MS }, opts || {}));
  // "Can this binary resolve an absolute path handed to it as an argv atom?", asked WITHOUT the
  // production probe, so a permissive bashProbe cannot decide the answer.
  const directProbe = (exe) => {
    const r = timedSpawn(exe, EXPECTED_PROBE_ARGV, { encoding: 'utf8' });
    return !r.error && r.status === 0;
  };

  // FACE 1 - the production argv IS the argv this section expects, atom for atom. Pure, no spawn.
  // This is the pin: every other face may speak about EXPECTED_PROBE_ARGV only because this one
  // holds the production code to it.
  const producedArgv = bashProbeArgv(BASH_PROBE_PATH);
  check('the production probe argv is exactly the functional probe this section expects, atom for atom',
    JSON.stringify(producedArgv) === JSON.stringify(EXPECTED_PROBE_ARGV),
    `produced ${JSON.stringify(producedArgv.slice(0, 3))} + the probe path`);

  // FACE 2 - the host that WAS selected answers that probe, against a real absolute path, for real.
  check('the selected host resolves a real absolute path handed to it as an argv atom (real spawn)',
    !!BASH && directProbe(BASH),
    BASH ? `${BASH} resolved the probe path` : 'no bash host was selected at all, so nothing could be probed');

  // FACE 3 - the machine-dependent one: a real binary here that the PRE-FIX check would have
  // accepted and that cannot resolve the path. Blindness is decided by directProbe, so this face
  // keeps its subject even if the production probe is made permissive. Where the machine carries no
  // such host, that is said out loud rather than dressed up as a pass.
  const pathBlind = [];
  for (const exe of reachableBashHosts(process.env)) {
    const legacy = timedSpawn(exe, ['-c', 'exit 0'], { encoding: 'utf8' });
    if (legacy.error || legacy.status !== 0) continue;
    if (!directProbe(exe)) pathBlind.push(exe);
  }
  if (pathBlind.length) {
    // The selected host resolved the way PATH resolves it: comparing a bare name with an absolute
    // path would be a comparison that can never match, and a face that cannot fail.
    const selected = String(resolveBashOnPath(BASH, process.env) || '').toLowerCase();
    check('a host the pre-fix check accepts but which cannot see an absolute path is not the one selected (real spawn)',
      selected !== '' && !pathBlind.some((exe) => exe.toLowerCase() === selected),
      `${pathBlind.length} such host(s) reachable here; selected ${selected || '(none)'}`);
  } else {
    note('a path-blind bash host is not the one selected',
      'no bash reachable on this machine passes the pre-fix `-c \'exit 0\'` check and then fails the functional probe, so there was nothing to reject here');
  }

  // FACE 4 - the order, pure: no spawn, a synthetic base, assertions on INDICES rather than on mere
  // membership. The bare name is last because PATH order is the thing being defended against.
  const synthBase = path.join(os.tmpdir(), 'pnp-bash-candidate-fixture');
  const synthGitBin = path.join(synthBase, 'Git', 'bin', 'bash.exe');
  const synthGitUsr = path.join(synthBase, 'Git', 'usr', 'bin', 'bash.exe');
  const ordered = bashCandidates({ ProgramFiles: synthBase });
  const iGitBin = ordered.indexOf(synthGitBin);
  const iGitUsr = ordered.indexOf(synthGitUsr);
  const iBare = ordered.indexOf('bash');
  check('the Git-for-Windows candidates come BEFORE the bare name, which is last',
    iGitBin === 0 && iGitUsr === 1 && iBare === ordered.length - 1 && ordered.length === 3,
    `indices: git/bin=${iGitBin} git/usr=${iGitUsr} bare=${iBare} of ${ordered.length}`);

  // The two measured hosts as a spawn double, for faces 6 to 8: SEEING answers both checks, BLIND
  // answers the pre-fix one and fails the functional probe, and the bare name is mapped to BLIND -
  // the session that produced the 52 failures. FACE 5 does not use this map; it has one of its own,
  // where both hosts see, because its subject is the order rather than the probe.
  const SEEING = '<a host that resolves absolute paths>';
  const BLIND = '<a host that cannot see absolute paths>';
  // A null-prototype map on purpose: a lookup by an arbitrary host name must not find something on
  // Object.prototype and read as a behaviour this double never defined.
  const BEHAVIOUR = Object.assign(Object.create(null), { [SEEING]: 'seeing', [BLIND]: 'blind', bash: 'blind' });
  const EXPECTED_PROBE_ARGV_JSON = JSON.stringify(EXPECTED_PROBE_ARGV);
  const fakeSpawn = (exe, argv) => {
    const behaviour = BEHAVIOUR[exe];
    if (!behaviour) return { error: new Error('no such host'), status: null };
    // Recognised by the INDEPENDENT argv: hand this double anything else and the blind host answers
    // 0, exactly as the real one does for a check that is not the functional probe.
    const isProbe = JSON.stringify(argv) === EXPECTED_PROBE_ARGV_JSON;
    return { status: behaviour === 'seeing' || !isProbe ? 0 : 1, stdout: '', stderr: '' };
  };
  // The pre-fix probe, restated here as the control's subject rather than kept in production code.
  const legacyProbe = (exe, probePath, spawn) => {
    const r = spawn(exe, ['-c', 'exit 0'], { encoding: 'utf8' });
    return !r.error && r.status === 0;
  };

  // FACE 5 - THE WHOLE SELECTION, through the PRODUCTION candidate list. Only `env` and `spawn` are
  // injected, so findBash builds its candidates with bashCandidates itself and probes with the
  // production bashProbe; no candidate list is handed to it.
  //
  // Both hosts answer the probe here, and that is the point: when both work, the ONLY thing that can
  // decide the answer is the ORDER bashCandidates builds. A probe strong enough to reject the blind
  // host would otherwise hide a reverted order - the bare name would be skipped for being blind
  // rather than for being last - and the order half would go unproven through production selection.
  const bothSeeing = Object.assign(Object.create(null), { [synthGitBin]: true, bash: true });
  const fakeSpawnBothSeeing = (exe) => (bothSeeing[exe]
    ? { status: 0, stdout: '', stderr: '' }
    : { error: new Error('no such host'), status: null });
  const viaDefaults = findBash({ env: { ProgramFiles: synthBase }, spawn: fakeSpawnBothSeeing });
  check('findBash with no candidates injected builds them itself and takes the Git host over an equally working bare name',
    viaDefaults === synthGitBin && viaDefaults !== 'bash',
    `selected ${viaDefaults === synthGitBin ? 'the generated Git path' : JSON.stringify(viaDefaults)}`);

  // FACE 6 - the fix, stated positively: the bad host is skipped even when it is tried FIRST.
  const skipped = findBash({ candidates: [BLIND, SEEING], spawn: fakeSpawn });
  check('selection skips a path-blind candidate even when it comes first, and takes the working one',
    skipped === SEEING, `selected ${JSON.stringify(skipped)}`);

  // FACE 7 - CONTROL, flipping the PROBE: the pre-fix exit-0 shape, same double, picks the bad host.
  const preFix = findBash({ candidates: ['bash'], probe: legacyProbe, spawn: fakeSpawn });
  check('CONTROL: with the pre-fix exit-0 check the bare name selects the path-blind host',
    preFix === 'bash' && BEHAVIOUR[preFix] === 'blind',
    `the pre-fix shape returned ${JSON.stringify(preFix)}, whose behaviour here is ${BEHAVIOUR[preFix] || '(unknown)'}`);

  // FACE 8 - CONTROL, flipping the CANDIDATE LIST and keeping the production probe: with only the
  // bad host available the selection returns NO host rather than a broken one. Fail-closed, exactly
  // like the two gates that then report the contract as unproven.
  const onlyBlind = findBash({ candidates: [BLIND], spawn: fakeSpawn });
  check('CONTROL: with only the path-blind host available the production probe yields no host at all',
    onlyBlind === null, `selected ${JSON.stringify(onlyBlind)}`);
}

// ---------------------------------------------------------------------------
// Synthetic project fixture (TEST INPUT - not the setup generator)
// ---------------------------------------------------------------------------
// Deliberately hand-written literals rather than a render of the payload templates: the
// project-layer checks compare artifacts against EACH OTHER, so deriving every artifact from one
// source would make those comparisons tautological. The fixture also carries one tombstone
// (an owned rule that was removed and recorded in suppressedAskRules) so the suppressed branch of
// the ownership model is genuinely executed rather than skipped.
const FIXTURE_OWNED = ['Bash(git commit:*)', 'Bash(git push:*)', 'Bash(rm:*)'];
const FIXTURE_SUPPRESSED = ['Bash(git stash:*)'];
// The three review classes of the audit table. Restated here rather than imported from the ESM
// generator on purpose (this engine is CommonJS, and the project-layer checks compare artifacts
// against each other): a shared source would make those comparisons tautological.
const REVIEW_CLASSES = ['plan', 'code', 'docs'];
// The managed artifacts the fixture writes, in the bookkeeping's key form.
// The four stage files of the doctrine, rendered unconditionally beside ORCHESTRATOR.md.
const FIXTURE_STAGE_KEYS = ['work', 'ticket', 'plan', 'review'].map((s) => `.claude/aiwf-native/doctrine/${s}.md`);
const FIXTURE_MANAGED_KEYS = ['CLAUDE.md#aiwf-core', '.claude/aiwf-native/roles.json', '.claude/aiwf-native/ORCHESTRATOR.md', ...FIXTURE_STAGE_KEYS, '.claude/agents/writer.md', '.claude/agents/reviewer.md', 'AGENTS.md'];

function writeFixture(root, pluginVersion) {
  const mk = (rel) => fs.mkdirSync(path.join(root, rel), { recursive: true });
  const put = (rel, content) => fs.writeFileSync(path.join(root, rel), content, 'utf8');
  mk('.claude/aiwf-native');
  mk('.claude/agents');
  mk('.aiwf');
  mk('docs/ai');
  mk('docs/backlogs/active');

  const config = {
    _aiwf: {
      installedPluginVersion: pluginVersion,
      lastMigrationApplied: '0001_initial',
      managedRegions: {}, // filled in below for the files this function really writes
      ownedAskRules: FIXTURE_OWNED.slice(),
      suppressedAskRules: FIXTURE_SUPPRESSED.slice(),
    },
    project: { name: 'Fixture', description: 'a synthetic project used only by the self-check', stack: 'n/a', root: 'auto', defaultBranch: 'main' },
    os: 'windows',
    operator: { language: 'en', roleNicknames: { writer: 'Writer', reviewer: 'Reviewer', qa: 'QA' } },
    // reviewer is claude-hosted (its agent file MUST exist) while qa is codex-hosted (its agent
    // file MUST NOT exist), so both branches of the conditional-render contract are exercised.
    roles: {
      writer: { model: 'claude-opus-5[1m]', effort: 'high' },
      reviewer: { engine: 'claude', model: 'opus', effort: 'high' },
      qa: { engine: 'codex', model: 'codex-atom-2', effort: 'medium' },
      qal: { enabled: true, engine: 'codex', model: 'codex-atom-1', effort: 'high' },
    },
    loop: { correctionRoundsCap: 2 },
    plan: { ticketByteCap: 6144 },
    enforcement: { routeWriteGuard: true, dispatchGate: 'always' },
    verify: {
      commands: [{ name: 'unit', run: 'npm test', cwd: '.' }],
      e2e: { enabled: true, cwd: 'app', runner: 'npx playwright test', specDir: 'e2e', outputDir: 'test-results/aiwf-qa' },
    },
    paths: { scratchDir: '.aiwf', plansDir: 'docs/backlogs', overridesDoc: 'docs/ai/PROJECT_OVERRIDES.md' },
    // The audit table in its FACTORY shape: all three rows inherited, so the effective row is the
    // Reviewer's own host and `roles-match-review-*` compares something real. A row with its own
    // host is exercised by the /pnp:roles section, which builds one.
    review: {
      productBoundaryChecks: [],
      plan: { passes: 2 },
      code: { passes: 1 },
      docs: { passes: 1 },
    },
  };
  // roles.json is a RENDERED artifact of config.roles + config.review - written here with the same
  // values so the consistency check has something true to verify (and something the negative
  // controls can break). The three review rows are EFFECTIVE: inherited rows carry the Reviewer's
  // engine/model/effort, which is what the resolver hands a wrapper.
  put('.claude/aiwf-native/roles.json', JSON.stringify({
    reviewer: { engine: 'claude', model: 'opus', effort: 'high' },
    qa: { engine: 'codex', model: 'codex-atom-2', effort: 'medium' },
    qal: { enabled: true, engine: 'codex', model: 'codex-atom-1', effort: 'high' },
    review: {
      plan: { passes: 2, engine: 'claude', model: 'opus', effort: 'high' },
      code: { passes: 1, engine: 'claude', model: 'opus', effort: 'high' },
      docs: { passes: 1, engine: 'claude', model: 'opus', effort: 'high' },
    },
  }, null, 2) + '\n');

  const agent = (name, model, effort) =>
    `---\nname: ${name}\ndescription: fixture ${name} agent\ntools: Read, Grep, Glob\nmodel: ${model}\neffort: ${effort}\n---\n\nFixture body.\n`;
  put('.claude/agents/writer.md', `---\nname: writer\ndescription: fixture writer agent\ntools: Read, Grep, Glob, Edit, Write, Bash\nmodel: claude-opus-5[1m]\neffort: high\n---\n\nFixture body.\n`);
  put('.claude/agents/reviewer.md', agent('reviewer', 'opus', 'high'));
  // The Orchestrator role: a managed WHOLE FILE with no frontmatter and no model - it is a rules
  // document the main session reads, not an agent anything dispatches. It is unconditional here for
  // the same reason it is unconditional in the generator: every installation has a main session.
  put('.claude/aiwf-native/ORCHESTRATOR.md', '# Orchestrator standing rules - Fixture\n\nFixture body.\n');
  // The four stage files: managed WHOLE FILES, unconditional like the Orchestrator role.
  mk('.claude/aiwf-native/doctrine');
  for (const rel of FIXTURE_STAGE_KEYS) put(rel, '# Stage - Fixture\n\nFixture body.\n');
  // The Codex auditor's instruction file: a managed WHOLE FILE at the project root, unconditional like
  // the Orchestrator role.
  put('AGENTS.md', '# AGENTS - Fixture\n\nFixture body.\n');
  // No qa.md ON PURPOSE: qa is codex-hosted here, and the conditional-render contract says a
  // codex-hosted role has NO Claude agent file. A file here would be a stale render.

  // settings.json: the factory posture, minus the one owned rule the operator removed (the
  // tombstone), so `suppressed rule is really absent from ask` is an executed branch.
  const template = readJson(path.join(PLUGIN_ROOT, 'templates', 'settings.ask-ruleset.json'));
  const desired = (template && template.permissions && template.permissions.ask) || [];
  const rendered = desired.map((r) => r.split('<projectRoot>').join(root));
  const ask = rendered.filter((r) => !FIXTURE_SUPPRESSED.includes(r));
  put('.claude/settings.json', JSON.stringify({
    permissions: { allow: ['Bash(*)'], deny: [], ask },
    hooks: {},
  }, null, 2) + '\n');

  put('docs/ai/PROJECT_OVERRIDES.md', '# Fixture overrides\n');
  put('.aiwf/.keep', '');

  // A CLAUDE.md with the managed region, so the `<file>#<region>` half of the bookkeeping has a real
  // subject. Text outside the markers belongs to the operator.
  put('CLAUDE.md', [
    '# Fixture project',
    '',
    '<!-- BEGIN aiwf-core -->',
    'Managed region body (fixture).',
    '<!-- END aiwf-core -->',
    '',
    'Text below the markers belongs to the operator.',
    '',
  ].join('\n'));

  // The bookkeeping records, per managed artifact, the plugin version that last rendered it. Every
  // artifact this function wrote gets an entry - roles.json, the Orchestrator role, the writer, the
  // claude-hosted reviewer, the Codex auditor's AGENTS.md, and the region - so the presence check has
  // a real file behind every key (and something the negative controls can take away).
  const managedRegions = {};
  for (const key of FIXTURE_MANAGED_KEYS) managedRegions[key] = pluginVersion;
  config._aiwf.managedRegions = managedRegions;
  put('.claude/aiwf-native/aiwf.config.json', JSON.stringify(config, null, 2) + '\n');
}

function isEmptyDir(p) {
  try { return fs.readdirSync(p).length === 0; } catch (e) { return false; }
}

// ---------------------------------------------------------------------------
// SECTION 1 - Gate 1: identity matrix (payload, real hook execution)
// ---------------------------------------------------------------------------
const GATE1 = path.join(PLUGIN_ROOT, 'scripts', 'engine', 'pretooluse-mutation-guard.js');
const GATE2 = path.join(PLUGIN_ROOT, 'scripts', 'engine', 'pretooluse-dispatch-gate.js');
const GATE4 = path.join(PLUGIN_ROOT, 'scripts', 'engine', 'pretooluse-git-verb-guard.js');
const SCHEMA_FILE = path.join(PLUGIN_ROOT, 'schema', 'aiwf.config.schema.json');
const VALIDATOR = path.join(PLUGIN_ROOT, 'scripts', 'setup', 'validate-config.mjs');

// The validator is an ESM module and this engine is CommonJS, so it is exercised at its REAL CLI
// entrypoint - which is also the entrypoint setup, generate and this file all use. Exit codes:
// 0 valid, 1 invalid, 2 the run could not start (unreadable file, or a schema the interpreter
// cannot execute).
function runValidator(configPath, schemaPath) {
  const r = spawnSync(process.execPath, [VALIDATOR, configPath, '--schema', schemaPath || SCHEMA_FILE], { encoding: 'utf8' });
  return { status: r.status, stdout: (r.stdout || '').trim(), stderr: (r.stderr || '').trim() };
}

// The Claude pin rule (a Claude review row takes a tier alias or exactly the ONE reviewer agent
// file's pin) compares two fields, so it is not in the schema: it is `claudePinErrors` in
// scripts/setup/role-rules.mjs, the function setup, the update engine and /pnp:roles all call. ESM
// again, so it is exercised at its REAL CLI entrypoint, from the plugin root under test. Exit codes:
// 0 the rule holds, 1 violated (the reasons on stderr), 2 the config cannot be read.
function runRoleRules(configPath, pluginRoot) {
  const cli = path.join(pluginRoot || PLUGIN_ROOT, 'scripts', 'setup', 'role-rules.mjs');
  const r = spawnSync(process.execPath, [cli, configPath], { encoding: 'utf8' });
  return { status: r.status, stdout: (r.stdout || '').trim(), stderr: (r.stderr || '').trim() };
}

const writeEnvelope = (identity, filePath, extra) => Object.assign({
  session_id: '02a3eeba-ff69-4daa-94be-329a7a5036c1',
  permission_mode: 'acceptEdits',
  hook_event_name: 'PreToolUse',
  tool_name: 'Write',
  tool_input: { file_path: filePath, content: 'PROBE' },
  tool_use_id: 'toolu_0115iTt4t3NCUBWADAYd3j4u',
}, identity, extra || {});

function sectionGate1Identity(tmpRoot) {
  section('GATE 1 - non-writer subagents cannot write inside the project root (identity, real hook run)');
  // Identity is isolated on a project dir with NO route state, so no assertion here can change
  // outcome because some ticket happens to be open somewhere.
  const root = path.join(tmpRoot, 'g1-no-ticket');
  fs.mkdirSync(root, { recursive: true });
  const src = path.join(root, 'src', 'probe.txt');
  const G = (identity, payload) => runHook(GATE1, payload || writeEnvelope(identity, src), root);
  const allow = (r) => r.decision === 'allow(passthrough)' && r.exit === 0;
  const deny = (r) => r.decision === 'deny' && r.exit === 0;

  check('true main session (no identity fields) -> allow (R1 unbroken)', allow(G({})));
  check('writer subagent (agent_type "writer") -> allow', allow(G({ agent_id: 'a1', agent_type: 'writer' })));
  check('reviewer subagent -> DENY', deny(G({ agent_id: 'a2', agent_type: 'reviewer' })));
  check('qa subagent -> DENY', deny(G({ agent_id: 'a3', agent_type: 'qa' })));
  check('ad-hoc scan subagent (Explore) -> DENY', deny(G({ agent_id: 'a4', agent_type: 'Explore' })));
  check('agent_id present + agent_type MISSING -> DENY (incomplete identity)', deny(G({ agent_id: 'a5' })));
  check('agent_id present + agent_type NULL -> DENY (incomplete identity)', deny(G({ agent_id: 'a6', agent_type: null })));
  check('agent_type "Writer" (wrong case) -> DENY (exact match only)', deny(G({ agent_id: 'a7', agent_type: 'Writer' })));
  check('non-object payload (array) -> DENY', deny(G(null, '[]')));
  check('non-object payload (string) -> DENY', deny(G(null, '"text"')));
  {
    // Raw stdin is the only way to make the parser genuinely throw; a JSON-encoding runner never can.
    const r = runHook(GATE1, '{ not json ', root);
    check('malformed JSON on stdin -> DENY via the fail-closed wrapper',
      deny(r) && r.reason.includes('fail-closed'), r.reason.slice(0, 60));
  }
  {
    const r = runHook(GATE1, '', root);
    check('empty stdin -> DENY via the fail-closed wrapper',
      deny(r) && r.reason.includes('fail-closed'), r.reason.slice(0, 60));
  }

  // Captured harness payloads, replayed verbatim except for the file path, which is rewritten onto
  // the fixture dir so the run is machine-independent. Same fixtures the hook spikes use.
  const capturedWriter = {
    session_id: '02a3eeba-ff69-4daa-94be-329a7a5036c1', cwd: root, permission_mode: 'acceptEdits',
    agent_id: 'ae88133a2c5d164f2', agent_type: 'writer', effort: { level: 'medium' },
    hook_event_name: 'PreToolUse', tool_name: 'Write',
    tool_input: { file_path: src, content: 'PROBE_WRITER_OK' }, tool_use_id: 'toolu_0115iTt4t3NCUBWADAYd3j4u',
  };
  const capturedNonWriter = {
    session_id: 'f8bcc49e-65da-4f4d-a0f6-ef191baebb65', cwd: root, permission_mode: 'acceptEdits',
    agent_id: 'af7e5c7fab2f7c140', agent_type: 'general-purpose',
    hook_event_name: 'PreToolUse', tool_name: 'Write',
    tool_input: { file_path: src, content: 'PROBE_NONWRITER' }, tool_use_id: 'toolu_01DVGHm7see8dGipHXdEM6L8',
  };
  check('captured live Writer payload -> allow', allow(runHook(GATE1, capturedWriter, root)));
  {
    const r = runHook(GATE1, capturedNonWriter, root);
    check('captured live general-purpose payload -> DENY naming the agent type',
      deny(r) && r.reason.includes('general-purpose'), r.reason.slice(0, 55));
  }

  // --- the outside-root passthrough of the non-writer branch -------------------------------------
  // A non-writer write passes only when EVERY path field present in tool_input resolves OUTSIDE the
  // project root; one inside field, the root itself, a present field that is not a non-empty string,
  // or no path field keeps the deny - byte-identical to the deny of the captured payloads above. The
  // hook only judges the payload, so nothing is written to the outside paths named here.
  const EM_DASH = String.fromCharCode(0x2014); // the hook's own dash, spelled so this hunk adds no non-ASCII byte
  const G1_DENY = (tool, type) => `Blocked ${tool}: non-writer or incomplete subagent identity (agent_type ` +
    `${JSON.stringify(type)}) may not write to the repo ${EM_DASH} only the Writer subagent (or the true main ` +
    'session) writes. Route edits through the Writer (.claude/agents/writer.md). ' +
    '[AIWF-N3 gate 1: non-writer subagents cannot write]';
  const EXPLORE = { agent_id: 'a8', agent_type: 'Explore' };
  const OUT_ABS = path.join(tmpRoot, 'g1-outside', 'probe.txt');
  const IN_REL = path.join('src', 'probe.txt');
  const g1Payload = (tool, toolInput) => Object.assign({
    session_id: '02a3eeba-ff69-4daa-94be-329a7a5036c1', permission_mode: 'acceptEdits',
    hook_event_name: 'PreToolUse', tool_name: tool, tool_input: toolInput,
    tool_use_id: 'toolu_0115iTt4t3NCUBWADAYd3j4u',
  }, EXPLORE);
  const exactDeny = (tool) => (r) => deny(r) && r.reason === G1_DENY(tool, 'Explore');
  // [id, label, tool, tool_input, verdict]; the ids name the rows the named-fault controls target.
  const OUTSIDE_ROWS = [
    ['g1-out-rel', 'Explore Write to ../outside.txt (relative, outside the root) -> passthrough',
      'Write', { file_path: path.join('..', 'outside.txt'), content: 'x' }, allow],
    ['g1-out-abs', 'Explore Write to an ABSOLUTE path outside the root -> passthrough',
      'Write', { file_path: OUT_ABS, content: 'x' }, allow],
    ['g1-out-nb', 'Explore NotebookEdit with notebook_path outside the root -> passthrough',
      'NotebookEdit', { notebook_path: path.join(tmpRoot, 'g1-outside', 'probe.ipynb'), new_source: 'x' }, allow],
    ['g1-in', 'Explore Write inside the root (src/probe.txt) -> DENY, the text byte-identical',
      'Write', { file_path: IN_REL, content: 'x' }, exactDeny('Write')],
    ['g1-in-abs', 'Explore Write inside the root (absolute) -> DENY, the text byte-identical',
      'Write', { file_path: src, content: 'x' }, exactDeny('Write')],
    ['g1-root', 'Explore Write to the root itself (".") -> DENY, the text byte-identical',
      'Write', { file_path: '.', content: 'x' }, exactDeny('Write')],
    ['g1-none', 'Explore Write with NO path field ({}) -> DENY, the text byte-identical',
      'Write', {}, exactDeny('Write')],
    ['g1-empty', 'Explore Write with an empty file_path -> DENY',
      'Write', { file_path: '', content: 'x' }, exactDeny('Write')],
    ['g1-notobj', 'Explore Write whose tool_input is an array -> DENY',
      'Write', [OUT_ABS], exactDeny('Write')],
    ['g1-mixed', 'Explore Edit, file_path OUTSIDE + notebook_path INSIDE -> DENY (every present field is read)',
      'Edit', { file_path: OUT_ABS, notebook_path: path.join('src', 'probe.ipynb') }, exactDeny('Edit')],
    ['g1-nonstring', 'Explore Write, file_path OUTSIDE + a present notebook_path 42 -> DENY',
      'Write', { file_path: OUT_ABS, notebook_path: 42, content: 'x' }, exactDeny('Write')],
    ['g1-blank-nb', 'Explore Write, file_path OUTSIDE + a present notebook_path "" -> DENY',
      'Write', { file_path: OUT_ABS, notebook_path: '', content: 'x' }, exactDeny('Write')],
  ];
  const runRow = (hookPath, row) => runHook(hookPath, g1Payload(row[2], row[3]), root);
  for (const row of OUTSIDE_ROWS) {
    const r = runRow(GATE1, row);
    check(`[${row[0]}] ${row[1]}`, row[4](r), `${r.decision}: ${r.reason.slice(0, 70)}`);
  }
  {
    // The real harness shape, not only the synthetic envelope: the captured general-purpose payload,
    // its target rewritten onto an outside path, passes.
    const r = runHook(GATE1, Object.assign({}, capturedNonWriter,
      { tool_input: { file_path: OUT_ABS, content: 'PROBE_NONWRITER' } }), root);
    check('[g1-out-captured] captured live general-purpose payload rewritten onto an OUTSIDE path -> passthrough',
      allow(r), `${r.decision}: ${r.reason.slice(0, 70)}`);
  }
  // Named-fault controls: the hook copied beside aiwf-lib.js, one fault each, the target row run
  // against the copy and required to turn red.
  for (const [id, label, target, from, to] of [
    ['g1-ctl-outside', 'the helper forced to "outside"', 'g1-in',
      "const outside = pathImpl.isAbsolute(rel) || rel.split(pathImpl.sep)[0] === '..';", 'const outside = true;'],
    ['g1-ctl-first', 'only the first path field read', 'g1-mixed',
      "const NON_WRITER_PATH_FIELDS = ['file_path', 'notebook_path'];", "const NON_WRITER_PATH_FIELDS = ['file_path'];"],
  ]) {
    let hookCopy;
    try {
      hookCopy = path.join(pgEngineCopy(tmpRoot, id, ['pretooluse-mutation-guard.js', 'aiwf-lib.js']), 'pretooluse-mutation-guard.js');
      pgPatch(hookCopy, from, to);
    } catch (e) { check(`[${id}] control could be applied: ${label}`, false, String(e.message)); continue; }
    const row = OUTSIDE_ROWS.find((x) => x[0] === target);
    const r = runRow(hookCopy, row);
    check(`[${id}] sabotage detected: ${label} -> ${target} turns red`, !row[4](r),
      row[4](r) ? 'still PASS - the check is vacuous' : `FAIL as required (${r.decision})`);
  }

  // --- the hand-back folder passthrough of the non-writer branch ---------------------------------
  // A non-writer other than reviewer/qa/qal may write a FILE under .aiwf/agents/ (both segments
  // compared case-insensitively, at least one segment below the folder) when EVERY present path field
  // lands there; the folder itself, any other .aiwf/ file, a sibling folder, a traversal out of it, a
  // mixed payload and an incomplete identity keep the deny. The hook only judges the payload.
  const HB_REL = path.join('.aiwf', 'agents', 'report.md');
  // [id, label, tool, tool_input, verdict, identity]; identity, when given, replaces EXPLORE whole.
  const HANDBACK_ROWS = [
    ['g1-hb-rel', 'Explore Write .aiwf/agents/report.md (relative) -> passthrough',
      'Write', { file_path: HB_REL, content: 'x' }, allow],
    ['g1-hb-abs', 'Explore Write .aiwf/agents/report.md (absolute) -> passthrough',
      'Write', { file_path: path.join(root, HB_REL), content: 'x' }, allow],
    ['g1-hb-nested', 'Explore Write .aiwf/agents/scan-1/report.md -> passthrough',
      'Write', { file_path: path.join('.aiwf', 'agents', 'scan-1', 'report.md'), content: 'x' }, allow],
    ['g1-hb-case', 'Explore Write .AIWF/Agents/report.md (segments compared case-insensitively) -> passthrough',
      'Write', { file_path: path.join('.AIWF', 'Agents', 'report.md'), content: 'x' }, allow],
    ['g1-hb-nb', 'Explore NotebookEdit with notebook_path .aiwf/agents/n.ipynb -> passthrough',
      'NotebookEdit', { notebook_path: path.join('.aiwf', 'agents', 'n.ipynb'), new_source: 'x' }, allow],
    ['g1-hb-dir', 'Explore Write to the folder .aiwf/agents itself -> DENY, the text byte-identical',
      'Write', { file_path: path.join('.aiwf', 'agents'), content: 'x' }, exactDeny('Write')],
    ['g1-hb-state', 'Explore Write .aiwf/route-state.json -> DENY, the text byte-identical',
      'Write', { file_path: path.join('.aiwf', 'route-state.json'), content: 'x' }, exactDeny('Write')],
    ['g1-hb-brief', 'Explore Write .aiwf/X-1-review-brief.txt -> DENY, the text byte-identical',
      'Write', { file_path: path.join('.aiwf', 'X-1-review-brief.txt'), content: 'x' }, exactDeny('Write')],
    ['g1-hb-prefix', 'Explore Write .aiwf/agents-x/report.md (a sibling folder) -> DENY',
      'Write', { file_path: path.join('.aiwf', 'agents-x', 'report.md'), content: 'x' }, exactDeny('Write')],
    ['g1-hb-traverse', 'Explore Write .aiwf/agents/../route-state.json (resolved before judged) -> DENY',
      'Write', { file_path: '.aiwf/agents/../route-state.json', content: 'x' }, exactDeny('Write')],
    ['g1-hb-mixed-in', 'Explore Edit, file_path in the folder + notebook_path src/probe.ipynb -> DENY',
      'Edit', { file_path: HB_REL, notebook_path: path.join('src', 'probe.ipynb') }, exactDeny('Edit')],
    ['g1-hb-mixed-out', 'Explore Write, file_path in the folder + notebook_path OUTSIDE the root -> DENY',
      'Write', { file_path: HB_REL, notebook_path: path.join(tmpRoot, 'g1-outside', 'probe.ipynb'), content: 'x' }, exactDeny('Write')],
    ['g1-hb-reviewer', 'reviewer Write .aiwf/agents/report.md -> DENY naming "reviewer"',
      'Write', { file_path: HB_REL, content: 'x' }, (r) => deny(r) && r.reason === G1_DENY('Write', 'reviewer'),
      { agent_id: 'a9', agent_type: 'reviewer' }],
    ['g1-hb-qa', 'qa Write .aiwf/agents/report.md -> DENY',
      'Write', { file_path: HB_REL, content: 'x' }, (r) => deny(r) && r.reason === G1_DENY('Write', 'qa'),
      { agent_id: 'a10', agent_type: 'qa' }],
    ['g1-hb-qal', 'qal Write .aiwf/agents/report.md -> DENY',
      'Write', { file_path: HB_REL, content: 'x' }, (r) => deny(r) && r.reason === G1_DENY('Write', 'qal'),
      { agent_id: 'a11', agent_type: 'qal' }],
    ['g1-hb-noid', 'agent_id present + agent_type absent, Write .aiwf/agents/report.md -> DENY',
      'Write', { file_path: HB_REL, content: 'x' }, (r) => deny(r) && r.reason.includes('agent_id present, agent_type absent'),
      { agent_id: 'a12' }],
    ['g1-hb-null', 'agent_type null, Write .aiwf/agents/report.md -> DENY',
      'Write', { file_path: HB_REL, content: 'x' }, (r) => deny(r) && r.reason === G1_DENY('Write', null),
      { agent_id: 'a13', agent_type: null }],
  ];
  const hbPayload = (row) => {
    const p = g1Payload(row[2], row[3]);
    if (row[5]) { delete p.agent_id; delete p.agent_type; Object.assign(p, row[5]); }
    return p;
  };
  const runHbRow = (hookPath, row) => runHook(hookPath, hbPayload(row), root);
  for (const row of HANDBACK_ROWS) {
    const r = runHbRow(GATE1, row);
    check(`[${row[0]}] ${row[1]}`, row[4](r), `${r.decision}: ${r.reason.slice(0, 70)}`);
  }
  {
    // The real harness shape: the captured general-purpose payload, its target rewritten into the
    // hand-back folder, passes.
    const r = runHook(GATE1, Object.assign({}, capturedNonWriter,
      { tool_input: { file_path: HB_REL, content: 'PROBE_NONWRITER' } }), root);
    check('[g1-hb-captured] captured live general-purpose payload rewritten into .aiwf/agents/ -> passthrough',
      allow(r), `${r.decision}: ${r.reason.slice(0, 70)}`);
  }
  // Named-fault controls of the hand-back rows, the same pattern as above.
  for (const [id, label, target, from, to] of [
    ['g1-ctl-hb-folder', 'the second-segment check dropped (any path under .aiwf/ passes)', 'g1-hb-state',
      "const HANDBACK_SEGMENTS = ['.aiwf', 'agents'];", "const HANDBACK_SEGMENTS = ['.aiwf'];"],
    ['g1-ctl-hb-roles', 'the refused-types list emptied', 'g1-hb-reviewer',
      "const HANDBACK_REFUSED_TYPES = ['reviewer', 'qa', 'qal'];", 'const HANDBACK_REFUSED_TYPES = [];'],
    ['g1-ctl-hb-third', 'the third-segment requirement dropped', 'g1-hb-dir',
      'if (segs.length <= HANDBACK_SEGMENTS.length) return false;', 'if (segs.length < HANDBACK_SEGMENTS.length) return false;'],
  ]) {
    let hookCopy;
    try {
      hookCopy = path.join(pgEngineCopy(tmpRoot, id, ['pretooluse-mutation-guard.js', 'aiwf-lib.js']), 'pretooluse-mutation-guard.js');
      pgPatch(hookCopy, from, to);
    } catch (e) { check(`[${id}] control could be applied: ${label}`, false, String(e.message)); continue; }
    const row = HANDBACK_ROWS.find((x) => x[0] === target);
    const r = runHbRow(hookCopy, row);
    check(`[${id}] sabotage detected: ${label} -> ${target} turns red`, !row[4](r),
      row[4](r) ? 'still PASS - the check is vacuous' : `FAIL as required (${r.decision})`);
  }

  // The hand-back helper called directly with an explicit path flavour, so both hosts' separator
  // rules are proven on any host: on POSIX a backslash is a filename character, never a separator.
  // [id, label, path implementation, root, file_path, expected]
  const W32_ROOT = 'C:' + '\\proj'; // composed so the provenance scan does not read a drive-letter path in this source
  const HANDBACK_SEP_ROWS = [
    ['g1-hb-posix-bslash', 'posix: .aiwf\\agents\\report.md is ONE root-level file name -> false',
      path.posix, '/proj', '.aiwf\\agents\\report.md', false],
    ['g1-hb-posix-mixed', 'posix: .aiwf/agents\\report.md is a file directly under .aiwf/ -> false',
      path.posix, '/proj', '.aiwf/agents\\report.md', false],
    ['g1-hb-posix-fslash', 'posix: .aiwf/agents/report.md -> true',
      path.posix, '/proj', '.aiwf/agents/report.md', true],
    ['g1-hb-win32-bslash', 'win32: .aiwf\\agents\\report.md -> true',
      path.win32, W32_ROOT, '.aiwf\\agents\\report.md', true],
    ['g1-hb-win32-fslash', 'win32: .aiwf/agents/report.md -> true',
      path.win32, W32_ROOT, '.aiwf/agents/report.md', true],
  ];
  const sepCall = (mod, row) => {
    try { return mod.everyTargetInHandback('Explore', { file_path: row[4] }, row[3], row[2]); }
    catch (e) { return `threw: ${e.message}`; }
  };
  let gate1Module = null;
  try { gate1Module = require(GATE1); } catch (e) { check('Gate 1 module loads for the direct helper calls', false, String(e.message)); }
  if (gate1Module) {
    for (const row of HANDBACK_SEP_ROWS) {
      const got = sepCall(gate1Module, row);
      check(`[${row[0]}] ${row[1]}`, got === row[5], `got ${got}`);
    }
  }
  {
    // Named-fault control: the split put back to both slash types. The patched copy is REQUIRED (its
    // export called directly), not spawned - the direct call is the form these rows take. The anchor
    // carries the next line: isAllowlisted splits the same way and comes first in the file.
    const id = 'g1-ctl-hb-sep';
    const label = 'the separator split put back to both slash types';
    const target = 'g1-hb-posix-bslash';
    let copyModule = null;
    try {
      const hookCopy = path.join(pgEngineCopy(tmpRoot, id, ['pretooluse-mutation-guard.js', 'aiwf-lib.js']), 'pretooluse-mutation-guard.js');
      pgPatch(hookCopy,
        "const segs = rel.split(pathImpl.sep).filter((s) => s !== '');\n    if (segs.length <= HANDBACK_SEGMENTS.length)",
        "const segs = rel.split(/[\\\\/]/).filter((s) => s !== '');\n    if (segs.length <= HANDBACK_SEGMENTS.length)");
      copyModule = require(hookCopy);
    } catch (e) { check(`[${id}] control could be applied: ${label}`, false, String(e.message)); }
    if (copyModule) {
      const row = HANDBACK_SEP_ROWS.find((x) => x[0] === target);
      const got = sepCall(copyModule, row);
      check(`[${id}] sabotage detected: ${label} -> ${target} turns red`, got !== row[5],
        got === row[5] ? 'still PASS - the check is vacuous' : `FAIL as required (got ${got})`);
    }
  }

  // Gate 3's allowlist and the shared containment helper, called directly with an explicit path
  // flavour in the same form: on POSIX a backslash is a filename character, never a separator.
  // [id, label, path implementation, rel, expected]
  const ALLOWLIST_SEP_ROWS = [
    ['g3-al-posix-bslash-docs', 'posix: docs\\x.js is ONE root-level file name, not .md -> false',
      path.posix, 'docs\\x.js', false],
    ['g3-al-posix-bslash-aiwf', 'posix: .aiwf\\x.js is ONE root-level file name, not .md -> false',
      path.posix, '.aiwf\\x.js', false],
    ['g3-al-posix-bslash-md', 'posix: notes\\x.md is ONE root-level *.md file name -> true',
      path.posix, 'notes\\x.md', true],
    ['g3-al-posix-fslash', 'posix: docs/x.js -> true',
      path.posix, 'docs/x.js', true],
    ['g3-al-win32-bslash', 'win32: docs\\x.js -> true',
      path.win32, 'docs\\x.js', true],
    ['g3-al-win32-nested-md', 'win32: src\\x.md is not root-level -> false',
      path.win32, 'src\\x.md', false],
  ];
  // [id, label, path implementation, root, target, expected `outside`]
  const W32_OTHER_DRIVE = 'E:' + '\\x.js'; // composed as W32_ROOT is, for the same provenance reason
  const RELATIVE_SEP_ROWS = [
    ['g1-pr-posix-bslash-up', 'posix: ..\\x.js is a root file of that name -> outside false',
      path.posix, '/proj', '..\\x.js', false],
    ['g1-pr-posix-fslash-up', 'posix: ../x.js -> outside true',
      path.posix, '/proj', '../x.js', true],
    ['g1-pr-win32-bslash-up', 'win32: ..\\x.js -> outside true',
      path.win32, W32_ROOT, '..\\x.js', true],
    ['g1-pr-win32-drive', 'win32: an absolute path on another drive letter -> outside true',
      path.win32, W32_ROOT, W32_OTHER_DRIVE, true],
  ];
  const alCall = (mod, row) => {
    try { return mod.isAllowlisted(row[3], row[2]); }
    catch (e) { return `threw: ${e.message}`; }
  };
  const prCall = (mod, row) => {
    try { return mod.projectRelative(row[3], row[4], row[2]).outside; }
    catch (e) { return `threw: ${e.message}`; }
  };
  if (gate1Module) {
    for (const row of ALLOWLIST_SEP_ROWS) {
      const got = alCall(gate1Module, row);
      check(`[${row[0]}] ${row[1]}`, got === row[4], `got ${got}`);
    }
    for (const row of RELATIVE_SEP_ROWS) {
      const got = prCall(gate1Module, row);
      check(`[${row[0]}] ${row[1]}`, got === row[5], `got ${got}`);
    }
  }
  // Named-fault controls of these rows, the g1-ctl-hb-sep pattern: a patched copy REQUIRED, its export
  // called directly. [id, label, rows, call, expected column, target, from, to]
  for (const [id, label, rows, call, col, target, from, to] of [
    ['g3-ctl-al-sep', 'the allowlist split put back to both slash types', ALLOWLIST_SEP_ROWS, alCall, 4,
      'g3-al-posix-bslash-docs',
      'function isAllowlisted(rel, pathImpl = path) {\n  const segs = rel.split(pathImpl.sep)',
      'function isAllowlisted(rel, pathImpl = path) {\n  const segs = rel.split(/[\\\\/]/)'],
    ['g1-ctl-pr-sep', 'the outside split put back to both slash types', RELATIVE_SEP_ROWS, prCall, 5,
      'g1-pr-posix-bslash-up',
      "rel.split(pathImpl.sep)[0] === '..'", "rel.split(/[\\\\/]/)[0] === '..'"],
  ]) {
    let copyModule = null;
    try {
      const hookCopy = path.join(pgEngineCopy(tmpRoot, id, ['pretooluse-mutation-guard.js', 'aiwf-lib.js']), 'pretooluse-mutation-guard.js');
      pgPatch(hookCopy, from, to);
      copyModule = require(hookCopy);
    } catch (e) { check(`[${id}] control could be applied: ${label}`, false, String(e.message)); }
    if (copyModule) {
      const row = rows.find((x) => x[0] === target);
      const got = call(copyModule, row);
      check(`[${id}] sabotage detected: ${label} -> ${target} turns red`, got !== row[col],
        got === row[col] ? 'still PASS - the check is vacuous' : `FAIL as required (got ${got})`);
    }
  }
}

// ---------------------------------------------------------------------------
// SECTION 2 - Gate 2: the dispatch gate in its factory mode (a project with no config)
// ---------------------------------------------------------------------------
function sectionGate2(tmpRoot) {
  section('GATE 2 - in its factory mode, every Writer dispatch raises a native Yes/No dialog');
  // The project dir here carries NO aiwf.config.json, so this whole section is the FACTORY posture
  // ("always"). The configured modes - and the fact that only an exact "off-plan" leaves this one -
  // are the next section's subject.
  const root = path.join(tmpRoot, 'g2');
  fs.mkdirSync(root, { recursive: true });
  const envelope = (toolInput, extra) => Object.assign({
    session_id: '9a1c1a44-0000-4000-8000-000000000000',
    permission_mode: 'default', hook_event_name: 'PreToolUse', tool_name: 'Agent',
    tool_input: toolInput, tool_use_id: 'toolu_02selfcheckAgentDispatch',
  }, extra || {});
  const D = (payload) => runHook(GATE2, payload, root);
  // "Passthrough" is asserted STRICTLY as "no decision JSON emitted at all" - that is literally
  // what "the operator sees nothing" means for a PreToolUse hook. "not a deny" would be satisfied
  // by an ask and would hide a gate that fires on every subagent.
  const silent = (r) => r.decision === 'allow(passthrough)' && r.exit === 0;
  const ask = (r) => r.decision === 'ask' && r.exit === 0;

  const writerDispatch = envelope({
    description: 'Implement ticket ABC-001', prompt: 'Ticket: ABC-001\n\nImplement the thing.',
    subagent_type: 'writer', model: 'opus', run_in_background: false,
  });
  {
    const r = D(writerDispatch);
    check('Agent dispatch, subagent_type "writer" -> ASK with an actionable reason',
      ask(r) && r.reason.includes('Writer dispatch'), r.reason.slice(0, 70));
  }
  check('Agent dispatch, subagent_type "reviewer" -> silent passthrough',
    silent(D(envelope({ description: 'review', prompt: 'x', subagent_type: 'reviewer' }))));
  check('Agent dispatch, subagent_type "qa" -> silent passthrough',
    silent(D(envelope({ description: 'qa', prompt: 'x', subagent_type: 'qa' }))));
  check('Agent dispatch, subagent_type "Explore" -> silent passthrough',
    silent(D(envelope({ description: 'scan', prompt: 'x', subagent_type: 'Explore' }))));
  check('Agent dispatch, subagent_type "Writer" (wrong case) -> silent passthrough',
    silent(D(envelope({ description: 'x', prompt: 'x', subagent_type: 'Writer' }))));
  check('Agent dispatch, subagent_type missing -> silent passthrough',
    silent(D(envelope({ description: 'x', prompt: 'x' }))));
  check('Agent dispatch, tool_input not an object -> ASK (fail-to-ask)', ask(D(envelope('nope'))));
  check('non-Agent tool_name (Bash) -> silent passthrough (the gate judges dispatches only)',
    silent(D({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'ls' } })));
  check('non-object payload -> ASK, NOT deny (the deliberate asymmetry with Gate 1)',
    ask(D('[]')) && D('[]').decision !== 'deny');
  {
    const r = D('');
    check('empty stdin -> ASK via the fail-to-ask wrapper (NOT deny)',
      ask(r) && r.reason.includes('fail-to-ask'), r.reason.slice(0, 60));
  }
}

// ---------------------------------------------------------------------------
// SECTION 2b - Gate 2's per-project MODE (enforcement.dispatchGate)
// ---------------------------------------------------------------------------
// The mode is read from the PROJECT's aiwf.config.json, so every case here builds a project dir and
// varies the config and the plans directory. Two directions are under test at once:
//   - the SAFE one, exactly as in the Gate 3 toggle: anything that is not the literal string
//     "off-plan" - no config, a corrupt one, a missing key, the wrong case - leaves the gate asking
//     on every Writer dispatch. A broken config costs clicks, never silence.
//   - the OFF-PLAN one: the single silent path is "the brief names a ticket that really is in an
//     active PLAN". Every other outcome - no ticket line, a ref in no plan, a near-miss ref, an
//     unreadable plans directory - is an ask, and nothing here ever denies.
// Every check has a flipping counterpart in the same fixture family (a pair that differs by one
// fact), so no path passes by being unreachable.
function sectionGate2Mode(tmpRoot) {
  section('GATE 2 MODE - enforcement.dispatchGate: off-plan is silent ONLY on a ticket in an active PLAN');
  let n = 0;
  // `configRaw === null` writes no config file; `plans === null` builds no plans directory at all.
  // A `plans` entry is { dir: 'a/b/c', files: { 'PLAN_X.md': <text> | null } }, where a null text
  // makes that name a DIRECTORY instead of a file. A folder plan is two entries: `active/<ABBR>`
  // with its index, and `active/<ABBR>/tickets` with its ticket files.
  const mkProject = (name, configRaw, plans) => {
    const root = path.join(tmpRoot, `g2m-${name}-${n += 1}`);
    fs.mkdirSync(path.join(root, '.claude', 'aiwf-native'), { recursive: true });
    if (configRaw !== null) fs.writeFileSync(path.join(root, '.claude', 'aiwf-native', 'aiwf.config.json'), configRaw);
    for (const p of (plans || [])) {
      const dir = path.join(root, ...p.dir.split('/'));
      fs.mkdirSync(dir, { recursive: true });
      for (const [file, text] of Object.entries(p.files || {})) {
        if (text === null) fs.mkdirSync(path.join(dir, file), { recursive: true }); // a DIRECTORY named PLAN_*.md
        else fs.writeFileSync(path.join(dir, file), text);
      }
    }
    return root;
  };
  const cfg = (enforcement, paths) => JSON.stringify(Object.assign(
    { project: { name: 'Mode' }, enforcement }, paths === undefined ? {} : { paths }));
  const mode = (m) => ({ routeWriteGuard: true, dispatchGate: m });
  const DEFAULT_PLANS = 'docs/backlogs/active';
  const planWith = (ref) => `# PLAN DEMO\n\n## ${ref} - the ticket this plan carries\n\nBody.\n`;
  const onPlan = (dir) => [{ dir, files: { 'PLAN_DEMO.md': planWith('DEMO-1') } }];

  const D = (root, prompt, subagentType) => runHook(GATE2, {
    session_id: '9a1c1a44-0000-4000-8000-000000000000', permission_mode: 'default',
    hook_event_name: 'PreToolUse', tool_name: 'Agent',
    tool_input: { description: 'Implement a ticket', prompt, subagent_type: subagentType || 'writer', model: 'opus' },
    tool_use_id: 'toolu_02selfcheckDispatchMode',
  }, root);
  const silent = (r) => r.decision === 'allow(passthrough)' && r.exit === 0;
  const ask = (r) => r.decision === 'ask' && r.exit === 0;
  const TICKET = 'Ticket: DEMO-1\n\nImplement the thing.';

  // --- the one silent path, and the four asks that surround it --------------------------------
  const offPlan = mkProject('offplan', cfg(mode('off-plan')), onPlan(DEFAULT_PLANS));
  check('off-plan + the ref IS in an active PLAN -> SILENT passthrough (the common path)',
    silent(D(offPlan, TICKET)));
  {
    const r = D(offPlan, 'Ticket: DEMO-2\n\nImplement the thing.');
    check('off-plan + a ref in NO active PLAN -> ASK naming the ref and the directory searched',
      ask(r) && r.reason.includes('DEMO-2') && r.reason.includes('PLAN_*.md') && r.reason.includes('<ABBR>/ plan folders'),
      r.reason.slice(0, 120));
  }
  {
    const r = D(offPlan, 'Implement the thing. No ticket line anywhere.');
    check('off-plan + no "Ticket: <REF>" line at all -> ASK', ask(r) && r.reason.includes('no ticket'), r.reason.slice(0, 70));
  }
  check('off-plan + the ref only inside a PROSE line -> ASK (the marker must be a line of its own)',
    ask(D(offPlan, 'This one relates to Ticket: DEMO-1 as mentioned above.')));
  check('off-plan + a NON-WRITER subagent -> silent, whatever its prompt says (the gate judges the Writer only)',
    silent(D(offPlan, 'Ticket: DEMO-2', 'reviewer')));

  // WHOLE-IDENTIFIER match, not substring and not `\b`: each fixture below holds ONE ref that a
  // weaker matcher would let clear another. `-` is not a regex word character, so `\bDEMO-1\b` finds
  // a boundary inside "DEMO-1-EXTRA" and after the "-" of "X-DEMO-1"; the last pair is the mirror
  // case, a ref that itself ends in a dash. Every one of them is a PAIR - the same plan, the ref
  // that must clear it and the ref that must not - so neither half can pass by being unreachable.
  const onePlan = (name, ref) => mkProject(name, cfg(mode('off-plan')), [{ dir: DEFAULT_PLANS, files: { 'PLAN_DEMO.md': planWith(ref) } }]);
  const brief = (ref) => `Ticket: ${ref}\n\nImplement the thing.`;

  const nearMiss = onePlan('nearmiss', 'DEMO-10');
  check('off-plan + brief says DEMO-1 while the plan holds only DEMO-10 -> ASK (longer NUMERIC tail)',
    ask(D(nearMiss, TICKET)));
  check('off-plan + that same plan and a brief that says DEMO-10 -> silent (the control for the line above)',
    silent(D(nearMiss, brief('DEMO-10'))));

  const suffixDash = onePlan('suffixdash', 'DEMO-1-EXTRA');
  check('off-plan + brief says DEMO-1 while the plan holds only DEMO-1-EXTRA -> ASK (a dashed SUFFIX is not a boundary)',
    ask(D(suffixDash, TICKET)));
  check('off-plan + that same plan and a brief that says DEMO-1-EXTRA -> silent (the control)',
    silent(D(suffixDash, brief('DEMO-1-EXTRA'))));

  const prefixDash = onePlan('prefixdash', 'X-DEMO-1');
  check('off-plan + brief says DEMO-1 while the plan holds only X-DEMO-1 -> ASK (a dashed PREFIX is not a boundary)',
    ask(D(prefixDash, TICKET)));
  check('off-plan + that same plan and a brief that says X-DEMO-1 -> silent (the control)',
    silent(D(prefixDash, brief('X-DEMO-1'))));

  // The ref grammar admits a trailing dash, so the boundary has to work on that side too.
  check('off-plan + the ref ABC- present EXACTLY in the plan -> silent (a trailing dash still matches itself)',
    silent(D(onePlan('trailingdash', 'ABC-'), brief('ABC-'))));
  check('off-plan + the ref ABC- while the plan holds only ABC-X -> ASK (the control: the dash is not the end of the identifier)',
    ask(D(onePlan('trailingdashx', 'ABC-X'), brief('ABC-'))));

  {
    const noDir = mkProject('noplansdir', cfg(mode('off-plan')), null);
    const r = D(noDir, TICKET);
    check('off-plan + the active PLAN directory does not exist -> ASK naming it (never a silent clear)',
      ask(r) && r.reason.includes('missing or unreadable'), r.reason.slice(0, 70));
  }

  // --- paths.plansDir is really READ ----------------------------------------------------------
  const CUSTOM = 'docs/plans/active';
  const custom = mkProject('custom', cfg(mode('off-plan'), { plansDir: 'docs/plans' }), onPlan(CUSTOM));
  check('off-plan + a custom paths.plansDir, plan in THAT directory -> silent (the configured path is used)',
    silent(D(custom, TICKET)));
  const customWrongPlace = mkProject('custom-wrongplace', cfg(mode('off-plan'), { plansDir: 'docs/plans' }), onPlan(DEFAULT_PLANS));
  check('off-plan + a custom paths.plansDir while the plan sits in the DEFAULT one -> ASK (the control: the value is not ignored)',
    ask(D(customWrongPlace, TICKET)));
  const noPlansKey = mkProject('noplanskey', cfg(mode('off-plan'), { scratchDir: '.aiwf' }), onPlan(DEFAULT_PLANS));
  check('off-plan + paths block WITHOUT plansDir -> the schema default docs/backlogs is used (silent)',
    silent(D(noPlansKey, TICKET)));
  const emptyPlansKey = mkProject('emptyplanskey', cfg(mode('off-plan'), { plansDir: '   ' }), onPlan(DEFAULT_PLANS));
  check('off-plan + a blank plansDir value -> the schema default, not an empty path (silent)',
    silent(D(emptyPlansKey, TICKET)));

  // --- one unusable PLAN entry must not decide for the others ---------------------------------
  {
    // A DIRECTORY named PLAN_*.md is the deterministic, cross-platform form of "an entry that is not
    // a readable plan". Alphabetically FIRST, so the skip really happens before the match.
    const withDir = mkProject('plandir', cfg(mode('off-plan')),
      [{ dir: DEFAULT_PLANS, files: { 'PLAN_AAA.md': null, 'PLAN_ZZZ.md': planWith('DEMO-1') } }]);
    check('off-plan + a DIRECTORY named PLAN_*.md next to a real plan -> skipped, the real plan still matches (silent)',
      silent(D(withDir, TICKET)));
    const onlyDir = mkProject('plandir-only', cfg(mode('off-plan')), [{ dir: DEFAULT_PLANS, files: { 'PLAN_AAA.md': null } }]);
    check('off-plan + that directory ALONE -> ASK (the control: it never counts as a plan that cleared the ref)',
      ask(D(onlyDir, TICKET)));
  }
  {
    // The per-file read failure, exercised only where the platform can really produce one. chmod is
    // advisory on Windows (it toggles the read-only attribute, which does not stop a read), so the
    // condition is PROVEN here rather than assumed - and when it cannot be produced, this is a NOTE,
    // never a pass.
    const withBad = mkProject('planunreadable', cfg(mode('off-plan')),
      [{ dir: DEFAULT_PLANS, files: { 'PLAN_AAA.md': planWith('DEMO-1'), 'PLAN_ZZZ.md': planWith('DEMO-1') } }]);
    const onlyBad = mkProject('planunreadable-only', cfg(mode('off-plan')),
      [{ dir: DEFAULT_PLANS, files: { 'PLAN_AAA.md': planWith('DEMO-1') } }]);
    const bad = [path.join(withBad, ...DEFAULT_PLANS.split('/'), 'PLAN_AAA.md'),
      path.join(onlyBad, ...DEFAULT_PLANS.split('/'), 'PLAN_AAA.md')];
    let reallyUnreadable = true;
    for (const f of bad) {
      try { fs.chmodSync(f, 0o000); fs.readFileSync(f, 'utf8'); reallyUnreadable = false; } catch (e) { /* unreadable, as wanted */ }
    }
    if (!reallyUnreadable) {
      note('an UNREADABLE PLAN file is skipped while the others still decide',
        'this platform cannot make a file unreadable to its own owner (chmod is advisory here), so the read-failure branch was not exercised; the PLAN_*.md-is-a-directory pair above covers the unusable-entry branch that IS reproducible everywhere');
    } else {
      check('off-plan + an UNREADABLE plan next to a readable one that names the ref -> silent (the bad file is skipped)',
        silent(D(withBad, TICKET)));
      check('off-plan + the unreadable plan ALONE -> ASK (the control: an unreadable plan never clears a ref)',
        ask(D(onlyBad, TICKET)));
    }
    for (const f of bad) { try { fs.chmodSync(f, 0o600); } catch (e) { /* best-effort, for the cleanup */ } }
  }

  // --- a plan FOLDER (active/<ABBR>/) is found as well as a monolith file ------------------------
  // The folder shape is an index `<ABBR>/PLAN_<ABBR>.md` plus ticket files `<ABBR>/tickets/<ABBR>-NNN.md`,
  // read through the predicate the gate shares with setup and this self-check (aiwf-lib.js). Every
  // case is a pair with the one beside it: the same shape, one fact changed.
  const FOLDER = `${DEFAULT_PLANS}/DEMO`;
  const folderPlan = mkProject('folderplan', cfg(mode('off-plan')), [
    { dir: FOLDER, files: { 'PLAN_DEMO.md': planWith('DEMO-007') } },
    { dir: `${FOLDER}/tickets`, files: { 'DEMO-007.md': '# DEMO-007 - the ticket file\n' } },
  ]);
  check('off-plan + the ref in a FOLDER plan (active/DEMO/PLAN_DEMO.md + tickets/DEMO-007.md) -> SILENT',
    silent(D(folderPlan, brief('DEMO-007'))));
  {
    const r = D(folderPlan, brief('DEMO-008'));
    check('off-plan + that folder plan and a ref it does not carry -> ASK, the reason naming BOTH plan shapes (the control)',
      ask(r) && r.reason.includes('DEMO-008') && r.reason.includes('PLAN_*.md') && r.reason.includes('<ABBR>/ plan folders'),
      r.reason.slice(0, 120));
  }
  const ticketOnly = mkProject('folder-ticketonly', cfg(mode('off-plan')),
    [{ dir: `${FOLDER}/tickets`, files: { 'DEMO-007.md': '# DEMO-007 - a ticket file whose index is absent\n' } }]);
  check('off-plan + the ref ONLY in active/DEMO/tickets/DEMO-007.md, no index -> SILENT (the third candidate; a missing index is the plan-ref section\'s finding, not the lookup\'s)',
    silent(D(ticketOnly, brief('DEMO-007'))));
  const ticketOffGrammar = mkProject('folder-ticket-offgrammar', cfg(mode('off-plan')),
    [{ dir: `${FOLDER}/tickets`, files: { 'DEMO-7.md': '# DEMO-7 - a ticket file outside the <ABBR>-NNN grammar\n' } }]);
  check('off-plan + the same shape with tickets/DEMO-7.md (not <ABBR>-NNN) -> ASK (the control: a ticket file outside the grammar is read neither by the targeted path nor by the scan)',
    ask(D(ticketOffGrammar, brief('DEMO-7'))));
  const folderOffGrammar = mkProject('folder-offgrammar', cfg(mode('off-plan')), [
    { dir: `${DEFAULT_PLANS}/DEMO1`, files: { 'PLAN_DEMO1.md': planWith('DEMO1-007') } },
    { dir: `${DEFAULT_PLANS}/DEMO1/tickets`, files: { 'DEMO1-007.md': '# DEMO1-007 - x\n' } },
  ]);
  check('off-plan + a directory whose name is outside the ABBR grammar (DEMO1/) -> ASK (not a plan folder, so never read)',
    ask(D(folderOffGrammar, brief('DEMO1-007'))));
  {
    const bare = mkProject('folder-bare', cfg(mode('off-plan')), [
      { dir: FOLDER, files: { 'DECISIONS.md': '- D-01 names DEMO-007 in passing.\n' } },
      { dir: `${FOLDER}/records`, files: { 'DEMO-007.md': '# DEMO-007 - a completion record\n' } },
    ]);
    const r = D(bare, brief('DEMO-007'));
    check('off-plan + a folder with NO index and NO ticket file (the ref only in DECISIONS.md and records/) -> ASK naming both shapes',
      ask(r) && r.reason.includes('DEMO-007') && r.reason.includes('PLAN_*.md') && r.reason.includes('<ABBR>/ plan folders'),
      r.reason.slice(0, 120));
  }
  {
    // The folder-level twin of the unreadable-directory ask: a plan folder that cannot be listed
    // asks exactly as an unreadable active/ does - even when the ref is found in a monolith beside
    // it, because the targeted hit's probe lists the same set the scan would. Exercised only where
    // the platform really refuses the listing (chmod is advisory on Windows); otherwise a NOTE.
    const locked = mkProject('folder-unlistable', cfg(mode('off-plan')), [
      { dir: DEFAULT_PLANS, files: { 'PLAN_DEMO.md': planWith('DEMO-1') } },
      { dir: `${DEFAULT_PLANS}/ZZ`, files: { 'PLAN_ZZ.md': '# PLAN ZZ\n' } },
    ]);
    check('off-plan + the ref in PLAN_DEMO.md beside a LISTABLE plan folder -> silent (the control for the unlistable case)',
      silent(D(locked, TICKET)));
    const folder = path.join(locked, ...DEFAULT_PLANS.split('/'), 'ZZ');
    let unlistable = false;
    try { fs.chmodSync(folder, 0o000); } catch (e) { /* the platform refused the chmod itself */ }
    try { fs.readdirSync(folder); } catch (e) { unlistable = true; }
    if (!unlistable) {
      note('a plan FOLDER that cannot be listed -> ASK (dirError), never a silent clear',
        'this platform cannot make a directory unlistable to its own owner (chmod is advisory here), so the folder-level dirError branch was not exercised; the top-level ENOENT case above reaches the same ask end to end');
    } else {
      const r = D(locked, TICKET);
      check('off-plan + the same ref while that plan folder CANNOT be listed -> ASK (a lookup that could not look is not a yes)',
        ask(r) && r.reason.includes('missing or unreadable'), r.reason.slice(0, 120));
    }
    try { fs.chmodSync(folder, 0o700); } catch (e) { /* best-effort, for the cleanup */ }
  }

  // --- every non-"off-plan" state is the ALWAYS mode -------------------------------------------
  // Each of these carries a plan that DOES hold the ref, so the only reason they ask is the mode
  // itself - the pair with the first check of this section is what proves that.
  const always = mkProject('always', cfg(mode('always')), onPlan(DEFAULT_PLANS));
  check('mode "always" + the ref IS in an active PLAN -> ASK anyway (the factory posture)', ask(D(always, TICKET)));
  check('NO config file + the ref IS in an active PLAN -> ASK (a project with no config layer is "always")',
    ask(D(mkProject('noconfig', null, onPlan(DEFAULT_PLANS)), TICKET)));
  check('CORRUPT config -> ASK (a broken config is not a way to make a gate quieter)',
    ask(D(mkProject('corrupt', '{ not json ', onPlan(DEFAULT_PLANS)), TICKET)));
  check('config is a JSON array -> ASK (not a plain object = factory posture)',
    ask(D(mkProject('array', '[]', onPlan(DEFAULT_PLANS)), TICKET)));
  check('config without an enforcement block -> ASK (missing key = "always")',
    ask(D(mkProject('nokey', JSON.stringify({ project: { name: 'Mode' } }), onPlan(DEFAULT_PLANS)), TICKET)));
  check('dispatchGate "OFF-PLAN" (wrong case) -> ASK (exact string match, no case folding)',
    ask(D(mkProject('wrongcase', cfg(mode('OFF-PLAN')), onPlan(DEFAULT_PLANS)), TICKET)));
  check('dispatchGate "off-plan " (trailing space) -> ASK (no trimming of the mode value)',
    ask(D(mkProject('spaced', cfg(mode('off-plan ')), onPlan(DEFAULT_PLANS)), TICKET)));
  check('dispatchGate true (a boolean) -> ASK (no coercion)',
    ask(D(mkProject('boolmode', cfg(mode(true)), onPlan(DEFAULT_PLANS)), TICKET)));
  check('dispatchGate null -> ASK (only the exact string "off-plan" leaves the always mode)',
    ask(D(mkProject('nullmode', cfg(mode(null)), onPlan(DEFAULT_PLANS)), TICKET)));

  // --- the fail direction is unchanged in off-plan mode ----------------------------------------
  {
    const r = runHook(GATE2, '', offPlan);
    check('off-plan + empty stdin -> ASK via the fail-to-ask wrapper (NEVER deny, even with a mode configured)',
      ask(r) && r.reason.includes('fail-to-ask') && r.decision !== 'deny', r.reason.slice(0, 60));
  }
  check('off-plan + a non-object payload -> ASK, not deny', ask(runHook(GATE2, '[]', offPlan)));
}

// ---------------------------------------------------------------------------
// SECTION 2b2 - one prefix per plan: the ref is a LOOKUP, not a description
// ---------------------------------------------------------------------------
// The convention (the plan stage file, plan.md § Durable development history): a plan file is
// `PLAN_<ABBR>.md` and every ticket in it is `<ABBR>-<NNN>`. Two things are asserted here, and they
// are the two halves of what the convention is worth:
//   1. Gate 2 really uses it as an ADDRESS - `AB-001` is read out of `PLAN_AB.md` directly, with no
//      other plan content-read - while a plan named before the convention is still found by the
//      fallback scan. The lookup helper is required from the gate itself, so this reads the
//      production path rather than a copy of its logic. What the helper DOES still do on a targeted
//      hit is enumerate the plan set's NAMES - the same listing the scan makes, plan folders
//      included - and discard them, so that a directory it cannot read asks exactly as it did before
//      the targeted path existed;
//   2. a plan that ALREADY has the `PLAN_<ABBR>.md` shape carries no ticket heading with a foreign
//      prefix. Deliberately not retroactive: a file whose name does not match the shape (a legacy
//      `PLAN_TOPIC_NAME.md`, or a one-letter `PLAN_A.md` - the grammar is 2-8 uppercase letters) is
//      outside the assertion by construction, and is REPORTED as excluded rather than silently
//      dropped. The check says how many files and headings it really examined so an empty run cannot
//      read as a green one, and an APPLICABLE plan it could not read is a finding, not a skip: a
//      mixed directory must not pass while the one file that mattered went unchecked.
//   A plan may also be a FOLDER, `active/<ABBR>/` (index `PLAN_<ABBR>.md`, `tickets/<ABBR>-NNN.md`):
//   a directory whose name matches the ABBR grammar is applicable - its index must exist, the index's
//   ticket headings and every ticket file name carry the folder's own ABBR. A directory whose name is
//   outside the grammar is not a plan folder and stays ignored, exactly as Gate 2 ignores it.
// The plan-shape grammar is NOT restated here: it is required from the payload's aiwf-lib.js, the
// same definitions Gate 2 and setup read (PLAN_FILE_RE, PLAN_ABBR_RE, PLAN_TICKET_FILE_RE). The
// grammar is the doctrine's own (plan.md, "one prefix per plan": 2-8 uppercase
// letters, and a three-digit number) - prose and pattern have to say the same thing, or one of them
// is decoration.
const AIWF_LIB = path.join(PLUGIN_ROOT, 'scripts', 'engine', 'aiwf-lib.js');
// A ticket heading: any heading level from ## to ####, then `<PREFIX>-<NNN>` as the FIRST token.
// `\S+` before the number so a prefix that itself contains a dash is read whole (`X-DEMO-001` is a
// heading whose prefix is `X-DEMO`, not `X`), and `(?!\d)` so a four-digit tail is not a three-digit
// ref. Anything after the number - a second name in parentheses, a route tag, a title - is free.
const TICKET_HEADING_RE = /^#{2,4} +(\S+)-(\d{3})(?!\d)/;

// Pure, and returns COUNTS next to the findings: "zero findings" is only a pass when something was
// actually read, and the caller prints both. FAILS CLOSED on an applicable plan it cannot read - an
// entry whose NAME says the rule binds it but whose content never reached the matcher is reported,
// because "no mismatch found" in a file nobody could open is not a statement about that file.
function planRefNamingFindings(activeDir, lib) {
  const out = { files: 0, headings: 0, folders: 0, ticketFiles: 0, findings: [], skipped: [], unreadable: [], dirError: null };
  const byName = (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  // One plan file's ticket headings against its abbreviation; `label` is the name findings carry.
  const judgeIndex = (label, isFile, file, abbr) => {
    if (!isFile) {
      out.unreadable.push(label);
      out.findings.push(`${label}: applicable by name but is not a regular file, so its ticket headings were never checked`);
      return;
    }
    const text = readText(file);
    if (text === null) {
      out.unreadable.push(label);
      out.findings.push(`${label}: applicable by name but could not be read, so its ticket headings were never checked`);
      return;
    }
    out.files += 1;
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      const h = TICKET_HEADING_RE.exec(lines[i]);
      if (!h) continue;
      out.headings += 1;
      if (h[1] !== abbr) out.findings.push(`${label}:${i + 1} ticket "${h[1]}-${h[2]}" in a plan whose abbreviation is ${abbr}`);
    }
  };
  const list = (dir) => {
    try { return fs.readdirSync(dir, { withFileTypes: true }).sort(byName); } catch (e) { return null; }
  };
  let entries;
  try {
    entries = fs.readdirSync(activeDir, { withFileTypes: true });
  } catch (e) {
    out.dirError = e && e.message ? e.message : String(e);
    return out;
  }
  for (const entry of entries.slice().sort(byName)) {
    // A FOLDER plan: a directory whose name is an ABBR. Any other directory that is not PLAN_*.md by
    // name is not a plan folder and is ignored, as Gate 2 ignores it.
    if (entry.isDirectory() && lib.PLAN_ABBR_RE.test(entry.name)) {
      const abbr = entry.name;
      const folder = path.join(activeDir, abbr);
      const index = `PLAN_${abbr}.md`;
      out.folders += 1;
      const inner = list(folder);
      if (inner === null) {
        out.unreadable.push(`${abbr}/`);
        out.findings.push(`${abbr}/: a plan folder by name that could not be listed, so its index and ticket files were never checked`);
        continue;
      }
      const idx = inner.find((e) => e.name === index);
      if (!idx) out.findings.push(`${abbr}/: a plan folder with no ${index} index`);
      else judgeIndex(`${abbr}/${index}`, idx.isFile(), path.join(folder, index), abbr);
      const ticketsEntry = inner.find((e) => e.name === 'tickets' && e.isDirectory());
      if (!ticketsEntry) continue;
      const tickets = list(path.join(folder, 'tickets'));
      if (tickets === null) {
        out.unreadable.push(`${abbr}/tickets/`);
        out.findings.push(`${abbr}/tickets/: could not be listed, so its ticket file names were never checked`);
        continue;
      }
      for (const t of tickets) {
        const m = t.isFile() ? lib.PLAN_TICKET_FILE_RE.exec(t.name) : null;
        if (!m) continue; // not a ticket file by name: Gate 2 does not read it either
        out.ticketFiles += 1;
        if (m[1] !== abbr) out.findings.push(`${abbr}/tickets/${t.name}: ticket file "${m[1]}-${m[2]}" in a plan whose abbreviation is ${abbr}`);
      }
      continue;
    }
    if (!lib.PLAN_FILE_RE.test(entry.name)) continue; // not a plan file name at all
    const named = /^PLAN_(.*)\.md$/.exec(entry.name);
    // Outside the grammar -> outside the rule, whatever the entry is. Recorded, never judged.
    if (!named || !lib.PLAN_ABBR_RE.test(named[1])) { out.skipped.push(entry.name); continue; }
    // Applicable by NAME. From here every exit is either a checked file or a finding.
    judgeIndex(entry.name, entry.isFile(), path.join(activeDir, entry.name), named[1]);
  }
  return out;
}

// The aiwf-lib export check every plan-naming reading needs: the library, or null once the check has
// failed. One check, so the full scope counts it once (under ONE PREFIX PER PLAN) and the project
// scope once (under PROJECT PLAN NAMING).
function requirePlanShapeLib() {
  let lib = null;
  try { lib = require(AIWF_LIB); } catch (e) { lib = null; }
  if (!check('aiwf-lib.js exports the ONE plan-shape predicate Gate 2, setup and this section read (no mirrored grammar)',
    lib != null && lib.PLAN_ABBR_RE instanceof RegExp && lib.PLAN_FILE_RE instanceof RegExp
    && lib.PLAN_TICKET_FILE_RE instanceof RegExp && typeof lib.targetedPlanCandidates === 'function'
    && typeof lib.listActivePlanFiles === 'function')) return null;
  return lib;
}

const PROJECT_PLAN_NAMING_TITLE = 'PROJECT PLAN NAMING - the inspected project\'s active plans carry only their own ticket prefix';

// The project scope's form of the reading below: its own title, then the export check, then the reading.
function sectionProjectPlanNaming(projectRoot) {
  section(PROJECT_PLAN_NAMING_TITLE);
  const lib = requirePlanShapeLib();
  if (lib) projectPlanNamingReading(projectRoot, lib);
}

function sectionPlanRefNaming(tmpRoot, projectRoot) {
  section('ONE PREFIX PER PLAN - the ref addresses its plan, and Gate 2 looks it up that way');
  let gate = null;
  try { gate = require(GATE2); } catch (e) { gate = null; }
  if (!check('Gate 2 exports its ticket lookup (so these checks run the REAL helper, not a copy of it)',
    gate != null && typeof gate.lookupTicketRef === 'function')) return;
  const lib = requirePlanShapeLib();
  if (!lib) return;

  let n = 0;
  // A `null` text makes that name a DIRECTORY instead of a file - the portable stand-in for "an
  // entry that bears a plan's name and is not a plan file" (the same device the Gate 2 MODE section
  // uses, because Windows has no cheap symlinks and chmod is advisory here). A name may carry `/`
  // (`AB/tickets/AB-001.md`), which is how a folder plan is written.
  const put = (dir, file, text) => {
    const target = path.join(dir, ...file.split('/'));
    if (text === null) { fs.mkdirSync(target, { recursive: true }); return; }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text, 'utf8');
  };
  const mkDir = (name, files) => {
    const dir = path.join(tmpRoot, `refnaming-${name}-${n += 1}`);
    fs.mkdirSync(dir, { recursive: true });
    for (const [file, text] of Object.entries(files)) put(dir, file, text);
    return dir;
  };
  // The same fixture wrapped in a minimal off-plan PROJECT, so the same state can also be judged by
  // the gate as a subprocess - the decision, not only the helper's return value.
  const mkProject = (name, files) => {
    const root = path.join(tmpRoot, `refnaming-project-${name}-${n += 1}`);
    const activeDir = path.join(root, 'docs', 'backlogs', 'active');
    fs.mkdirSync(path.join(root, '.claude', 'aiwf-native'), { recursive: true });
    fs.mkdirSync(activeDir, { recursive: true });
    fs.writeFileSync(path.join(root, '.claude', 'aiwf-native', 'aiwf.config.json'), JSON.stringify({
      project: { name: 'RefNaming' }, enforcement: { routeWriteGuard: true, dispatchGate: 'off-plan' },
    }), 'utf8');
    for (const [file, text] of Object.entries(files)) put(activeDir, file, text);
    return { root, activeDir };
  };
  const dispatch = (root, ref) => runHook(GATE2, {
    session_id: '9a1c1a44-0000-4000-8000-000000000000', permission_mode: 'default',
    hook_event_name: 'PreToolUse', tool_name: 'Agent',
    tool_input: { description: 'Implement a ticket', prompt: `Ticket: ${ref}\n\nImplement the thing.`, subagent_type: 'writer' },
    tool_use_id: 'toolu_02selfcheckRefNamingDispatch',
  }, root);
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // --- 1. the targeted lookup, and a DECOY that sorts before it -------------------------------
  // The decoy is what makes this non-vacuous: `PLAN_AA.md` carries the string `AB-001` and comes
  // FIRST alphabetically, so a lookup that SCANNED the directory would have content-read it and said
  // so. (`PLAN_ZZ.md` carries the ref too, from the other side of the sort order.)
  const DECOY = '# PLAN AA\n\n## AA-001 - a ticket that MENTIONS AB-001 in its body\n\nBody.\n';
  const targeted = mkDir('targeted', {
    'PLAN_AA.md': DECOY,
    'PLAN_AB.md': '# PLAN AB\n\n## AB-001 - the ticket this plan carries\n\nBody.\n',
    'PLAN_ZZ.md': '# PLAN ZZ\n\n## ZZ-001 - this one also names AB-001 in its body\n\nBody.\n',
  });
  {
    const r = gate.lookupTicketRef(targeted, 'AB-001');
    check('AB-001 is found in PLAN_AB.md and NO other plan was content-read (the targeted path)',
      r.found === true && eq(r.filesRead, ['PLAN_AB.md']) && r.dirError === null,
      `found=${r.found} read=${JSON.stringify(r.filesRead)} dirError=${r.dirError === null ? 'null' : String(r.dirError.message)}`);
  }
  {
    // The control for the line above: same directory, the targeted name removed from the equation by
    // asking for a ref whose `PLAN_AA.md` really is the first file a SCAN would read. If the helper
    // were scanning all along, the previous check would have produced this file list.
    const scanOnly = mkDir('scan-decoy', { 'PLAN_AA.md': DECOY, 'PLAN_ZZ.md': '# PLAN ZZ\n\n## ZZ-001 - x\n\nBody.\n' });
    const r = gate.lookupTicketRef(scanOnly, 'AB-001');
    check('the control: with no PLAN_AB.md, the same ref is found by the SCAN - and PLAN_AA.md is what it reads first',
      r.found === true && r.filesRead[0] === 'PLAN_AA.md', `found=${r.found} read=${JSON.stringify(r.filesRead)}`);
  }
  {
    const r = gate.lookupTicketRef(targeted, 'NODASH');
    check('a ref with no "-" has no targeted candidate at all -> the full scan, every plan read',
      r.found === false && eq(r.filesRead, ['PLAN_AA.md', 'PLAN_AB.md', 'PLAN_ZZ.md']),
      `found=${r.found} read=${JSON.stringify(r.filesRead)}`);
  }
  // The parity probe's FAILING branch needs a directory that opens a named file but refuses to be
  // enumerated - a traverse-without-list ACL. It cannot be produced portably from here (the same
  // limit the unreadable-PLAN pair in the Gate 2 MODE section runs into), so it is stated rather
  // than claimed. Its SUCCESS branch is covered: the assertion above requires dirError === null,
  // which is only true because the probe really ran and really succeeded.
  note('the targeted hit\'s directory probe FAILING (a plans directory that cannot be enumerated)',
    'producing a directory that permits opening a named file while denying enumeration needs an ACL this run cannot set portably; the ENOENT case reaches the same ask through the fallback, and the Gate 2 MODE section asserts it end to end');

  // --- 1b. the targeted NAME still has to be a regular file ------------------------------------
  // The scan clears a ref only out of an entry whose `Dirent.isFile()` is true, so the targeted path
  // applies the same test (`lstat().isFile()`) before it reads. Without it, a directory - or a
  // symlink, where Dirent and lstat agree and `stat` does not - bearing the name would clear a ref
  // the pure-scan version skipped, which is a SILENT pass where the old gate asked. The pair below
  // is the regression guard, decided on the helper AND on the gate as a subprocess.
  {
    const p = mkProject('targeted-not-a-file', { 'PLAN_AB.md': null });
    const r = gate.lookupTicketRef(p.activeDir, 'AB-001');
    check('a DIRECTORY named PLAN_AB.md does NOT clear AB-001 (the targeted path applies the scan\'s own isFile test)',
      r.found === false && eq(r.filesRead, []) && r.dirError === null,
      `found=${r.found} read=${JSON.stringify(r.filesRead)}`);
    const hook = dispatch(p.root, 'AB-001');
    check('and the gate ASKS on it, exactly as the pure-scan version did',
      hook.decision === 'ask' && hook.exit === 0 && hook.reason.includes('AB-001'), `${hook.decision} - ${hook.reason.slice(0, 60)}`);
  }
  {
    const p = mkProject('targeted-not-a-file-scan', {
      'PLAN_AB.md': null,
      'PLAN_ZZ.md': '# PLAN ZZ\n\n## ZZ-001 - a real plan that also carries AB-001\n\nAB-001 lives here.\n',
    });
    const r = gate.lookupTicketRef(p.activeDir, 'AB-001');
    check('the control: with PLAN_AB.md a directory and the ref really in PLAN_ZZ.md, the SCAN finds it there',
      r.found === true && eq(r.filesRead, ['PLAN_ZZ.md']), `found=${r.found} read=${JSON.stringify(r.filesRead)}`);
    check('and that dispatch is SILENT (the ineligible entry blocks nothing either)',
      dispatch(p.root, 'AB-001').decision === 'allow(passthrough)');
  }

  // --- 1c. the FOLDER shape: three targeted candidates in order, and a scan one level deep -----
  // The candidates are `PLAN_<ABBR>.md`, `<ABBR>/PLAN_<ABBR>.md`, `<ABBR>/tickets/<REF>.md`
  // (aiwf-lib.js targetedPlanCandidates); the scan descends into `<ABBR>/` directories only, and
  // there reads the index and the `tickets/<ABBR>-NNN.md` files - nothing deeper, nothing else.
  {
    const dir = mkDir('folder-index', {
      'PLAN_AA.md': DECOY,
      'AB/PLAN_AB.md': '# PLAN AB\n\n## AB-001 - the ticket this folder plan carries\n\nBody.\n',
      'AB/tickets/AB-001.md': '# AB-001 - the ticket file\n',
    });
    const r = gate.lookupTicketRef(dir, 'AB-001');
    check('AB-001 is found in the folder index AB/PLAN_AB.md (the second candidate) and nothing else was content-read',
      r.found === true && eq(r.filesRead, ['AB/PLAN_AB.md']) && r.dirError === null,
      `found=${r.found} read=${JSON.stringify(r.filesRead)}`);
  }
  {
    const dir = mkDir('folder-ticket', {
      'PLAN_AA.md': DECOY,
      'AB/PLAN_AB.md': '# PLAN AB\n\nNo ticket heading yet.\n',
      'AB/tickets/AB-001.md': '# AB-001 - the ticket file\n',
    });
    const r = gate.lookupTicketRef(dir, 'AB-001');
    check('an index that does not carry the ref is read, then the third candidate AB/tickets/AB-001.md clears it - and no other plan was read',
      r.found === true && eq(r.filesRead, ['AB/PLAN_AB.md', 'AB/tickets/AB-001.md']) && r.dirError === null,
      `found=${r.found} read=${JSON.stringify(r.filesRead)}`);
  }
  {
    // The folder candidates take the scan's eligibility too: a DIRECTORY bearing the index's or
    // the ticket file's name clears nothing.
    const p = mkProject('folder-not-a-file', { 'AB/PLAN_AB.md': null, 'AB/tickets/AB-001.md': null });
    const r = gate.lookupTicketRef(p.activeDir, 'AB-001');
    check('directories named AB/PLAN_AB.md and AB/tickets/AB-001.md do NOT clear AB-001 (the scan\'s isFile test holds in a folder)',
      r.found === false && eq(r.filesRead, []) && r.dirError === null, `found=${r.found} read=${JSON.stringify(r.filesRead)}`);
    const hook = dispatch(p.root, 'AB-001');
    check('and the gate ASKS on it',
      hook.decision === 'ask' && hook.exit === 0 && hook.reason.includes('AB-001'), `${hook.decision} - ${hook.reason.slice(0, 60)}`);
  }
  {
    const files = {
      'CD/PLAN_CD.md': '# PLAN CD\n\n## CD-001 - a ticket whose body names LEG-007\n\nBody.\n',
      'CD/DECISIONS.md': '- D-01 names ZQ-001.\n',
      'CD/RESEARCH.md': 'ZQ-001 is mentioned here.\n',
      'CD/records/CD-001.md': '# CD-001 record - names ZQ-001\n',
      'CD/tickets/CD-001.md': '# CD-001 - the ticket file\n',
      'CD/tickets/notes.md': 'ZQ-001 in a file outside the ticket grammar.\n',
      'NOTES_X/PLAN_NOTES_X.md': '## ZQ-001 - in a directory outside the ABBR grammar\n',
    };
    const dir = mkDir('folder-scan', files);
    const r = gate.lookupTicketRef(dir, 'LEG-007');
    check('the fallback scan descends into a folder plan: LEG-007 is found in CD/PLAN_CD.md',
      r.found === true && eq(r.filesRead, ['CD/PLAN_CD.md']), `found=${r.found} read=${JSON.stringify(r.filesRead)}`);
    const z = gate.lookupTicketRef(dir, 'ZQ-001');
    check('the control: a ref only in DECISIONS.md, RESEARCH.md, records/, a non-ticket file or a non-ABBR directory is NOT found - only the index and the ticket file were read',
      z.found === false && eq(z.filesRead, ['CD/PLAN_CD.md', 'CD/tickets/CD-001.md']) && z.dirError === null,
      `found=${z.found} read=${JSON.stringify(z.filesRead)}`);
  }

  // --- 2. the fallback: a plan named before the convention is still found ----------------------
  {
    const p = mkProject('legacy-name', {
      'PLAN_LEGACY_NAME.md': '# PLAN LEGACY NAME\n\n## LEG-007 - a ticket in a plan named before the convention\n\nBody.\n',
    });
    const r = gate.lookupTicketRef(p.activeDir, 'LEG-007');
    check('a ref that lives only in a legacy-named PLAN_LEGACY_NAME.md is still found, by the fallback scan',
      r.found === true && eq(r.filesRead, ['PLAN_LEGACY_NAME.md']), `found=${r.found} read=${JSON.stringify(r.filesRead)}`);
    const hook = dispatch(p.root, 'LEG-007');
    check('and the GATE itself is unchanged on that project: off-plan + a legacy plan name -> SILENT passthrough',
      hook.decision === 'allow(passthrough)' && hook.exit === 0, `${hook.decision} ${hook.reason.slice(0, 50)}`);
  }

  // --- 3. the naming assertion, on synthetic fixtures, both legs -------------------------------
  // `PLAN_A.md` is a ONE-letter name: outside the grammar (2-8 letters), therefore outside the rule -
  // and it has to be visibly reported as excluded, or "no findings" would be hiding a file nobody
  // judged behind a pattern nobody printed.
  const CLEAN = {
    'PLAN_AB.md': '# PLAN AB\n\n## AB-001 - the first ticket\n\nBody.\n\n#### AB-002 (SECOND-NAME) - a deeper heading with a second name\n\nBody.\n',
    'PLAN_A.md': '# PLAN A\n\n## QQ-001 - a foreign prefix in a one-letter name the grammar excludes\n\nBody.\n',
    'PLAN_LEGACY_NAME.md': '# PLAN LEGACY NAME\n\n## OTHER-001 - a foreign prefix in a file the rule does not bind\n\nBody.\n',
  };
  {
    const dir = mkDir('naming-clean', CLEAN);
    const f = planRefNamingFindings(dir, lib);
    check('a conforming active/ directory produces NO naming finding - and it really read something',
      f.findings.length === 0 && f.files === 1 && f.headings === 2 && f.dirError === null,
      `${f.files} file(s), ${f.headings} heading(s) checked, ${f.findings.length} finding(s)`);
    check('and the names outside the grammar are excluded BY CONSTRUCTION and REPORTED, not silently dropped',
      eq(f.skipped, ['PLAN_A.md', 'PLAN_LEGACY_NAME.md']), `skipped: ${f.skipped.join(', ') || '(none)'}`);
  }
  {
    const dir = mkDir('naming-sabotaged', Object.assign({}, CLEAN, {
      'PLAN_AB.md': CLEAN['PLAN_AB.md'] + '\n### ZZ-001 - a ticket carrying another plan\'s prefix\n\nBody.\n',
    }));
    const f = planRefNamingFindings(dir, lib);
    check('the control: a foreign prefix inside PLAN_AB.md is reported, naming both the ref and the abbreviation',
      f.findings.length === 1 && f.findings[0].includes('ZZ-001') && f.findings[0].includes('AB'),
      f.findings.length === 1 ? `FAIL as required - ${f.findings[0]}` : `${f.findings.length} finding(s): ${f.findings.join('; ')}`);
  }
  {
    // The second control, on the other failure direction: an APPLICABLE plan that could not be read
    // at all. Silently skipping it would let a mixed directory pass while the one file the rule
    // binds went unchecked - a green that means "I did not look".
    const dir = mkDir('naming-unreadable', Object.assign({}, CLEAN, { 'PLAN_XX.md': null }));
    const f = planRefNamingFindings(dir, lib);
    check('the control: an applicable PLAN_XX.md that is not a regular file is a FINDING, not a skip',
      f.findings.length === 1 && f.findings[0].includes('PLAN_XX.md') && eq(f.unreadable, ['PLAN_XX.md'])
      && !f.skipped.includes('PLAN_XX.md') && f.files === 1,
      f.findings.length === 1 ? `FAIL as required - ${f.findings[0]}` : `${f.findings.length} finding(s): ${f.findings.join('; ')}`);
  }

  // --- 3b. the naming assertion on FOLDER plans, both legs --------------------------------------
  const FOLDER_CLEAN = {
    'AB/PLAN_AB.md': '# PLAN AB\n\n## AB-001 - the first ticket\n\nBody.\n',
    'AB/DECISIONS.md': '- D-01 a decision.\n',
    'AB/RESEARCH.md': '## QQ-001 - a heading in RESEARCH.md, which is not the index\n',
    'AB/tickets/AB-001.md': '# AB-001 - the first ticket file\n',
    'AB/tickets/AB-002.md': '# AB-002 - the second ticket file\n',
    'AB/records/AB-001.md': '# AB-001 - its completion record\n',
    'misc/PLAN_ZZ.md': '## QQ-001 - a foreign prefix in a directory outside the ABBR grammar\n',
  };
  {
    const f = planRefNamingFindings(mkDir('naming-folder-clean', FOLDER_CLEAN), lib);
    check('a valid FOLDER plan produces NO naming finding - and its index and ticket files were really read (a directory outside the ABBR grammar is ignored)',
      f.findings.length === 0 && f.folders === 1 && f.files === 1 && f.headings === 1 && f.ticketFiles === 2 && f.dirError === null,
      `${f.folders} folder(s), ${f.files} index file(s), ${f.headings} heading(s), ${f.ticketFiles} ticket file(s), ${f.findings.length} finding(s): ${f.findings.join('; ')}`);
  }
  {
    const f = planRefNamingFindings(mkDir('naming-folder-noindex', {
      'CD/tickets/CD-001.md': '# CD-001 - a ticket file in a folder with no index\n',
      'CD/DECISIONS.md': '- D-01 a decision.\n',
    }), lib);
    check('the control: a plan folder whose PLAN_<ABBR>.md index is missing is a FINDING',
      f.findings.length === 1 && f.findings[0].includes('CD/') && f.findings[0].includes('PLAN_CD.md'),
      f.findings.length === 1 ? `FAIL as required - ${f.findings[0]}` : `${f.findings.length} finding(s): ${f.findings.join('; ')}`);
  }
  {
    const f = planRefNamingFindings(mkDir('naming-folder-foreign-ticket', Object.assign({}, FOLDER_CLEAN, {
      'AB/tickets/ZZ-001.md': '# ZZ-001 - a ticket file carrying another plan\'s prefix\n',
    })), lib);
    check('the control: a ticket file with a FOREIGN ref in tickets/ is reported, naming both the ref and the abbreviation',
      f.findings.length === 1 && f.findings[0].includes('ZZ-001') && f.findings[0].includes('AB'),
      f.findings.length === 1 ? `FAIL as required - ${f.findings[0]}` : `${f.findings.length} finding(s): ${f.findings.join('; ')}`);
  }
  {
    const f = planRefNamingFindings(mkDir('naming-folder-foreign-heading', Object.assign({}, FOLDER_CLEAN, {
      'AB/PLAN_AB.md': FOLDER_CLEAN['AB/PLAN_AB.md'] + '\n### ZZ-002 - a heading carrying another plan\'s prefix\n',
    })), lib);
    check('the control: a foreign ticket heading inside a folder index is reported like one in a monolith',
      f.findings.length === 1 && f.findings[0].includes('ZZ-002') && f.findings[0].includes('AB/PLAN_AB.md'),
      f.findings.length === 1 ? `FAIL as required - ${f.findings[0]}` : `${f.findings.length} finding(s): ${f.findings.join('; ')}`);
  }

  // --- 4. the same assertion on the project this run was pointed at ----------------------------
  // Printed under a title of its own, in place, because it is the one part of this section that
  // reads the real project - the part the project scope runs too.
  section(PROJECT_PLAN_NAMING_TITLE);
  projectPlanNamingReading(projectRoot, lib);
}

function projectPlanNamingReading(projectRoot, lib) {
  {
    const cfg = readJson(path.join(projectRoot, '.claude', 'aiwf-native', 'aiwf.config.json'));
    const plansDir = (cfg && cfg.paths && typeof cfg.paths.plansDir === 'string' && cfg.paths.plansDir.trim() !== '')
      ? cfg.paths.plansDir.trim() : 'docs/backlogs';
    const activeDir = path.join(projectRoot, ...plansDir.split('/'), 'active');
    const f = planRefNamingFindings(activeDir, lib);
    if (f.dirError !== null) {
      note(`the active PLAN directory ${plansDir}/active could not be read`, f.dirError);
    } else if (f.files === 0 && f.ticketFiles === 0 && f.findings.length === 0) {
      // Nothing the rule binds AND nothing it failed to read: the honest answer is "not exercised".
      note('this project\'s active plans follow the PLAN_<ABBR>.md convention',
        `no file matching PLAN_<ABBR>.md and no <ABBR>/ plan folder in ${plansDir}/active (${f.skipped.length} plan file(s) are outside the grammar), so there was nothing to judge`);
    } else {
      // One PASS condition for both failure directions: a foreign prefix in an applicable plan, and
      // an applicable plan that was never read. A file that mattered and went unchecked cannot hide
      // behind the count of the ones that did.
      check(`this project's active plans carry only their own ticket prefix, and every applicable plan was read (${plansDir}/active)`,
        f.findings.length === 0,
        f.findings.length ? f.findings.slice(0, 4).join('; ')
          : `${f.files} plan file(s), ${f.folders} plan folder(s), ${f.headings} ticket heading(s), ${f.ticketFiles} ticket file(s) checked`);
    }
    if (f.skipped.length) {
      observation('active plan files outside the PLAN_<ABBR>.md grammar are outside the naming assertion',
        `${f.skipped.join(', ')} - named before the convention (2-8 uppercase letters), not renamed, and found by Gate 2's fallback scan`);
    }
  }
}

// ---------------------------------------------------------------------------
// SECTION 2c - Gate 4: ask-class git verbs on BOTH shell tools (matcher `Bash|PowerShell`)
// ---------------------------------------------------------------------------
// Two decisions on one recogniser, and the section is built as PAIRS so neither can pass by being
// unreachable: the same command from two identities (deny vs silent), a bypass form against the
// nearest rule-matched one (ask vs silent), and the same identity on two verbs (deny vs silent).
// One group is the one that would make the gate uninstallable if it were wrong - `git log` from a
// subagent, an ordinary non-git command, a payload with no command at all - because this hook sits
// on EVERY shell call of the session, on either tool; another asserts that everything the HARNESS
// already gates (chained subcommands, stripped wrappers, env prefixes) stays silent, so this gate
// adds a dialog only where none exists.
//
// A THIRD pairing runs the length of the section, because the hook judges each command in its own
// tool's DIALECT: every PowerShell row has a Bash twin, so a divergence is attributable to the
// dialect and to nothing else. The two differ only where the documentation does - PowerShell splits
// on `;`, `|`, `&&` and `||` (so `&` stays the call operator), documents no wrapper or `NAME=value`
// stripping, and matches case-insensitively - and every one of those differences resolves towards
// ASKING, never towards a passthrough.
//
// The cross-check against the ruleset is FORM-exact and BIDIRECTIONAL, because a verb-level one is
// not enough: collapsing rules into a set of verbs makes `Bash(git.exe push:*)` interchangeable with
// `Bash(git push:*)`, so deleting the first leaves `push` still "covered" while the hook goes on
// accepting `git.exe push ...` - an over-permissive predicate with a green suite. So each git rule is
// parsed into the literal invocation PREFIX a command must start with, and both directions are
// asserted: every rule form the hook models must be accepted, and every form the hook accepts must
// be carried by a rule. The `git -C <projectRoot> ...` forms are the one deliberate exception, and
// they are asserted as NOT accepted rather than quietly skipped.
//
// Both directions run PER SHELL TOOL. A permission rule is addressed to a tool, so `Bash(git push:*)`
// and `PowerShell(git push:*)` are two different rules gating two different tools, and a coverage
// check that pooled them would report a tool as covered on the strength of the other tool's rules.
// The mirror BETWEEN the two lists is a separate, bidirectional assertion (askMirrorGaps below).
const SHELL_TOOLS = ['Bash', 'PowerShell'];
const GIT_RULE_FORM = /^(Bash|PowerShell)\((git(?:\.exe)?(?: -C <[^>]*>)? [^\s:]+):\*\)$/;
function gitRuleForms(ruleset, tool = 'Bash') {
  const ask = (ruleset && ruleset.permissions && Array.isArray(ruleset.permissions.ask)) ? ruleset.permissions.ask : [];
  const forms = new Set();
  for (const rule of ask) {
    const m = GIT_RULE_FORM.exec(String(rule));
    if (m && m[1] === tool) forms.add(m[2]);
  }
  return forms;
}
const isDashCForm = (form) => / -C /.test(form);
// `probe` stands in for "whatever the operator typed after the prefix"; the `:*` of a real rule is
// exactly that. The hook's accept-space is finite - {git, git.exe} x its own verb list - so the
// reverse direction can be enumerated rather than sampled.
function formCoverage(ruleset, hook, tool = 'Bash') {
  const forms = gitRuleForms(ruleset, tool);
  const modelled = [...forms].filter((f) => !isDashCForm(f));
  const dashC = [...forms].filter(isDashCForm);
  const accepted = [];
  const unbacked = [];
  for (const exe of ['git', 'git.exe']) {
    for (const verb of hook.GIT_ASK_VERBS) {
      const form = `${exe} ${verb}`;
      if (!hook.shippedRuleMatches(`${form} probe`, tool)) continue;
      accepted.push(form);
      if (!forms.has(form)) unbacked.push(form);
    }
  }
  return {
    forms: [...forms],
    modelled,
    dashC,
    accepted,
    unbacked,                                                                          // accepted, but no rule carries it
    notAccepted: modelled.filter((f) => !hook.shippedRuleMatches(`${f} probe`, tool)), // a rule form the hook refuses
    dashCAccepted: dashC.filter((f) => hook.shippedRuleMatches(`${f} probe`, tool)),   // must stay empty
  };
}

// THE MIRROR INVARIANT, BOTH WAYS, over the WHOLE ask list rather than its git rules alone - the gap
// this closes was never git-specific: `Bash(rm:*)` without its PowerShell twin leaves a recursive
// delete ungated on the other tool just as surely as a missing `PowerShell(git push:*)` does.
//   Both directions are asserted because they fail differently. A missing MIRROR is an unguarded
// tool: the rule exists, and the other shell runs the same command with nothing in the way. An
// ORPHAN - a `PowerShell(<X>)` with no `Bash(<X>)` base - is the quieter defect: it is carried,
// rendered and owned like every other rule, so the list READS as if the command were gated, while
// exactly one of the two tools is. Neither direction can stand in for the other, and neither is
// inferred from a count: two lists of equal length can each miss a different rule.
function askMirrorGaps(ruleset) {
  const ask = (ruleset && ruleset.permissions && Array.isArray(ruleset.permissions.ask)) ? ruleset.permissions.ask : [];
  const bash = ask.filter((r) => String(r).startsWith('Bash('));
  const ps = ask.filter((r) => String(r).startsWith('PowerShell('));
  const bashSet = new Set(bash);
  const psSet = new Set(ps);
  return {
    bash,
    ps,
    missingMirror: bash.filter((r) => !psSet.has(`PowerShell(${String(r).slice('Bash('.length)}`)),
    orphans: ps.filter((r) => !bashSet.has(`Bash(${String(r).slice('PowerShell('.length)}`)),
  };
}

function sectionGate4() {
  section('GATE 4 - ask-class git verbs: denied to a non-writer subagent, asked for in the forms no shipped rule covers');
  const envelope = (identity, command, tool = 'Bash') => Object.assign({
    session_id: '5c3b1f2e-0000-4000-8000-000000000000', permission_mode: 'default',
    hook_event_name: 'PreToolUse', tool_name: tool,
    tool_input: { command, description: 'run a command' },
    tool_use_id: 'toolu_04selfcheckBashGitVerb',
  }, identity);
  // No project directory is passed on purpose: this gate reads the payload and nothing else - no
  // config, no plans, no route state - so a fixture would only hide a dependency if one appeared.
  const B = (identity, command) => runHook(GATE4, envelope(identity, command));
  // The SAME command through the other shell tool. The gate is wired on `Bash|PowerShell` and reads
  // `tool_name` from the payload, so `P` differs from `B` in exactly one field - which is what makes
  // a divergence below attributable to the dialect and to nothing else.
  const P = (identity, command) => runHook(GATE4, envelope(identity, command, 'PowerShell'));
  const silent = (r) => r.decision === 'allow(passthrough)' && r.exit === 0;
  const denied = (r) => r.decision === 'deny' && r.exit === 0;
  const asked = (r) => r.decision === 'ask' && r.exit === 0;
  // D-01: a `git -C` that opens its subcommand is the habit guard's shape (6), denied for every actor
  // BEFORE the git-verb logic - so the rows that pinned a `-C` form as an ASK now pin this deny.
  const dashCDenied = (r) => denied(r) && String(r.reason).includes('[AIWF-G4 habit guard] habit: git -C - ');
  const MAIN = {};                                       // true main session: no identity fields
  const SUB = { agent_id: 'a1', agent_type: 'general-purpose' };
  const WRITER = { agent_id: 'w1', agent_type: 'writer' };
  const ROOT = '/work/demo'; // not a drive-letter path: the payload carries none (see PROVENANCE)

  // --- the DENY branch, with its identity control ---------------------------------------------
  {
    const r = B(SUB, 'git reset --hard');
    check('non-writer subagent + `git reset --hard` -> DENY naming the recognised verb',
      denied(r) && r.reason.includes('"reset"'), r.reason.slice(0, 70));
  }
  check('the SAME command from the true main session -> silent (the control: identity is what decided)',
    silent(B(MAIN, 'git reset --hard')));
  check('the SAME command from the Writer -> silent (the Writer is not a background agent)',
    silent(B(WRITER, 'git reset --hard')));
  check('non-writer subagent + a COMPOUND ask-class command -> DENY (the form does not buy a pass)',
    denied(B({ agent_id: 'a2', agent_type: 'Explore' }, 'echo X && git reset --hard')));
  check('subagent identities are read by PRESENCE: agent_id alone -> DENY',
    denied(B({ agent_id: 'a3' }, 'git commit -m x')));
  check('agent_type explicitly null -> DENY (incomplete identity is not the main session)',
    denied(B({ agent_id: 'a4', agent_type: null }, 'git commit -m x')));
  check('agent_type "Writer" (wrong case) -> DENY (exact match only, as in Gate 1)',
    denied(B({ agent_id: 'a5', agent_type: 'Writer' }, 'git commit -m x')));

  // --- the ASK branch: the forms the shipped rules never spell out -----------------------------
  // The harness is OPERATOR-AWARE and does far more than a naive prefix match by itself: it splits
  // a command on the six shell operators plus newlines and matches rules per SUBCOMMAND, strips the
  // timeout/time/nice/nohup/stdbuf/command/builtin/noglob/flagless-xargs wrappers, and matches past
  // leading NAME=value assignments. So the chained and wrapper-prefixed forms are ALREADY gated and
  // must stay silent here - what asks is only what the ruleset never spells out. Every row below is
  // a PAIR: the bypass shape, and the nearest form that really is rule-matched.
  {
    const r = B(MAIN, 'git.exe reset --hard');
    check('`git.exe reset --hard` -> ASK, saying no rule covers this form',
      asked(r) && r.reason.includes('no permission rule covers'), r.reason.slice(0, 70));
  }
  check('`git.exe push origin main` -> silent (the control: the ruleset spells THIS one out)',
    silent(B(MAIN, 'git.exe push origin main')));
  check('`git -C <path> reset --hard` -> DENY by the habit guard (git -C), not an ask (D-01: the habit check runs first)',
    dashCDenied(B(MAIN, `git -C ${ROOT} reset --hard`)));
  check('`git -C <path> push origin main` -> DENY by the habit guard (the <projectRoot> ask rule stays the hooks-off backstop)',
    dashCDenied(B(MAIN, `git -C ${ROOT} push origin main`)));
  check('`git.exe -C <path> push` -> DENY by the habit guard (git -C)',
    dashCDenied(B(MAIN, `git.exe -C ${ROOT} push`)));
  check('`git -C /p -C . push` (a second -C) -> DENY by the habit guard (git -C)',
    dashCDenied(B(MAIN, 'git -C /p -C . push')));
  check('a `-C` form DEEPER than the first word still reaches the ask branch (`echo $(git -C /p push)` -> ASK)',
    asked(B(MAIN, 'echo $(git -C /p push)')));
  check('`sudo git reset --hard` -> ASK (sudo is NOT in the harness\'s stripped-wrapper set)',
    asked(B(MAIN, 'sudo git reset --hard')));
  check('`npx git reset --hard` -> ASK (npx is not stripped either)',
    asked(B(MAIN, 'npx git reset --hard')));
  check('`xargs -I{} git push` -> ASK (a FLAGGED xargs is not stripped)',
    asked(B(MAIN, 'xargs -I{} git push')));
  check('`xargs git push` -> silent (the control: a FLAGLESS xargs is stripped, so the rule matches)',
    silent(B(MAIN, 'xargs git push')));
  check('irregular whitespace BEFORE the verb -> ASK (two spaces, a tab, a leading space)',
    asked(B(MAIN, 'git  commit -m x')) && asked(B(MAIN, 'git\tcommit -m x')) && asked(B(MAIN, ' git commit -m x')));
  // The same whitespace question on the OTHER side of the verb. A `:*` rule is a literal prefix and
  // this repository cannot check whether the harness reads `git commit` + TAB as that prefix, so the
  // predicate abstains there too - `(\s|$)` would have accepted the tab and passed it through.
  check('a TAB after the verb -> ASK (`git commit\\t-m x`, `git.exe push\\torigin main`)',
    asked(B(MAIN, 'git commit\t-m x')) && asked(B(MAIN, 'git.exe push\torigin main')));
  check('TWO SPACES after the verb -> ASK (`git commit  -m x`)', asked(B(MAIN, 'git commit  -m x')));
  check('ONE space after the verb -> silent (the control for both rows above)',
    silent(B(MAIN, 'git commit -m x')) && silent(B(MAIN, 'git.exe push origin main')));
  // A separator INSIDE quotes is not a separator. Splitting on it manufactured the fragment
  // `git reset --hard"` out of a command whose first token is `bash`, and then called it rule-matched.
  check('a nested shell -> ASK (`bash -c "true; git reset --hard"`, `sh -c \'git reset --hard\'`)',
    asked(B(MAIN, 'bash -c "true; git reset --hard"')) && asked(B(MAIN, "sh -c 'git reset --hard'")));
  check('a quoted separator does not split the command -> silent (`git commit -m "x && y"`, the control)',
    silent(B(MAIN, 'git commit -m "x && y"')));
  check('`command -v git commit` -> ASK (a QUERY, not an invocation: the harness strips no flagged wrapper)',
    asked(B(MAIN, 'command -v git commit')) && asked(B(MAIN, 'builtin -x git push')));
  check('`command git commit -m x` -> silent (the control: flagless, so it really is a stripped wrapper)',
    silent(B(MAIN, 'command git commit -m x')));
  // Recognition, not the rule test: a verb glued to the punctuation that ends its command was
  // INVISIBLE while the token was read raw, which disarmed the deny branch for `git reset;`.
  check('a verb glued to shell punctuation is still recognised (`git reset;`, `$(git push)`, `git reset>log`)',
    denied(B(SUB, 'git reset --hard;')) && denied(B(SUB, 'git commit;echo done'))
    && denied(B(SUB, 'echo $(git push)')) && denied(B(SUB, 'git reset>log')));
  check('and it is still silent where no verb is glued on (`git log;` from the same subagent, the control)',
    silent(B(SUB, 'git log --oneline;')));
  // BACKTICK SUBSTITUTION, the shape a blacklist cut missed: the shell runs it, the permission rules
  // reach into it, and the verb token arrives as ``push` ``. Identity must still decide.
  check('`echo `git push`` from a non-writer subagent -> DENY (backtick substitution)',
    denied(B(SUB, 'echo `git push`')) && denied(B(SUB, 'echo `git stash`'))
    && denied(B(SUB, 'echo "`git push`"')));
  check('the same command from the main session and from the Writer -> ASK (no rule covers it)',
    asked(B(MAIN, 'echo `git push`')) && asked(B(WRITER, 'echo `git push`')));
  check('a backtick substitution with NO ask-class verb -> silent (the control: `echo `date``)',
    silent(B(SUB, 'echo `date`')) && silent(B(MAIN, 'echo `date`')));
  check('a QUOTED verb is recognised (`git \'reset\' --hard`, `git "push" origin`) -> DENY from a subagent',
    denied(B(SUB, "git 'reset' --hard")) && denied(B(SUB, 'git "push" origin')));
  check('an ESCAPED verb is not (stated residual: `git \\push` -> silent, escapes are not interpreted)',
    silent(B(SUB, 'git \\push')));
  check('`git\\ncommit -m x` -> ASK (a newline splits it into two fragments, neither a rule)',
    asked(B(MAIN, 'git\ncommit -m x')));
  check('`git -ck=v reset --hard` (glued -c) -> ASK (the rule prefix is "git -c ", with the space)',
    asked(B(MAIN, 'git -cuser.name=x reset --hard')));
  // The spaced `git -c k=v` form never reaches the rule test from the hook any more: the habit guard
  // denies it first (drop -c). The rule-match half - Bash(git -c:*) matches it byte for byte - is
  // pinned on shippedRuleMatches below, and the glued form above is the control that still asks.
  check('`git -c k=v commit -m y` -> DENY by the habit guard (drop -c), not an ask',
    denied(B(MAIN, 'git -c user.name=x commit -m y'))
    && B(MAIN, 'git -c user.name=x commit -m y').reason.includes('habit'));
  check('one bad subcommand decides the whole command -> ASK (`git push ... && sudo git reset --hard`)',
    asked(B(MAIN, 'git push origin main && sudo git reset --hard')));
  check('a verb inside a command substitution -> ASK (the harness reaches in; this decomposition does not)',
    asked(B(MAIN, 'echo $(git reset --hard)')));
  check('the Writer is not exempt from any of it (`git.exe reset --hard` from the Writer)',
    asked(B(WRITER, 'git.exe reset --hard')));
  check('a non-writer subagent is DENIED in those same forms (identity decides before the form)',
    denied(B(SUB, 'git.exe reset --hard')) && denied(B(SUB, 'sudo git reset --hard')));
  check('...and its `git -C <path> reset --hard` is denied as the habit (git -C), before identity is read',
    dashCDenied(B(SUB, `git -C ${ROOT} reset --hard`)));

  // --- what the HARNESS already gates must stay silent -----------------------------------------
  // Each of these was described as a hole earlier in this ticket and is not one: the documented
  // operator-aware matching covers them. A gate that asked here would add a dialog for nothing.
  check('bare `git commit -m x` -> silent (the rule matches it directly)',
    silent(B(MAIN, 'git commit -m x')));
  check('bare `git push origin main` -> silent', silent(B(MAIN, 'git push origin main')));
  check('`echo <x> && git commit -m y` -> silent (the harness matches the git SUBCOMMAND)',
    silent(B(MAIN, `echo ${ROOT} && git commit -m y`)));
  check('`timeout 30 git commit -m x` -> silent (a stripped wrapper leaves a rule-matched command)',
    silent(B(MAIN, 'timeout 30 git commit -m x')));
  check('`nice -n 10 git push origin main` -> silent (stripped wrapper with its own option)',
    silent(B(MAIN, 'nice -n 10 git push origin main')));
  check('`FOO=bar git push origin main` -> silent (rules match past leading env assignments)',
    silent(B(MAIN, 'FOO=bar git push origin main')));
  check('`npx foo && git reset --hard` -> silent (the unstripped wrapper is in ANOTHER subcommand)',
    silent(B(MAIN, 'npx foo && git reset --hard')));

  // --- the PASSTHROUGH branch: this hook sits on every Bash call ------------------------------
  check('subagent + `git log --oneline -5` -> silent (a read-only verb is not ask-class)',
    silent(B(SUB, 'git log --oneline -5')));
  check('subagent + `git commit -m x` -> DENY (the control: the passthrough above is about the VERB)',
    denied(B(SUB, 'git commit -m x')));
  check('subagent + `git status` / `git show` / `git grep` -> silent',
    silent(B(SUB, 'git status --short')) && silent(B(SUB, 'git show HEAD')) && silent(B(SUB, 'git grep -n x -- docs')));
  check('subagent + an ordinary non-git command -> silent', silent(B(SUB, 'node --version')));
  check('a program whose NAME merely contains git -> silent (`mygit commit`, `git-foo commit`)',
    silent(B(MAIN, 'mygit commit && git-foo commit')));
  check('a payload with no command string -> silent, NOT deny (a gate on every shell call must not block what it cannot read)',
    silent(runHook(GATE4, { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { description: 'x' } })));

  // --- the fail direction ----------------------------------------------------------------------
  {
    const r = runHook(GATE4, '');
    check('empty stdin -> DENY via the fail-closed wrapper', denied(r) && r.reason.includes('fail-closed'), r.reason.slice(0, 60));
  }
  check('a non-object payload -> DENY (identity cannot be read)', denied(runHook(GATE4, '[]')) && denied(runHook(GATE4, '"text"')));

  // --- THE SECOND SHELL TOOL --------------------------------------------------------------------
  // Same hook, same payload shape, one field different: `tool_name: "PowerShell"`. Every row here is
  // a PAIR with its Bash twin, because that is the only way to show the DIALECT decided it - a row
  // that behaved identically on both tools would prove nothing about either.
  //
  // The three documented differences and what each one costs, in the safe direction every time:
  // PowerShell splits on `;`, `|`, `&&`, `||` and nothing else; it documents no wrapper or
  // `NAME=value` stripping; and its matching is case-insensitive, so recognition folds case there.
  {
    const r = P(SUB, 'git reset --hard');
    check('PowerShell: non-writer subagent + `git reset --hard` -> DENY (the deny branch is on BOTH tools)',
      denied(r) && r.reason.includes('"reset"'), r.reason.slice(0, 70));
    // THE DIAGNOSTIC NAMES THE REAL TOOL. It said "Blocked Bash command" for every payload before the
    // second tool existed, which on a PowerShell command points the reader at the wrong half of the
    // ruleset. The Bash twin is the flipping control: if the name were hardcoded again, one of these
    // two rows goes red whichever constant is chosen.
    check('the PowerShell deny NAMES PowerShell, and the Bash deny names Bash (neither is hardcoded)',
      r.reason.includes('Blocked PowerShell command') && !r.reason.includes('Blocked Bash command')
      && B(SUB, 'git reset --hard').reason.includes('Blocked Bash command'), r.reason.slice(0, 40));
  }
  {
    const r = P(MAIN, 'git.exe reset --hard');
    check('PowerShell: `git.exe reset --hard` from the main session -> ASK, and the ask names PowerShell too',
      asked(r) && r.reason.includes('no permission rule covers') && r.reason.includes('This PowerShell command'),
      r.reason.slice(0, 70));
  }
  check('PowerShell: bare `git commit -m x` -> silent (the PowerShell MIRROR rule covers it byte for byte)',
    silent(P(MAIN, 'git commit -m x')) && silent(P(MAIN, 'git push origin main'))
    && silent(P(MAIN, 'git.exe push origin main')));
  check('PowerShell: the documented separators split the command (`;`, `|`, `&&`, `||`)',
    silent(P(MAIN, 'Write-Output X; git commit -m y')) && silent(P(MAIN, 'Write-Output X && git commit -m y'))
    && silent(P(MAIN, 'Write-Output X || git commit -m y')) && silent(P(MAIN, 'git commit -m y | Out-String')));
  // `&` is the CALL OPERATOR in PowerShell, not a list separator. Splitting on it would manufacture
  // the fragment `git push` out of a command whose first token is `&` and call it rule-matched.
  check('PowerShell: `& git push` (the call operator) -> ASK, because `&` is not a separator there',
    asked(P(MAIN, '& git push origin main')));
  check('...while on Bash the same text IS a separator and the fragment really is rule-matched (the control)',
    silent(B(MAIN, '& git push origin main')));
  // No wrapper stripping is documented for PowerShell, and `NAME=value` is not even its syntax.
  check('PowerShell: an unstripped prefix -> ASK (`timeout 30 git commit`, `FOO=bar git push`)',
    asked(P(MAIN, 'timeout 30 git commit -m x')) && asked(P(MAIN, 'FOO=bar git push origin main')));
  check('...and both of those are silent on Bash, where the stripping IS documented (the control)',
    silent(B(MAIN, 'timeout 30 git commit -m x')) && silent(B(MAIN, 'FOO=bar git push origin main')));
  // Case folding, one direction only: recognition, never the rule test.
  check('PowerShell: `GIT Push` is RECOGNISED (matching is case-insensitive there) -> DENY / ASK',
    denied(P(SUB, 'GIT Push origin')) && asked(P(MAIN, 'GIT Push origin')));
  check('...and on Bash it is not a verb at all (the control: `GIT Push` -> silent)',
    silent(B(SUB, 'GIT Push origin')) && silent(B(MAIN, 'GIT Push origin')));
  check('PowerShell: the rule test does NOT fold case (a passthrough may not rest on an unobserved rewrite)',
    asked(P(MAIN, 'GIT push origin main')) && silent(P(MAIN, 'git push origin main')));
  check('PowerShell: a `-C` form opening its subcommand -> DENY by the habit guard (git -C), and the Writer is not exempt from the ask on `git.exe reset`',
    dashCDenied(P(MAIN, `git -C ${ROOT} push origin main`)) && dashCDenied(P(MAIN, `git -C ${ROOT} reset --hard`))
    && asked(P(WRITER, 'git.exe reset --hard')));
  check('PowerShell: identity decides before the form (a subagent is DENIED in those same forms)',
    denied(P(SUB, 'git.exe reset --hard')) && dashCDenied(P(SUB, `git -C ${ROOT} reset --hard`))
    && denied(P(SUB, '& git push')));
  check('PowerShell: the passthrough branch is intact (a read-only verb, a non-git command, no command at all)',
    silent(P(SUB, 'git log --oneline -5')) && silent(P(SUB, 'node --version'))
    && silent(runHook(GATE4, { hook_event_name: 'PreToolUse', tool_name: 'PowerShell', tool_input: { description: 'x' } })));
  {
    // THE FAIL DIRECTION DOES NOT DEPEND ON THE TOOL. A payload that PARSES but is not an object
    // carries no `tool_name` either, so this deny is worded for neither shell - naming one would be
    // an invention. (Empty stdin never reaches this branch at all: it throws in parseInput and the
    // fail-closed wrapper answers, as asserted above.)
    const r = runHook(GATE4, '[]');
    check('a parseable but non-object payload names no tool -> DENY, worded for neither shell',
      denied(r) && r.reason.includes('Blocked shell command') && r.reason.includes('fail-closed')
      && !r.reason.includes('Blocked Bash command'), r.reason.slice(0, 60));
  }
  // A payload whose tool_name is a THIRD, unknown string is judged in the PowerShell dialect - the
  // stricter of the two on every axis - so an unexpected tool can only make this gate ask more.
  check('an unknown tool_name is judged in the stricter dialect (`timeout 30 git commit` -> ASK, not silent)',
    asked(runHook(GATE4, envelope(MAIN, 'timeout 30 git commit -m x', 'SomeFutureShell'))));

  // --- THE HABIT GUARD (D-14), the file's SECOND responsibility ---------------------------------
  // Six shapes over the top-level subcommands, in the tool's own dialect (PowerShell case-folded),
  // denied WITH A HINT for EVERY actor - identity is not consulted - and never rewritten; the first
  // word is read through a leading `&`, `{`, `(`, `$(` or whole-word `.` (D-02). Every
  // deny row runs once per actor, and every shape has its nearest PASS twin below: inside quotes or
  // a nested shell, not after a pipe, a `-c` that is not the global one, a `-C` that is not the
  // second word, a `.` that is a path. The check runs BEFORE the
  // git-verb logic, which the order row proves: a foreign subagent's `cd X && git reset --hard` is
  // denied as a habit, not as a verb.
  {
    const T = (tool, identity, command) => runHook(GATE4, envelope(identity, command, tool));
    const HINT_LOG = 'run to a log file outside the repository and Read it';
    const HINT_DIR = "use the tool's own directory flag; a command runs from the repository root";
    const HINT_C = 'drop -c; the warning it silences is noise';
    const HINT_CC = 'run git bare from the repository root; read a foreign tree with the file tools (Read / Grep / Glob), never with `git -C`';
    const habitDenied = (r, hint) => denied(r) && r.reason.includes('[AIWF-G4 habit guard]')
      && r.reason.includes('habit:') && r.reason.includes(hint);
    const ACTORS = [MAIN, WRITER, SUB];
    const HABIT_DENY = [
      ['Bash', 'a pipe into tail', 'node scripts/x.js | tail -5', HINT_LOG],
      ['Bash', 'a `|&` pipe into tail', 'node scripts/x.js |& tail -n 20', HINT_LOG],
      ['Bash', 'a pipe into head', 'git log --oneline | head -3', HINT_LOG],
      ['Bash', 'a pipe into head inside a command substitution (outside quotes is top-level)', 'X=$(git log | head -1)', HINT_LOG],
      ['Bash', 'a pipe into Select-Object -First', 'npm test | Select-Object -First 5', HINT_LOG],
      ['Bash', 'a pipe into Select -Last', 'npm test | Select -Last 5', HINT_LOG],
      ['Bash', 'a cd prefix', 'cd scripts && node x.js', HINT_DIR],
      ['Bash', 'cd as the first token of a LATER subcommand', 'node x.js; cd scripts', HINT_DIR],
      ['Bash', 'a cd after a lone `&` (a background list: `&` IS a separator on Bash)', 'echo X & cd scripts', HINT_DIR],
      ['Bash', 'a cd after `\\>&` (an ESCAPED `>` is no redirect, so the `&` is a lone one)', 'echo \\>& cd scripts', HINT_DIR],
      ['Bash', 'a cd after a real redirect and then a lone `&`', 'node x 2>&1 & cd scripts', HINT_DIR],
      ['Bash', 'chdir', 'chdir scripts', HINT_DIR],
      ['Bash', 'pushd', 'pushd scripts && node x.js', HINT_DIR],
      ['Bash', 'Set-Location', 'Set-Location scripts', HINT_DIR],
      ['Bash', 'sl', 'sl scripts', HINT_DIR],
      ['Bash', 'the global git -c <k=v>', 'git -c core.autocrlf=false status', HINT_C],
      ['Bash', 'the global git.exe -c <k=v>', 'git.exe -c core.x=y log', HINT_C],
      ['Bash', 'the global git -C <path> (any verb, D-01)', 'git -C /p status', HINT_CC],
      ['Bash', 'the glued git -C<path>', 'git -C/p log', HINT_CC],
      ['Bash', 'the global git.exe -C <path>', 'git.exe -C /p log', HINT_CC],
      ['Bash', 'git -C as the first word of a LATER subcommand', 'echo x && git -C /p log', HINT_CC],
      ['Bash', 'git -C read through `$(` (D-02)', '$(git -C /p log)', HINT_CC],
      ['Bash', 'popd', 'popd', HINT_DIR],
      ['Bash', 'cd read through a glued `$(` (D-02)', '$(cd x)', HINT_DIR],
      ['Bash', 'cd read through a spaced `(` subshell', '( cd x )', HINT_DIR],
      ['Bash', 'cd read through a glued `(`', '(cd x && node y.js)', HINT_DIR],
      ['Bash', 'cd read through a `{` group', '{ cd x; }', HINT_DIR],
      ['Bash', 'cd with a glued opener AND closer (`$(cd)`)', '$(cd)', HINT_DIR],
      ['Bash', 'a pipe into a glued `(head)` (the closer comes off the first word)', 'echo x | (head)', HINT_LOG],
      ['PowerShell', 'a pipe into tail', 'node x.js | tail -5', HINT_LOG],
      ['PowerShell', 'a pipe into head', 'git log | head -3', HINT_LOG],
      ['PowerShell', 'select-object -first (case-folded)', 'Get-Content x.log | select-object -first 5', HINT_LOG],
      ['PowerShell', 'Select -Last', 'Get-Content x.log | Select -Last 3', HINT_LOG],
      ['PowerShell', 'SELECT -FIRST (case-folded)', 'Get-Content x.log | SELECT -FIRST 2', HINT_LOG],
      ['PowerShell', 'SL (case-folded)', 'SL scripts; node x.js', HINT_DIR],
      ['PowerShell', 'Set-Location', 'Set-Location scripts', HINT_DIR],
      ['PowerShell', 'cd', 'cd scripts', HINT_DIR],
      ['PowerShell', 'CD (case-folded)', 'CD scripts', HINT_DIR],
      ['PowerShell', 'chdir after `&&`', 'node x.js && chdir scripts', HINT_DIR],
      ['PowerShell', 'pushd', 'pushd scripts', HINT_DIR],
      ['PowerShell', 'the global git -c <k=v>', 'git -c core.autocrlf=false status', HINT_C],
      ['PowerShell', 'GIT -c (the program name folds, the flag does not)', 'GIT -c core.x=y status', HINT_C],
      ['PowerShell', 'the global git -C <path> (any verb, D-01)', 'git -C /p status', HINT_CC],
      ['PowerShell', 'the glued git -C<path>', 'git -C/p log', HINT_CC],
      ['PowerShell', 'GIT.EXE -C (the program name folds, the flag does not)', 'GIT.EXE -C /p log', HINT_CC],
      ['PowerShell', 'git -C read through the call operator `&` (D-02)', '& git -C /p log', HINT_CC],
      ['PowerShell', 'Push-Location', 'Push-Location scripts', HINT_DIR],
      ['PowerShell', 'Pop-Location', 'Pop-Location', HINT_DIR],
      ['PowerShell', 'popd', 'popd', HINT_DIR],
      ['PowerShell', 'push-location (case-folded)', 'push-location scripts', HINT_DIR],
      ['PowerShell', 'Push-Location read through `& {` (two openers, D-02)', '& { Push-Location x }', HINT_DIR],
      ['PowerShell', 'Pop-Location read through `{`', '{ Pop-Location }', HINT_DIR],
      ['PowerShell', 'Push-Location read through a glued `{`', '{Push-Location x}', HINT_DIR],
      ['PowerShell', 'sl read through the whole-word dot-sourcing `.` and `{`', '. { sl x }', HINT_DIR],
      ['PowerShell', 'cd read through a glued `$(`', '$(cd x)', HINT_DIR],
      ['PowerShell', 'Pop-Location with a glued `&{` and `}` (`&{Pop-Location}`)', '&{Pop-Location}', HINT_DIR],
      ['PowerShell', 'a pipe into a glued `(head)` (the closer comes off the first word)', 'echo x | (head)', HINT_LOG],
    ];
    for (const [tool, label, command, hint] of HABIT_DENY) {
      const rs = ACTORS.map((a) => T(tool, a, command));
      check(`habit [${tool}] ${label} -> DENY with its hint, for the main session, the Writer and a foreign subagent`,
        rs.every((r) => habitDenied(r, hint)), `${command} -> ${rs.map((r) => r.decision).join('/')}: ${rs[0].reason.slice(0, 90)}`);
    }
    // The PASS twins. A pass is asserted per actor as "no habit deny" (a foreign subagent may still be
    // denied a gated git VERB - that is the other responsibility), and as plain silence for the main
    // session, so a habit deny cannot hide behind a decision it does not own.
    const HABIT_PASS = [
      ['Bash', 'the VERIFY runbook\'s Portion 2 command (`cd` inside `sh -lc \'...\'`, a nested shell)',
        'wsl.exe -u pnp -e sh -lc \'D=$(cat /tmp/pnp-011.dir) && cd "$D/fix" && node scripts/update/test-update.mjs > "$D/fix.log" 2>&1 && grep -q "checks: [0-9]*, failures: 0" "$D/fix.log"\''],
      ['Bash', 'a `cd` inside double quotes', 'echo "cd scripts && ls"'],
      ['Bash', 'a pipe into tail inside double quotes', 'echo "a | tail -5"'],
      ['Bash', 'a pipe into head inside single quotes', "grep -n 'x | head -2' notes.txt"],
      ['Bash', '`tail -n 5 x.log` as the FIRST command (no pipe)', 'tail -n 5 x.log'],
      ['Bash', '`||` is not a pipe (`false || tail -5 x.log`)', 'false || tail -5 x.log'],
      ['Bash', 'a pipe into Select-Object WITHOUT -First/-Last', 'ls | Select-Object -Property Name'],
      ['Bash', '`CD` on Bash (no case folding there)', 'CD scripts'],
      ['Bash', '`git -c` inside a quoted string', 'git commit -m "use git -c core.x=y"'],
      ['Bash', '`git commit -c abc` (the commit option, not the global one)', 'git commit -c abc'],
      ['Bash', '`echo git -C /p log` (git is not the first word)', 'echo git -C /p log'],
      ['Bash', '`git log -C` (-C is not the second word)', 'git log -C'],
      ['Bash', 'a quoted `"git -C /p"`', 'echo "git -C /p log"'],
      ['Bash', '`. ./x.sh` (the dot-sourced word is a path, no habit)', '. ./x.sh'],
      ['Bash', '`(echo x)` (read through, the first word is no habit)', '(echo x)'],
      // Shape (5) is the FIRST word `git` / `git.exe`, the second exactly `-c`, the third a `<k=v>`.
      // Gate 4 still judges these as git forms, so the main session's answer is its own, not silence.
      ['Bash', '`GIT -c core.x=y status` (no case folding on Bash)', 'GIT -c core.x=y status', 'ask'],
      ['Bash', '`echo git -c core.x=y` (git is not the first word)', 'echo git -c core.x=y', 'ask'],
      ['Bash', 'a bare `git -c` (no <k=v> after it)', 'git -c'],
      ['Bash', 'a plain `git status`', 'git status'],
      ['Bash', 'a `cd` inside `bash -c "..."`', 'bash -c "cd scripts && node x.js"'],
      ['PowerShell', 'a `cd` and a pipe into select -first inside double quotes', 'Write-Output "cd x; Get-Content y | select -first 1"'],
      ['PowerShell', 'a `Set-Location` inside `pwsh -Command \'...\'`', "pwsh -NoProfile -Command 'Set-Location scripts; node x.js'"],
      ['PowerShell', 'a pipe into Select-Object WITHOUT -First/-Last', 'Get-ChildItem | Select-Object Name'],
      ['PowerShell', '`git -c /p log` (the -c flag does not fold into -C, and carries no <k=v>)', 'git -c /p log'],
      ['PowerShell', '`. ./x.ps1` (dot-sourcing a path: `./x.ps1` is no operator)', '. ./x.ps1'],
      ['PowerShell', '`Write-Output "git -C /p"` (inside quotes)', 'Write-Output "git -C /p"'],
      ['PowerShell', '`& "cd" x` (a quoted word after the call operator is not cd)', '& "cd" x'],
      ['PowerShell', '`("cd")` (opener and closer come off, the quoted `"cd"` is not cd)', '("cd")'],
      ['PowerShell', 'a bare `}` (a first word of closers only: nothing to judge)', '}'],
      ['PowerShell', '`git commit -c abc`', 'git commit -c abc'],
      ['PowerShell', 'a plain `git status`', 'git status'],
      ['PowerShell', '`echo X & cd scripts` (`&` is the call operator here: one segment, the control)', 'echo X & cd scripts'],
    ];
    for (const [tool, label, command, mainExpect = 'silent'] of HABIT_PASS) {
      const rs = ACTORS.map((a) => T(tool, a, command));
      const mainOk = mainExpect === 'ask' ? asked(rs[0]) : silent(rs[0]);
      check(`habit [${tool}] PASS: ${label} -> no habit deny for any actor, ${mainExpect === 'ask' ? 'Gate 4\'s own ask' : 'silent'} for the main session`,
        mainOk && rs.every((r) => r.exit === 0 && !String(r.reason).includes('habit')),
        `${command} -> ${rs.map((r) => r.decision).join('/')}`);
    }
    {
      const r = B(SUB, 'cd X && git reset --hard');
      check('the habit check runs BEFORE the git-verb logic (a foreign subagent\'s `cd X && git reset --hard` is denied as a habit, not as a verb)',
        habitDenied(r, HINT_DIR) && !r.reason.includes('"reset"'), r.reason.slice(0, 90));
    }
    // MONITOR (D-14 (d)): Bash-matched hooks run on Monitor commands, so this gate judges them in the
    // BASH dialect - both responsibilities. A lone `&` is the discriminating separator: Bash splits on
    // it, the PowerShell dialect reads it as the call operator, so an unknown tool name (the stricter
    // dialect) is the control. (`|&` no longer discriminates for the habit guard: in the PowerShell
    // dialect `|` pipes and the call operator `&` after it is read through, D-02.)
    const M = (identity, command) => runHook(GATE4, envelope(identity, command, 'Monitor'));
    check('Monitor: `cd scripts` -> habit DENY (judged in the Bash dialect)',
      habitDenied(M(MAIN, 'cd scripts'), HINT_DIR) && habitDenied(M(SUB, 'cd scripts'), HINT_DIR));
    check('Monitor: a `|&` pipe into tail -> habit DENY (`|&` is a separator only in the Bash dialect)',
      habitDenied(M(MAIN, 'npm test |& tail -5'), HINT_LOG));
    check('...the dialect control on a lone `&`: `echo X & cd scripts` under an unknown tool name is judged as PowerShell, where `&` is the call operator (one segment, first word `echo`) -> silent',
      silent(runHook(GATE4, envelope(MAIN, 'echo X & cd scripts', 'SomeFutureShell'))));
    check('D-02: `npm test |& tail -5` under an unknown tool name -> habit DENY (pipe into tail: in the PowerShell dialect `|` pipes and the call operator `&` is read through)',
      habitDenied(runHook(GATE4, envelope(MAIN, 'npm test |& tail -5', 'SomeFutureShell')), HINT_LOG));
    check('Monitor: the git-verb logic runs in the Bash dialect too (`timeout 30 git commit -m x` -> silent: a stripped wrapper)',
      silent(M(MAIN, 'timeout 30 git commit -m x')));
    {
      const r = M(SUB, 'git reset --hard');
      check('Monitor: a foreign subagent is DENIED an ask-class verb, and the deny names the Monitor tool',
        denied(r) && r.reason.includes('"reset"') && r.reason.includes('Blocked Monitor command'), r.reason.slice(0, 70));
    }
  }

  // --- the verb list against the shipped ruleset, in the direction that can hide a hole --------
  let hook = null;
  try { hook = require(GATE4); } catch (e) { hook = null; }
  if (!check('the gate exports its verb constant and recognisers (so this check reads the REAL list)',
    hook != null && Array.isArray(hook.GIT_ASK_VERBS) && typeof hook.recognisedVerb === 'function'
    && typeof hook.subcommandsOf === 'function' && typeof hook.stripWrappers === 'function'
    && typeof hook.shippedRuleMatches === 'function'
    && typeof hook.everyGitFormIsRuleMatched === 'function')) return;
  const ruleset = readJson(path.join(PLUGIN_ROOT, 'templates', 'settings.ask-ruleset.json'));
  if (!check('templates/settings.ask-ruleset.json parses', ruleset != null)) return;
  // Once per shell tool. A rule is addressed to a tool, so covering the two lists in one pool would
  // let one tool's rules vouch for the other's - the exact confusion this ticket removed.
  for (const tool of SHELL_TOOLS) {
    const cover = formCoverage(ruleset, hook, tool);
    check(`[${tool}] the ruleset really yields git rule FORMS (the parser is live, not silently matching nothing)`,
      cover.forms.length >= 18 && cover.forms.includes('git commit') && cover.forms.includes('git.exe push')
      && cover.forms.includes('git -c') && cover.dashC.length === 3,
      `${cover.forms.length} forms, ${cover.dashC.length} of them -C: ${cover.forms.join(' | ')}`);
    check(`[${tool}] every git rule form the hook models is ACCEPTED by shippedRuleMatches (no hole)`,
      cover.notAccepted.length === 0, cover.notAccepted.join(', '));
    check(`[${tool}] every form shippedRuleMatches ACCEPTS is carried by a shipped rule (no over-permission)`,
      cover.unbacked.length === 0, `${cover.accepted.length} accepted: ${cover.accepted.join(' | ')}`);
    check(`[${tool}] the \`git -C <projectRoot>\` rule forms are deliberately NOT accepted (the path is unverifiable here)`,
      cover.dashCAccepted.length === 0, cover.dashC.join(' | '));
  }
  {
    // Both directions get a control that sabotages a COPY of the ruleset, because both are the
    // failure mode this section exists for. The removal direction is the one a verb-level check
    // could not see: `git.exe push` disappears from the rules while EXE_RULE_VERBS still accepts
    // that form, which must be reported, not tolerated. Each control is applied to ONE tool's rules,
    // and the assertion names that tool - a control that broke both lists at once could not tell a
    // per-tool check from a pooled one.
    const sabotage = (mutate) => { const copy = JSON.parse(JSON.stringify(ruleset)); mutate(copy.permissions); return copy; };
    const drop = (rule) => sabotage((p) => { p.ask = p.ask.filter((r) => r !== rule); });
    for (const tool of SHELL_TOOLS) {
      const a = formCoverage(sabotage((p) => p.ask.push(`${tool}(git bisect:*)`)), hook, tool);
      const b = formCoverage(drop(`${tool}(git.exe push:*)`), hook, tool);
      const c = formCoverage(drop(`${tool}(git stash:*)`), hook, tool);
      check(`[${tool}] the cross-check can FAIL: a rule form added to a copy is reported as not accepted`,
        a.notAccepted.length === 1 && a.notAccepted[0] === 'git bisect', a.notAccepted.join(', '));
      check(`[${tool}] and the other way: removing ${tool}(git.exe push:*) from a copy reports git.exe push as unbacked`,
        b.unbacked.length === 1 && b.unbacked[0] === 'git.exe push', b.unbacked.join(', '));
      check(`[${tool}] the same holds for a BARE rule: removing ${tool}(git stash:*) reports git stash as unbacked`,
        c.unbacked.length === 1 && c.unbacked[0] === 'git stash', c.unbacked.join(', '));
    }
    // A control that proves the two coverages are really SEPARATE: break one tool's list and the
    // OTHER tool must stay clean. Pooling the rules would make this row impossible to satisfy.
    const onlyBashBroken = formCoverage(drop('Bash(git.exe push:*)'), hook, 'PowerShell');
    check('breaking the Bash list leaves the PowerShell coverage clean (the two are not pooled)',
      onlyBashBroken.unbacked.length === 0 && onlyBashBroken.notAccepted.length === 0,
      `${onlyBashBroken.unbacked.join(', ')} / ${onlyBashBroken.notAccepted.join(', ')}`);

    // --- THE MIRROR, BOTH WAYS, with a flipping control on each direction ------------------------
    const gaps = askMirrorGaps(ruleset);
    check('the ask list is a 1:1 mirror: every Bash rule has a PowerShell twin',
      gaps.missingMirror.length === 0 && gaps.bash.length > 0,
      `${gaps.bash.length} Bash / ${gaps.ps.length} PowerShell rules; missing: ${gaps.missingMirror.join(', ')}`);
    check('and the other way: every PowerShell rule has a Bash base (no rule gates only one tool)',
      gaps.orphans.length === 0, gaps.orphans.join(', '));
    check('the blanket allow covers BOTH shell tools (an ask list on a tool with no allow is half a posture)',
      Array.isArray(ruleset.permissions.allow)
      && SHELL_TOOLS.every((t) => ruleset.permissions.allow.includes(`${t}(*)`)),
      JSON.stringify(ruleset.permissions.allow));
    const mirrorRemoved = askMirrorGaps(drop('PowerShell(git push:*)'));
    const orphanAdded = askMirrorGaps(sabotage((p) => p.ask.push('PowerShell(git bisect:*)')));
    check('the mirror check can FAIL: a PowerShell twin removed from a copy is reported as a missing mirror',
      mirrorRemoved.missingMirror.length === 1 && mirrorRemoved.missingMirror[0] === 'Bash(git push:*)'
      && mirrorRemoved.orphans.length === 0, mirrorRemoved.missingMirror.join(', '));
    check('and the ORPHAN direction can FAIL too: a PowerShell rule with no Bash base is reported',
      orphanAdded.orphans.length === 1 && orphanAdded.orphans[0] === 'PowerShell(git bisect:*)'
      && orphanAdded.missingMirror.length === 0, orphanAdded.orphans.join(', '));
  }

  // --- the recogniser itself, on constructed input (the production functions, not a mirror) ----
  check('recognisedVerb finds a verb anywhere in the command', hook.recognisedVerb('cd X && git commit -m x') === 'commit');
  check('recognisedVerb ignores a read-only verb (the control)', hook.recognisedVerb('git log --oneline') === null);
  check('recognisedVerb steps over the global -C <path> option', hook.recognisedVerb('git -C "/work/a b" push') === 'push');
  // The decomposition mirrors the documented separators, and separator whitespace is not the
  // operator's - but a command that BEGINS with a space keeps it, which is why that form asks.
  check('subcommandsOf splits on the six documented operators and newlines',
    hook.subcommandsOf('a && b || c ; d | e |& f & g\nh').length === 8);
  check('subcommandsOf trims what a separator introduced, and only that',
    JSON.stringify(hook.subcommandsOf('cd X && git commit')) === JSON.stringify(['cd X ', 'git commit'])
    && hook.subcommandsOf(' git commit')[0] === ' git commit');
  check('subcommandsOf is QUOTE-AWARE: a separator inside quotes is text, not a separator',
    hook.subcommandsOf('bash -c "true; git reset --hard"').length === 1
    && hook.subcommandsOf("sh -c 'a && b'").length === 1
    && hook.subcommandsOf('git commit -m "x && y"').length === 1
    && hook.subcommandsOf('true; git reset --hard').length === 2);
  check('stripWrappers removes the documented wrappers and env assignments, and NOTHING else',
    hook.stripWrappers('timeout 30 git commit -m x') === 'git commit -m x'
    && hook.stripWrappers('FOO=bar git push') === 'git push'
    && hook.stripWrappers('nice -n 10 git push') === 'git push'
    && hook.stripWrappers('xargs git push') === 'git push'
    && hook.stripWrappers('xargs -I{} git push') === 'xargs -I{} git push'
    && hook.stripWrappers('sudo git reset --hard') === 'sudo git reset --hard'
    && hook.stripWrappers('npx git reset --hard') === 'npx git reset --hard');
  check('stripWrappers stops at a FLAGGED command/builtin (a query, not an invocation) and eats args only where they exist',
    hook.stripWrappers('command -v git commit') === 'command -v git commit'
    && hook.stripWrappers('builtin -x git push') === 'builtin -x git push'
    && hook.stripWrappers('command git commit -m x') === 'git commit -m x'
    && hook.stripWrappers('nohup -x git push') === '-x git push'
    && hook.stripWrappers('stdbuf -oL git push') === 'git push');
  check('shippedRuleMatches is byte-exact: the bare verbs, and git.exe for push/merge/rebase only',
    hook.shippedRuleMatches('git commit -m x') === true
    && hook.shippedRuleMatches('git commit') === true
    && hook.shippedRuleMatches('git -c k=v commit') === true
    && hook.shippedRuleMatches('git.exe merge topic') === true
    && hook.shippedRuleMatches('git.exe reset --hard') === false
    && hook.shippedRuleMatches('git -C /p push') === false
    && hook.shippedRuleMatches('git  commit') === false
    && hook.shippedRuleMatches(' git commit') === false
    && hook.shippedRuleMatches('GIT commit') === false
    && hook.shippedRuleMatches('git log') === false);
  check('shippedRuleMatches requires exactly ONE space after the verb too (a tab or a second space abstains)',
    hook.shippedRuleMatches('git commit\t-m x') === false
    && hook.shippedRuleMatches('git commit  -m x') === false
    && hook.shippedRuleMatches('git.exe push\torigin main') === false
    && hook.shippedRuleMatches('git commit -m x') === true);
  check('recognisedVerb sees a verb glued to shell punctuation (the raw token hid it)',
    hook.recognisedVerb('git reset;') === 'reset'
    && hook.recognisedVerb('echo $(git push)') === 'push'
    && hook.recognisedVerb('git commit;echo x') === 'commit'
    && hook.recognisedVerb('git reset>log') === 'reset'
    && hook.recognisedVerb('git log;') === null);
  {
    // THE REDUCTION IS PINNED BY CODE, NOT BY ITS COMMENT. The verb token is cut at the first
    // character a verb cannot contain - a whitelist, after a blacklist missed the backtick twice -
    // so this asserts the whole enumerated list of shell metacharacters and word boundaries
    // terminates it. A character missing from the cut is a silent bypass of the DENY branch, so
    // this list is the audit: adding one here is free, removing one must be argued for.
    const TERMINATORS = ['`', ';', '&', '|', '(', ')', '<', '>', '{', '}', '\n', '\r', '\t',
      '"', "'", '$', '!', '#', '=', '*', '?', '[', ']', '~', ' ', '\\'];
    const notTerminated = TERMINATORS.filter((ch) => hook.recognisedVerb(`git push${ch}x`) !== 'push');
    check('every enumerated shell metacharacter ends the verb token (26 of them, none omitted)',
      notTerminated.length === 0, notTerminated.map((c) => JSON.stringify(c)).join(' '));
    // The other direction, which is what keeps the cut from swallowing the verbs themselves.
    check('and the characters a verb is MADE of do not end it (letters and `-`: the control)',
      hook.recognisedVerb('git pushx') === null && hook.recognisedVerb('git push-x') === null
      && hook.recognisedVerb('git cherry-pick abc') === 'cherry-pick'
      && hook.recognisedVerb('git -c k=v commit') === '-c');
    check('the backtick case itself, at the recogniser (`echo `git push``, `echo "`git push`"`)',
      hook.recognisedVerb('echo `git push`') === 'push'
      && hook.recognisedVerb('echo "`git push`"') === 'push'
      && hook.recognisedVerb('echo `date`') === null);
    // The mirror boundary: what may sit AROUND the `git` token. An identifier character means a
    // different program; anything else legitimately precedes a real invocation.
    check('the git-token boundary holds in both directions (a path yes, another program no)',
      hook.recognisedVerb('/usr/bin/git push') === 'push'
      && hook.recognisedVerb('mygit push') === null
      && hook.recognisedVerb('git-lfs push') === null
      && hook.recognisedVerb('git2 push') === null
      && hook.recognisedVerb('git.exe reset --hard') === 'reset');
  }
  {
    // THE DIALECT DIFFERENCE, ON THE PURE FUNCTIONS. The hook rows above prove the decisions; these
    // pin the three data differences themselves, each against its Bash value, so a dialect quietly
    // collapsing into the other one fails here and not only in a decision far downstream.
    check('the tool argument is a real parameter: the two dialects disagree on the same input',
      hook.subcommandsOf('a && b || c ; d | e |& f & g\nh').length === 8
      && hook.subcommandsOf('a && b || c ; d | e |& f & g\nh', 'PowerShell').length === 7);
    check('PowerShell splits on `;`, `|`, `&&`, `||` and newlines - and NOT on `&` or `|&`',
      hook.subcommandsOf('git push & git reset', 'PowerShell').length === 1
      && hook.subcommandsOf('git push |& cat', 'PowerShell').length === 2   // the `|` alone splits it
      && hook.subcommandsOf('git push & git reset').length === 2);          // Bash: `&` IS a separator
    check('PowerShell strips no wrapper and no NAME=value prefix (the identity function, by design)',
      hook.stripWrappers('timeout 30 git commit -m x', 'PowerShell') === 'timeout 30 git commit -m x'
      && hook.stripWrappers('FOO=bar git push', 'PowerShell') === 'FOO=bar git push'
      && hook.stripWrappers('timeout 30 git commit -m x') === 'git commit -m x');
    check('so the same wrapped command is a rule match on Bash and NOT one on PowerShell',
      hook.shippedRuleMatches('timeout 30 git commit -m x') === true
      && hook.shippedRuleMatches('timeout 30 git commit -m x', 'PowerShell') === false
      && hook.shippedRuleMatches('git commit -m x', 'PowerShell') === true);
    check('recognition folds case on PowerShell only, and the RULE test folds it on neither',
      hook.recognisedVerb('GIT Push', 'PowerShell') === 'push'
      && hook.recognisedVerb('GIT Push') === null
      && hook.shippedRuleMatches('git Push origin', 'PowerShell') === false
      && hook.shippedRuleMatches('git push origin', 'PowerShell') === true);
    // The escape character is per dialect too: a backslash is an ordinary path separator in
    // PowerShell, and the backtick is what makes the next character literal.
    check('the escape character is the backtick on PowerShell and the backslash on Bash',
      hook.subcommandsOf('git push `; echo x', 'PowerShell').length === 1
      && hook.subcommandsOf('git push \\; echo x', 'PowerShell').length === 2
      && hook.subcommandsOf('git push \\; echo x').length === 1);
    check('an unknown tool name resolves to the STRICTER dialect, never to Bash',
      hook.dialectOf('SomeFutureShell') === hook.DIALECTS[hook.TOOL_POWERSHELL]
      && hook.dialectOf(undefined) === hook.DIALECTS[hook.TOOL_POWERSHELL]
      && hook.dialectOf('Bash') === hook.DIALECTS[hook.TOOL_BASH]);
  }
  check('everyGitFormIsRuleMatched is FALSE when the verb is in no mappable subcommand (the empty case)',
    hook.everyGitFormIsRuleMatched('git\ncommit -m x') === false
    && hook.recognisedVerb('git\ncommit -m x') === 'commit');

  // --- the habit guard and Monitor, on the pure functions ----------------------------------------
  // The hook rows above prove the decisions; these pin the decomposition the habit shapes are judged
  // over - which separator a segment FOLLOWS, per dialect - and the Monitor mapping, each against
  // the value that would make it wrong.
  if (check('the gate exports the habit recogniser and its separator-aware splitter',
    typeof hook.habitOf === 'function' && typeof hook.habitSegmentsOf === 'function')) {
    const afterPipe = (command, tool) => hook.habitSegmentsOf(command, tool).map((s) => s.afterPipe);
    check('habitSegmentsOf marks the segments that FOLLOW a pipe: `|` and `|&` on Bash, not `||`, `&&`, `;` or a newline',
      JSON.stringify(afterPipe('a | b || c ; d |& e && f\ng')) === JSON.stringify([false, true, false, false, true, false, false]));
    check('on PowerShell `|&` is no operator: `|` splits, the `&` stays in the next segment (the control)',
      JSON.stringify(hook.habitSegmentsOf('a |& tail', 'PowerShell').map((s) => s.text.trim())) === JSON.stringify(['a', '& tail'])
      && JSON.stringify(hook.habitSegmentsOf('a |& tail').map((s) => s.text.trim())) === JSON.stringify(['a', 'tail']));
    check('on Bash a lone `&` IS a separator (a background list, not a pipe) - but never inside a redirect (`2>&1`, `<&0`, `&>`)',
      JSON.stringify(afterPipe('echo X & cd scripts')) === JSON.stringify([false, false])
      && hook.habitSegmentsOf('node x 2>&1 | tail -5').length === 2
      && hook.habitSegmentsOf('node x 2>&1 && echo ok').length === 2
      && hook.habitSegmentsOf('cmd &> out.log').length === 1
      && hook.habitSegmentsOf('cmd <&0 x').length === 1
      && hook.habitSegmentsOf('node x 2>&1 & cd scripts').length === 2
      // the redirect exception reads the PLAIN preceding character: an escaped `\>` is text
      && hook.habitSegmentsOf('echo \\>& cd scripts').length === 2);
    check('on PowerShell `&` stays text (the call operator: the control), and quotes keep a separator as text',
      hook.habitSegmentsOf('echo X & cd scripts', 'PowerShell').length === 1
      && hook.habitSegmentsOf('echo "a | tail -5"').length === 1
      && hook.habitSegmentsOf("echo 'a; cd x'").length === 1
      && hook.habitSegmentsOf('echo `; cd x', 'PowerShell').length === 1);
    check('habitOf names the shape and its hint, and returns null where nothing is judged',
      (hook.habitOf('a | tail -5') || {}).shape === 'pipe into tail'
      && /log file outside the repository/.test((hook.habitOf('a | head', 'PowerShell') || {}).hint || '')
      && (hook.habitOf('Set-Location x', 'PowerShell') || {}).shape === 'cd prefix'
      && (hook.habitOf('git -c a=b log') || {}).shape === 'git -c'
      && hook.habitOf('tail -5 x.log') === null && (hook.habitOf('git -C /p log') || {}).shape === 'git -C'
      && hook.habitOf('echo git -c a=b') === null && hook.habitOf('git -c') === null
      && hook.habitOf('git -c log') === null && hook.habitOf('GIT -c a=b log') === null
      && (hook.habitOf('GIT -c a=b log', 'PowerShell') || {}).shape === 'git -c'
      && hook.habitOf(null) === null && hook.habitOf('') === null);
    // D-01: shape (6), the `-C` never folded on either tool, the program word folded on PowerShell only.
    check('habitOf: `git -C` is its own shape with the file-tools hint; the -C never folds, the program word folds on PowerShell only',
      /file tools \(Read \/ Grep \/ Glob\), never with `git -C`/.test((hook.habitOf('git -C/p log') || {}).hint || '')
      && (hook.habitOf('git.exe -C /p status', 'PowerShell') || {}).shape === 'git -C'
      && (hook.habitOf('GIT -C /p log', 'PowerShell') || {}).shape === 'git -C'
      && hook.habitOf('GIT -C /p log') === null
      && hook.habitOf('git -c /p log', 'PowerShell') === null
      && hook.habitOf('echo git -C /p log') === null && hook.habitOf('git log -C') === null);
    // D-02: the first word is read through a leading run of `&`, `{`, `(`, `$(` and a whole-word `.`.
    check('habitOf reads the first word through a leading `&`, `{`, `(`, `$(` and whole-word `.`, and through the leading run only',
      (hook.habitOf('& { Push-Location x }', 'PowerShell') || {}).shape === 'cd prefix'
      && (hook.habitOf('{Push-Location x}', 'PowerShell') || {}).shape === 'cd prefix'
      && (hook.habitOf('. { sl x }', 'PowerShell') || {}).shape === 'cd prefix'
      && (hook.habitOf('$(cd x)') || {}).shape === 'cd prefix'
      && (hook.habitOf('( cd x )') || {}).shape === 'cd prefix'
      && (hook.habitOf('& git -C /p log', 'PowerShell') || {}).shape === 'git -C'
      && hook.habitOf('. ./x.ps1', 'PowerShell') === null && hook.habitOf('./x.sh') === null
      && hook.habitOf('echo $(cd x)') === null && hook.habitOf('& "cd" x', 'PowerShell') === null
      && hook.habitOf('& {', 'PowerShell') === null && hook.habitOf('.') === null);
    check('habitOf strips the glued CLOSERS off the first word only (`&{Pop-Location}`, `| (head)`; a quoted `("cd")` stays opaque)',
      (hook.habitOf('&{Pop-Location}', 'PowerShell') || {}).shape === 'cd prefix'
      && (hook.habitOf('echo x | (head)') || {}).shape === 'pipe into head'
      && (hook.habitOf('$(git -C/p)') || {}).shape === 'git -C'
      && hook.habitOf('("cd")', 'PowerShell') === null && hook.habitOf('}', 'PowerShell') === null);
  }
  check('dialectOf maps Monitor to the Bash dialect, and keeps every other non-Bash name on PowerShell',
    hook.dialectOf('Monitor') === hook.DIALECTS[hook.TOOL_BASH]
    && hook.dialectOf('monitor') === hook.DIALECTS[hook.TOOL_POWERSHELL]
    && hook.dialectOf('SomeFutureShell') === hook.DIALECTS[hook.TOOL_POWERSHELL]);
}

// ---------------------------------------------------------------------------
// SECTION 3 - Gate 3: the route-state write guard (inside the Gate 1 hook file)
// ---------------------------------------------------------------------------
function sectionGate3(tmpRoot) {
  section('GATE 3 - route-state write guard: the main session cannot write code while a ticket is open');
  const roots = {};
  const mkRoot = (name, stateRaw) => {
    const root = path.join(tmpRoot, 'g3-' + name);
    fs.mkdirSync(path.join(root, '.aiwf'), { recursive: true });
    if (stateRaw !== null) fs.writeFileSync(path.join(root, '.aiwf', 'route-state.json'), stateRaw);
    roots[name] = root;
    return root;
  };
  const TICKET = 'SELFCHECK-FIXTURE';
  const R2 = mkRoot('r2', JSON.stringify({ ticket: TICKET, route: 'R2' }));
  const R3 = mkRoot('r3', JSON.stringify({ ticket: TICKET, route: 'R3' }));
  const R1 = mkRoot('r1', JSON.stringify({ ticket: TICKET, route: 'R1' }));
  const NUMROUTE = mkRoot('numroute', JSON.stringify({ ticket: TICKET, route: 2 }));
  const CLEARED = mkRoot('cleared', '{}');
  const BROKEN = mkRoot('broken', '{ not json ');
  const NOSTATE = mkRoot('nostate', null);

  const G = (root, toolInput, extra) => runHook(GATE1, Object.assign(
    { hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: toolInput }, extra || {}), root);
  const fp = (p) => ({ file_path: p });
  const allow = (r) => r.decision === 'allow(passthrough)' && r.exit === 0;
  const deny = (r) => r.decision === 'deny' && r.exit === 0;
  const G3_MARK = 'gate 3';
  const G1_MARK = 'gate 1';

  check('main + R2 open + docs/foo.md -> allow (docs class is the COO\'s own)', allow(G(R2, fp('docs/foo.md'))));
  check('main + R2 open + .aiwf/scratch.txt -> allow (.aiwf/** must stay writable)', allow(G(R2, fp('.aiwf/scratch.txt'))));
  check('main + R2 open + root CLAUDE.md -> allow (single-segment *.md)', allow(G(R2, fp('CLAUDE.md'))));
  check('main + R2 open + docs/backlogs/active/PLAN_X.md -> allow (nested; first segment wins)',
    allow(G(R2, fp('docs/backlogs/active/PLAN_X.md'))));
  check('main + R2 open + Docs/foo.md -> allow (case-insensitive segment compare)', allow(G(R2, fp('Docs/foo.md'))));
  {
    // A platform row: on win32 the backslash is a separator, so docs\x.js is under docs/; on every
    // other platform it is one root-level code file whose name holds a backslash.
    const WIN = process.platform === 'win32';
    const r = G(R2, fp('docs\\x.js'));
    check(`main + R2 open + docs\\x.js -> ${WIN ? 'allow' : 'DENY'} on ${process.platform} ` +
      '(a separator on win32; a filename character elsewhere)',
    WIN ? allow(r) : deny(r) && r.reason.includes(G3_MARK), `${r.decision}: ${r.reason.slice(0, 70)}`);
  }
  check('main + R2 open + a path OUTSIDE the project dir -> allow (session scratchpad / agent memory)',
    allow(G(R2, fp(path.resolve(R2, '..', 'outside.txt')))));

  const ABS_SRC = path.join(R2, 'src', 'app', 'x.ts');
  {
    const r = G(R2, fp(ABS_SRC));
    check('main + R2 open + ABSOLUTE src/app/x.ts -> DENY naming the ticket AND the path',
      deny(r) && r.reason.includes(TICKET) && r.reason.includes(ABS_SRC) && r.reason.includes(G3_MARK), r.reason.slice(0, 70));
  }
  {
    const r = G(R2, fp('src/app/x.ts'));
    check('main + R2 open + RELATIVE src/app/x.ts -> DENY (resolved against the project dir)',
      deny(r) && r.reason.includes('src/app/x.ts'), r.reason.slice(0, 70));
  }
  {
    const r = G(R2, fp('src\\app\\x.ts'));
    check('main + R2 open + BACKSLASH src\\app\\x.ts -> DENY (both separators split)',
      deny(r) && r.reason.includes(G3_MARK), r.reason.slice(0, 70));
  }
  {
    const r = G(R2, fp('.claude/settings.json'));
    check('main + R2 open + .claude/settings.json -> DENY (config holds the gates themselves)',
      deny(r) && r.reason.includes(G3_MARK), r.reason.slice(0, 70));
  }
  check('main + R3 open + src/app/x.ts -> DENY (R3 arms the guard too)', deny(G(R3, fp('src/app/x.ts'))));
  {
    // NotebookEdit names its target `notebook_path`, not `file_path`; reading only file_path would
    // let every notebook write through while a ticket is open.
    const r = G(R2, { notebook_path: 'src/analysis.ipynb' }, { tool_name: 'NotebookEdit' });
    check('main + R2 open + NotebookEdit notebook_path under src/ -> DENY (the field is read)',
      deny(r) && r.reason.includes('src/analysis.ipynb'), r.reason.slice(0, 70));
  }
  check('main + R2 open + tool_input with NO usable path -> DENY (fails closed)', deny(G(R2, { content: 'no path' })));

  check('main + route "R1" -> DENY (a present-but-unusable state fails closed, by design)', deny(G(R1, fp('src/app/x.ts'))));
  check('main + non-string route -> DENY (no coercion)', deny(G(NUMROUTE, fp('src/app/x.ts'))));
  check('main + malformed route-state JSON -> DENY', deny(G(BROKEN, fp('src/app/x.ts'))));
  check('main + unusable state + .aiwf/route-state.json -> allow (the deny is self-healing)',
    allow(G(R1, fp('.aiwf/route-state.json'))));

  check('main + NO route-state file + src/app/x.ts -> allow (R1 work untouched)', allow(G(NOSTATE, fp('src/app/x.ts'))));
  check('main + CLEARED state {} + src/app/x.ts -> allow (writing {} is how a ticket is closed)',
    allow(G(CLEARED, fp('src/app/x.ts'))));

  const W = (root, p) => runHook(GATE1, { hook_event_name: 'PreToolUse', tool_name: 'Write',
    agent_id: 'w1', agent_type: 'writer', tool_input: { file_path: p } }, root);
  check('WRITER + R2 open + src/app/x.ts -> silent allow (the Writer is never gated)', allow(W(R2, 'src/app/x.ts')));
  check('WRITER + R2 open + .claude/settings.json -> silent allow', allow(W(R2, '.claude/settings.json')));
  check('WRITER + R3 open + src/app/x.ts -> silent allow', allow(W(R3, 'src/app/x.ts')));
  {
    // The two denial classes must stay distinguishable, or a blocked Reviewer gets mis-diagnosed as
    // a route-state problem.
    const r = runHook(GATE1, { hook_event_name: 'PreToolUse', tool_name: 'Edit', agent_id: 'a9',
      agent_type: 'reviewer', tool_input: { file_path: 'src/app/x.ts' } }, R2);
    check('reviewer subagent + R2 open -> DENY via the IDENTITY path, not the route path',
      deny(r) && r.reason.includes(G1_MARK) && !r.reason.includes(G3_MARK), r.reason.slice(0, 70));
  }
}

// ---------------------------------------------------------------------------
// SECTION 3b - Gate 3's per-project toggle (enforcement.routeWriteGuard)
// ---------------------------------------------------------------------------
// The toggle is read from the PROJECT's aiwf.config.json, so every case here builds a project dir
// with an armed route state and varies only the config. The direction under test is the safe one:
// anything that is not an explicit boolean `false` leaves the guard armed - a corrupt config must
// never be a way to switch a gate off.
function sectionGate3Toggle(tmpRoot) {
  section('GATE 3 TOGGLE - enforcement.routeWriteGuard, and every failure mode leaves the guard ARMED');
  const mkProject = (name, configRaw) => {
    const root = path.join(tmpRoot, 'g3t-' + name);
    fs.mkdirSync(path.join(root, '.aiwf'), { recursive: true });
    fs.mkdirSync(path.join(root, '.claude', 'aiwf-native'), { recursive: true });
    fs.writeFileSync(path.join(root, '.aiwf', 'route-state.json'), JSON.stringify({ ticket: 'TOGGLE-FIXTURE', route: 'R2' }));
    if (configRaw !== null) fs.writeFileSync(path.join(root, '.claude', 'aiwf-native', 'aiwf.config.json'), configRaw);
    return root;
  };
  const cfg = (enforcement) => JSON.stringify({ project: { name: 'Toggle' }, enforcement });
  const G = (root, filePath, identity) => runHook(GATE1, Object.assign({
    hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: { file_path: filePath },
  }, identity || {}), root);
  const allow = (r) => r.decision === 'allow(passthrough)' && r.exit === 0;
  const deny = (r) => r.decision === 'deny' && r.exit === 0;

  check('routeWriteGuard false + R2 open + src/app/x.ts -> allow (the project switched Gate 3 off)',
    allow(G(mkProject('off', cfg({ routeWriteGuard: false })), 'src/app/x.ts')));
  check('routeWriteGuard true + R2 open + src/app/x.ts -> DENY (explicitly on)',
    deny(G(mkProject('on', cfg({ routeWriteGuard: true })), 'src/app/x.ts')));
  check('NO config file + R2 open -> DENY (armed, exactly as before the config layer existed)',
    deny(G(mkProject('noconfig', null), 'src/app/x.ts')));
  check('CORRUPT config + R2 open -> DENY (a broken config is not a way to disarm a gate)',
    deny(G(mkProject('corrupt', '{ not json '), 'src/app/x.ts')));
  check('config without an enforcement block + R2 open -> DENY (missing key = armed)',
    deny(G(mkProject('nokey', JSON.stringify({ project: { name: 'Toggle' } })), 'src/app/x.ts')));
  check('routeWriteGuard "false" (a STRING) + R2 open -> DENY (no coercion)',
    deny(G(mkProject('strfalse', cfg({ routeWriteGuard: 'false' })), 'src/app/x.ts')));
  check('routeWriteGuard null + R2 open -> DENY (only an explicit boolean false disarms)',
    deny(G(mkProject('null', cfg({ routeWriteGuard: null })), 'src/app/x.ts')));
  check('config is a JSON array + R2 open -> DENY (not a plain object = armed)',
    deny(G(mkProject('array', '[]'), 'src/app/x.ts')));
  {
    // The whole point of the toggle's scope: it may switch off responsibility (2) and NOTHING else.
    const root = mkProject('identity', cfg({ routeWriteGuard: false }));
    const r = G(root, 'src/app/x.ts', { agent_id: 'a1', agent_type: 'reviewer' });
    check('routeWriteGuard false + REVIEWER subagent -> still DENY via the identity path (Gate 1 is untouchable)',
      deny(r) && r.reason.includes('gate 1'), r.reason.slice(0, 70));
  }
  check('routeWriteGuard false + WRITER + src/app/x.ts -> allow (unchanged)',
    allow(G(mkProject('writer', cfg({ routeWriteGuard: false })), 'src/app/x.ts', { agent_id: 'w1', agent_type: 'writer' })));
}

// ---------------------------------------------------------------------------
// SECTION 3b2 - Gate 3's transfer surface (paths.transferSurface)
// ---------------------------------------------------------------------------
// While a ticket is open the main session may write ONE more file than the fixed allowlist: the one
// `paths.transferSurface` resolves to (else `<plansDir>/PNP_CANDIDATES.md`), and only when that path
// is contained, ends in `.md` and does not sit under `.claude`. The allow rows are the change; the deny
// rows are the negative controls proving the allow did not widen into anything else. The roadmap,
// `<plansDir>/ROADMAP.md`, is a second one-file allow on exactly those terms, with its own rows.
function sectionGate3Surface(tmpRoot) {
  section('GATE 3 SURFACE - the main session may write the resolved transfer surface while a ticket is open, nothing more');
  const TICKET_STATE = JSON.stringify({ ticket: 'SURFACE-FIXTURE', route: 'R2' });
  const mkProject = (name, paths, stateRaw) => {
    const root = path.join(tmpRoot, 'g3s-' + name);
    fs.mkdirSync(path.join(root, '.aiwf'), { recursive: true });
    fs.mkdirSync(path.join(root, '.claude', 'aiwf-native'), { recursive: true });
    fs.writeFileSync(path.join(root, '.aiwf', 'route-state.json'), stateRaw === undefined ? TICKET_STATE : stateRaw);
    const config = { project: { name: 'Surface' } };
    if (paths !== undefined) config.paths = paths;
    fs.writeFileSync(path.join(root, '.claude', 'aiwf-native', 'aiwf.config.json'), JSON.stringify(config));
    return root;
  };
  const G = (root, filePath) => runHook(GATE1, { hook_event_name: 'PreToolUse', tool_name: 'Write',
    tool_input: { file_path: filePath, content: 'x' } }, root);
  const allow = (r) => r.decision === 'allow(passthrough)' && r.exit === 0;
  const deny = (r) => r.decision === 'deny' && r.exit === 0;
  const SURFACE = 'dev/backlogs/CANDIDATES.md';
  const CLAUSE = 'plus the transfer surface';
  const surfaceText = (p) => `${CLAUSE} ${p} (gate 3)`;

  const CONF = mkProject('configured', { plansDir: 'dev/backlogs', transferSurface: SURFACE });
  // `route: "R9"` is a present-but-unusable state: the hook arms the guard with the plain allowlist.
  const UNUSABLE = mkProject('unusable', { plansDir: 'dev/backlogs', transferSurface: SURFACE },
    JSON.stringify({ ticket: 'SURFACE-FIXTURE', route: 'R9' }));
  const REFUSED = mkProject('refused', { plansDir: 'dev/backlogs', transferSurface: 'src/app.ts' });

  // --- allow rows: the change itself --------------------------------------------------------------
  check('main + R2 open + configured surface dev/backlogs/CANDIDATES.md -> allow (the surface is writable)',
    allow(G(CONF, SURFACE)));
  check('main + R2 open + ./dev/backlogs/CANDIDATES.md -> allow (same file, the host resolves the ./)',
    allow(G(CONF, './' + SURFACE)));

  // --- deny rows: negative controls ---------------------------------------------------------------
  {
    const r = G(UNUSABLE, SURFACE);
    check('main + UNUSABLE state (route "R9") + the configured surface -> DENY, and the text has no surface clause',
      deny(r) && !r.reason.includes(CLAUSE), r.reason.slice(0, 70));
  }
  check('main + R2 open + dev/backlogs/CANDIDATES.md.bak -> DENY (only the surface itself, not a sibling)',
    deny(G(CONF, SURFACE + '.bak')));
  {
    const r = G(CONF, 'dev/notes.md');
    check('main + R2 open + dev/notes.md -> DENY (another .md under the same tree stays closed)', deny(r));
    check('the deny text names the surface: "plus the transfer surface dev/backlogs/CANDIDATES.md (gate 3)"',
      deny(r) && r.reason.includes(surfaceText(SURFACE)), r.reason.slice(0, 70));
  }
  check('main + R2 open + .claude/aiwf-native/aiwf.config.json -> DENY (the config never becomes writable)',
    deny(G(CONF, '.claude/aiwf-native/aiwf.config.json')));
  check('main + R2 open + .claude/aiwf-native/roles.json -> DENY',
    deny(G(CONF, '.claude/aiwf-native/roles.json')));
  {
    const r = G(REFUSED, 'dev/x.md');
    check('configured surface src/app.ts (refused) + dev/x.md -> DENY, no surface clause (no widening)',
      deny(r) && !r.reason.includes(CLAUSE), r.reason.slice(0, 70));
  }
  check('configured surface src/app.ts (refused) + src/app.ts itself -> DENY (a refused surface is not writable)',
    deny(G(REFUSED, 'src/app.ts')));

  // --- platform rows: the identity test is the HOST's path identity -------------------------------
  // No skipWhen exists on check() rows, so the expected decision is computed from process.platform.
  // (p2) allows on every platform for two different reasons - on win32 the backslash target IS the
  // configured surface, elsewhere it is one root-level `*.md` file name (the fixed allowlist) - so
  // (p2b) writes the same target in a project whose surface is another path: DENY on win32, allow
  // elsewhere, which is what proves the POSIX allow of (p2) does not come from the surface.
  const FOLD = process.platform === 'win32' || process.platform === 'darwin';
  const BACKSLASH_IS_SEPARATOR = process.platform === 'win32';
  check(`(p1) main + R2 open + DEV/backlogs/CANDIDATES.md -> ${FOLD ? 'allow' : 'DENY'} on ${process.platform} ` +
    '(case-insensitive by default on win32/darwin; another file on linux)',
    FOLD ? allow(G(CONF, 'DEV/backlogs/CANDIDATES.md')) : deny(G(CONF, 'DEV/backlogs/CANDIDATES.md')));
  check(`(p2) main + R2 open + dev\\backlogs\\CANDIDATES.md -> allow on ${process.platform} ` +
    `(${BACKSLASH_IS_SEPARATOR ? 'a separator on win32: the configured surface' :
      'a filename character here: one root-level *.md file name, the fixed allowlist, not the surface'})`,
    allow(G(CONF, 'dev\\backlogs\\CANDIDATES.md')));
  check(`(p2b) configured surface src/app.ts (refused) + dev\\backlogs\\CANDIDATES.md -> ` +
    `${BACKSLASH_IS_SEPARATOR ? 'DENY' : 'allow'} on ${process.platform} ` +
    `(${BACKSLASH_IS_SEPARATOR ? 'a separator on win32: a nested path that is not the surface' :
      'a filename character here: one root-level *.md file name, allowed without any surface'})`,
    BACKSLASH_IS_SEPARATOR ? deny(G(REFUSED, 'dev\\backlogs\\CANDIDATES.md')) : allow(G(REFUSED, 'dev\\backlogs\\CANDIDATES.md')));

  // --- fallback rows: `<plansDir>/PNP_CANDIDATES.md`, the rule copied by hand from the generator ---
  // Each row asserts the decision on the literal expected path AND that a denied code write names that
  // same path as the surface - the second half is what proves the fallback resolved, since the two
  // default-plansDir paths sit under docs/ and are allowed regardless.
  for (const [name, paths, expected, why] of [
    ['fb-configured', { plansDir: 'dev/backlogs' }, 'dev/backlogs/PNP_CANDIDATES.md', 'configured plansDir, no transferSurface'],
    ['fb-default', {}, 'docs/backlogs/PNP_CANDIDATES.md', 'plansDir absent -> the schema default docs/backlogs'],
    ['fb-blank', { plansDir: '  ' }, 'docs/backlogs/PNP_CANDIDATES.md', 'blank plansDir -> the schema default docs/backlogs'],
  ]) {
    const root = mkProject(name, paths);
    const denied = G(root, 'src/x.ts');
    check(`fallback (${why}): ${expected} -> allow, and a denied src/x.ts names it as the surface`,
      allow(G(root, expected)) && deny(denied) && denied.reason.includes(surfaceText(expected)), denied.reason.slice(0, 70));
  }

  // --- roadmap rows: `<plansDir>/ROADMAP.md`, the second one-file allow, on the surface's terms ----
  // The allow row is the change; every other row is a negative control proving it opened ONE file.
  const ROADMAP = 'dev/backlogs/ROADMAP.md';
  const ROADMAP_CLAUSE = 'plus the roadmap';
  const roadmapText = (p) => `${ROADMAP_CLAUSE} ${p} (gate 3)`;
  check('main + R2 open + dev/backlogs/ROADMAP.md -> allow (the roadmap is writable while a ticket is open)',
    allow(G(CONF, ROADMAP)));
  {
    const r = G(CONF, 'src/x.ts');
    check('the deny text names the roadmap: "plus the roadmap dev/backlogs/ROADMAP.md (gate 3)"',
      deny(r) && r.reason.includes(roadmapText(ROADMAP)), r.reason.slice(0, 70));
  }
  check('main + R2 open + dev/backlogs/x/ROADMAP.md -> DENY (only <plansDir>/ROADMAP.md, not a nested one)',
    deny(G(CONF, 'dev/backlogs/x/ROADMAP.md')));
  check('main + R2 open + dev/backlogs/ROADMAP.md.bak -> DENY (only the roadmap itself, not a sibling)',
    deny(G(CONF, ROADMAP + '.bak')));
  check('main + R2 open + dev/ROADMAP.md -> DENY (the name alone opens nothing outside <plansDir>)',
    deny(G(CONF, 'dev/ROADMAP.md')));
  {
    const r = G(UNUSABLE, ROADMAP);
    check('main + UNUSABLE state (route "R9") + the roadmap -> DENY, and the text has no roadmap clause',
      deny(r) && !r.reason.includes(ROADMAP_CLAUSE), r.reason.slice(0, 70));
  }
  {
    // The default plansDir puts the roadmap under docs/, allowed regardless - so the deny text is
    // what proves the fallback resolved.
    const denied = G(mkProject('rm-default', {}), 'src/x.ts');
    check('fallback (plansDir absent): a denied src/x.ts names docs/backlogs/ROADMAP.md as the roadmap',
      deny(denied) && denied.reason.includes(roadmapText('docs/backlogs/ROADMAP.md')), denied.reason.slice(0, 70));
  }
  {
    const r = G(mkProject('rm-claude', { plansDir: '.claude/plans' }), '.claude/plans/ROADMAP.md');
    check('plansDir .claude/plans: .claude/plans/ROADMAP.md -> DENY, no roadmap clause (never under .claude)',
      deny(r) && !r.reason.includes(ROADMAP_CLAUSE), r.reason.slice(0, 70));
  }

  // --- resolver rows: the exported resolver called directly, no hook run --------------------------
  // Requiring a hook that does not guard its entrypoint RUNS it: it would read this process's stdin
  // and exit this process with a hook decision, ending the self-check with a status not its own.
  let source = '';
  try { source = fs.readFileSync(GATE1, 'utf8'); } catch (e) { source = ''; }
  let hook = null;
  if (check('the Gate 1/3 hook guards its entrypoint (require.main === module), so requiring it runs nothing',
    /\brequire\.main === module\b/.test(source))) {
    try { hook = require(GATE1); } catch (e) { hook = null; }
  }
  if (!check('the hook exports resolveTransferSurface and isAllowlisted (these rows call the REAL resolver)',
    hook != null && typeof hook.resolveTransferSurface === 'function' && typeof hook.isAllowlisted === 'function')) return;
  const resolve = (ts) => hook.resolveTransferSurface(
    { project: { name: 'Surface' }, paths: { plansDir: 'dev/backlogs', transferSurface: ts } }, CONF);
  check('resolver control: configured dev/backlogs/CANDIDATES.md -> that same path (the rows below can pass only by refusing)',
    resolve(SURFACE) === SURFACE, JSON.stringify(resolve(SURFACE)));
  check('resolver: a padded "  dev/backlogs/CANDIDATES.md  " -> the trimmed path',
    resolve('  ' + SURFACE + '  ') === SURFACE, JSON.stringify(resolve('  ' + SURFACE + '  ')));
  const DRIVE = 'C:'; // composed so the provenance scan does not read a drive-letter path in this source
  for (const [ts, why] of [
    ['src/app.ts', 'not .md'],
    ['../x.md', 'a .. segment'],
    [DRIVE + '/x.md', 'win32-absolute'],
    ['/abs/x.md', 'posix-absolute'],
    ['.claude/agents/writer.md', 'under .claude'],
    ['./.claude/agents/writer.md', 'under .claude once normalised'],
    ['.claude./agents/writer.md', 'trailing dot stripped by Windows'],
    ['.claude /agents/writer.md', 'trailing space stripped by Windows'],
  ]) {
    const got = resolve(ts);
    check(`resolver: configured ${ts} -> null (${why})`, got === null, JSON.stringify(got));
  }
  {
    // A platform resolver row: on win32 the backslash is a separator, so this IS under .claude; on
    // every other platform it is one root file whose name holds backslashes - not under `.claude`, so
    // the resolver returns it (and the fixed allowlist reads it the same way: `isAllowlisted` splits by
    // the host's own separator, so elsewhere it is one root-level *.md file name).
    const ts = '.claude\\agents\\writer.md';
    const got = resolve(ts);
    const WIN = process.platform === 'win32';
    check(`(p3) resolver: configured ${ts} -> ${WIN ? 'null' : 'the value itself'} on ${process.platform} ` +
      '(a separator on win32; a filename character elsewhere)', WIN ? got === null : got === ts, JSON.stringify(got));
  }

  // --- roadmap resolver rows: the exported resolveRoadmap called directly -------------------------
  if (!check('the hook exports resolveRoadmap (these rows call the REAL resolver)',
    typeof hook.resolveRoadmap === 'function')) return;
  const roadmapOf = (plansDir) => hook.resolveRoadmap(
    { project: { name: 'Surface' }, paths: plansDir === undefined ? {} : { plansDir } }, CONF);
  check('roadmap resolver control: plansDir dev/backlogs -> dev/backlogs/ROADMAP.md (the rows below can pass only by refusing)',
    roadmapOf('dev/backlogs') === ROADMAP, JSON.stringify(roadmapOf('dev/backlogs')));
  check('roadmap resolver: plansDir absent -> docs/backlogs/ROADMAP.md (the schema default)',
    roadmapOf(undefined) === 'docs/backlogs/ROADMAP.md', JSON.stringify(roadmapOf(undefined)));
  check('roadmap resolver: an unusable config (null) -> null', hook.resolveRoadmap(null, CONF) === null);
  for (const [plansDir, why] of [
    ['../x', 'a .. segment'],
    [DRIVE + '/plans', 'win32-absolute'],
    ['/abs/plans', 'posix-absolute'],
    ['.claude/plans', 'under .claude'],
    ['.claude./plans', 'trailing dot stripped by Windows'],
  ]) {
    const got = roadmapOf(plansDir);
    check(`roadmap resolver: plansDir ${plansDir} -> null (${why})`, got === null, JSON.stringify(got));
  }
}

// ---------------------------------------------------------------------------
// SECTION 3b3 - Gate 3's planning folders (<plansDir>/drafts/** and <plansDir>/readiness/**)
// ---------------------------------------------------------------------------
// While a ticket is open the main session may also write every file under the two planning folders
// directly under the resolved plansDir, so a second session can draft a plan and run its readiness
// rounds beside the executing ticket. plansDir is held to the surface's containment terms (not
// absolute, no `..`, inside the project, not under `.claude`), and an unusable route state opens
// nothing. The allow rows are the change; the deny rows are the negative controls proving the folders
// did not widen into the landed plans, a name prefix, a nested folder or a traversal.
function sectionGate3Planning(tmpRoot) {
  section('GATE 3 PLANNING - the main session may write <plansDir>/drafts/** and <plansDir>/readiness/** while a ticket is open, nothing more');
  const stateOf = (route) => JSON.stringify({ ticket: 'PLANNING-FIXTURE', route });
  const mkProject = (name, paths, stateRaw) => {
    const root = path.join(tmpRoot, 'g3p-' + name);
    fs.mkdirSync(path.join(root, '.aiwf'), { recursive: true });
    fs.mkdirSync(path.join(root, '.claude', 'aiwf-native'), { recursive: true });
    fs.writeFileSync(path.join(root, '.aiwf', 'route-state.json'), stateRaw === undefined ? stateOf('R2') : stateRaw);
    const config = { project: { name: 'Planning' } };
    if (paths !== undefined) config.paths = paths;
    fs.writeFileSync(path.join(root, '.claude', 'aiwf-native', 'aiwf.config.json'), JSON.stringify(config));
    return root;
  };
  const G = (root, filePath, identity) => runHook(GATE1, Object.assign({ hook_event_name: 'PreToolUse', tool_name: 'Write',
    tool_input: { file_path: filePath, content: 'x' } }, identity || {}), root);
  const allow = (r) => r.decision === 'allow(passthrough)' && r.exit === 0;
  const deny = (r) => r.decision === 'deny' && r.exit === 0;
  const CLAUSE = 'plus the planning folders';
  const planningText = (plansDir) => `${CLAUSE} ${plansDir}/drafts/** and ${plansDir}/readiness/** (gate 3)`;
  const DRAFT = 'dev/backlogs/drafts/PX/PLAN_PX.md';

  const CONF = mkProject('configured', { plansDir: 'dev/backlogs' });
  const R3 = mkProject('r3', { plansDir: 'dev/backlogs' }, stateOf('R3'));
  const SLASH = mkProject('slash', { plansDir: 'dev/backlogs/' });
  // `route: "R9"` is a present-but-unusable state: the hook arms the guard with the plain allowlist.
  const UNUSABLE = mkProject('unusable', { plansDir: 'dev/backlogs' }, stateOf('R9'));

  // --- allow rows: the change itself --------------------------------------------------------------
  for (const [p, why] of [
    [DRAFT, 'a draft plan index'],
    ['dev/backlogs/drafts/PX/tickets/PX-001.md', 'a draft ticket, any depth'],
    ['dev/backlogs/readiness/PX/round-1.md', 'a readiness round'],
    ['dev/backlogs/readiness/PX/ledger.md', 'the readiness ledger'],
    ['dev/backlogs/readiness/PX/stamp.json', 'the readiness stamp - every file type, the folder is the unit'],
    ['./dev/backlogs/drafts/PX/x.md', 'the host resolves the ./'],
  ]) {
    check(`main + R2 open + ${p} -> allow (${why})`, allow(G(CONF, p)));
  }
  check(`main + R3 open + ${DRAFT} -> allow (both active routes)`, allow(G(R3, DRAFT)));
  check(`plansDir written dev/backlogs/ (trailing slash) + ${DRAFT} -> allow`, allow(G(SLASH, DRAFT)));
  {
    const r = G(SLASH, 'src/x.ts');
    check('plansDir dev/backlogs/: the deny text of src/x.ts names dev/backlogs/drafts/** (no double slash)',
      deny(r) && r.reason.includes(planningText('dev/backlogs')) && !r.reason.includes('//'), r.reason.slice(0, 70));
  }
  check(`WRITER + ${DRAFT} -> allow (the Writer is never gated)`,
    allow(G(CONF, DRAFT, { agent_id: 'w1', agent_type: 'writer' })));

  // --- deny rows: negative controls ---------------------------------------------------------------
  for (const [p, why] of [
    ['dev/backlogs/active/PX/PLAN_PX.md', 'landed plans stay behind the guard'],
    ['dev/backlogs/archive/001_PLAN_X.md', 'the archive stays behind the guard'],
    ['dev/backlogs/drafts.md', 'a name prefix is not the folder'],
    ['dev/backlogs/draftsX/y.md', 'a longer folder name is not the folder'],
    ['dev/backlogs/x/drafts/y.md', 'only directly under plansDir'],
    ['dev/drafts/y.md', 'the name alone opens nothing outside plansDir'],
    ['dev/backlogs/drafts/../../../src/x.ts', 'the resolved traversal lands in src/'],
    ['dev/backlogs/drafts', 'the directory itself, not a file in it'],
  ]) {
    check(`main + R2 open + ${p} -> DENY (${why})`, deny(G(CONF, p)));
  }
  {
    const r = G(UNUSABLE, DRAFT);
    check(`main + UNUSABLE state (route "R9") + ${DRAFT} -> DENY, and the text has no planning clause`,
      deny(r) && !r.reason.includes(CLAUSE), r.reason.slice(0, 70));
  }
  {
    const r = G(CONF, 'src/x.ts');
    check('the deny text names the folders: "plus the planning folders dev/backlogs/drafts/** and dev/backlogs/readiness/** (gate 3)"',
      deny(r) && r.reason.includes(planningText('dev/backlogs')), r.reason.slice(0, 70));
  }
  {
    const r = G(mkProject('claude', { plansDir: '.claude/plans' }), '.claude/plans/drafts/x.md');
    check('plansDir .claude/plans: .claude/plans/drafts/x.md -> DENY, no planning clause (never under .claude)',
      deny(r) && !r.reason.includes(CLAUSE), r.reason.slice(0, 70));
  }
  // The default plansDir puts the folders under docs/, allowed regardless - so the deny text is what
  // proves the fallback resolved.
  for (const [name, paths, why] of [
    ['default', {}, 'plansDir absent'],
    ['blank', { plansDir: '  ' }, 'blank plansDir'],
  ]) {
    const r = G(mkProject(name, paths), 'src/x.ts');
    check(`fallback (${why}): a denied src/x.ts names docs/backlogs/drafts/** and docs/backlogs/readiness/**`,
      deny(r) && r.reason.includes(planningText('docs/backlogs')), r.reason.slice(0, 70));
  }

  // --- platform rows: the folder test is the HOST's path identity ---------------------------------
  // No skipWhen exists on check() rows, so the expected decision is computed from process.platform.
  // (p2) names a .ts file: off win32 the backslash target is one root-level file name, and a .md name
  // would pass there as a root-level *.md file, whatever the folder test decided.
  const FOLD = process.platform === 'win32' || process.platform === 'darwin';
  const BACKSLASH_IS_SEPARATOR = process.platform === 'win32';
  check(`(p1) main + R2 open + DEV/backlogs/drafts/PX/x.md -> ${FOLD ? 'allow' : 'DENY'} on ${process.platform} ` +
    '(case-insensitive by default on win32/darwin; another folder on linux)',
    FOLD ? allow(G(CONF, 'DEV/backlogs/drafts/PX/x.md')) : deny(G(CONF, 'DEV/backlogs/drafts/PX/x.md')));
  check(`(p2) main + R2 open + dev\\backlogs\\drafts\\PX\\x.ts -> ${BACKSLASH_IS_SEPARATOR ? 'allow' : 'DENY'} on ` +
    `${process.platform} (a separator on win32; a filename character elsewhere: one root-level file name, not *.md)`,
    BACKSLASH_IS_SEPARATOR ? allow(G(CONF, 'dev\\backlogs\\drafts\\PX\\x.ts')) : deny(G(CONF, 'dev\\backlogs\\drafts\\PX\\x.ts')));

  // --- resolver rows: the exported resolvePlanningDirs called directly, no hook run ---------------
  // Required only behind the entrypoint guard sectionGate3Surface asserts as a row (a hook without it
  // would read this process's stdin and exit it); require() returns the module that section loaded.
  let source = '';
  try { source = fs.readFileSync(GATE1, 'utf8'); } catch (e) { source = ''; }
  let hook = null;
  if (/\brequire\.main === module\b/.test(source)) {
    try { hook = require(GATE1); } catch (e) { hook = null; }
  }
  if (!check('the hook exports resolvePlanningDirs (these rows call the REAL resolver)',
    hook != null && typeof hook.resolvePlanningDirs === 'function')) return;
  const planningOf = (plansDir) => hook.resolvePlanningDirs(
    { project: { name: 'Planning' }, paths: plansDir === undefined ? {} : { plansDir } }, CONF);
  const expected = (p) => JSON.stringify({ plansDir: p, drafts: p + '/drafts', readiness: p + '/readiness' });
  check('planning resolver control: plansDir dev/backlogs -> dev/backlogs, its drafts and readiness (the rows below can pass only by refusing)',
    JSON.stringify(planningOf('dev/backlogs')) === expected('dev/backlogs'), JSON.stringify(planningOf('dev/backlogs')));
  check('planning resolver: a padded "  dev/backlogs  " -> trimmed',
    JSON.stringify(planningOf('  dev/backlogs  ')) === expected('dev/backlogs'), JSON.stringify(planningOf('  dev/backlogs  ')));
  check('planning resolver: plansDir absent -> the schema default docs/backlogs',
    JSON.stringify(planningOf(undefined)) === expected('docs/backlogs'), JSON.stringify(planningOf(undefined)));
  check('planning resolver: a non-object config (null, an array, a string) -> null',
    hook.resolvePlanningDirs(null, CONF) === null && hook.resolvePlanningDirs([], CONF) === null &&
    hook.resolvePlanningDirs('x', CONF) === null);
  const DRIVE = 'C:'; // composed so the provenance scan does not read a drive-letter path in this source
  for (const [plansDir, why] of [
    ['../x', 'a .. segment'],
    [DRIVE + '/plans', 'win32-absolute'],
    ['/abs', 'posix-absolute'],
    ['.claude/plans', 'under .claude'],
    ['.claude./plans', 'trailing dot stripped by Windows'],
    ['.claude /plans', 'trailing space stripped by Windows'],
  ]) {
    const got = planningOf(plansDir);
    check(`planning resolver: plansDir ${plansDir} -> null (${why})`, got === null, JSON.stringify(got));
  }
}

// ---------------------------------------------------------------------------
// SECTION 3c - the config schema and its interpreter
// ---------------------------------------------------------------------------
// Both directions are asserted: the shipped schema ACCEPTS a healthy config, and it REJECTS the
// specific mistakes the interview can produce. The last three cases are the negative controls for
// this section - they break the schema and the validator themselves, because a validator that
// cannot fail (or a schema that is unreadable and treated as satisfied) would make every other
// assertion here decorative.
function sectionConfigSchema(tmpRoot) {
  section('CONFIG SCHEMA - the schema is the authority and the interpreter really enforces it');
  const dir = path.join(tmpRoot, 'schema');
  fs.mkdirSync(dir, { recursive: true });

  const schema = readJson(SCHEMA_FILE);
  if (!check('schema/aiwf.config.schema.json exists and parses', schema != null, SCHEMA_FILE)) return;
  check('the schema declares draft 2020-12', schema.$schema === 'https://json-schema.org/draft/2020-12/schema', String(schema.$schema));
  check('the schema forbids unknown top-level keys', schema.additionalProperties === false);
  check('scripts/setup/validate-config.mjs exists', fs.existsSync(VALIDATOR));

  // A fixture project, written by the same function the project-layer checks use, so "the shipped
  // schema accepts the shape this engine treats as healthy" is a real cross-check between the two.
  const fx = path.join(dir, 'fixture');
  fs.mkdirSync(fx, { recursive: true });
  writeFixture(fx, (readJson(path.join(PLUGIN_ROOT, '.claude-plugin', 'plugin.json')) || {}).version || '0.0.0');
  const goodConfig = path.join(fx, '.claude', 'aiwf-native', 'aiwf.config.json');
  {
    const r = runValidator(goodConfig);
    check('the self-check fixture config VALIDATES against the shipped schema (they cannot drift apart)',
      r.status === 0, r.status === 0 ? '' : `${r.stderr.slice(0, 220)}`);
  }

  const variant = (name, mutate) => {
    const p = path.join(dir, `${name}.json`);
    const cfg = readJson(goodConfig);
    mutate(cfg);
    fs.writeFileSync(p, JSON.stringify(cfg, null, 2));
    return p;
  };
  const rejects = (name, file, expectFragment) => {
    const r = runValidator(file);
    check(name, r.status === 1 && (!expectFragment || r.stderr.includes(expectFragment)),
      `exit ${r.status}${r.stderr ? ' - ' + r.stderr.split('\n').slice(0, 2).join(' ').slice(0, 120) : ''}`);
  };

  rejects('rejects an unknown OS channel', variant('bad-os', (c) => { c.os = 'solaris'; }), '/os');
  rejects('rejects an empty project.name', variant('no-name', (c) => { c.project.name = ''; }), '/project/name');
  rejects('rejects a missing required block', variant('no-paths', (c) => { delete c.paths; }), 'paths');
  rejects('rejects an unknown top-level key (typo protection)', variant('typo', (c) => { c.enforcment = {}; }));
  // FLIPPED in 0.2.11: a claude-hosted role on an EXACT model id is a legal config now - the
  // dispatch omits `model` for it and the rendered agent's frontmatter pin applies, as for the
  // Writer. Both roles, because the schema used to carry the conditional on each of them.
  {
    const r = runValidator(variant('exact-id', (c) => {
      c.roles.reviewer.model = 'claude-opus-5-5';
      c.roles.qa = { engine: 'claude', model: 'claude-opus-5-5', effort: 'medium' };
    }));
    check('accepts a claude-hosted Reviewer and QA pinned to an exact model id (claude-opus-5-5)',
      r.status === 0, `exit ${r.status}${r.stderr ? ' - ' + r.stderr.split('\n').slice(0, 2).join(' ').slice(0, 160) : ''}`);
  }
  // ...and the one rule that replaced the conditional, which the schema subset cannot express: a
  // Claude review row shares the ONE reviewer agent file, so an exact id there must be that file's
  // pin. Refused by claudePinErrors, at its CLI - the schema alone still ACCEPTS this config, which
  // is exactly why the rule has its own home.
  {
    const foreign = variant('foreign-row-id', (c) => {
      c.roles.reviewer.model = 'claude-opus-5-5';
      c.review.docs = { passes: 1, engine: 'claude', model: 'claude-sonnet-5' };
    });
    const schemaSays = runValidator(foreign);
    const rule = runRoleRules(foreign);
    check('rejects a Claude review row on a FOREIGN exact id (claude-sonnet-5 next to a claude-opus-5-5 Reviewer) - the Claude pin rule, not the schema',
      schemaSays.status === 0 && rule.status === 1 && rule.stderr.includes('review.docs') && rule.stderr.includes('claude-sonnet-5'),
      `schema exit ${schemaSays.status}, pin rule exit ${rule.status}${rule.stderr ? ' - ' + rule.stderr.split('\n').slice(1, 2).join(' ').slice(0, 160) : ''}`);
    const same = variant('same-row-id', (c) => {
      c.roles.reviewer.model = 'claude-opus-5-5';
      c.review.docs = { passes: 1, engine: 'claude', model: 'claude-opus-5-5' };
      c.review.code = { passes: 1, engine: 'claude', model: 'sonnet' };
    });
    const ok = runRoleRules(same);
    check('...while a Claude row on exactly the Reviewer\'s exact id, and another on a tier alias, both pass the pin rule',
      ok.status === 0, `exit ${ok.status}${ok.stderr ? ' - ' + ok.stderr.slice(0, 160) : ''}`);
  }
  rejects('rejects a codex-hosted qal switched to another engine', variant('qal-engine', (c) => { c.roles.qal.engine = 'claude'; }));
  rejects('rejects a correctionRoundsCap below 1', variant('cap0', (c) => { c.loop.correctionRoundsCap = 0; }));
  rejects('rejects a plan.ticketByteCap below 1024', variant('bytecap1023', (c) => { c.plan.ticketByteCap = 1023; }));
  rejects('rejects a scratchDir moved away from .aiwf', variant('scratch', (c) => { c.paths.scratchDir = '.scratch'; }));
  rejects('rejects a verify command with no run line', variant('cmd', (c) => { c.verify.commands = [{ name: 'unit' }]; }));

  // --- negative controls for THIS section ---------------------------------------------------
  {
    const broken = path.join(dir, 'corrupt.schema.json');
    fs.writeFileSync(broken, '{ not json ');
    const r = runValidator(goodConfig, broken);
    check('CONTROL: an unreadable schema exits 2, it is never treated as satisfied', r.status === 2, `exit ${r.status}`);
  }
  {
    // A keyword the interpreter does not implement must STOP the run. Silently ignoring it would
    // turn a real constraint into decoration - the exact failure this design refuses.
    const unsupported = path.join(dir, 'unsupported.schema.json');
    const copy = readJson(SCHEMA_FILE);
    copy.properties.os.multipleOf = 2;
    fs.writeFileSync(unsupported, JSON.stringify(copy, null, 2));
    const r = runValidator(goodConfig, unsupported);
    check('CONTROL: a schema keyword the interpreter cannot execute exits 2 (never silently ignored)',
      r.status === 2 && r.stderr.includes('unsupported schema keyword'), `exit ${r.status} - ${r.stderr.slice(0, 90)}`);
  }
  {
    // Strip the assertions out of a COPY of the validator and require the rejection to disappear.
    // If this control ever passes trivially, the rejections above were constants, not checks.
    const sabotaged = path.join(dir, 'sabotaged-validator.mjs');
    const src = readText(VALIDATOR);
    fs.writeFileSync(sabotaged, src.split('return errors;').join('return [];'));
    const badConfig = variant('control-bad', (c) => { c.os = 'solaris'; });
    const r = spawnSync(process.execPath, [sabotaged, badConfig, '--schema', SCHEMA_FILE], { encoding: 'utf8' });
    check('CONTROL: a validator stripped of its assertions stops rejecting the bad config (so the rejections above are real)',
      r.status === 0, `exit ${r.status}`);
  }
}

// ---------------------------------------------------------------------------
// SECTION 3d - the migration payload and its validator
// ---------------------------------------------------------------------------
// The manifest is not decoration: setup STAMPS its last entry as `lastMigrationApplied` on a fresh
// install, and every /pnp:update walks it. A payload with a gap, a duplicate id, a non-monotonic
// version or an unknown op type would be discovered by the runner halfway through a sequence - so
// it is validated here, at the validator's REAL entrypoint, in both directions: the shipped payload
// is accepted, and each way of breaking it is rejected.
const PAYLOAD_VALIDATOR = path.join(PLUGIN_ROOT, 'scripts', 'update', 'validate-payload.mjs');

function runPayloadValidator(root) {
  const r = spawnSync(process.execPath, [PAYLOAD_VALIDATOR, '--plugin-root', root], { encoding: 'utf8' });
  return { status: r.status, stdout: (r.stdout || '').trim(), stderr: (r.stderr || '').trim() };
}

function sectionMigrationPayload(tmpRoot) {
  section('MIGRATION PAYLOAD - the manifest, the ops, and a validator that really rejects');
  const manifestFile = path.join(PLUGIN_ROOT, 'migrations', 'index.json');
  const manifest = readJson(manifestFile);
  if (!check('migrations/index.json exists and parses', Array.isArray(manifest), manifestFile)) return;
  check('the manifest is a non-empty ordered array', manifest.length > 0, `${manifest.length} entries`);
  // The FIRST entry is the id every v0.1 installation carries as lastMigrationApplied. Renaming it
  // would break the "lastMigrationApplied exists in the manifest" invariant for every one of them.
  check('the first entry is 0001_initial (the id every v0.1 install already carries)',
    manifest[0] && manifest[0].id === '0001_initial', manifest[0] ? String(manifest[0].id) : 'no first entry');
  const pluginVersion = (readJson(path.join(PLUGIN_ROOT, '.claude-plugin', 'plugin.json')) || {}).version;
  check('the LAST entry targets the payload version (no unapplied-migration/version disagreement)',
    manifest[manifest.length - 1] && manifest[manifest.length - 1].targetPluginVersion === pluginVersion,
    `${manifest[manifest.length - 1] && manifest[manifest.length - 1].targetPluginVersion} vs ${pluginVersion}`);
  check('scripts/update/validate-payload.mjs exists', fs.existsSync(PAYLOAD_VALIDATOR));
  {
    const r = runPayloadValidator(PLUGIN_ROOT);
    check('the shipped payload passes the validator at its real entrypoint (exit 0)', r.status === 0,
      r.status === 0 ? r.stdout : `exit ${r.status} - ${r.stderr.split('\n').slice(0, 3).join(' | ').slice(0, 200)}`);
  }
  // --- the controls: each way of breaking a payload must be REJECTED ------------------------
  const dir = path.join(tmpRoot, 'payload');
  fs.mkdirSync(dir, { recursive: true });
  const variant = (name, mutate) => {
    const root = path.join(dir, name);
    fs.mkdirSync(path.join(root, '.claude-plugin'), { recursive: true });
    fs.copyFileSync(path.join(PLUGIN_ROOT, '.claude-plugin', 'plugin.json'), path.join(root, '.claude-plugin', 'plugin.json'));
    copyTree(path.join(PLUGIN_ROOT, 'migrations'), path.join(root, 'migrations'));
    copyTree(path.join(PLUGIN_ROOT, 'templates'), path.join(root, 'templates'));
    mutate(root);
    return root;
  };
  const addMigration = (root, id, version, operations) => {
    const m = readJson(path.join(root, 'migrations', 'index.json'));
    m.push({ id, targetPluginVersion: version });
    fs.writeFileSync(path.join(root, 'migrations', 'index.json'), JSON.stringify(m, null, 2) + '\n');
    fs.mkdirSync(path.join(root, 'migrations', id), { recursive: true });
    fs.writeFileSync(path.join(root, 'migrations', id, 'ops.json'),
      JSON.stringify({ migration: id, targetPluginVersion: version, operations }, null, 2) + '\n');
    fs.writeFileSync(path.join(root, 'migrations', id, 'NOTES.md'), `# ${id}\n\ncontrol fixture\n`);
  };
  const setVersion = (root, version) => {
    const j = readJson(path.join(root, '.claude-plugin', 'plugin.json'));
    j.version = version;
    fs.writeFileSync(path.join(root, '.claude-plugin', 'plugin.json'), JSON.stringify(j, null, 2) + '\n');
  };
  const rejects = (name, root, fragment) => {
    const r = runPayloadValidator(root);
    check(`CONTROL: ${name} is REJECTED`, r.status === 1 && (!fragment || r.stderr.includes(fragment)),
      `exit ${r.status} - ${r.stderr.split('\n').slice(0, 3).join(' | ').slice(0, 180)}`);
  };

  // Every mutation below is expressed RELATIVE to the manifest it found, never against literal ids
  // or versions: this section also runs against a payload copy carrying extra migrations (the update
  // suite points it at one), and a control that only breaks a one-entry manifest would pass there by
  // accident - which is the definition of a vacuous control.
  const pad = (n) => String(n).padStart(4, '0');
  const bumpMinor = (v) => { const [a, b] = String(v).split('.').map(Number); return `${a}.${b + 1}.0`; };
  const count = manifest.length;
  const firstId = manifest[0].id;
  const writeOps = (root, id, operations) => {
    const entry = readJson(path.join(root, 'migrations', 'index.json')).find((e) => e.id === id);
    fs.writeFileSync(path.join(root, 'migrations', id, 'ops.json'),
      JSON.stringify({ migration: id, targetPluginVersion: entry.targetPluginVersion, operations }, null, 2) + '\n');
  };

  rejects('a gap in the numeric sequence', variant('gap', (root) => {
    addMigration(root, `${pad(count + 2)}_gap`, bumpMinor(pluginVersion), []);
    setVersion(root, bumpMinor(pluginVersion));
  }), 'position');
  rejects('a duplicate migration id', variant('dup', (root) => {
    const m = readJson(path.join(root, 'migrations', 'index.json'));
    m.push({ id: firstId, targetPluginVersion: bumpMinor(pluginVersion) });
    fs.writeFileSync(path.join(root, 'migrations', 'index.json'), JSON.stringify(m, null, 2) + '\n');
    setVersion(root, bumpMinor(pluginVersion));
  }), 'DUPLICATE');
  rejects('a non-monotonic version', variant('nonmono', (root) => {
    addMigration(root, `${pad(count + 1)}_back`, '0.0.0', []);
    setVersion(root, '0.0.0');
  }), 'strictly monotonic');
  rejects('a last entry that is not the payload version', variant('lastver', (root) => {
    addMigration(root, `${pad(count + 1)}_ahead`, bumpMinor(pluginVersion), []);
  }), 'LAST manifest entry');
  rejects('an orphan migration directory with no manifest entry', variant('orphan', (root) => {
    const id = `${pad(count + 5)}_orphan`;
    fs.mkdirSync(path.join(root, 'migrations', id), { recursive: true });
    fs.writeFileSync(path.join(root, 'migrations', id, 'ops.json'),
      JSON.stringify({ migration: id, targetPluginVersion: '9.9.9', operations: [] }, null, 2) + '\n');
    fs.writeFileSync(path.join(root, 'migrations', id, 'NOTES.md'), '# orphan\n');
  }), 'SILENTLY never run');
  rejects('an unknown op type', variant('unknownop', (root) => {
    writeOps(root, firstId, [{ op: 'delete-everything', file: 'x' }]);
  }), 'unknown op type');
  rejects('an unknown field on a known op', variant('unknownfield', (root) => {
    writeOps(root, firstId, [{ op: 'note', id: 'x', text: 'y', docRefs: [], sneaky: true }]);
  }), 'unknown field');
  rejects('a file path that escapes the project', variant('traversal', (root) => {
    writeOps(root, firstId, [{ op: 'rerender-managed-region', file: '../outside.md', region: null, template: 'templates/roles.json.tmpl' }]);
  }), 'traverse upwards');
  // The two optional fields of a re-render answer the SAME question - what happens to an artifact
  // this installation has no record of - in opposite directions, so an op carrying both has not
  // decided. No precedence is defined between them; the pair is refused, and this is the control
  // that proves the refusal is real rather than a sentence in the README.
  rejects('a rerender op carrying BOTH ifRecorded and createIfAbsent', variant('bothfields', (root) => {
    writeOps(root, firstId, [{
      op: 'rerender-managed-region', file: '.claude/aiwf-native/ORCHESTRATOR.md', region: null,
      template: 'templates/ORCHESTRATOR.md.tmpl', ifRecorded: true, createIfAbsent: true,
    }]);
  }), 'rerender-managed-region: ifRecorded and createIfAbsent are mutually exclusive (skip versus create/refuse for an unrecorded artifact) - carry one of them');
  // The same field on a REGION op: a region is a span inside a file, and the field's premise is that
  // no file is there - so there is no subject to create and no defined splice. Refused by the
  // validator, and this is the control that the refusal is real.
  rejects('createIfAbsent on a region-scoped rerender op', variant('regioncreate', (root) => {
    writeOps(root, firstId, [{
      op: 'rerender-managed-region', file: 'CLAUDE.md', region: 'aiwf-core',
      template: 'templates/CLAUDE.md.tmpl#aiwf-core', createIfAbsent: true,
    }]);
  }), 'rerender-managed-region: createIfAbsent applies to whole-file artifacts only (region must be null) - a region cannot be created into a file that does not exist.');
  // The template FILE is there and the REGION is not: existence alone would let this through, and it
  // would then resolve to nothing halfway through a migration.
  rejects('a template reference naming a region the template does not carry', variant('badregion', (root) => {
    writeOps(root, firstId, [{ op: 'rerender-managed-region', file: 'CLAUDE.md', region: 'aiwf-core', template: 'templates/CLAUDE.md.tmpl#definitely-not-a-region' }]);
  }), 'names a region the template does not carry');
  rejects('a manifest version with a leading zero', variant('leadingzero', (root) => {
    const m = readJson(path.join(root, 'migrations', 'index.json'));
    m[m.length - 1].targetPluginVersion = `0${m[m.length - 1].targetPluginVersion}`;
    fs.writeFileSync(path.join(root, 'migrations', 'index.json'), JSON.stringify(m, null, 2) + '\n');
  }), 'plain MAJOR.MINOR.PATCH');
  // A payload version that cannot be ordered is a payload DEFECT (exit 1), not a run that could not
  // start (exit 2): the difference is what the operator is told to go and fix.
  rejects('a payload version that is not a plain triple', variant('badpayloadversion', (root) => {
    const j = readJson(path.join(root, '.claude-plugin', 'plugin.json'));
    j.version = `${j.version}-rc.1`;
    fs.writeFileSync(path.join(root, '.claude-plugin', 'plugin.json'), JSON.stringify(j, null, 2) + '\n');
  }), 'plugin.json declares version');
  rejects('a missing ops.json', variant('noops', (root) => {
    fs.rmSync(path.join(root, 'migrations', firstId, 'ops.json'));
  }), 'ops.json is missing');
}

// ---------------------------------------------------------------------------
// SECTION 4 - hook wiring (the plugin's own hooks.json)
// ---------------------------------------------------------------------------
// The two counted facts, as a pure function of a hooks.json object, so the numbers can be sabotaged
// on a COPY and shown to move. A count asserted only against the real file is a number nobody has
// ever seen be wrong.
function hookWiringCounts(hooks) {
  const raw = JSON.stringify((hooks && hooks.hooks) || {});
  return {
    scripts: (raw.match(/pretooluse-[a-z-]+\.js|userpromptsubmit-[a-z-]+\.js/g) || []).length,
    pluginRoot: (raw.match(/\$\{CLAUDE_PLUGIN_ROOT\}/g) || []).length,
  };
}

function sectionHookWiring() {
  section('HOOK WIRING - exactly the three enforcement hooks, on the right matchers');
  const hooksFile = path.join(PLUGIN_ROOT, 'hooks', 'hooks.json');
  const hooks = readJson(hooksFile);
  if (!check('hooks/hooks.json parses as JSON', hooks != null)) return;
  const raw = JSON.stringify(hooks.hooks || {});
  check('Gate 1 (pretooluse-mutation-guard.js) wired', raw.includes('pretooluse-mutation-guard.js'));
  check('Gate 2 (pretooluse-dispatch-gate.js) wired', raw.includes('pretooluse-dispatch-gate.js'));
  check('Gate 4 (pretooluse-git-verb-guard.js) wired', raw.includes('pretooluse-git-verb-guard.js'));
  const counts = hookWiringCounts(hooks);
  check('exactly three enforcement hook scripts wired (nothing else crept in)', counts.scripts === 3, `${counts.scripts} wired`);
  check('hook commands resolve through ${CLAUDE_PLUGIN_ROOT} (payload-relative, not project-relative)',
    counts.pluginRoot === 3, `${counts.pluginRoot} of 3`);
  const entries = (hooks.hooks && Array.isArray(hooks.hooks.PreToolUse)) ? hooks.hooks.PreToolUse : [];
  const g1 = entries.find((e) => JSON.stringify(e.hooks || []).includes('pretooluse-mutation-guard.js'));
  const g2 = entries.find((e) => JSON.stringify(e.hooks || []).includes('pretooluse-dispatch-gate.js'));
  const g4 = entries.find((e) => JSON.stringify(e.hooks || []).includes('pretooluse-git-verb-guard.js'));
  check('Gate 1 matcher covers the whole Edit/Write tool class',
    !!g1 && ['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].every((t) => String(g1.matcher).includes(t)),
    g1 ? `matcher=${JSON.stringify(g1.matcher)}` : 'entry not found');
  // Empirically the subagent-dispatch tool_name is "Agent" (the SDK reports the same call as
  // "Task" elsewhere). A word matcher is an EXACT match, so a wrong string silently disables the
  // whole gate without failing anything else.
  check('Gate 2 matcher is exactly "Agent" (the real subagent-dispatch tool name)',
    !!g2 && g2.matcher === 'Agent', g2 ? `matcher=${JSON.stringify(g2.matcher)}` : 'entry not found');
  // BOTH shell tools, in the documented EXACT-LIST form. A matcher built only from letters, digits,
  // `_`, `-`, space, `,` and `|` is an alternation LIST, not a regex, so the string is the contract:
  // drop one alternative and the whole ask list is silently ungated on that tool, with nothing else
  // in the suite going red. The rule mirror in templates/settings.ask-ruleset.json is the other half
  // and is asserted in the Gate 4 section.
  check('Gate 4 matcher is exactly "Bash|PowerShell" (both shell tools the harness exposes)',
    !!g4 && g4.matcher === 'Bash|PowerShell', g4 ? `matcher=${JSON.stringify(g4.matcher)}` : 'entry not found');
  check('all three wired hook files exist on disk',
    fs.existsSync(GATE1) && fs.existsSync(GATE2) && fs.existsSync(GATE4));
  // The control for the two counts: the same function over a copy with the Gate 4 entry removed
  // must report 2 and 2, so neither number is a constant that happens to match.
  {
    const stripped = JSON.parse(JSON.stringify(hooks));
    stripped.hooks.PreToolUse = (stripped.hooks.PreToolUse || [])
      .filter((e) => !JSON.stringify(e.hooks || []).includes('pretooluse-git-verb-guard.js'));
    const c = hookWiringCounts(stripped);
    check('the wiring counts really count (a copy with Gate 4 removed reports 2 scripts and 2 plugin-root references)',
      c.scripts === 2 && c.pluginRoot === 2, `${c.scripts} scripts / ${c.pluginRoot} refs`);
  }
  // A HOOK THAT CANNOT START (D-05 (d)). The two DENY-direction hooks carry `onFailure: "block"` on
  // their command object, so a missing interpreter blocks the call instead of letting it through;
  // the Gate 2 command object carries NONE, because a block there would flip its ASK direction. What
  // the host does with the key is not observable from here (the honest limit is docs/LOOP.md's) -
  // this asserts the shipped contract, with a control per way it could be wrong on a patched copy.
  {
    const shape = onFailureShape(hooks);
    check('onFailure "block" stands on exactly the Gate 1/3 and the Gate 4 command objects, and is ABSENT on Gate 2',
      onFailureShapeOk(shape), JSON.stringify(shape));
    const patched = (mutate) => { const copy = JSON.parse(JSON.stringify(hooks)); mutate(copy); return onFailureShape(copy); };
    const cmdOf = (h, script) => ((h.hooks.PreToolUse || []).find((e) => JSON.stringify(e.hooks || []).includes(script)) || { hooks: [{}] }).hooks[0];
    const controls = [
      ['Gate 2 given onFailure "block" (its ASK direction flipped)', (h) => { cmdOf(h, 'pretooluse-dispatch-gate.js').onFailure = 'block'; }],
      ['Gate 4 without onFailure', (h) => { delete cmdOf(h, 'pretooluse-git-verb-guard.js').onFailure; }],
      ['Gate 1/3 without onFailure', (h) => { delete cmdOf(h, 'pretooluse-mutation-guard.js').onFailure; }],
      ['Gate 4\'s value changed from "block"', (h) => { cmdOf(h, 'pretooluse-git-verb-guard.js').onFailure = 'continue'; }],
      ['Gate 1/3\'s key moved from the command object to its matcher entry', (h) => {
        const e = (h.hooks.PreToolUse || []).find((x) => JSON.stringify(x.hooks || []).includes('pretooluse-mutation-guard.js'));
        delete e.hooks[0].onFailure; e.onFailure = 'block';
      }],
    ];
    for (const [label, mutate] of controls) {
      const s = patched(mutate);
      check(`the onFailure contract can FAIL: ${label} on a copy -> reported`, !onFailureShapeOk(s), JSON.stringify(s));
    }
  }
}

// The `onFailure` value on each gate's COMMAND object ('(absent)' when the object has no such key,
// '(no command)' when the gate is not wired), plus every occurrence of the key in the file - so a
// copy at the matcher level, or on a fourth object, cannot hide behind three correct lookups.
function onFailureShape(hooks) {
  const entries = (hooks && hooks.hooks && Array.isArray(hooks.hooks.PreToolUse)) ? hooks.hooks.PreToolUse : [];
  const of = (script) => {
    for (const e of entries) {
      for (const c of (Array.isArray(e.hooks) ? e.hooks : [])) {
        if (c && typeof c.command === 'string' && c.command.includes(script)) {
          return Object.prototype.hasOwnProperty.call(c, 'onFailure') ? c.onFailure : '(absent)';
        }
      }
    }
    return '(no command)';
  };
  return {
    gate13: of('pretooluse-mutation-guard.js'),
    gate2: of('pretooluse-dispatch-gate.js'),
    gate4: of('pretooluse-git-verb-guard.js'),
    keys: (JSON.stringify(hooks || {}).match(/"onFailure":/g) || []).length,
  };
}
const onFailureShapeOk = (s) => s.gate13 === 'block' && s.gate4 === 'block' && s.gate2 === '(absent)' && s.keys === 2;

// ---------------------------------------------------------------------------
// SECTION - the marketplace manifest
// ---------------------------------------------------------------------------
// The repository is its own marketplace (`/plugin marketplace add <repo>`): one manifest, one plugin
// entry, `source: "./"`. The entry deliberately carries NO version - plugin.json is the single
// source of the version, and Claude Code picks up an update only when THAT value changes; a second
// copy in the marketplace entry is a second place to forget.
const MKT_FILES = ['plugin.json', 'marketplace.json'];
function marketplaceFindings(pluginRoot) {
  const out = [];
  const add = (id, name, ok, detail) => { out.push({ id, name, ok: !!ok, detail: detail || '' }); return !!ok; };
  const file = path.join(pluginRoot, '.claude-plugin', 'marketplace.json');
  const pluginJson = readJson(path.join(pluginRoot, '.claude-plugin', 'plugin.json')) || {};
  const raw = readText(file);
  if (!add('marketplace-file', '.claude-plugin/marketplace.json exists', raw !== null)) return out;
  let m = null;
  try { m = JSON.parse(raw); } catch (e) { m = null; }
  if (!add('marketplace-json', 'marketplace.json parses as a JSON object', isPlainObject(m))) return out;
  add('marketplace-name', 'the marketplace has a string name', typeof m.name === 'string' && m.name.length > 0, `name=${JSON.stringify(m.name)}`);
  add('marketplace-owner', 'the marketplace names its owner (owner.name)',
    isPlainObject(m.owner) && typeof m.owner.name === 'string' && m.owner.name.length > 0);
  const plugins = Array.isArray(m.plugins) ? m.plugins : [];
  if (!add('marketplace-single', 'exactly one plugin entry', plugins.length === 1 && isPlainObject(plugins[0]), `${plugins.length} entries`)) return out;
  const entry = plugins[0];
  add('marketplace-entry-name', 'the entry name equals plugin.json name', entry.name === pluginJson.name,
    `entry=${JSON.stringify(entry.name)} plugin.json=${JSON.stringify(pluginJson.name)}`);
  add('marketplace-entry-source', 'the entry source is exactly "./" (the repo IS the plugin)', entry.source === './', `source=${JSON.stringify(entry.source)}`);
  const hasVersion = Object.prototype.hasOwnProperty.call(entry, 'version');
  add('marketplace-entry-noversion', 'the entry carries NO version (plugin.json is the only version source)',
    !hasVersion, hasVersion ? `version=${JSON.stringify(entry.version)}` : 'absent');
  return out;
}
const mktMutate = (r, fn) => mutateJson(r, ['.claude-plugin', 'marketplace.json'], fn);
const MARKETPLACE_CONTROLS = [
  { id: 'marketplace-file', label: 'marketplace.json deleted',
    apply: (r) => fs.rmSync(path.join(r, '.claude-plugin', 'marketplace.json')) },
  { id: 'marketplace-json', label: 'marketplace.json corrupted',
    apply: (r) => fs.writeFileSync(path.join(r, '.claude-plugin', 'marketplace.json'), '{ not json ') },
  { id: 'marketplace-name', label: 'the marketplace name removed', apply: (r) => mktMutate(r, (m) => { delete m.name; }) },
  { id: 'marketplace-owner', label: 'owner.name removed', apply: (r) => mktMutate(r, (m) => { m.owner = {}; }) },
  { id: 'marketplace-single', label: 'a second plugin entry added',
    apply: (r) => mktMutate(r, (m) => { m.plugins.push({ name: 'other', source: './' }); }) },
  { id: 'marketplace-entry-name', label: 'the entry name differs from plugin.json',
    apply: (r) => mktMutate(r, (m) => { m.plugins[0].name = 'not-the-plugin'; }) },
  { id: 'marketplace-entry-source', label: 'the entry source points elsewhere',
    apply: (r) => mktMutate(r, (m) => { m.plugins[0].source = './plugin'; }) },
  { id: 'marketplace-entry-noversion', label: 'a version smuggled into the entry',
    apply: (r) => mktMutate(r, (m) => { m.plugins[0].version = '0.0.1'; }) },
];
function copyMarketplaceFiles(from, to) {
  fs.mkdirSync(path.join(to, '.claude-plugin'), { recursive: true });
  for (const f of MKT_FILES) fs.copyFileSync(path.join(from, '.claude-plugin', f), path.join(to, '.claude-plugin', f));
}

function sectionMarketplace(tmpRoot) {
  section('MARKETPLACE - the repo is its own marketplace (local checkout or GitHub), and plugin.json is the only version source');
  for (const f of marketplaceFindings(PLUGIN_ROOT)) check(f.name, f.ok, f.detail);

  section('MARKETPLACE CONTROLS - each of those assertions is proven able to FAIL');
  const base = path.join(tmpRoot, 'mkt-base');
  copyMarketplaceFiles(PLUGIN_ROOT, base);
  const pristine = marketplaceFindings(base);
  check('the control copy is clean before any sabotage', pristine.every((f) => f.ok), `${pristine.length} checks`);
  let i = 0;
  const covered = new Set();
  for (const m of MARKETPLACE_CONTROLS) {
    const broken = path.join(tmpRoot, `mkt-neg-${i += 1}`);
    copyMarketplaceFiles(base, broken);
    try { m.apply(broken); } catch (e) { check(`control could be applied: ${m.label}`, false, String(e.message)); continue; }
    const target = marketplaceFindings(broken).find((f) => f.id === m.id);
    if (!target) { check(`control "${m.label}" targets a live check (id "${m.id}")`, false, 'no check with that id was produced'); continue; }
    covered.add(m.id);
    check(`sabotage detected [${m.id}]: ${m.label}`, target.ok === false, target.ok ? 'still PASS - the check is vacuous' : 'FAIL as required');
    try { fs.rmSync(broken, { recursive: true, force: true }); } catch (e) { /* best-effort */ }
  }
  for (const id of pristine.filter((f) => !covered.has(f.id)).map((f) => f.id)) {
    note(`no negative control for marketplace check "${id}"`, 'no control defined - add one or state why it cannot fail');
  }
}

// ---------------------------------------------------------------------------
// SECTION 5 - Codex wrapper flag locks (static source checks)
// ---------------------------------------------------------------------------
function sectionWrappers(tmpRoot) {
  section('WRAPPERS - locked flags, stdin / brief-file delivery, no hardcoded model or project root');
  const PS = path.join(PLUGIN_ROOT, 'scripts', 'native', 'ps');
  const src = (f) => readText(path.join(PS, f));
  const reviewSrc = src('codex-review.ps1');
  const qaSrc = src('codex-qa.ps1');
  const qalSrc = src('codex-qal.ps1');
  const resolverSrc = readText(RESOLVER);

  // Flags are checked against the `$codexArgs = @( ... )` array ONLY - the security comments in the
  // headers cite the forbidden flags by name, so checking the whole file would false-match those.
  // Close on the array's REAL terminator (a `)` at the start of a line, CRLF-safe): an argument
  // value contains an inline `)` in `model_reasoning_effort=$($role.effort)`.
  const argBlock = (s) => { const m = s ? /\$codexArgs\s*=\s*@\(([\s\S]*?)[\r\n]+\)/.exec(s) : null; return m ? m[1] : ''; };
  // Every flag assertion is an EXACT ARGV PAIR, never a bare word. A bare-word check passes on the
  // word wherever it appears - including inside a comment that happens to sit in the args block -
  // so a wrapper could be switched to `workspace-write` while a stale `# ... read-only ...` comment
  // kept the check green. The pair regexes below match only real, adjacent argv atoms.
  const SANDBOX_PAIR = (value) => new RegExp(`'--sandbox'\\s*,\\s*'${value}'`);
  const EFFORT_PAIR = /'-c'\s*,\s*"model_reasoning_effort=\$\(\$role\.effort\)"/;
  const MODEL_PAIR = /'-m'\s*,\s*\$role\.model\b/;
  const EXEC_FIRST = /^\s*(?:#[^\n]*\n\s*)*'exec'\s*,/;
  const POSITIONAL = /@codexArgs\s+\$Prompt|\$Prompt\s+@codexArgs|codex\s+@codexArgs\s+"?\$Prompt/;
  const STDIN = /\$Prompt\s*\|\s*&\s*codex\s+@codexArgs/;
  // The review and QA wrappers run codex through the capture helper (GATES D-12): the prompt is
  // still piped, and the codex argv is everything after the helper's own `--`.
  const STDIN_CAPTURE = /\$Prompt\s*\|\s*&\s*node\s+\$CaptureHelper\s+--log\s+\$LogFile\s+--\s+@codexArgs/;
  const LAST_MESSAGE_PAIR = /'-o'\s*,\s*\$LastFile\s*$/;
  // Assert the CONSECUTIVE argv PAIR, not the bare literal: deleting the `'-c',` token would leave
  // the value orphaned and the flag inert, yet a bare-literal check would still pass.
  const APPROVAL_PIN = /'-c'\s*,\s*'approval_policy=never'/;
  // Generalized negatives (the reference implementation hardcoded one model id and one repo path):
  // the model must come from the resolver, and no wrapper may bake an absolute filesystem path into
  // the args it hands the engine.
  const QUOTED_MODEL = /'-m'\s*,\s*['"]/;
  const ABSOLUTE_PATH_LITERAL = /['"][A-Za-z]:[\\/]|['"]\/(?:home|Users|mnt|opt|var)\//;
  const MANDATORY_PROJECT_ROOT = /\[Parameter\(Mandatory\)\]\[string\]\s*\$ProjectRoot/;
  const PASSES_ROLES_PATH = /-RolesPath\s+\$rolesPath/;

  // ASCII-only: PowerShell 5.1 mis-decodes non-ASCII bytes in a script it is asked to run, so a
  // stray dash or quote character can break the wrapper on a stock Windows host.
  for (const f of fs.readdirSync(PS).filter((n) => n.endsWith('.ps1'))) {
    const buf = fs.readFileSync(path.join(PS, f));
    let bad = -1;
    for (let i = 0; i < buf.length; i++) { if (buf[i] > 0x7f) { bad = i; break; } }
    check(`${f} is ASCII-only (PowerShell 5.1 compatibility)`, bad === -1,
      bad === -1 ? `${buf.length} bytes` : `first non-ASCII byte 0x${buf[bad].toString(16)} at offset ${bad}`);
  }

  for (const [name, s, role] of [['codex-review.ps1', reviewSrc, 'reviewer'], ['codex-qa.ps1', qaSrc, 'qa']]) {
    if (!check(`${name} exists`, s != null)) continue;
    const args = argBlock(s);
    check(`${name} opens the argv with the 'exec' atom`, EXEC_FIRST.test(args), args.split('\n')[0].trim());
    check(`${name} pins the '--sandbox','read-only' argv PAIR (not the bare word)`, SANDBOX_PAIR('read-only').test(args));
    check(`${name} pins the '-c','approval_policy=never' pair`, APPROVAL_PIN.test(args));
    check(`${name} argv contains NO danger-full-access atom`, !SANDBOX_PAIR('danger-full-access').test(args));
    check(`${name} argv contains NO --dangerously-bypass atom`, !/'--dangerously-bypass[a-z-]*'/.test(args));
    check(`${name} argv contains NO --ignore-user-config atom`, !/'--ignore-user-config'/.test(args));
    check(`${name} delivers the prompt via stdin, through the capture helper, with the codex argv after its \`--\``, STDIN_CAPTURE.test(s));
    check(`${name} closes the cold argv with the '-o',$LastFile pair (codex writes its final message to the run's own file)`, LAST_MESSAGE_PAIR.test(args));
    check(`${name} has NO positional prompt`, !POSITIONAL.test(s));
    check(`${name} exits 2 on an empty prompt`, s.includes('exit 2'));
    check(`${name} takes -C from the caller's $ProjectRoot, never a baked-in path`,
      /'-C',\s*\$ProjectRoot/.test(args) && !ABSOLUTE_PATH_LITERAL.test(args));
    check(`${name} declares -ProjectRoot Mandatory`, MANDATORY_PROJECT_ROOT.test(s));
    check(`${name} resolves the ${role} role through the resolver entrypoint with -RolesPath`,
      /aiwf-roles\.ps1/.test(s) && new RegExp(`-Role\\s+${role}\\b`).test(s) && PASSES_ROLES_PATH.test(s));
    check(`${name} passes the resolved model as the '-m',$role.model pair`, MODEL_PAIR.test(args));
    check(`${name} does NOT hardcode a model literal in -m`, !QUOTED_MODEL.test(args));
    check(`${name} exits 2 when the resolved engine is not codex`, /\$role\.engine\s+-ne\s+'codex'/.test(s));
    check(`${name} pins the '-c',"model_reasoning_effort=$($role.effort)" pair`, EFFORT_PAIR.test(args));
  }

  // The review wrapper is CLASS-AWARE: /pnp:review passes the ticket's class on every invocation,
  // and the wrapper must hand it to the resolver so the -m model and the effort atom come from that
  // ROW. Asserted on the source because the flags of that resolver call decide which engine gets
  // paid: a -Class parameter that is declared and then never forwarded would silently review a
  // docs-class diff on the code row's host.
  if (reviewSrc != null) {
    check('codex-review.ps1 declares the optional -Class parameter', /\[string\]\s*\$Class/.test(reviewSrc));
    check('codex-review.ps1 FORWARDS -Class to the resolver (declared is not forwarded)',
      /-Role\s+reviewer\s+-Class\s+\$Class\s+-RolesPath\s+\$rolesPath/.test(reviewSrc));
    check('codex-review.ps1 still has a classless resolver call (the flag is optional, not required)',
      /-Role\s+reviewer\s+-RolesPath\s+\$rolesPath\s+-AsJson/.test(reviewSrc));
    check('codex-review.ps1 branches on whether -Class was SUPPLIED, never on its value',
      /\$HasClass\s*=\s*\$PSBoundParameters\.ContainsKey\('Class'\)/.test(reviewSrc)
      && /if\s*\(\$HasClass\)\s*\{/.test(reviewSrc)
      && !/IsNullOrWhiteSpace\(\$Class\)/.test(reviewSrc));
  }

  // THE CLASS BRANCH, EXECUTED on this channel too. There is no recording `codex` stub for the
  // PowerShell wrapper (that harness exists only on the bash side), so the branch is proven by its
  // REFUSAL MESSAGE instead - which is stronger than it sounds: the fixture resolves every host to
  // `claude`, so the wrapper always exits 2 before reaching codex, and the three branches name three
  // different things. A classless call cannot produce "review class 'docs'", and a wrapper that
  // degraded `-Class ''` into the classless path cannot produce "not a review class".
  if (PWSH && tmpRoot) {
    const dir = fs.mkdtempSync(path.join(tmpRoot, 'ps-exec-'));
    fs.mkdirSync(path.join(dir, '.claude', 'aiwf-native'), { recursive: true });
    const claude = { engine: 'claude', model: 'fable', effort: 'high' };
    fs.writeFileSync(path.join(dir, '.claude', 'aiwf-native', 'roles.json'), JSON.stringify({
      reviewer: claude, qa: claude, qal: Object.assign({ enabled: false }, claude),
      review: {
        plan: { passes: 2, ...claude }, code: { passes: 1, ...claude }, docs: { passes: 1, ...claude },
      },
    }));
    const wrapper = path.join(PLUGIN_ROOT, 'scripts', 'native', 'ps', 'codex-review.ps1');
    const run = (extra) => {
      const r = spawnSync(PWSH, ['-NoProfile', '-File', wrapper, '-ProjectRoot', dir, '-Prompt', 'probe', ...extra], { encoding: 'utf8' });
      return { status: r.status, err: ((r.stderr || '') + (r.stdout || '')).replace(/\r/g, '') };
    };
    const plain = run([]);
    check('codex-review.ps1 EXECUTED without -Class: it resolves the ROLE (exit 2, message names the role)',
      plain.status === 2 && /role 'reviewer' resolves to engine 'claude'/.test(plain.err),
      `exit ${plain.status}: ${firstLine(plain.err)}`);
    const classed = run(['-Class', 'docs']);
    check('codex-review.ps1 EXECUTED with -Class docs: it resolves the ROW (exit 2, message names the class)',
      classed.status === 2 && /review class 'docs' resolves to engine 'claude'/.test(classed.err),
      `exit ${classed.status}: ${firstLine(classed.err)}`);
    const empty = run(['-Class', '']);
    check('codex-review.ps1 EXECUTED with -Class "": refused by the resolver (exit 2), never the classless host',
      empty.status === 2 && /is not a review class/.test(empty.err)
      && !/role 'reviewer' resolves/.test(empty.err),
      `exit ${empty.status}: ${firstLine(empty.err)}`);
  }

  if (check('codex-qal.ps1 exists', qalSrc != null)) {
    const args = argBlock(qalSrc);
    check('qal opens the argv with the \'exec\' atom', EXEC_FIRST.test(args), args.split('\n')[0].trim());
    check('qal pins the \'--sandbox\',\'danger-full-access\' argv PAIR', SANDBOX_PAIR('danger-full-access').test(args));
    check("qal pins the '-c','approval_policy=never' pair", APPROVAL_PIN.test(args));
    check('qal argv contains NO --dangerously-bypass atom', !/'--dangerously-bypass[a-z-]*'/.test(args));
    check('qal argv contains NO --ignore-user-config atom', !/'--ignore-user-config'/.test(args));
    check('qal does NOT reintroduce a restrictive --sandbox pair',
      !SANDBOX_PAIR('read-only').test(args) && !SANDBOX_PAIR('workspace-write').test(args));
    check('qal -C targets the per-run scratch, never a baked-in path',
      /'-C',\s*\$Scratch/.test(args) && !ABSOLUTE_PATH_LITERAL.test(args));
    check('qal never passes $ProjectRoot to codex (the repo is never the cwd)', !/'-C',\s*\$ProjectRoot/.test(args));
    check('qal delivers the prompt via stdin', STDIN.test(qalSrc));
    check('qal has NO positional prompt', !POSITIONAL.test(qalSrc));
    check('qal exits 2 on an empty prompt', qalSrc.includes('exit 2'));
    check('qal generates a per-run GUID for the scratch dir', /\[guid\]::NewGuid\(\)/.test(qalSrc));
    // A truncated GUID shrinks the space and, paired with -Force, permits a reusable path.
    check('qal uses the FULL GUID (no Substring truncation)', !/NewGuid\(\)\.ToString\('N'\)\.Substring/.test(qalSrc));
    check('qal builds a per-run scratch id (timestamp + GUID)', /\$RunId\s*=/.test(qalSrc) && /yyyyMMdd/.test(qalSrc));
    check('qal places the unique scratch under an aiwf-qal parent', /'aiwf-qal'/.test(qalSrc) && /\$RunId/.test(qalSrc));
    check('qal creates the leaf scratch collision-safe (Test-Path guard + retry loop)',
      /Test-Path\s+-LiteralPath\s+\$candidate/.test(qalSrc) && /for\s*\(\s*\$i\s*=/.test(qalSrc));
    check('qal defines a shared Remove-QalScratch cleanup helper', /function\s+Remove-QalScratch/.test(qalSrc));
    check('qal cleanup helper warns with the path on failure',
      /Remove-Item[^\n]*\$Path/.test(qalSrc) && /Write-Warning[^\n]*\$Path/.test(qalSrc));
    check('qal calls the cleanup helper on BOTH exit paths',
      (qalSrc.match(/Remove-QalScratch\s+-Path\s+\$Scratch/g) || []).length >= 2);
    check('qal resolves the qal role through the resolver entrypoint with -RolesPath',
      /aiwf-roles\.ps1/.test(qalSrc) && /-Role\s+qal\b/.test(qalSrc) && PASSES_ROLES_PATH.test(qalSrc));
    check('qal passes the resolved model as the \'-m\',$role.model pair', MODEL_PAIR.test(args));
    check('qal does NOT hardcode a model literal in -m', !QUOTED_MODEL.test(args));
    check('qal exits 2 when the resolved engine is not codex (codex-only by design)',
      /\$role\.engine\s+-ne\s+'codex'/.test(qalSrc));
    // The operator gate, fail-closed: only a real boolean true may enable QAL.
    check('qal refuses to run unless roles.qal.enabled is true (operator gate, fail-closed)',
      /\$role\.enabled\s+-is\s+\[bool\]/.test(qalSrc) && /-not\s+\$qalEnabled/.test(qalSrc));
    check('qal pins the \'-c\',"model_reasoning_effort=$($role.effort)" pair', EFFORT_PAIR.test(args));
  }

  // The RESUME posture, with controls. Everything above this line in the PowerShell channel is a
  // bare `check` with no negative control - stated as such in the bash section's header. The resume
  // findings do NOT inherit that: they carry stable ids and a sabotage each, because the pins that
  // hold a read-only posture together are exactly the ones that rot into a regex matching nothing.
  section('WRAPPERS (PowerShell channel) - the frozen resume posture and the per-role session state');
  // Kept: the uncovered-id enumeration at the end of the controls reads these same findings (same
  // root, same options), so the payload's resume posture is executed once here, not twice.
  const psFindings = psResumeFindings(PLUGIN_ROOT, { execProbes: true, tmpDir: tmpRoot });
  for (const f of psFindings) check(f.name, f.ok, f.detail);

  section('WRAPPERS (PowerShell channel) RESUME CONTROLS - each of those assertions is proven able to FAIL');
  const psBase = path.join(tmpRoot, 'ps-base');
  copyPsChannel(PLUGIN_ROOT, psBase);
  const psPristine = psResumeFindings(psBase, { execProbes: true, tmpDir: tmpRoot }).filter((f) => !f.ok);
  check('the control copy is clean before any sabotage', psPristine.length === 0,
    psPristine.length ? psPristine.map((f) => f.id).join(', ') : 'all resume findings green');
  let psI = 0;
  const psCovered = new Set();
  for (const m of psResumeControls()) {
    const broken = path.join(tmpRoot, `ps-neg-${psI += 1}`);
    copyPsChannel(psBase, broken);
    try { m.apply(broken); } catch (e) { check(`control could be applied: ${m.label}`, false, String(e.message)); continue; }
    // Only the probe this control targets is executed - a PowerShell host start is expensive, and a
    // source-level control has no reason to pay for one.
    const target = psResumeFindings(broken,
      { execProbes: PS_EXEC_IDS.has(m.id) ? new Set([m.id]) : false, tmpDir: tmpRoot }).find((f) => f.id === m.id);
    if (!target) { check(`control "${m.label}" targets a live check (id "${m.id}")`, false, 'no check with that id was produced'); continue; }
    psCovered.add(m.id);
    check(`sabotage detected [${m.id}]: ${m.label}`, target.ok === false,
      target.ok ? 'still PASS - the check is vacuous' : 'FAIL as required');
    try { fs.rmSync(broken, { recursive: true, force: true }); } catch (e) { /* best-effort */ }
  }
  for (const id of psFindings.filter((f) => !psCovered.has(f.id)).map((f) => f.id)) {
    note(`no negative control for PowerShell resume check "${id}"`, 'no control defined - add one or state why it cannot fail');
  }

  section('WRAPPERS - locked flags (continued): the role resolver entrypoint');
  if (check('aiwf-roles.ps1 exists', resolverSrc != null)) {
    check('resolver reads the config EXACTLY once (single Get-Content)',
      (resolverSrc.match(/Get-Content\b/g) || []).length === 1);
    check('resolver declares -RolesPath Mandatory (no payload-relative default)',
      /\[Parameter\(Mandatory\)\]\[string\]\s*\$RolesPath/.test(resolverSrc));
    check('resolver has NO script-relative fallback to a roles.json path',
      !/\$PSScriptRoot[^\n]*roles\.json/.test(resolverSrc));
    check('resolver has NO built-in capability-map construct',
      !/CapabilityMap\s*=|Get-AiwfCapabilityMap|capmap\[/i.test(resolverSrc));
    check('resolver is entrypoint-only (no dot-source dual-mode guard)',
      !/InvocationName\s*-ne\s*'\.'/.test(resolverSrc));
  }

}

// ---------------------------------------------------------------------------
// SECTION 5a - the PowerShell resume posture (findings with ids, so controls can flip them)
// ---------------------------------------------------------------------------
// The frozen resume form as the PowerShell channel must spell it. `codex exec resume` has no -C and
// no --sandbox (they do not exist on the subcommand) and -m, which does exist, is deliberately
// unused: one uniform -c posture carries model, effort, sandbox_mode and approval_policy. The
// trailing '-' is part of the form - it is the atom that says the prompt arrives on stdin.
const PS_RESUME_FROZEN = ["'exec'", "'resume'", '$ResumeId',
  "'-c'", "'sandbox_mode=read-only'", "'-c'", "'approval_policy=never'",
  "'-c'", '"model=$($role.model)"', "'-c'", '"model_reasoning_effort=$($role.effort)"', "'-o'", '$LastFile', "'-'"];
const psRel = (file) => ['scripts', 'native', 'ps', file];
// The capture helper the PowerShell channel runs codex through (GATES D-12), and its own path.
const CAPTURE_REL = ['scripts', 'native', 'codex-capture.mjs'];

/**
 * A control copies ONLY the PowerShell wrappers - the findings below read nothing else - plus the
 * two engine files the review wrapper's plan gate runs (scripts/engine/plan-gate.js and its
 * aiwf-lib.js), at the same relative path: without them every executed probe on a copy would be
 * refused by the gate for the wrong reason. The capture helper the wrappers run codex through
 * (scripts/native/codex-capture.mjs) is copied beside them for the same reason.
 */
function copyPsChannel(from, to) {
  const src = path.join(from, 'scripts', 'native', 'ps');
  const dst = path.join(to, 'scripts', 'native', 'ps');
  fs.mkdirSync(dst, { recursive: true });
  for (const name of fs.readdirSync(src)) fs.copyFileSync(path.join(src, name), path.join(dst, name));
  if (fs.existsSync(path.join(from, ...CAPTURE_REL))) fs.copyFileSync(path.join(from, ...CAPTURE_REL), path.join(to, ...CAPTURE_REL));
  copyPlanGateEngine(from, to);
}

/** The plan gate's engine files, copied beside a wrapper channel copy (same relative path). */
const PLAN_GATE_ENGINE_FILES = ['plan-gate.js', 'aiwf-lib.js'];
function copyPlanGateEngine(from, to) {
  const src = path.join(from, 'scripts', 'engine');
  const dst = path.join(to, 'scripts', 'engine');
  fs.mkdirSync(dst, { recursive: true });
  for (const name of PLAN_GATE_ENGINE_FILES) {
    if (fs.existsSync(path.join(src, name))) fs.copyFileSync(path.join(src, name), path.join(dst, name));
  }
}

function psResumeFindings(root, { execProbes = false, tmpDir = null } = {}) {
  const out = [];
  const add = (id, name, ok, detail) => { out.push({ id, name, ok: !!ok, detail: detail || '' }); return !!ok; };
  const wantsExec = (...ids) => execProbes === true
    || (execProbes instanceof Set && ids.some((i) => execProbes.has(i)));
  const PS = path.join(root, 'scripts', 'native', 'ps');
  // The resume argv lives in its own array, so the cold block keeps being matched by the same regex
  // it always was: nothing here can move the cold form.
  const resumeBlock = (s) => { const m = s ? /\$resumeArgs\s*=\s*@\(([\s\S]*?)[\r\n]+\)/.exec(s) : null; return m ? m[1] : ''; };
  const blockAtoms = (block) => block.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
    .join(' ').split(',').map((a) => a.trim()).filter(Boolean);
  // The "own file" and --json clauses are asserted over the EXECUTABLE text: the capture comment
  // names --json precisely to say it is never used, and a state file that appears only in a comment
  // is not a state file. The "never the OTHER role's file" half is asserted over the WHOLE text -
  // comments and help block included - so the crossed-state question stays answerable by a grep.
  const codeOnly = (s) => (s || '').replace(/<#[\s\S]*?#>/g, '')
    .split('\n').filter((l) => !l.trim().startsWith('#')).join('\n');

  for (const [file, short] of [['codex-review.ps1', 'review'], ['codex-qa.ps1', 'qa']]) {
    const s = readText(path.join(PS, file));
    if (!add(`ps-${short}-resume-exists`, `${file} exists`, s != null)) continue;
    const block = resumeBlock(s);
    const atoms = blockAtoms(block);
    const body = codeOnly(s);
    const own = SESSION_FILES[short];
    const other = OTHER_SESSION_FILE[short];
    // PowerShell cannot express an option with an OPTIONAL argument - a parameter that takes a value
    // makes bare -Resume a parse error - so the bash `--resume [<id>]` is spelled here as the switch
    // plus an explicit id parameter, and BOTH must be declared or one of the two forms is missing.
    add(`ps-${short}-resume-param`,
      `${file} declares -Resume (switch) and -ResumeId (explicit id), the two halves of the bash --resume [<id>], and branches on whether -ResumeId was SUPPLIED rather than on its value`,
      /\[switch\]\s*\$Resume\b/.test(s) && /\[string\]\s*\$ResumeId\b/.test(s)
      && /\$IsResume\s*=\s*\$Resume\.IsPresent\s*-or/.test(s)
      && /\$PSBoundParameters\.ContainsKey\('ResumeId'\)/.test(s));
    add(`ps-${short}-resume-argv`, `${file} builds the FROZEN resume argv, atom for atom`,
      JSON.stringify(atoms) === JSON.stringify(PS_RESUME_FROZEN), atoms.join(' ') || '(no $resumeArgs block)');
    add(`ps-${short}-resume-posture`,
      `${file} resume argv carries NO -C, NO --sandbox and NO -m (the first two do not exist on resume, the third is deliberately unused), and the resume form REPLACES the cold argv rather than extending it`,
      !/'-C'/.test(block) && !/--sandbox/.test(block) && !/'-m'/.test(block)
      && /\$codexArgs\s*=\s*\$resumeArgs/.test(s));
    add(`ps-${short}-resume-cwd`, `${file} sets the cwd to the project root before a resume (the form has no -C to carry it)`,
      /Set-Location\s+-LiteralPath\s+\$ProjectRoot/.test(s));
    add(`ps-${short}-session-state`,
      `${file} reads and writes ONLY <scratchDir>\\${own} - and never names ${other} ANYWHERE, comments and help block included, so the crossed-state question is answerable by a plain grep - with scratchDir taken from the project's aiwf.config.json and falling back to .aiwf`,
      body.includes(own) && !s.includes(other) && /\$cfg\.paths\.scratchDir/.test(s)
      && /\$scratchRel\s*=\s*'\.aiwf'/.test(s), `own file in the code ${body.includes(own)}, other file anywhere ${s.includes(other)}`);
    // NOTHING BETWEEN CODEX AND THE RUN LOG (GATES D-05, D-12), and on this channel that rule has
    // teeth of its own: PowerShell decodes a native command's output and re-emits it - a 447-byte
    // emitter under PS 5.1 `*>` came back as a 1796-byte UTF-16 log - so codex runs only through the
    // capture helper, which hands it ONE file handle for both streams, on the bare stdin pipe.
    add(`ps-${short}-stream-purity`,
      `${file} puts NOTHING between codex and the run log - codex runs only through scripts/native/codex-capture.mjs on the bare stdin pipe, with no ForEach-Object, no Tee-Object, no redirect (\`*>\` re-encodes), no Start-Process and no other codex invocation`,
      /\n\$Prompt \| & node \$CaptureHelper --log \$LogFile -- @codexArgs\r?\n/.test(s)
      && /\$CaptureHelper = Join-Path \$PSScriptRoot '\.\.\\codex-capture\.mjs'/.test(s)
      && !/& node \$CaptureHelper --log[^\r\n]*(?:\||[12*]?>)/.test(s)
      && !/&\s*codex\b/.test(body) && !/\*>/.test(body)
      && !/Tee-Object|Start-Process/.test(body) && !/--json/.test(body));
    // THE WRAPPER'S STDOUT IS THE -o FILE AND NOTHING ELSE (GATES D-05): printed by the helper as a
    // native process - so a caller's `> round.txt` receives it as it received codex's own stdout -
    // and no Write-Output, Write-Host or Write-Warning anywhere in the code, since the host prints
    // those on stdout (the unidentified-session warning once did).
    add(`ps-${short}-stdout-verdict`,
      `${file} prints on stdout ONLY the final message - the -o file, through the helper's --print - and has no Write-Output, Write-Host or Write-Warning anywhere in its code (the host prints those on stdout)`,
      /\n {2}& node \$CaptureHelper --print \$LastFile\r?\n/.test(s) && !/Write-(?:Output|Host|Warning)\b/.test(body));
    add(`ps-${short}-session-store`,
      `${file} takes the id from codex's OWN session store ($CODEX_HOME/sessions), identified POSITIVELY - written during this run AND carrying this run's brief - and records nothing at all unless exactly one file survives`,
      /\$env:CODEX_HOME/.test(s) && /Join-Path \$codexHome 'sessions'/.test(s)
      && /\$CaptureSince = \(Get-Date\)\.AddSeconds\(-2\)/.test(s)
      && /\$_\.LastWriteTime -ge \$Since/.test(s) && /\$text\.Contains\(\$fingerprint\)/.test(s)
      && /if \(\$mine\.Count -eq 1\)/.test(s) && /"session_id"/.test(s));
    // A brief that leaves no verbatim trace identifies NOTHING. The alternative - accepting every
    // fresh rollout when there is no fingerprint - records an unrelated session, and the next bare
    // resume then enters someone else's conversation.
    add(`ps-${short}-session-fingerprint`,
      `${file} treats a brief with NO fingerprint as unidentifiable (it never widens the candidate set to every fresh rollout)`,
      /if \(\$fingerprint -and \(Test-Path -LiteralPath \$sessionsDir\)\)/.test(s)
      && /if \(\$text\.Contains\(\$fingerprint\)\)/.test(s)
      && !/-not \$fingerprint/.test(s));
    add(`ps-${short}-session-stale`,
      `${file} CLEARS the state file when a cold run could not be identified, so the next -Resume refuses out loud instead of replaying a stale session`,
      /function Clear-CodexSessionState/.test(s) && /Remove-Item -LiteralPath \$StateFile -Force/.test(s)
      && /Clear-CodexSessionState -StateFile \$StateFile/.test(s));
    // Clearing that is only ATTEMPTED is not a defence: Set-Content on a read-only state file throws
    // and keeps its id. So the clear is delete-then-truncate and is then VERIFIED by re-reading, and
    // a survivor is an ERROR that names the id - never a "cleared" message.
    add(`ps-${short}-session-clear-verified`,
      `${file} VERIFIES the clear by re-reading the file and reports a surviving stale id as an ERROR naming it, never as success`,
      /\$left = \(\(Get-Content -LiteralPath \$StateFile -Raw -ErrorAction Stop\) -replace '\\s', ''\)/.test(s)
      && /if \(\$left\) \{/.test(s)
      && /Write-Error "this run could not be identified[^\n]*could NOT be removed/.test(s));
    add(`ps-${short}-resume-known-id`,
      `${file} records the id a RESUMED run already knows instead of searching the store for it (the store cannot answer for a resumed session, and this also repairs the file after an explicit -ResumeId <id>)`,
      /if \(\$Resumed\) \{/.test(s) && /\$sessionId = \$KnownId/.test(s)
      && /-KnownId \$ResumeId/.test(s));
    add(`ps-${short}-resume-writable`,
      `${file} refuses a BARE -Resume when the state file is not writable - a file this wrapper cannot clear may still hold the stale id it failed to clear`,
      /\[System\.IO\.File\]::Open\(\$SessionState, 'Open', 'Write'\)/.test(s)
      && /if \(-not \$writable\)/.test(s)
      && /Write-Error "the recorded session file is not writable/.test(s));
    // THE STATE FILE IS ALSO PER TICKET (PARPLAN-002). The key comes from the brief - the first
    // `Ticket:` line, else the last segment of the first `PLAN:` folder - under one character rule;
    // a failing value is exit 2, and the key is derived BEFORE the bare-resume branch reads anything.
    // The legacy literal stays, asserted by the session-state row above (the brief with no key).
    const keyStem = own.replace(/\.txt$/, '');
    const keyAt = body.indexOf('$SessionKey = $keyValue');
    const resumeAt = body.indexOf('if ($IsResume -and');
    add(`ps-${short}-session-key`,
      `${file} derives the session key from the brief (the Ticket: line, else the PLAN: folder's last segment, under the rule ${KEY_RULE_RE}), refuses a failing value with exit 2, names the keyed file ${keyStem}.<key>.txt, and does all of it BEFORE the bare-resume branch`,
      body.includes(`'${KEY_TICKET_RE}'`) && body.includes(`'${KEY_PLAN_RE}'`)
      && /if \(-not \[regex\]::IsMatch\(\$keyValue, '[^'\r\n]+'\)\) \{\r?\n\s*Write-Error [^\r\n]*\r?\n\s*exit 2\r?\n/.test(body)
      && body.includes(`[regex]::IsMatch($keyValue, '${KEY_RULE_RE}')`)
      && body.includes(`"${keyStem}.$SessionKey.txt"`)
      && keyAt !== -1 && resumeAt !== -1 && keyAt < resumeAt,
      `key derived at ${keyAt}, bare-resume branch at ${resumeAt}`);

    // ---- the same two claims, EXECUTED on this channel ----
    // Source text cannot prove that PowerShell left the bytes alone: the defect this replaces looked
    // perfectly reasonable and still re-terminated the last line. So the wrapper is RUN against a
    // stub that puts the session id ONLY on stderr - as codex does - and writes a rollout into its
    // own $CODEX_HOME, and what is asserted is the hex the caller received and the id that landed.
    const psExecIds = [`ps-exec-${short}-bytes`, `ps-exec-${short}-session-capture`,
      `ps-exec-${short}-session-fingerprint`, `ps-exec-${short}-resume-writable`,
      ...KEY_PROBE_IDS.map((k) => `ps-exec-${short}-${k}`),
      ...BF_PROBE_IDS.map((k) => `ps-exec-${short}-${k}`)];
    if (wantsExec(...psExecIds)) {
      if (!PWSH) {
        add(`ps-exec-${short}-bytes`, `${file} EXECUTED: a PowerShell host is available to run the wrapper`, false,
          'neither `pwsh` nor `powershell` could be executed - the PowerShell stream contract is UNPROVEN in this run');
      } else if (!tmpDir) {
        add(`ps-exec-${short}-bytes`, `${file} EXECUTED: a scratch directory is available`, false, 'no temp dir was passed');
      } else {
        if (wantsExec(`ps-exec-${short}-bytes`, `ps-exec-${short}-session-capture`)) {
          const probe = runPsWrapperWithStub(root, file, tmpDir);
          add(`ps-exec-${short}-bytes`,
            `${file} EXECUTED: the caller's stdout is EXACTLY the final message codex wrote through -o (hex-compared, CR and a non-ASCII byte included, no re-terminated last line, none of codex's own stdout), and codex's own two streams landed in the run log byte for byte, never on the caller's stderr`,
            probe.stdoutHex === STUB_LAST_HEX && probe.logHex.includes(STUB_STDOUT_HEX + STUB_STDERR_HEX)
            && !probe.stderrHex.includes(STUB_STDERR_HEX),
            `stdout ${probe.stdoutHex || '(none)'} (expected ${STUB_LAST_HEX}); log carries the engine's bytes ${probe.logHex.includes(STUB_STDOUT_HEX + STUB_STDERR_HEX)}; exit ${probe.status}`);
          add(`ps-exec-${short}-session-capture`,
            `${file} EXECUTED: with the session id ONLY on stderr (never on stdout), the id still lands in ${own} - it came from the session store`,
            probe.state(own) === STUB_SESSION_ID && probe.state(other) === null,
            `${own}=${JSON.stringify(probe.state(own))}, ${other}=${JSON.stringify(probe.state(other))}`);
        }
        // THE REVIEWER'S CASE on this channel too: a brief too short to leave a fingerprint, no
        // rollout of our own, and ONE unrelated fresh session in the store.
        if (wantsExec(`ps-exec-${short}-session-fingerprint`)) {
          const probe = runPsWrapperWithStub(root, file, tmpDir, {
            brief: SHORT_BRIEF, writeRollout: false, foreignRollout: true, seedState: SEEDED_IDS,
          });
          add(`ps-exec-${short}-session-fingerprint`,
            `${file} EXECUTED: a brief with no fingerprint records NOTHING even though one unrelated fresh session exists - the state is cleared, never populated with a stranger's id`,
            cleared(probe.state(own)),
            `${own}=${JSON.stringify(probe.state(own))} (the unrelated session was ${STUB_OTHER_ID})`);
        }
        if (wantsExec(`ps-exec-${short}-resume-writable`)) {
          const probe = runPsWrapperWithStub(root, file, tmpDir, {
            seedState: SEEDED_IDS, readOnlyState: own, extraArgs: '-Resume',
          });
          add(`ps-exec-${short}-resume-writable`,
            `${file} EXECUTED: a bare -Resume against an UNWRITABLE state file exits 2, so a stale id nobody could clear cannot be replayed`,
            probe.status === 2 && /not writable/.test(probe.stderrText),
            `exit ${probe.status}: ${firstLine(probe.stderrText.replace(/\[[0-9;]*m/g, ''))}`);
        }
        // THE STATE FILE IS PER TICKET, EXECUTED (PARPLAN-002): one run per row of KEY_PROBES, the
        // same table the bash channel runs, so the two channels are held to one key for one brief.
        for (const k of KEY_PROBES) {
          const rid = `ps-exec-${short}-${k.id}`;
          if (!wantsExec(rid)) continue;
          const probe = runPsWrapperWithStub(root, file, tmpDir,
            { brief: k.brief, seedState: k.seed(short), extraArgs: k.resume ? '-Resume' : '' });
          const v = psKeyView(probe, short);
          add(rid, k.label(file, short, '-Resume'), k.ok(v, short), keyProbeDetail(v));
        }
        // THE BRIEF FILE, EXECUTED (D-13, contract D-15): one run per row of BRIEF_FILE_PROBES, the
        // table the bash channel runs too. The brief arrives through -BriefFile; a row with `stdin`
        // ALSO pipes one, which is the ambiguous case.
        for (const k of BRIEF_FILE_PROBES) {
          if (k.shOnly) continue;
          const rid = `ps-exec-${short}-${k.id}`;
          if (!wantsExec(rid)) continue;
          const probe = runPsWrapperWithStub(root, file, tmpDir, {
            brief: k.stdin === null ? STUB_BRIEF : k.stdin, pipeBrief: k.stdin !== null, flagBrief: k.file,
            seedState: k.seed(short), extraArgs: k.resume ? '-Resume' : '',
          });
          const v = psKeyView(probe, short);
          add(rid, k.label(file, short, '-BriefFile', '-Resume'), k.ok(v, short), keyProbeDetail(v));
        }
      }
    }
  }
  return out;
}

/**
 * Runs one PowerShell wrapper for real against a recording `codex` stub, and returns the bytes the
 * caller received plus the session state the wrapper wrote. The brief is piped IN-PROCESS, the way
 * /pnp:review's own block does it - a `-File` invocation would not bind the pipeline parameter at
 * all, and the run would die on "No prompt provided" while looking like a wrapper defect.
 */
// `klass` - undefined keeps the historical ` -Class code` on the review wrapper, null passes NO
// -Class at all, a string passes that class. `prepare(projectRoot)` runs before the wrapper (the
// plan-gate probes write their plan folder with it). `pathFor(bin)` replaces the PATH the
// wrapper sees (the node-less probe); by default the stub's bin is prepended to the inherited PATH.
// `roleRecord` replaces the roles' own host (default: the hostile model and effort).
// `pipeBrief` false runs the wrapper with NOTHING on the pipeline; `flagBrief` passes -BriefFile -
// a string is written to a file of its own first, BF_MISSING names a path that does not exist.
// `stubMode` (GATES-004 D5) picks what the stub does beyond its default run: 'no-tokens' prints no
// tokens line, 'no-last' writes no -o file, 'capacity' refuses at capacity (no -o file, no tokens
// line, exit 1), 'emit' writes only the D0 emitter's bytes (EMIT_STDOUT then EMIT_STDERR) and the -o
// file. `runTemp` replaces the probe's own temp directory - the wrapper's <temp>\pnp-codex lives
// under it - so two runs can be made to share one.
function runPsWrapperWithStub(root, wrapper, tmpDir,
  { brief = STUB_BRIEF, writeRollout = true, foreignRollout = false, seedState = null, readOnlyState = null, extraArgs = '',
    klass = undefined, prepare = null, pathFor = null, roleRecord = null, pipeBrief = true, flagBrief = undefined,
    stubMode = '', runTemp = null } = {}) {
  const home = fs.mkdtempSync(path.join(tmpDir, 'ps-exec-run-'));
  const bin = path.join(home, 'bin');
  const projectRoot = path.join(home, 'project');
  const codexHome = path.join(home, 'codex-home');
  const temp = runTemp || path.join(home, 'temp');
  fs.mkdirSync(bin, { recursive: true });
  fs.mkdirSync(temp, { recursive: true });
  fs.mkdirSync(path.join(projectRoot, '.claude', 'aiwf-native'), { recursive: true });
  const record = roleRecord || { engine: 'codex', model: HOSTILE_MODEL, effort: HOSTILE_EFFORT };
  fs.writeFileSync(path.join(projectRoot, '.claude', 'aiwf-native', 'roles.json'),
    JSON.stringify({
      reviewer: record,
      qa: record,
      qal: Object.assign({ enabled: true }, record),
      review: {
        plan: { passes: 2, engine: 'codex', model: ROW_MODEL, effort: ROW_EFFORT },
        code: { passes: 1, engine: 'codex', model: ROW_MODEL, effort: ROW_EFFORT },
        docs: { passes: 1, engine: 'codex', model: ROW_MODEL, effort: ROW_EFFORT },
      },
    }));

  if (seedState) {
    fs.mkdirSync(path.join(projectRoot, '.aiwf'), { recursive: true });
    for (const [file, id] of Object.entries(seedState)) {
      fs.writeFileSync(path.join(projectRoot, '.aiwf', file), `${id}\n`);
    }
  }
  if (readOnlyState) fs.chmodSync(path.join(projectRoot, '.aiwf', readOnlyState), 0o444);
  if (prepare) prepare(projectRoot);

  // The stub is node, not a shell script: it must write EXACT bytes (a CR, no trailing newline) on
  // both streams, and node is the one interpreter this payload already requires everywhere.
  // IT IS LAID OUT AS THE NPM SHIM (GATES D-12): the capture helper never spawns a .cmd, it runs
  // <bin>\node_modules\@openai\codex\bin\codex.js itself when it finds <bin>\codex.cmd - so that is
  // where the stub's logic lives, with a package.json pinning it to CommonJS whatever lies above the
  // probe directory. codex.cmd stays a working launcher of the same file, and the extensionless
  // `codex` serves a POSIX host, where the helper spawns the first executable `codex` on PATH.
  const stubDir = path.join(bin, 'node_modules', '@openai', 'codex');
  fs.mkdirSync(path.join(stubDir, 'bin'), { recursive: true });
  fs.writeFileSync(path.join(stubDir, 'package.json'), '{"type":"commonjs"}\n');
  const stubJs = path.join(stubDir, 'bin', 'codex.js');
  fs.writeFileSync(stubJs, [
    'const fs = require("fs");',
    'const path = require("path");',
    'let brief = "";',
    'try { brief = fs.readFileSync(0, "utf8"); } catch (e) { brief = ""; }',
    'const mode = process.env.PNP_STUB_MODE || "";',
    'const argv = process.argv.slice(2);',
    'const lastAt = argv.indexOf("-o");',
    'const lastFile = lastAt === -1 ? null : argv[lastAt + 1];',
    `const lastBytes = Buffer.from(${JSON.stringify(Array.from(Buffer.from(STUB_LAST, 'utf8')))});`,
    'if (mode === "emit") {',
    `  process.stdout.write(Buffer.from(${JSON.stringify(Array.from(Buffer.from(EMIT_STDOUT, 'utf8')))}));`,
    `  process.stderr.write(Buffer.from(${JSON.stringify(Array.from(Buffer.from(EMIT_STDERR, 'utf8')))}));`,
    '  if (lastFile) fs.writeFileSync(lastFile, lastBytes);',
    `  process.exit(${STUB_EXIT});`,
    '}',
    `process.stderr.write("session id: ${STUB_SESSION_ID}\\n");`,
    'const dir = path.join(process.env.CODEX_HOME, "sessions", "2026", "09", "17");',
    'fs.mkdirSync(dir, { recursive: true });',
    ...(writeRollout ? [
      `fs.writeFileSync(path.join(dir, "rollout-2026-09-17T18-00-00-${STUB_SESSION_ID}.jsonl"),`,
      `  '{"type":"session_meta","payload":{"session_id":"${STUB_SESSION_ID}"}}\\n'`,
      '  + JSON.stringify({ type: "response_item", payload: { text: brief } }) + "\\n");',
    ] : []),
    // A session of somebody else's, written during this run and NOT carrying this brief.
    ...(foreignRollout ? [
      `fs.writeFileSync(path.join(dir, "rollout-2026-09-17T18-30-00-${STUB_OTHER_ID}.jsonl"),`,
      `  '{"type":"session_meta","payload":{"session_id":"${STUB_OTHER_ID}"}}\\nan unrelated session\\n');`,
    ] : []),
    `process.stdout.write(Buffer.from(${JSON.stringify(Array.from(Buffer.from(STUB_STDOUT, 'utf8')))}));`,
    `process.stderr.write(Buffer.from(${JSON.stringify(Array.from(Buffer.from(STUB_STDERR, 'utf8')))}));`,
    // The final message through -o, and the tokens line on stderr in the measured two-line shape.
    'if (lastFile && mode !== "no-last" && mode !== "capacity") fs.writeFileSync(lastFile, lastBytes);',
    `if (mode !== "no-tokens" && mode !== "capacity") process.stderr.write(${JSON.stringify(STUB_TOKENS_TEXT)});`,
    `if (mode === "capacity") { process.stderr.write(${JSON.stringify(STUB_CAPACITY_TEXT)}); process.exit(${STUB_CAPACITY_EXIT}); }`,
    `process.exit(${STUB_EXIT});`,
    '',
  ].join('\n'));
  // Both spellings, so the probe works wherever a PowerShell host does: the helper reads the .cmd on
  // Windows as the shim of the file above, the execute bit finds the extensionless one elsewhere.
  fs.writeFileSync(path.join(bin, 'codex.cmd'), `@echo off\r\nnode "%~dp0node_modules\\@openai\\codex\\bin\\codex.js" %*\r\nexit /b %ERRORLEVEL%\r\n`);
  const posixStub = path.join(bin, 'codex');
  fs.writeFileSync(posixStub, `#!/usr/bin/env node\n${fs.readFileSync(stubJs, 'utf8')}`);
  try { fs.chmodSync(posixStub, 0o755); } catch (e) { /* best-effort on filesystems without modes */ }

  const briefFile = path.join(home, 'brief.txt');
  fs.writeFileSync(briefFile, brief);
  const sep = process.platform === 'win32' ? ';' : ':';
  const env = Object.assign({}, process.env, {
    PATH: pathFor ? pathFor(bin) : bin + sep + process.env.PATH,
    CODEX_HOME: codexHome,
    TEMP: temp,
    TMPDIR: temp,
    PNP_STUB_MODE: stubMode,
  });
  // Windows spells the variable `Path`; the copy is deduplicated so the value the wrapper sees does
  // not depend on how the spawn layer merges the two spellings.
  if (pathFor) for (const k of Object.keys(env)) if (k !== 'PATH' && k.toUpperCase() === 'PATH') delete env[k];
  let classArg = wrapper === 'codex-review.ps1' ? ' -Class code' : '';
  if (klass === null) classArg = '';
  else if (typeof klass === 'string') classArg = ` -Class ${klass}`;
  const flagArg = flagBrief === undefined ? '' : ` -BriefFile '${flagBriefPath(home, flagBrief)}'`;
  const cmd = `${pipeBrief ? `Get-Content -LiteralPath '${briefFile}' -Raw | ` : ''}`
    + `& '${path.join(root, 'scripts', 'native', 'ps', wrapper)}' -ProjectRoot '${projectRoot}'${classArg}${flagArg} ${extraArgs}; `
    + 'exit $LASTEXITCODE';
  const r = spawnSync(PWSH, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', cmd], { env });
  const run = runFilesIn(temp);
  return {
    status: r.status,
    stdoutHex: (r.stdout || Buffer.alloc(0)).toString('hex'),
    stderrHex: (r.stderr || Buffer.alloc(0)).toString('hex'),
    stderrText: (r.stderr || Buffer.alloc(0)).toString('utf8'),
    state: (file) => { const t = readText(path.join(projectRoot, '.aiwf', file)); return t === null ? null : t.trim(); },
    // Every name in the state directory, sorted - "no state file of any name was written" is a claim
    // about the directory, not about the one name a row happens to look up.
    stateFiles: () => stateDirFiles(projectRoot),
    // The run's own files under <temp>/pnp-codex: the log names, and the first log's bytes.
    runDir: run.dir, logs: run.logs, logHex: run.logHex,
    // The stub leaves three traces when it runs: its rollout in its own $CODEX_HOME, the final message
    // the wrapper prints, and its bytes in the run log. This stub records no argv, so "codex was
    // invoked" is read off those.
    stubInvoked: fs.existsSync(path.join(codexHome, 'sessions', '2026', '09', '17', `rollout-2026-09-17T18-00-00-${STUB_SESSION_ID}.jsonl`))
      || (r.stdout || Buffer.alloc(0)).toString('hex').includes(STUB_LAST_HEX) || run.logHex.length > 0,
  };
}

/** The run files a wrapper left under <temp>/pnp-codex: the .log names (sorted) and the first log's hex. */
function runFilesIn(temp) {
  const dir = path.join(temp, 'pnp-codex');
  let names = [];
  try { names = fs.readdirSync(dir).sort(); } catch (e) { names = []; }
  const logs = names.filter((n) => n.endsWith('.log'));
  let logHex = '';
  if (logs.length) { try { logHex = fs.readFileSync(path.join(dir, logs[0])).toString('hex'); } catch (e) { logHex = ''; } }
  return { dir, names, logs, logHex };
}

/** One sabotage per resume finding, built at call time so the helpers above are already defined. */
function psResumeControls() {
  const out = [];
  for (const [file, short] of [['codex-review.ps1', 'review'], ['codex-qa.ps1', 'qa']]) {
    const at = psRel(file);
    out.push(
      { id: `ps-${short}-resume-exists`, label: `${file}: the wrapper deleted`, apply: (r) => fs.rmSync(path.join(r, ...at)) },
      { id: `ps-${short}-resume-param`, label: `${file}: -Resume renamed, so the no-id form is gone`,
        apply: (r) => patchText(r, at, /\[switch\] \$Resume,/, '[switch] $ResumeLater,') },
      { id: `ps-${short}-resume-argv`, label: `${file}: the sandbox_mode pin dropped from the frozen resume argv`,
        apply: (r) => patchText(r, at, /\r?\n\s*'-c', 'sandbox_mode=read-only',/, '') },
      { id: `ps-${short}-resume-posture`, label: `${file}: -m smuggled back into the resume argv`,
        apply: (r) => patchText(r, at, /'resume', \$ResumeId,/, "'resume', $ResumeId,\n  '-m', $role.model,") },
      { id: `ps-${short}-resume-cwd`, label: `${file}: the resume runs from the caller's location (and has no -C to make up for it)`,
        apply: (r) => patchText(r, at, /\r?\n\s*Set-Location -LiteralPath \$ProjectRoot/, '') },
      { id: `ps-${short}-session-state`, label: `${file}: the state file crossed to the other role's`,
        apply: (r) => patchText(r, at, new RegExp(`'${SESSION_FILES[short]}'`), `'${OTHER_SESSION_FILE[short]}'`) },
      { id: `ps-${short}-stream-purity`, label: `${file}: codex run by PowerShell itself with every stream redirected to the log again (the measured \`*>\` form)`,
        apply: (r) => patchText(r, at, '$Prompt | & node $CaptureHelper --log $LogFile -- @codexArgs', () => '$Prompt | & codex @codexArgs *> $LogFile') },
      { id: `ps-${short}-stdout-verdict`, label: `${file}: the unidentified-session warning back on Write-Warning, which the host prints on stdout`,
        apply: (r) => patchText(r, at, '[Console]::Error.WriteLine("WARNING: this run could not be identified', () => 'Write-Warning ("this run could not be identified') },
      { id: `ps-${short}-session-store`, label: `${file}: the "exactly one candidate" rule relaxed to "take the first"`,
        apply: (r) => patchText(r, at, /if \(\$mine\.Count -eq 1\)/, 'if ($mine.Count -ge 1)') },
      { id: `ps-${short}-session-stale`, label: `${file}: an unidentified cold run leaves the previous id in place`,
        apply: (r) => patchText(r, at, /\r?\n *Clear-CodexSessionState -StateFile \$StateFile\r?\n/, '\n  $null = $StateFile\n') },
      { id: `ps-${short}-session-fingerprint`, label: `${file}: a brief with no fingerprint matches EVERY fresh rollout again`,
        apply: (r) => patchText(r, at, /if \(\$fingerprint -and \(Test-Path -LiteralPath \$sessionsDir\)\)/, 'if (Test-Path -LiteralPath $sessionsDir)') },
      { id: `ps-${short}-session-clear-verified`, label: `${file}: the clear is claimed without re-reading the file`,
        apply: (r) => patchText(r, at, /if \(\$left\) \{/, 'if ($false) {') },
      { id: `ps-${short}-resume-known-id`, label: `${file}: a resumed run searches the store instead of recording the id it already knows`,
        apply: (r) => patchText(r, at, /\$sessionId = \$KnownId/, '$sessionId = $null') },
      { id: `ps-${short}-resume-writable`, label: `${file}: the writability guard dropped from the bare-resume path`,
        apply: (r) => patchText(r, at, /if \(-not \$writable\) \{/, 'if ($false) {') },
      // The executed pair. The bytes control prints the final message through PowerShell's own text
      // output instead of the native helper: the host re-terminates the last line and re-encodes.
      { id: `ps-exec-${short}-bytes`, label: `${file}: the final message printed through PowerShell's Get-Content instead of the native helper (executed)`,
        apply: (r) => patchText(r, at, '& node $CaptureHelper --print $LastFile', () => 'Get-Content -LiteralPath $LastFile') },
      { id: `ps-exec-${short}-session-capture`, label: `${file}: the id looked for in the wrapper's own output instead of the session store (executed)`,
        apply: (r) => patchText(r, at, /\$fresh = @\(Get-ChildItem[\s\S]*?\)\r?\n/, '$fresh = @()\n') },
      { id: `ps-exec-${short}-session-fingerprint`, label: `${file}: a brief with no fingerprint matches every fresh rollout, so a stranger's id is recorded (executed)`,
        apply: (r) => patchText(r, at, /if \(\$fingerprint -and \(Test-Path -LiteralPath \$sessionsDir\)\)/, 'if (Test-Path -LiteralPath $sessionsDir)') },
      { id: `ps-exec-${short}-resume-writable`, label: `${file}: a bare -Resume accepts a state file nobody could have cleared (executed)`,
        apply: (r) => patchText(r, at, /if \(-not \$writable\) \{/, 'if ($false) {') },
      // The per-ticket key (PARPLAN-002): one sabotage per row, each a way the key could be wrong in
      // production. Replacements are FUNCTIONS wherever the text carries a `$`, so String.replace
      // never reads it as a substitution pattern.
      { id: `ps-${short}-session-key`, label: `${file}: the character rule widened to any value`,
        apply: (r) => patchText(r, at, `'${KEY_RULE_RE}'`, () => "'^.+$'") },
      { id: `ps-exec-${short}-key-capture`, label: `${file}: the keyed file name dropped, every brief back on the shared file (executed)`,
        apply: (r) => patchText(r, at, `"${keyStemOf(short)}.$SessionKey.txt"`, () => `'${SESSION_FILES[short]}'`) },
      { id: `ps-exec-${short}-key-resume`, label: `${file}: the Ticket: line no longer read, so a keyed bare resume looks for the shared file (executed)`,
        apply: (r) => patchText(r, at, `'${KEY_TICKET_RE}'`, () => `'${KEY_TICKET_RE.replace('Ticket:', 'Ticket-Ref:')}'`) },
      { id: `ps-exec-${short}-key-foreign`, label: `${file}: a missing keyed file falls back to the shared one (executed)`,
        apply: (r) => patchText(r, at, /(\$SessionState = Join-Path \(Join-Path \$ProjectRoot \$scratchRel\) \$SessionStateName)/,
          (m) => `${m}\nif (-not (Test-Path -LiteralPath $SessionState)) { $SessionState = Join-Path (Join-Path $ProjectRoot $scratchRel) '${SESSION_FILES[short]}' }`) },
      { id: `ps-exec-${short}-key-refuse-traversal`, label: `${file}: the character rule bypassed, so "../evil" reaches the file name (executed)`,
        apply: (r) => patchText(r, at, 'if (-not [regex]::IsMatch($keyValue, ', () => 'if ($false -and -not [regex]::IsMatch($keyValue, ') },
      { id: `ps-exec-${short}-key-refuse-space`, label: `${file}: the character rule widened to admit a space (executed)`,
        apply: (r) => patchText(r, at, '[A-Za-z0-9_.-]{0,63}', () => '[A-Za-z0-9_. -]{0,63}') },
      { id: `ps-exec-${short}-key-plan`, label: `${file}: the PLAN: folder's trailing separator no longer stripped (executed)`,
        apply: (r) => patchText(r, at, "($m.Groups[1].Value -replace '[\\\\/]+$', '')", () => '($m.Groups[1].Value)') },
      { id: `ps-exec-${short}-key-plan-backslash`, label: `${file}: the PLAN: folder split on / only, so a backslash path never yields its last segment (executed)`,
        apply: (r) => patchText(r, at, "-split '[\\\\/]'", () => "-split '/'") },
      { id: `ps-exec-${short}-key-ticket-wins`, label: `${file}: the PLAN: line read even when a Ticket: line was found (executed)`,
        apply: (r) => patchText(r, at, 'if ($null -eq $keyLine) {', () => 'if ($true) {') },
      { id: `ps-exec-${short}-key-refuse-empty-ticket`, label: `${file}: the Ticket: matcher back on (.+?), so an empty Ticket: line is skipped (executed)`,
        apply: (r) => patchText(r, at, `'${KEY_TICKET_RE}'`, () => `'${KEY_TICKET_RE.replace('(.*?)', '(.+?)')}'`) },
      { id: `ps-exec-${short}-key-refuse-empty-plan`, label: `${file}: the PLAN: matcher back on (.+?), so an empty PLAN: line is skipped (executed)`,
        apply: (r) => patchText(r, at, `'${KEY_PLAN_RE}'`, () => `'${KEY_PLAN_RE.replace('(.*?)', '(.+?)')}'`) },
      // The brief file (D-13, contract D-15): one sabotage per probe, each a way the flag could be
      // wrong in production - the file read and then dropped, a missing file left to an exception, an
      // empty or a blank file let through to the later guards, two briefs at once accepted.
      { id: `ps-exec-${short}-bf-capture`, label: `${file}: -BriefFile reads the file and then drops it (executed)`,
        apply: (r) => patchText(r, at, '$Prompt = $briefText', () => '$null = $briefText') },
      { id: `ps-exec-${short}-bf-missing`, label: `${file}: the missing-file refusal removed, so a missing brief file reaches the read (executed)`,
        apply: (r) => patchText(r, at, 'if ([string]::IsNullOrWhiteSpace($briefPath) -or -not (Test-Path -LiteralPath $briefPath -PathType Leaf)) {', () => 'if ($false) {') },
      { id: `ps-exec-${short}-bf-empty`, label: `${file}: the empty-file refusal removed, so an empty brief file reaches the state read (executed)`,
        apply: (r) => patchText(r, at, 'if ([string]::IsNullOrWhiteSpace($briefText)) {', () => 'if ($false) {') },
      { id: `ps-exec-${short}-bf-blank`, label: `${file}: the empty-file refusal narrowed to EMPTY, so a whitespace-only brief file passes (executed)`,
        apply: (r) => patchText(r, at, '[string]::IsNullOrWhiteSpace($briefText)', () => '[string]::IsNullOrEmpty($briefText)') },
      { id: `ps-exec-${short}-bf-both`, label: `${file}: -BriefFile AND a piped brief accepted together (executed)`,
        apply: (r) => patchText(r, at, 'if (-not [string]::IsNullOrWhiteSpace($Prompt)) {', () => 'if ($false) {') },
    );
  }
  return out;
}

// The executed PowerShell probes cost a host start each, so - exactly as on the bash channel - they
// run for the real payload, for the pristine control copy, and then only for the controls that
// target one of them.
// The per-ticket key probes (PARPLAN-002) are the rows of KEY_PROBES (defined with the stub
// constants below); their ids are listed here because both id sets are built before that table.
const KEY_PROBE_IDS = ['key-capture', 'key-resume', 'key-foreign', 'key-refuse-traversal', 'key-refuse-space',
  'key-refuse-empty-ticket', 'key-refuse-empty-plan', 'key-plan', 'key-plan-backslash', 'key-ticket-wins'];
// The brief-file probes (D-13, contract D-15) are the rows of BRIEF_FILE_PROBES, on both channels;
// `bf-idle` (an open stdin that never delivers) and `bf-open` (one that delivers a byte and then
// stays open) are bash-only rows: the PowerShell pipeline binding has no open state to block on.
const BF_PROBE_IDS = ['bf-capture', 'bf-missing', 'bf-empty', 'bf-blank', 'bf-both'];
const BF_SH_PROBE_IDS = [...BF_PROBE_IDS, 'bf-idle', 'bf-open', 'bf-cap'];
const PS_EXEC_IDS = new Set([
  'ps-exec-review-bytes', 'ps-exec-review-session-capture',
  'ps-exec-qa-bytes', 'ps-exec-qa-session-capture',
  'ps-exec-review-session-fingerprint', 'ps-exec-qa-session-fingerprint',
  'ps-exec-review-resume-writable', 'ps-exec-qa-resume-writable',
  ...['review', 'qa'].flatMap((s) => KEY_PROBE_IDS.map((k) => `ps-exec-${s}-${k}`)),
  ...['review', 'qa'].flatMap((s) => BF_PROBE_IDS.map((k) => `ps-exec-${s}-${k}`)),
]);

// ---------------------------------------------------------------------------
// SECTION 5b - the bash wrapper channel (static source checks + their controls)
// ---------------------------------------------------------------------------
// The same contract as the PowerShell channel, asserted separately rather than through a shared
// abstraction: the two channels are different LANGUAGES, and a checker that folded them into one
// pattern would end up asserting the intersection of what both happen to look like. What is shared
// is the CONTRACT, and every clause of it appears here in bash form.
//
// The byte-level facts (LF-only, ASCII-only) are counted at byte level for the reason the workflow
// doctrine states out loud: a text-level `grep -c` for a carriage return once reported 0 on a file
// holding 283 of them.
//
// Every finding here carries a stable `id` and a negative control that must flip it. A static source
// check is exactly the kind that rots into a regex matching nothing, so the controls sabotage a
// throwaway copy of the channel one way per assertion and require the named check to FAIL. The
// PowerShell section above is controlled only for its resume findings; its older flag-lock checks
// are still bare `check` calls, and that gap is stated rather than papered over.
function shWrapperFindings(root, { execProbes = true, tmpDir = null } = {}) {
  const out = [];
  const add = (id, name, ok, detail) => { out.push({ id, name, ok: !!ok, detail: detail || '' }); return !!ok; };
  const SH = path.join(root, 'scripts', 'native', 'sh');
  if (!add('sh-channel-present', 'scripts/native/sh/ exists (the bash channel ships)', fs.existsSync(SH))) return out;
  const src = (f) => readText(path.join(SH, f));
  const reviewSrc = src('codex-review.sh');
  const qaSrc = src('codex-qa.sh');
  const qalSrc = src('codex-qal.sh');
  const resolverSrc = src('aiwf-roles.sh');

  // Flags are checked against the `CODEX_ARGS=( ... )` array ONLY - the security comments in the
  // headers cite the forbidden flags by name, so checking the whole file would false-match those.
  // Close on the array's REAL terminator (a `)` at the start of a line).
  const argBlock = (s) => { const m = s ? /CODEX_ARGS=\(([\s\S]*?)[\r\n]+\)/.exec(s) : null; return m ? m[1] : ''; };
  // The RESUME argv lives in its own array, so the cold block above keeps being matched by the same
  // regex it always was - the cold form is not touched by any of this - and the frozen form can be
  // asserted atom for atom rather than by the presence of a few words.
  const resumeBlock = (s) => { const m = s ? /RESUME_ARGS=\(([\s\S]*?)[\r\n]+\)/.exec(s) : null; return m ? m[1] : ''; };
  const blockAtoms = (block) => block.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
    .join(' ').split(/\s+/).filter(Boolean);
  // The "own file" and --json clauses are asserted over the EXECUTABLE text: the capture comment
  // names --json precisely to say it is never used, and a state file that appears only in a comment
  // is not a state file. The "never the OTHER role's file" half is asserted over the WHOLE text -
  // comments included - so the crossed-state question stays answerable by a grep.
  const codeOnly = (s) => (s || '').split('\n').filter((l) => !l.trim().startsWith('#')).join('\n');
  // Every flag assertion is an EXACT ARGV PAIR, never a bare word: a bare-word check passes on the
  // word wherever it appears - including a stale comment inside the block - so a wrapper could be
  // switched to workspace-write while a leftover `# ... read-only ...` line kept the check green.
  const SANDBOX_PAIR = (value) => new RegExp(`--sandbox\\s+${value}(?![-\\w])`);
  const EFFORT_PAIR = /-c\s+"model_reasoning_effort=\$ROLE_EFFORT"/;
  const MODEL_PAIR = /-m\s+"\$ROLE_MODEL"/;
  // The FIRST real atom of the block, comments and blank lines skipped - `exec` opening the argv is
  // a position, not a presence, and a presence test would pass on `exec` sitting anywhere.
  const firstAtom = (block) => (block.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))[0] || '(empty)');
  const APPROVAL_PIN = /-c\s+approval_policy=never/;
  // Generalized negatives: the model must come from the resolver, and no wrapper may bake an
  // absolute filesystem path into the args it hands the engine. HARDCODED_MODEL is phrased as "any
  // -m whose value is not the resolved variable", so it catches a literal this file never saw.
  const HARDCODED_MODEL = /-m\s+(?!"\$ROLE_MODEL")\S/;
  const ABSOLUTE_PATH_LITERAL = /[A-Za-z]:[\\/]|\/(?:home|Users|mnt|opt|var)\//;
  const STDIN_PIPE = /printf\s+'%s\\n'\s+"\$PROMPT"\s*\|\s*codex\s+"\$\{CODEX_ARGS\[@\]\}"/;
  // The prompt reaches codex ONLY through that pipe. Any other argv shape - a further atom after
  // the arg array (the `||` status capture and the review / QA wrappers' redirect of both streams to
  // the run log excepted), or a --prompt/-p flag parsed out of argv - reopens the option-injection hole.
  const PROMPT_ON_ARGV = /codex\s+"\$\{CODEX_ARGS\[@\]\}"[ \t]+(?!\|\||> "\$LOG_FILE" 2>&1 \|\|)\S|--prompt\)|-p\)|PROMPT="\$2"/;
  const LAST_MESSAGE_PAIR = /(?:^|\n)\s*-o\s+"\$LAST_FILE"\s*$/;
  const PROJECT_ROOT_REQUIRED = /\[\s*-n\s+"\$PROJECT_ROOT"\s*\]\s*\|\|\s*fail/;
  const PASSES_ROLES_PATH = /--roles-path\s+"\$ROLES_PATH"/;
  // The resolver snapshot -> shell variables transport. The delimiter must be NUL and the fields
  // must arrive through a redirect: the config schema admits ANY non-empty string for model/effort,
  // so a newline-delimited transport lets a value with a newline shift the fields and change the
  // argv. A shell variable cannot carry a NUL, which is why `<<< "$fields"` is forbidden here.
  const NUL_JOIN = /\.join\("\\u0000"\)\s*\+\s*"\\u0000"/;
  const NUL_READ = /IFS=\s+read\s+-r\s+-d\s+""\s+ROLE_/;
  const PROC_SUB = /<\s*<\(PNP_SNAPSHOT="\$snapshot"\s+node\s+-e\s+"\$FIELDS_JS"\)/;
  const VARIABLE_TRANSPORT = /<<<\s*"\$fields"/;

  // LF-only and ASCII-only, at BYTE level. `.gitattributes` marks *.sh eol=lf, but a checkout
  // setting or an editor can still write CRLF into the working tree, and a bash script with CRLF
  // line endings dies at the shebang with an unreadable error on a POSIX host.
  const files = fs.readdirSync(SH).filter((n) => n.endsWith('.sh')).sort();
  add('sh-channel-files', 'the bash channel ships exactly the four mirrored wrappers',
    files.join(',') === 'aiwf-roles.sh,codex-qa.sh,codex-qal.sh,codex-review.sh', files.join(', '));
  for (const f of files) {
    const buf = fs.readFileSync(path.join(SH, f));
    let cr = -1;
    let nonAscii = -1;
    for (let i = 0; i < buf.length; i++) {
      if (cr === -1 && buf[i] === 0x0d) cr = i;
      if (nonAscii === -1 && buf[i] > 0x7f) nonAscii = i;
    }
    add(`sh-lf-${f}`, `${f} is LF-only (no 0x0D byte anywhere)`, cr === -1,
      cr === -1 ? `${buf.length} bytes` : `carriage return at offset ${cr}`);
    add(`sh-ascii-${f}`, `${f} is ASCII-only`, nonAscii === -1,
      nonAscii === -1 ? `${buf.length} bytes` : `first non-ASCII byte 0x${buf[nonAscii].toString(16)} at offset ${nonAscii}`);
    const text = readText(path.join(SH, f)) || '';
    add(`sh-shebang-${f}`, `${f} declares the portable bash shebang on line 1`,
      text.split('\n')[0] === '#!/usr/bin/env bash', text.split('\n')[0]);
    add(`sh-strict-${f}`, `${f} sets the strict mode (set -euo pipefail)`, /^set -euo pipefail$/m.test(text));
  }

  for (const [name, short, s, role] of [['codex-review.sh', 'review', reviewSrc, 'reviewer'], ['codex-qa.sh', 'qa', qaSrc, 'qa']]) {
    if (!add(`sh-${short}-exists`, `${name} exists`, s != null)) continue;
    const args = argBlock(s);
    const id = (clause) => `sh-${short}-${clause}`;
    add(id('exec'), `${name} opens the argv with the 'exec' atom`, firstAtom(args) === 'exec', firstAtom(args));
    add(id('sandbox'), `${name} pins the --sandbox read-only argv PAIR (not the bare word)`, SANDBOX_PAIR('read-only').test(args));
    add(id('approval'), `${name} pins the -c approval_policy=never pair`, APPROVAL_PIN.test(args));
    add(id('no-danger'), `${name} argv contains NO danger-full-access atom`, !SANDBOX_PAIR('danger-full-access').test(args));
    add(id('no-bypass'), `${name} argv contains NO --dangerously-bypass atom`, !/--dangerously-bypass[a-z-]*/.test(args));
    add(id('no-ignore'), `${name} argv contains NO --ignore-user-config atom`, !/--ignore-user-config/.test(args));
    add(id('stdin'), `${name} delivers the prompt via stdin`, STDIN_PIPE.test(s));
    add(id('last-message'), `${name} closes the cold argv with the -o "$LAST_FILE" pair (codex writes its final message to the run's own file)`,
      LAST_MESSAGE_PAIR.test(args));
    add(id('no-argv-prompt'), `${name} has NO prompt on argv and no prompt flag at all`, !PROMPT_ON_ARGV.test(s));
    add(id('empty-prompt'), `${name} exits 2 on an empty (or whitespace-only) prompt`,
      /tr -d '\[:space:\]'/.test(s) && /No prompt provided/.test(s));
    add(id('cwd'), `${name} takes -C from the caller's $PROJECT_ROOT, never a baked-in path`,
      /-C\s+"\$PROJECT_ROOT"/.test(args) && !ABSOLUTE_PATH_LITERAL.test(args));
    add(id('project-root'), `${name} requires --project-root`, PROJECT_ROOT_REQUIRED.test(s));
    add(id('resolver'), `${name} resolves the ${role} role through the resolver entrypoint with --roles-path`,
      /aiwf-roles\.sh/.test(s) && new RegExp(`--role\\s+${role}\\b`).test(s) && PASSES_ROLES_PATH.test(s));
    add(id('model'), `${name} passes the resolved model as the -m "$ROLE_MODEL" pair`, MODEL_PAIR.test(args));
    add(id('no-model-literal'), `${name} does NOT hardcode a model literal in -m`, !HARDCODED_MODEL.test(args));
    add(id('engine-mismatch'), `${name} exits 2 when the resolved engine is not codex`,
      /\[\s*"\$ROLE_ENGINE"\s*!=\s*'codex'\s*\]/.test(s));
    add(id('effort'), `${name} pins the -c "model_reasoning_effort=$ROLE_EFFORT" pair`, EFFORT_PAIR.test(args));
    add(id('exit-code'), `${name} propagates codex's exit code`, /\|\|\s*status=\$\?/.test(s) && /^exit "\$status"$/m.test(s));
    add(id('transport'), `${name} carries the resolved fields NUL-delimited through a redirect (never a line-delimited variable)`,
      NUL_JOIN.test(s) && NUL_READ.test(s) && PROC_SUB.test(s) && !VARIABLE_TRANSPORT.test(s));

    // ---- the resume posture and the per-role session state ----
    const rBlock = resumeBlock(s);
    const rAtoms = blockAtoms(rBlock);
    const own = SESSION_FILES[short];
    const other = OTHER_SESSION_FILE[short];
    const body = codeOnly(s);
    add(id('resume-flag'),
      `${name} takes --resume with an OPTIONAL id (and --resume-id as the explicit spelling), and refuses an explicitly EMPTY id instead of falling through to the recorded session`,
      /--resume\)/.test(s) && /--resume-id\)/.test(s) && /RESUME=1/.test(s)
      && /\[ "\$\{2#-\}" = "\$2" \]/.test(s) && /\[ -n "\$2" \] \|\| fail/.test(s));
    add(id('resume-argv'), `${name} builds the FROZEN resume argv, atom for atom`,
      JSON.stringify(rAtoms) === JSON.stringify(SH_RESUME_FROZEN), rAtoms.join(' ') || '(no RESUME_ARGS block)');
    add(id('resume-posture'),
      `${name} resume argv carries NO -C, NO --sandbox and NO -m (the first two do not exist on resume, the third is deliberately unused), and the resume form REPLACES the cold argv rather than extending it`,
      !/(^|\s)-C(\s|$)/.test(rBlock) && !/--sandbox/.test(rBlock) && !/(^|\s)-m(\s|$)/.test(rBlock)
      && /CODEX_ARGS=\("\$\{RESUME_ARGS\[@\]\}"\)/.test(s));
    add(id('resume-cwd'), `${name} sets the cwd to the project root before a resume (the form has no -C to carry it)`,
      /cd "\$PROJECT_ROOT" \|\| fail/.test(s));
    add(id('session-state'),
      `${name} reads and writes ONLY <scratchDir>/${own} - and never names ${other} ANYWHERE, comments included, so the crossed-state question is answerable by a plain grep - with scratchDir taken from the project's aiwf.config.json and falling back to .aiwf`,
      body.includes(own) && !s.includes(other) && /cfg\.paths\.scratchDir/.test(s)
      && /SCRATCH_REL='\.aiwf'/.test(s), `own file in the code ${body.includes(own)}, other file anywhere ${s.includes(other)}`);
    // NOTHING BETWEEN CODEX AND THE RUN LOG (GATES D-05). Both streams are redirected straight to the
    // file, so bash hands codex the file itself: no tee, no pipe, no process substitution, and the
    // invocation is the only codex call in the file.
    add(id('stream-purity'),
      `${name} puts NOTHING between codex and the run log - both streams redirected straight to the file (\`> "$LOG_FILE" 2>&1\`), no tee, no pipe, no process substitution, one codex invocation`,
      /\n *printf '%s\\n' "\$PROMPT" \| codex "\$\{CODEX_ARGS\[@\]\}" > "\$LOG_FILE" 2>&1 \|\| status=\$\?\n/.test(s)
      && (body.match(/\| codex /g) || []).length === 1
      && !/\| *tee( |$)/m.test(body) && !/>\(/.test(body) && !/--json/.test(body));
    // THE WRAPPER'S STDOUT IS THE -o FILE AND NOTHING ELSE (GATES D-05): `cat` of the final message,
    // and every line this wrapper prints of its own goes to stderr.
    const ownLines = body.split('\n').filter((l) => new RegExp(`^\\s*printf '${short === 'review' ? 'codex-review' : 'codex-qa'}: `).test(l));
    add(id('stdout-verdict'),
      `${name} prints on stdout ONLY the final message - \`cat "$LAST_FILE"\` - and every line of its own on stderr`,
      /\n {2}cat "\$LAST_FILE" \|\| true\n/.test(s) && ownLines.length > 0 && ownLines.every((l) => />&2$/.test(l.trimEnd())),
      `${ownLines.filter((l) => !/>&2$/.test(l.trimEnd())).length} own line(s) not on stderr`);
    add(id('session-store'),
      `${name} takes the id from codex's OWN session store ($CODEX_HOME/sessions), identified POSITIVELY - written during this run AND carrying this run's brief - and records nothing at all unless exactly one file survives`,
      /SESSIONS_DIR="\$\{CODEX_HOME:-\$HOME\/\.codex\}\/sessions"/.test(s)
      && /CAPTURE_SINCE_MS=/.test(s) && /st\.mtimeMs >= since/.test(s)
      && /PNP_BRIEF="\$PROMPT"/.test(s) && /head\(p\)\.indexOf\(fp\) !== -1/.test(s)
      && /if \(mine\.length !== 1\) process\.exit\(0\);/.test(s)
      && /"session_id"/.test(s));
    // A brief that leaves no verbatim trace identifies NOTHING. The alternative - accepting every
    // fresh rollout when there is no fingerprint - records an unrelated session, and the next bare
    // resume then enters someone else's conversation.
    add(id('session-fingerprint'),
      `${name} treats a brief with NO fingerprint as unidentifiable (it never widens the candidate set to every fresh rollout)`,
      /if \(!fp\) process\.exit\(0\);/.test(s)
      && /const mine = hits\.filter\(\(p\) => head\(p\)\.indexOf\(fp\) !== -1\);/.test(s)
      && !/fp \?/.test(s));
    add(id('session-stale'),
      `${name} CLEARS the state file when a cold run could not be identified, so the next --resume refuses out loud instead of replaying a stale session`,
      /clear_session_state\(\) \{/.test(s) && /record_session_id[\s\S]*clear_session_state\n/.test(s)
      && /rm -f "\$SESSION_STATE"/.test(s));
    // Clearing that is only ATTEMPTED is not a defence: a read-only state file refuses truncation and
    // keeps its id. So the clear is delete-then-truncate and is then VERIFIED by re-reading, and a
    // survivor is an ERROR that names the id - never a "cleared" message.
    add(id('session-clear-verified'),
      `${name} VERIFIES the clear by re-reading the file and reports a surviving stale id as an ERROR naming it, never as success`,
      /left="\$\(tr -d ' \\t\\r\\n' < "\$SESSION_STATE" 2>\/dev\/null \|\| true\)"/.test(s)
      && /if \[ -n "\$left" \]; then/.test(s) && /ERROR: this run could not be identified[^\n]*could NOT be removed/.test(s));
    add(id('resume-known-id'),
      `${name} records the id a RESUMED run already knows instead of searching the store for it (the store cannot answer for a resumed session, and this also repairs the file after an explicit --resume <id>)`,
      /if \[ "\$1" -eq 1 \]; then\n(?:[^\n]*\n)*?\s*id="\$RESUME_ID"/.test(s));
    add(id('resume-writable'),
      `${name} refuses a BARE --resume when the state file is not writable - a file this wrapper cannot clear may still hold the stale id it failed to clear`,
      /\[ -w "\$SESSION_STATE" \] \|\| fail "the recorded session file is not writable/.test(s));
    // THE STATE FILE IS ALSO PER TICKET (PARPLAN-002) - the mirror of the PowerShell row: the same
    // three expressions, a refusal for a failing value AND for a derivation that could not run (a
    // node that never started must not degrade into "no key"), and all of it before the resume branch.
    const keyStem = own.replace(/\.txt$/, '');
    const keyAt = body.indexOf('SESSION_KEY="$(printf');
    const resumeAt = body.indexOf('if [ "$RESUME" -eq 1 ] && [ -z "$RESUME_ID" ]');
    add(id('session-key'),
      `${name} derives the session key from the brief (the Ticket: line, else the PLAN: folder's last segment, under the rule ${KEY_RULE_RE}), refuses a failing value - and a derivation that could not run - with exit 2, names the keyed file ${keyStem}.<key>.txt, and does all of it BEFORE the bare-resume branch`,
      body.includes(`/${KEY_TICKET_RE}/s.exec(l)`) && body.includes(`/${KEY_PLAN_RE}/s.exec(l)`)
      && body.includes(`if (!/${KEY_RULE_RE}/.test(value)) return [3, line];`)
      && /if \[ "\$KEY_STATUS" -eq 3 \]; then\n\s*fail "/.test(body)
      && /elif \[ "\$KEY_STATUS" -ne 0 \]; then\n\s*fail "/.test(body)
      && body.includes(`/${keyStem}.$SESSION_KEY.txt"`)
      && keyAt !== -1 && resumeAt !== -1 && keyAt < resumeAt,
      `key derived at ${keyAt}, bare-resume branch at ${resumeAt}`);
  }

  // The review wrapper is CLASS-AWARE (the mirror of the PowerShell assertion): /pnp:review passes
  // the ticket's class on every invocation, and a --class that is parsed but never FORWARDED would
  // silently review a docs-class diff on the code row's host.
  if (reviewSrc != null) {
    add('sh-review-class', 'codex-review.sh parses --class and FORWARDS it to the resolver, and keeps a classless call for when it is absent',
      /--class\)/.test(reviewSrc)
      && /--role reviewer --class "\$CLASS" --roles-path "\$ROLES_PATH"/.test(reviewSrc)
      && /--role reviewer --roles-path "\$ROLES_PATH"/.test(reviewSrc));
  }

  if (add('sh-qal-exists', 'codex-qal.sh exists', qalSrc != null)) {
    const args = argBlock(qalSrc);
    add('sh-qal-exec', 'qal (sh) opens the argv with the \'exec\' atom', firstAtom(args) === 'exec', firstAtom(args));
    add('sh-qal-sandbox', 'qal (sh) pins the --sandbox danger-full-access argv PAIR', SANDBOX_PAIR('danger-full-access').test(args));
    add('sh-qal-approval', 'qal (sh) pins the -c approval_policy=never pair', APPROVAL_PIN.test(args));
    add('sh-qal-no-bypass', 'qal (sh) argv contains NO --dangerously-bypass atom', !/--dangerously-bypass[a-z-]*/.test(args));
    add('sh-qal-no-ignore', 'qal (sh) argv contains NO --ignore-user-config atom', !/--ignore-user-config/.test(args));
    add('sh-qal-no-restrictive', 'qal (sh) does NOT reintroduce a restrictive --sandbox pair',
      !SANDBOX_PAIR('read-only').test(args) && !SANDBOX_PAIR('workspace-write').test(args));
    add('sh-qal-cwd', 'qal (sh) -C targets the per-run scratch, never a baked-in path',
      /-C\s+"\$SCRATCH"/.test(args) && !ABSOLUTE_PATH_LITERAL.test(args));
    add('sh-qal-never-project-root', 'qal (sh) never passes $PROJECT_ROOT to codex (the repo is never the cwd)',
      !/-C\s+"\$PROJECT_ROOT"/.test(args));
    add('sh-qal-stdin', 'qal (sh) delivers the prompt via stdin', STDIN_PIPE.test(qalSrc));
    add('sh-qal-no-argv-prompt', 'qal (sh) has NO prompt on argv and no prompt flag at all', !PROMPT_ON_ARGV.test(qalSrc));
    add('sh-qal-empty-prompt', 'qal (sh) exits 2 on an empty (or whitespace-only) prompt',
      /tr -d '\[:space:\]'/.test(qalSrc) && /No prompt provided/.test(qalSrc));
    // mktemp -d is what makes "fresh every run" TRUE rather than merely likely: the name is unique
    // and the create is atomic, so an existing path can never be silently reused.
    add('sh-qal-mktemp', 'qal (sh) creates the scratch with mktemp -d under the per-user temp dir',
      /mktemp -d "\$\{TMPDIR:-\/tmp\}\/aiwf-qal\.XXXXXX"/.test(qalSrc));
    add('sh-qal-trap', 'qal (sh) removes the scratch from a trap on EXIT (so every exit path cleans up)',
      /trap cleanup_scratch EXIT/.test(qalSrc) && /cleanup_scratch\(\)/.test(qalSrc));
    add('sh-qal-cleanup-warn', 'qal (sh) cleanup warns with the path on failure', /cleanup failed[^\n]*%s/.test(qalSrc));
    add('sh-qal-resolver', 'qal (sh) resolves the qal role through the resolver entrypoint with --roles-path',
      /aiwf-roles\.sh/.test(qalSrc) && /--role\s+qal\b/.test(qalSrc) && PASSES_ROLES_PATH.test(qalSrc));
    add('sh-qal-model', 'qal (sh) passes the resolved model as the -m "$ROLE_MODEL" pair', MODEL_PAIR.test(args));
    add('sh-qal-no-model-literal', 'qal (sh) does NOT hardcode a model literal in -m', !HARDCODED_MODEL.test(args));
    add('sh-qal-engine-mismatch', 'qal (sh) exits 2 when the resolved engine is not codex (codex-only by design)',
      /\[\s*"\$ROLE_ENGINE"\s*!=\s*'codex'\s*\]/.test(qalSrc));
    // The operator gate, fail-closed: the resolver emits `enabled` as a strict boolean, and only
    // the literal true opens the gate here.
    add('sh-qal-enabled-gate', 'qal (sh) refuses to run unless roles.qal.enabled is true (operator gate, fail-closed)',
      /\[\s*"\$ROLE_ENABLED"\s*!=\s*'true'\s*\]/.test(qalSrc) && /QAL is disabled/.test(qalSrc));
    add('sh-qal-effort', 'qal (sh) pins the -c "model_reasoning_effort=$ROLE_EFFORT" pair', EFFORT_PAIR.test(args));
    add('sh-qal-exit-code', 'qal (sh) propagates codex\'s exit code',
      /\|\|\s*status=\$\?/.test(qalSrc) && /^exit "\$status"$/m.test(qalSrc));
    add('sh-qal-transport', 'qal (sh) carries the resolved fields NUL-delimited through a redirect (never a line-delimited variable)',
      NUL_JOIN.test(qalSrc) && NUL_READ.test(qalSrc) && PROC_SUB.test(qalSrc) && !VARIABLE_TRANSPORT.test(qalSrc));
  }

  if (add('sh-resolver-exists', 'aiwf-roles.sh exists', resolverSrc != null)) {
    add('sh-resolver-roles-path', 'resolver (sh) requires --roles-path, with NO script-relative fallback',
      /\[\s*-n\s+"\$ROLES_PATH"\s*\]\s*\|\|\s*fail/.test(resolverSrc)
      && !/BASH_SOURCE[^\n]*roles\.json/.test(resolverSrc) && !/\$HERE[^\n]*roles\.json/.test(resolverSrc));
    add('sh-resolver-fallback', 'resolver (sh) carries the factory fallback literals claude/opus/high',
      /FALLBACK_ENGINE='claude'/.test(resolverSrc) && /FALLBACK_MODEL='opus'/.test(resolverSrc)
      && /FALLBACK_EFFORT='high'/.test(resolverSrc));
    add('sh-resolver-never-codex', 'resolver (sh) never falls back to a paid external engine',
      !/FALLBACK_ENGINE='codex'/.test(resolverSrc));
    add('sh-resolver-fail-paths', 'resolver (sh) has BOTH exit-2 fail paths (unknown role, invalid triple) through one helper',
      /is not a valid role/.test(resolverSrc) && /does not resolve to a valid \(engine, model, effort\) triple/.test(resolverSrc)
      && /^\s*exit 2$/m.test(resolverSrc));
    add('sh-resolver-single-read', 'resolver (sh) reads the config EXACTLY once (a single node invocation)',
      (resolverSrc.match(/node -e/g) || []).length === 1);
    add('sh-resolver-no-capmap', 'resolver (sh) has NO built-in capability-map construct',
      !/CapabilityMap|capability_map|CAPMAP/i.test(resolverSrc));
  }

  // -------------------------------------------------------------------------
  // The transport, EXECUTED (not read)
  // -------------------------------------------------------------------------
  // Every check above this line reads source text, and source text cannot prove what argv a shell
  // really builds. So the wrappers are RUN, against a resolver fixture whose model and effort each
  // contain a space AND a newline - the values the config schema admits and a line-delimited
  // transport silently mangles - with a recording `codex` stub first on PATH. What is asserted is
  // the argv the engine would really have received, atom for atom, plus the stdin it would have
  // read and the exit code it would have returned.
  //
  // `execProbes` is `true` (run every probe - the real payload and the pristine control copy) or a
  // SET of the finding ids a control targets: a control that sabotages one executed assertion has no
  // reason to pay for the other eleven wrapper runs, and the gating keeps this section's cost flat
  // as the number of executed findings grows.
  const wantsExec = (...ids) => execProbes === true
    || (execProbes instanceof Set && ids.some((i) => execProbes.has(i)));
  if (execProbes && tmpDir) {
    // Missing-host posture, identical to the role-resolver section's: a host that cannot be found
    // is a FAILURE saying the contract is unproven, never a silent skip. Nothing is printed when
    // the host IS there - the six executed findings below are that statement.
    if (!BASH) {
      add('sh-exec-host', 'a bash host is available to run the wrappers', false,
        'neither `bash` on PATH nor a Git-for-Windows bash could be executed - the wrapper transport is UNPROVEN in this run');
    } else {
      for (const [wrapper, short] of [['codex-review.sh', 'review'], ['codex-qa.sh', 'qa']]) {
        if (!wantsExec(`sh-exec-${short}-argv`, `sh-exec-${short}-stdin`, `sh-exec-${short}-exit`,
          `sh-exec-${short}-session-capture`, `sh-exec-${short}-bytes`)) continue;
        const probe = runWrapperWithStub(root, wrapper, tmpDir);
        const expected = [
          'exec', '-C', probe.projectRoot, '-m', HOSTILE_MODEL,
          '--sandbox', 'read-only', '-c', 'approval_policy=never', '-c', `model_reasoning_effort=${HOSTILE_EFFORT}`,
          '-o', LAST_FILE_ATOM,
        ];
        add(`sh-exec-${short}-argv`,
          `${wrapper} EXECUTED: the argv codex really receives is the locked flag set, with the resolved model and effort intact as ONE atom each (space and newline included)`,
          JSON.stringify(probe.atoms) === JSON.stringify(expected),
          probe.atoms === null ? `the wrapper did not reach codex (exit ${probe.status}): ${firstLine(probe.stderr)}`
            : JSON.stringify(probe.atoms));
        add(`sh-exec-${short}-stdin`, `${wrapper} EXECUTED: the brief reached codex on stdin, byte for byte, and never on argv`,
          probe.stdin === STUB_BRIEF && !(probe.atoms || []).some((a) => a.includes(STUB_BRIEF.trim())),
          probe.stdin === null ? 'nothing was recorded' : JSON.stringify(String(probe.stdin).slice(0, 40)));
        add(`sh-exec-${short}-exit`, `${wrapper} EXECUTED: codex's exit code is propagated unchanged`,
          probe.status === STUB_EXIT, `exit ${probe.status} (the stub exits ${STUB_EXIT})`);
        // THE CAPTURE, EXECUTED, AGAINST A STREAM-REALISTIC STUB. The stub put the session id ONLY
        // on stderr, as codex really does, and wrote a rollout into its own $CODEX_HOME. So this
        // finding proves the id was taken from the STORE - a wrapper that reads its own output
        // captures nothing here, exactly as it captured nothing on the real engine. The other
        // role's file must not exist at all: a crossed write would let a QA run hand a Reviewer
        // resume the wrong context.
        add(`sh-exec-${short}-session-capture`,
          `${wrapper} EXECUTED: with the session id ONLY on stderr (never on stdout), the id still lands in ${SESSION_FILES[short]} - it came from the session store - and the other role's file is never written`,
          probe.state(SESSION_FILES[short]) === STUB_SESSION_ID && probe.state(OTHER_SESSION_FILE[short]) === null,
          `${SESSION_FILES[short]}=${JSON.stringify(probe.state(SESSION_FILES[short]))}, ${OTHER_SESSION_FILE[short]}=${JSON.stringify(probe.state(OTHER_SESSION_FILE[short]))}`);
        // BYTE PRESERVATION, EXECUTED (GATES D-05). The final message carries a CR and a non-ASCII
        // byte and ends WITHOUT a newline, so a pass-through that re-terminates the last line is
        // caught - the hex is compared, not the text. The engine's own two streams must sit in the
        // run log byte for byte, and never on the caller's stderr.
        const logOk = probe.logHex.includes(STUB_STDOUT_HEX + STUB_STDERR_HEX);
        add(`sh-exec-${short}-bytes`,
          `${wrapper} EXECUTED: the caller's stdout is EXACTLY the final message codex wrote through -o (hex-compared, CR and a non-ASCII byte included, no re-terminated last line, none of codex's own stdout), and codex's own two streams landed in the run log byte for byte, never on the caller's stderr`,
          probe.stdoutHex === STUB_LAST_HEX && logOk && !probe.stderrHex.includes(STUB_STDERR_HEX),
          `stdout ${probe.stdoutHex || '(none)'} (expected ${STUB_LAST_HEX}); log carries the engine's bytes ${logOk}`);
      }
      // THE RESUME FORM, EXECUTED. Source text cannot prove what argv a shell really builds, and the
      // resume form is the one where a stray -C or --sandbox would not merely be wrong but rejected
      // by the engine after the operator has already paid for the pass. Both runs are asserted atom
      // for atom against the frozen form, with the hostile model and effort intact as ONE atom each.
      for (const [wrapper, short] of [['codex-review.sh', 'review'], ['codex-qa.sh', 'qa']]) {
        if (wantsExec(`sh-exec-${short}-resume-argv`, `sh-exec-${short}-resume-cwd`,
          `sh-exec-${short}-resume-records-id`)) {
          const probe = runWrapperWithStub(root, wrapper, tmpDir, ['--resume', STUB_EXPLICIT_ID]);
          const expected = resumeArgvFor(STUB_EXPLICIT_ID, HOSTILE_MODEL, HOSTILE_EFFORT);
          add(`sh-exec-${short}-resume-argv`,
            `${wrapper} --resume <id> EXECUTED: the argv codex really receives is the frozen resume form`,
            JSON.stringify(probe.atoms) === JSON.stringify(expected),
            probe.atoms === null ? `the wrapper did not reach codex (exit ${probe.status}): ${firstLine(probe.stderr)}`
              : JSON.stringify(probe.atoms));
          // The resume form has no -C, so the project root has to be the CWD - proven by the marker
          // file that exists only there, not by comparing two path notations.
          add(`sh-exec-${short}-resume-cwd`,
            `${wrapper} --resume EXECUTED: codex runs WITH the project root as its cwd (the resume form carries no -C)`,
            probe.cwdMark === 'marker', `the cwd probe saw ${JSON.stringify(probe.cwdMark)}`);
          // Same run, no extra host start: a resumed run RECORDS the id it resumed with. That is
          // what repairs the state file after an explicit --resume <id>, and it is why a resumed run
          // never reports itself unidentifiable - the store could not answer for it anyway.
          add(`sh-exec-${short}-resume-records-id`,
            `${wrapper} --resume <id> EXECUTED: the state file ends up holding the id that was resumed`,
            probe.state(SESSION_FILES[short]) === STUB_EXPLICIT_ID,
            `${SESSION_FILES[short]}=${JSON.stringify(probe.state(SESSION_FILES[short]))}`);
        }
        // A SILENT STORE, EXECUTED: the run happened but no session of ours can be identified. The
        // previously recorded id must NOT survive - a bare --resume replaying a stale session is the
        // failure the state file exists to prevent, and an empty file makes the next one refuse.
        if (wantsExec(`sh-exec-${short}-session-stale`)) {
          const probe = runWrapperWithStub(root, wrapper, tmpDir, [],
            { seedState: SEEDED_IDS, writeRollout: false });
          add(`sh-exec-${short}-session-stale`,
            `${wrapper} EXECUTED: a cold run the session store cannot account for CLEARS ${SESSION_FILES[short]} instead of leaving the previous id in it`,
            cleared(probe.state(SESSION_FILES[short])),
            `${SESSION_FILES[short]}=${JSON.stringify(probe.state(SESSION_FILES[short]))} (the seeded id was ${SEEDED_IDS[SESSION_FILES[short]]})`);
        }
        // THE REVIEWER'S CASE: a brief too short to leave a fingerprint, no rollout of our own, and
        // ONE unrelated fresh session in the store. The unrelated id must NOT be recorded - a bare
        // resume would otherwise enter a conversation this ticket never had.
        if (wantsExec(`sh-exec-${short}-session-fingerprint`)) {
          const probe = runWrapperWithStub(root, wrapper, tmpDir, [], {
            seedState: SEEDED_IDS,
            writeRollout: false,
            secondRollout: { id: STUB_OTHER_ID, carriesBrief: false },
            brief: SHORT_BRIEF,
          });
          add(`sh-exec-${short}-session-fingerprint`,
            `${wrapper} EXECUTED: a brief with no fingerprint records NOTHING even though one unrelated fresh session exists - the state is cleared, never populated with a stranger's id`,
            cleared(probe.state(SESSION_FILES[short])),
            `${SESSION_FILES[short]}=${JSON.stringify(probe.state(SESSION_FILES[short]))} (the unrelated session was ${STUB_OTHER_ID})`);
        }
        // AN UNWRITABLE STALE STATE MUST BE UNUSABLE. This is the case where a previous run could not
        // clear the file, so its id may be stale; the bare resume refuses instead of replaying it,
        // and the proof is that codex was never invoked at all.
        if (wantsExec(`sh-exec-${short}-resume-writable`)) {
          const probe = runWrapperWithStub(root, wrapper, tmpDir, ['--resume'],
            { seedState: SEEDED_IDS, readOnlyState: SESSION_FILES[short] });
          add(`sh-exec-${short}-resume-writable`,
            `${wrapper} EXECUTED: a bare --resume against an UNWRITABLE state file exits 2 and never invokes codex, so a stale id nobody could clear cannot be replayed`,
            probe.status === 2 && probe.atoms === null,
            `exit ${probe.status}; ${probe.atoms === null ? 'codex was not invoked' : `codex WAS invoked with ${probe.atoms.length} atoms`}`);
        }
        // TWO fresh sessions, both carrying this brief: identification is ambiguous, so NOTHING may
        // be recorded. This is the concurrent-codex case a "newest file wins" rule would get wrong.
        if (wantsExec(`sh-exec-${short}-session-ambiguous`)) {
          const probe = runWrapperWithStub(root, wrapper, tmpDir, [],
            { seedState: SEEDED_IDS, secondRollout: { id: STUB_OTHER_ID, carriesBrief: true } });
          add(`sh-exec-${short}-session-ambiguous`,
            `${wrapper} EXECUTED: when TWO sessions written during this run carry this run's brief, neither id is recorded (a second codex session is never mistaken for this one)`,
            cleared(probe.state(SESSION_FILES[short])),
            `${SESSION_FILES[short]}=${JSON.stringify(probe.state(SESSION_FILES[short]))}`);
        }
        if (wantsExec(`sh-exec-${short}-resume-state`)) {
          // Both role files are seeded with DIFFERENT ids, so this run answers which one was read.
          const probe = runWrapperWithStub(root, wrapper, tmpDir, ['--resume'], { seedState: SEEDED_IDS });
          const expected = resumeArgvFor(SEEDED_IDS[SESSION_FILES[short]], HOSTILE_MODEL, HOSTILE_EFFORT);
          add(`sh-exec-${short}-resume-state`,
            `${wrapper} --resume with NO id EXECUTED: the id comes from ${SESSION_FILES[short]}, with the other role's file sitting there carrying a different id`,
            JSON.stringify(probe.atoms) === JSON.stringify(expected),
            probe.atoms === null ? `the wrapper did not reach codex (exit ${probe.status}): ${firstLine(probe.stderr)}`
              : `resumed ${JSON.stringify((probe.atoms || [])[2])}`);
        }
        // THE STATE FILE IS PER TICKET, EXECUTED (PARPLAN-002): the PowerShell channel runs the same
        // KEY_PROBES table, so one brief must give one key on both channels.
        for (const k of KEY_PROBES) {
          const rid = `sh-exec-${short}-${k.id}`;
          if (!wantsExec(rid)) continue;
          const probe = runWrapperWithStub(root, wrapper, tmpDir, k.resume ? ['--resume'] : [],
            { brief: k.brief, seedState: k.seed(short) });
          const v = shKeyView(probe);
          add(rid, k.label(wrapper, short, '--resume'), k.ok(v, short), keyProbeDetail(v));
        }
        // THE BRIEF FILE, EXECUTED (D-13, contract D-15): the BRIEF_FILE_PROBES table the PowerShell
        // channel runs, plus the bash-only idle-stdin row. A row with `stdin` null pipes NOTHING (an
        // immediate end of input), never the default brief.
        for (const k of BRIEF_FILE_PROBES) {
          const rid = `sh-exec-${short}-${k.id}`;
          if (!wantsExec(rid)) continue;
          const probe = runWrapperWithStub(root, wrapper, tmpDir, k.resume ? ['--resume'] : [],
            { brief: k.stdin === null ? '' : k.stdin, flagBrief: k.file, seedState: k.seed(short),
              idleStdin: typeof k.idle === 'string' ? k.idle : false });
          const v = Object.assign(shKeyView(probe), { stdin: probe.stdin });
          add(rid, k.label(wrapper, short, '--brief-file', '--resume'), k.ok(v, short), keyProbeDetail(v));
        }
      }
      // THE CLASS BRANCH, EXECUTED. Everything above runs the classless path; source text cannot
      // prove that --class reaches the resolver and that the ROW's host is what codex is handed, so
      // both are asserted on the argv the stub really received. The fixture's row carries a
      // different model and effort from the role on purpose.
      if (wantsExec('sh-exec-review-class-argv')) {
        const probe = runWrapperWithStub(root, 'codex-review.sh', tmpDir, ['--class', 'docs']);
        const expected = [
          'exec', '-C', probe.projectRoot, '-m', ROW_MODEL,
          '--sandbox', 'read-only', '-c', 'approval_policy=never', '-c', `model_reasoning_effort=${ROW_EFFORT}`,
          '-o', LAST_FILE_ATOM,
        ];
        add('sh-exec-review-class-argv',
          'codex-review.sh --class docs EXECUTED: codex receives the ROW\'s model and effort, not the Reviewer role\'s',
          JSON.stringify(probe.atoms) === JSON.stringify(expected),
          probe.atoms === null ? `the wrapper did not reach codex (exit ${probe.status}): ${firstLine(probe.stderr)}`
            : `-m ${JSON.stringify(String(probe.atoms[4]))} effort atom ${JSON.stringify(String(probe.atoms[10]))}`);
      }
      if (wantsExec('sh-exec-review-class-empty')) {
        // An explicitly EMPTY class must refuse, never degrade into the classless contract - the
        // proof being that codex was not invoked at all (no recording) and the exit is 2.
        const probe = runWrapperWithStub(root, 'codex-review.sh', tmpDir, ['--class', '']);
        add('sh-exec-review-class-empty',
          'codex-review.sh --class "" EXECUTED: exit 2 and codex is never invoked (an empty class never falls back to the classless host)',
          probe.status === 2 && probe.atoms === null,
          `exit ${probe.status}; ${probe.atoms === null ? 'codex was not invoked' : `codex WAS invoked with ${probe.atoms.length} atoms`}`);
      }
    }
  }
  return out;
}

// The hostile-but-legal resolver values: the schema requires a non-empty string and nothing more, so
// both of these are valid config a project may really carry. The `--sandbox danger-full-access` text
// inside the model is there on purpose - if the transport ever split on whitespace it would become
// its own argv atom, i.e. a flag.
const HOSTILE_MODEL = 'atom 9\nrogue --sandbox danger-full-access';
const HOSTILE_EFFORT = 'high\nlow';
// The audit-table ROW's own host, deliberately different from the role's, so an executed --class
// run proves WHICH record reached codex rather than merely that the flag was accepted.
const ROW_MODEL = 'row-atom-3';
const ROW_EFFORT = 'medium';
const STUB_BRIEF = 'the brief for the transport probe\n';
const STUB_EXIT = 7;
// The id the stub prints in its header line, and the two ids a resume probe finds already recorded.
// They differ per role on purpose: "the wrapper resumed its OWN session" is a claim about WHICH of
// two files it read, and two equal ids would make a crossed read indistinguishable from a correct one.
const STUB_SESSION_ID = '019be9f2-0000-4000-8000-0000000000ab';
const STUB_EXPLICIT_ID = 'deadbeef-0000-4000-8000-000000000111';
// A second session written during the same run - the concurrent-codex case. When it carries this
// run's brief the identification is AMBIGUOUS and nothing may be recorded; when it does not, it is
// someone else's session and must simply be ignored.
const STUB_OTHER_ID = 'c0ffee11-0000-4000-8000-000000000222';
// The byte payloads. A bare CR inside and NO trailing newline: a line-oriented pass-through
// re-terminates the last line, which is exactly the corruption a text comparison cannot see.
const STUB_STDOUT = 'A\r\nB';
const STUB_STDERR = 'E1\r\nE2';
// A brief the fingerprint rule cannot use: no run of 24+ printable ASCII characters. The wrappers
// still accept it (it is neither empty nor whitespace), which is exactly why it must identify
// nothing rather than match everything.
const SHORT_BRIEF = 'short\n';
/** "Cleared" is either gone or empty: the clear deletes first and only truncates if that failed. */
const cleared = (v) => v === null || v === '';
const STUB_STDOUT_HEX = Buffer.from(STUB_STDOUT, 'utf8').toString('hex');
const STUB_STDERR_HEX = Buffer.from(STUB_STDERR, 'utf8').toString('hex');
// THE FINAL MESSAGE the stub writes through `-o` (GATES-004 D5). Different from its stdout on purpose,
// so "the wrapper's stdout is the -o file" cannot pass on codex's own stdout; a CR inside, a non-ASCII
// byte (written as an escape: this file is payload the provenance scan reads), no trailing newline.
const STUB_LAST = `BLOCKERS: none\r\nverdict ${String.fromCharCode(0xe9)} end`;
const STUB_LAST_HEX = Buffer.from(STUB_LAST, 'utf8').toString('hex');
// The engine's tokens line in the shape measured on codex-cli 0.156.1 (GATES-004 D0, the cold and the
// resumed run): on stderr, the words alone, then the figure with comma grouping on the next line.
const STUB_TOKENS = '12,345';
const STUB_TOKENS_TEXT = `\ntokens used\n${STUB_TOKENS}\n`;
// The capacity refusal: the recorded real text (RULEHOME-002) and its recorded exit code. Not measured
// in D0 - no capacity line appeared there - so the text is the recorded one.
const STUB_CAPACITY_TEXT = 'Selected model is at capacity\n';
const STUB_CAPACITY_EXIT = 1;
// D0 step 1's emitter, the bytes PS 5.1 `*>` failed to keep (GATES D-12): non-ASCII UTF-8, CRLF and LF
// line ends and a line longer than any console, on stdout and then on stderr.
// The non-ASCII characters are built from their code points: this file is payload the provenance scan reads.
const EMIT_STDOUT = `stdout LF line\nnon-ASCII UTF-8: caf${String.fromCharCode(0xe9)} ${String.fromCharCode(0x3bb)} `
  + `${String.fromCharCode(0x20ac)} ${String.fromCodePoint(0x1f600)}\r\n${'L'.repeat(300)}\nCRLF line\r\nlast stdout line LF\n`;
const EMIT_STDERR = `stderr LF line\nstderr non-ASCII: na${String.fromCharCode(0xef)}ve ${String.fromCharCode(0x20ac)}\r\ntokens used\n12,345\n`;
const EMIT_HEX = Buffer.from(EMIT_STDOUT + EMIT_STDERR, 'utf8').toString('hex');
/** The same bytes as a `printf '%b'` argument - the CR must reach the stub as an escape, not raw. */
const shBytes = (s) => s.replace(/\\/g, '\\\\').replace(/\r/g, '\\r').replace(/\n/g, '\\n');
const SEEDED_IDS = {
  'last-review-session.txt': 'aaaa1111-0000-4000-8000-000000000001',
  'last-qa-session.txt': 'bbbb2222-0000-4000-8000-000000000002',
};
const SESSION_FILES = { review: 'last-review-session.txt', qa: 'last-qa-session.txt' };
const OTHER_SESSION_FILE = { review: 'last-qa-session.txt', qa: 'last-review-session.txt' };

// THE STATE FILE IS ALSO PER TICKET (PARPLAN-002). Each wrapper reads a KEY from the brief - the
// first `Ticket:` line, else the last segment of the first `PLAN:` folder (trailing separators
// stripped, split on both / and \) - and records the session in `<stem>.<key>.txt`; a brief with
// neither line keeps the legacy file above, which is why every older executed row (STUB_BRIEF
// carries no such line) still asserts the legacy name. A value failing the character rule is a
// refusal, never a fall-back. The three expressions are the literal text both channels must carry.
// The value group is `(.*?)`, never `(.+?)`: a line with an EMPTY value must be FOUND, so that it
// fails the character rule and refuses, rather than be skipped for the next line or the legacy file.
const KEY_TICKET_RE = '^Ticket:[ \\t]*(.*?)[ \\t]*$';
const KEY_PLAN_RE = '^PLAN:[ \\t]*(.*?)[ \\t]*$';
const KEY_RULE_RE = '^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$';
const keyStemOf = (short) => SESSION_FILES[short].replace(/\.txt$/, '');
const keyedSessionFile = (short, key) => `${keyStemOf(short)}.${key}.txt`;
// The id a keyed probe finds already recorded - different from every other seeded id, so a run that
// resumed some other file's session cannot pass for one that resumed this.
const KEY_SEEDED_ID = 'abcd3333-0000-4000-8000-000000000003';
/** Every name in a probe project's state directory, sorted ([] when the directory does not exist). */
function stateDirFiles(projectRoot) {
  try { return fs.readdirSync(path.join(projectRoot, '.aiwf')).sort(); } catch (e) { return []; }
}
const sameFiles = (got, want) => JSON.stringify([...got].sort()) === JSON.stringify([...want].sort());
/** The stderr with colour codes and ALL whitespace removed: a host may wrap a long error line. */
const squeezed = (s) => String(s || '').replace(/\x1b\[[0-9;]*m/g, '').replace(/\s+/g, '');
const keyStateIs = (p, files) => sameFiles(p.stateFiles(), files);
/**
 * The key probes, run on BOTH channels and BOTH roles from this one table. `seed(short)` is the state
 * directory before the run, `resume` makes the run a bare resume, and `ok(view, short)` reads what
 * the run left behind through a channel-neutral view (psKeyView / shKeyView).
 */
const KEY_PROBES = [
  { id: 'key-capture', brief: `Ticket: PX-001\n${STUB_BRIEF}`, resume: false, seed: () => null,
    label: (f, s) => `${f} EXECUTED: a brief carrying "Ticket: PX-001" records the session in ${keyedSessionFile(s, 'PX-001')} and nowhere else - no legacy ${SESSION_FILES[s]}, no file of the other role`,
    ok: (p, s) => p.state(keyedSessionFile(s, 'PX-001')) === STUB_SESSION_ID && keyStateIs(p, [keyedSessionFile(s, 'PX-001')]) },
  { id: 'key-resume', brief: `Ticket: PX-001\n${STUB_BRIEF}`, resume: true, seed: (s) => ({ [keyedSessionFile(s, 'PX-001')]: KEY_SEEDED_ID }),
    label: (f, s, flag) => `${f} ${flag} EXECUTED: the "Ticket: PX-001" brief resumes the id recorded in ${keyedSessionFile(s, 'PX-001')} (no legacy file exists to fall back to), and that file still holds it afterwards`,
    ok: (p, s) => p.status === STUB_EXIT && p.invoked && (p.resumedId === undefined || p.resumedId === KEY_SEEDED_ID)
      && p.state(keyedSessionFile(s, 'PX-001')) === KEY_SEEDED_ID && keyStateIs(p, [keyedSessionFile(s, 'PX-001')]) },
  { id: 'key-foreign', brief: `Ticket: PX-002\n${STUB_BRIEF}`, resume: true,
    seed: (s) => ({ [keyedSessionFile(s, 'PX-001')]: KEY_SEEDED_ID, [SESSION_FILES[s]]: SEEDED_IDS[SESSION_FILES[s]] }),
    label: (f, s, flag) => `${f} ${flag} EXECUTED: a "Ticket: PX-002" brief finds nothing - PX-001's file and the legacy file sit there and are NOT taken - so it exits 2 naming ${keyedSessionFile(s, 'PX-002')}, and codex is never invoked`,
    ok: (p, s) => p.status === 2 && !p.invoked && squeezed(p.stderr).includes(keyedSessionFile(s, 'PX-002'))
      && p.state(keyedSessionFile(s, 'PX-001')) === KEY_SEEDED_ID && p.state(SESSION_FILES[s]) === SEEDED_IDS[SESSION_FILES[s]]
      && keyStateIs(p, [keyedSessionFile(s, 'PX-001'), SESSION_FILES[s]]) },
  { id: 'key-refuse-traversal', brief: `Ticket: ../evil\n${STUB_BRIEF}`, resume: false, seed: () => SEEDED_IDS,
    label: (f) => `${f} EXECUTED: "Ticket: ../evil" fails the character rule - exit 2 naming the line, codex never invoked, no state file written, the seeded legacy files untouched`,
    ok: (p) => p.status === 2 && !p.invoked && squeezed(p.stderr).includes('Ticket:../evil')
      && keyStateIs(p, Object.keys(SEEDED_IDS)) && Object.entries(SEEDED_IDS).every(([f, v]) => p.state(f) === v) },
  { id: 'key-refuse-space', brief: `Ticket: a b\n${STUB_BRIEF}`, resume: false, seed: () => null,
    label: (f) => `${f} EXECUTED: "Ticket: a b" (a space inside the value) fails the character rule - exit 2 naming the line, codex never invoked, no state file of any name written`,
    ok: (p) => p.status === 2 && !p.invoked && squeezed(p.stderr).includes('Ticket:ab') && keyStateIs(p, []) },
  // An EMPTY value is a value that fails the rule: the line is found and refuses - it is never skipped
  // for the PLAN: line below it, nor for the legacy file. The PLAN: line carries NO trailing blank on
  // purpose: `PLAN:   ` was refused even by the old `(.+?)` matcher (it captured one blank), so only
  // the truly empty line tells the two matchers apart.
  { id: 'key-refuse-empty-ticket', brief: `Ticket:\nPLAN: dev/backlogs/drafts/AB\n${STUB_BRIEF}`, resume: false, seed: () => null,
    label: (f, s) => `${f} EXECUTED: an EMPTY "Ticket:" line refuses - exit 2 naming the line, codex never invoked, no state file of any name written (never ${keyedSessionFile(s, 'AB')} from the PLAN: line below it, never the legacy file)`,
    ok: (p) => p.status === 2 && !p.invoked && squeezed(p.stderr).includes('Ticket:') && keyStateIs(p, []) },
  { id: 'key-refuse-empty-plan', brief: `PLAN:\n${STUB_BRIEF}`, resume: false, seed: () => SEEDED_IDS,
    label: (f) => `${f} EXECUTED: an EMPTY "PLAN:" line (and no Ticket: line) refuses - exit 2, codex never invoked, the seeded legacy files untouched and nothing else written`,
    ok: (p) => p.status === 2 && !p.invoked
      && keyStateIs(p, Object.keys(SEEDED_IDS)) && Object.entries(SEEDED_IDS).every(([f, v]) => p.state(f) === v) },
  { id: 'key-plan', brief: `PLAN: dev/backlogs/drafts/AB/\n${STUB_BRIEF}`, resume: false, seed: () => null,
    label: (f, s) => `${f} EXECUTED: a brief with no Ticket: line and "PLAN: dev/backlogs/drafts/AB/" keys the session by the folder's last segment - ${keyedSessionFile(s, 'AB')}, the trailing slash stripped`,
    ok: (p, s) => p.state(keyedSessionFile(s, 'AB')) === STUB_SESSION_ID && keyStateIs(p, [keyedSessionFile(s, 'AB')]) },
  { id: 'key-plan-backslash', brief: `PLAN: dev\\backlogs\\drafts\\AB\\\n${STUB_BRIEF}`, resume: false, seed: () => null,
    label: (f, s) => `${f} EXECUTED: the same PLAN: folder spelled with backslashes (and a trailing one) gives the same key - ${keyedSessionFile(s, 'AB')}`,
    ok: (p, s) => p.state(keyedSessionFile(s, 'AB')) === STUB_SESSION_ID && keyStateIs(p, [keyedSessionFile(s, 'AB')]) },
  { id: 'key-ticket-wins', brief: `Ticket: PX-003\nPLAN: dev/backlogs/drafts/AB\n${STUB_BRIEF}`, resume: false, seed: () => null,
    label: (f, s) => `${f} EXECUTED: a brief carrying BOTH lines is keyed by the Ticket: line - ${keyedSessionFile(s, 'PX-003')}, never the PLAN: folder's ${keyedSessionFile(s, 'AB')}`,
    ok: (p, s) => p.state(keyedSessionFile(s, 'PX-003')) === STUB_SESSION_ID && keyStateIs(p, [keyedSessionFile(s, 'PX-003')]) },
];
// The channel-neutral views. The PowerShell stub records no argv, so there the resumed id is read off
// the review wrapper's own run header; the QA wrapper prints none, and its resume is proven by the
// state file alone (a cold run would have recorded the stub's session id there instead).
const psKeyView = (probe, short) => ({
  status: probe.status, invoked: probe.stubInvoked, stderr: probe.stderrText, state: probe.state, stateFiles: probe.stateFiles,
  resumedId: short === 'review' ? ((/codex-review: run resumed (\S+),/.exec(probe.stderrText) || [])[1] || null) : undefined,
});
const shKeyView = (probe) => ({
  status: probe.status, invoked: probe.atoms !== null, stderr: probe.stderr, state: probe.state, stateFiles: probe.stateFiles,
  resumedId: probe.atoms && probe.atoms[1] === 'resume' ? probe.atoms[2] : null,
});
const keyProbeDetail = (v) => `exit ${v.status}; codex ${v.invoked ? 'invoked' : 'never invoked'}`
  + `${v.resumedId === undefined ? '' : `; resumed ${JSON.stringify(v.resumedId)}`}; state `
  + `${v.stateFiles().map((f) => `${f}=${JSON.stringify(v.state(f))}`).join(', ') || '(no file)'}`
  + `${v.status === 2 ? `; ${firstLine(String(v.stderr).replace(/\x1b\[[0-9;]*m/g, ''))}` : ''}`;

// THE BRIEF FILE (D-13, contract D-15). With -BriefFile / --brief-file the brief is read from that
// path; a missing, empty or whitespace-only file is exit 2 with its own one-line reason BEFORE any
// state read and any engine start; the flag AND a non-empty stdin is exit 2 (ambiguous); and the key
// rule reads the brief whichever way it arrived. The three refusals run as a BARE RESUME with no
// state file at all: a guard that sat after the state read would answer "no recorded session"
// instead, so the reason text pins where the refusal happens, not only that it happens. Without the
// flag every older executed row above is the unchanged stdin contract.
const BF_TICKET = 'PX-010';
const BF_BRIEF = `Ticket: ${BF_TICKET}\n${STUB_BRIEF}`;
const BF_STDIN_BRIEF = 'a second brief, arriving on stdin beside the file\n';
const BF_MISSING = Symbol('no brief file at that path');
const BF_IDLE_SLEEP_S = 25;
const BF_IDLE_TIMEOUT_MS = 15000;
/** The path a probe passes to the flag: its own file under the probe home, or one that does not exist. */
function flagBriefPath(home, flagBrief) {
  const p = path.join(home, flagBrief === BF_MISSING ? 'no-such-brief.txt' : 'flag-brief.txt');
  if (flagBrief !== BF_MISSING) fs.writeFileSync(p, flagBrief);
  return p;
}
const bfRefused = (reason) => (v) => v.status === 2 && !v.invoked && squeezed(v.stderr).includes(reason) && keyStateIs(v, []);
const BRIEF_FILE_PROBES = [
  { id: 'bf-capture', file: BF_BRIEF, stdin: null, resume: false, seed: () => null,
    label: (f, s, flag) => `${f} ${flag} EXECUTED: the brief is read from the file - codex runs on it, and the key comes from the FILE's "Ticket: ${BF_TICKET}" line (${keyedSessionFile(s, BF_TICKET)}, nothing else written)`,
    ok: (v, s) => v.status === STUB_EXIT && v.invoked && v.state(keyedSessionFile(s, BF_TICKET)) === STUB_SESSION_ID
      && keyStateIs(v, [keyedSessionFile(s, BF_TICKET)]) && (v.stdin === undefined || v.stdin === BF_BRIEF) },
  { id: 'bf-missing', file: BF_MISSING, stdin: null, resume: true, seed: () => null,
    label: (f, s, flag, resume) => `${f} ${flag} <missing path> ${resume} EXECUTED: exit 2 naming the missing file, before the state read - codex never invoked, no state file written`,
    ok: bfRefused('doesnotexist') },
  { id: 'bf-empty', file: '', stdin: null, resume: true, seed: () => null,
    label: (f, s, flag, resume) => `${f} ${flag} <empty file> ${resume} EXECUTED: exit 2 naming the empty file, before the state read - codex never invoked, no state file written`,
    ok: bfRefused('isemptyorwhitespace-only') },
  { id: 'bf-blank', file: ' \n\t\r\n', stdin: null, resume: true, seed: () => null,
    label: (f, s, flag, resume) => `${f} ${flag} <whitespace-only file> ${resume} EXECUTED: exit 2 naming the blank file, before the state read - codex never invoked, no state file written`,
    ok: bfRefused('isemptyorwhitespace-only') },
  { id: 'bf-both', file: BF_BRIEF, stdin: BF_STDIN_BRIEF, resume: false, seed: () => null,
    label: (f, s, flag) => `${f} ${flag} AND a non-empty brief on stdin EXECUTED: exit 2 (ambiguous) - codex never invoked, no state file written`,
    ok: bfRefused('ambiguous') },
  { id: 'bf-idle', file: BF_BRIEF, stdin: null, idle: '', shOnly: true, resume: false, seed: () => null,
    label: (f, s, flag) => `${f} ${flag} with an OPEN stdin that never delivers EXECUTED: stdin is read once, bounded, so the run completes on the file (no hang)`,
    ok: (v, s) => v.status === STUB_EXIT && v.invoked && v.state(keyedSessionFile(s, BF_TICKET)) === STUB_SESSION_ID },
  { id: 'bf-open', file: BF_BRIEF, stdin: null, idle: 'x\n', shOnly: true, resume: false, seed: () => null,
    label: (f, s, flag) => `${f} ${flag} with an OPEN stdin that delivers one line and then stays open EXECUTED: exit 2 (ambiguous) within the bounded read - codex never invoked, no hang`,
    ok: bfRefused('ambiguous') },
  // 65,536 spaces fill the read's cap, so the `x` behind them never decides: the bytes reach the cap,
  // the word is `cap`, and only the "the cap was filled" refusal can refuse it.
  { id: 'bf-cap', file: BF_BRIEF, stdin: null, idle: `${' '.repeat(65536)}x`, shOnly: true, resume: false, seed: () => null,
    label: (f, s, flag) => `${f} ${flag} with an OPEN stdin that fills the 64 KiB bound with spaces before any text EXECUTED: exit 2 (ambiguous, refused unread) - codex never invoked`,
    ok: bfRefused('ambiguous') },
];
// The FROZEN resume argv, as the wrapper source must spell it. `codex exec resume` has no -C and no
// --sandbox (they do not exist on the subcommand) and -m, which does exist, is deliberately unused:
// one uniform -c posture carries model, effort, sandbox_mode and approval_policy. The trailing `-`
// is part of the form.
const SH_RESUME_FROZEN = ['exec', 'resume', '"$RESUME_ID"',
  '-c', 'sandbox_mode=read-only', '-c', 'approval_policy=never',
  '-c', '"model=$ROLE_MODEL"', '-c', '"model_reasoning_effort=$ROLE_EFFORT"', '-o', '"$LAST_FILE"', '-'];
// The -o value is the run's own file - <temp>/pnp-codex/<stem>.last.txt, a name with a timestamp and a
// pid in it - so a recorded argv carries it as this placeholder once its shape was checked; a value
// of any other shape stays as it was and fails the comparison.
const LAST_FILE_ATOM = '<the run\'s own <temp>/pnp-codex/<stem>.last.txt>';
const LAST_FILE_SHAPE = /(?:^|[\\/])pnp-codex[\\/][A-Za-z0-9_.-]+-[0-9]{8}-[0-9]{6}-[0-9]+\.last\.txt$/;
const normalizeLastFile = (atoms) => atoms.map((a, i) => (i > 0 && atoms[i - 1] === '-o' && LAST_FILE_SHAPE.test(a) ? LAST_FILE_ATOM : a));
/** The resume argv codex really receives, given a session id and the resolved model/effort. */
const resumeArgvFor = (id, model, effort) => ['exec', 'resume', id,
  '-c', 'sandbox_mode=read-only', '-c', 'approval_policy=never',
  '-c', `model=${model}`, '-c', `model_reasoning_effort=${effort}`, '-o', LAST_FILE_ATOM, '-'];
const NUL_BYTE = String.fromCharCode(0);

/**
 * Runs one bash wrapper for real with a recording `codex` stub first on PATH, and returns what that
 * stub saw: the argv atoms (NUL-separated in the recording, because an argv atom may contain a
 * newline), the stdin bytes, and the wrapper's own exit code. The stub exits with a distinctive
 * code so exit-propagation is proven by the same run.
 */
// `prepare(projectRoot)` runs before the wrapper (the plan-gate probes write their plan folder
// into the probe's project with it).
// `flagBrief` passes --brief-file (a string is written to a file of its own first, BF_MISSING names a
// path that does not exist); `idleStdin` (a string) replaces the piped brief with a stdin that
// delivers exactly those bytes ('' for none) and then stays OPEN - a wrapper that reads it to its
// end blocks, and the run is cut at BF_IDLE_TIMEOUT_MS.
// `stubMode` and `runTemp` as in runPsWrapperWithStub: the stub's variant run, and the temp directory
// the wrapper's ${TMPDIR}/pnp-codex lives under.
function runWrapperWithStub(root, wrapper, tmpDir, extraArgs = [],
  { seedState = null, writeRollout = true, secondRollout = null, brief = STUB_BRIEF, readOnlyState = null, prepare = null, roleRecord = null,
    flagBrief = undefined, idleStdin = false, stubMode = '', runTemp = null } = {}) {
  const home = fs.mkdtempSync(path.join(tmpDir, 'sh-exec-'));
  const bin = path.join(home, 'bin');
  const projectRoot = path.join(home, 'project');
  const temp = runTemp || path.join(home, 'temp');
  fs.mkdirSync(bin, { recursive: true });
  fs.mkdirSync(temp, { recursive: true });
  fs.mkdirSync(path.join(projectRoot, '.claude', 'aiwf-native'), { recursive: true });
  // The CWD probe, without comparing path strings. The resume form has no -C, so the project root
  // must be the process cwd instead - and a Windows bash reports that cwd in its own notation
  // (a leading /c/ for the drive), not the one node handed the wrapper, which would make a textual
  // comparison fail for the wrong reason. A marker file that exists ONLY in the project root answers
  // the same question in whatever notation the shell happens to use.
  fs.writeFileSync(path.join(projectRoot, 'pnp-cwd-marker.txt'), 'marker\n');
  // Both role files are seeded, never just one: "the wrapper read its own" is only proven when the
  // other role's file was sitting there carrying a different id and was NOT taken.
  if (seedState) {
    fs.mkdirSync(path.join(projectRoot, '.aiwf'), { recursive: true });
    for (const [file, id] of Object.entries(seedState)) {
      fs.writeFileSync(path.join(projectRoot, '.aiwf', file), `${id}\n`);
    }
  }
  // A state file the wrapper cannot write is the "a previous run failed to clear it" case: its
  // content is exactly the stale id a bare resume must refuse to replay.
  if (readOnlyState) fs.chmodSync(path.join(projectRoot, '.aiwf', readOnlyState), 0o444);
  if (prepare) prepare(projectRoot);
  // `roleRecord` replaces the roles' own host (default: the hostile model and effort).
  const record = roleRecord || { engine: 'codex', model: HOSTILE_MODEL, effort: HOSTILE_EFFORT };
  // The ROW deliberately carries a DIFFERENT model and effort from the role. That asymmetry is the
  // whole proof: with --class the argv must show the row's values, so a wrapper that accepted the
  // flag and then resolved the role anyway is caught by the atoms rather than by reading its source.
  fs.writeFileSync(path.join(projectRoot, '.claude', 'aiwf-native', 'roles.json'),
    JSON.stringify({
      reviewer: record,
      qa: record,
      qal: Object.assign({ enabled: true }, record),
      review: {
        plan: { passes: 2, engine: 'codex', model: ROW_MODEL, effort: ROW_EFFORT },
        code: { passes: 1, engine: 'codex', model: ROW_MODEL, effort: ROW_EFFORT },
        docs: { passes: 1, engine: 'codex', model: ROW_MODEL, effort: ROW_EFFORT },
      },
    }));

  const argvOut = path.join(home, 'argv.bin');
  const stdinOut = path.join(home, 'stdin.bin');
  const cwdOut = path.join(home, 'cwd.txt');
  const codexHome = path.join(home, 'codex-home');
  const stub = path.join(bin, 'codex');
  // THE STUB IS STREAM-REALISTIC, and that is the whole point of it. codex 0.154 prints its
  // configuration banner - the line carrying the session id - on STDERR and reserves STDOUT for the
  // final message, so the stub does exactly that: nothing on stdout ever carries the id. A wrapper
  // that reads the id out of its own output therefore captures nothing here, which is what a real
  // run does too. The stub also writes a rollout file into its own $CODEX_HOME, because that store
  // is where the id really comes from, and it emits a byte payload with a CR in it on BOTH streams
  // so the caller-visible bytes can be compared for equality, not merely for content.
  const rollout = (id, text) => 'D="$CODEX_HOME/sessions/2026/09/17"\n'
    + 'mkdir -p "$D"\n'
    + `printf '{"type":"session_meta","payload":{"session_id":"${id}"}}\\n' > "$D/rollout-2026-09-17T18-00-00-${id}.jsonl"\n`
    + `printf '%s\\n' "${text}" >> "$D/rollout-2026-09-17T18-00-00-${id}.jsonl"\n`;
  fs.writeFileSync(stub,
    '#!/usr/bin/env bash\n'
    + ': > "$PNP_ARGV_OUT"\n'
    + 'for a in "$@"; do printf \'%s\\0\' "$a" >> "$PNP_ARGV_OUT"; done\n'
    // The -o value: where the final message goes (GATES-004 D5).
    + 'LAST_OUT=\'\'\nprev=\'\'\nfor a in "$@"; do if [ "$prev" = \'-o\' ]; then LAST_OUT="$a"; fi; prev="$a"; done\n'
    + 'if [ -f ./pnp-cwd-marker.txt ]; then printf \'marker\' > "$PNP_CWD_OUT"; else printf \'no-marker\' > "$PNP_CWD_OUT"; fi\n'
    // The brief is written to the recording FIRST and read back from it: a `$(cat)` capture would
    // eat the trailing newline, and "byte for byte on stdin" is one of the things being asserted.
    + 'cat > "$PNP_STDIN_OUT"\n'
    + 'BRIEF="$(cat "$PNP_STDIN_OUT")"\n'
    + 'if [ "${PNP_STUB_MODE:-}" = emit ]; then\n'
    + `  printf '%b' '${shBytes(EMIT_STDOUT)}'\n`
    + `  printf '%b' '${shBytes(EMIT_STDERR)}' >&2\n`
    + `  if [ -n "$LAST_OUT" ]; then printf '%b' '${shBytes(STUB_LAST)}' > "$LAST_OUT"; fi\n`
    + `  exit ${STUB_EXIT}\n`
    + 'fi\n'
    + `printf 'session id: %s\\n' '${STUB_SESSION_ID}' >&2\n`
    + (writeRollout ? rollout(STUB_SESSION_ID, '$BRIEF') : '')
    + (secondRollout ? rollout(secondRollout.id, secondRollout.carriesBrief ? '$BRIEF' : 'a different session') : '')
    + `printf '%b' '${shBytes(STUB_STDOUT)}'\n`
    + `printf '%b' '${shBytes(STUB_STDERR)}' >&2\n`
    + 'case "${PNP_STUB_MODE:-}" in no-last|capacity) ;; *) if [ -n "$LAST_OUT" ]; then '
    + `printf '%b' '${shBytes(STUB_LAST)}' > "$LAST_OUT"; fi ;; esac\n`
    + `case "\${PNP_STUB_MODE:-}" in no-tokens|capacity) ;; *) printf '%b' '${shBytes(STUB_TOKENS_TEXT)}' >&2 ;; esac\n`
    + `if [ "\${PNP_STUB_MODE:-}" = capacity ]; then printf '%b' '${shBytes(STUB_CAPACITY_TEXT)}' >&2; exit ${STUB_CAPACITY_EXIT}; fi\n`
    + `exit ${STUB_EXIT}\n`);
  fs.chmodSync(stub, 0o755);

  const sep = process.platform === 'win32' ? ';' : ':';
  const env = Object.assign({}, process.env, {
    PATH: bin + sep + process.env.PATH,
    PNP_ARGV_OUT: argvOut,
    PNP_STDIN_OUT: stdinOut,
    PNP_CWD_OUT: cwdOut,
    CODEX_HOME: codexHome,
    TMPDIR: temp,
    TEMP: temp,
    PNP_STUB_MODE: stubMode,
  });
  const flagArgs = flagBrief === undefined ? [] : ['--brief-file', flagBriefPath(home, flagBrief)];
  const wrapperArgv = [path.join(root, 'scripts', 'native', 'sh', wrapper), '--project-root', projectRoot, ...flagArgs, ...extraArgs];
  // The idle stdin is a process substitution whose writer sleeps with its stderr detached, so it
  // holds none of the pipes this process waits on: the wrapper's own exit ends the run.
  // The bytes travel through a FILE, not the environment: a 64 KiB payload is past what a Windows
  // environment variable can carry.
  const idleBytesFile = path.join(home, 'idle-stdin.bin');
  if (typeof idleStdin === 'string') fs.writeFileSync(idleBytesFile, idleStdin);
  const r = typeof idleStdin === 'string'
    ? spawnSync(BASH, ['-c', `exec "$BASH" "$@" < <(exec 2>/dev/null; cat "$PNP_IDLE_FILE"; exec sleep ${BF_IDLE_SLEEP_S})`, 'pnp-idle-stdin', ...wrapperArgv],
      { env: Object.assign({}, env, { PNP_IDLE_FILE: idleBytesFile }), timeout: BF_IDLE_TIMEOUT_MS })
    : spawnSync(BASH, wrapperArgv, { input: Buffer.from(brief, 'utf8'), env });
  const recorded = readText(argvOut);
  const text = (buf) => (buf === null || buf === undefined ? '' : buf.toString('utf8'));
  return {
    projectRoot,
    status: r.status,
    stderr: text(r.stderr),
    // Raw bytes, because "the caller's output is unchanged" is a claim about bytes: a line-oriented
    // pass-through that re-terminates the last line looks identical in any text comparison.
    stdoutHex: (r.stdout || Buffer.alloc(0)).toString('hex'),
    stderrHex: (r.stderr || Buffer.alloc(0)).toString('hex'),
    // The recording ends with a trailing NUL, so the last split element is always the empty string.
    // The run's own -o file is read as LAST_FILE_ATOM once its shape was checked (normalizeLastFile).
    atoms: recorded === null ? null : normalizeLastFile(recorded.split(NUL_BYTE).slice(0, -1)),
    stdin: readText(stdinOut),
    // The run's own files under ${TMPDIR}/pnp-codex: the log names, and the first log's bytes.
    ...(() => { const run = runFilesIn(temp); return { runDir: run.dir, logs: run.logs, logHex: run.logHex }; })(),
    cwdMark: readText(cwdOut),
    // null when the wrapper never wrote that role's state file - which is itself an assertion.
    state: (file) => { const t = readText(path.join(projectRoot, '.aiwf', file)); return t === null ? null : t.trim(); },
    stateFiles: () => stateDirFiles(projectRoot),
  };
}

// A control copies ONLY the four wrapper files (the findings above read nothing else), so a
// sabotage costs four file copies rather than a payload tree - plus the plan gate's two engine
// files, at the same relative path, which the review wrapper runs on every brief.
function copyShChannel(from, to) {
  const src = path.join(from, 'scripts', 'native', 'sh');
  const dst = path.join(to, 'scripts', 'native', 'sh');
  fs.mkdirSync(dst, { recursive: true });
  for (const name of fs.readdirSync(src)) fs.copyFileSync(path.join(src, name), path.join(dst, name));
  copyPlanGateEngine(from, to);
}
const shRel = (file) => ['scripts', 'native', 'sh', file];
/** Drops one line out of a wrapper's CODEX_ARGS block (the array lines are indented by two). */
const dropArgLine = (file, literal) => (r) => patchText(r, shRel(file), new RegExp(`\\n {2}${literal}\\n`), '\n');
const replaceArgLine = (file, literal, replacement) => (r) => patchText(r, shRel(file), new RegExp(`\\n {2}${literal}\\n`), `\n  ${replacement}\n`);

/** The per-file controls for the two read-only wrappers, which are structurally identical. */
function readOnlyWrapperControls(file, short) {
  const at = shRel(file);
  return [
    { id: `sh-${short}-exec`, label: `${file}: the exec atom dropped from the argv`, apply: dropArgLine(file, 'exec') },
    { id: `sh-${short}-sandbox`, label: `${file}: the --sandbox read-only pair dropped`, apply: dropArgLine(file, '--sandbox read-only') },
    { id: `sh-${short}-approval`, label: `${file}: the approval_policy pin dropped`, apply: dropArgLine(file, '-c approval_policy=never') },
    { id: `sh-${short}-no-danger`, label: `${file}: the sandbox switched to danger-full-access`, apply: replaceArgLine(file, '--sandbox read-only', '--sandbox danger-full-access') },
    { id: `sh-${short}-no-bypass`, label: `${file}: a --dangerously-bypass flag smuggled into the argv`, apply: replaceArgLine(file, '-c approval_policy=never', '--dangerously-bypass-approvals-and-sandbox') },
    { id: `sh-${short}-no-ignore`, label: `${file}: --ignore-user-config smuggled into the argv`, apply: replaceArgLine(file, 'exec', 'exec\n  --ignore-user-config') },
    { id: `sh-${short}-stdin`, label: `${file}: the stdin pipe replaced by a plain call`, apply: (r) => patchText(r, at, /printf '%s\\n' "\$PROMPT" \| codex/, 'codex') },
    { id: `sh-${short}-no-argv-prompt`, label: `${file}: the prompt appended to the argv`, apply: (r) => patchText(r, at, /codex "\$\{CODEX_ARGS\[@\]\}"/, 'codex "${CODEX_ARGS[@]}" "$PROMPT"') },
    { id: `sh-${short}-empty-prompt`, label: `${file}: the empty-prompt guard defanged`, apply: (r) => patchText(r, at, /tr -d '\[:space:\]'/, 'cat') },
    { id: `sh-${short}-cwd`, label: `${file}: an absolute path baked into -C`, apply: replaceArgLine(file, '-C "\\$PROJECT_ROOT"', '-C /home/someone/repo') },
    { id: `sh-${short}-project-root`, label: `${file}: --project-root no longer required`, apply: (r) => patchText(r, at, /\[ -n "\$PROJECT_ROOT" \] \|\| fail/, 'true || fail') },
    // GLOBAL on purpose: codex-review.sh calls the resolver twice (with and without --class), and a
    // control that sabotaged only the first call would leave the assertion green and prove nothing.
    { id: `sh-${short}-resolver`, label: `${file}: the resolver called with a hardcoded roles path`, apply: (r) => patchText(r, at, /--roles-path "\$ROLES_PATH"/g, '--roles-path roles.json') },
    { id: `sh-${short}-model`, label: `${file}: a model literal in place of the resolved one`, apply: replaceArgLine(file, '-m "\\$ROLE_MODEL"', '-m gpt-5') },
    { id: `sh-${short}-no-model-literal`, label: `${file}: a model literal in -m (the generalized negative)`, apply: replaceArgLine(file, '-m "\\$ROLE_MODEL"', '-m gpt-5') },
    { id: `sh-${short}-engine-mismatch`, label: `${file}: the engine-mismatch guard removed`, apply: (r) => patchText(r, at, /\[ "\$ROLE_ENGINE" != 'codex' \]/, '[ -z "$ROLE_ENGINE" ]') },
    { id: `sh-${short}-effort`, label: `${file}: the model_reasoning_effort pin dropped`, apply: dropArgLine(file, '-c "model_reasoning_effort=\\$ROLE_EFFORT"') },
    { id: `sh-${short}-exit-code`, label: `${file}: codex's exit code swallowed`, apply: (r) => patchText(r, at, /exit "\$status"/, 'exit 0') },
    { id: `sh-${short}-transport`, label: `${file}: the NUL-delimited transport regressed to line-delimited`, apply: lineDelimitedTransport(file) },
    // The three EXECUTED controls. Each breaks a different half of the same run, and each is
    // detectable only because the wrapper is really executed: the argv one is exactly the defect a
    // source-reading check cannot see, since the line-delimited source looks perfectly reasonable.
    { id: `sh-exec-${short}-argv`, label: `${file}: line-delimited transport, so a newline in the model shifts the argv`, apply: lineDelimitedTransport(file) },
    { id: `sh-exec-${short}-stdin`, label: `${file}: the brief no longer piped to codex`,
      apply: (r) => patchText(r, at, /printf '%s\\n' "\$PROMPT" \| codex/, 'codex') },
    { id: `sh-exec-${short}-exit`, label: `${file}: codex's exit code swallowed (executed)`,
      apply: (r) => patchText(r, at, /exit "\$status"/, 'exit 0') },
    // The resume posture and the per-role state file: one sabotage per assertion, each of them a way
    // the resume could be wrong in production - the flag gone, the frozen argv altered, a flag that
    // does not exist on the subcommand smuggled in, a resume that never enters the project root, a
    // state file crossed between the two roles, and the output taken away from the human reading it.
    { id: `sh-${short}-resume-flag`, label: `${file}: the --resume case dropped from the argument loop`,
      apply: (r) => patchText(r, at, /--resume\)/, '--resume-not-here)') },
    { id: `sh-${short}-resume-argv`, label: `${file}: the sandbox_mode pin dropped from the frozen resume argv`,
      apply: (r) => patchText(r, at, /\n {2}-c sandbox_mode=read-only\n/, '\n') },
    { id: `sh-${short}-resume-posture`, label: `${file}: -m smuggled back into the resume argv`,
      apply: (r) => patchText(r, at, /\n {2}resume "\$RESUME_ID"\n/, '\n  resume "$RESUME_ID"\n  -m "$ROLE_MODEL"\n') },
    { id: `sh-${short}-resume-cwd`, label: `${file}: the resume no longer enters the project root (and has no -C to make up for it)`,
      apply: (r) => patchText(r, at, /\n *cd "\$PROJECT_ROOT" \|\| fail[^\n]*\n/, '\n') },
    { id: `sh-${short}-session-state`, label: `${file}: the state file crossed to the other role's`,
      apply: (r) => patchText(r, at, new RegExp(`/${SESSION_FILES[short]}"`), `/${OTHER_SESSION_FILE[short]}"`) },
    { id: `sh-${short}-stream-purity`, label: `${file}: codex's streams piped through tee into the log instead of redirected to it`,
      apply: (r) => patchText(r, at, 'codex "${CODEX_ARGS[@]}" > "$LOG_FILE" 2>&1 || status=$?', () => 'codex "${CODEX_ARGS[@]}" 2>&1 | tee "$LOG_FILE" || status=$?') },
    { id: `sh-${short}-stdout-verdict`, label: `${file}: the log line printed on stdout instead of stderr`,
      apply: (r) => patchText(r, at, /(printf '[a-z-]+: log %s\\n' "\$LOG_SHOWN") >&2/, (m, head) => head) },
    { id: `sh-${short}-last-message`, label: `${file}: the -o pair dropped from the cold argv`,
      apply: dropArgLine(file, '-o "\\$LAST_FILE"') },
    { id: `sh-${short}-session-store`, label: `${file}: the "exactly one candidate" rule relaxed to "take the first"`,
      apply: (r) => patchText(r, at, /if \(mine\.length !== 1\) process\.exit\(0\);/, 'if (mine.length === 0) process.exit(0);') },
    { id: `sh-${short}-session-stale`, label: `${file}: an unidentified cold run leaves the previous id in place`,
      apply: (r) => patchText(r, at, /\n *clear_session_state\n\}/, '\n  true\n}') },
    { id: `sh-${short}-session-fingerprint`, label: `${file}: a brief with no fingerprint matches EVERY fresh rollout again`,
      apply: (r) => patchText(r, at, /if \(!fp\) process\.exit\(0\);/, 'if (false) process.exit(0);') },
    { id: `sh-${short}-session-clear-verified`, label: `${file}: the clear is claimed without re-reading the file`,
      apply: (r) => patchText(r, at, /if \[ -n "\$left" \]; then/, 'if [ -n "" ]; then') },
    { id: `sh-${short}-resume-known-id`, label: `${file}: a resumed run searches the store instead of recording the id it already knows`,
      apply: (r) => patchText(r, at, /\n *id="\$RESUME_ID"\n/, '\n    id=""\n') },
    { id: `sh-${short}-resume-writable`, label: `${file}: the writability guard dropped from the bare-resume path`,
      apply: (r) => patchText(r, at, /\[ -w "\$SESSION_STATE" \] \|\| fail/, 'true || fail') },
    // The executed halves. The state-file cross is listed twice on purpose - once against the check
    // that reads the source and once against the run that proves which file was really read - because
    // the two would rot apart: a source check can keep passing on a name that nothing opens.
    { id: `sh-exec-${short}-resume-argv`, label: `${file}: the sandbox_mode pin dropped from the resume argv (executed)`,
      apply: (r) => patchText(r, at, /\n {2}-c sandbox_mode=read-only\n/, '\n') },
    { id: `sh-exec-${short}-resume-cwd`, label: `${file}: the resume runs from the caller's cwd (executed)`,
      apply: (r) => patchText(r, at, /\n *cd "\$PROJECT_ROOT" \|\| fail[^\n]*\n/, '\n') },
    { id: `sh-exec-${short}-resume-state`, label: `${file}: --resume reads the OTHER role's state file (executed)`,
      apply: (r) => patchText(r, at, new RegExp(`/${SESSION_FILES[short]}"`), `/${OTHER_SESSION_FILE[short]}"`) },
    // The executed capture control is the REAL regression: reading the id out of the wrapper's own
    // output. The stub puts the banner on stderr only, exactly as codex does, so a wrapper that
    // parses its own stdout records nothing - which is precisely what happened on the live engine.
    { id: `sh-exec-${short}-session-capture`, label: `${file}: the id parsed from the wrapper's own stdout again instead of the session store (executed)`,
      apply: (r) => patchText(r, at, /id="\$\(PNP_SESSIONS=[^\n]*\n/,
        'id="$(printf \'%s\' "$PNP_STDOUT_COPY" | sed -n \'s/.*session id: \\([0-9a-f-]*\\).*/\\1/p\' || true)"\n') },
    { id: `sh-exec-${short}-bytes`, label: `${file}: the final message pushed through a line-oriented shell loop (executed)`,
      apply: (r) => patchText(r, at, 'cat "$LAST_FILE" || true',
        () => 'while IFS= read -r pnp_line; do printf \'%s\\n\' "$pnp_line"; done < "$LAST_FILE" || true') },
    { id: `sh-exec-${short}-session-stale`, label: `${file}: an unidentified cold run leaves the previous id in place (executed)`,
      apply: (r) => patchText(r, at, /\n *clear_session_state\n\}/, '\n  true\n}') },
    { id: `sh-exec-${short}-session-fingerprint`, label: `${file}: a brief with no fingerprint matches every fresh rollout, so a stranger's id is recorded (executed)`,
      apply: (r) => patchText(r, at, /if \(!fp\) process\.exit\(0\);/, 'if (false) process.exit(0);') },
    { id: `sh-exec-${short}-resume-writable`, label: `${file}: a bare --resume accepts a state file nobody could have cleared (executed)`,
      apply: (r) => patchText(r, at, /\[ -w "\$SESSION_STATE" \] \|\| fail/, 'true || fail') },
    { id: `sh-exec-${short}-resume-records-id`, label: `${file}: a resumed run records nothing, leaving the previous id in the state file (executed)`,
      apply: (r) => patchText(r, at, /\n *id="\$RESUME_ID"\n/, '\n    id=""\n') },
    { id: `sh-exec-${short}-session-ambiguous`, label: `${file}: "exactly one candidate" relaxed to "take the first", so a concurrent session can be recorded (executed)`,
      apply: (r) => patchText(r, at, /if \(mine\.length !== 1\) process\.exit\(0\);/, 'if (mine.length === 0) process.exit(0);\nmine.length = 1;') },
    // The per-ticket key (PARPLAN-002), the mirror of the PowerShell controls: one sabotage per row.
    // Replacements are FUNCTIONS wherever the text carries a `$`.
    { id: `sh-${short}-session-key`, label: `${file}: the character rule widened to any value`,
      apply: (r) => patchText(r, at, `/${KEY_RULE_RE}/`, () => '/^.+$/') },
    { id: `sh-exec-${short}-key-capture`, label: `${file}: the keyed file name dropped, every brief back on the shared file (executed)`,
      apply: (r) => patchText(r, at, `/${keyStemOf(short)}.$SESSION_KEY.txt"`, () => `/${SESSION_FILES[short]}"`) },
    { id: `sh-exec-${short}-key-resume`, label: `${file}: the Ticket: line no longer read, so a keyed bare resume looks for the shared file (executed)`,
      apply: (r) => patchText(r, at, `/${KEY_TICKET_RE}/`, () => `/${KEY_TICKET_RE.replace('Ticket:', 'Ticket-Ref:')}/`) },
    { id: `sh-exec-${short}-key-foreign`, label: `${file}: a missing keyed file falls back to the shared one (executed)`,
      apply: (r) => patchText(r, at, `SESSION_STATE="$PROJECT_ROOT_ABS/$SCRATCH_REL/${SESSION_FILES[short]}"\nfi\n`,
        (m) => `${m}[ -f "$SESSION_STATE" ] || SESSION_STATE="$PROJECT_ROOT_ABS/$SCRATCH_REL/${SESSION_FILES[short]}"\n`) },
    { id: `sh-exec-${short}-key-refuse-traversal`, label: `${file}: the character rule bypassed, so "../evil" reaches the file name (executed)`,
      apply: (r) => patchText(r, at, 'return [3, line];', () => 'return [0, value];') },
    { id: `sh-exec-${short}-key-refuse-space`, label: `${file}: the character rule widened to admit a space (executed)`,
      apply: (r) => patchText(r, at, '[A-Za-z0-9_.-]{0,63}', () => '[A-Za-z0-9_. -]{0,63}') },
    { id: `sh-exec-${short}-key-plan`, label: `${file}: the PLAN: folder's trailing separator no longer stripped (executed)`,
      apply: (r) => patchText(r, at, 'm[1].replace(/[\\\\/]+$/, "")', () => 'm[1]') },
    { id: `sh-exec-${short}-key-plan-backslash`, label: `${file}: the PLAN: folder split on / only, so a backslash path never yields its last segment (executed)`,
      apply: (r) => patchText(r, at, '.split(/[\\\\/]/)', () => '.split("/")') },
    { id: `sh-exec-${short}-key-ticket-wins`, label: `${file}: the PLAN: line read even when a Ticket: line was found (executed)`,
      apply: (r) => patchText(r, at, 'if (line === null) for (const l of lines)', () => 'for (const l of lines)') },
    { id: `sh-exec-${short}-key-refuse-empty-ticket`, label: `${file}: the Ticket: matcher back on (.+?), so an empty Ticket: line is skipped (executed)`,
      apply: (r) => patchText(r, at, `/${KEY_TICKET_RE}/`, () => `/${KEY_TICKET_RE.replace('(.*?)', '(.+?)')}/`) },
    { id: `sh-exec-${short}-key-refuse-empty-plan`, label: `${file}: the PLAN: matcher back on (.+?), so an empty PLAN: line is skipped (executed)`,
      apply: (r) => patchText(r, at, `/${KEY_PLAN_RE}/`, () => `/${KEY_PLAN_RE.replace('(.*?)', '(.+?)')}/`) },
    // The brief file (D-13, contract D-15), the mirror of the PowerShell controls, plus the one the
    // bash channel has alone: the readiness test dropped, so an idle stdin blocks the wrapper.
    { id: `sh-exec-${short}-bf-capture`, label: `${file}: --brief-file reads the file and then drops it (executed)`,
      apply: (r) => patchText(r, at, 'PROMPT="$(cat -- "$BRIEF_FILE" 2>/dev/null)"', () => 'PROMPT=""') },
    { id: `sh-exec-${short}-bf-missing`, label: `${file}: the missing-file refusal removed, so a missing brief file reaches the read (executed)`,
      apply: (r) => patchText(r, at, 'if [ -z "$BRIEF_FILE" ] || [ ! -f "$BRIEF_FILE" ]; then', () => 'if false; then') },
    { id: `sh-exec-${short}-bf-empty`, label: `${file}: the empty-file refusal removed, so an empty brief file reaches the state read (executed)`,
      apply: (r) => patchText(r, at, 'has_text "$PROMPT" || fail', () => 'true || fail') },
    { id: `sh-exec-${short}-bf-blank`, label: `${file}: "has text" narrowed to "non-empty", so a whitespace-only brief file passes (executed)`,
      apply: (r) => patchText(r, at, '*[![:space:]]*) return 0 ;;', () => '?*) return 0 ;;') },
    { id: `sh-exec-${short}-bf-both`, label: `${file}: --brief-file AND a brief on stdin accepted together (executed)`,
      apply: (r) => patchText(r, at, 'text) fail "--brief-file', () => 'text) true "--brief-file') },
    { id: `sh-exec-${short}-bf-idle`, label: `${file}: the stdin read's time bound dropped, so an idle stdin blocks the run (executed)`,
      apply: (r) => patchText(r, at, '\nsetTimeout(finish, 2000);\n', () => '\n') },
    { id: `sh-exec-${short}-bf-open`, label: `${file}: the bounded stdin read replaced by cat, so a stdin that stays open blocks the run (executed)`,
      apply: (r) => patchText(r, at, 'STDIN_WORD="$(node -e "$STDIN_BOUND_JS" 2>/dev/null)"',
        () => 'STDIN_WORD="$(if has_text "$(cat)"; then printf text; else printf empty; fi)"') },
    { id: `sh-exec-${short}-bf-cap`, label: `${file}: the "the cap was filled" refusal removed, so text behind 64 KiB of whitespace slips past (executed)`,
      apply: (r) => patchText(r, at, 'cap) fail "--brief-file', () => 'cap) true "--brief-file') },
  ];
}

/**
 * The sabotage the executed probe exists for: the transport goes back to newline-delimited fields
 * read from a shell variable - which is what this wrapper shipped before the review found it, and
 * which reads as entirely ordinary shell.
 */
function lineDelimitedTransport(file) {
  const at = shRel(file);
  return (r) => {
    const p = path.join(r, ...at);
    const src = readText(p);
    const fields = file === 'codex-qal.sh' ? 'ROLE_ENGINE ROLE_MODEL ROLE_EFFORT ROLE_ENABLED' : 'ROLE_ENGINE ROLE_MODEL ROLE_EFFORT';
    const reads = fields.split(' ').map((v) => `  IFS= read -r ${v}`).join('\n');
    const broken = src
      .replace(/\.join\("\\u0000"\) \+ "\\u0000"/, '.join("\\n") + "\\n"')
      .replace(/if ! \{[\s\S]*?\} < <\(PNP_SNAPSHOT="\$snapshot" node -e "\$FIELDS_JS"\); then[\s\S]*?\nfi\n/,
        `fields="$(PNP_SNAPSHOT="$snapshot" node -e "$FIELDS_JS")"\n{\n${reads}\n} <<< "$fields"\n`);
    fs.writeFileSync(p, broken);
  };
}

const QAL = 'codex-qal.sh';
const QAL_AT = shRel(QAL);
const ROLES_SH = 'aiwf-roles.sh';
const ROLES_AT = shRel(ROLES_SH);
const SH_CONTROLS = [
  { id: 'sh-channel-files', label: 'one wrapper missing from the channel', apply: (r) => fs.rmSync(path.join(r, ...shRel('codex-qa.sh'))) },
  { id: 'sh-review-class', label: 'codex-review.sh parses --class but never forwards it to the resolver',
    apply: (r) => patchText(r, shRel('codex-review.sh'), /--role reviewer --class "\$CLASS" --roles-path "\$ROLES_PATH"/, '--role reviewer --roles-path "$ROLES_PATH"') },
  // The executed halves of the class branch, each with the sabotage that actually reintroduces the
  // defect the reviewer found: forwarding the flag but resolving the role anyway, and branching on
  // the class VALUE instead of on whether it was supplied.
  { id: 'sh-exec-review-class-argv', label: 'codex-review.sh forwards --class but resolves the ROLE, so codex gets the wrong model',
    apply: (r) => patchText(r, shRel('codex-review.sh'), /--role reviewer --class "\$CLASS" --roles-path "\$ROLES_PATH"/, '--role reviewer --roles-path "$ROLES_PATH"') },
  { id: 'sh-exec-review-class-empty', label: 'codex-review.sh branches on the class VALUE, so --class "" degrades into the classless host',
    apply: (r) => patchText(r, shRel('codex-review.sh'), /if \[ "\$HAS_CLASS" -eq 1 \]; then/, 'if [ -n "$CLASS" ]; then') },
]
  // The byte-level facts, one control per file: a CR byte, a non-ASCII byte, a foreign shebang and
  // a relaxed strict mode. All four are invisible to a check phrased over text rather than bytes.
  .concat(['aiwf-roles.sh', 'codex-qa.sh', QAL, 'codex-review.sh'].flatMap((f) => [
    { id: `sh-lf-${f}`, label: `${f}: a CR byte smuggled into the file`, apply: (r) => {
      const p = path.join(r, ...shRel(f));
      fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace('\n', '\r\n'));
    } },
    // The non-ASCII byte is written as an ESCAPE, never as a literal: this file is itself inside the
    // payload the provenance scan reads, and a stray literal here would be a finding of its own.
    { id: `sh-ascii-${f}`, label: `${f}: a non-ASCII byte appended`, apply: (r) => fs.appendFileSync(path.join(r, ...shRel(f)), '# ' + String.fromCharCode(0xe9) + '\n') },
    { id: `sh-shebang-${f}`, label: `${f}: the shebang changed to /bin/sh`, apply: (r) => patchText(r, shRel(f), /^#!\/usr\/bin\/env bash/, '#!/bin/sh') },
    { id: `sh-strict-${f}`, label: `${f}: the strict mode relaxed`, apply: (r) => patchText(r, shRel(f), /^set -euo pipefail$/m, 'set -e') },
  ]))
  .concat(readOnlyWrapperControls('codex-review.sh', 'review'))
  .concat(readOnlyWrapperControls('codex-qa.sh', 'qa'))
  .concat([
    { id: 'sh-qal-exec', label: 'qal: the exec atom dropped from the argv', apply: dropArgLine(QAL, 'exec') },
    { id: 'sh-qal-sandbox', label: 'qal: the danger-full-access pair dropped', apply: dropArgLine(QAL, '--sandbox danger-full-access') },
    { id: 'sh-qal-approval', label: 'qal: the approval_policy pin dropped', apply: dropArgLine(QAL, '-c approval_policy=never') },
    { id: 'sh-qal-no-bypass', label: 'qal: the bypass flag substituted for the narrower one', apply: replaceArgLine(QAL, '--sandbox danger-full-access', '--dangerously-bypass-approvals-and-sandbox') },
    { id: 'sh-qal-no-ignore', label: 'qal: --ignore-user-config smuggled into the argv', apply: replaceArgLine(QAL, 'exec', 'exec\n  --ignore-user-config') },
    { id: 'sh-qal-no-restrictive', label: 'qal: a restrictive sandbox reintroduced (which blocks the browser)', apply: replaceArgLine(QAL, '--sandbox danger-full-access', '--sandbox read-only') },
    { id: 'sh-qal-cwd', label: 'qal: an absolute path baked into -C', apply: replaceArgLine(QAL, '-C "\\$SCRATCH"', '-C /var/tmp/qal') },
    { id: 'sh-qal-never-project-root', label: 'qal: -C pointed at the repository instead of the scratch', apply: replaceArgLine(QAL, '-C "\\$SCRATCH"', '-C "$PROJECT_ROOT"') },
    { id: 'sh-qal-stdin', label: 'qal: the stdin pipe replaced by a plain call', apply: (r) => patchText(r, QAL_AT, /printf '%s\\n' "\$PROMPT" \| codex/, 'codex') },
    { id: 'sh-qal-no-argv-prompt', label: 'qal: the prompt appended to the argv', apply: (r) => patchText(r, QAL_AT, /codex "\$\{CODEX_ARGS\[@\]\}"/, 'codex "${CODEX_ARGS[@]}" "$PROMPT"') },
    { id: 'sh-qal-empty-prompt', label: 'qal: the empty-prompt guard defanged', apply: (r) => patchText(r, QAL_AT, /tr -d '\[:space:\]'/, 'cat') },
    { id: 'sh-qal-mktemp', label: 'qal: the scratch template dropped from mktemp', apply: (r) => patchText(r, QAL_AT, /mktemp -d "\$\{TMPDIR:-\/tmp\}\/aiwf-qal\.XXXXXX"/, 'mktemp -d') },
    { id: 'sh-qal-trap', label: 'qal: the EXIT trap removed, so the early exit path leaks the scratch dir', apply: (r) => patchText(r, QAL_AT, /trap cleanup_scratch EXIT\n/, '') },
    { id: 'sh-qal-cleanup-warn', label: 'qal: the cleanup failure no longer names the path', apply: (r) => patchText(r, QAL_AT, /cleanup failed \(remove it manually\): %s/, 'cleanup failed') },
    { id: 'sh-qal-resolver', label: 'qal: the resolver called with a hardcoded roles path', apply: (r) => patchText(r, QAL_AT, /--roles-path "\$ROLES_PATH"/, '--roles-path roles.json') },
    { id: 'sh-qal-model', label: 'qal: a model literal in place of the resolved one', apply: replaceArgLine(QAL, '-m "\\$ROLE_MODEL"', '-m gpt-5') },
    { id: 'sh-qal-no-model-literal', label: 'qal: a model literal in -m (the generalized negative)', apply: replaceArgLine(QAL, '-m "\\$ROLE_MODEL"', '-m gpt-5') },
    { id: 'sh-qal-engine-mismatch', label: 'qal: the codex-only guard removed', apply: (r) => patchText(r, QAL_AT, /\[ "\$ROLE_ENGINE" != 'codex' \]/, '[ -z "$ROLE_ENGINE" ]') },
    { id: 'sh-qal-enabled-gate', label: 'qal: the roles.qal.enabled operator gate removed', apply: (r) => patchText(r, QAL_AT, /\[ "\$ROLE_ENABLED" != 'true' \]/, '[ -z "$ROLE_ENABLED" ]') },
    { id: 'sh-qal-effort', label: 'qal: the model_reasoning_effort pin dropped', apply: dropArgLine(QAL, '-c "model_reasoning_effort=\\$ROLE_EFFORT"') },
    { id: 'sh-qal-exit-code', label: 'qal: codex\'s exit code swallowed', apply: (r) => patchText(r, QAL_AT, /exit "\$status"/, 'exit 0') },
    { id: 'sh-qal-transport', label: 'qal: the NUL-delimited transport regressed to line-delimited', apply: lineDelimitedTransport(QAL) },
    { id: 'sh-qal-exists', label: 'the qal wrapper deleted', apply: (r) => fs.rmSync(path.join(r, ...QAL_AT)) },
    { id: 'sh-review-exists', label: 'the review wrapper deleted', apply: (r) => fs.rmSync(path.join(r, ...shRel('codex-review.sh'))) },
    { id: 'sh-qa-exists', label: 'the qa wrapper deleted', apply: (r) => fs.rmSync(path.join(r, ...shRel('codex-qa.sh'))) },
    { id: 'sh-resolver-exists', label: 'the resolver deleted', apply: (r) => fs.rmSync(path.join(r, ...ROLES_AT)) },
    { id: 'sh-channel-present', label: 'the whole bash channel removed', apply: (r) => fs.rmSync(path.join(r, 'scripts', 'native', 'sh'), { recursive: true, force: true }) },
    { id: 'sh-resolver-roles-path', label: 'the resolver given a script-relative default roles path', apply: (r) => patchText(r, ROLES_AT, /\[ -n "\$ROLES_PATH" \] \|\| fail/, 'ROLES_PATH="${ROLES_PATH:-$HERE/roles.json}"; true || fail') },
    { id: 'sh-resolver-fallback', label: 'the factory fallback model changed', apply: (r) => patchText(r, ROLES_AT, /FALLBACK_MODEL='opus'/, "FALLBACK_MODEL='sonnet'") },
    { id: 'sh-resolver-never-codex', label: 'the factory fallback engine flipped to the paid external one', apply: (r) => patchText(r, ROLES_AT, /FALLBACK_ENGINE='claude'/, "FALLBACK_ENGINE='codex'") },
    { id: 'sh-resolver-fail-paths', label: 'the unknown-role failure path removed', apply: (r) => patchText(r, ROLES_AT, /is not a valid role/, 'is unusual') },
    { id: 'sh-resolver-single-read', label: 'the config read a second time', apply: (r) => fs.appendFileSync(path.join(r, ...ROLES_AT), 'node -e "$RESOLVE_JS"\n') },
    { id: 'sh-resolver-no-capmap', label: 'a capability map introduced into the resolver', apply: (r) => fs.appendFileSync(path.join(r, ...ROLES_AT), 'CAPMAP=1\n') },
  ]);

// The executed probes cost four child processes per wrapper, so they run for the real payload, for
// the pristine control copy, and then ONLY for the controls that target one of them - the same
// economy (and the same reason) as the example section's guard probes.
const SH_EXEC_IDS = new Set(['sh-exec-host',
  'sh-exec-review-argv', 'sh-exec-review-stdin', 'sh-exec-review-exit',
  'sh-exec-qa-argv', 'sh-exec-qa-stdin', 'sh-exec-qa-exit',
  'sh-exec-review-class-argv', 'sh-exec-review-class-empty',
  'sh-exec-review-session-capture', 'sh-exec-qa-session-capture',
  'sh-exec-review-bytes', 'sh-exec-qa-bytes',
  'sh-exec-review-session-stale', 'sh-exec-qa-session-stale',
  'sh-exec-review-session-ambiguous', 'sh-exec-qa-session-ambiguous',
  'sh-exec-review-session-fingerprint', 'sh-exec-qa-session-fingerprint',
  'sh-exec-review-resume-writable', 'sh-exec-qa-resume-writable',
  'sh-exec-review-resume-records-id', 'sh-exec-qa-resume-records-id',
  'sh-exec-review-resume-argv', 'sh-exec-review-resume-cwd', 'sh-exec-review-resume-state',
  'sh-exec-qa-resume-argv', 'sh-exec-qa-resume-cwd', 'sh-exec-qa-resume-state',
  ...['review', 'qa'].flatMap((s) => KEY_PROBE_IDS.map((k) => `sh-exec-${s}-${k}`)),
  ...['review', 'qa'].flatMap((s) => BF_SH_PROBE_IDS.map((k) => `sh-exec-${s}-${k}`))]);

function sectionShWrappers(tmpRoot) {
  section('WRAPPERS (bash channel) - locked flags, stdin / brief-file delivery, LF + ASCII bytes, executed transport');
  const findings = shWrapperFindings(PLUGIN_ROOT, { tmpDir: tmpRoot });
  for (const f of findings) check(f.name, f.ok, f.detail);

  section('WRAPPERS (bash channel) CONTROLS - each of those assertions is proven able to FAIL');
  const base = path.join(tmpRoot, 'sh-base');
  copyShChannel(PLUGIN_ROOT, base);
  const pristine = shWrapperFindings(base, { tmpDir: tmpRoot }).filter((f) => !f.ok);
  check('the control copy is clean before any sabotage', pristine.length === 0,
    pristine.length ? pristine.map((f) => f.id).join(', ') : `${findings.length} checks green`);

  let i = 0;
  const covered = new Set();
  for (const m of SH_CONTROLS) {
    const broken = path.join(tmpRoot, `sh-neg-${i += 1}`);
    copyShChannel(base, broken);
    try { m.apply(broken); } catch (e) { check(`control could be applied: ${m.label}`, false, String(e.message)); continue; }
    // Only the probe GROUP that produces this control's finding is run (a Set, not a boolean): the
    // executed section grew to twelve wrapper runs, and re-running all of them per control would
    // multiply the cost of every future executed assertion by the number of controls.
    const target = shWrapperFindings(broken,
      { execProbes: SH_EXEC_IDS.has(m.id) ? new Set([m.id]) : false, tmpDir: tmpRoot }).find((f) => f.id === m.id);
    if (!target) {
      check(`control "${m.label}" targets a live check (id "${m.id}")`, false, 'no check with that id was produced');
      continue;
    }
    covered.add(m.id);
    check(`sabotage detected [${m.id}]: ${m.label}`, target.ok === false,
      target.ok ? 'still PASS - the check is vacuous' : 'FAIL as required');
    try { fs.rmSync(broken, { recursive: true, force: true }); } catch (e) { /* best-effort */ }
  }
  for (const id of findings.filter((f) => !covered.has(f.id)).map((f) => f.id)) {
    note(`no negative control for bash-channel check "${id}"`, 'no control defined - add one or state why it cannot fail');
  }
}

// ---------------------------------------------------------------------------
// SECTION 5c - the plan gate: a plan-class pass does not start on a folder that fails its contract
// ---------------------------------------------------------------------------
// One checker (scripts/engine/plan-gate.js), three ways in: its own CLI (the M cases - `--check`,
// `--stamp`, `--hash` and the brief mode), the two Codex review wrappers that run it on every brief
// (the W cases, on both channels, against the recording stubs above), and Gate 2 on a Claude
// `reviewer` dispatch (the G cases).
//
// THE CONTROL MODEL. Every check has a passing and a refusing side over ONE fixture family: the
// refusing M cases are the valid, stamped folder of M1 with exactly the named damage, and each one
// expects the EXACT token set it must produce (a damage to a contract file adds `stamp-mismatch`, and
// that token is part of the set), so a neighbouring check that happens to refuse cannot stand in for
// the named one. Passing twins: M8/M7 (6,144 LF bytes on CRLF against 6,145), M12/M13 (a decision of
// another plan against the same decision of this one), M16/M11 (no `plan:` against `plan: FIX`),
// M6/M5 (a file outside the ticket grammar against a fourth ticket), M48/M5 (four tickets with a
// declared "Tickets: 4" against the same four with no line), M49/M50 (a declared count above the
// tickets against one below them), M37/M36, M38/M39, M45/M46 (a
// 7,000-byte ticket under a configured plan.ticketByteCap of 7168 against the same ticket with the
// key gone), and M27/M28 for the stamp's own scope. The seven negative controls of the contract are
// M11 (a decision nothing cites), M17 (a cross-reference that does not resolve), M12 (another plan's decision not demanded),
// M26 (a stamp that does not match), M21 (a cited decision changed after the stamp), M5 (a fourth
// ticket) and M7 (a ticket over the byte cap). The byte-cap refusals M7, M44, M46, M47 and their
// passing twins M8, M43, M45 run on the DRAFT copy of the fixture (PG_DRAFT), because in the landed
// folder a ticket the previous stamp names is not held to the cap (a twin left there would pass under
// any byte count and leave ctl-8, ctl-31, ctl-cap-config vacuous). L1-L5 cover that rule in the
// landed folder (L1 a named ticket re-stamped past the cap passes, L2 a new ticket and L3 a
// never-stamped folder are refused, L5 a named ticket edited past the cap is seen as stamp-mismatch
// alone) and L4 its draft side, which ctl-cap-landed sabotages. The sabotage controls come ON TOP
// of that: each patches ONE branch of a copy of the checker and its named case must turn red, and ctl-1/2/3/6 cover
// the wiring in the wrappers and in Gate 2, which no pair of inputs can see. The ids are written into
// the check names, because `check` has no id parameter.
const PLAN_GATE = path.join(PLUGIN_ROOT, 'scripts', 'engine', 'plan-gate.js');
const PG_FOLDER = 'docs/backlogs/active/FIX';
const PG_ARCHIVE = 'docs/backlogs/archive/001_PLAN_OLD_2026-01-01';
const PG_STAMP = 'docs/backlogs/readiness/FIX/stamp.json';
const PG_TICKET = `${PG_FOLDER}/tickets/FIX-001.md`;
const PG_INDEX = `${PG_FOLDER}/PLAN_FIX.md`;
// The DRAFT copy of the fixture (M7, M8, M43-M47, L4), copied after the stamp: the same folder under
// drafts/, so the byte cap holds every ticket; its plansDir is the same, so its stamp is PG_STAMP too.
const PG_DRAFT = 'docs/backlogs/drafts/FIX';
const PG_DRAFT_TICKET = `${PG_DRAFT}/tickets/FIX-001.md`;
const pgCopyTree = (from, to) => {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (e.isDirectory()) pgCopyTree(path.join(from, e.name), path.join(to, e.name));
    else fs.copyFileSync(path.join(from, e.name), path.join(to, e.name));
  }
};
const pgToDraft = (at) => pgCopyTree(at(PG_FOLDER), at(PG_DRAFT));
const PG_FIELDS = ['Outcome', 'Scope', 'Acceptance', 'Risk threshold', 'Stop condition', 'Verify'];
// The index cites D-02 and nothing else; the ticket cites D-01 and the archived OLD/D-01;
// DECISIONS.md cross-references FIX/D-01; D-03 belongs to plan OTH and nothing cites it.
const pgIndexText = () => [
  '# PLAN_FIX - the plan-gate fixture', '',
  '## Tickets', '',
  '| ref | title | status |', '|---|---|---|',
  '| FIX-001 | the fixture ticket | open |', '',
  '## FIX-001', '', 'The contract is `tickets/FIX-001.md`.', '',
  '## Gates walked', '', 'No readiness pass on this fixture (D-02).', '',
].join('\n');
const PG_DECISIONS = [
  '- **D-01** The fixture ticket implements this decision. plan: FIX',
  '- **D-02** A process decision, cited by the index alone; it builds on FIX/D-01. plan: FIX',
  '- **D-03** A decision another plan implements, so no ticket here owes it a citation. plan: OTH',
];
const pgDecisionsText = (bullets = PG_DECISIONS) => [
  '# DECISIONS - plan FIX', '', 'A mention of an open item goes in a code span: `TODO`.', '',
  '## Decisions', '', ...bullets, '',
  '## Deferred', '', '- Nothing.', '',
].join('\n');
const PG_OLD_D01 = '- **D-01** The archived decision the fixture ticket cites. plan: OLD';
// The title form of a decision bullet (the title inside the bold; plans written under an earlier version), M62-M64.
const PG_OLD_D02 = '- **D-02 An archived title-form decision.** The text. plan: OLD';
const pgTicketText = ({ fields = PG_FIELDS, extra = [] } = {}) => [
  '# FIX-001 - the fixture ticket', '',
  'Implements: D-01. Background: OLD/D-01.', '',
  ...fields.flatMap((f) => [`## ${f}`, '', 'Fixture.', '']),
  'A mention of `TBD` in a code span is not an open item.', '',
  ...extra,
  '```text', 'TBD inside a fenced block is not an open item either', '```', '',
  '## Code Map', '', '| path | role |', '|---|---|',
  '| `src/fix.js`, `src/other.js` | the fixture sources, two in one cell |',
  '| `docs/backlogs/active/FIX/` | the folder itself (a directory counts) |', '',
].join('\n');
/** The valid ticket (or `base`) padded to exactly `n` bytes of LF-normalised UTF-8. */
const pgTicketOfBytes = (n, base = pgTicketText()) => {
  return `${base}${'p'.repeat(n - Buffer.byteLength(base, 'utf8') - 1)}\n`;
};
const PG_BRIEF = [
  'Review the plan PLAN_FIX for execution readiness.', '',
  'Class: plan',
  `PLAN: ${PG_FOLDER}`, '',
  'RISK THRESHOLD: block on a gap the Writer cannot execute.',
  'STOP CONDITION: stop once the whole plan is read.', '',
].join('\n');
// The project config the checker reads plan.ticketByteCap from; `undefined` writes `plan` without the key.
const PG_CONFIG = '.claude/aiwf-native/aiwf.config.json';
const pgCapConfig = (cap) => `${JSON.stringify({ plan: cap === undefined ? {} : { ticketByteCap: cap } }, null, 2)}\n`;
// The fixture index with `lines` right under its title line (where the planner writes the declared
// `Tickets: <n> - <reason>` line), and the ticket files FIX-002.. up to a total of `n`.
const pgIndexWith = (...lines) => pgIndexText().replace('\n\n', `\n\n${lines.join('\n')}\n\n`);
const pgTicketsUpTo = (put, n) => { for (let k = 2; k <= n; k++) put(`${PG_FOLDER}/tickets/FIX-${String(k).padStart(3, '0')}.md`, pgTicketText()); };
// The side-by-side cases (M57-M61): the stamped folder gains, AFTER the stamp, `lines` under the index
// title and a second ticket FIX-002 whose Code Map is exactly `paths` (each must exist), plus the
// source src/two.js; every case's token set therefore carries stamp-mismatch.
const pgTicketWithMap = (...paths) => {
  const base = pgTicketText();
  const out = base.replace(/\| `src\/fix\.js`[\s\S]*$/, `${paths.map((p) => `| \`${p}\` | a source of the second ticket |`).join('\n')}\n`);
  if (out === base) throw new Error('the fixture ticket has no Code Map row to replace');
  return out;
};
const pgSideBySide = (lines, ...paths) => (put) => {
  put('src/two.js', "'use strict';\n");
  put(PG_INDEX, pgIndexWith(...lines));
  put(`${PG_FOLDER}/tickets/FIX-002.md`, pgTicketWithMap(...paths));
};
const pgSetLine = (brief, name, line) => brief.replace(new RegExp(`^${name}:.*$`, 'm'), line);
const pgDropLine = (brief, name) => brief.replace(new RegExp(`^${name}:.*\\n`, 'm'), '');
const pgLineOf = (text, needle) => text.split('\n').findIndex((l) => l.includes(needle)) + 1;
const pgAt = (dir) => (rel) => path.join(dir, ...rel.split('/'));
const pgPut = (dir) => (rel, text) => {
  const file = pgAt(dir)(rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};

/**
 * Writes the plan-gate fixture into projectDir and returns the VALID brief (`Class: plan` +
 * `PLAN: docs/backlogs/active/FIX`). The project holds the folder (index, DECISIONS.md,
 * tickets/FIX-001.md, RESEARCH.md, records/FIX-000.md), an ARCHIVED plan OLD whose D-01 the ticket
 * cites, and the two sources the Code Map names. `before(put, at)` changes the tree BEFORE the stamp;
 * `stamp: true` stamps the folder with the PAYLOAD checker (so a sabotaged copy under test moves only
 * its own branch), and a fixture that payload checker refuses to stamp throws.
 */
function writePlanFixture(projectDir, { stamp = false, before = null } = {}) {
  const put = pgPut(projectDir);
  const at = pgAt(projectDir);
  put(`${PG_FOLDER}/PLAN_FIX.md`, pgIndexText());
  put(`${PG_FOLDER}/DECISIONS.md`, pgDecisionsText());
  put(PG_TICKET, pgTicketText());
  put(`${PG_FOLDER}/RESEARCH.md`, '# RESEARCH - plan FIX (outside the contract)\n');
  put(`${PG_FOLDER}/records/FIX-000.md`, '# FIX-000 - a record (outside the contract)\n');
  put(`${PG_ARCHIVE}/DECISIONS.md`, `# DECISIONS - plan OLD\n\n${PG_OLD_D01}\n`);
  put('src/fix.js', "'use strict';\n");
  put('src/other.js', "'use strict';\n");
  if (before) before(put, at);
  if (stamp) {
    const r = require(PLAN_GATE).stampPlanFolder(at(PG_FOLDER), projectDir);
    if (!r.ok) throw new Error(`the payload checker refused to stamp the fixture: ${r.problems.map((p) => p.token).join(', ')}`);
  }
  return PG_BRIEF;
}

/**
 * The checker's CLI, run from `cwd`. Tokens are read off `plan-gate: <token> - <message>` on EITHER
 * stream: `--check`/`--stamp` print on stdout, the brief mode the wrappers run prints on stderr.
 */
function pgCli(gatePath, args, input, cwd) {
  const r = spawnSync(process.execPath, [gatePath, ...args], { input: input === undefined ? '' : input, encoding: 'utf8', cwd: cwd || undefined });
  const stdout = (r.stdout || '').replace(/\r/g, '');
  const stderr = (r.stderr || '').replace(/\r/g, '');
  const tokens = `${stdout}\n${stderr}`.split('\n').filter((l) => l.startsWith('plan-gate: ') && l.indexOf(' - ') !== -1)
    .map((l) => l.slice('plan-gate: '.length, l.indexOf(' - '))).filter((t) => t !== 'refused');
  return { status: r.status, stdout, stderr, tokens };
}

/**
 * The M matrix. A case either runs itself (`run`), or names: `stamp` (default true - the fixture is
 * stamped by the payload checker), `before`/`after(put, at, dir)` (the damage before / after the
 * stamp), `args(dir)` (default `--check <folder>`, run FROM the project root), `input` (a brief: the
 * brief mode, run from OUTSIDE the project so a Code Map path can only resolve against
 * --project-root) and `expect(r, dir)`.
 */
function planGateCases() {
  const valid = (r) => r.status === 0 && r.stdout === '' && r.stderr === '';
  const has = (...tokens) => (r) => r.status === 2 && tokens.every((t) => r.tokens.includes(t));
  const exactly = (...tokens) => (r) => r.status === 2 && r.tokens.length === tokens.length && tokens.every((t) => r.tokens.includes(t));
  const T = 'tickets/FIX-001.md';
  const brief = (dir) => ['--project-root', dir];
  const briefPlanClass = (dir) => ['--project-root', dir, '--plan-class'];
  const noClass = pgDropLine(PG_BRIEF, 'Class');
  const tbdTicket = pgTicketText({ extra: ['The rollback is TBD.', ''] });
  const todoDecisions = pgDecisionsText([...PG_DECISIONS, '', 'TODO: one more decision.']);
  const openIndex = `${pgIndexText()}Open: ???\n`;
  const contractFiles = ['DECISIONS.md', 'PLAN_FIX.md', 'tickets/FIX-001.md'];
  return [
    { id: 'M1', label: 'the valid folder, stamped -> --check exit 0, nothing printed (D-02 cited by the index alone, D-03 of plan OTH cited nowhere, a `TBD` in a code span, a TBD in a fenced block)', expect: valid },
    { id: 'M2', label: 'the same folder never stamped -> exactly stamp-missing', stamp: false, expect: exactly('stamp-missing') },
    { id: 'M3', label: '--stamp on the valid folder -> exit 0 and "plan-gate: stamped <path>", then --check exit 0; the stamp (2-space JSON, LF) holds exactly the three contract files, the two cross-references and the name-prefixed contract hash',
      run: (gate, dir) => {
        writePlanFixture(dir);
        const s = pgCli(gate, ['--stamp', PG_FOLDER], '', dir);
        const c = pgCli(gate, ['--check', PG_FOLDER], '', dir);
        const raw = readText(pgAt(dir)(PG_STAMP));
        const stamp = raw === null ? null : readJson(pgAt(dir)(PG_STAMP));
        const texts = contractFiles.map((f) => fs.readFileSync(pgAt(dir)(`${PG_FOLDER}/${f}`), 'utf8').replace(/\r\n/g, '\n'));
        const shape = isPlainObject(stamp) && raw === `${JSON.stringify(stamp, null, 2)}\n` && stamp.plan === 'FIX'
          && isPlainObject(stamp.files) && JSON.stringify(Object.keys(stamp.files)) === JSON.stringify(contractFiles)
          && contractFiles.every((f, i) => stamp.files[f] === sha256(texts[i]))
          && stamp.contract === sha256(contractFiles.map((f, i) => `${f}\n${texts[i]}\n`).join(''))
          && isPlainObject(stamp.xrefs) && JSON.stringify(Object.keys(stamp.xrefs)) === JSON.stringify(['FIX/D-01', 'OLD/D-01'])
          && stamp.xrefs['OLD/D-01'] === sha256(PG_OLD_D01)
          && typeof stamp.stampedAt === 'string' && !Number.isNaN(Date.parse(stamp.stampedAt));
        return { ok: s.status === 0 && s.stdout === `plan-gate: stamped ${PG_STAMP}\n` && valid(c) && shape,
          detail: `stamp exit ${s.status}: ${firstLine(s.stdout || s.stderr)}; check exit ${c.status}; stamp shape ${shape}`, tokens: [...s.tokens, ...c.tokens] };
      } },
    { id: 'M4', label: 'the index deleted after the stamp -> exactly index-missing, decision-uncited:D-02 (the index was its only citation) and stamp-mismatch',
      after: (put, at) => fs.rmSync(at(`${PG_FOLDER}/PLAN_FIX.md`)), expect: exactly('index-missing', 'decision-uncited:D-02', 'stamp-mismatch') },
    { id: 'M5', label: '(vi) a fourth ticket file, no "Tickets:" line in the index -> exactly tickets-over-cap:4 and stamp-mismatch, the message naming "the default 3"',
      after: (put) => { for (const n of ['002', '003', '004']) put(`${PG_FOLDER}/tickets/FIX-${n}.md`, pgTicketText()); },
      expect: (r) => exactly('tickets-over-cap:4', 'stamp-mismatch')(r) && r.stdout.includes('at most 3 (the default 3)') },
    { id: 'M6', label: 'three ticket files plus tickets/notes.md (outside the ticket grammar) -> exactly stamp-mismatch (not counted, not checked as a ticket, but inside the contract)',
      after: (put) => { for (const n of ['002', '003']) put(`${PG_FOLDER}/tickets/FIX-${n}.md`, pgTicketText()); put(`${PG_FOLDER}/tickets/notes.md`, 'free notes\n'); },
      expect: exactly('stamp-mismatch') },
    { id: 'M7', label: '(vii) the DRAFT copy, its ticket padded to 6,145 bytes -> exactly ticket-over-bytes:tickets/FIX-001.md and stamp-mismatch',
      after: (put, at) => { pgToDraft(at); put(PG_DRAFT_TICKET, pgTicketOfBytes(6145)); }, args: () => ['--check', PG_DRAFT],
      expect: exactly(`ticket-over-bytes:${T}`, 'stamp-mismatch') },
    { id: 'M8', label: 'the DRAFT copy, its ticket at exactly 6,144 LF bytes, written with CRLF line endings (more bytes on disk), stamped -> valid (the passing twin of M7)',
      before: (put) => put(PG_TICKET, pgTicketOfBytes(6144).replace(/\n/g, '\r\n')), after: (put, at) => pgToDraft(at), args: () => ['--check', PG_DRAFT], expect: valid },
    { id: 'M9', label: 'the "## Verify" heading removed -> exactly field-missing:tickets/FIX-001.md:Verify and stamp-mismatch',
      after: (put) => put(PG_TICKET, pgTicketText({ fields: PG_FIELDS.filter((f) => f !== 'Verify') })),
      expect: exactly(`field-missing:${T}:Verify`, 'stamp-mismatch') },
    { id: 'M10', label: '"## Risk Threshold" (another case) -> exactly field-missing:tickets/FIX-001.md:Risk threshold and stamp-mismatch (the headings are case-sensitive)',
      after: (put) => put(PG_TICKET, pgTicketText({ fields: PG_FIELDS.map((f) => (f === 'Risk threshold' ? 'Risk Threshold' : f)) })),
      expect: exactly(`field-missing:${T}:Risk threshold`, 'stamp-mismatch') },
    { id: 'M11', label: '(i) a decision D-04 of this plan that no ticket and no index line cites -> exactly decision-uncited:D-04 and stamp-mismatch',
      after: (put) => put(`${PG_FOLDER}/DECISIONS.md`, pgDecisionsText([...PG_DECISIONS, '- **D-04** A decision nothing cites. plan: FIX'])),
      expect: exactly('decision-uncited:D-04', 'stamp-mismatch') },
    { id: 'M12', label: '(iii) D-03 carries "plan: OTH" and nothing cites it -> NOT demanded of this plan: exit 0, no decision-uncited:D-03',
      expect: (r) => valid(r) && !r.tokens.includes('decision-uncited:D-03') },
    { id: 'M13', label: 'the same D-03 re-scoped to "plan: FIX" -> exactly decision-uncited:D-03 and stamp-mismatch (the refusing twin of M12)',
      after: (put) => put(`${PG_FOLDER}/DECISIONS.md`, pgDecisionsText(PG_DECISIONS.map((d) => d.replace('plan: OTH', 'plan: FIX')))),
      expect: exactly('decision-uncited:D-03', 'stamp-mismatch') },
    { id: 'M14', label: 'the ticket names D-01 only inside "OLD/D-01" -> exactly decision-uncited:D-01 and stamp-mismatch (a reference to another plan cites THAT plan\'s decision)',
      after: (put) => put(PG_TICKET, pgTicketText().replace('Implements: D-01. ', '')), expect: exactly('decision-uncited:D-01', 'stamp-mismatch') },
    { id: 'M15', label: 'the index line citing D-02 removed -> exactly decision-uncited:D-02 and stamp-mismatch',
      after: (put) => put(`${PG_FOLDER}/PLAN_FIX.md`, pgIndexText().replace(' (D-02)', '')), expect: exactly('decision-uncited:D-02', 'stamp-mismatch') },
    { id: 'M16', label: 'a decision D-04 with no "plan:" at all, cited nowhere -> exactly stamp-mismatch (it is demanded of no plan; the passing twin of M11)',
      after: (put) => put(`${PG_FOLDER}/DECISIONS.md`, pgDecisionsText([...PG_DECISIONS, '- **D-04** A decision without a plan line.'])),
      expect: exactly('stamp-mismatch') },
    { id: 'M17', label: '(ii) the ticket cites OLD/D-07, which the archived plan does not carry -> exactly decision-xref-unresolved:OLD/D-07 and stamp-mismatch',
      after: (put) => put(PG_TICKET, pgTicketText().replace('OLD/D-01', 'OLD/D-07')), expect: exactly('decision-xref-unresolved:OLD/D-07', 'stamp-mismatch') },
    { id: 'M18', label: 'the archived plan\'s directory renamed outside the archive grammar (no number) -> exactly decision-xref-unresolved:OLD/D-01 (not a contract file: no stamp-mismatch)',
      after: (put, at) => fs.renameSync(at(PG_ARCHIVE), at('docs/backlogs/archive/PLAN_OLD_2026-01-01')), expect: exactly('decision-xref-unresolved:OLD/D-01') },
    { id: 'M19', label: '--hash prints the SHA-256 of the LF-normalised text, and a CRLF copy of the same file prints the same hash (kept for the monolith readers; the refusing twin is M20)',
      run: (gate, dir) => {
        const text = pgIndexText();
        fs.writeFileSync(path.join(dir, 'lf.md'), text);
        fs.writeFileSync(path.join(dir, 'crlf.md'), text.replace(/\n/g, '\r\n'));
        const a = pgCli(gate, ['--hash', path.join(dir, 'lf.md')]);
        const b = pgCli(gate, ['--hash', path.join(dir, 'crlf.md')]);
        return { ok: a.status === 0 && a.stdout === `PLAN SHA256: ${sha256(text)}\n` && b.status === 0 && b.stdout === a.stdout,
          detail: `lf exit ${a.status} ${a.stdout.trim()}; crlf exit ${b.status} ${b.stdout.trim() === a.stdout.trim() ? 'same' : 'DIFFERENT'}` };
      } },
    { id: 'M20', label: '--hash on a missing file -> exit 2',
      run: (gate, dir) => { const r = pgCli(gate, ['--hash', path.join(dir, 'no-such-plan.md')]); return { ok: r.status === 2 && r.stdout === '', detail: `exit ${r.status}` }; } },
    { id: 'M21', label: '(v) the archived decision OLD/D-01 rewritten after the stamp -> exactly decision-xref-stale:OLD/D-01',
      after: (put) => put(`${PG_ARCHIVE}/DECISIONS.md`, `# DECISIONS - plan OLD\n\n${PG_OLD_D01} Amended.\n`), expect: exactly('decision-xref-stale:OLD/D-01') },
    { id: 'M22', label: 'this plan\'s own D-01 (cross-referenced as FIX/D-01) rewritten after the stamp -> exactly decision-xref-stale:FIX/D-01 and stamp-mismatch',
      after: (put) => put(`${PG_FOLDER}/DECISIONS.md`, pgDecisionsText(PG_DECISIONS.map((d) => d.replace('implements this decision', 'implements this amended decision')))),
      expect: exactly('decision-xref-stale:FIX/D-01', 'stamp-mismatch') },
    { id: 'M23', label: 'a bare TBD in the ticket -> exactly tbd-found:tickets/FIX-001.md:<its line> and stamp-mismatch',
      after: (put) => put(PG_TICKET, tbdTicket), expect: exactly(`tbd-found:${T}:${pgLineOf(tbdTicket, 'The rollback is TBD.')}`, 'stamp-mismatch') },
    { id: 'M24', label: 'a bare TODO in DECISIONS.md and ??? in the index -> exactly their two tbd-found tokens and stamp-mismatch',
      after: (put) => { put(`${PG_FOLDER}/DECISIONS.md`, todoDecisions); put(`${PG_FOLDER}/PLAN_FIX.md`, openIndex); },
      expect: exactly(`tbd-found:DECISIONS.md:${pgLineOf(todoDecisions, 'TODO: one')}`, `tbd-found:PLAN_FIX.md:${pgLineOf(openIndex, 'Open: ???')}`, 'stamp-mismatch') },
    { id: 'M25', label: 'src/other.js (the SECOND path of one Code Map cell) deleted -> exactly codemap-path-missing:tickets/FIX-001.md:src/other.js',
      after: (put, at) => fs.rmSync(at('src/other.js')), expect: exactly(`codemap-path-missing:${T}:src/other.js`) },
    { id: 'M26', label: '(iv) one byte appended to the ticket after the stamp -> exactly stamp-mismatch',
      after: (put, at) => fs.appendFileSync(at(PG_TICKET), 'x'), expect: exactly('stamp-mismatch') },
    { id: 'M27', label: 'RESEARCH.md and records/ rewritten after the stamp, a second record added -> valid (both lie outside the contract)',
      after: (put) => {
        put(`${PG_FOLDER}/RESEARCH.md`, '# RESEARCH - rewritten after the stamp\n');
        put(`${PG_FOLDER}/records/FIX-000.md`, '# FIX-000 - rewritten after the stamp\n');
        put(`${PG_FOLDER}/records/FIX-001.md`, '# FIX-001 - the record of the ticket\n');
      }, expect: valid },
    { id: 'M28', label: 'every contract file rewritten with CRLF line endings after the stamp -> valid (a checkout that converts line endings is not an edit)',
      after: (put, at) => { for (const f of contractFiles) put(`${PG_FOLDER}/${f}`, fs.readFileSync(at(`${PG_FOLDER}/${f}`), 'utf8').replace(/\n/g, '\r\n')); },
      expect: valid },
    { id: 'M29', label: '--stamp on a folder with a problem (no index) -> exit 2 with index-missing, and NO stamp file is written',
      stamp: false, after: (put, at) => fs.rmSync(at(`${PG_FOLDER}/PLAN_FIX.md`)), args: () => ['--stamp', PG_FOLDER],
      expect: (r, dir) => has('index-missing')(r) && !fs.existsSync(pgAt(dir)(PG_STAMP)) && !/stamped/.test(r.stdout) },
    { id: 'M30', label: '--check on a folder that does not exist -> exactly plan-folder-required',
      stamp: false, args: () => ['--check', 'docs/backlogs/active/NONE'], expect: exactly('plan-folder-required') },
    { id: 'M31', label: 'brief mode: Class: plan + PLAN: <the stamped folder>, run from OUTSIDE the project -> exit 0, nothing printed (the Code Map resolves against --project-root)',
      args: brief, input: PG_BRIEF, expect: valid },
    { id: 'M32', label: 'brief mode over the unstamped folder -> exactly stamp-missing', stamp: false, args: brief, input: PG_BRIEF, expect: exactly('stamp-missing') },
    { id: 'M33', label: 'brief mode, PLAN names a regular FILE with a grammar-shaped name -> exactly plan-folder-required',
      after: (put) => put('docs/backlogs/active/NOTDIR', 'a file, not a folder\n'), args: brief,
      input: pgSetLine(PG_BRIEF, 'PLAN', 'PLAN: docs/backlogs/active/NOTDIR'), expect: exactly('plan-folder-required') },
    { id: 'M34', label: 'brief mode, PLAN names a directory outside the ABBR grammar (fix-1) -> exactly plan-folder-required',
      after: (put, at) => fs.mkdirSync(at('docs/backlogs/active/fix-1'), { recursive: true }), args: brief,
      input: pgSetLine(PG_BRIEF, 'PLAN', 'PLAN: docs/backlogs/active/fix-1'), expect: exactly('plan-folder-required') },
    { id: 'M35', label: 'brief mode with no PLAN line -> exactly line-missing:PLAN', args: brief, input: pgDropLine(PG_BRIEF, 'PLAN'), expect: exactly('line-missing:PLAN') },
    { id: 'M36', label: 'brief mode with two PLAN lines at column 0 -> exactly line-duplicate:PLAN', args: brief,
      input: PG_BRIEF.replace(/^PLAN:.*$/m, (l) => `${l}\n${l}`), expect: exactly('line-duplicate:PLAN') },
    { id: 'M37', label: 'an indented "  PLAN: x" beside the valid lines -> valid (it is not a duplicate; the refusing twin is M36)',
      args: brief, input: `  PLAN: x\n${PG_BRIEF}`, expect: valid },
    { id: 'M38', label: 'a brief with no Class line and no --plan-class, over the UNSTAMPED folder -> exit 0, nothing printed (a non-plan brief is not checked)',
      stamp: false, args: brief, input: noClass, expect: valid },
    { id: 'M39', label: 'the same brief WITH --plan-class, over the stamped folder -> exactly line-missing:Class (the refusing twin of M38)',
      args: briefPlanClass, input: noClass, expect: exactly('line-missing:Class') },
    { id: 'M40', label: 'an unknown CLI argument -> exit 2 with the usage',
      run: (gate, dir) => { const r = pgCli(gate, ['--project-root', dir, '--bogus'], PG_BRIEF); return { ok: r.status === 2 && /usage:/.test(r.stderr), detail: `exit ${r.status}: ${firstLine(r.stderr)}` }; } },
    { id: 'M41', label: '--plan-class and Class: code, over the stamped folder -> exactly class-not-plan',
      args: briefPlanClass, input: pgSetLine(PG_BRIEF, 'Class', 'Class: code'), expect: exactly('class-not-plan') },
    { id: 'M42', label: 'brief mode, PLAN names the index FILE of the folder -> exactly plan-folder-required',
      args: brief, input: pgSetLine(PG_BRIEF, 'PLAN', `PLAN: ${PG_FOLDER}/PLAN_FIX.md`), expect: exactly('plan-folder-required') },
    { id: 'M43', label: 'the DRAFT copy, its ticket at exactly 6,144 bytes plus a header "Status:" line after its title, stamped -> valid (the header Status: line is not counted)',
      before: (put) => put(PG_TICKET, pgTicketOfBytes(6144).replace('\n', '\nStatus: open\n')), after: (put, at) => pgToDraft(at), args: () => ['--check', PG_DRAFT], expect: valid },
    { id: 'M44', label: 'the DRAFT copy with a 6,145-byte ticket whose "Status:" line sits below its first "## " heading -> exactly ticket-over-bytes:tickets/FIX-001.md and stamp-mismatch (a body Status: line counts)',
      after: (put, at) => { pgToDraft(at); put(PG_DRAFT_TICKET, pgTicketOfBytes(6145, pgTicketText({ extra: ['Status: open', ''] }))); },
      args: () => ['--check', PG_DRAFT], expect: exactly(`ticket-over-bytes:${T}`, 'stamp-mismatch') },
    // The cap is the project's plan.ticketByteCap. Each case stamps a 7,000-byte ticket under a
    // configured 7168, so only the config moves after the stamp - it is not a contract file, and the
    // token set stays the one ticket-over-bytes; the message must name the cap in force.
    { id: 'M45', label: 'the DRAFT copy under plan.ticketByteCap 7168 in the project config, a 7,000-byte ticket, stamped -> valid (the configured cap is in force)',
      before: (put) => { put(PG_CONFIG, pgCapConfig(7168)); put(PG_TICKET, pgTicketOfBytes(7000)); }, after: (put, at) => pgToDraft(at), args: () => ['--check', PG_DRAFT], expect: valid },
    { id: 'M46', label: 'the DRAFT copy of the same stamped folder with the key removed from the config -> exactly ticket-over-bytes:tickets/FIX-001.md, the message naming the cap 6144 (the default applies)',
      before: (put) => { put(PG_CONFIG, pgCapConfig(7168)); put(PG_TICKET, pgTicketOfBytes(7000)); },
      after: (put, at) => { pgToDraft(at); put(PG_CONFIG, pgCapConfig(undefined)); }, args: () => ['--check', PG_DRAFT],
      expect: (r) => exactly(`ticket-over-bytes:${T}`)(r) && r.stdout.includes('the cap is 6144') },
    { id: 'M47', label: 'the DRAFT copy under plan.ticketByteCap 512 (below the minimum 1024) -> exactly ticket-over-bytes:tickets/FIX-001.md, the message naming the cap 6144 (the default applies, not 512)',
      before: (put) => { put(PG_CONFIG, pgCapConfig(7168)); put(PG_TICKET, pgTicketOfBytes(7000)); },
      after: (put, at) => { pgToDraft(at); put(PG_CONFIG, pgCapConfig(512)); }, args: () => ['--check', PG_DRAFT],
      expect: (r) => exactly(`ticket-over-bytes:${T}`)(r) && r.stdout.includes('the cap is 6144') },
    // The landed folder (L1-L5): a ticket the PREVIOUS stamp names is not held to the byte cap in
    // active/ - it passed the cap in force when it was stamped; a new ticket, a never-stamped folder
    // and a draft are held to it, and a later edit of a named ticket is still seen through the stamp.
    { id: 'L1', label: 'the stamped landed folder, its named ticket padded to 6,145 bytes and RE-STAMPED -> --stamp exit 0, then --check exit 0 (a ticket the previous stamp names is not held to the cap)',
      run: (gate, dir) => {
        writePlanFixture(dir, { stamp: true });
        pgPut(dir)(PG_TICKET, pgTicketOfBytes(6145));
        const s = pgCli(gate, ['--stamp', PG_FOLDER], '', dir);
        const c = pgCli(gate, ['--check', PG_FOLDER], '', dir);
        return { ok: s.status === 0 && s.stdout === `plan-gate: stamped ${PG_STAMP}\n` && valid(c),
          detail: `stamp exit ${s.status}: ${firstLine(s.stdout || s.stderr)}; check exit ${c.status}; tokens ${[...s.tokens, ...c.tokens].join(', ') || '(none)'}`,
          tokens: [...s.tokens, ...c.tokens] };
      } },
    { id: 'L2', label: 'the stamped landed folder plus a NEW tickets/FIX-002.md of 6,145 bytes (not named by the previous stamp) -> exactly ticket-over-bytes:tickets/FIX-002.md and stamp-mismatch',
      after: (put) => put(`${PG_FOLDER}/tickets/FIX-002.md`, pgTicketOfBytes(6145)), expect: exactly('ticket-over-bytes:tickets/FIX-002.md', 'stamp-mismatch') },
    { id: 'L3', label: 'the landed folder with NO stamp and a 6,145-byte ticket -> exactly ticket-over-bytes:tickets/FIX-001.md and stamp-missing',
      stamp: false, after: (put) => put(PG_TICKET, pgTicketOfBytes(6145)), expect: exactly(`ticket-over-bytes:${T}`, 'stamp-missing') },
    { id: 'L4', label: 'the DRAFT copy, a previous stamp naming its ticket, the ticket padded to 6,145 bytes -> exactly ticket-over-bytes:tickets/FIX-001.md and stamp-mismatch (the exemption is for landed folders only)',
      after: (put, at) => { pgToDraft(at); put(PG_DRAFT_TICKET, pgTicketOfBytes(6145)); }, args: () => ['--check', PG_DRAFT],
      expect: exactly(`ticket-over-bytes:${T}`, 'stamp-mismatch') },
    { id: 'L5', label: 'the landed folder, its named ticket edited past the cap after the stamp, NOT re-stamped -> exactly stamp-mismatch (the damage is seen through the stamp, no ticket-over-bytes)',
      after: (put) => put(PG_TICKET, pgTicketOfBytes(6145)), expect: exactly('stamp-mismatch') },
    // The declared ticket count: `Tickets: <n> - <reason>` right under the index title. A passing case
    // stamps the declaration with its tickets; a refusing one damages the stamped folder, so its token
    // set carries stamp-mismatch. Every malformed case holds FOUR tickets: fallen back to 3 it would add
    // tickets-over-cap:4, and the exact token set (tickets-cap-malformed:<line> + stamp-mismatch,
    // nothing else) catches both a fallback and a loose reading.
    { id: 'M48', label: 'four ticket files and "Tickets: 4 - four pieces" in the index, stamped -> valid (the passing twin of M5)',
      before: (put) => { put(PG_INDEX, pgIndexWith('Tickets: 4 - four pieces')); pgTicketsUpTo(put, 4); }, expect: valid },
    { id: 'M49', label: 'three ticket files and "Tickets: 6 - six at most", stamped -> valid (the declared count is a cap, not an exact count)',
      before: (put) => { put(PG_INDEX, pgIndexWith('Tickets: 6 - six at most')); pgTicketsUpTo(put, 3); }, expect: valid },
    { id: 'M50', label: '"Tickets: 3 - three pieces" stamped, then a fourth ticket file -> exactly tickets-over-cap:4 and stamp-mismatch, the message naming declared "Tickets: 3"',
      before: (put) => put(PG_INDEX, pgIndexWith('Tickets: 3 - three pieces')), after: (put) => pgTicketsUpTo(put, 4),
      expect: (r) => exactly('tickets-over-cap:4', 'stamp-mismatch')(r) && r.stdout.includes('at most 3 (declared "Tickets: 3")') },
    pgMalformed('M51', '"Tickets: four - four pieces" (not an integer)', ['Tickets: four - four pieces'], 'Tickets: four'),
    pgMalformed('M52', '"Tickets: 4" (no " - <reason>")', ['Tickets: 4'], 'Tickets: 4'),
    pgMalformed('M53', 'two "Tickets:" lines at column 0, both well-formed (the token names the SECOND)', ['Tickets: 4 - the first', 'Tickets: 4 - the second'], 'the second'),
    { id: 'M54', label: '"Tickets: 4 - inside a fence" inside a fenced block, four ticket files -> exactly tickets-over-cap:4 and stamp-mismatch, the message naming "the default 3" (a fenced line declares nothing)',
      after: (put) => { put(PG_INDEX, pgIndexWith('```text', 'Tickets: 4 - inside a fence', '```')); pgTicketsUpTo(put, 4); },
      expect: (r) => exactly('tickets-over-cap:4', 'stamp-mismatch')(r) && r.stdout.includes('at most 3 (the default 3)') },
    pgMalformed('M55', '"Tickets: 0 - none" (below the range 1-99)', ['Tickets: 0 - none'], 'Tickets: 0'),
    pgMalformed('M56', '"Tickets: 100 - a hundred" (above the range 1-99)', ['Tickets: 100 - a hundred'], 'Tickets: 100'),
    // The declared side-by-side lines (D-04 of the plan that added them): `Side by side: <REF>, <REF>[, ...]`
    // under the index title, a second ticket FIX-002 added after the stamp (pgSideBySide). FIX-001's
    // Code Map is src/fix.js, src/other.js and the directory docs/backlogs/active/FIX/.
    { id: 'M57', label: '"Side by side: FIX-001" (one ref) and "Side by side: FIX-001, fix-2" (a token off the ref grammar) -> exactly their two sidebyside-malformed:<line> tokens and stamp-mismatch',
      after: pgSideBySide(['Side by side: FIX-001', 'Side by side: FIX-001, fix-2'], 'src/two.js'),
      expect: exactly(`sidebyside-malformed:${pgLineOf(pgIndexWith('Side by side: FIX-001', 'Side by side: FIX-001, fix-2'), 'Side by side: FIX-001')}`,
        `sidebyside-malformed:${pgLineOf(pgIndexWith('Side by side: FIX-001', 'Side by side: FIX-001, fix-2'), 'fix-2')}`, 'stamp-mismatch') },
    { id: 'M58', label: '"Side by side: FIX-001, FIX-009" (no such ticket file) and "Side by side: FIX-002, FIX-002" (one ref twice) -> exactly their two sidebyside-unknown-ref:<line> tokens and stamp-mismatch',
      after: pgSideBySide(['Side by side: FIX-001, FIX-009', 'Side by side: FIX-002, FIX-002'], 'src/two.js'),
      expect: exactly(`sidebyside-unknown-ref:${pgLineOf(pgIndexWith('Side by side: FIX-001, FIX-009', 'Side by side: FIX-002, FIX-002'), 'FIX-009')}`,
        `sidebyside-unknown-ref:${pgLineOf(pgIndexWith('Side by side: FIX-001, FIX-009', 'Side by side: FIX-002, FIX-002'), 'FIX-002, FIX-002')}`, 'stamp-mismatch') },
    { id: 'M59', label: '"Side by side: FIX-001, FIX-002", both Code Maps naming src/fix.js -> exactly sidebyside-shared-path:FIX-001,FIX-002,src/fix.js and stamp-mismatch (equality)',
      after: pgSideBySide(['Side by side: FIX-001, FIX-002'], 'src/fix.js'),
      expect: exactly('sidebyside-shared-path:FIX-001,FIX-002,src/fix.js', 'stamp-mismatch') },
    { id: 'M60', label: '"Side by side: FIX-001, FIX-002", FIX-002 naming a file under FIX-001\'s directory row docs/backlogs/active/FIX/ -> exactly sidebyside-shared-path:FIX-001,FIX-002,docs/backlogs/active/FIX/RESEARCH.md and stamp-mismatch (containment, the longer path named)',
      after: pgSideBySide(['Side by side: FIX-001, FIX-002'], `${PG_FOLDER}/RESEARCH.md`),
      expect: exactly(`sidebyside-shared-path:FIX-001,FIX-002,${PG_FOLDER}/RESEARCH.md`, 'stamp-mismatch') },
    { id: 'M61', label: '"Side by side: FIX-001, FIX-002" over disjoint Code Maps, plus "Side by side: FIX-001, FIX-009" inside a fenced block -> exactly stamp-mismatch (the passing twin of M59; a fenced line declares nothing)',
      after: pgSideBySide(['Side by side: FIX-001, FIX-002', '```text', 'Side by side: FIX-001, FIX-009', '```'], 'src/two.js'),
      expect: exactly('stamp-mismatch') },
    // The title form of a decision bullet, `- **D-NN <title>**`: parsed as a decision of its own plan,
    // resolved and hashed as a cross-reference target; a bullet that is neither form is not a decision.
    { id: 'M62', label: 'a decision D-04 of this plan in the title form ("- **D-04 <title>.**"), cited nowhere -> exactly decision-uncited:D-04 and stamp-mismatch (the title form is parsed as an own decision)',
      after: (put) => put(`${PG_FOLDER}/DECISIONS.md`, pgDecisionsText([...PG_DECISIONS, '- **D-04 A title-form decision nothing cites.** plan: FIX'])),
      expect: exactly('decision-uncited:D-04', 'stamp-mismatch') },
    { id: 'M63', label: 'the archived plan gains OLD/D-02 in the title form, the ticket cites it, restamped -> valid, stamp.xrefs["OLD/D-02"] is the SHA-256 of that bullet and OLD/D-01 keeps its first-form hash',
      before: (put) => {
        put(`${PG_ARCHIVE}/DECISIONS.md`, `# DECISIONS - plan OLD\n\n${PG_OLD_D01}\n${PG_OLD_D02}\n`);
        const ticket = pgTicketText().replace('Background: OLD/D-01.', 'Background: OLD/D-01 and OLD/D-02.');
        if (ticket === pgTicketText()) throw new Error('the fixture ticket has no OLD/D-01 background line to extend');
        put(PG_TICKET, ticket);
      },
      expect: (r, dir) => {
        const stamp = readJson(pgAt(dir)(PG_STAMP));
        return valid(r) && isPlainObject(stamp) && isPlainObject(stamp.xrefs)
          && stamp.xrefs['OLD/D-02'] === sha256(PG_OLD_D02) && stamp.xrefs['OLD/D-01'] === sha256(PG_OLD_D01);
      } },
    { id: 'M64', label: '"- **D-071** ...", "- **D-07x** ..." and "- **D-08 never closed ..." (each "plan: FIX", cited nowhere) -> exactly stamp-mismatch (three digits, a letter glued to the number, a bold never closed: none is a decision)',
      after: (put) => put(`${PG_FOLDER}/DECISIONS.md`, pgDecisionsText([...PG_DECISIONS,
        '- **D-071** Three digits are not a decision id. plan: FIX',
        '- **D-07x** A letter glued to the number. plan: FIX',
        '- **D-08 never closed plan: FIX'])),
      expect: exactly('stamp-mismatch') },
  ];
}

/**
 * A malformed-declaration case: the stamped folder's index rewritten with `lines` under its title and
 * three tickets added -> exactly tickets-cap-malformed:<the line holding `needle`> and stamp-mismatch.
 */
function pgMalformed(id, what, lines, needle) {
  const text = pgIndexWith(...lines);
  const line = pgLineOf(text, needle);
  return { id, label: `${what}, four ticket files -> exactly tickets-cap-malformed:${line} and stamp-mismatch (refused, never read loosely, never capped at 3)`,
    after: (put) => { put(PG_INDEX, text); pgTicketsUpTo(put, 4); },
    expect: (r) => r.status === 2 && r.tokens.length === 2 && r.tokens.includes(`tickets-cap-malformed:${line}`) && r.tokens.includes('stamp-mismatch') };
}

/** Runs one M case against a checker file; a fresh project dir per case. */
function pgRunCase(c, gatePath, tmpRoot) {
  const dir = fs.mkdtempSync(path.join(tmpRoot, `pg-${c.id}-`));
  try {
    if (c.run) return c.run(gatePath, dir);
    writePlanFixture(dir, { stamp: c.stamp !== false, before: c.before || null });
    if (c.after) c.after(pgPut(dir), pgAt(dir), dir);
  } catch (e) {
    return { ok: false, detail: `the case could not be built: ${e && e.message ? e.message : String(e)}`, tokens: [] };
  }
  const r = pgCli(gatePath, c.args ? c.args(dir) : ['--check', PG_FOLDER], c.input, c.input !== undefined ? path.dirname(dir) : dir);
  return { ok: c.expect(r, dir), detail: `exit ${r.status}; tokens ${r.tokens.join(', ') || '(none)'}`, tokens: r.tokens };
}

// The W probes. `brief` and `prepare` describe the probe's project; `ps`/`sh` are the extra wrapper
// arguments per channel, `klass` the PowerShell -Class (null = none). Each expects either a refusal
// (exit 2, the token `refused` names, the stub never invoked) or a run that reached the stub.
const PG_NO_LINES = STUB_BRIEF;
const pgUnstamped = (p) => writePlanFixture(p);
const pgStamped = (p) => writePlanFixture(p, { stamp: true });
const PG_W = [
  { id: 'W1', label: 'plan class + a brief naming an UNSTAMPED plan folder -> exit 2, stamp-missing, codex never invoked',
    brief: PG_BRIEF, prepare: pgUnstamped, klass: 'plan', ps: '', sh: ['--class', 'plan'], refused: /stamp-missing/ },
  { id: 'W2', label: 'plan class + a brief naming the STAMPED plan folder -> codex invoked, its exit code propagated',
    brief: PG_BRIEF, prepare: pgStamped, klass: 'plan', ps: '', sh: ['--class', 'plan'], refused: null, planArgv: true },
  { id: 'W3', label: 'plan class + a resume with an EXPLICIT id + a brief naming a plan folder that does not exist -> exit 2, plan-folder-required, codex never invoked',
    brief: PG_BRIEF, klass: 'plan', ps: '-ResumeId pnp-plan-gate-w3', sh: ['--class', 'plan', '--resume', 'pnp-plan-gate-w3'], refused: /plan-folder-required/ },
  { id: 'W4', label: 'code class + a brief without the plan lines -> codex invoked (a non-plan pass is untouched)',
    brief: PG_NO_LINES, klass: 'code', ps: '', sh: ['--class', 'code'], refused: null },
  { id: 'W5', label: 'plan class + a resume with an explicit id + a brief naming the stamped folder -> codex invoked',
    brief: PG_BRIEF, prepare: pgStamped, klass: 'plan', ps: '-ResumeId pnp-plan-gate-w5', sh: ['--class', 'plan', '--resume', 'pnp-plan-gate-w5'], refused: null },
  { id: 'W6', label: 'NO class + a brief carrying "Class: plan" at column 0 and no PLAN line -> exit 2, line-missing:PLAN, codex never invoked',
    brief: `Class: plan\n${PG_NO_LINES}`, klass: null, ps: '', sh: [], refused: /line-missing:PLAN/ },
  { id: 'W7', label: 'code class + a brief with an INDENTED "  Class: plan" and no PLAN line -> codex invoked',
    brief: `  Class: plan\n${PG_NO_LINES}`, klass: 'code', ps: '', sh: ['--class', 'code'], refused: null },
  { id: 'W8', label: 'code class + a brief carrying "Class: plan" at column 0 and no PLAN line -> exit 2, line-missing:PLAN, codex never invoked',
    brief: `Class: plan\n${PG_NO_LINES}`, klass: 'code', ps: '', sh: ['--class', 'code'], refused: /line-missing:PLAN/ },
];
// A probe whose project could not even be prepared is a FAIL with its reason, never a crash of the run.
const pgProbeFailed = (e) => ({ ok: false, detail: `the probe could not be built: ${e && e.message ? e.message : String(e)}`,
  probe: { status: null, stubInvoked: false }, err: '' });

function pgPsProbe(root, w, tmpRoot, pathFor = null) {
  let probe;
  try {
    probe = runPsWrapperWithStub(root, 'codex-review.ps1', tmpRoot,
      { brief: w.brief, klass: w.klass, extraArgs: w.ps, prepare: w.prepare || null, pathFor });
  } catch (e) { return pgProbeFailed(e); }
  const err = probe.stderrText.replace(/\x1b\[[0-9;]*m/g, '');
  const ok = w.refused
    ? probe.status === 2 && w.refused.test(err) && !probe.stubInvoked
    : probe.stubInvoked && probe.status === STUB_EXIT;
  return { ok, detail: `exit ${probe.status}; codex ${probe.stubInvoked ? 'invoked' : 'never invoked'}${w.refused ? `; ${w.refused.source} ${w.refused.test(err)}` : ''}`, probe, err };
}

function pgShProbe(root, w, tmpRoot) {
  let probe;
  try {
    probe = runWrapperWithStub(root, 'codex-review.sh', tmpRoot, w.sh, { brief: w.brief, prepare: w.prepare || null });
  } catch (e) { return pgProbeFailed(e); }
  let ok = w.refused
    ? probe.status === 2 && w.refused.test(probe.stderr) && probe.atoms === null
    : probe.atoms !== null && probe.status === STUB_EXIT;
  if (ok && w.planArgv) {
    // The locked argv on the plan row: the gate adds nothing to what codex is handed.
    const expected = ['exec', '-C', probe.projectRoot, '-m', ROW_MODEL,
      '--sandbox', 'read-only', '-c', 'approval_policy=never', '-c', `model_reasoning_effort=${ROW_EFFORT}`, '-o', LAST_FILE_ATOM];
    ok = JSON.stringify(probe.atoms) === JSON.stringify(expected);
  }
  return { ok, detail: `exit ${probe.status}; codex ${probe.atoms === null ? 'never invoked' : `invoked with ${probe.atoms.length} atoms`}` };
}

/**
 * W9-ps: a PowerShell host that can start but finds no node. Built from the directory of `pwsh`
 * (looked up NOW - the self-check otherwise knows only the name) and the stub's bin, without the
 * directory of node. Returns { pathFor } or { why } when the case cannot be built on this machine.
 */
function pgNodelessPath() {
  if (process.platform !== 'win32') return { why: 'not win32 - on POSIX dropping the directory of node can drop /usr/bin with it' };
  if (PWSH !== 'pwsh') return { why: `the PowerShell host here is ${JSON.stringify(PWSH)}, not pwsh` };
  const r = spawnSync('where', ['pwsh'], { encoding: 'utf8' });
  const exe = r.status === 0 ? String(r.stdout || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)[0] : null;
  if (!exe) return { why: 'the directory of pwsh could not be looked up (`where pwsh` found nothing)' };
  const dir = path.dirname(exe);
  if (fs.existsSync(path.join(dir, 'node.exe')) || path.dirname(process.execPath).toLowerCase() === dir.toLowerCase()) {
    return { why: 'pwsh and node share one directory, so node cannot be removed from the PATH alone' };
  }
  return { pathFor: (bin) => `${dir};${bin}` };
}

/** One Gate 2 run of a `reviewer` dispatch carrying `prompt`. */
function pgGate2(gatePath, prompt, projectDir) {
  return runHook(gatePath, {
    session_id: '9a1c1a44-0000-4000-8000-000000000000', permission_mode: 'default',
    hook_event_name: 'PreToolUse', tool_name: 'Agent',
    tool_input: { description: 'plan readiness pass', prompt, subagent_type: 'reviewer' },
    tool_use_id: 'toolu_02selfcheckPlanPass',
  }, projectDir);
}
const PG_PLAN_PROMPT = 'Class: plan\n\nReview the plan for execution readiness.\n';

/** Copies files of scripts/engine into a scratch engine dir and returns that dir. */
function pgEngineCopy(tmpRoot, name, files) {
  const dir = path.join(fs.mkdtempSync(path.join(tmpRoot, `pg-${name}-`)), 'scripts', 'engine');
  fs.mkdirSync(dir, { recursive: true });
  for (const f of files) fs.copyFileSync(path.join(PLUGIN_ROOT, 'scripts', 'engine', f), path.join(dir, f));
  return dir;
}
/** A sabotage that cannot find its target throws - a control that changed nothing proves nothing. */
function pgPatch(file, from, to) {
  const src = fs.readFileSync(file, 'utf8');
  const out = src.replace(from, to);
  if (out === src) throw new Error(`the sabotage found nothing to replace in ${path.basename(file)}`);
  fs.writeFileSync(file, out);
}

// The contract's tokens. Every one of them is produced by at least one M case - except
// internal-error, which no input can provoke from a working checker (stated as a NOTE below).
const PG_CONTRACT_TOKENS = ['index-missing', 'tickets-cap-malformed', 'tickets-over-cap', 'ticket-over-bytes', 'field-missing',
  'decision-uncited', 'decision-xref-unresolved', 'decision-xref-stale', 'tbd-found', 'codemap-path-missing',
  'sidebyside-malformed', 'sidebyside-unknown-ref', 'sidebyside-shared-path',
  'stamp-missing', 'stamp-mismatch', 'plan-folder-required', 'line-missing', 'line-duplicate', 'class-not-plan'];

function sectionPlanGate(tmpRoot) {
  section('PLAN GATE - the checker (scripts/engine/plan-gate.js) executed through its CLI');
  if (!check('scripts/engine/plan-gate.js exists', fs.existsSync(PLAN_GATE))) return;
  const cases = planGateCases();
  const seen = new Set();
  for (const c of cases) {
    const r = pgRunCase(c, PLAN_GATE, tmpRoot);
    for (const t of (r.tokens || [])) seen.add(t.split(':')[0]);
    check(`[plan-gate-${c.id}] ${c.label}`, r.ok, r.detail);
  }
  const unseen = PG_CONTRACT_TOKENS.filter((t) => !seen.has(t));
  check('[plan-gate-tokens] every token of the checker contract is produced by at least one M case', unseen.length === 0,
    unseen.length ? `never produced: ${unseen.join(', ')}` : `${PG_CONTRACT_TOKENS.length} tokens`);
  note('plan-gate-internal-error (exit 2 with "plan-gate: internal-error - <message>" on the plan path)',
    'no input provokes it from a working checker - it exists for a defect in the checker itself');
  note('plan-gate-stdin-unreadable (a brief that cannot be read, without --plan-class -> exit 0 and one stderr line)',
    'no input the self-check can build reliably makes stdin itself fail to read');

  section('PLAN GATE - the Codex review wrappers run it on every brief (both channels, recording stubs)');
  const nodeless = pgNodelessPath();
  if (!PWSH) {
    check('plan-gate-W1-ps..W9-ps: a PowerShell host is available to run the wrapper', false,
      'neither `pwsh` nor `powershell` could be executed - the PowerShell plan gate is UNPROVEN in this run');
  } else {
    for (const w of PG_W) {
      const r = pgPsProbe(PLUGIN_ROOT, w, tmpRoot);
      check(`[plan-gate-${w.id}-ps] ${w.label}`, r.ok, r.detail);
    }
    if (nodeless.why) {
      note('plan-gate-W9-ps (plan class + no plan lines, with NO node on the PATH -> exit 2 and "plan-class pass refused")', nodeless.why);
    } else {
      const r = pgPsProbe(PLUGIN_ROOT, { brief: PG_NO_LINES, klass: 'plan', ps: '' }, tmpRoot, nodeless.pathFor);
      const ok = r.probe.status === 2 && /plan-class pass refused/.test(r.err);
      check('[plan-gate-W9-ps] plan class + a brief without the plan lines, with NO node on the PATH -> exit exactly 2 and "plan-class pass refused" (a node that cannot start refuses, never passes)',
        ok, `exit ${r.probe.status}; refusal line ${/plan-class pass refused/.test(r.err)}`);
    }
  }
  if (!BASH) {
    check('plan-gate-W1-sh..W8-sh: a bash host is available to run the wrapper', false,
      'neither `bash` on PATH nor a Git-for-Windows bash could be executed - the bash plan gate is UNPROVEN in this run');
  } else {
    for (const w of PG_W) {
      const r = pgShProbe(PLUGIN_ROOT, w, tmpRoot);
      check(`[plan-gate-${w.id}-sh] ${w.label}`, r.ok, r.detail);
    }
  }

  section('PLAN GATE - Gate 2 on a Claude reviewer dispatch (deny on a readable brief, ask on an error)');
  {
    const bare = fs.mkdtempSync(path.join(tmpRoot, 'pg-g2-bare-'));
    const unstamped = fs.mkdtempSync(path.join(tmpRoot, 'pg-g2-unstamped-'));
    const stamped = fs.mkdtempSync(path.join(tmpRoot, 'pg-g2-stamped-'));
    let built = true;
    try { writePlanFixture(unstamped); writePlanFixture(stamped, { stamp: true }); } catch (e) {
      built = false;
      check('[gate2-plan-G1/G2] the two plan-folder fixtures could be built', false, String(e && e.message ? e.message : e));
    }
    const silent = (r) => r.decision === 'allow(passthrough)' && r.exit === 0;
    if (built) {
      const g1 = pgGate2(GATE2, PG_BRIEF, unstamped);
      check('[gate2-plan-G1] reviewer + "Class: plan" + PLAN naming an UNSTAMPED folder -> DENY naming stamp-missing and pointing at plan-gate --check, tagged [AIWF gate 2: plan pass]',
        g1.decision === 'deny' && g1.exit === 0 && g1.reason.includes('[AIWF gate 2: plan pass]') && g1.reason.includes('stamp-missing')
          && g1.reason.includes('plan-gate --check'),
        `${g1.decision}: ${g1.reason.slice(0, 120)}`);
      const g2 = pgGate2(GATE2, PG_BRIEF, stamped);
      check('[gate2-plan-G2] the same brief over the STAMPED folder (CLAUDE_PROJECT_DIR = the fixture) -> silent passthrough', silent(g2), `${g2.decision}: ${g2.reason.slice(0, 120)}`);
    }
    const g3 = pgGate2(GATE2, 'Class: code\n\nReview the diff.\n', bare);
    check('[gate2-plan-G3] reviewer + "Class: code" -> silent passthrough (a non-plan reviewer dispatch is untouched)', silent(g3), g3.decision);
    const g4 = pgGate2(GATE2, 'Class: Plan\n\nReview the plan.\n', bare);
    check('[gate2-plan-G4] reviewer + "Class: Plan" (value in another case) + no PLAN line -> DENY naming line-missing:PLAN',
      g4.decision === 'deny' && g4.exit === 0 && g4.reason.includes('line-missing:PLAN'), `${g4.decision}: ${g4.reason.slice(0, 90)}`);
    const g5 = pgGate2(GATE2, PG_PLAN_PROMPT, null);
    check('[gate2-plan-G5] reviewer + "Class: plan" with NO CLAUDE_PROJECT_DIR -> ASK (the paths cannot be resolved), never deny',
      g5.decision === 'ask' && g5.exit === 0 && g5.reason.includes('CLAUDE_PROJECT_DIR'), `${g5.decision}: ${g5.reason.slice(0, 90)}`);
    const g6 = pgGate2(GATE2, '  Class: plan\n\nReview the plan.\n', bare);
    check('[gate2-plan-G6] reviewer + an INDENTED "  Class: plan" -> silent passthrough (not recognised as a plan brief)', silent(g6), g6.decision);
    const noChecker = pgEngineCopy(tmpRoot, 'g7', ['pretooluse-dispatch-gate.js', 'aiwf-lib.js']);
    const g7 = pgGate2(path.join(noChecker, 'pretooluse-dispatch-gate.js'), PG_PLAN_PROMPT, bare);
    check('[gate2-plan-G7] Gate 2 run from an engine copy WITHOUT plan-gate.js + a plan brief -> ASK through the fail-to-ask wrapper (no crash, no deny)',
      g7.decision === 'ask' && g7.exit === 0 && g7.reason.includes('fail-to-ask'), `${g7.decision}: ${g7.reason.slice(0, 90)}`);
  }

  section('PLAN GATE CONTROLS - each sabotage turns its named check red');
  const byId = (id) => cases.find((c) => c.id === id);
  // One control per check group at least (index, cap, bytes, fields, uncited, xref, tbd, codemap,
  // stamp, folder, brief), each patching exactly one branch.
  const TBD_LINE = 'if (!f.mask[i] && TBD_RE.test(stripCodeSpans(line)))';
  const SURFACE = 'const surface = [model.index, ...model.tickets]';
  const FIELD = 'if (!headings.has(`## ${f}`))';
  const FOLDER = 'if (st === null || !st.isDirectory() || !lib.PLAN_ABBR_RE.test(path.basename(abs))) {';
  const CODEMAP = 'if (!fs.existsSync(path.resolve(root, p)))';
  const CAP_READ = 'return Number.isInteger(v) && v >= MIN_TICKET_BYTES ? v : MAX_TICKET_BYTES;';
  const DECISION_LINE_SRC = String.raw`const DECISION_LINE = /^- \*\*(D-\d{2})(?:\*\*|[ \t.:)\-][^\n]*?\*\*)/;`;
  const controls = [
    { id: 'ctl-4', target: 'M4', label: 'the index check disabled', from: "if (model.index === null) add('index-missing'", to: "if (false) add('index-missing'" },
    { id: 'ctl-5', target: 'M5', label: 'the ticket cap raised from 3 to 4', from: 'const MAX_TICKETS = 3;', to: 'const MAX_TICKETS = 4;' },
    { id: 'ctl-7', target: 'M7', label: 'the byte cap raised to 1 MiB', from: 'const MAX_TICKET_BYTES = 6144;', to: 'const MAX_TICKET_BYTES = 1048576;' },
    { id: 'ctl-8', target: 'M8', label: 'the byte cap measured on the raw (CRLF) text instead of the LF-normalised one', from: "Buffer.byteLength(t.text, 'utf8')", to: "Buffer.byteLength(t.raw, 'utf8')" },
    { id: 'ctl-9', target: 'M9', label: 'the six-field check disabled', from: FIELD, to: 'if (false)' },
    { id: 'ctl-10', target: 'M10', label: 'the field headings compared case-insensitively', from: FIELD, to: 'if (![...headings].some((h) => h.toLowerCase() === `## ${f}`.toLowerCase()))' },
    { id: 'ctl-11', target: 'M11', label: 'DECISIONS.md counted as a citation of its own decisions', from: SURFACE, to: 'const surface = [model.index, model.decisions, ...model.tickets]' },
    { id: 'ctl-12', target: 'M12', label: 'the "plan:" filter removed (every decision demanded of this plan)', from: 'if (d.plan !== model.abbr || demanded.has(d.id)) continue;', to: 'if (demanded.has(d.id)) continue;' },
    { id: 'ctl-13', target: 'M1', label: 'the index dropped from the citation surface (D-02 is cited there alone)', from: SURFACE, to: 'const surface = [...model.tickets]' },
    { id: 'ctl-14', target: 'M14', label: 'a reference to another plan counted as a citation of this plan\'s decision', from: 'if (m[1] !== abbr) foreign.add(', to: 'if (false) foreign.add(' },
    { id: 'ctl-15', target: 'M17', label: 'a cross-reference resolved by its file alone (the D-NN bullet not looked up)', from: 'const hit = decisions === null ? null : decisions.find((d) => d.id === id);', to: "const hit = decisions === null ? null : (decisions.find((d) => d.id === id) || { text: '' });" },
    { id: 'ctl-16', target: 'M18', label: 'the archive directory grammar loosened (no number required)', from: "'^\\\\d+_PLAN_'", to: "'_?PLAN_'" },
    { id: 'ctl-17', target: 'M21', label: 'the cross-reference staleness comparison disabled', from: "if (typeof recorded[key] === 'string' && recorded[key] !== h)", to: 'if (false)' },
    { id: 'ctl-18', target: 'M23', label: 'the TBD check disabled', from: TBD_LINE, to: 'if (false)' },
    { id: 'ctl-19', target: 'M1', label: 'code spans no longer stripped before the TBD check', from: TBD_LINE, to: 'if (!f.mask[i] && TBD_RE.test(line))' },
    { id: 'ctl-20', target: 'M1', label: 'fenced blocks no longer skipped by the TBD check', from: TBD_LINE, to: 'if (TBD_RE.test(stripCodeSpans(line)))' },
    { id: 'ctl-21', target: 'M25', label: 'the Code Map existence check disabled', from: CODEMAP, to: 'if (false)' },
    { id: 'ctl-22', target: 'M31', label: 'the Code Map resolved against the cwd instead of the project root', from: CODEMAP, to: 'if (!fs.existsSync(path.resolve(p)))' },
    { id: 'ctl-23', target: 'M26', label: 'the contract hash comparison disabled', from: 'if (s.plan !== model.abbr || s.contract !== contract.contract)', to: 'if (false)' },
    { id: 'ctl-24', target: 'M2', label: 'the stamp-missing branch disabled', from: "if (raw === null) add('stamp-missing'", to: "if (false) add('stamp-missing'" },
    { id: 'ctl-25', target: 'M27', label: 'records/ folded into the contract', from: 'for (const t of model.ticketFiles) files[t.rel] = t.text;', to: "for (const t of [...model.ticketFiles, ...listMd(path.join(model.abs, 'records'), 'records')]) files[t.rel] = t.text;" },
    { id: 'ctl-26', target: 'M28', label: 'the LF normalisation removed', from: "const lf = (text) => text.replace(/\\r\\n/g, '\\n');", to: 'const lf = (text) => text;' },
    { id: 'ctl-27', target: 'M29', label: '--stamp writing although a problem stands', from: 'if (r.problems.length > 0) return { ok: false, problems: r.problems, stampPath: null };', to: 'if (r.model === null) return { ok: false, problems: r.problems, stampPath: null };' },
    { id: 'ctl-28', target: 'M33', label: 'the directory test removed from plan-folder-required', from: FOLDER, to: 'if (st === null || !lib.PLAN_ABBR_RE.test(path.basename(abs))) {' },
    { id: 'ctl-29', target: 'M34', label: 'the ABBR grammar removed from plan-folder-required', from: FOLDER, to: 'if (st === null || !st.isDirectory()) {' },
    { id: 'ctl-30', target: 'M41', label: 'class-not-plan disabled', from: "} else if (name === 'Class' && vals[name][0].toLowerCase() !== 'plan') {", to: '} else if (false) {' },
    { id: 'ctl-31', target: 'M43', label: 'the header Status: line exclusion removed (every byte counted)', from: 'const excluded = status.reduce(', to: 'const excluded = 0 && status.reduce(' },
    { id: 'ctl-32', target: 'M44', label: 'the exclusion applied to every Status: line, body included', from: "const status = header.filter((l) => l.startsWith('Status:')).slice(0, 1);", to: "const status = t.lines.filter((l) => l.startsWith('Status:'));" },
    { id: 'ctl-cap-config', target: 'M45', label: 'the config reader returning MAX_TICKET_BYTES always (plan.ticketByteCap ignored)', from: CAP_READ, to: 'return MAX_TICKET_BYTES;' },
    { id: 'ctl-cap-fallback', target: 'M46', label: 'an absent or unusable key loosening the cap to 1 MiB instead of falling back to 6144', from: CAP_READ, to: 'return Number.isInteger(v) && v >= MIN_TICKET_BYTES ? v : 1048576;' },
    { id: 'ctl-cap-min', target: 'M47', label: 'the minimum 1024 dropped from the reader (512 accepted)', from: CAP_READ, to: 'return Number.isInteger(v) && v >= 1 ? v : MAX_TICKET_BYTES;' },
    { id: 'ctl-cap-landed', target: 'L4', label: 'the stamped-ticket exemption applied to every folder, not only active/ (a draft exempted)', from: "if (path.basename(path.dirname(model.abs)) !== 'active') return new Set();", to: 'if (false) return new Set();' },
    // The declared ticket count (M48-M56): one branch of declaredTicketCap or of the cap check, or one
    // term of the TICKETS_DECL grammar, each.
    { id: 'ctl-decl-default', target: 'M48', label: 'the declared-count reader returning the default 3 always (the "Tickets:" line ignored)', from: 'if (model.index === null) return { cap: MAX_TICKETS, declared: false };', to: 'return { cap: MAX_TICKETS, declared: false };' },
    { id: 'ctl-decl-exact', target: 'M49', label: 'the declared count enforced as an exact count instead of a cap', from: '} else if (model.tickets.length > ticketCap.cap) {', to: '} else if (model.tickets.length !== ticketCap.cap) {' },
    { id: 'ctl-decl-trusted', target: 'M50', label: 'a declared count trusted without checking the ticket files against it', from: '} else if (model.tickets.length > ticketCap.cap) {', to: '} else if (!ticketCap.declared && model.tickets.length > ticketCap.cap) {' },
    { id: 'ctl-decl-fallback', target: 'M51', label: 'a malformed line falling back to the default 3 instead of refusing', from: 'if (!m) return { malformed:', to: 'if (!m) return { cap: MAX_TICKETS, declared: false }; if (!m) return { malformed:' },
    { id: 'ctl-decl-reason', target: 'M52', label: 'the " - <reason>" made optional in the grammar', from: 'const TICKETS_DECL = /^Tickets: ([1-9][0-9]?) - \\S/;', to: 'const TICKETS_DECL = /^Tickets: ([1-9][0-9]?)(?: - \\S|$)/;' },
    { id: 'ctl-decl-second', target: 'M53', label: 'a second "Tickets:" line skipped instead of refused', from: 'if (found !== null) return { malformed:', to: 'if (found !== null) continue; if (false) return { malformed:' },
    { id: 'ctl-decl-mask', target: 'M54', label: 'fenced blocks no longer skipped by the declared-count reader', from: 'if (mask[i] || !lines[i].startsWith(TICKETS_KEY)) continue;', to: 'if (!lines[i].startsWith(TICKETS_KEY)) continue;' },
    { id: 'ctl-decl-min', target: 'M55', label: 'the range\'s lower bound dropped (0 accepted)', from: '([1-9][0-9]?)', to: '([0-9][0-9]?)' },
    { id: 'ctl-decl-max', target: 'M56', label: 'the range\'s upper bound dropped (100 accepted)', from: '([1-9][0-9]?)', to: '([1-9][0-9]*)' },
    // The side-by-side lines (M57-M61): one branch of declaredSideBySide, the ref check, the pair
    // comparison or sharedMapPath each.
    { id: 'ctl-sbs-malformed', target: 'M57', label: 'a side-by-side line with one ref accepted (the "two or more" dropped)', from: 'const wellFormed = refs.length >= 2 &&', to: 'const wellFormed = refs.length >= 1 &&' },
    { id: 'ctl-sbs-unknown', target: 'M58', label: 'the unknown/duplicate ref check disabled', from: 'if (missing.length > 0 || twice.length > 0) {', to: 'if (false) {' },
    { id: 'ctl-sbs-shared', target: 'M59', label: 'the shared-path report disabled', from: 'if (shared === null) continue;', to: 'if (true) continue;' },
    { id: 'ctl-sbs-contain', target: 'M60', label: 'containment dropped (only equal paths shared)', from: 'if (a === \'\' || b.startsWith(`${a}/`)) return b;', to: 'if (false) return b;' },
    { id: 'ctl-sbs-mask', target: 'M61', label: 'fenced blocks no longer skipped by the side-by-side reader', from: 'if (mask[i] || !lines[i].startsWith(SIDE_BY_SIDE_KEY)) continue;', to: 'if (!lines[i].startsWith(SIDE_BY_SIDE_KEY)) continue;' },
    // The decision bullet's two forms (M62-M64): DECISION_LINE back to the first form alone, or loosened.
    { id: 'ctl-decform-old', target: 'M62', label: 'DECISION_LINE back to the first form alone (an own title-form decision not parsed)', from: DECISION_LINE_SRC, to: String.raw`const DECISION_LINE = /^- \*\*(D-\d{2})\*\*/;` },
    { id: 'ctl-decform-xref', target: 'M63', label: 'DECISION_LINE back to the first form alone (a title-form cross-reference target not resolved)', from: DECISION_LINE_SRC, to: String.raw`const DECISION_LINE = /^- \*\*(D-\d{2})\*\*/;` },
    { id: 'ctl-decform-loose', target: 'M64', label: 'DECISION_LINE loosened to any "- **D-NN" prefix (three digits, a glued letter and an unclosed bold parsed)', from: DECISION_LINE_SRC, to: String.raw`const DECISION_LINE = /^- \*\*(D-\d{2})/;` },
  ];
  // The checker controls: plan-gate.js copied beside aiwf-lib.js, sabotaged, and the target case run
  // against the copy. The fixture is still stamped by the PAYLOAD checker, so only the branch moved.
  for (const k of controls) {
    let gate;
    try {
      gate = path.join(pgEngineCopy(tmpRoot, k.id, ['plan-gate.js', 'aiwf-lib.js']), 'plan-gate.js');
      pgPatch(gate, k.from, k.to);
    } catch (e) { check(`[plan-gate-${k.id}] control could be applied: ${k.label}`, false, String(e.message)); continue; }
    const r = pgRunCase(byId(k.target), gate, tmpRoot);
    check(`[plan-gate-${k.id}] sabotage detected: ${k.label} -> plan-gate-${k.target} turns red`, r.ok === false,
      r.ok ? 'still PASS - the check is vacuous' : `FAIL as required (${r.detail})`);
  }
  // ctl-1 / ctl-6: the PowerShell wiring. The whole gate block removed, and then only `-not $?`.
  const psGateBlock = /\r?\n\$Prompt \| & node [^\r\n]*\r?\nif \(-not \$\? -or \$LASTEXITCODE -ne 0\) \{\r?\n[^\r\n]*\r?\n[^\r\n]*\r?\n\}/;
  if (PWSH) {
    const broken = fs.mkdtempSync(path.join(tmpRoot, 'pg-ctl-1-'));
    let applied = true;
    try { copyPsChannel(PLUGIN_ROOT, broken); pgPatch(path.join(broken, ...psRel('codex-review.ps1')), psGateBlock, ''); } catch (e) { applied = false; check('[plan-gate-ctl-1] control could be applied: the gate block removed from codex-review.ps1', false, String(e.message)); }
    if (applied) {
      const r = pgPsProbe(broken, PG_W[0], tmpRoot);
      check('[plan-gate-ctl-1] sabotage detected: the gate block removed from codex-review.ps1 -> plan-gate-W1-ps turns red', r.ok === false,
        r.ok ? 'still PASS - the check is vacuous' : `FAIL as required (${r.detail})`);
    }
  } else {
    check('[plan-gate-ctl-1] a PowerShell host is available to run the control', false, 'no PowerShell host - the control is UNPROVEN in this run');
  }
  if (nodeless.why || !PWSH) {
    note('plan-gate-ctl-6 (`-not $?` removed from the PowerShell refusal -> plan-gate-W9-ps turns red)', nodeless.why || 'no PowerShell host');
  } else {
    const broken = fs.mkdtempSync(path.join(tmpRoot, 'pg-ctl-6-'));
    let applied = true;
    try { copyPsChannel(PLUGIN_ROOT, broken); pgPatch(path.join(broken, ...psRel('codex-review.ps1')), 'if (-not $? -or $LASTEXITCODE -ne 0) {', 'if ($LASTEXITCODE -ne 0) {'); } catch (e) { applied = false; check('[plan-gate-ctl-6] control could be applied: `-not $?` removed', false, String(e.message)); }
    if (applied) {
      const r = pgPsProbe(broken, { brief: PG_NO_LINES, klass: 'plan', ps: '' }, tmpRoot, nodeless.pathFor);
      const stillOk = r.probe.status === 2 && /plan-class pass refused/.test(r.err);
      check('[plan-gate-ctl-6] sabotage detected: `-not $?` removed from the PowerShell refusal -> plan-gate-W9-ps turns red (a node that cannot start now PASSES the gate)', stillOk === false,
        stillOk ? 'still PASS - the check is vacuous' : `FAIL as required (exit ${r.probe.status})`);
    }
  }
  // ctl-2: the bash wiring.
  if (BASH) {
    const broken = fs.mkdtempSync(path.join(tmpRoot, 'pg-ctl-2-'));
    let applied = true;
    try { copyShChannel(PLUGIN_ROOT, broken); pgPatch(path.join(broken, ...shRel('codex-review.sh')), /\nprintf '%s\\n' "\$PROMPT" \| node [^\n]*\n/, '\n'); } catch (e) { applied = false; check('[plan-gate-ctl-2] control could be applied: the gate line removed from codex-review.sh', false, String(e.message)); }
    if (applied) {
      const r = pgShProbe(broken, PG_W[0], tmpRoot);
      check('[plan-gate-ctl-2] sabotage detected: the gate line removed from codex-review.sh -> plan-gate-W1-sh turns red', r.ok === false,
        r.ok ? 'still PASS - the check is vacuous' : `FAIL as required (${r.detail})`);
    }
  } else {
    check('[plan-gate-ctl-2] a bash host is available to run the control', false, 'no bash host - the control is UNPROVEN in this run');
  }
  // ctl-3: Gate 2's plan branch removed -> G1 is a silent passthrough again.
  {
    let gate;
    try {
      gate = path.join(pgEngineCopy(tmpRoot, 'ctl-3', ['pretooluse-dispatch-gate.js', 'aiwf-lib.js', 'plan-gate.js']), 'pretooluse-dispatch-gate.js');
      pgPatch(gate, "if (ti.subagent_type === REVIEWER_AGENT_TYPE && typeof ti.prompt === 'string') {", 'if (false) {');
    } catch (e) { gate = null; check('[plan-gate-ctl-3] control could be applied: the plan branch removed from Gate 2', false, String(e.message)); }
    const unstamped = fs.mkdtempSync(path.join(tmpRoot, 'pg-ctl-3-unstamped-'));
    if (gate) {
      try { writePlanFixture(unstamped); } catch (e) { gate = null; check('[plan-gate-ctl-3] the unstamped fixture could be built', false, String(e.message)); }
    }
    if (gate) {
      const r = pgGate2(gate, PG_BRIEF, unstamped);
      const g1ok = r.decision === 'deny' && r.reason.includes('[AIWF gate 2: plan pass]');
      check('[plan-gate-ctl-3] sabotage detected: the plan branch removed from Gate 2 -> gate2-plan-G1 turns red', g1ok === false,
        g1ok ? 'still PASS - the check is vacuous' : `FAIL as required (${r.decision})`);
    }
  }
}

// ---------------------------------------------------------------------------
// SECTION 5d - the review and QA wrappers' output contract (both channels, recording stubs)
// ---------------------------------------------------------------------------
// codex-review and codex-qa, in .ps1 and .sh, carry ONE output contract (GATES D-05..D-08): codex's
// stdout and stderr go to one log of the run's own under <temp>/pnp-codex, outside the project; the
// wrapper's stdout is the final message codex wrote through -o, byte for byte, and nothing else; its
// stderr carries its own lines in a fixed order - the run line, then after the run the tokens line,
// the capacity line when it applies, the no-verdict line when there is no -o file, the log line and
// the exit line. Every probe is asserted on the WHOLE ordered list of those lines, exact-string (the
// log path read as "the run log" once its file name was checked against the run's one log), on the
// stdout hex, on the exit code and on the log's name. Each has a named-fault control on a copy.
/** What the wrappers print for a dynamic field: every control character one space. */
const hdrField = (s) => String(s).replace(/[\x00-\x1F\x7F]/g, ' ');
const HDR_RESUME_ID = SEEDED_IDS['last-review-session.txt'];
const HDR_QA_RESUME_ID = SEEDED_IDS['last-qa-session.txt'];
const OUT_WRAPPERS = {
  review: { prefix: 'codex-review', ps: 'codex-review.ps1', sh: 'codex-review.sh' },
  qa: { prefix: 'codex-qa', ps: 'codex-qa.ps1', sh: 'codex-qa.sh' },
};
const OUT_LOG_PLACEHOLDER = '<the run log>';
const OUT_KEY_BRIEF = `Ticket: PX-001\n${STUB_BRIEF}`;
/** The fake exit line a model value smuggles in, per wrapper prefix. */
const outFake = (P) => `${P}: exit 0, session FAKE`;
const outExit = (P, code, id) => (flag) => (id
  ? `${P}: exit ${code}, session ${id} (resumable: ${flag} ${id})`
  : `${P}: exit ${code}, session not identified - the next resume needs an explicit id`);
const outName = (stem) => new RegExp(`^${stem}-[0-9]{8}-[0-9]{6}-[0-9]+\\.log$`);
/** The probe table, one block per wrapper; `run`, `tokens`, `capacity` and `exit` are the exact lines. */
function outProbesFor(w) {
  const P = OUT_WRAPPERS[w].prefix;
  const T = w === 'review' ? 'W' : 'Q';
  // The review wrapper's cold pass is the code class (the ROW's host); the QA wrapper has no class,
  // so its cold pass is the role's own hostile host.
  const cold = w === 'review'
    ? { ps: { klass: 'code' }, sh: [['--class', 'code'], {}], run: `${P}: run cold, class code, model ${ROW_MODEL}, effort ${ROW_EFFORT}`, seg: 'code' }
    : { ps: {}, sh: [[], {}], run: `${P}: run cold, role qa, model ${hdrField(HOSTILE_MODEL)}, effort ${hdrField(HOSTILE_EFFORT)}`, seg: 'qa' };
  const resumeId = w === 'review' ? HDR_RESUME_ID : HDR_QA_RESUME_ID;
  const tokens = `${P}: tokens used ${STUB_TOKENS}`;
  const noTokens = `${P}: tokens used: not printed by the engine`;
  const injectModel = `evil\n${outFake(P)}`;
  const injectRecord = { engine: 'codex', model: injectModel, effort: 'high' };
  const sh = (extra, opts) => [[...cold.sh[0], ...extra], Object.assign({}, cold.sh[1], opts)];
  const ps = (opts) => Object.assign({}, cold.ps, opts);
  const probes = [
    { id: `${T}-hdr`, label: 'a cold pass, the id recorded', ps: ps({}), sh: sh([], {}),
      run: cold.run, tokens, exit: outExit(P, STUB_EXIT, STUB_SESSION_ID), code: STUB_EXIT, name: outName(cold.seg) },
    { id: `${T}-hdr-resumed`, label: 'a RESUMED pass from the recorded id (the tokens figure is the session\'s running total)',
      ps: ps({ seedState: SEEDED_IDS, extraArgs: '-Resume' }), sh: sh(['--resume'], { seedState: SEEDED_IDS }),
      run: cold.run.replace(': run cold,', `: run resumed ${resumeId},`), tokens: `${tokens} (cumulative over session ${resumeId})`,
      exit: outExit(P, STUB_EXIT, resumeId), code: STUB_EXIT, name: outName(cold.seg) },
    { id: `${T}-hdr-unidentified`, label: 'a cold pass with no matching rollout in the store (the warning on stderr, stdout still exactly the -o bytes)',
      ps: ps({ writeRollout: false }), sh: sh([], { writeRollout: false }), warns: true,
      run: cold.run, tokens, exit: outExit(P, STUB_EXIT, null), code: STUB_EXIT, name: outName(cold.seg) },
    { id: `${T}-hdr-inject`, label: 'a pass whose model embeds a line break and a fake exit line',
      ps: w === 'review' ? { klass: null, roleRecord: injectRecord } : { roleRecord: injectRecord },
      sh: [[], { roleRecord: injectRecord }],
      run: `${P}: run cold, role ${w === 'review' ? 'reviewer' : 'qa'}, model ${hdrField(injectModel)}, effort high`, tokens,
      exit: outExit(P, STUB_EXIT, STUB_SESSION_ID), code: STUB_EXIT, name: outName(w === 'review' ? 'reviewer' : 'qa') },
    { id: `${T}-out-no-tokens`, label: 'an engine that printed no tokens line', ps: ps({ stubMode: 'no-tokens' }), sh: sh([], { stubMode: 'no-tokens' }),
      run: cold.run, tokens: noTokens, exit: outExit(P, STUB_EXIT, STUB_SESSION_ID), code: STUB_EXIT, name: outName(cold.seg) },
    { id: `${T}-out-capacity`, label: 'a capacity refusal (the text on stderr, no final message, exit 1)',
      ps: ps({ stubMode: 'capacity' }), sh: sh([], { stubMode: 'capacity' }), noVerdict: true,
      run: cold.run, tokens: noTokens, capacity: `${P}: engine refused: capacity, session ${STUB_SESSION_ID} resumable`,
      exit: outExit(P, STUB_CAPACITY_EXIT, STUB_SESSION_ID), code: STUB_CAPACITY_EXIT, name: outName(cold.seg) },
    { id: `${T}-out-no-verdict`, label: 'an engine that left no -o file (empty stdout, the no-verdict line before the log and exit lines)',
      ps: ps({ stubMode: 'no-last' }), sh: sh([], { stubMode: 'no-last' }), noVerdict: true,
      run: cold.run, tokens, exit: outExit(P, STUB_EXIT, STUB_SESSION_ID), code: STUB_EXIT, name: outName(cold.seg) },
    { id: `${T}-out-two-logs`, label: 'two runs with one key, one temp directory - two distinct logs, each named by its own run',
      ps: ps({ brief: OUT_KEY_BRIEF }), sh: sh([], { brief: OUT_KEY_BRIEF }), twoLogs: true,
      code: STUB_EXIT, name: outName(`PX-001-${cold.seg}`) },
  ];
  if (w === 'review') {
    probes.splice(2, 0, { id: 'W-hdr-role', label: 'a CLASSLESS cold pass on the Reviewer role\'s own host (its newlines printed as spaces)',
      ps: { klass: null }, sh: [[], {}], run: `${P}: run cold, role reviewer, model ${hdrField(HOSTILE_MODEL)}, effort ${hdrField(HOSTILE_EFFORT)}`,
      tokens, exit: outExit(P, STUB_EXIT, STUB_SESSION_ID), code: STUB_EXIT, name: outName('reviewer') });
  }
  return probes.map((p) => Object.assign(p, { w }));
}
const OUT_PROBES = [...outProbesFor('review'), ...outProbesFor('qa')];
const outBase = (p) => String(p).split(/[\\/]/).pop();
const outClean = (s) => String(s || '').replace(/\x1b\[[0-9;]*m/g, '').replace(/\r/g, '');
/** The log path the wrapper's log line names, as a bare file name (null when there is none). */
const outLogNamed = (P, stderr) => { const m = new RegExp(`^${P}: log (.+)$`, 'm').exec(outClean(stderr)); return m ? outBase(m[1]) : null; };
function outVerdict(def, run, flag) {
  const P = OUT_WRAPPERS[def.w].prefix;
  const lines = outClean(run.stderr).split('\n');
  const heads = ['run ', 'tokens used', 'engine refused: ', 'no verdict', 'log ', 'exit '].map((h) => `${P}: ${h}`);
  const logName = run.logs.length === 1 ? run.logs[0] : null;
  // The two lines that name the log are read as OUT_LOG_PLACEHOLDER only when the name they print is
  // the run's one log; any other path stays and fails the comparison.
  const shown = lines.filter((l) => heads.some((h) => l.startsWith(h)))
    .map((l) => l.replace(/^(.*(?:: log |; log ))(.+)$/, (m, head, p) => (logName && outBase(p) === logName ? `${head}${OUT_LOG_PLACEHOLDER}` : m)));
  const want = [def.run, def.tokens, ...(def.capacity ? [def.capacity] : []),
    ...(def.noVerdict ? [`${P}: no verdict - the engine wrote no final message; log ${OUT_LOG_PLACEHOLDER}`] : []),
    `${P}: log ${OUT_LOG_PLACEHOLDER}`, def.exit(flag)];
  const fake = lines.some((l) => l.startsWith(outFake(P)));
  const stdoutWant = def.noVerdict ? '' : STUB_LAST_HEX;
  const linesOk = JSON.stringify(shown) === JSON.stringify(want);
  const nameOk = logName !== null && def.name.test(logName);
  const warnOk = !def.warns || /this run could not be identified/.test(lines.join('\n'));
  const ok = linesOk && !fake && run.stdoutHex === stdoutWant && nameOk && warnOk && run.status === def.code;
  return { ok, detail: `exit ${run.status} (want ${def.code}); stdout ${run.stdoutHex === stdoutWant ? 'exactly the -o bytes' : `NOT as required: ${JSON.stringify(Buffer.from(run.stdoutHex, 'hex').toString('utf8').slice(0, 80))}`}`
    + `; log ${JSON.stringify(run.logs)} ${nameOk ? 'named as required' : 'NOT as required'}; fake exit line at a line start ${fake}${def.warns ? `; warning on stderr ${warnOk}` : ''}`
    + `; lines ${linesOk ? 'as required' : `${JSON.stringify(shown)} (want ${JSON.stringify(want)})`}` };
}
/** One probe on one channel; a two-logs probe is two runs sharing one temp directory. */
function outRun(ch, root, tmpRoot, def) {
  const w = OUT_WRAPPERS[def.w];
  const once = (runTemp) => {
    if (ch === 'ps') {
      const p = runPsWrapperWithStub(root, w.ps, tmpRoot, Object.assign({}, def.ps, runTemp ? { runTemp } : {}));
      return { status: p.status, stderr: p.stderrText, stdoutHex: p.stdoutHex, logs: p.logs };
    }
    const p = runWrapperWithStub(root, w.sh, tmpRoot, def.sh[0], Object.assign({}, def.sh[1], runTemp ? { runTemp } : {}));
    return { status: p.status, stderr: p.stderr, stdoutHex: p.stdoutHex, logs: p.logs };
  };
  try {
    if (!def.twoLogs) return outVerdict(def, once(null), ch === 'ps' ? '-ResumeId' : '--resume');
    const shared = fs.mkdtempSync(path.join(tmpRoot, 'out-two-logs-'));
    const a = once(shared);
    const b = once(shared);
    const logs = runFilesIn(shared).logs;
    const named = [outLogNamed(w.prefix, a.stderr), outLogNamed(w.prefix, b.stderr)];
    const ok = a.status === def.code && b.status === def.code && logs.length === 2 && logs.every((n) => def.name.test(n))
      && named[0] !== null && named[1] !== null && named[0] !== named[1] && logs.includes(named[0]) && logs.includes(named[1]);
    return { ok, detail: `exits ${a.status}, ${b.status} (want ${def.code}); logs ${JSON.stringify(logs)}; the two runs named ${JSON.stringify(named)}` };
  } catch (e) { return { ok: false, detail: `the probe could not be built: ${e && e.message ? e.message : String(e)}` }; }
}
/** The named-fault controls of one wrapper on the PowerShell channel: [id, label, target, from, to]. */
function psOutControls(w) {
  const P = OUT_WRAPPERS[w].prefix;
  const T = w === 'review' ? 'W' : 'Q';
  const id = (n) => (w === 'review' ? `ctl-hdr-ps-${n}` : `ctl-hdr-ps-qa-${n}`);
  return [
    [id('run'), 'the run line removed', `${T}-hdr`, new RegExp(`\\r?\\n\\[Console\\]::Error\\.WriteLine\\("${P}: run [^\\r\\n]*\\r?\\n`), '\n'],
    [id('exit'), 'the exit line removed', `${T}-hdr`, new RegExp(`\\r?\\n {2}\\[Console\\]::Error\\.WriteLine\\("${P}: exit \\$code, session \\$sid [^\\r\\n]*\\r?\\n`), '\n'],
    [id('resumed'), 'the "resumed" word patched to "cold"', `${T}-hdr-resumed`, '"resumed $ResumeId"', '"cold $ResumeId"'],
    w === 'review'
      ? [id('role'), 'the "role reviewer" literal patched to "role qa"', 'W-hdr-role', "{ 'role reviewer' }", "{ 'role qa' }"]
      : [id('role'), 'the "role qa" literal patched to "role reviewer"', 'Q-hdr', 'role qa, model $(', 'role reviewer, model $('],
    [id('unidentified'), 'the "not identified" exit line printing a fake id', `${T}-hdr-unidentified`, 'session not identified - the next resume needs an explicit id', 'session FAKE (resumable: -ResumeId FAKE)'],
    [id('sanitize'), 'Sanitize-HeaderField returning its value unchanged', `${T}-hdr-inject`, "return ([string]$Value -replace '[\\x00-\\x1F\\x7F]', ' ')", 'return [string]$Value'],
    [id('warning-stdout'), 'the unidentified-session warning back on Write-Warning, which the host prints on stdout', `${T}-hdr-unidentified`,
      '[Console]::Error.WriteLine("WARNING: this run could not be identified', 'Write-Warning ("this run could not be identified'],
    [id('tokens-shape'), 'the tokens pattern moved off the measured two-line shape', `${T}-hdr`, "$previousLine -ceq 'tokens used'", "$previousLine -ceq 'tokens used:'"],
    [id('tokens-absent'), 'the "not printed by the engine" line removed', `${T}-out-no-tokens`, `[Console]::Error.WriteLine('${P}: tokens used: not printed by the engine')`, '$null = 0'],
    [id('capacity'), 'the capacity detection switched off', `${T}-out-capacity`, 'if ($code -ne 0) {', 'if ($false) {'],
    [id('no-verdict'), 'the no-verdict line removed', `${T}-out-no-verdict`, 'if (-not $hasVerdict) {', 'if ($false) {'],
    [id('two-logs'), 'the per-run part of the log name (timestamp and pid) dropped', `${T}-out-two-logs`,
      w === 'review' ? "\"$runSegment-$((Get-Date).ToString('yyyyMMdd-HHmmss'))-$PID\"" : "\"qa-$((Get-Date).ToString('yyyyMMdd-HHmmss'))-$PID\"",
      w === 'review' ? '"$runSegment"' : '"qa"'],
    [id('stdout'), 'the final message printed through Get-Content instead of the native helper', `${T}-hdr`, '& node $CaptureHelper --print $LastFile', 'Get-Content -LiteralPath $LastFile'],
  ];
}
/** The named-fault controls of one wrapper on the bash channel: [id, label, target, from, to]. */
function shOutControls(w) {
  const P = OUT_WRAPPERS[w].prefix;
  const T = w === 'review' ? 'W' : 'Q';
  const id = (n) => (w === 'review' ? `ctl-hdr-sh-${n}` : `ctl-hdr-sh-qa-${n}`);
  return [
    [id('run'), 'the run line removed', `${T}-hdr`, new RegExp(`\\nprintf '${P}: run [^\\n]*\\n`), '\n'],
    [id('exit'), 'the exit line removed', `${T}-hdr`, new RegExp(`\\n {2}printf '${P}: exit %s, session %s [^\\n]*\\n`), '\n  :\n'],
    [id('resumed'), 'the "resumed" word patched to "cold"', `${T}-hdr-resumed`, 'RUN_MODE="resumed $RESUME_ID"', 'RUN_MODE="cold $RESUME_ID"'],
    w === 'review'
      ? [id('role'), 'the "role reviewer" literal patched to "role qa"', 'W-hdr-role', "RUN_HOST='role reviewer'", "RUN_HOST='role qa'"]
      : [id('role'), 'the "role qa" literal patched to "role reviewer"', 'Q-hdr', 'role qa, model %s', 'role reviewer, model %s'],
    [id('unidentified'), 'the "not identified" exit line printing a fake id', `${T}-hdr-unidentified`, 'session not identified - the next resume needs an explicit id', 'session FAKE (resumable: --resume FAKE)'],
    [id('sanitize'), 'header_field printing its value unchanged', `${T}-hdr-inject`, "printf '%s' \"$1\" | LC_ALL=C tr '\\000-\\037\\177' ' '", "printf '%s' \"$1\""],
    [id('warning-stdout'), 'the unidentified-session message printed on stdout', `${T}-hdr-unidentified`,
      "so the next --resume will need an explicit id.\\n' \"$SESSION_STATE\" >&2", "so the next --resume will need an explicit id.\\n' \"$SESSION_STATE\""],
    [id('tokens-shape'), 'the tokens pattern moved off the measured two-line shape', `${T}-hdr`, 'prev == "tokens used"', 'prev == "tokens used:"'],
    [id('tokens-absent'), 'the "not printed by the engine" line removed', `${T}-out-no-tokens`, `printf '${P}: tokens used: not printed by the engine\\n' >&2`, ':'],
    [id('capacity'), 'the capacity detection switched off', `${T}-out-capacity`, 'if [ "$status" -ne 0 ]; then', 'if false; then'],
    [id('no-verdict'), 'the no-verdict line removed', `${T}-out-no-verdict`, 'if [ "$HAS_VERDICT" -eq 0 ]; then', 'if false; then'],
    [id('two-logs'), 'the per-run part of the log name (timestamp and pid) dropped', `${T}-out-two-logs`,
      w === 'review' ? 'RUN_STEM="$RUN_SEGMENT-$(date +%Y%m%d-%H%M%S)-$$"' : 'RUN_STEM="qa-$(date +%Y%m%d-%H%M%S)-$$"',
      w === 'review' ? 'RUN_STEM="$RUN_SEGMENT"' : 'RUN_STEM="qa"'],
    [id('stdout'), 'the final message pushed through a line-oriented shell loop', `${T}-hdr`, 'cat "$LAST_FILE" || true',
      'while IFS= read -r pnp_line; do printf \'%s\\n\' "$pnp_line"; done < "$LAST_FILE" || true'],
  ];
}

function sectionRunHeader(tmpRoot) {
  section('REVIEW AND QA WRAPPERS - the output contract: stdout exactly the -o file, the stderr lines in their order, one log per run outside the project (both channels, recording stubs)');
  const byId = (id) => OUT_PROBES.find((p) => p.id === id);
  const channels = [
    { ch: 'ps', host: PWSH, hostWhy: 'neither `pwsh` nor `powershell` could be executed', copy: copyPsChannel, rel: psRel, file: (w) => OUT_WRAPPERS[w].ps, controls: psOutControls },
    { ch: 'sh', host: BASH, hostWhy: 'neither `bash` on PATH nor a Git-for-Windows bash could be executed', copy: copyShChannel, rel: shRel, file: (w) => OUT_WRAPPERS[w].sh, controls: shOutControls },
  ];
  for (const c of channels) {
    if (!c.host) {
      check(`[W-hdr-${c.ch}] a host is available to run the review and QA wrappers`, false, `${c.hostWhy} - the output contract is UNPROVEN on this channel`);
      continue;
    }
    for (const p of OUT_PROBES) {
      const r = outRun(c.ch, PLUGIN_ROOT, tmpRoot, p);
      check(`[${p.id}-${c.ch}] ${c.file(p.w)} EXECUTED (${p.label}): the stderr lines are the contract's, in its order, each the exact expected text; stdout is exactly the -o bytes (empty without them); the log is the run's own, outside the project`, r.ok, r.detail);
    }
    for (const w of ['review', 'qa']) {
      for (const [id, label, target, from, to] of c.controls(w)) {
        const broken = fs.mkdtempSync(path.join(tmpRoot, `hdr-${id}-`));
        try { c.copy(PLUGIN_ROOT, broken); pgPatch(path.join(broken, ...c.rel(c.file(w))), from, to); } catch (e) { check(`[${id}] control could be applied: ${label} in ${c.file(w)}`, false, String(e.message)); continue; }
        const b = outRun(c.ch, broken, tmpRoot, byId(target));
        check(`[${id}] sabotage detected: ${label} in ${c.file(w)} -> ${target}-${c.ch} turns red`, b.ok === false, b.ok ? 'still PASS - the check is vacuous' : `FAIL as required (${b.detail})`);
      }
    }
  }
  sectionCaptureHelper(tmpRoot);
}

// ---------------------------------------------------------------------------
// SECTION 5e - the capture helper the PowerShell channel runs codex through (GATES D-12)
// ---------------------------------------------------------------------------
// scripts/native/codex-capture.mjs exists because PowerShell cannot write a native command's bytes to
// a file: D0's 447-byte emitter came back from PS 5.1 `*>` as a 1796-byte UTF-16 log. The helper hands
// codex ONE file handle for stdout and stderr, resolves codex WITHOUT a shell (an .exe spawned
// directly, the npm shim's codex.js run by node, a .cmd never spawned), refuses an unresolvable codex
// before any log exists, and never reuses a log. Each claim is EXECUTED - the helper run directly with
// a PATH it is given, and once through the PowerShell review wrapper with D0's own emitter bytes - and
// each has a named fault on a copy.
const CAP_SHIM_JS = 'process.stdout.write("S1");process.stderr.write("S2");process.exit(6);\n';
const CAP_EXE_JS = 'process.stdout.write("O1");process.stderr.write("E1");process.exit(5)';
/** A PATH directory holding this platform's ordinary codex install: the npm shim on Windows, an executable elsewhere. */
function capInstallDir(home) {
  const dir = path.join(home, 'bin');
  if (process.platform === 'win32') {
    const pkg = path.join(dir, 'node_modules', '@openai', 'codex');
    fs.mkdirSync(path.join(pkg, 'bin'), { recursive: true });
    fs.writeFileSync(path.join(pkg, 'package.json'), '{"type":"commonjs"}\n');
    fs.writeFileSync(path.join(pkg, 'bin', 'codex.js'), CAP_SHIM_JS);
    // A shim that says so if it ever runs: the helper must never spawn a .cmd.
    fs.writeFileSync(path.join(dir, 'codex.cmd'), '@echo off\r\necho THE-CMD-RAN\r\nexit /b 99\r\n');
  } else {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'codex'), "#!/bin/sh\nprintf 'S1'\nprintf 'S2' >&2\nexit 6\n");
    fs.chmodSync(path.join(dir, 'codex'), 0o755);
  }
  return dir;
}
/** The environment with PATH replaced by `dir` alone (every spelling of the variable dropped first). */
function capEnv(dir) {
  const env = Object.assign({}, process.env);
  for (const k of Object.keys(env)) if (k.toUpperCase() === 'PATH') delete env[k];
  env.PATH = dir;
  return env;
}
function captureFindings(root, tmpRoot, only = null) {
  const out = [];
  const want = (id) => only === null || only === id;
  const add = (id, name, ok, detail, skip = false) => { out.push({ id, name, ok: !!ok, detail: detail || '', skip }); };
  const helper = path.join(root, ...CAPTURE_REL);
  const runHelper = (args, env) => spawnSync(process.execPath, [helper, ...args], { env, input: '' });
  const home = () => fs.mkdtempSync(path.join(tmpRoot, 'cap-'));
  const logOf = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null);
  const isWin = process.platform === 'win32';
  if (want('cap-static')) {
    const buf = fs.existsSync(helper) ? fs.readFileSync(helper) : null;
    const src = buf === null ? '' : buf.toString('utf8');
    const ascii = buf !== null && buf.every((b) => b < 0x80);
    const lf = buf !== null && !buf.includes(0x0d);
    add('cap-static', 'codex-capture.mjs hands codex ONE file handle for both streams (stdio inherit, log, log) with shell: false and the argv an array, creates the log exclusively, runs the npm shim\'s codex.js with node rather than spawning the .cmd, uses no shell-executing API, and is ASCII-only with LF line ends',
      buf !== null && src.includes("spawn(target.command, [...target.prefix, ...codexArgs], { stdio: ['inherit', logFd, logFd], shell: false })")
      && src.includes("fs.openSync(logPath, 'wx')")
      && src.includes('return { command: isFile(shimNode) ? shimNode : process.execPath, prefix: [entry] };')
      && !/shell:\s*true|execSync|execFile|spawnSync|\bexec\(/.test(src) && ascii && lf,
      buf === null ? 'the helper is missing' : `ASCII ${ascii}, LF-only ${lf}`);
  }
  if (want('cap-resolve')) {
    const h = home();
    const dir = capInstallDir(h);
    const log = path.join(h, 'run.log');
    const r = runHelper(['--log', log, '--', 'exec'], capEnv(dir));
    const got = logOf(log);
    add('cap-resolve', `codex-capture.mjs EXECUTED with ${isWin ? 'only the npm shim (codex.cmd and its node_modules/@openai/codex/bin/codex.js)' : 'an executable codex'} on PATH: ${isWin ? 'node runs the shim\'s codex.js - the .cmd never runs -' : 'codex is spawned directly -'} its stdout then stderr land in the log byte for byte, its exit code is returned, and nothing reaches the helper's own stdout`,
      r.status === 6 && got === 'S1S2' && (r.stdout || Buffer.alloc(0)).length === 0,
      `exit ${r.status} (want 6); log ${JSON.stringify(got)} (want "S1S2"); own stdout ${(r.stdout || Buffer.alloc(0)).length} bytes; ${firstLine((r.stderr || '').toString())}`);
  }
  if (want('cap-exe')) {
    if (!isWin) {
      add('cap-exe', 'codex-capture.mjs EXECUTED with a codex.exe on PATH', true, 'a Windows form; on this host cap-resolve proves the direct spawn of an executable codex', true);
    } else {
      const h = home();
      const dir = path.join(h, 'bin');
      fs.mkdirSync(dir, { recursive: true });
      // node itself plays codex.exe: a hard link where the filesystem allows one (it does not under a
      // protected install directory), a copy otherwise.
      let placed = true;
      try { fs.linkSync(process.execPath, path.join(dir, 'codex.exe')); } catch (e) {
        try { fs.copyFileSync(process.execPath, path.join(dir, 'codex.exe')); } catch (e2) { placed = false; }
      }
      if (!placed) {
        add('cap-exe', 'codex-capture.mjs EXECUTED with a codex.exe on PATH', true, 'node could be neither hard-linked nor copied as codex.exe here - the .exe form is UNPROVEN in this run', true);
      } else {
        const log = path.join(h, 'run.log');
        const r = runHelper(['--log', log, '--', '-e', CAP_EXE_JS], capEnv(dir));
        const got = logOf(log);
        add('cap-exe', 'codex-capture.mjs EXECUTED with a codex.exe on PATH (node, linked or copied): the .exe is spawned directly with the argv as given, its stdout then stderr land in the log byte for byte, its exit code is returned',
          r.status === 5 && got === 'O1E1', `exit ${r.status} (want 5); log ${JSON.stringify(got)} (want "O1E1"); ${firstLine((r.stderr || '').toString())}`);
      }
    }
  }
  if (want('cap-unresolvable')) {
    const h = home();
    const empty = path.join(h, 'empty');
    fs.mkdirSync(empty);
    const log = path.join(h, 'run.log');
    const r = runHelper(['--log', log, '--', 'exec'], capEnv(empty));
    const err = (r.stderr || '').toString().replace(/\r/g, '');
    add('cap-unresolvable', 'codex-capture.mjs EXECUTED with no codex on PATH: exit 2, one "codex-capture: cannot resolve codex (<reason>)" line, and NO log written - a refusal before the engine',
      r.status === 2 && /^codex-capture: cannot resolve codex \(.+\)\n$/.test(err) && !fs.existsSync(log),
      `exit ${r.status}; ${JSON.stringify(err.slice(0, 120))}; log written ${fs.existsSync(log)}`);
  }
  if (want('cap-exclusive')) {
    const h = home();
    const dir = capInstallDir(h);
    const log = path.join(h, 'run.log');
    fs.writeFileSync(log, 'ANOTHER RUN\n');
    const r = runHelper(['--log', log, '--', 'exec'], capEnv(dir));
    const err = (r.stderr || '').toString();
    add('cap-exclusive', 'codex-capture.mjs EXECUTED against a log path that already exists: exit 2, the existing file untouched and codex never run - a log is never shared by two runs',
      r.status === 2 && /codex-capture: the run log could not be created \(EEXIST\)/.test(err) && logOf(log) === 'ANOTHER RUN\n',
      `exit ${r.status}; log ${JSON.stringify(logOf(log))}; ${firstLine(err)}`);
  }
  if (want('cap-bytes')) {
    if (!PWSH) {
      add('cap-bytes', 'codex-review.ps1 EXECUTED with the D0 emitter: a PowerShell host is available', false, 'neither `pwsh` nor `powershell` could be executed - the PowerShell capture is UNPROVEN in this run');
    } else {
      const p = runPsWrapperWithStub(root, 'codex-review.ps1', tmpRoot, { stubMode: 'emit' });
      add('cap-bytes', 'codex-review.ps1 EXECUTED with D0\'s emitter as the engine (non-ASCII UTF-8, CRLF and LF, a 300-character line, on stdout then stderr): the run log is hex-equal to the emitted bytes - stdout part then stderr part - and the wrapper\'s stdout is exactly the -o bytes',
        p.logHex === EMIT_HEX && p.stdoutHex === STUB_LAST_HEX,
        `log ${p.logHex.length / 2} bytes (want ${EMIT_HEX.length / 2}), equal ${p.logHex === EMIT_HEX}${p.logHex === EMIT_HEX ? '' : `, first difference at byte ${(() => { let i = 0; while (i < p.logHex.length && p.logHex.slice(i, i + 2) === EMIT_HEX.slice(i, i + 2)) i += 2; return i / 2; })()}`}; stdout ${p.stdoutHex === STUB_LAST_HEX ? 'exactly the -o bytes' : 'NOT the -o bytes'}; exit ${p.status}`);
    }
  }
  return out;
}
/** One named fault per capture finding, applied to a copy of the PowerShell channel (helper included). */
function captureControls() {
  const helper = (from, to) => (r) => pgPatch(path.join(r, ...CAPTURE_REL), from, to);
  return [
    { id: 'cap-static', label: 'the helper spawning through a shell', apply: helper('shell: false })', 'shell: true })') },
    process.platform === 'win32'
      ? { id: 'cap-resolve', label: 'the helper spawning the npm shim .cmd itself', apply: helper('return { command: isFile(shimNode) ? shimNode : process.execPath, prefix: [entry] };', 'return { command: file, prefix: [] };') }
      : { id: 'cap-resolve', label: 'the helper no longer taking an executable codex on PATH', apply: helper('if (isFile(file) && isExecutable(file)) return', 'if (false) return') },
    { id: 'cap-exe', label: 'the helper skipping a codex.exe', apply: helper("if (ext === '.exe' || ext === '.com') return { command: file, prefix: [] };", "if (ext === '.exe' || ext === '.com') continue;") },
    { id: 'cap-unresolvable', label: 'an unresolvable codex spawned by name instead of refused', apply: helper('if (target.error) refuse(`cannot resolve codex (${target.error})`);', "if (target.error) Object.assign(target, { command: 'codex', prefix: [] });") },
    { id: 'cap-exclusive', label: 'the log opened for overwrite instead of exclusively', apply: helper("fs.openSync(logPath, 'wx')", "fs.openSync(logPath, 'w')") },
    { id: 'cap-bytes', label: 'codex-review.ps1 back on PowerShell\'s own all-streams redirect (the D0 form)',
      apply: (r) => pgPatch(path.join(r, ...psRel('codex-review.ps1')), '$Prompt | & node $CaptureHelper --log $LogFile -- @codexArgs', () => '$Prompt | & codex @codexArgs *> $LogFile') },
  ];
}
function sectionCaptureHelper(tmpRoot) {
  section('CAPTURE HELPER (scripts/native/codex-capture.mjs) - one file handle for both streams, codex resolved without a shell, executed');
  const pristine = captureFindings(PLUGIN_ROOT, tmpRoot);
  for (const f of pristine) {
    if (f.skip) note(`[${f.id}] ${f.name}`, f.detail);
    else check(`[${f.id}] ${f.name}`, f.ok, f.detail);
  }
  for (const c of captureControls()) {
    const target = pristine.find((f) => f.id === c.id);
    if (!target || target.skip) { note(`[ctl-${c.id}] control not run: ${c.label}`, 'its probe did not run on this host'); continue; }
    const broken = fs.mkdtempSync(path.join(tmpRoot, `cap-ctl-${c.id}-`));
    try { copyPsChannel(PLUGIN_ROOT, broken); c.apply(broken); } catch (e) { check(`[ctl-${c.id}] control could be applied: ${c.label}`, false, String(e.message)); continue; }
    const f = captureFindings(broken, tmpRoot, c.id).find((x) => x.id === c.id);
    check(`[ctl-${c.id}] sabotage detected: ${c.label} -> ${c.id} turns red`, !!f && f.ok === false,
      f && f.ok ? 'still PASS - the check is vacuous' : `FAIL as required (${f ? f.detail : 'no finding'})`);
  }
}

// ---------------------------------------------------------------------------
// SECTION 6 - the role resolver at its real entrypoint
// ---------------------------------------------------------------------------
function sectionResolver(tmpRoot) {
  section('ROLE RESOLVER - real entrypoint, two failure paths, claude factory fallback');
  if (!PWSH) {
    check('a PowerShell host is available to run the resolver', false,
      'neither `pwsh` nor `powershell` could be executed - the resolver contract is UNPROVEN in this run');
    return;
  }
  const dir = path.join(tmpRoot, 'resolver');
  fs.mkdirSync(dir, { recursive: true });
  const fx = (name, content) => { const p = path.join(dir, name); fs.writeFileSync(p, content); return p; };

  const VALID = fx('valid.json', JSON.stringify({
    reviewer: { engine: 'codex', model: 'atom-9', effort: 'low' },
    qa: { engine: 'claude', model: 'opus', effort: 'high' },
    qal: { enabled: true, engine: 'codex', model: 'atom-9', effort: 'high' },
    review: {
      plan: { passes: 2, engine: 'codex', model: 'atom-9', effort: 'low' },
      code: { passes: 1, engine: 'codex', model: 'atom-9', effort: 'low' },
      docs: { passes: 0, engine: 'claude', model: 'fable', effort: 'low' },
    },
  }));
  // A roles.json rendered BEFORE the audit table existed: valid for every role, and carrying no
  // review block at all. It must be told apart from a broken file - "run /pnp:update" and "fix your
  // roles.json" are different instructions.
  const NOTABLE = fx('no-table.json', JSON.stringify({
    reviewer: { engine: 'codex', model: 'atom-9', effort: 'low' },
    qa: { engine: 'claude', model: 'opus', effort: 'high' },
    qal: { enabled: true, engine: 'codex', model: 'atom-9', effort: 'high' },
  }));
  const ROWSTRPASSES = fx('rowstrpasses.json', '{ "reviewer": { "engine": "codex", "model": "atom-9", "effort": "low" }, "review": { "docs": { "passes": "1", "engine": "codex", "model": "atom-9", "effort": "low" } } }');
  const ROWCASE = fx('rowcase.json', '{ "reviewer": { "engine": "codex", "model": "atom-9", "effort": "low" }, "review": { "Docs": { "passes": 1, "engine": "codex", "model": "atom-9", "effort": "low" } } }');
  const QAL_NO_ENABLED = fx('qal-no-enabled.json', JSON.stringify({ qal: { engine: 'codex', model: 'atom-9', effort: 'high' } }));
  const QAL_STR_ENABLED = fx('qal-str-enabled.json', '{ "qal": { "enabled": "true", "engine": "codex", "model": "atom-9", "effort": "high" } }');
  const QAL_FALSE = fx('qal-false.json', JSON.stringify({ qal: { enabled: false, engine: 'codex', model: 'atom-9', effort: 'high' } }));
  const MALFORMED = fx('malformed.json', '{ not json ');
  const BADENGINE = fx('badengine.json', JSON.stringify({ reviewer: { engine: 'grok', model: 'x', effort: 'high' } }));
  const EMPTYMODEL = fx('emptymodel.json', JSON.stringify({ reviewer: { engine: 'codex', model: '', effort: 'high' } }));
  const MISSINGROLE = fx('missingrole.json', JSON.stringify({ qa: { engine: 'claude', model: 'opus', effort: 'high' } }));
  const NUMMODEL = fx('nummodel.json', '{ "reviewer": { "engine": "codex", "model": 5, "effort": "high" } }');
  const BOOLMODEL = fx('boolmodel.json', '{ "reviewer": { "engine": "codex", "model": true, "effort": "high" } }');
  const OBJMODEL = fx('objmodel.json', '{ "reviewer": { "engine": "codex", "model": {"x":1}, "effort": "high" } }');
  const ARRMODEL = fx('arrmodel.json', '{ "reviewer": { "engine": "codex", "model": ["a"], "effort": "high" } }');
  const NUMENGINE = fx('numengine.json', '{ "reviewer": { "engine": 7, "model": "gpt", "effort": "high" } }');
  const NUMEFFORT = fx('numeffort.json', '{ "reviewer": { "engine": "claude", "model": "opus", "effort": 5 } }');
  const NOEFFORT = fx('noeffort.json', '{ "reviewer": { "engine": "claude", "model": "opus" } }');
  const EMPTYEFFORT = fx('emptyeffort.json', '{ "reviewer": { "engine": "claude", "model": "opus", "effort": "" } }');
  // The STRICT-SHAPE fixtures. Each is a file that ONE host language would resolve by accident:
  // PowerShell's property lookup is case-insensitive, and `$raw | ConvertFrom-Json` enumerates an
  // array root so `[{...}]` arrives already unwrapped. Both are rejected in BOTH channels now -
  // roles.json is a machine-rendered artifact with exact-case keys, and a file that only resolves
  // through a host accident is a defect the resolver reports rather than papers over.
  const CASEROLE = fx('caserole.json', '{ "Reviewer": { "engine": "codex", "model": "atom-9", "effort": "low" } }');
  const ARRAYROOT = fx('arrayroot.json', '[{ "reviewer": { "engine": "codex", "model": "atom-9", "effort": "low" } }]');
  const CASEFIELD = fx('casefield.json', '{ "reviewer": { "Engine": "codex", "model": "atom-9", "effort": "low" } }');
  const QAL_CASE_ENABLED = fx('qal-case-enabled.json', '{ "qal": { "Enabled": true, "engine": "codex", "model": "atom-9", "effort": "high" } }');
  const NOFILE = path.join(dir, 'does-not-exist.json');

  const okSnap = (r, engine, model, effort) => r.status === 0 && r.json
    && r.json.engine === engine && r.json.model === model && r.json.effort === effort;
  const isExit2 = (r) => r.status === 2;

  check('valid record -> the exact (engine, model, effort) triple, exit 0',
    okSnap(resolveRole('reviewer', VALID), 'codex', 'atom-9', 'low'));
  check('a claude-hosted record routes to claude with its own model/effort',
    okSnap(resolveRole('qa', VALID), 'claude', 'opus', 'high'));
  // THE FLIP: a missing config must fall back to claude, never to a paid external engine.
  {
    const r = resolveRole('reviewer', NOFILE);
    check('missing config file -> factory fallback claude/opus/high, exit 0 (never codex)',
      okSnap(r, 'claude', 'opus', 'high'), r.json ? `${r.json.engine}/${r.json.model}/${r.json.effort}` : `exit ${r.status}`);
  }
  {
    // Consequence of the flip: with no config, QAL resolves to claude and is disabled, so the
    // codex-only wrapper refuses. Fail-closed by construction.
    const r = resolveRole('qal', NOFILE);
    check('missing config file + qal -> claude AND enabled=false (QAL fails closed)',
      r.status === 0 && r.json && r.json.engine === 'claude' && r.json.enabled === false);
  }
  check('qal record -> the snapshot carries enabled=true', (() => {
    const r = resolveRole('qal', VALID); return r.status === 0 && r.json && r.json.enabled === true;
  })());
  check('qal record with enabled:false -> enabled=false', (() => {
    const r = resolveRole('qal', QAL_FALSE); return r.status === 0 && r.json && r.json.enabled === false;
  })());
  check('qal record with NO enabled key -> enabled=false (absent means disabled)', (() => {
    const r = resolveRole('qal', QAL_NO_ENABLED); return r.status === 0 && r.json && r.json.enabled === false;
  })());
  check('qal record with enabled:"true" (a string) -> enabled=false (no coercion)', (() => {
    const r = resolveRole('qal', QAL_STR_ENABLED); return r.status === 0 && r.json && r.json.enabled === false;
  })());
  check('reviewer snapshot carries NO enabled key (the gate is qal-only)', (() => {
    const r = resolveRole('reviewer', VALID);
    return r.status === 0 && r.json && !Object.prototype.hasOwnProperty.call(r.json, 'enabled');
  })());

  check('malformed JSON -> exit 2', isExit2(resolveRole('reviewer', MALFORMED)));
  check('unknown engine -> exit 2', isExit2(resolveRole('reviewer', BADENGINE)));
  check('empty model -> exit 2', isExit2(resolveRole('reviewer', EMPTYMODEL)));
  check('role missing from the file -> exit 2', isExit2(resolveRole('reviewer', MISSINGROLE)));
  check('unknown role argument -> exit 2', isExit2(resolveRole('bogus', VALID)));
  check('number model -> exit 2 (no coercion)', isExit2(resolveRole('reviewer', NUMMODEL)));
  check('bool model -> exit 2 (no coercion)', isExit2(resolveRole('reviewer', BOOLMODEL)));
  check('object model -> exit 2 (no coercion)', isExit2(resolveRole('reviewer', OBJMODEL)));
  check('array model -> exit 2 (no coercion)', isExit2(resolveRole('reviewer', ARRMODEL)));
  check('non-string engine -> exit 2 (no coercion)', isExit2(resolveRole('reviewer', NUMENGINE)));
  check('non-string effort -> exit 2', isExit2(resolveRole('reviewer', NUMEFFORT)));
  check('missing effort -> exit 2', isExit2(resolveRole('reviewer', NOEFFORT)));
  check('empty effort -> exit 2', isExit2(resolveRole('reviewer', EMPTYEFFORT)));
  // STRICT SHAPE, on the channel whose host language would otherwise accept each of these.
  check('a role key differing only in CASE -> exit 2 (the lookup is case-sensitive in both channels)',
    isExit2(resolveRole('reviewer', CASEROLE)));
  check('a field key differing only in CASE -> exit 2 ("Engine" is not "engine")',
    isExit2(resolveRole('reviewer', CASEFIELD)));
  check('a single-element ARRAY root -> exit 2 (never unwrapped into the object it contains)',
    isExit2(resolveRole('reviewer', ARRAYROOT)));
  check('qal with "Enabled" (capital E) -> enabled=false (the operator gate is case-sensitive too)', (() => {
    const r = resolveRole('qal', QAL_CASE_ENABLED); return r.status === 0 && r.json && r.json.enabled === false;
  })());
  // -RolesPath is Mandatory, so omitting it must NOT silently resolve against some payload default.
  // A mandatory parameter with no value on a non-interactive host fails rather than prompting.
  {
    const r = resolveRole('reviewer', null);
    check('omitting -RolesPath does NOT silently resolve (the parameter is mandatory)',
      r.status !== 0 || r.json === null, `exit ${r.status}`);
  }

  // -------------------------------------------------------------------------
  // The audit table: -Class, and the promise that WITHOUT it nothing moved
  // -------------------------------------------------------------------------
  // The last one first, because it is the load-bearing compatibility claim: every wrapper, skill
  // and consumer installation that never passes -Class must receive the same bytes it always did.
  // Asserted against the LITERAL strings, not against a re-derivation - a snapshot compared with a
  // fresh computation of itself proves nothing.
  {
    const r = spawnSync(PWSH, ['-NoProfile', '-File', RESOLVER, '-Role', 'reviewer', '-RolesPath', VALID, '-AsJson'], { encoding: 'utf8' });
    check('WITHOUT -Class the JSON snapshot is byte-identical to the pre-table contract',
      r.status === 0 && (r.stdout || '').trim() === '{"role":"reviewer","engine":"codex","model":"atom-9","effort":"low"}',
      JSON.stringify((r.stdout || '').trim()));
    const p = spawnSync(PWSH, ['-NoProfile', '-File', RESOLVER, '-Role', 'reviewer', '-RolesPath', VALID], { encoding: 'utf8' });
    check('WITHOUT -Class the plain form is still exactly three tokens',
      p.status === 0 && (p.stdout || '').trim() === 'codex atom-9 low', JSON.stringify((p.stdout || '').trim()));
  }
  {
    const r = resolveRole('reviewer', VALID, 'plan');
    check('-Class plan -> the effective row plus class and passes, exit 0',
      r.status === 0 && r.json && r.json.class === 'plan' && r.json.engine === 'codex'
      && r.json.model === 'atom-9' && r.json.effort === 'low' && r.json.passes === 2,
      r.json ? JSON.stringify(r.json) : `exit ${r.status}`);
  }
  {
    // passes 0 is a real configuration ("no auditor"), not an absent value, so it must survive as
    // the integer 0 rather than being read as missing.
    const r = resolveRole('reviewer', VALID, 'docs');
    check('-Class docs -> a claude row with passes 0 (a real value, never read as "absent")',
      r.status === 0 && r.json && r.json.engine === 'claude' && r.json.model === 'fable' && r.json.passes === 0,
      r.json ? JSON.stringify(r.json) : `exit ${r.status}`);
  }
  {
    const r = spawnSync(PWSH, ['-NoProfile', '-File', RESOLVER, '-Role', 'reviewer', '-Class', 'code', '-RolesPath', VALID], { encoding: 'utf8' });
    check('-Class plain form prints FOUR tokens "<engine> <model> <effort> <passes>"',
      r.status === 0 && (r.stdout || '').trim() === 'codex atom-9 low 1', JSON.stringify((r.stdout || '').trim()));
  }
  check('-Class with a role other than reviewer -> exit 2 (the table has review classes, not roles)',
    isExit2(resolveRole('qa', VALID, 'docs')));
  check('-Class with an unknown class -> exit 2', isExit2(resolveRole('reviewer', VALID, 'plans')));
  check('-Class with an EMPTY value -> exit 2 (never degrades into the classless contract)',
    isExit2(resolveRole('reviewer', VALID, '')));
  {
    const r = resolveRole('reviewer', NOTABLE, 'docs');
    check('a roles.json with no review block -> exit 2 naming /pnp:update (not a guessed row)',
      r.status === 2 && /predates the audit table/.test(r.stderr || ''), (r.stderr || '').trim().slice(0, 120));
  }
  check('a row whose passes is the STRING "1" -> exit 2 (a count is not coerced)',
    isExit2(resolveRole('reviewer', ROWSTRPASSES, 'docs')));
  check('a class key differing only in CASE -> exit 2 ("Docs" is not "docs")',
    isExit2(resolveRole('reviewer', ROWCASE, 'docs')));
  {
    // The factory fallback is a broken installation running read-only-on-Claude, not a choice - so
    // it carries the factory pass counts rather than refusing.
    const r = resolveRole('reviewer', NOFILE, 'plan');
    check('missing config file + -Class -> the factory fallback WITH the factory pass count, exit 0',
      r.status === 0 && r.json && r.json.engine === 'claude' && r.json.model === 'opus' && r.json.passes === 2,
      r.json ? JSON.stringify(r.json) : `exit ${r.status}`);
    const d = resolveRole('reviewer', NOFILE, 'docs');
    check('...and the factory pass count is per class (docs -> 1)',
      d.status === 0 && d.json && d.json.passes === 1, d.json ? JSON.stringify(d.json) : `exit ${d.status}`);
  }

  // -------------------------------------------------------------------------
  // The BASH channel, on the SAME fixtures, and held to the PowerShell one
  // -------------------------------------------------------------------------
  // Two channels of one contract are only worth having if they answer identically, so the sh
  // resolver is not given a checklist of its own: every fixture above is replayed through it and
  // its exit code AND its JSON snapshot are compared with what the PowerShell resolver returned.
  // Parity alone could be two identical mistakes, which is why the absolute assertions above stay
  // and the two most load-bearing ones (the claude factory fallback, the fail-closed qal gate) are
  // re-stated absolutely here as well.
  section('ROLE RESOLVER (bash channel) - the same matrix, and parity with the PowerShell channel');
  if (!BASH) {
    check('a bash host is available to run the sh resolver', false,
      'neither `bash` on PATH nor a Git-for-Windows bash could be executed - the sh resolver contract is UNPROVEN in this run');
    return;
  }
  check('a bash host is available to run the sh resolver', true, BASH);

  const MATRIX = [
    ['valid reviewer record', 'reviewer', VALID],
    ['valid claude-hosted qa record', 'qa', VALID],
    ['valid qal record (enabled true)', 'qal', VALID],
    ['qal with enabled:false', 'qal', QAL_FALSE],
    ['qal with no enabled key', 'qal', QAL_NO_ENABLED],
    ['qal with enabled:"true" (a string)', 'qal', QAL_STR_ENABLED],
    ['missing config file', 'reviewer', NOFILE],
    ['missing config file + qal', 'qal', NOFILE],
    ['malformed JSON', 'reviewer', MALFORMED],
    ['unknown engine', 'reviewer', BADENGINE],
    ['empty model', 'reviewer', EMPTYMODEL],
    ['role missing from the file', 'reviewer', MISSINGROLE],
    ['unknown role argument', 'bogus', VALID],
    ['number model', 'reviewer', NUMMODEL],
    ['bool model', 'reviewer', BOOLMODEL],
    ['object model', 'reviewer', OBJMODEL],
    ['array model', 'reviewer', ARRMODEL],
    ['non-string engine', 'reviewer', NUMENGINE],
    ['non-string effort', 'reviewer', NUMEFFORT],
    ['missing effort', 'reviewer', NOEFFORT],
    ['empty effort', 'reviewer', EMPTYEFFORT],
    ['a role key differing only in case', 'reviewer', CASEROLE],
    ['a field key differing only in case', 'reviewer', CASEFIELD],
    ['a single-element array root', 'reviewer', ARRAYROOT],
    ['qal with "Enabled" (capital E)', 'qal', QAL_CASE_ENABLED],
  ];
  const shape = (json) => (json === null ? 'null' : JSON.stringify(json));
  for (const [label, role, file] of MATRIX) {
    const ps = resolveRole(role, file);
    const sh = resolveRoleSh(role, file);
    check(`sh resolver matches the ps resolver on: ${label}`,
      ps.status === sh.status && shape(ps.json) === shape(sh.json),
      `ps exit ${ps.status} ${shape(ps.json)} vs sh exit ${sh.status} ${shape(sh.json)}`);
  }
  {
    // THE FLIP, restated on this channel: a missing config must fall back to claude, never to a
    // paid external engine.
    const r = resolveRoleSh('reviewer', NOFILE);
    check('sh: missing config file -> factory fallback claude/opus/high, exit 0 (never codex)',
      okSnap(r, 'claude', 'opus', 'high'), r.json ? `${r.json.engine}/${r.json.model}/${r.json.effort}` : `exit ${r.status}`);
  }
  {
    const r = resolveRoleSh('qal', QAL_STR_ENABLED);
    check('sh: qal enabled:"true" (a string) -> enabled=false (no coercion, fail-closed)',
      r.status === 0 && r.json && r.json.enabled === false, shape(r.json));
  }
  {
    // The plain-text form is the other half of the printed contract, and it is what a human reads.
    const r = spawnSync(BASH, [SH_RESOLVER, '--role', 'reviewer', '--roles-path', VALID], { encoding: 'utf8' });
    check('sh: the plain (non-JSON) form prints "<engine> <model> <effort>"',
      r.status === 0 && (r.stdout || '').trim() === 'codex atom-9 low', JSON.stringify((r.stdout || '').trim()));
  }
  {
    // --roles-path is required, with no payload-relative default - the sh mirror of the mandatory
    // -RolesPath above.
    const r = resolveRoleSh('reviewer', null);
    check('sh: omitting --roles-path does NOT silently resolve (it is required)',
      r.status === 2 && r.json === null, `exit ${r.status}`);
  }

  // The audit table, held to the SAME parity rule: every --class fixture is replayed through both
  // channels and the exit code AND the snapshot must agree. Two channels of one contract are only
  // worth having if they answer identically - including when they refuse.
  const CLASS_MATRIX = [
    ['a codex row (plan)', 'reviewer', VALID, 'plan'],
    ['a codex row (code)', 'reviewer', VALID, 'code'],
    ['a claude row with passes 0 (docs)', 'reviewer', VALID, 'docs'],
    ['--class on a role that is not reviewer', 'qa', VALID, 'docs'],
    ['an unknown class', 'reviewer', VALID, 'plans'],
    ['an EMPTY class value', 'reviewer', VALID, ''],
    ['a roles.json with no review block', 'reviewer', NOTABLE, 'docs'],
    ['a row whose passes is the string "1"', 'reviewer', ROWSTRPASSES, 'docs'],
    ['a class key differing only in case', 'reviewer', ROWCASE, 'docs'],
    ['missing config file + --class plan', 'reviewer', NOFILE, 'plan'],
    ['missing config file + --class docs', 'reviewer', NOFILE, 'docs'],
  ];
  for (const [label, role, file, klass] of CLASS_MATRIX) {
    const ps = resolveRole(role, file, klass);
    const sh = resolveRoleSh(role, file, klass);
    check(`sh resolver matches the ps resolver on: ${label}`,
      ps.status === sh.status && shape(ps.json) === shape(sh.json),
      `ps exit ${ps.status} ${shape(ps.json)} vs sh exit ${sh.status} ${shape(sh.json)}`);
  }
  {
    const r = spawnSync(BASH, [SH_RESOLVER, '--role', 'reviewer', '--class', 'code', '--roles-path', VALID], { encoding: 'utf8' });
    check('sh: the plain form with --class prints FOUR tokens "<engine> <model> <effort> <passes>"',
      r.status === 0 && (r.stdout || '').trim() === 'codex atom-9 low 1', JSON.stringify((r.stdout || '').trim()));
  }
  {
    // The compatibility claim, restated absolutely on this channel: without --class, the same bytes
    // as before the table existed.
    const j = spawnSync(BASH, [SH_RESOLVER, '--role', 'reviewer', '--roles-path', VALID, '--as-json'], { encoding: 'utf8' });
    check('sh: WITHOUT --class the JSON snapshot is byte-identical to the pre-table contract',
      j.status === 0 && (j.stdout || '').trim() === '{"role":"reviewer","engine":"codex","model":"atom-9","effort":"low"}',
      JSON.stringify((j.stdout || '').trim()));
  }
  {
    const r = resolveRoleSh('reviewer', NOTABLE, 'docs');
    check('sh: a roles.json with no review block -> exit 2 naming /pnp:update',
      r.status === 2 && /predates the audit table/.test(r.stderr || ''), (r.stderr || '').trim().slice(0, 120));
  }
}

// ---------------------------------------------------------------------------
// SECTION 6b - /pnp:roles at its real entrypoint, on throwaway fixtures
// ---------------------------------------------------------------------------
// Every case here RUNS scripts/setup/aiwf-roles.mjs as a child process against a fixture built for
// it, and asserts the exit code AND what is on disk afterwards. The refusals matter more than the
// successes: the whole contract of this command is that a run it will not finish writes NOTHING, so
// each refusal is paired with a "and the config is untouched" assertion. A refusal that quietly
// half-applied would otherwise look identical to one that did not.
const ROLES_CLI = path.join(PLUGIN_ROOT, 'scripts', 'setup', 'aiwf-roles.mjs');

function runRoles(root, args, env) {
  const r = spawnSync(process.execPath, [
    ROLES_CLI, ...args, '--project-root', root, '--plugin-root', PLUGIN_ROOT, '--no-selfcheck',
  ], { encoding: 'utf8', env: { ...process.env, ...(env || {}) } });
  return { status: r.status, stdout: r.stdout || '', stderr: r.stderr || '' };
}

/** Re-records the bookkeeping from the files that are really there, at the fixture plugin version. */
function restampFixture(root, pluginVersion) {
  const p = path.join(root, '.claude', 'aiwf-native', 'aiwf.config.json');
  const c = readJson(p);
  const regions = {};
  for (const key of Object.keys(c._aiwf.managedRegions)) {
    if (managedArtifactPresent(root, key)) regions[key] = pluginVersion;
  }
  c._aiwf.managedRegions = regions;
  fs.writeFileSync(p, JSON.stringify(c, null, 2) + '\n');
}

function sectionRolesCommand(tmpRoot, pluginVersion) {
  section('/pnp:roles - the audit table engine: two phases, refusals that write nothing, crash recovery');
  let seq = 0;
  // Each case gets its OWN fixture: a command that refuses must be shown to leave the project as it
  // was, and a shared fixture would carry the previous case's writes into that judgement.
  const fixture = (mutate) => {
    const root = path.join(tmpRoot, `roles-fx-${seq += 1}`);
    fs.mkdirSync(root, { recursive: true });
    writeFixture(root, pluginVersion);
    if (mutate) mutate(root);
    restampFixture(root, pluginVersion);
    return root;
  };
  // The Reviewer moved to Codex: no reviewer agent file, no record of one. This is the installation
  // a claude-hosted ROW has to work on - and the one where the created file's model is the top tier
  // rather than the Reviewer's own.
  const codexReviewer = (root) => {
    mutateJson(root, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => {
      c.roles.reviewer = { engine: 'codex', model: 'codex-atom-2', effort: 'high' };
    });
    mutateJson(root, ['.claude', 'aiwf-native', 'roles.json'], (j) => {
      j.reviewer = { engine: 'codex', model: 'codex-atom-2', effort: 'high' };
      for (const cls of REVIEW_CLASSES) j.review[cls] = { passes: j.review[cls].passes, engine: 'codex', model: 'codex-atom-2', effort: 'high' };
    });
    fs.rmSync(path.join(root, '.claude', 'agents', 'reviewer.md'));
  };
  const cfgOf = (root) => readJson(path.join(root, '.claude', 'aiwf-native', 'aiwf.config.json'));
  const rowOf = (root, cls) => (cfgOf(root).review || {})[cls];
  const agent = (root) => path.join(root, '.claude', 'agents', 'reviewer.md');
  const front = (root, field) => {
    const src = readText(agent(root));
    const m = src === null ? null : new RegExp('^' + field + ':\\s*(\\S+)\\s*$', 'm').exec(src);
    return m ? m[1] : null;
  };

  // --- --show ---------------------------------------------------------------
  // `--show` prints ONE header and then FOUR labelled blocks, because its rows are four different
  // kinds of thing and an empty cell means something different in each: a role has no pass count, the
  // fact-check gate has no setting at all, and R1 has no auditor by definition. So the assertions
  // below pin the SHAPE - header first, the four labels in order, every data line under the label it
  // belongs to - and they are written as pure functions of stdout, so the control at the end of this
  // group can run the very same assertion against a sabotaged copy of the renderer.
  const SHOW_BLOCKS = [
    '-- roles (who does the work) --',
    '-- review classes (what gets audited, how many passes) --',
    '-- always-on gate --',
    '-- routes --',
  ];
  /** A data line's cells. The column separator is two-or-more spaces; a label's own spaces are single. */
  const showCells = (line) => line.split(/\s{2,}/);
  /** stdout -> { header, blocks:[{label,rows}], orphan } - `orphan` is a data line under no label. */
  const parseShow = (stdout) => {
    const lines = String(stdout).split(/\r?\n/).map((l) => l.replace(/\s+$/, ''));
    while (lines.length && lines[lines.length - 1] === '') lines.pop();
    const out = { header: lines[0] || '', blocks: [], orphan: null };
    for (const line of lines.slice(1)) {
      if (line === '') continue;
      if (/^-- .+ --$/.test(line)) { out.blocks.push({ label: line, rows: [] }); continue; }
      if (out.blocks.length === 0) { if (out.orphan === null) out.orphan = line; continue; }
      out.blocks[out.blocks.length - 1].rows.push(line);
    }
    return out;
  };
  const showRow = (parsed, block, label) => (
    (parsed.blocks.find((b) => b.label === block) || { rows: [] }).rows.find((l) => showCells(l)[0] === label) || ''
  );
  /** Every way the four-block shape can be wrong, reported as findings rather than one boolean. */
  const showShapeFindings = (stdout, cap) => {
    const t = parseShow(stdout);
    const f = [];
    if (!/^role\/class\s+host\s+model\s+effort\s+passes\s+notes$/.test(t.header)) f.push(`the first line is not the header: ${JSON.stringify(t.header)}`);
    if (t.orphan !== null) f.push(`a data line sits under no block label: ${JSON.stringify(t.orphan)}`);
    const seen = t.blocks.map((b) => b.label);
    if (seen.join(' | ') !== SHOW_BLOCKS.join(' | ')) f.push(`block labels are ${JSON.stringify(seen)}`);
    const want = [
      [SHOW_BLOCKS[0], ['writer', 'reviewer', 'qa', 'qal']],
      [SHOW_BLOCKS[1], ['plan', 'code (R2/R3)', 'docs (R2)']],
      [SHOW_BLOCKS[2], ['fact-check']],
      [SHOW_BLOCKS[3], ['R1']],
    ];
    for (const [label, expected] of want) {
      const got = ((t.blocks.find((b) => b.label === label) || { rows: [] }).rows).map((l) => showCells(l)[0]);
      if (got.join(',') !== expected.join(',')) f.push(`${label} holds ${JSON.stringify(got)}, wanted ${JSON.stringify(expected)}`);
    }
    if (showCells(showRow(t, SHOW_BLOCKS[1], 'plan'))[4] !== '2') f.push('the plan row does not show its 2 passes');
    if (!showRow(t, SHOW_BLOCKS[1], 'code (R2/R3)').includes(`correction rounds cap ${cap}`)) f.push("the code row does not carry the project's correction-round cap");
    return f;
  };
  /**
   * The two rows nothing configures, pinned on their own. The live defect: a second consumer's
   * session re-rendered this table with seven rows - `fact-check` and `R1` silently absent. No config
   * file points at either of them, so nothing derived from configuration can cover them: they are
   * pinned by hand or not at all.
   */
  const nonConfigurableRowFindings = (stdout) => {
    const t = parseShow(stdout);
    const rows = t.blocks.reduce((acc, b) => acc.concat(b.rows), []);
    const f = [];
    const gate = rows.find((l) => showCells(l)[0] === 'fact-check');
    const r1 = rows.find((l) => showCells(l)[0] === 'R1');
    if (!gate) f.push('the fact-check row is absent');
    else if (showCells(gate)[4] !== 'always' || showCells(gate)[5] !== 'not configurable') f.push(`the fact-check row lost its cells: ${JSON.stringify(gate)}`);
    if (!r1) f.push('the R1 row is absent');
    else if (showCells(r1)[4] !== '0' || showCells(r1)[5] !== 'no auditor') f.push(`the R1 row lost its cells: ${JSON.stringify(r1)}`);
    return f;
  };

  {
    const root = fixture();
    const r = runRoles(root, ['--show']);
    const f = showShapeFindings(r.stdout, cfgOf(root).loop.correctionRoundsCap);
    check('--show prints the header first, then the four labelled blocks with every row under its own kind, exit 0',
      r.status === 0 && f.length === 0,
      r.status === 0 ? (f.length ? f.join('; ') : `${SHOW_BLOCKS.length} blocks, 9 rows, header first`) : `exit ${r.status}: ${r.stderr.trim().slice(0, 120)}`);
  }
  {
    // The live defect this exists against: seven rows came back where nine went out. Both rows below
    // are structural, so they are pinned by name AND by the cells that say they take no setting.
    const root = fixture();
    const r = runRoles(root, ['--show']);
    const f = nonConfigurableRowFindings(r.stdout);
    check('--show always carries BOTH non-configurable rows: fact-check (always / not configurable) and R1 (0 / no auditor)',
      r.status === 0 && f.length === 0, f.length ? f.join('; ') : 'both present, each with its own cells');
  }
  {
    // The two markers that make the table readable, each on the configuration that produces it - and
    // each read out of the block it belongs to rather than out of the whole stdout.
    const root = fixture(); // the fixture Reviewer is claude/opus - below the top tier
    const r = runRoles(root, ['--show']);
    const t = parseShow(r.stdout);
    const reviewer = showRow(t, SHOW_BLOCKS[0], 'reviewer');
    const plan = showRow(t, SHOW_BLOCKS[1], 'plan');
    check('--show marks a Claude auditor below the top tier (roles block), and says a Claude row shares the reviewer agent\'s effort (review-classes block)',
      r.status === 0 && showCells(reviewer)[1] === 'claude' && showCells(reviewer)[2] === 'opus (below the top tier)'
      && showCells(plan)[3] === "high (the Reviewer's - Claude rows share the agent file)",
      `${reviewer} | ${plan}`);
  }
  {
    // QA is deliberately NOT marked: it compares artifacts against acceptance criteria, it does not
    // audit decisions, so a mid-tier QA is an ordinary choice and not a finding. It is also a ROLE,
    // so it is read from the roles block - a qa row among the review classes would be a finding too.
    const root = fixture((r) => mutateJson(r, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => {
      c.roles.qa = { engine: 'claude', model: 'sonnet', effort: 'medium' };
    }));
    const r = runRoles(root, ['--show']);
    const qaLine = showRow(parseShow(r.stdout), SHOW_BLOCKS[0], 'qa');
    check('--show does NOT mark a mid-tier claude QA (the top-tier rule is about auditing, not QA)',
      r.status === 0 && showCells(qaLine)[2] === 'sonnet' && !qaLine.includes('below the top tier'), qaLine);
  }
  {
    // CONTROL for the non-configurable-rows assertion above, in TWO LEGS - because "some finding
    // appeared" is not evidence that the sabotage is what produced it. `nonConfigurableRowFindings('')`
    // also returns findings, so a relocated copy that printed nothing at all, or died before reaching
    // the table, would satisfy a one-leg control while proving only that the MOVE broke something.
    //   (a) the RELOCATED PRISTINE copy - same directory, same re-pointed imports, nothing else
    //       touched - must return ZERO findings. That is what makes the relocation sound and shows
    //       the assertion passing when it should.
    //   (b) the same copy with ONLY the fact-check row removed must fail with EXACTLY
    //       "the fact-check row is absent", while R1 and the rest of the shape stay intact - so the
    //       finding names the row that was removed rather than any collapse of the output.
    // The mechanism is the closest one this file already uses: SECTION 3c's config-schema control,
    // which strips the assertions out of a COPY of a real entrypoint and requires the check to stop
    // passing (a copy of the validator that returns no errors stops rejecting a bad config). This
    // section has no sabotage machinery of its own - its fixtures mutate the PROJECT, while a dropped
    // row lives in the PAYLOAD. The copy sits outside scripts/setup, so its relative imports are
    // re-pointed at the real files by absolute file URL; and the edit is asserted to have CHANGED the
    // source, because a sabotage that replaced nothing would leave a pristine copy and quietly prove
    // the opposite of what it claims.
    const root = fixture();
    const cap = cfgOf(root).loop.correctionRoundsCap;
    const dir = path.join(tmpRoot, 'roles-show-control');
    fs.mkdirSync(dir, { recursive: true });
    const relocated = String(readText(ROLES_CLI)).replace(
      /from '(\.\.?\/[^']+)'/g,
      (_m, spec) => `from '${pathToFileURL(path.resolve(path.dirname(ROLES_CLI), spec)).href}'`,
    );
    const sabotaged = relocated.replace(/const gateRows = \[\{[^\n]*\}\];/, 'const gateRows = [];');
    const runCopy = (name, source) => {
      const file = path.join(dir, name);
      fs.writeFileSync(file, source);
      return spawnSync(process.execPath, [
        file, '--show', '--project-root', root, '--plugin-root', PLUGIN_ROOT, '--no-selfcheck',
      ], { encoding: 'utf8' });
    };

    const clean = runCopy('aiwf-roles-relocated.mjs', relocated);
    const cleanFindings = nonConfigurableRowFindings(clean.stdout || '');
    check('CONTROL (a): the RELOCATED PRISTINE renderer still satisfies the non-configurable-rows assertion, so leg (b) measures the sabotage and not the move',
      clean.status === 0 && cleanFindings.length === 0,
      clean.status === 0
        ? (cleanFindings.length ? `the relocation itself broke the output: ${cleanFindings.join('; ')}` : 'clean before any sabotage - 0 findings')
        : `the relocated copy exited ${clean.status}: ${(clean.stderr || '').trim().slice(0, 120)}`);

    const broken = runCopy('aiwf-roles-no-fact-check.mjs', sabotaged);
    const brokenFindings = nonConfigurableRowFindings(broken.stdout || '').join('; ');
    const brokenShape = showShapeFindings(broken.stdout || '', cap);
    const shapeNamesOnlyTheGate = brokenShape.length === 1
      && brokenShape[0].includes('fact-check') && !brokenShape.join(' ').includes('R1');
    check('sabotage detected [show-non-configurable-rows]: the fact-check row removed from showLines()',
      sabotaged !== relocated && broken.status === 0
      && brokenFindings === 'the fact-check row is absent' && shapeNamesOnlyTheGate,
      sabotaged === relocated ? 'the sabotage replaced nothing - the control proves nothing'
        : (brokenFindings === 'the fact-check row is absent' && shapeNamesOnlyTheGate
          ? `FAIL as required: "${brokenFindings}", and the shape reports only ${JSON.stringify(brokenShape[0])} - R1 untouched`
          : `NOT the expected failure: exit ${broken.status}, findings [${brokenFindings || 'none'}], shape [${brokenShape.join('; ') || 'none'}]`));
  }

  // --- refusals, each proven to have written nothing -------------------------
  {
    const root = fixture();
    const before = readText(path.join(root, '.claude', 'aiwf-native', 'aiwf.config.json'));
    const r = runRoles(root, ['--set', 'docs.passes=9']);
    check('--set docs.passes=9 -> exit 1 (the schema enum refuses), and the config is untouched',
      r.status === 1 && readText(path.join(root, '.claude', 'aiwf-native', 'aiwf.config.json')) === before,
      `exit ${r.status}: ${r.stderr.trim().split('\n')[0]}`);
  }
  {
    const root = fixture();
    const r = runRoles(root, ['--set', 'docs.passes=x']);
    check('--set docs.passes=x -> exit 2 (an unparseable value is usage, not a refusal)',
      r.status === 2, `exit ${r.status}: ${r.stderr.trim().split('\n')[0]}`);
  }
  {
    const root = fixture();
    const r = runRoles(root, ['--set', 'qal.enabled=maybe']);
    check('--set qal.enabled=maybe -> exit 2 (a boolean is exactly true or false)', r.status === 2,
      `exit ${r.status}: ${r.stderr.trim().split('\n')[0]}`);
  }
  {
    const root = fixture();
    const r = runRoles(root, ['--set', 'writer.engine=codex']);
    check('--set writer.engine=... -> exit 2 (the Writer is a Claude subagent and has no engine field)',
      r.status === 2, `exit ${r.status}: ${r.stderr.trim().split('\n')[0]}`);
  }
  {
    // A Claude row shares the ONE rendered reviewer agent, whose effort is roles.reviewer.effort -
    // the Agent tool has no per-invocation effort - so a per-row effort would be a setting nothing
    // reads. The fixture Reviewer is claude, so an inherited row is a Claude row.
    const root = fixture();
    const r = runRoles(root, ['--set', 'docs.effort=medium']);
    check('--set docs.effort=... on a Claude row -> exit 1, naming why the value would be read by nobody',
      r.status === 1 && /Claude rows share the agent file/.test(r.stderr),
      `exit ${r.status}: ${r.stderr.trim().split('\n')[0]}`);
  }
  {
    const root = fixture(codexReviewer);
    const r = runRoles(root, ['--set', 'docs.engine=codex']);
    check('--set docs.engine=codex with no model, Reviewer codex -> the Reviewer\'s host is copied whole, exit 0',
      r.status === 0 && JSON.stringify(rowOf(root, 'docs')) === JSON.stringify({ passes: 1, engine: 'codex', model: 'codex-atom-2', effort: 'high' }),
      `exit ${r.status}: ${JSON.stringify(rowOf(root, 'docs'))}`);
    // A row's effort is ANY non-empty string, exactly like roles.*.effort: THE ENGINE owns the
    // vocabulary, and an effort it does not know is rejected visibly by IT at call time. What is
    // still refused is the EMPTY value, and it is refused twice over - by the CLI as a usage error
    // (a missing value is a typing mistake, not a setting) and, for every other writer of the
    // config, by the schema's minLength on the same field.
    const before = readText(path.join(root, '.claude', 'aiwf-native', 'aiwf.config.json'));
    const empty = runRoles(root, ['--set', 'docs.effort=']);
    check('--set docs.effort= (empty) on a CODEX row -> exit 2 (a value is missing), and nothing is written',
      empty.status === 2 && /effort cannot be empty/.test(empty.stderr)
      && readText(path.join(root, '.claude', 'aiwf-native', 'aiwf.config.json')) === before,
      `exit ${empty.status}: ${empty.stderr.trim().split('\n').filter(Boolean).pop()}`);
    const probe = path.join(tmpRoot, 'roles-empty-row-effort.json');
    const withEmpty = cfgOf(root);
    withEmpty.review.docs = { passes: 1, engine: 'codex', model: 'codex-atom-2', effort: '' };
    fs.writeFileSync(probe, JSON.stringify(withEmpty, null, 2) + '\n');
    const schemaSays = spawnSync(process.execPath, [
      VALIDATOR, probe, '--schema', path.join(PLUGIN_ROOT, 'schema', 'aiwf.config.schema.json'),
    ], { encoding: 'utf8' });
    check('...and the SCHEMA refuses an empty row effort on its own (minLength), whoever wrote the config',
      schemaSays.status === 1 && /\/review\/docs\/effort: must not be empty/.test(`${schemaSays.stdout || ''}${schemaSays.stderr || ''}`),
      `validator exit ${schemaSays.status}: ${String(schemaSays.stderr || '').trim().split('\n').filter(Boolean).pop()}`);
    const ok = runRoles(root, ['--set', 'docs.effort=xhigh']);
    check('--set docs.effort=xhigh on a CODEX row -> exit 0: an effort outside the old low|medium|high list is accepted, because the engine owns that list',
      ok.status === 0 && rowOf(root, 'docs').effort === 'xhigh', `exit ${ok.status}: ${JSON.stringify(rowOf(root, 'docs'))}`);
  }
  {
    // The same freedom where it was actually paid for: `--set <row>.engine=codex` copies a codex
    // Reviewer's host WHOLE, effort included, so a Reviewer measured at an effort no closed list
    // anticipated is writable into a row instead of making the copy fail schema validation.
    const root = fixture(codexReviewer);
    const raised = runRoles(root, ['--set', 'reviewer.effort=xhigh']);
    const copied = runRoles(root, ['--set', 'docs.engine=codex']);
    check('a codex Reviewer at effort "xhigh" is copied whole into a row: both runs exit 0 and the row carries that effort',
      raised.status === 0 && copied.status === 0
      && JSON.stringify(rowOf(root, 'docs')) === JSON.stringify({ passes: 1, engine: 'codex', model: 'codex-atom-2', effort: 'xhigh' }),
      `reviewer exit ${raised.status}, row exit ${copied.status}: ${JSON.stringify(rowOf(root, 'docs'))}`);
  }
  {
    // ORDER INDEPENDENCE. A row's codex default reads roles.reviewer, so with first-seen ordering
    // these two command lines - the same three assignments, typed the other way round - gave
    // different answers: one refused, one succeeded. Both must now end identically.
    const args = [
      ['--set', 'docs.engine=codex', '--set', 'reviewer.engine=codex', '--set', 'reviewer.model=codex-atom-2'],
      ['--set', 'reviewer.engine=codex', '--set', 'reviewer.model=codex-atom-2', '--set', 'docs.engine=codex'],
    ];
    const results = args.map((a) => {
      const root = fixture();
      const r = runRoles(root, [...a, '--confirm-remove-stale']);
      return { status: r.status, stderr: r.stderr, review: JSON.stringify(cfgOf(root).review), reviewer: JSON.stringify(cfgOf(root).roles.reviewer) };
    });
    check('the SAME --set assignments in either argument order both succeed (row defaults read the Reviewer this run ends with)',
      results[0].status === 0 && results[1].status === 0,
      results.map((r, i) => `order ${i + 1}: exit ${r.status}${r.status === 0 ? '' : ' - ' + r.stderr.trim().split('\n').filter(Boolean).pop()}`).join(' | '));
    check('...and they produce the IDENTICAL config (the table and the Reviewer alike)',
      results[0].review === results[1].review && results[0].reviewer === results[1].reviewer,
      `${results[0].review} vs ${results[1].review}`);
  }
  {
    const root = fixture(); // Reviewer is claude here, so there is no codex host to copy
    const before = readText(path.join(root, '.claude', 'aiwf-native', 'aiwf.config.json'));
    const r = runRoles(root, ['--set', 'docs.engine=codex']);
    check('--set docs.engine=codex with no model and no codex Reviewer -> exit 1 naming the model flag, nothing written',
      r.status === 1 && /codex needs a model id/.test(r.stderr)
      && readText(path.join(root, '.claude', 'aiwf-native', 'aiwf.config.json')) === before,
      `exit ${r.status}: ${r.stderr.trim().split('\n')[0]}`);
  }
  {
    // TWO assignments where only the SECOND is bad. Phase 1 decides everything before phase 2 writes
    // anything, so neither is applied - this is the assertion that phase 1 is real.
    const root = fixture();
    const r = runRoles(root, ['--set', 'plan.passes=1', '--set', 'docs.passes=9']);
    check('a phase-1 refusal on the SECOND --set applies NEITHER (two phases, not two writes)',
      r.status === 1 && cfgOf(root).review.plan.passes === 2 && cfgOf(root).review.docs.passes === 1,
      `exit ${r.status}: plan=${cfgOf(root).review.plan.passes} docs=${cfgOf(root).review.docs.passes}`);
  }

  // --- the round trip: codex Reviewer -> a claude docs row -> back -----------
  {
    const root = fixture(codexReviewer);
    const created = runRoles(root, ['--set', 'docs.engine=claude']);
    check('--set docs.engine=claude on a codex-Reviewer install CREATES the reviewer agent at the TOP TIER',
      created.status === 0 && fs.existsSync(agent(root)) && front(root, 'model') === 'fable'
      && JSON.stringify(rowOf(root, 'docs')) === JSON.stringify({ passes: 1, engine: 'claude', model: 'fable' }),
      created.status === 0 ? `model: ${front(root, 'model')} effort: ${front(root, 'effort')} row: ${JSON.stringify(rowOf(root, 'docs'))}`
        : `exit ${created.status}: ${created.stderr.trim().split('\n')[0]}`);
    check('...and its effort is the Reviewer\'s, because the Agent tool has no per-invocation effort',
      front(root, 'effort') === cfgOf(root).roles.reviewer.effort, `frontmatter=${front(root, 'effort')}`);
    check('...and the rendered roles.json carries the new docs row',
      JSON.stringify((readJson(path.join(root, '.claude', 'aiwf-native', 'roles.json')).review || {}).docs)
        === JSON.stringify({ passes: 1, engine: 'claude', model: 'fable', effort: cfgOf(root).roles.reviewer.effort }),
      JSON.stringify((readJson(path.join(root, '.claude', 'aiwf-native', 'roles.json')).review || {}).docs));
    check('...and the project layer is clean afterwards (every assertion, not just the ones I changed)',
      projectLayerFindings(root, PLUGIN_ROOT, { selfAuthored: true }).filter((f) => !f.note && !f.ok).length === 0,
      projectLayerFindings(root, PLUGIN_ROOT, { selfAuthored: true }).filter((f) => !f.note && !f.ok).map((f) => f.id).join(', ') || 'clean');

    // Now the row goes back, which makes the RECORDED agent file STALE. Deleting it is destructive,
    // so it needs the operator's flag - and without it the run refuses and the file is still there.
    const refused = runRoles(root, ['--reset', 'docs']);
    check('--reset docs without --confirm-remove-stale -> exit 1, and the now-stale agent file is STILL there',
      refused.status === 1 && /STALE render/.test(refused.stderr) && fs.existsSync(agent(root)),
      `exit ${refused.status}: ${refused.stderr.trim().split('\n')[0]}`);
    check('...and the refusal wrote nothing: the docs row is still the Claude one',
      JSON.stringify(rowOf(root, 'docs')) === JSON.stringify({ passes: 1, engine: 'claude', model: 'fable' }),
      JSON.stringify(rowOf(root, 'docs')));

    const done = runRoles(root, ['--reset', 'docs', '--confirm-remove-stale']);
    check('--reset docs --confirm-remove-stale -> exit 0, the row collapses to {passes} and the stale file is gone',
      done.status === 0 && JSON.stringify(rowOf(root, 'docs')) === JSON.stringify({ passes: 1 })
      && !fs.existsSync(agent(root))
      && !Object.prototype.hasOwnProperty.call(cfgOf(root)._aiwf.managedRegions, '.claude/agents/reviewer.md'),
      done.status === 0 ? JSON.stringify(rowOf(root, 'docs')) : `exit ${done.status}: ${done.stderr.trim().split('\n')[0]}`);
    check('...and the project layer is clean after the round trip',
      projectLayerFindings(root, PLUGIN_ROOT, { selfAuthored: true }).filter((f) => !f.note && !f.ok).length === 0,
      projectLayerFindings(root, PLUGIN_ROOT, { selfAuthored: true }).filter((f) => !f.note && !f.ok).map((f) => f.id).join(', ') || 'clean');
  }

  // --- exact model ids (0.2.11): pinned in the agent file, never ranked, never foreign on a row -----
  // A claude-hosted Reviewer or QA takes an exact id (the dispatch omits `model`, the frontmatter pin
  // runs); a Claude ROW shares the one reviewer agent file, so it takes a tier alias or exactly that
  // file's pin. Each case below is the production CLI on its own fixture.
  const showModelCell = (root, block, label) => showCells(showRow(parseShow(runRoles(root, ['--show']).stdout), block, label))[2];
  const qaFront = (root) => {
    const src = readText(path.join(root, '.claude', 'agents', 'qa.md'));
    const m = src === null ? null : /^model:\s*(\S+)\s*$/m.exec(src);
    return m ? m[1] : null;
  };
  const layerRed = (root) => projectLayerFindings(root, PLUGIN_ROOT, { selfAuthored: true }).filter((f) => !f.note && !f.ok).map((f) => f.id);
  {
    const root = fixture();
    const r = runRoles(root, ['--set', 'reviewer.model=claude-opus-5-5']);
    check('--set reviewer.model=claude-opus-5-5 on a Claude Reviewer -> exit 0, and the rendered reviewer.md carries `model: claude-opus-5-5`',
      r.status === 0 && front(root, 'model') === 'claude-opus-5-5' && cfgOf(root).roles.reviewer.model === 'claude-opus-5-5',
      r.status === 0 ? `frontmatter model: ${front(root, 'model')}` : `exit ${r.status}: ${r.stderr.trim().split('\n').filter(Boolean).pop()}`);
    check('--show marks an exact-id Claude auditor `(exact id - tier not ranked)` - on the Reviewer AND on a row that inherits it - never `(below the top tier)`',
      showModelCell(root, SHOW_BLOCKS[0], 'reviewer') === 'claude-opus-5-5 (exact id - tier not ranked)'
      && showModelCell(root, SHOW_BLOCKS[1], 'plan') === 'claude-opus-5-5 (exact id - tier not ranked)',
      `reviewer: ${showModelCell(root, SHOW_BLOCKS[0], 'reviewer')} | plan: ${showModelCell(root, SHOW_BLOCKS[1], 'plan')}`);
    check('...and the project layer is clean with the exact id in place (config, roles.json, frontmatter agree)',
      layerRed(root).length === 0, layerRed(root).join(', ') || 'clean');

    // A Claude row on a FOREIGN exact id: refused before anything is written.
    const before = readText(path.join(root, '.claude', 'aiwf-native', 'aiwf.config.json'));
    const foreign = runRoles(root, ['--set', 'docs.engine=claude', '--set', 'docs.model=claude-sonnet-5']);
    check('--set docs.model=claude-sonnet-5 next to a claude-opus-5-5 Reviewer -> exit 1 (the one agent file carries another pin), config untouched',
      foreign.status === 1 && /review\.docs is a Claude row on the exact id "claude-sonnet-5"/.test(foreign.stderr)
      && readText(path.join(root, '.claude', 'aiwf-native', 'aiwf.config.json')) === before,
      `exit ${foreign.status}: ${foreign.stderr.trim().split('\n').filter(Boolean).pop()}`);
    // The two legal Claude rows next to an exact-id Reviewer: exactly its id, and any tier alias.
    const same = runRoles(root, ['--set', 'docs.engine=claude', '--set', 'docs.model=claude-opus-5-5']);
    const alias = runRoles(root, ['--set', 'code.engine=claude', '--set', 'code.model=sonnet']);
    check('...while a Claude row on exactly the Reviewer\'s id, and one on a tier alias, are both written (exit 0 twice)',
      same.status === 0 && alias.status === 0
      && JSON.stringify(rowOf(root, 'docs')) === JSON.stringify({ passes: 1, engine: 'claude', model: 'claude-opus-5-5' })
      && JSON.stringify(rowOf(root, 'code')) === JSON.stringify({ passes: 1, engine: 'claude', model: 'sonnet' }),
      `docs exit ${same.status} ${JSON.stringify(rowOf(root, 'docs'))} | code exit ${alias.status} ${JSON.stringify(rowOf(root, 'code'))}`);
    check('...and an alias row keeps its own marker: `sonnet (below the top tier)`',
      showModelCell(root, SHOW_BLOCKS[1], 'code (R2/R3)') === 'sonnet (below the top tier)', showModelCell(root, SHOW_BLOCKS[1], 'code (R2/R3)'));
    // Moving the Reviewer away from the id a row carries would leave that row foreign: refused.
    const moved = runRoles(root, ['--set', 'reviewer.model=opus']);
    check('--set reviewer.model=opus while a Claude row carries the old exact id -> exit 1 (the row would become foreign), nothing written',
      moved.status === 1 && /review\.docs/.test(moved.stderr) && cfgOf(root).roles.reviewer.model === 'claude-opus-5-5',
      `exit ${moved.status}: ${moved.stderr.trim().split('\n').filter(Boolean).pop()}`);
  }
  {
    const root = fixture(); // qa is codex-hosted here: no qa.md yet
    const r = runRoles(root, ['--set', 'qa.engine=claude', '--set', 'qa.model=claude-opus-5-5']);
    check('--set qa.engine=claude qa.model=claude-opus-5-5 -> exit 0, and the rendered qa.md carries `model: claude-opus-5-5`',
      r.status === 0 && qaFront(root) === 'claude-opus-5-5',
      r.status === 0 ? `qa.md model: ${qaFront(root)}` : `exit ${r.status}: ${r.stderr.trim().split('\n').filter(Boolean).pop()}`);
    check('...QA stays unmarked on an exact id too (the marker is about auditing), and the project layer is clean',
      showModelCell(root, SHOW_BLOCKS[0], 'qa') === 'claude-opus-5-5' && layerRed(root).length === 0,
      `qa: ${showModelCell(root, SHOW_BLOCKS[0], 'qa')} | red: ${layerRed(root).join(', ') || 'none'}`);
  }
  {
    // The Codex-Reviewer arm: the file would be created on `fable`, so an exact id on a Claude row is
    // foreign even though nothing else names a pin. Refused, and the agent file is NOT created.
    const root = fixture(codexReviewer);
    const before = readText(path.join(root, '.claude', 'aiwf-native', 'aiwf.config.json'));
    const r = runRoles(root, ['--set', 'docs.engine=claude', '--set', 'docs.model=claude-opus-5-5']);
    check('Codex Reviewer: --set docs.engine=claude docs.model=claude-opus-5-5 -> exit 1 (the file would carry fable), no agent file, config untouched',
      r.status === 1 && /Reviewer is not Claude-hosted/.test(r.stderr) && !fs.existsSync(agent(root))
      && readText(path.join(root, '.claude', 'aiwf-native', 'aiwf.config.json')) === before,
      `exit ${r.status}: ${r.stderr.trim().split('\n').filter(Boolean).pop()}`);
  }

  // --- crash injection: the honest guarantee, exercised ----------------------
  // Phase 2 is plan-before-write, NOT a transaction. So the claim under test is not "it cannot be
  // interrupted" - it is "an interruption is VISIBLE and re-running the same command finishes it".
  // Both halves are asserted, because only the first one is what a journal would give.
  {
    const root = fixture(codexReviewer);
    const crashed = runRoles(root, ['--set', 'docs.engine=claude'], { PNP_ROLES_CRASH_AT: '.claude/agents/reviewer.md' });
    check('crash injection: killed right after the agent file is written -> exit 86, and the file IS there',
      crashed.status === 86 && fs.existsSync(agent(root)), `exit ${crashed.status}`);
    check('...and the config was NOT written, so the stamp is missing (agent files come first, the config last)',
      !Object.prototype.hasOwnProperty.call(cfgOf(root)._aiwf.managedRegions, '.claude/agents/reviewer.md')
      && rowOf(root, 'docs').engine === undefined,
      JSON.stringify(rowOf(root, 'docs')));
    const interrupted = projectLayerFindings(root, PLUGIN_ROOT, { selfAuthored: true }).filter((f) => !f.note && !f.ok);
    check('...and that half-written state is VISIBLE to the project-layer checks (never a silent pass)',
      interrupted.length > 0, interrupted.map((f) => f.id).join(', ') || 'nothing failed - the interruption is invisible');

    const again = runRoles(root, ['--set', 'docs.engine=claude']);
    check('re-running the SAME command finishes it: exit 0, no question asked',
      again.status === 0 && front(root, 'model') === 'fable'
      && cfgOf(root).review.docs.engine === 'claude',
      again.status === 0 ? 'exit 0' : `exit ${again.status}: ${again.stderr.trim().split('\n')[0]}`);
    const after = projectLayerFindings(root, PLUGIN_ROOT, { selfAuthored: true }).filter((f) => !f.note && !f.ok);
    check('...and the project layer is clean again',
      after.length === 0, after.map((f) => f.id).join(', ') || 'clean');
  }
  {
    // The same boundary one write later: killed after roles.json, before the config.
    const root = fixture(codexReviewer);
    const crashed = runRoles(root, ['--set', 'plan.passes=3'], { PNP_ROLES_CRASH_AT: '.claude/aiwf-native/roles.json' });
    check('crash injection at the roles.json boundary -> exit 86, roles.json ahead of its stamp',
      crashed.status === 86 && readJson(path.join(root, '.claude', 'aiwf-native', 'roles.json')).review.plan.passes === 3
      && cfgOf(root).review.plan.passes === 2, `exit ${crashed.status}`);
    const again = runRoles(root, ['--set', 'plan.passes=3']);
    check('...and the same command again ends at exit 0 with a clean project layer',
      again.status === 0 && cfgOf(root).review.plan.passes === 3
      && projectLayerFindings(root, PLUGIN_ROOT, { selfAuthored: true }).filter((f) => !f.note && !f.ok).length === 0,
      again.status === 0 ? 'exit 0' : `exit ${again.status}: ${again.stderr.trim().split('\n')[0]}`);
  }
  {
    // The REMOVE boundary. A stale agent file is deleted in the first stage, together with the agent
    // writes and BEFORE roles.json - so a kill here leaves the file gone while roles.json still
    // describes the old host. The recovery claim is the same one, and it is the one being tested:
    // re-running the identical command finishes it.
    const root = fixture();
    const crashed = runRoles(
      root,
      ['--set', 'reviewer.engine=codex', '--set', 'reviewer.model=codex-atom-2', '--confirm-remove-stale'],
      { PNP_ROLES_CRASH_AT: '.claude/agents/reviewer.md' },
    );
    check('crash injection right after a stale agent file is REMOVED -> exit 86, the file is gone',
      crashed.status === 86 && !fs.existsSync(agent(root)), `exit ${crashed.status}`);
    check('...and the removal came BEFORE roles.json, so roles.json still describes the old host',
      readJson(path.join(root, '.claude', 'aiwf-native', 'roles.json')).reviewer.engine === 'claude'
      && cfgOf(root).roles.reviewer.engine === 'claude',
      JSON.stringify(readJson(path.join(root, '.claude', 'aiwf-native', 'roles.json')).reviewer));
    const again = runRoles(root, ['--set', 'reviewer.engine=codex', '--set', 'reviewer.model=codex-atom-2', '--confirm-remove-stale']);
    const after = projectLayerFindings(root, PLUGIN_ROOT, { selfAuthored: true }).filter((f) => !f.note && !f.ok);
    check('...and the same command again ends at exit 0 with a clean project layer',
      again.status === 0 && cfgOf(root).roles.reviewer.engine === 'codex' && after.length === 0,
      again.status === 0 ? (after.map((f) => f.id).join(', ') || 'clean') : `exit ${again.status}: ${again.stderr.trim().split('\n')[0]}`);
  }
  {
    // The LAST boundary: killed after the config write, i.e. after everything. There is nothing left
    // to finish, so the re-run must be a clean no-op rather than a second attempt at anything.
    const root = fixture(codexReviewer);
    const crashed = runRoles(root, ['--set', 'code.passes=2'], { PNP_ROLES_CRASH_AT: '.claude/aiwf-native/aiwf.config.json' });
    check('crash injection right after the CONFIG write -> exit 86 with every artifact and its stamp already written',
      crashed.status === 86 && cfgOf(root).review.code.passes === 2
      && readJson(path.join(root, '.claude', 'aiwf-native', 'roles.json')).review.code.passes === 2, `exit ${crashed.status}`);
    const interrupted = projectLayerFindings(root, PLUGIN_ROOT, { selfAuthored: true }).filter((f) => !f.note && !f.ok);
    check('...and that state is already CLEAN (the config is last precisely so this boundary is complete)',
      interrupted.length === 0, interrupted.map((f) => f.id).join(', ') || 'clean');
    const again = runRoles(root, ['--set', 'code.passes=2']);
    check('...and the same command again is a no-op at exit 0',
      again.status === 0 && /no changes/.test(again.stdout) && cfgOf(root).review.code.passes === 2,
      again.status === 0 ? again.stdout.trim().split('\n').filter(Boolean).pop() : `exit ${again.status}: ${again.stderr.trim().split('\n')[0]}`);
  }
}

// ---------------------------------------------------------------------------
// PROJECT-LAYER CHECKS (returned as data, so the negative controls can re-run them)
// ---------------------------------------------------------------------------
// Each entry is { id, name, ok, detail, note }. `id` is a STABLE key that never embeds a configured
// value, so the negative controls can target a check without hardcoding fixture data. `note: true`
// means "this run could not exercise the branch" - it is neither a pass nor a failure, and a
// negative control may not target it. `observation: true` (always with `note: true`) is a fact
// OBSERVED about the project that asserts nothing - printed through observation(), never counted,
// and outside the negative controls by construction, because nothing in it can fail. The caller
// decides whether a failure is a failure (normal run) or the expected outcome (negative control).
//
// Whether git ignores the scratch directory, as one of four fixed texts. `git check-ignore -q`
// answers from EVERY ignore source (the global core.excludesFile, .git/info/exclude, .gitignore),
// which is why the positive text says "ignored by git" rather than naming .gitignore (the negative
// text names .gitignore as the place to add the entry). `gitArgs` precede the subcommand (the
// fixtures neutralise the machine's global excludes with them; the real observation passes none);
// `env`, when given, replaces the inherited environment of the spawn (the fixtures use it to keep
// the host's system and global git config out). A host with no git, a directory that is not a work
// tree, or a git that refuses (dubious ownership) is the "git gave no answer" text - never a
// failure. A git that hangs is cut off after the timeout and reads as "git gave no answer".
//
// Every synchronous git spawn of the drafts observations runs under this budget - the same value
// the bash probe uses (BASH_PROBE_TIMEOUT_MS). On a timeout spawnSync reports error.code ETIMEDOUT.
const GIT_SPAWN_TIMEOUT_MS = 15000;
// The GIT_* variables that redirect the repository or inject configuration, matched without regard
// to case - Windows environment names have none. The drafts fixtures strip every one of them from
// their spawn environment, so no host git input reaches the fixture.
const GIT_HOST_ENV_RE = /^GIT_(DIR|WORK_TREE|INDEX_FILE|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES|COMMON_DIR|CEILING_DIRECTORIES|NAMESPACE|DISCOVERY_ACROSS_FILESYSTEM|TEMPLATE_DIR|CONFIG_COUNT|CONFIG_PARAMETERS|CONFIG_KEY_\d+|CONFIG_VALUE_\d+|CONFIG_GLOBAL|CONFIG_SYSTEM|CONFIG_NOSYSTEM)$/i;
function scratchIgnored(projectRoot, scratchDir, gitArgs = [], env = undefined) {
  if (!fs.existsSync(path.join(projectRoot, scratchDir))) return 'not present - nothing to check';
  const r = spawnSync('git', [...gitArgs, 'check-ignore', '-q', scratchDir], { cwd: projectRoot, encoding: 'utf8', env, timeout: GIT_SPAWN_TIMEOUT_MS });
  if (!r.error && r.status === 0) return 'ignored by git';
  if (!r.error && r.status === 1) return `NOT ignored by git - add ${scratchDir}/ to .gitignore`;
  return 'git gave no answer (not a work tree, git not found, or git refused)';
}

// Lexical prefix test, no git and no file system: is plansDir the scratch directory or under it?
// "." and ".." segments are folded; on a project whose `os` is windows (windowsPaths) backslashes
// are separators and case is folded, as that file system and git's ignore matching fold them
// there; on linux and macos the paths are compared as written (a volume's case rule is not in
// the config, and a lexical test does not guess it). The same test lives in
// scripts/setup/generate.mjs (plansDirUnderScratchWarning); the self-check imports nothing from setup.
function plansDirUnderScratch(plansDir, scratchDir, windowsPaths = false) {
  const norm = (p) => {
    const s = windowsPaths ? String(p).replace(/\\/g, '/').toLowerCase() : String(p);
    return path.posix.normalize(s).replace(/\/+$/, '');
  };
  const a = norm(plansDir);
  const b = norm(scratchDir);
  if (!a || !b || a === '.' || b === '.') return false;
  return a === b || a.startsWith(b + '/');
}

// verify.e2e.outputDir under a traced app root is judged by THE predicate the setup interview calls -
// tracedOutputDir in scripts/setup/e2e-trace-note.mjs - and the sentence comes from the same module,
// so it lives in one place. ESM again, so a child process answers. This is an OBSERVATION: a child
// that cannot answer, or answers anything but a boolean, yields null and the caller adds NOTHING -
// never a failure.
function e2eTraceNote(pluginRoot, projectRoot, e2e) {
  const moduleUrl = pathToFileURL(path.join(pluginRoot, 'scripts', 'setup', 'e2e-trace-note.mjs')).href;
  const code = `import { tracedOutputDir, E2E_TRACE_NOTE } from ${JSON.stringify(moduleUrl)};\n`
    + `process.stdout.write(JSON.stringify({ traced: tracedOutputDir(${JSON.stringify(projectRoot)}, ${JSON.stringify(e2e === undefined ? null : e2e)}), note: E2E_TRACE_NOTE }));\n`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' });
  if (r.status !== 0) return null;
  let answer;
  try { answer = JSON.parse((r.stdout || '').trim()); } catch (e) { return null; }
  if (!answer || typeof answer.traced !== 'boolean' || typeof answer.note !== 'string') return null;
  return answer;
}

function projectLayerFindings(projectRoot, pluginRoot, opts) {
  const out = [];
  const add = (id, name, ok, detail) => out.push({ id, name, ok: !!ok, detail: detail || '', note: false });
  const addNote = (id, name, why) => out.push({ id, name, ok: true, detail: why || '', note: true });
  const addObservation = (id, name, text) => out.push({ id, name, ok: true, note: true, observation: true, detail: text });
  const selfAuthored = !!(opts && opts.selfAuthored);

  const cfgPath = path.join(projectRoot, '.claude', 'aiwf-native', 'aiwf.config.json');
  const cfg = readJson(cfgPath);
  if (!cfg) { add('config-parses', 'aiwf.config.json exists and parses', false, cfgPath); return out; }
  add('config-parses', 'aiwf.config.json exists and parses', true);

  const bk = cfg._aiwf || {};
  const settings = readJson(path.join(projectRoot, '.claude', 'settings.json'));
  const ask = (settings && settings.permissions && Array.isArray(settings.permissions.ask)) ? settings.permissions.ask : null;
  const allow = (settings && settings.permissions && Array.isArray(settings.permissions.allow)) ? settings.permissions.allow : null;
  const deny = (settings && settings.permissions && Array.isArray(settings.permissions.deny)) ? settings.permissions.deny : null;
  // What an installation actually REQUIRES here is `permissions.ask` as a list - that is the set the
  // ownership bookkeeping talks about. `allow`/`deny` are NOT required: setup applies the factory
  // posture only to a project that had no permissions block at all, so a project carrying just an
  // `ask` list is a legitimate install, and failing it would fail the very posture setup preserved.
  add('settings-parses', '.claude/settings.json exists, parses, and declares permissions.ask as a list',
    ask != null, ask != null ? `${ask.length} ask rules; allow=${allow ? allow.length + ' rules' : 'not declared'} deny=${deny ? deny.length + ' rules' : 'not declared'}` : 'no permissions.ask array');

  const owned = Array.isArray(bk.ownedAskRules) ? bk.ownedAskRules : [];
  const suppressed = Array.isArray(bk.suppressedAskRules) ? bk.suppressedAskRules : [];

  if (ask) {
    // Ownership WITHOUT takeover: setup records only the rules it actually INSERTED. An EMPTY
    // ownedAskRules is a legitimate installation - setup may have found every desired rule already
    // present, and a rule it did not insert never becomes owned. So an empty list is an unexercised
    // branch, not a defect. The real assertion is: whatever IS owned must still be there, because a
    // rule the operator removed belongs in suppressedAskRules instead.
    if (owned.length === 0) {
      addNote('owned-subset', 'every owned ask rule is present in settings.json',
        'ownedAskRules is empty - a valid state (setup inserted nothing), so nothing is verified here');
    } else {
      const missing = owned.filter((r) => !ask.includes(r));
      add('owned-subset', 'every owned ask rule is present in settings.json (owned subset of actual)',
        missing.length === 0, missing.length ? `missing ${JSON.stringify(missing)}` : `${owned.length} owned rules`);
    }
    // A tombstone is a rule the operator removed on purpose; it must not be forced back. No
    // tombstones is the normal state of a healthy install, not a defect.
    if (suppressed.length === 0) {
      addNote('suppressed-absent', 'no suppressed (tombstoned) rule was forced back into settings.json',
        'suppressedAskRules is empty - the normal state; the tombstone branch is not exercised here');
    } else {
      const returned = suppressed.filter((r) => ask.includes(r));
      add('suppressed-absent', 'no suppressed (tombstoned) rule was forced back into settings.json',
        returned.length === 0, returned.length ? `returned ${JSON.stringify(returned)}` : `${suppressed.length} tombstone(s)`);
    }
    const both = owned.filter((r) => suppressed.includes(r));
    add('owned-suppressed-disjoint', 'ownedAskRules and suppressedAskRules are disjoint',
      both.length === 0, both.length ? JSON.stringify(both) : `${owned.length} owned / ${suppressed.length} suppressed`);
    add('ask-no-duplicates', 'no duplicate rules in the ask list', new Set(ask).size === ask.length);
    // The rendered ruleset must contain no unsubstituted placeholder - checked against the ACTUAL
    // rules in settings.json, which is the artifact that would be broken, not against a string
    // this function just produced itself.
    const stillTemplated = ask.filter((r) => r.includes('<projectRoot>'));
    add('ask-no-placeholder', 'no ask rule in settings.json still carries the literal <projectRoot>',
      stillTemplated.length === 0, stillTemplated.length ? JSON.stringify(stillTemplated) : `${ask.length} rules rendered`);

    // Owned rules must be members of the payload's desired set (rendered for this project root):
    // this is what proves they came from the shipped ruleset rather than being invented locally.
    const tmpl = readJson(path.join(pluginRoot, 'templates', 'settings.ask-ruleset.json'));
    const desired = (tmpl && tmpl.permissions && Array.isArray(tmpl.permissions.ask)) ? tmpl.permissions.ask : null;
    if (!desired) {
      add('owned-from-payload', 'templates/settings.ask-ruleset.json exists and declares permissions.ask', false);
    } else if (owned.length === 0) {
      addNote('owned-from-payload', 'every owned ask rule comes from the payload ruleset',
        'ownedAskRules is empty - nothing to trace back to the template');
    } else {
      const rendered = new Set(desired.map((r) => r.split('<projectRoot>').join(projectRoot)));
      const foreign = owned.filter((r) => !rendered.has(r));
      add('owned-from-payload', 'every owned ask rule comes from the payload ruleset (none invented locally)',
        foreign.length === 0, foreign.length ? JSON.stringify(foreign) : `${desired.length} rules in the template`);
    }
    if (allow && deny) {
      // The ruleset template applies allow/deny ONLY to a project that had no permissions block of
      // its own, and nothing in the bookkeeping records which case this install was. A divergence
      // is therefore a legitimate project posture, not a defect: report it, never fail on it.
      const tmplAllow = (tmpl && tmpl.permissions && tmpl.permissions.allow) || null;
      const tmplDeny = (tmpl && tmpl.permissions && tmpl.permissions.deny) || null;
      const matches = !!tmplAllow && !!tmplDeny
        && JSON.stringify(allow) === JSON.stringify(tmplAllow)
        && JSON.stringify(deny) === JSON.stringify(tmplDeny);
      if (matches) {
        add('factory-posture', 'allow/deny match the payload factory posture (open allow, empty deny)',
          true, `allow=${JSON.stringify(allow)} deny=${JSON.stringify(deny)}`);
      } else {
        addNote('factory-posture', 'allow/deny match the payload factory posture',
          `the project runs its own posture (allow=${JSON.stringify(allow)} deny=${JSON.stringify(deny)}); setup only applies the factory posture to a project that had no permissions block, and the bookkeeping does not record which case this was`);
      }
    } else {
      // Neither list is declared. Same contract as a divergent posture: setup left an existing
      // permissions block exactly as it found it, so there is nothing to compare and nothing wrong.
      addNote('factory-posture', 'allow/deny match the payload factory posture',
        `the project declares no allow/deny of its own (allow=${allow ? 'list' : 'absent'}, deny=${deny ? 'list' : 'absent'}); setup adds the factory posture only to a project with no permissions block at all, so an ask-only block is a posture it deliberately preserved`);
    }
  }

  // --- rendered artifacts agree with the canonical source (aiwf.config.json.roles.*) ------------
  const roles = readJson(path.join(projectRoot, '.claude', 'aiwf-native', 'roles.json'));
  add('roles-parses', 'roles.json exists and parses', roles != null);
  if (roles && cfg.roles) {
    for (const role of ['reviewer', 'qa', 'qal']) {
      const c = cfg.roles[role] || {};
      const r = roles[role] || {};
      add(`roles-match-${role}`,
        `roles.json ${role} matches config.roles.${role} (rendered artifact, not a second source)`,
        c.engine === r.engine && c.model === r.model && c.effort === r.effort,
        `config=${c.engine}/${c.model}/${c.effort} roles.json=${r.engine}/${r.model}/${r.effort}`);
    }
    const qc = cfg.roles.qal || {};
    const qr = roles.qal || {};
    add('qal-enabled-mirrored', 'roles.json qal carries the enabled gate from config',
      qc.enabled === qr.enabled, `config=${qc.enabled} roles.json=${qr.enabled}`);
    // There is no per-ROLE model assertion here any more (until 0.2.11: `tier-alias-<role>`). A
    // claude-hosted Reviewer or QA takes a tier alias OR an exact model id: the dispatch passes an
    // alias as the Agent tool's `model` and omits an exact id, so the rendered agent's frontmatter
    // pin applies - and THAT is asserted below (`agent-model-<role>`: the frontmatter carries the
    // configured model). The rule that survived is about the review ROWS, which share one agent
    // file, and it lives in `review-row-shape`, through the same function every writer calls.

    // --- the audit table: roles.json carries the EFFECTIVE row of each review class -------------
    // The rule is deliberately restated here rather than imported from the generator: this section
    // compares two artifacts AGAINST EACH OTHER, and deriving both from one function would make the
    // comparison tautological. An inherited row (`{passes}` only) resolves to the Reviewer's host
    // WHOLE; a row with its own engine resolves to its own model, and to its own effort only when
    // it is codex-hosted - a Claude row shares the one rendered reviewer agent, whose effort is
    // roles.reviewer.effort.
    const reviewerCfg = cfg.roles.reviewer || {};
    const rendered = isPlainObject(roles.review) ? roles.review : null;
    for (const cls of REVIEW_CLASSES) {
      const row = (isPlainObject(cfg.review) && isPlainObject(cfg.review[cls])) ? cfg.review[cls] : null;
      const got = (rendered && isPlainObject(rendered[cls])) ? rendered[cls] : null;
      if (!row) {
        add(`roles-match-review-${cls}`, `roles.json review.${cls} matches config review.${cls} + the Reviewer`,
          false, `the config carries no review.${cls} row`);
        continue;
      }
      const want = typeof row.engine === 'string'
        ? { engine: row.engine, model: row.model, effort: row.engine === 'codex' ? row.effort : reviewerCfg.effort }
        : { engine: reviewerCfg.engine, model: reviewerCfg.model, effort: reviewerCfg.effort };
      const ok = got !== null && got.engine === want.engine && got.model === want.model
        && got.effort === want.effort && got.passes === row.passes;
      add(`roles-match-review-${cls}`,
        `roles.json review.${cls} carries the EFFECTIVE row (${typeof row.engine === 'string' ? 'its own host' : "inherited from the Reviewer"}, rendered artifact, not a second source)`,
        ok,
        `want ${want.engine}/${want.model}/${want.effort} passes=${row.passes}; roles.json=${got ? `${got.engine}/${got.model}/${got.effort} passes=${got.passes}` : '(no review.' + cls + ' record)'}`);
    }
  }

  // --- the three legal row shapes ---------------------------------------------------------------
  // Two of the rules cannot be expressed in this project's schema subset (both would need `not`):
  // an inherited row carries NO host field at all, and a Claude row carries NO effort of its own -
  // the Agent tool has no per-invocation effort, so a per-row value would be a setting nothing
  // reads. The third - every installation carries all three rows - is not in the schema's
  // `required` either, because a migration adds the rows one add-config-key at a time and the
  // update engine validates the whole config after each one. So the shape is asserted here.
  // A Claude row's MODEL is the fourth rule, and it compares two fields: the row shares the ONE
  // reviewer agent file, so it takes a tier alias or exactly that file's pin (roles.reviewer.model
  // when the Reviewer is claude-hosted, `fable` otherwise). That one is NOT restated here - it is
  // run through `claudePinErrors` (scripts/setup/role-rules.mjs, the plugin under test), the same
  // function setup, the update engine and /pnp:roles call before they write.
  {
    const problems = [];
    for (const cls of REVIEW_CLASSES) {
      const row = isPlainObject(cfg.review) ? cfg.review[cls] : undefined;
      if (!isPlainObject(row)) { problems.push(`review.${cls} is missing`); continue; }
      const keys = Object.keys(row).sort().join(',');
      const shape = keys === 'passes' ? 'inherited'
        : (keys === 'engine,model,passes' && row.engine === 'claude') ? 'claude'
          : (keys === 'effort,engine,model,passes' && row.engine === 'codex') ? 'codex' : null;
      if (shape === null) problems.push(`review.${cls} is none of the three legal shapes (keys: ${keys}, engine: ${JSON.stringify(row.engine)})`);
      else if (!Number.isInteger(row.passes)) problems.push(`review.${cls} passes is not an integer`);
    }
    const pin = runRoleRules(cfgPath, pluginRoot);
    if (pin.status !== 0) {
      problems.push(pin.status === 1
        ? `the Claude pin rule: ${pin.stderr.split('\n').slice(1).map((l) => l.trim()).filter(Boolean).join(' | ')}`
        : `the Claude pin rule could not run (exit ${pin.status}): ${pin.stderr.slice(0, 160)}`);
    }
    add('review-row-shape',
      'every review row is one of the three legal shapes: {passes} inherited, {passes,engine:claude,model}, or {passes,engine:codex,model,effort} - and a Claude row\'s model is a tier alias or exactly the ONE reviewer agent file\'s pin',
      problems.length === 0, problems.length ? problems.join('; ') : `${REVIEW_CLASSES.length} rows`);
  }

  const agentPath = (file) => path.join(projectRoot, '.claude', 'agents', file);
  const frontmatter = (agentFile, field) => {
    const src = readText(agentPath(agentFile));
    if (src == null) return null;
    const m = new RegExp('^' + field + ':\\s*(\\S+)\\s*$', 'm').exec(src);
    return m ? m[1] : null;
  };
  // CONDITIONAL RENDER (the agent templates' own contract): a Claude agent file exists for a role
  // if and only if that role is claude-hosted. A file left behind next to a codex-hosted role is a
  // STALE RENDER - it will be read by anyone debugging the loop and it disagrees with the host that
  // actually runs. The Agent tool also has no per-invocation `effort`, so a claude-hosted role's
  // effort/model live in that frontmatter and MUST equal the configured values; a codex-hosted role
  // carries both as wrapper flags instead, so there is nothing to compare.
  // The reviewer agent file belongs to this installation when the Reviewer ROLE is claude-hosted OR
  // any review row is: a Claude-hosted row has no other host to be dispatched through. That ONE file
  // then carries ONE model and ONE effort, because the Agent tool has no per-invocation effort - the
  // model is the Reviewer's own when the Reviewer is claude-hosted and the top tier `fable`
  // otherwise (an auditor below the author is not an audit), and the effort is always
  // roles.reviewer.effort.
  const claudeRow = REVIEW_CLASSES.some((cls) => isPlainObject(cfg.review) && isPlainObject(cfg.review[cls]) && cfg.review[cls].engine === 'claude');
  const reviewerAgentWanted = ((cfg.roles && cfg.roles.reviewer) || {}).engine === 'claude' || claudeRow;
  for (const [role, file] of [['reviewer', 'reviewer.md'], ['qa', 'qa.md']]) {
    const c = (cfg.roles && cfg.roles[role]) || {};
    const exists = fs.existsSync(agentPath(file));
    const wanted = role === 'reviewer' ? reviewerAgentWanted : c.engine === 'claude';
    // What the frontmatter must SAY, which for the reviewer is not simply its role's own values.
    const wantModel = role === 'reviewer' ? (c.engine === 'claude' ? c.model : 'fable') : c.model;
    const wantEffort = role === 'reviewer' ? ((cfg.roles && cfg.roles.reviewer) || {}).effort : c.effort;
    if (wanted) {
      add(`agent-present-${role}`, `.claude/agents/${file} exists (${role === 'reviewer' && c.engine !== 'claude' ? 'a review row is claude-hosted' : `the ${role} role is claude-hosted`})`,
        exists, exists ? '' : 'missing - the claude host has no agent definition to dispatch');
      add(`agent-effort-${role}`, `${file} frontmatter effort equals the configured ${role} effort`,
        wantEffort != null && wantEffort === frontmatter(file, 'effort'),
        `config=${wantEffort} frontmatter=${frontmatter(file, 'effort')}`);
      add(`agent-model-${role}`, `${file} frontmatter model equals the model this configuration implies`,
        wantModel != null && wantModel === frontmatter(file, 'model'),
        `want=${wantModel} frontmatter=${frontmatter(file, 'model')}`);
    } else {
      add(`agent-present-${role}`,
        `.claude/agents/${file} is ABSENT (the ${role} role is ${c.engine}-hosted, so a rendered Claude agent would be a stale render)`,
        !exists, exists ? 'the file exists but the role is not claude-hosted' : '');
      addNote(`agent-effort-${role}`, `${file} frontmatter effort equals the configured ${role} effort`,
        `the ${role} role is ${c.engine}-hosted; its effort travels as a wrapper flag and there is no frontmatter to compare`);
      addNote(`agent-model-${role}`, `${file} frontmatter model equals the configured ${role} model`,
        `the ${role} role is ${c.engine}-hosted; its model is passed as a wrapper argv atom`);
    }
  }
  const w = (cfg.roles && cfg.roles.writer) || {};
  add('writer-model', 'writer.md frontmatter model equals config.roles.writer.model',
    w.model != null && w.model === frontmatter('writer.md', 'model'), `frontmatter=${frontmatter('writer.md', 'model')}`);
  add('writer-effort', 'writer.md frontmatter effort equals config.roles.writer.effort',
    w.effort != null && w.effort === frontmatter('writer.md', 'effort'), `frontmatter=${frontmatter('writer.md', 'effort')}`);

  // --- managed artifacts: every recorded one is on disk -------------------------------------------
  // `_aiwf.managedRegions[key]` records the plugin version that last rendered the artifact. An update
  // OVERWRITES managed artifacts, so their content is not checked - only that every recorded key has
  // its subject on disk (for a `<file>#<region>` key: the file with both region markers) and that
  // every recorded value is a version. A record in the LEGACY shape ({upstream, local, override},
  // written before the update overwrote) is present-but-legacy: the update engines normalise it on
  // load, so it is printed as a [NOTE] and never failed. Any other value is a failure.
  {
    const regions = bk.managedRegions;
    const isLegacyRecord = (v) => isPlainObject(v) && typeof v.local === 'string'
      && Object.keys(v).every((k) => ['upstream', 'local', 'override'].includes(k));
    if (!isPlainObject(regions) || Object.keys(regions).length === 0) {
      add('managed-regions-present', 'every artifact recorded in _aiwf.managedRegions is on disk, recorded at a plugin version',
        false, isPlainObject(regions) ? 'no managed artifact is recorded (setup records at least CLAUDE.md#aiwf-core)'
          : `found ${Array.isArray(regions) ? 'an array' : typeof regions}, not an object of records`);
    } else {
      const problems = [];
      const legacy = [];
      for (const key of Object.keys(regions)) {
        const value = regions[key];
        if (!managedArtifactPresent(projectRoot, key)) {
          problems.push(key.includes('#')
            ? `${key}: the file is missing, or it no longer carries both region markers`
            : `${key}: the recorded artifact is missing from the project`);
        }
        if (isLegacyRecord(value)) legacy.push(key);
        else if (typeof value !== 'string' || !VERSION_RE.test(value)) {
          problems.push(`${key}: recorded as ${JSON.stringify(value).slice(0, 60)}, not a plugin version`);
        }
      }
      add('managed-regions-present', 'every artifact recorded in _aiwf.managedRegions is on disk, recorded at a plugin version',
        problems.length === 0, problems.length ? problems.slice(0, 4).join('; ') : `${Object.keys(regions).length} artifacts present`);
      if (legacy.length) {
        addObservation('managed-regions-legacy', 'managedRegions records in the legacy shape (observed)',
          `${legacy.length} record(s) still carry the pre-overwrite {upstream, local, override} shape - present; the next /pnp:update records them as versions`);
      }
    }
  }

  // --- version bookkeeping ----------------------------------------------------------------------
  const pluginJson = readJson(path.join(pluginRoot, '.claude-plugin', 'plugin.json'));
  const pluginVersion = pluginJson && pluginJson.version;
  if (selfAuthored) {
    addNote('version-stamp', 'installedPluginVersion equals the payload version',
      'this run stamped the fixture from the payload, so the comparison would confirm itself');
  } else {
    add('version-stamp', 'installedPluginVersion equals the payload version (no unapplied migrations)',
      pluginVersion != null && bk.installedPluginVersion === pluginVersion,
      `installed=${bk.installedPluginVersion} payload=${pluginVersion}`);
  }
  add('last-migration', '_aiwf records a lastMigrationApplied',
    typeof bk.lastMigrationApplied === 'string' && bk.lastMigrationApplied.length > 0);

  // --- declared paths exist ---------------------------------------------------------------------
  const paths = cfg.paths || {};
  add('path-overrides', 'paths.overridesDoc exists in the project',
    typeof paths.overridesDoc === 'string' && fs.existsSync(path.join(projectRoot, paths.overridesDoc)), String(paths.overridesDoc));
  add('path-scratch', 'paths.scratchDir exists in the project',
    typeof paths.scratchDir === 'string' && fs.existsSync(path.join(projectRoot, paths.scratchDir)), String(paths.scratchDir));
  add('path-plans', 'paths.plansDir exists in the project',
    typeof paths.plansDir === 'string' && fs.existsSync(path.join(projectRoot, paths.plansDir)), String(paths.plansDir));
  // plansDir is the PARENT of active/, archive/, drafts/ and readiness/: a plan ENTERS the repo
  // into active/ and LEAVES into archive/ when every ticket is closed. A plansDir with no active/
  // means every consumer that globs `<plansDir>/active/PLAN_*.md` silently finds nothing.
  add('plans-active-subdir', 'paths.plansDir contains the active/ subdirectory (plansDir is the parent of active/, archive/, drafts/ and readiness/)',
    typeof paths.plansDir === 'string' && fs.existsSync(path.join(projectRoot, paths.plansDir, 'active')),
    `${paths.plansDir}/active`);
  // drafts/ and readiness/ are OBSERVED, never required: setup creates them on a new install, an
  // older installation creates them on first use (no update creates directories), and git keeps no
  // empty directory - so their absence is a legitimate state, not a failure.
  for (const [id, sub] of [['plans-drafts-subdir', 'drafts'], ['plans-readiness-subdir', 'readiness']]) {
    addObservation(id, `plans ${sub}/ (observed)`,
      typeof paths.plansDir !== 'string' ? 'config paths unusable - nothing to observe'
        : fs.existsSync(path.join(projectRoot, paths.plansDir, sub)) ? 'present'
          : 'not created yet - created on first use, or by /pnp:setup on a new install');
  }
  // The route-state guard resolves `.aiwf/route-state.json` literally, so a project that moves its
  // scratch directory elsewhere would arm a guard nobody writes to.
  add('scratch-is-aiwf', 'paths.scratchDir is ".aiwf" (the route-state guard resolves that path literally in v0.1)',
    paths.scratchDir === '.aiwf', String(paths.scratchDir));
  // The project's own ignore rules keep the scratch directory out of git; setup writes no ignore
  // entry. Observed, never failed: the project is within its rights either way.
  addObservation('scratch-ignored', 'scratchDir ignored by git (observed)',
    typeof paths.scratchDir !== 'string' ? 'config paths unusable - nothing to observe' : scratchIgnored(projectRoot, paths.scratchDir));
  // A plansDir under the scratch directory is outside git wherever the scratch directory is ignored
  // (plan.md § Durable development history). A lexical prefix test over the configured
  // paths; case and backslashes fold on a project whose `os` is windows. An os outside the schema's
  // enum reads "unusable" here and fails config-schema-valid below - it never reads "outside".
  addObservation('plans-under-scratch', 'plansDir under scratchDir (observed)',
    typeof paths.plansDir !== 'string' || typeof paths.scratchDir !== 'string' || !['windows', 'linux', 'macos'].includes(cfg.os)
      ? 'config paths or os unusable - nothing to observe'
      : plansDirUnderScratch(paths.plansDir, paths.scratchDir, cfg.os === 'windows')
        ? `under the scratch directory ${paths.scratchDir} - nothing there is the Git canon while the scratch directory is ignored (plan.md § Durable development history)`
        : 'outside the scratch directory');
  // An E2E output directory inside an app root whose build traces its files. Added ONLY when the
  // predicate answers true - an untraced project, or a predicate that could not answer, prints nothing.
  {
    const e2e = cfg.verify && cfg.verify.e2e;
    if (e2e) {
      const traced = e2eTraceNote(pluginRoot, projectRoot, e2e);
      if (traced && traced.traced === true) {
        addObservation('e2e-outputdir-traced', 'verify.e2e.outputDir under a traced app root', traced.note);
      }
    }
  }

  // --- the config satisfies the shipped schema --------------------------------------------------
  // Run at the validator's real CLI entrypoint (the same one setup uses), against the payload schema
  // - so an installation cannot carry a config shape the generator would refuse to produce.
  {
    const r = spawnSync(process.execPath, [
      path.join(pluginRoot, 'scripts', 'setup', 'validate-config.mjs'), cfgPath,
      '--schema', path.join(pluginRoot, 'schema', 'aiwf.config.schema.json'),
    ], { encoding: 'utf8' });
    add('config-schema-valid', 'aiwf.config.json satisfies schema/aiwf.config.schema.json',
      r.status === 0, r.status === 0 ? '' : `validator exit ${r.status}: ${(r.stderr || '').trim().split('\n').slice(0, 3).join(' | ').slice(0, 200)}`);
  }

  return out;
}

// Which of the three global printers a project-layer finding goes through. Each printer keeps its
// OWN account - `observations`, `notes`, `results` - so the choice is what matters, and it lives in
// one pure function the drafts fixtures can hold to each kind.
function printerFor(f) {
  return f.observation ? 'observation' : f.note ? 'note' : 'check';
}

function sectionProjectLayer(projectRoot, selfAuthored) {
  section(`PROJECT LAYER - ownership, rendered artifacts, bookkeeping${selfAuthored ? '  [fixture: authored by this run]' : ''}`);
  const findings = projectLayerFindings(projectRoot, PLUGIN_ROOT, { selfAuthored });
  for (const f of findings) {
    const printer = printerFor(f);
    if (printer === 'observation') { observation(f.name, f.detail); continue; }
    if (printer === 'note') { note(f.name, f.detail); continue; }
    check(`${f.name}${selfAuthored ? ' [fixture]' : ''}`, f.ok, f.detail);
  }
  return findings;
}

// The four (observed) project-layer rows assert nothing, so no negative control can target them -
// what CAN fail is their text and their printer. Six fixtures flip the text (S1<->S2 for the two
// directories, S3<->S4 for the ignore observation, S7<->S8 for the plansDir observation), S5 holds
// printerFor to each kind, and S6 runs
// the REAL sectionProjectLayer over S1 and S2 with console.log captured and reads the printed
// lines. The fixture facts are trimmed back out of results/notes/observations afterwards, so they
// never reach the tally, NOT EXERCISED or OBSERVED ON THE INSPECTED PROJECT.
function sectionDraftsObservations(tmpRoot) {
  section('PROJECT LAYER OBSERVATIONS - drafts/, readiness/ and the ignored scratch directory (own fixtures)');
  const pj = readJson(path.join(PLUGIN_ROOT, '.claude-plugin', 'plugin.json'));
  const pluginVersion = (pj && pj.version) || '0.0.0';
  const byId = (root, id) => projectLayerFindings(root, PLUGIN_ROOT, { selfAuthored: true }).find((f) => f.id === id) || {};

  // S1: the writeFixture base plus docs/backlogs/drafts and docs/backlogs/readiness. S2: the base
  // unchanged (it carries docs/backlogs/active and .aiwf, and neither of the two).
  const s1 = path.join(tmpRoot, 'drafts-s1');
  const s2 = path.join(tmpRoot, 'drafts-s2');
  for (const root of [s1, s2]) { fs.mkdirSync(root, { recursive: true }); writeFixture(root, pluginVersion); }
  fs.mkdirSync(path.join(s1, 'docs', 'backlogs', 'drafts'), { recursive: true });
  fs.mkdirSync(path.join(s1, 'docs', 'backlogs', 'readiness'), { recursive: true });

  const s1d = byId(s1, 'plans-drafts-subdir');
  const s1r = byId(s1, 'plans-readiness-subdir');
  check('[drafts-S1] drafts/ and readiness/ present -> both observations say "present"',
    s1d.detail === 'present' && s1r.detail === 'present', `drafts="${s1d.detail}" readiness="${s1r.detail}"`);
  const s2d = byId(s2, 'plans-drafts-subdir');
  const s2r = byId(s2, 'plans-readiness-subdir');
  check('[drafts-S2] drafts/ and readiness/ absent -> both observations say "not created yet"',
    String(s2d.detail).startsWith('not created yet') && String(s2r.detail).startsWith('not created yet'),
    `drafts="${s2d.detail}" readiness="${s2r.detail}"`);

  // S3/S4: real git repositories. The fixtures are created BEFORE the probe is read, so a missing
  // fixture directory is a FAIL of S3, never the no-git reserve. In every fixture spawn, every
  // GIT_* variable that redirects the repository or injects configuration is removed, templates are
  // disabled (`git init --template=`), and system/global config is switched off; the check-ignore
  // call also gets an empty core.excludesFile - the default excludes file is not a config entry, so
  // the env alone would not keep it out.
  const s3 = path.join(tmpRoot, 'drafts-s3');
  const s4 = path.join(tmpRoot, 'drafts-s4');
  for (const root of [s3, s4]) {
    fs.mkdirSync(path.join(root, '.aiwf'), { recursive: true });
    fs.writeFileSync(path.join(root, 'empty-git-file'), '');
  }
  // The ONE named reserve: a host with no git binary at all. The probe runs WITHOUT cwd, because a
  // missing cwd also yields ENOENT. Any other error (EACCES, EPERM) is a broken host and stays a
  // FAIL.
  const probe = spawnSync('git', ['--version'], { encoding: 'utf8', timeout: GIT_SPAWN_TIMEOUT_MS });
  if (probe.error && probe.error.code === 'ENOENT') {
    note('[drafts-S3]', 'git is not on PATH');
    note('[drafts-S4]', 'git is not on PATH');
  } else {
    const ignoreCase = (root, withGitignore) => {
      const empty = path.join(root, 'empty-git-file');
      const env = { ...process.env };
      for (const k of Object.keys(env)) if (GIT_HOST_ENV_RE.test(k)) delete env[k];
      env.GIT_CONFIG_NOSYSTEM = '1';
      env.GIT_CONFIG_GLOBAL = empty;
      const gitArgs = ['-c', `core.excludesFile=${empty}`];
      const init = spawnSync('git', ['init', '-q', '--template='], { cwd: root, encoding: 'utf8', env, timeout: GIT_SPAWN_TIMEOUT_MS });
      if (withGitignore) fs.writeFileSync(path.join(root, '.gitignore'), '.aiwf/\n');
      const text = scratchIgnored(root, '.aiwf', gitArgs, env);
      const diag = `git init: status=${init.status}${init.error ? ` error=${init.error.code || init.error.message}` : ''}; text="${text}"`;
      return { init, text, diag, gitArgs, env };
    };
    const c3 = ignoreCase(s3, true);
    const ok3 = !c3.init.error && c3.init.status === 0 && c3.text === 'ignored by git';
    if (!ok3) {
      const r = spawnSync('git', [...c3.gitArgs, 'check-ignore', '-q', '.aiwf'], { cwd: s3, encoding: 'utf8', env: c3.env, timeout: GIT_SPAWN_TIMEOUT_MS });
      c3.diag += `; check-ignore: status=${r.status}${r.error ? ` error=${r.error.code || r.error.message}` : ''}`;
    }
    check('[drafts-S3] a git repository whose .gitignore carries .aiwf/ -> "ignored by git"', ok3, c3.diag);
    const c4 = ignoreCase(s4, false);
    const ok4 = !c4.init.error && c4.init.status === 0 && c4.text.startsWith('NOT ignored by git');
    if (!ok4) {
      const r = spawnSync('git', [...c4.gitArgs, 'check-ignore', '-q', '.aiwf'], { cwd: s4, encoding: 'utf8', env: c4.env, timeout: GIT_SPAWN_TIMEOUT_MS });
      c4.diag += `; check-ignore: status=${r.status}${r.error ? ` error=${r.error.code || r.error.message}` : ''}`;
    }
    check('[drafts-S4] the same repository with no .gitignore -> "NOT ignored by git"', ok4, c4.diag);
  }

  // S5: the printer choice, on one finding of each kind (version-stamp is an addNote on a
  // self-authored fixture, config-parses an add).
  const p1 = printerFor(s1d);
  const p2 = printerFor(byId(s1, 'version-stamp'));
  const p3 = printerFor(byId(s1, 'config-parses'));
  check('[drafts-S5] printerFor tells the three kinds apart: observation / note / check',
    p1 === 'observation' && p2 === 'note' && p3 === 'check', `${p1} / ${p2} / ${p3}`);

  // S6: the real printing path. console.log is swapped for a collector for the duration of each
  // call; the three accounts and currentSection are snapshotted before and restored in `finally`.
  const captured = (root) => {
    const lines = [];
    const before = { r: results.length, n: notes.length, o: observations.length, s: currentSection };
    const original = console.log;
    let grew = null;
    let error = null;
    console.log = (...args) => { lines.push(util.format(...args)); };
    try {
      sectionProjectLayer(root, true);
      grew = observations.length - before.o;
    } catch (e) {
      error = e;
    } finally {
      console.log = original;
      results.length = before.r;
      notes.length = before.n;
      observations.length = before.o;
      currentSection = before.s;
    }
    return { lines: lines.join('\n').split('\n'), grew, error };
  };
  const o1 = captured(s1);
  const o2 = captured(s2);
  const problems = [];
  const has = (o, line, tag) => { if (!o.lines.includes(line)) problems.push(`${tag} lacks "${line.trim()}"`); };
  has(o1, '  [NOTE] plans drafts/ (observed) - present', 'S1');
  has(o1, '  [NOTE] plans readiness/ (observed) - present', 'S1');
  has(o2, '  [NOTE] plans drafts/ (observed) - not created yet - created on first use, or by /pnp:setup on a new install', 'S2');
  has(o2, '  [NOTE] plans readiness/ (observed) - not created yet - created on first use, or by /pnp:setup on a new install', 'S2');
  has(o1, '  [NOTE] plansDir under scratchDir (observed) - outside the scratch directory', 'S1');
  has(o2, '  [NOTE] plansDir under scratchDir (observed) - outside the scratch directory', 'S2');
  for (const [tag, o] of [['S1', o1], ['S2', o2]]) {
    if (o.error) problems.push(`${tag} threw: ${describeThrowable(o.error).headline}`);
    const scratchRows = o.lines.filter((l) => l.startsWith('  [NOTE] scratchDir ignored by git (observed) - ')).length;
    if (scratchRows !== 1) problems.push(`${tag} has ${scratchRows} scratch observation row(s), not 1`);
    const notExercised = o.lines.filter((l) => l.includes('(observed) - not exercised')).length;
    if (notExercised) problems.push(`${tag} printed ${notExercised} (observed) row(s) through note()`);
    const fails = o.lines.filter((l) => l.includes('[FAIL]'));
    if (fails.length) problems.push(`${tag} printed [FAIL]: ${fails[0].trim().slice(0, 120)}`);
    if (o.grew !== 4) problems.push(`${tag} grew observations by ${o.grew}, not 4`);
  }
  check('[drafts-S6] the real sectionProjectLayer prints the four (observed) rows through observation() on both fixtures',
    problems.length === 0, problems.length ? problems.join('; ').slice(0, 400) : 'S1 present / S2 not created yet, one scratch row each, no FAIL');

  // S7/S8: the plansDir observation through the real finding (outside captured() - nothing is
  // printed, nothing is counted; the other findings of these fixtures, path-plans and
  // plans-active-subdir among them, fall inside the array and are not read). S7 also carries the
  // helper's ten-input matrix, which reads nothing of the host (no process.platform), and the os
  // wiring: the same .AIWF/plans under os windows (folded -> under), linux (as written -> outside),
  // no os and an os outside the enum (both -> unusable; config-schema-valid in the same array is red
  // and is not read).
  const s7Fixture = (name, mutate) => {
    const root = path.join(tmpRoot, name);
    fs.mkdirSync(root, { recursive: true });
    writeFixture(root, pluginVersion);
    mutateJson(root, ['.claude', 'aiwf-native', 'aiwf.config.json'], mutate);
    return String(byId(root, 'plans-under-scratch').detail);
  };
  const s7 = s7Fixture('drafts-s7', (c) => { c.paths.plansDir = '.aiwf/plans'; });
  const s7Win = s7Fixture('drafts-s7-win', (c) => { c.paths.plansDir = '.AIWF/plans'; });
  const s7Linux = s7Fixture('drafts-s7-linux', (c) => { c.paths.plansDir = '.AIWF/plans'; c.os = 'linux'; });
  const s7NoOs = s7Fixture('drafts-s7-no-os', (c) => { c.paths.plansDir = '.AIWF/plans'; delete c.os; });
  const s7BadOs = s7Fixture('drafts-s7-bad-os', (c) => { c.paths.plansDir = '.AIWF/plans'; c.os = 'solaris'; });
  const matrix = [
    [['.aiwf/plans', '.aiwf'], true],
    [['.aiwf', '.aiwf'], true],
    [['docs/../.aiwf/plans', '.aiwf'], true],
    [['.aiwf\\plans', '.aiwf', true], true],
    [['.aiwf\\plans', '.aiwf'], false],
    [['.AIWF/plans', '.aiwf', true], true],
    [['.AIWF/plans', '.aiwf'], false],
    [['.aiwfx/plans', '.aiwf'], false],
    [['docs/backlogs', '.aiwf'], false],
    [['.aiwf/../docs/plans', '.aiwf'], false],
  ];
  const wrongMatrix = matrix.filter(([args, want]) => plansDirUnderScratch(...args) !== want);
  const unusable = 'config paths or os unusable - nothing to observe';
  const s7Problems = [];
  if (!s7.startsWith('under the scratch directory .aiwf')) s7Problems.push(`.aiwf/plans: "${s7}"`);
  if (!s7Win.startsWith('under the scratch directory')) s7Problems.push(`.AIWF/plans os windows: "${s7Win}"`);
  if (s7Linux !== 'outside the scratch directory') s7Problems.push(`.AIWF/plans os linux: "${s7Linux}"`);
  if (s7NoOs !== unusable) s7Problems.push(`.AIWF/plans no os: "${s7NoOs}"`);
  if (s7BadOs !== unusable) s7Problems.push(`.AIWF/plans os solaris: "${s7BadOs}"`);
  for (const [args, want] of wrongMatrix) s7Problems.push(`plansDirUnderScratch(${args.map((a) => JSON.stringify(a)).join(', ')}) !== ${want}`);
  check('[drafts-S7] plansDir .aiwf/plans -> "under the scratch directory"; the prefix helper on ten inputs',
    s7Problems.length === 0, s7Problems.length ? s7Problems.join('; ').slice(0, 400) : 'under / windows under / linux outside / no os and solaris unusable / ten inputs');
  const s8 = String(byId(s2, 'plans-under-scratch').detail);
  check('[drafts-S8] base plansDir docs/backlogs -> "outside the scratch directory"',
    s8 === 'outside the scratch directory', `"${s8}"`);
}

// The e2e trace observation, on fixtures of its OWN: the drafts fixtures above pin their observation
// count at exactly four and stay free of a traced e2e. Read through the real projectLayerFindings
// (outside captured() - nothing printed, nothing counted). The expected sentence is taken from the
// module itself, never restated here.
function sectionE2eTraceObservation(tmpRoot) {
  section('PROJECT LAYER OBSERVATIONS - verify.e2e.outputDir under a traced app root (own fixtures)');
  const pj = readJson(path.join(PLUGIN_ROOT, '.claude-plugin', 'plugin.json'));
  const pluginVersion = (pj && pj.version) || '0.0.0';
  const ID = 'e2e-outputdir-traced';
  const fixture = (name, { e2e, nextConfig }) => {
    const root = path.join(tmpRoot, name);
    fs.mkdirSync(root, { recursive: true });
    writeFixture(root, pluginVersion);
    mutateJson(root, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => {
      c.verify = c.verify || {};
      if (e2e === undefined) delete c.verify.e2e; else c.verify.e2e = e2e;
    });
    fs.mkdirSync(path.join(root, 'app'), { recursive: true });
    if (nextConfig) fs.writeFileSync(path.join(root, 'app', 'next.config.js'), 'module.exports = {};\n');
    return projectLayerFindings(root, PLUGIN_ROOT, { selfAuthored: true }).filter((f) => f.id === ID);
  };
  const traced = { enabled: true, cwd: 'app', runner: 'x', specDir: 'e2e', outputDir: 'test-results' };
  const answer = e2eTraceNote(PLUGIN_ROOT, tmpRoot, null);
  const note = answer ? answer.note : null;

  const t1 = fixture('e2e-trace-t1', { e2e: traced, nextConfig: true });
  const t1Ok = note !== null && t1.length === 1 && printerFor(t1[0]) === 'observation' && t1[0].detail === note;
  check('[e2e-trace-T1] cwd app, outputDir test-results, app/next.config.js -> the observation, with the module\'s sentence',
    t1Ok, t1Ok ? 'one observation' : `module note=${note === null ? 'unreadable' : 'read'}; found ${JSON.stringify(t1).slice(0, 240)}`);
  const absent = (tag, label, found) => check(`[e2e-trace-${tag}] ${label} -> no observation`,
    found.length === 0, found.length ? JSON.stringify(found).slice(0, 240) : 'none');
  absent('T2', 'the same without app/next.config.js', fixture('e2e-trace-t2', { e2e: traced, nextConfig: false }));
  absent('T3', 'the same with enabled: false', fixture('e2e-trace-t3', { e2e: { ...traced, enabled: false }, nextConfig: true }));
  absent('T4', 'the same with no e2e key', fixture('e2e-trace-t4', { e2e: undefined, nextConfig: true }));
}

// ---------------------------------------------------------------------------
// SECTION - commit automation (the honest limit of the operator's commit click)
// ---------------------------------------------------------------------------
// The commit gate is a native permission dialog raised for ONE `git commit` invocation. Nothing
// binds that click to content - no token, no state file, no HEAD hash - and that binding is refused
// by design, so a project whose own git hooks amend or rewrite after the click lands a tree the
// operator never saw. This is NOT a failure: such a hook is a legitimate project choice, and the
// plugin has no business blocking an installation over it. What the plugin owes the operator is the
// limit, stated where it can be seen - hence a `[NOTE]`, and never a FAIL.
const COMMIT_AUTOMATION_LIMIT =
  'the commit dialog approves the invocation, not the final tree content - commit automation that '
  + 'amends or rewrites makes the approved tree and the landed tree diverge silently, and every '
  + '"this ticket touched exactly these files" guard is wrong by construction here';
// Only the two hooks that run around a commit. A `.sample` file is never one of them: git runs a
// hook by EXACT name, so the shipped `pre-commit.sample` is inert, and matching by exact name is
// what makes "non-sample" true rather than asserted.
const COMMIT_HOOK_NAMES = ['pre-commit', 'post-commit'];

// The two git directories of a project, or null when there is no repository at all:
//   gitDir    - $GIT_DIR, what `.git` resolves to;
//   commonDir - $GIT_COMMON_DIR, where the hooks and the repository config really live.
// They differ for a LINKED WORKTREE, and the difference is the whole point: `.git` is a FILE there
// (as it is for a submodule) whose `gitdir:` line points at `<main>/.git/worktrees/<name>` - a
// per-worktree directory that holds no hooks and no config. Git finds the shared ones by reading
// the `commondir` file inside it. Resolving only the gitdir would look for hooks in a directory git
// never keeps them in and report "no automation" for every linked worktree - the honest-looking
// wrong answer. A gitfile with NO `commondir` (the submodule shape) is its own common dir.
function gitDirsOf(projectRoot) {
  const dot = path.join(projectRoot, '.git');
  let st = null;
  try { st = fs.statSync(dot); } catch (e) { return null; }
  let gitDir = null;
  if (st.isDirectory()) {
    gitDir = dot;
  } else if (st.isFile()) {
    const m = /^gitdir:\s*(.+)$/m.exec(readText(dot) || '');
    if (!m) return null;
    const target = m[1].trim();
    gitDir = path.isAbsolute(target) ? target : path.resolve(projectRoot, target);
  } else {
    return null;
  }
  // Read for BOTH shapes: git reads $GIT_DIR/commondir however GIT_DIR was found, and a check that
  // only read it for the gitfile case would be guessing about the other.
  const commonRaw = (readText(path.join(gitDir, 'commondir')) || '').trim();
  if (!commonRaw) return { gitDir, commonDir: gitDir };
  return { gitDir, commonDir: path.isAbsolute(commonRaw) ? commonRaw : path.resolve(gitDir, commonRaw) };
}

// A git-config VALUE, parsed character by character the way git parses one - a regex over the line
// gets three of these rules wrong at once, and each wrong one reads a real config as a different
// value than git does:
//   - outside quotes, `#` and `;` start a comment ANYWHERE, not only after whitespace, so
//     `.hooks#c` is the directory `.hooks`;
//   - `\` escapes exactly `\"` `\\` `\n` `\t` `\b` (newline, tab, backspace), in and out of quotes;
//   - a `\` at end of line CONTINUES the value on the next physical line;
//   - inside quotes whitespace is literal, outside it trailing whitespace is dropped.
// Anything git itself refuses - an unknown escape, an unterminated quote, a continuation running
// off the end of the file - returns null: a value git will not read is not one this check invents a
// reading for. `next` is the last physical line the value consumed, so the caller can skip it.
function gitConfigParseValue(first, lines, startIndex) {
  let out = '';
  let keep = 0; // length of `out` up to the last character that survives a trailing-space trim
  let quoted = false;
  let i = startIndex;
  let s = String(first).replace(/^[ \t]+/, '');
  let pos = 0;
  const ESCAPES = { '"': '"', '\\': '\\', n: '\n', t: '\t', b: '\b' };
  for (;;) {
    if (pos >= s.length) {
      if (quoted) return { value: null, next: i }; // unterminated quote - git errors here
      break;
    }
    const ch = s[pos];
    if (ch === '\\') {
      const nx = s[pos + 1];
      if (nx === undefined) { // trailing backslash: the value continues on the next line
        i += 1;
        if (i >= lines.length) return { value: null, next: i - 1 };
        s = lines[i];
        pos = 0;
        continue;
      }
      if (!Object.prototype.hasOwnProperty.call(ESCAPES, nx)) return { value: null, next: i };
      out += ESCAPES[nx];
      keep = out.length; // an escaped character is deliberate, never trimmed
      pos += 2;
      continue;
    }
    if (ch === '"') { quoted = !quoted; pos += 1; continue; }
    if (!quoted && (ch === '#' || ch === ';')) break; // a comment, wherever it starts
    out += ch;
    if (quoted || (ch !== ' ' && ch !== '\t')) keep = out.length;
    pos += 1;
  }
  return { value: out.slice(0, keep), next: i };
}

// A PATH-valued config value: git expands a leading `~/` against the home directory.
// NOT supported, and null rather than guessed: the `~user/` form. Git resolves it through the
// system's user database; reproducing that from Node would be invention, and a wrong path reads as
// "no hook here". Stated as a non-claim in the COVERAGE text, like the includeIf limit.
function gitConfigPathValue(value) {
  if (!value) return null;
  if (value === '~') return os.homedir();
  if (value.startsWith('~/') || value.startsWith('~\\')) return path.join(os.homedir(), value.slice(2));
  if (value.startsWith('~')) return null;
  return value;
}

// Where an `[include] path = ...` points: `~/` expanded, relative resolved against the directory of
// the file doing the including (git's rule), never against the project root.
function gitIncludeTarget(value, includingFile) {
  const v = gitConfigPathValue(value);
  if (!v) return null;
  return path.isAbsolute(v) ? v : path.resolve(path.dirname(includingFile), v);
}

// How many `[include]` hops are followed. A cap rather than a cycle set: it terminates a config that
// includes itself, and a hooksPath buried four files deep is beyond what this check claims to see.
const GIT_INCLUDE_DEPTH = 3;

// The LAST `core.hooksPath` in one config file, or null - in document order, following plain
// `[include]` files where they appear, because that is the order git applies them in: a later
// assignment overrides an earlier one, whoever wrote it.
//
// Read as text rather than through `git config`: this runs against fixtures that are not
// repositories, and spawning git there would answer about THIS repository instead of about them.
//
// NOT evaluated, by decision rather than by omission: `[includeIf "<condition>"]`. Its conditions
// (gitdir, onbranch, hasconfig) need git's own matching semantics, and a wrong evaluation would be
// worse than an absent one - so a hooksPath armed only through a conditional include is NOT seen by
// this check, and the COVERAGE text says so in those words.
function gitConfigFileHooksPath(file, depth) {
  const text = readText(file);
  if (text === null) return null;
  // Indexed, not for-of: a value ending in `\` consumes the next physical line, and the scan has to
  // skip what the value already ate. CR is stripped so a CRLF config parses like an LF one.
  const lines = text.split('\n').map((l) => l.replace(/\r$/, ''));
  let last = null;
  let sectionName = null;
  let sectionSub = null;
  for (let index = 0; index < lines.length; index += 1) {
    let rest = lines[index].trim();
    if (!rest || rest.startsWith('#') || rest.startsWith(';')) continue;
    // `[core]` and `[core "sub"]` are DIFFERENT sections: a subsection carries no core.hooksPath,
    // so the header is matched exactly instead of by prefix. Git also allows the key on the SAME
    // line as the header (`[core] hooksPath = x`), so what follows the header keeps being parsed.
    const sec = /^\[\s*([A-Za-z0-9.-]+)\s*(?:"((?:[^"\\]|\\.)*)")?\s*\]/.exec(rest);
    if (sec) {
      sectionName = sec[1].toLowerCase();
      sectionSub = sec[2] === undefined ? null : sec[2];
      rest = rest.slice(sec[0].length).trim();
      if (!rest || rest.startsWith('#') || rest.startsWith(';')) continue;
    }
    if (sectionName === null || sectionSub !== null) continue;
    if (sectionName === 'core') {
      const kv = /^hooksPath\s*=\s*(.*)$/i.exec(rest);
      if (kv) {
        const parsed = gitConfigParseValue(kv[1], lines, index);
        index = parsed.next;
        // A value git refuses (null) leaves no hooksPath in force: git would not read this config
        // at all, so neither an earlier assignment nor an invented reading survives it.
        last = parsed.value;
      }
    } else if (sectionName === 'include' && depth > 0) {
      const kv = /^path\s*=\s*(.*)$/i.exec(rest);
      if (kv) {
        const parsed = gitConfigParseValue(kv[1], lines, index);
        index = parsed.next;
        const target = parsed.value === null ? null : gitIncludeTarget(parsed.value, file);
        const nested = target ? gitConfigFileHooksPath(target, depth - 1) : null;
        // An include that sets nothing must not CLEAR what was set before it.
        if (nested !== null) last = nested;
      }
    }
  }
  return last;
}

// The EFFECTIVE core.hooksPath for a project: the shared config first, then the per-worktree
// `config.worktree` on top of it - that is the order git layers them, so the worktree file wins.
// `config.worktree` is honoured whenever the file is present: git only reads it when
// `extensions.worktreeConfig` is set, and reading it unconditionally is the cheap approximation in
// the direction of SEEING a hook rather than missing one, which is the safe direction for a note.
function gitEffectiveHooksPath(dirs) {
  let value = null;
  const layers = [path.join(dirs.commonDir, 'config'), path.join(dirs.gitDir, 'config.worktree')];
  for (const file of layers) {
    const v = gitConfigFileHooksPath(file, GIT_INCLUDE_DEPTH);
    if (v !== null) value = v;
  }
  // An empty assignment is treated as "not set": git would resolve the empty path against the
  // current directory, which is not a hook location any project means to arm. `~/` is expanded
  // here rather than in the parser, because that expansion is a property of a PATH-valued key.
  return value ? gitConfigPathValue(value) : null;
}

// A hook file git would actually run. On POSIX git skips a hook without the execute bit, so the bit
// is the difference between an active hook and a disabled leftover. On Windows there is no such bit
// to read - git runs the hook through sh whatever fs reports - so presence is the whole test there,
// and pretending to read a mode would only invent a distinction the platform does not have.
function isActiveHook(p) {
  let st = null;
  try { st = fs.statSync(p); } catch (e) { return false; }
  if (!st.isFile()) return false;
  if (process.platform === 'win32') return true;
  return (st.mode & 0o111) !== 0;
}

// What in this project can rewrite a commit after the click - as a list of evidence strings, empty
// when there is none. Pure with respect to the filesystem it is pointed at, so the controls below
// run the same function over fixtures instead of over a description of it.
function commitAutomationEvidence(projectRoot) {
  const dirs = gitDirsOf(projectRoot);
  if (!dirs) return [];
  const found = [];
  const hooksPath = gitEffectiveHooksPath(dirs);
  // A configured hooksPath REPLACES the hooks directory - git looks in one place, not both - so a
  // hook left behind under a redirect is dead code and must not be reported as live. Without one,
  // the hooks live in the COMMON directory, which is the shared one for a linked worktree.
  const hooksDir = hooksPath
    ? (path.isAbsolute(hooksPath) ? hooksPath : path.resolve(projectRoot, hooksPath))
    : path.join(dirs.commonDir, 'hooks');
  if (hooksPath) found.push(`core.hooksPath = ${hooksPath}`);
  for (const name of COMMIT_HOOK_NAMES) {
    const p = path.join(hooksDir, name);
    if (isActiveHook(p)) {
      const rel = path.relative(projectRoot, p);
      found.push((rel && !rel.startsWith('..') ? rel : p).split(path.sep).join('/'));
    }
  }
  return found;
}

// The `[NOTE]` itself, or null when the project carries no commit automation.
function commitAutomationNote(projectRoot) {
  const found = commitAutomationEvidence(projectRoot);
  if (!found.length) return null;
  return { name: `the project carries commit automation (${found.join(', ')})`, why: COMMIT_AUTOMATION_LIMIT };
}

function writeHookFile(dir, name, executable) {
  fs.mkdirSync(dir, { recursive: true });
  const p = path.join(dir, name);
  fs.writeFileSync(p, '#!/bin/sh\nexit 0\n');
  fs.chmodSync(p, executable ? 0o755 : 0o644);
  return p;
}
function writeGitDirFixture(root, configBody) {
  fs.mkdirSync(path.join(root, '.git', 'hooks'), { recursive: true });
  fs.writeFileSync(path.join(root, '.git', 'config'),
    '[core]\n\trepositoryformatversion = 0\n' + (configBody || ''));
  // The hooks git itself ships: inert, and the reason "non-sample" has to be part of the test.
  for (const name of COMMIT_HOOK_NAMES) writeHookFile(path.join(root, '.git', 'hooks'), name + '.sample', true);
  return root;
}
// The gitfile git writes for a worktree or a submodule: one `gitdir:` line, forward slashes.
function writeGitFile(root, target) {
  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(path.join(root, '.git'), `gitdir: ${target.split(path.sep).join('/')}\n`);
  return root;
}
// The exact shape `git worktree add` leaves behind:
//   <base>/main/.git/                      the main (common) git directory - hooks and config here
//   <base>/main/.git/worktrees/<name>/     the per-worktree git directory, carrying `commondir`
//   <base>/wt/.git                         a gitfile pointing at the per-worktree directory
// `commondir` holds the relative path back to the common directory, exactly as git writes it.
function writeLinkedWorktreeFixture(base, configBody) {
  const mainRoot = path.join(base, 'main');
  const worktreeRoot = path.join(base, 'wt');
  writeGitDirFixture(mainRoot, configBody);
  const worktreeGitDir = path.join(mainRoot, '.git', 'worktrees', 'wt');
  fs.mkdirSync(worktreeGitDir, { recursive: true });
  fs.writeFileSync(path.join(worktreeGitDir, 'commondir'), '../..\n');
  fs.writeFileSync(path.join(worktreeGitDir, 'gitdir'), path.join(worktreeRoot, '.git') + '\n');
  writeGitFile(worktreeRoot, worktreeGitDir);
  return { mainRoot, worktreeRoot, worktreeGitDir };
}

// The reading of the inspected project only - the part the project scope runs. Its controls, on
// repositories built under the scratch directory, are the full scope's COMMIT AUTOMATION CONTROLS
// section, called right after this one.
function sectionCommitAutomation(projectRoot) {
  section('COMMIT AUTOMATION - what the commit click cannot cover (reported, never failed)');

  const observed = commitAutomationNote(projectRoot);
  if (observed) observation(observed.name, observed.why);
  else console.log('  (no active pre-commit/post-commit hook and no core.hooksPath in the inspected project)');

  // The tally semantics are the point of the whole section: a finding that turned into a `check()`
  // would fail an installation over a legitimate hook. Converting the note back into an assertion
  // puts its name in `results`, and this is what notices.
  if (observed) {
    check('the commit-automation finding is reported as a [NOTE], never as a counted assertion',
      !results.some((r) => r.name.startsWith('the project carries commit automation')),
      'reported through the note channel, outside the pass/fail tally');
  } else {
    note('the commit-automation finding is reported as a [NOTE], never as a counted assertion',
      'the inspected project carries no commit automation, so this run produced no finding to classify');
  }
}

function sectionCommitAutomationControls(tmpRoot) {
  section('COMMIT AUTOMATION CONTROLS - the reading above, held to git repositories this section builds');

  // Both directions, on repositories this section builds itself: a detector that reports nothing is
  // indistinguishable from a clean project, and one that reports always is indistinguishable from a
  // dirty one. The real project above is whatever it is; these two say the reading was real.
  const clean = writeGitDirFixture(path.join(tmpRoot, 'commit-automation-clean'));
  const cleanNote = commitAutomationNote(clean);
  check('a project with only git\'s own .sample hooks produces NO commit-automation note',
    cleanNote === null, cleanNote ? `reported: ${cleanNote.name}` : 'nothing reported, as required');

  const hooked = writeGitDirFixture(path.join(tmpRoot, 'commit-automation-hooked'));
  writeHookFile(path.join(hooked, '.git', 'hooks'), 'post-commit', true);
  const hookedNote = commitAutomationNote(hooked);
  check('an injected executable .git/hooks/post-commit produces exactly the [NOTE], with the honest limit',
    !!hookedNote && hookedNote.name.includes('.git/hooks/post-commit') && hookedNote.why === COMMIT_AUTOMATION_LIMIT,
    hookedNote ? hookedNote.name : 'nothing reported');

  // core.hooksPath is the other way a project arms a commit hook, and it REPLACES `.git/hooks`:
  // the redirected hook must be found and the one left in `.git/hooks` must not, or the note names
  // a file git would never run.
  const moved = writeGitDirFixture(path.join(tmpRoot, 'commit-automation-moved'), '\thooksPath = .githooks\n');
  writeHookFile(path.join(moved, '.git', 'hooks'), 'post-commit', true);
  writeHookFile(path.join(moved, '.githooks'), 'pre-commit', true);
  const movedEvidence = commitAutomationEvidence(moved);
  check('core.hooksPath is followed: the redirected hook is reported and the dead .git/hooks one is not',
    movedEvidence.includes('core.hooksPath = .githooks')
      && movedEvidence.includes('.githooks/pre-commit')
      && !movedEvidence.some((e) => e.includes('.git/hooks/')),
    movedEvidence.join(', ') || 'nothing reported');

  // A `.git` FILE with no `commondir` beside its target - the submodule shape - is its own git
  // directory, and the hooks are there.
  const sub = path.join(tmpRoot, 'commit-automation-gitfile');
  const subGitDir = path.join(tmpRoot, 'commit-automation-gitfile-gitdir');
  fs.mkdirSync(sub, { recursive: true });
  writeGitDirFixture(subGitDir);
  fs.renameSync(path.join(subGitDir, '.git'), path.join(subGitDir, 'realgit'));
  writeGitFile(sub, path.join(subGitDir, 'realgit'));
  writeHookFile(path.join(subGitDir, 'realgit', 'hooks'), 'pre-commit', true);
  check('a submodule-shaped .git FILE (no commondir) is followed to the real git directory',
    commitAutomationEvidence(sub).some((e) => e.endsWith('hooks/pre-commit')),
    commitAutomationEvidence(sub).join(', ') || 'nothing reported');

  // A LINKED WORKTREE: `.git` is a file pointing at <main>/.git/worktrees/<name>, that directory
  // carries a `commondir`, and git keeps the hooks and the config in the COMMON directory it names.
  // Both directions in one fixture, because each alone can be satisfied by the wrong reading: the
  // shared hook MUST be found, and a hook planted in the per-worktree directory - where git never
  // looks for one - must NOT be reported.
  const lw = writeLinkedWorktreeFixture(path.join(tmpRoot, 'commit-automation-linked'));
  writeHookFile(path.join(lw.mainRoot, '.git', 'hooks'), 'post-commit', true);
  writeHookFile(path.join(lw.worktreeGitDir, 'hooks'), 'pre-commit', true);
  const linkedEvidence = commitAutomationEvidence(lw.worktreeRoot);
  check('a linked worktree is followed to the COMMON git directory, where git keeps the hooks',
    linkedEvidence.some((e) => e.endsWith('/.git/hooks/post-commit')),
    linkedEvidence.join(', ') || 'nothing reported');
  check('a hook in the per-worktree git directory is NOT reported (git never looks there)',
    !linkedEvidence.some((e) => e.includes('/worktrees/')),
    linkedEvidence.join(', ') || 'nothing reported');

  // The config reading, held against how git resolves the SAME file.
  const decoy = writeGitDirFixture(path.join(tmpRoot, 'commit-automation-subsection'),
    '[core "decoy"]\n\thooksPath = .decoy-hooks\n');
  writeHookFile(path.join(decoy, '.git', 'hooks'), 'post-commit', true);
  writeHookFile(path.join(decoy, '.decoy-hooks'), 'post-commit', true);
  const decoyEvidence = commitAutomationEvidence(decoy);
  check('[core "sub"] is not [core]: a subsection hooksPath does not move the hooks directory',
    !decoyEvidence.some((e) => e.startsWith('core.hooksPath'))
      && decoyEvidence.includes('.git/hooks/post-commit'),
    decoyEvidence.join(', ') || 'nothing reported');

  const twice = writeGitDirFixture(path.join(tmpRoot, 'commit-automation-twice'),
    '\thooksPath = .first-hooks\n[core]\n\thooksPath = .last-hooks\n');
  writeHookFile(path.join(twice, '.first-hooks'), 'post-commit', true);
  writeHookFile(path.join(twice, '.last-hooks'), 'pre-commit', true);
  const twiceEvidence = commitAutomationEvidence(twice);
  check('two core.hooksPath assignments: the LAST one wins, as git resolves it',
    twiceEvidence.includes('core.hooksPath = .last-hooks')
      && twiceEvidence.includes('.last-hooks/pre-commit')
      && !twiceEvidence.some((e) => e.includes('.first-hooks')),
    twiceEvidence.join(', ') || 'nothing reported');

  const inc = writeGitDirFixture(path.join(tmpRoot, 'commit-automation-include'),
    '[include]\n\tpath = extra.cfg\n');
  // The included file also carries the key on the SAME line as its section header - a form git
  // accepts, so the parser has to as well.
  fs.writeFileSync(path.join(inc, '.git', 'extra.cfg'), '[core] hooksPath = .included-hooks\n');
  writeHookFile(path.join(inc, '.included-hooks'), 'post-commit', true);
  const incEvidence = commitAutomationEvidence(inc);
  check('a plain [include] file is followed, and a hooksPath set there counts (key on the header line)',
    incEvidence.includes('core.hooksPath = .included-hooks')
      && incEvidence.includes('.included-hooks/post-commit'),
    incEvidence.join(', ') || 'nothing reported');

  // The cap, which is also what makes a self-including config terminate: one hop past it is not
  // read, and the check says "not seen" rather than looping.
  const deep = writeGitDirFixture(path.join(tmpRoot, 'commit-automation-include-deep'),
    '[include]\n\tpath = inc1.cfg\n');
  for (let n = 1; n <= GIT_INCLUDE_DEPTH; n += 1) {
    fs.writeFileSync(path.join(deep, '.git', `inc${n}.cfg`), `[include]\n\tpath = inc${n + 1}.cfg\n`);
  }
  fs.writeFileSync(path.join(deep, '.git', `inc${GIT_INCLUDE_DEPTH + 1}.cfg`),
    '[core]\n\thooksPath = .too-deep-hooks\n');
  writeHookFile(path.join(deep, '.too-deep-hooks'), 'post-commit', true);
  check(`an include chain deeper than the ${GIT_INCLUDE_DEPTH}-hop cap is not followed (so a config cycle terminates)`,
    !commitAutomationEvidence(deep).some((e) => e.includes('too-deep')),
    commitAutomationEvidence(deep).join(', ') || 'nothing reported');

  // The VALUE rules, asserted on the pure reader's return rather than through the note text: these
  // are exact strings (a tab is a tab), and a check that only looked at the evidence line could not
  // tell `a<TAB>b` from `atb`. One config file per rule, written where the reader will find it.
  const valueCases = [
    { id: 'comment-no-space', body: '[core]\n\thooksPath = .hooks#c\n', expect: () => '.hooks',
      label: 'an unquoted `#` starts a comment with no whitespace before it (`.hooks#c` is `.hooks`)' },
    { id: 'escapes', body: '[core]\n\thooksPath = "a\\tb"\n', expect: () => 'a\tb',
      label: 'a quoted \\t is a TAB, not the letter t' },
    { id: 'continuation', body: '[core]\n\thooksPath = .a\\\nb-hooks\n', expect: () => '.ab-hooks',
      label: 'a trailing backslash continues the value on the next line' },
    { id: 'bad-escape', body: '[core]\n\thooksPath = "a\\qb"\n', expect: () => null,
      label: 'an escape git refuses (\\q) makes the value unusable, not a guess' },
    { id: 'unterminated', body: '[core]\n\thooksPath = "a\n', expect: () => null,
      label: 'an unterminated quote makes the value unusable, not a guess' },
  ];
  const valueDir = path.join(tmpRoot, 'commit-automation-values');
  fs.mkdirSync(valueDir, { recursive: true });
  for (const c of valueCases) {
    const f = path.join(valueDir, `${c.id}.cfg`);
    fs.writeFileSync(f, c.body);
    const got = gitConfigFileHooksPath(f, GIT_INCLUDE_DEPTH);
    check(`core.hooksPath value: ${c.label}`, got === c.expect(),
      `read ${JSON.stringify(got)}, expected ${JSON.stringify(c.expect())}`);
  }

  // `~/` is expanded against the real home directory - the expectation is built from os.homedir(),
  // so a hard-coded path in either the code or the test would show up as a mismatch.
  const tilde = writeGitDirFixture(path.join(tmpRoot, 'commit-automation-tilde'), '\thooksPath = ~/x-hooks\n');
  const tildeDirs = gitDirsOf(tilde);
  check('core.hooksPath `~/` expands against the home directory, not the project root',
    gitEffectiveHooksPath(tildeDirs) === path.join(os.homedir(), 'x-hooks'),
    `read ${JSON.stringify(gitEffectiveHooksPath(tildeDirs))}`);
  const tildeUser = writeGitDirFixture(path.join(tmpRoot, 'commit-automation-tilde-user'),
    '\thooksPath = ~someone/x-hooks\n');
  check('core.hooksPath `~user/` is refused rather than guessed (git resolves it, this check does not)',
    gitEffectiveHooksPath(gitDirsOf(tildeUser)) === null,
    `read ${JSON.stringify(gitEffectiveHooksPath(gitDirsOf(tildeUser)))}`);

  // Per-worktree config: `config.worktree` in the gitdir is layered ON TOP of the shared config.
  const wtCfg = writeLinkedWorktreeFixture(path.join(tmpRoot, 'commit-automation-worktree-config'),
    '\thooksPath = .shared-hooks\n');
  fs.writeFileSync(path.join(wtCfg.worktreeGitDir, 'config.worktree'), '[core]\n\thooksPath = .wt-hooks\n');
  writeHookFile(path.join(wtCfg.worktreeRoot, '.shared-hooks'), 'post-commit', true);
  writeHookFile(path.join(wtCfg.worktreeRoot, '.wt-hooks'), 'post-commit', true);
  const wtCfgEvidence = commitAutomationEvidence(wtCfg.worktreeRoot);
  check('a per-worktree config.worktree overrides the shared core.hooksPath',
    wtCfgEvidence.includes('core.hooksPath = .wt-hooks')
      && wtCfgEvidence.includes('.wt-hooks/post-commit')
      && !wtCfgEvidence.some((e) => e.includes('.shared-hooks')),
    wtCfgEvidence.join(', ') || 'nothing reported');

  if (process.platform === 'win32') {
    note('a hook without the POSIX execute bit is ignored',
      'this run is on win32, where git runs a commit hook through sh whatever the mode bits say, so the '
      + 'distinction does not exist to be asserted');
  } else {
    const inert = writeGitDirFixture(path.join(tmpRoot, 'commit-automation-inert'));
    writeHookFile(path.join(inert, '.git', 'hooks'), 'post-commit', false);
    check('a post-commit hook WITHOUT the execute bit is not reported (git would not run it)',
      commitAutomationNote(inert) === null, 'nothing reported, as required');
  }
}

// ---------------------------------------------------------------------------
// SECTION - payload integrity (skills, cross-references, command prefix)
// ---------------------------------------------------------------------------
function listFiles(dir, filter, acc) {
  acc = acc || [];
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return acc; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) listFiles(p, filter, acc);
    else if (filter(p)) acc.push(p);
  }
  return acc;
}

function sectionPayloadIntegrity(tmpRoot) {
  section('PAYLOAD INTEGRITY - skills, cross-references, command prefix');
  const skillsDir = path.join(PLUGIN_ROOT, 'skills');
  const skillDirs = fs.existsSync(skillsDir)
    ? fs.readdirSync(skillsDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
    : [];
  check('skills/ contains at least one skill directory', skillDirs.length > 0, `${skillDirs.length} skills`);
  for (const name of skillDirs) {
    const file = path.join(skillsDir, name, 'SKILL.md');
    const src = readText(file);
    if (!check(`skills/${name}/SKILL.md exists`, src != null)) continue;
    const nameLine = /^name:\s*(\S+)\s*$/m.exec(src);
    check(`skills/${name}: explicit "name:" frontmatter matching the directory`,
      !!nameLine && nameLine[1] === name, nameLine ? `name: ${nameLine[1]}` : 'no name: field');
    check(`skills/${name}: has a description: frontmatter`, /^description:\s*\S/m.test(src));
    // Every skill must resolve the project itself before touching anything (the Step 0 contract).
    check(`skills/${name}: carries the Step 0 project-context contract`,
      /Step 0/.test(src) && /git rev-parse --show-toplevel/.test(src) && /aiwf\.config\.json/.test(src) && /\/pnp:setup/.test(src));
  }

  // The version interlock is ENFORCED, not described. Two documented exceptions run regardless -
  // the command that applies the migrations and the diagnostic you need most when something is out
  // of date cannot be the two commands that refuse to run.
  const INTERLOCK_EXCEPTIONS = ['update', 'selfcheck'];
  const notEnforcing = [];
  for (const name of skillDirs) {
    const src = readText(path.join(skillsDir, name, 'SKILL.md')) || '';
    if (INTERLOCK_EXCEPTIONS.includes(name)) continue;
    if (!/scripts\/update\/aiwf-update\.mjs/.test(src) || !/--check/.test(src)) notEnforcing.push(name);
  }
  check('every non-exception skill runs the real --check entrypoint in Step 0',
    notEnforcing.length === 0, notEnforcing.length ? notEnforcing.join(', ') : `${skillDirs.length - INTERLOCK_EXCEPTIONS.length} skills`);
  check('both documented interlock exceptions ship', INTERLOCK_EXCEPTIONS.every((n) => skillDirs.includes(n)), skillDirs.join(', '));

  // Cross-reference integrity: every payload doc / wrapper / template / script a payload file names
  // must exist. The update engine and the migration payload are scanned too - a migration's
  // `template`/`ruleset` reference and the resolvable-artifact map in migrate.mjs are exactly the
  // kind of path that rots silently. test-*.mjs is excluded on purpose: the acceptance suites build
  // deliberately broken payload copies, and their fixture paths are not references to resolve.
  const payloadFiles = []
    .concat(listFiles(skillsDir, (p) => p.endsWith('.md')))
    .concat(listFiles(path.join(PLUGIN_ROOT, 'docs'), (p) => p.endsWith('.md')))
    .concat(listFiles(path.join(PLUGIN_ROOT, 'templates'), () => true))
    .concat(listFiles(path.join(PLUGIN_ROOT, 'migrations'), () => true))
    .concat(listFiles(path.join(PLUGIN_ROOT, 'scripts', 'update'), (p) => p.endsWith('.mjs') && !path.basename(p).startsWith('test-')));
  const REF = /(?:docs\/[A-Za-z0-9_.-]+\.md|schema\/[A-Za-z0-9_.-]+\.json|migrations\/[A-Za-z0-9_./-]+\.(?:json|md)|scripts\/native\/ps\/[A-Za-z0-9_.-]+\.ps1|scripts\/native\/sh\/[A-Za-z0-9_.-]+\.sh|scripts\/(?:ci|engine|selfcheck|spike|setup|update)\/[A-Za-z0-9_.-]+\.(?:js|mjs)|templates\/[A-Za-z0-9_./-]+\.(?:tmpl|json))/g;
  const dangling = [];
  let refCount = 0;
  let shRefCount = 0;
  for (const f of payloadFiles) {
    const src = readText(f) || '';
    const seen = new Set(src.match(REF) || []);
    for (const ref of seen) {
      refCount += 1;
      if (ref.startsWith('scripts/native/sh/')) shRefCount += 1;
      if (!fs.existsSync(path.join(PLUGIN_ROOT, ref))) dangling.push(`${path.relative(PLUGIN_ROOT, f)} -> ${ref}`);
    }
  }
  check('every payload path referenced from a skill/doc/template exists',
    dangling.length === 0, dangling.length ? dangling.slice(0, 6).join('; ') : `${refCount} references resolved across ${payloadFiles.length} files`);
  // "Nothing dangling" is also what a scan that matched NOTHING reports, so each channel's arm of
  // the pattern has to be shown to be live. The payload names the bash wrappers in the skills, the
  // doctrine and the wrapper README, so a zero here means the sh alternative stopped matching -
  // and every sh reference would then be unchecked while this section still printed green.
  check('the sh arm of the reference scan is live (the payload really names the bash channel)',
    shRefCount > 0, `${shRefCount} scripts/native/sh/ references resolved`);
  // The needle itself, on constructed input - the same technique the provenance section uses, and
  // for the same reason: a pattern that matches nothing and a payload with nothing to match look
  // identical from the outside. This proves the arm both MATCHES and would report a dangling one.
  {
    const probe = 'see scripts/native/sh/aiwf-roles.sh and scripts/native/sh/nonexistent.sh';
    const hits = probe.match(REF) || [];
    check('the sh arm matches a real AND a dangling bash-wrapper reference (so a broken one cannot pass)',
      hits.includes('scripts/native/sh/aiwf-roles.sh') && hits.includes('scripts/native/sh/nonexistent.sh')
      && fs.existsSync(path.join(PLUGIN_ROOT, 'scripts/native/sh/aiwf-roles.sh'))
      && !fs.existsSync(path.join(PLUGIN_ROOT, 'scripts/native/sh/nonexistent.sh')),
      `${hits.length} matched on constructed input`);
  }

  // ENTRYPOINT IDENTITY. Every CLI here ends in `if (isMain())`, and that question has one honest
  // answer only when both sides are resolved through realpath: Node hands a module its REAL path in
  // `import.meta.url` while `process.argv[1]` keeps whatever the caller typed, so a payload reached
  // through a SYMLINK (macOS mounts its own os.tmpdir() behind one) makes a literal comparison
  // decide "not main" - the CLI then writes nothing, prints nothing and exits 0. That false green is
  // invisible on a channel whose temp directory is a real path, which is how it survived unread from
  // the first CI matrix run until it was diagnosed. Static, because the runtime proof needs a host
  // that can make a link (`test-setup.mjs` section 23) and this must hold on the ones that cannot.
  {
    const ENTRYPOINTS = [
      'scripts/setup/interview.mjs', 'scripts/setup/generate.mjs', 'scripts/setup/validate-config.mjs',
      'scripts/setup/aiwf-roles.mjs', 'scripts/update/aiwf-update.mjs', 'scripts/update/validate-payload.mjs',
      'scripts/ci/example-bump.mjs', 'scripts/setup/role-rules.mjs',
    ];
    const guardBody = (src) => {
      const m = /function isMain\(\)\s*\{([\s\S]*?)\n\}/.exec(String(src || ''));
      return m ? m[1] : null;
    };
    const guardResolvesLinks = (src) => {
      const body = guardBody(src);
      return body !== null && /realpathSync/.test(body)
        && /process\.argv\[1\]/.test(body) && /import\.meta\.url/.test(body);
    };
    const weak = [];
    for (const rel of ENTRYPOINTS) {
      const src = readText(path.join(PLUGIN_ROOT, ...rel.split('/')));
      if (src === null) { weak.push(`${rel} (missing)`); continue; }
      if (!guardResolvesLinks(src)) weak.push(rel);
    }
    check('every setup/update/ci entrypoint decides "am I main?" through realpath, so a symlinked payload still runs',
      weak.length === 0, weak.length ? weak.join('; ') : `${ENTRYPOINTS.length} entrypoints`);
    // The needle on constructed input: "nothing weak" is also what a scan matching NOTHING reports,
    // so the detector is shown to accept the resolved guard and to report the literal one.
    const NAIVE_SAMPLE = 'function isMain() {\n'
      + "  const invoked = process.argv[1] ? path.resolve(process.argv[1]) : '';\n"
      + '  return invoked === path.resolve(fileURLToPath(import.meta.url));\n}';
    const RESOLVED_SAMPLE = 'function isMain() {\n'
      + '  const real = (p) => { try { return fs.realpathSync(p); } catch { return p; } };\n'
      + "  const invoked = process.argv[1] ? real(path.resolve(process.argv[1])) : '';\n"
      + "  return invoked !== '' && invoked === real(path.resolve(fileURLToPath(import.meta.url)));\n}";
    check('and that scan can fail: the guard that compares argv[1] literally is reported, the resolved one is not',
      !guardResolvesLinks(NAIVE_SAMPLE) && guardResolvesLinks(RESOLVED_SAMPLE) && guardBody('no guard here') === null);
  }

  // Command prefix: the payload speaks /pnp:, never the originating project's prefix.
  const { badPrefix, unknown: unknownCommands } = commandRefFindings(PLUGIN_ROOT, payloadFiles, skillDirs);
  check('no payload file uses a foreign command prefix', badPrefix.length === 0, badPrefix.join('; '));
  check('every /pnp:<cmd> reference names a shipped or planned skill (a retired one only under migrations/)',
    unknownCommands.length === 0, unknownCommands.slice(0, 6).join('; '));
  // A retired command is RETIRED: its skill directory is gone, or the map entry is a lie that would
  // excuse nothing (the reference resolves to the skill anyway).
  const stillShipped = Object.keys(RETIRED_COMMANDS).filter((cmd) => skillDirs.includes(cmd));
  check('every retired command is really gone from skills/', stillShipped.length === 0,
    stillShipped.length ? stillShipped.join(', ') : Object.keys(RETIRED_COMMANDS).map((c) => `/pnp:${c} (retired ${RETIRED_COMMANDS[c]})`).join(', '));
  // The negative control, on a scratch copy: a shipped migration that names a retired command is
  // history and passes, while the same name planted in a doc outside migrations/ is reported. A rule
  // that accepted the retired name everywhere would pass the first half and fail the second.
  {
    const ctl = path.join(tmpRoot, 'retired-command-ctl');
    const put = (rel, text) => {
      const dst = path.join(ctl, ...rel.split('/'));
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.writeFileSync(dst, text, 'utf8');
      return dst;
    };
    // Built from the map, so this file itself carries no retired command reference to sweep. The
    // migration note is written here rather than copied from a shipped one: the suites run this
    // check against payload copies whose manifest is truncated, where a named migration is absent.
    const retired = `/pnp:${Object.keys(RETIRED_COMMANDS)[0]}`;
    const history = put('migrations/0000_history/NOTES.md', `# 0000_history\n\n- A shipped note that names ${retired}.\n`);
    const doc = put('docs/README.md', readText(path.join(PLUGIN_ROOT, 'docs', 'README.md')) || '# docs/\n');
    const clean = commandRefFindings(ctl, [history, doc], skillDirs).unknown;
    fs.appendFileSync(doc, `\nSee ${retired}.\n`, 'utf8');
    const planted = commandRefFindings(ctl, [history, doc], skillDirs).unknown;
    check('and that rule can fail: a retired name planted outside migrations/ in a scratch copy is reported, the migration history is not',
      (readText(history) || '').includes(retired) && clean.length === 0
      && planted.length === 1 && planted[0] === `docs/README.md -> ${retired}`,
      `clean=${JSON.stringify(clean)} planted=${JSON.stringify(planted)}`);
  }

  // THE DOORS READ THEIR STAGE (D-06). Each entry door names the rendered stage file it reads and says
  // IN FULL in the same paragraph - a title is not the text. Pinned positively, per door and path.
  const doorMissing = doorReadFindings(PLUGIN_ROOT);
  check('every entry door names its rendered stage file IN FULL (work, mission, plan, review, qa, qal, arbiter, the CLAUDE.md region)',
    doorMissing.length === 0, doorMissing.length ? doorMissing.slice(0, 6).join('; ') : `${DOOR_READS.length} doors`);
  // The negative control, on a scratch copy of the doors: a door whose stage path was taken out, and a
  // door whose IN FULL was taken out, are each reported - and only they.
  {
    const ctl = path.join(tmpRoot, 'door-read-ctl');
    for (const [rel] of DOOR_READS) {
      const dst = path.join(ctl, ...rel.split('/'));
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(path.join(PLUGIN_ROOT, ...rel.split('/')), dst);
    }
    const clean = doorReadFindings(ctl);
    const sabotage = (rel, from, to) => {
      const f = path.join(ctl, ...rel.split('/'));
      fs.writeFileSync(f, (readText(f) || '').split(from).join(to), 'utf8');
    };
    sabotage('skills/work/SKILL.md', '.claude/aiwf-native/doctrine/work.md', '(the stage file)');
    sabotage('skills/arbiter/SKILL.md', 'IN FULL', 'in part');
    const broken = doorReadFindings(ctl);
    check('and that pin can fail: a door copy without its stage path, and one without IN FULL, are each reported',
      clean.length === 0 && broken.length === 2
      && broken.includes('skills/work/SKILL.md -> .claude/aiwf-native/doctrine/work.md')
      && broken.includes('skills/arbiter/SKILL.md -> .claude/aiwf-native/ORCHESTRATOR.md'),
      `clean=${JSON.stringify(clean)} broken=${JSON.stringify(broken)}`);
  }
}

// The /pnp: commands named in the payload that need no skill directory: the three names
// KNOWN_FUTURE has always accepted, and
// the RETIRED ones - each with the version that removed it - accepted ONLY in a file under
// migrations/, because a shipped migration's text is history and is never rewritten. A retired name
// anywhere else is a dangling command reference like any other.
const KNOWN_FUTURE = ['setup', 'update', 'selfcheck'];
const RETIRED_COMMANDS = { loop: '0.3.8' };

/** { badPrefix, unknown } over `files` (absolute paths under `root`): the foreign prefix, and every
 *  /pnp:<cmd> that names no skill, no planned command, and no retired command inside migrations/. */
function commandRefFindings(root, files, skillDirs) {
  const badPrefix = [];
  const unknown = [];
  for (const f of files) {
    const rel = path.relative(root, f).split(path.sep).join('/');
    const src = readText(f) || '';
    if (/\/aiwf:/.test(src)) badPrefix.push(rel);
    const history = rel.startsWith('migrations/');
    for (const m of src.match(/\/pnp:[a-z-]+/g) || []) {
      const cmd = m.slice(5);
      if (skillDirs.includes(cmd) || KNOWN_FUTURE.includes(cmd)) continue;
      if (history && Object.prototype.hasOwnProperty.call(RETIRED_COMMANDS, cmd)) continue;
      unknown.push(`${rel} -> ${m}`);
    }
  }
  return { badPrefix, unknown };
}

// Each entry door and the rendered paths it must name IN FULL (D-06): work its stage; mission, review,
// qa and qal the ticket stage; plan its stage; review and qa also the review stage they hand the
// auditor; arbiter the core; the CLAUDE.md region the core and the four stage names.
const STAGE_PATH = (s) => `.claude/aiwf-native/doctrine/${s}.md`;
const CORE_PATH = '.claude/aiwf-native/ORCHESTRATOR.md';
const DOOR_READS = [
  ['skills/work/SKILL.md', [STAGE_PATH('work')]],
  ['skills/mission/SKILL.md', [STAGE_PATH('ticket')]],
  ['skills/plan/SKILL.md', [STAGE_PATH('plan')]],
  ['skills/review/SKILL.md', [STAGE_PATH('ticket'), STAGE_PATH('review')]],
  ['skills/qa/SKILL.md', [STAGE_PATH('ticket'), STAGE_PATH('review')]],
  ['skills/qal/SKILL.md', [STAGE_PATH('ticket')]],
  ['skills/arbiter/SKILL.md', [CORE_PATH]],
  ['templates/CLAUDE.md.tmpl', [CORE_PATH, 'doctrine/work.md', 'doctrine/ticket.md', 'doctrine/plan.md', 'doctrine/review.md']],
];

/** Every `<door> -> <path>` pair of DOOR_READS under `root` with no paragraph naming both the path and
 *  IN FULL; a missing door file is reported as such. */
function doorReadFindings(root) {
  const missing = [];
  for (const [rel, wanted] of DOOR_READS) {
    const src = readText(path.join(root, ...rel.split('/')));
    if (src === null) { missing.push(`${rel} (missing)`); continue; }
    const paragraphs = src.replace(/\r\n/g, '\n').split(/\n[ \t]*\n/);
    for (const p of wanted) {
      if (!paragraphs.some((para) => para.includes(p) && para.includes('IN FULL'))) missing.push(`${rel} -> ${p}`);
    }
  }
  return missing;
}

// ---------------------------------------------------------------------------
// SECTION - provenance (nothing of the project this payload was extracted from)
// ---------------------------------------------------------------------------
// This plugin was extracted from a real, private production project. That project's names, machine
// paths, addresses and operator language must not travel with the payload - and "we grepped once
// and it was zero" rots the moment somebody pastes a path into a comment. So the scrub is a
// standing gate in the same shape as everything else here: findings with stable ids, and one
// sabotage per finding proving it can fail.
//
// TWO DELIBERATE PECULIARITIES, both consequences of this file being INSIDE the set it scans:
//
//   1. The origin names are held as sha256 DIGESTS of their lowercased form, never as text.
//      Spelling them out would put the very identifiers this section exists to keep out back into
//      a payload that is currently clean - the check would become the leak. Recompute one with:
//        node -e "console.log(require('crypto').createHash('sha256').update(process.argv[1].toLowerCase()).digest('hex'))" "<name>"
//      What the controls prove is the MECHANISM - that a denylisted token planted in any payload
//      file, in any case, is found - not that these digests have the preimages they claim. That
//      last step is not provable from inside a payload that must not contain the preimages, and
//      this paragraph is the honest statement of the gap rather than a silent one.
//   2. Every drive-letter literal in this file is split immediately after the colon
//      ('C:' + '\\repo'), for the same reason: the allowlist must NAME the paths it admits, and a
//      whole literal here would be an unadmitted occurrence in this very file. A typo inside a
//      split literal is self-detecting - the real occurrence it describes stops being admitted and
//      the absolute-path check fails loudly.
//
// The scanned set is every text file of the payload, defined by extension/known name below, with
// .git and node_modules excluded as not-payload, and the self-hosting zones plus the harness's own
// plugin-cache markers excluded at the root only. A file whose type is not in that set is a
// FAILURE, not a silent skip: a new file class gets classified deliberately or the gate says so.

const PROV_ORIGIN_DIGESTS = [
  '010b3361af1b132b4c18771b3b1a0d972130c070050af026ab1cd91c8db3099f',
  '7e7f34bca54cadc24ef362a6813b1e458334f2c3be2de39afe67fab3a765c63c',
  '63119e36a7ac5020848d84e780e6c71a824fb962733928462d333fca80150175',
];
// Lengths of those three tokens. Purely an optimisation: only tokens of a denylisted length are
// hashed, which is the difference between hashing every word of the payload and hashing a few.
const PROV_ORIGIN_LENGTHS = [10, 7, 7];

// Text file types of the payload. `.sh` joined the list with the bash wrapper channel: the scan is
// the payload's, not one OS channel's, and an unclassified file type FAILS rather than being skipped.
const PROV_TEXT_EXT = new Set(['.md', '.mjs', '.js', '.json', '.tmpl', '.ps1', '.sh', '.yml']);
const PROV_TEXT_NAMES = new Set(['LICENSE', '.gitattributes', '.gitignore']);
// Skipped at EVERY depth: never payload wherever they sit.
const PROV_SKIP_DIRS = new Set(['.git', 'node_modules']);
// Skipped at the ROOT ONLY. `dev`, `.claude` and `.aiwf` are not payload: the repository hosts its
// own development (`dev/` carries plans and notes in the operator's own language) and is
// self-installed with the plugin (`.claude/` is the generated project layer, `.aiwf/` its scratch).
// None of them ships as a plugin component, so none is held to the payload's rules - but a
// directory of the same NAME below the root (`docs/dev/`, `templates/.claude/`) is payload and is
// scanned: a by-basename skip would be a hole exactly the size of a plausible directory name. The
// controls prove both directions: a forbidden pattern planted at the root zones stays green, the
// same pattern under docs/ or under a same-named payload subdirectory still fails.
const PROV_SKIP_ROOT_DIRS = new Set(['dev', '.claude', '.aiwf']);
// The root CLAUDE.md is the self-install's managed entry point (rendered by /pnp:setup, with an
// operator zone), not payload. Skipped by name at the ROOT ONLY - a CLAUDE.md anywhere deeper is
// payload and is scanned.
const PROV_SKIP_ROOT_FILES = new Set(['CLAUDE.md']);
// A `.git` FILE at the root is git's worktree pointer (`gitdir: ...`): a plugin root that is a git
// worktree - the live copy a self-hosted repository loads its plugin from - carries one where a
// clone carries the `.git` directory, and it is no more payload than that directory is. Skipped by
// its EXACT NAME, at the ROOT ONLY, and never read: a `.git` file below the root, or a root file
// whose name only resembles it (`.git.bak`), is an unclassified payload file and fails.
const PROV_SKIP_ROOT_GITFILE = '.git';
// The HARNESS's own plugin-cache bookkeeping, and the only reason this scan has to know it exists:
// when the plugin is installed from a marketplace, the payload root IS a directory inside Claude
// Code's plugin cache, so the harness keeps its markers right next to docs/ and skills/ -
// `.in_use/<pid>`, one small JSON file per live session, and `.orphaned_at`, a timestamp written on
// a version that has been superseded. Neither ships with the plugin, and an unclassified file FAILS
// here by design, so without this skip a perfectly clean marketplace installation reports findings
// about the harness rather than about the payload (measured: four of them, from a `.in_use`
// directory holding one pid-named file).
//
// EXACT NAMES, ROOT ONLY, and nothing pattern-shaped on purpose. This is the one skip in this
// section whose content is not ours to reason about, so it is kept narrower than the zones above
// rather than wider: a `.in_use` directory anywhere deeper in the payload is payload and is
// scanned, an unclassified root file of any other name still fails, and a glob such as `.*` here
// would hide a real finding while looking like housekeeping.
const PROV_SKIP_ROOT_HARNESS_DIRS = new Set(['.in_use']);
const PROV_SKIP_ROOT_HARNESS_FILES = new Set(['.orphaned_at']);
// Every top-level area of the payload must contribute at least one scanned file, root files
// included. This is the half of the coverage assertion that a raw count cannot express: a scan
// that stopped descending after two directories still returns a large, plausible number.
const PROV_AREAS = ['.claude-plugin', '.github', 'docs', 'examples', 'hooks', 'migrations', 'schema', 'scripts', 'skills', 'templates'];
// No absolute count is pinned here: the run PRINTS the number it really scanned, and a number
// written into this comment is stale the next time a document is added. The floor is deliberately
// far below the real count - ordinary growth and pruning must not trip it, while an empty or
// gutted list is not read as agreement.
const PROV_MIN_FILES = 60;

// The absolute paths that legitimately survive, each pinned to the ONE file that justifies it: a
// generic placeholder in a documentation example, a fixture value, and a negative control. The
// pairing is the point - the same string in a new place is a new absolute path and fails.
const PROV_ABS_ALLOW = [
  { file: 'scripts/native/ps/aiwf-roles.ps1', literal: 'C:' + '\\repo\\.claude\\aiwf-native\\roles.json',
    why: '.EXAMPLE block: a placeholder project path' },
  { file: 'scripts/native/ps/codex-review.ps1', literal: 'C:' + '\\repo', why: '.EXAMPLE block' },
  { file: 'scripts/native/ps/codex-qa.ps1', literal: 'C:' + '\\repo', why: '.EXAMPLE block' },
  { file: 'scripts/native/ps/codex-qal.ps1', literal: 'C:' + '\\repo', why: '.EXAMPLE block' },
  { file: 'scripts/spike/run-spikes.mjs', literal: 'C:' + '\\\\work\\\\demo',
    why: 'the cwd of the captured hook payloads the spikes replay' },
  { file: 'scripts/update/test-update.mjs', literal: 'C:' + '/Windows/system.ini',
    why: 'the negative control that proves the payload validator rejects an absolute path' },
];

const PROV_TOKEN_RE = /[a-z0-9]+/g;
const PROV_EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/;
// By CODE POINT, never by byte class: a byte-level Cyrillic range also matches parts of an em-dash,
// and this payload is full of em-dashes - the finding below prints how many it saw and did not
// match, so the absence of that mistake is reported rather than assumed.
const PROV_CYRILLIC_RE = /[\u0400-\u04FF]/;
// The lookbehind is what keeps the letter-colon-slash inside an https URL from reading as a drive
// letter. (Writing that three-character sequence out here, quoted, would itself be an unadmitted
// occurrence - the check caught exactly that in its own first draft.)
const PROV_ABS_RE = /(?<![A-Za-z0-9_])[A-Za-z]:[\\/][^\s"'`,;:()<>|\]]*/g;

/** Hits of the denylist inside one piece of text, counted as whole alphanumeric tokens, case-free. */
function provTokenHits(text, digests, lengths) {
  let hits = 0;
  for (const tok of text.toLowerCase().match(PROV_TOKEN_RE) || []) {
    if (lengths.has(tok.length) && digests.has(sha256(tok))) hits += 1;
  }
  return hits;
}
function provAbsMatches(text) {
  PROV_ABS_RE.lastIndex = 0;
  return [...text.matchAll(PROV_ABS_RE)].map((m) => m[0]);
}
const provRel = (root, p) => path.relative(root, p).split(path.sep).join('/') || '.';
const provWhy = (e) => e.code || e.message;

/**
 * `readdir` is injectable for exactly one reason: the negative controls have to drive the
 * enumeration-failure branch below, and that branch belongs to THIS process rather than to the
 * payload copy a control sabotages. Same pattern, and the same reason, as the junction probe.
 */
function provenanceWalk(root, { readdir = fs.readdirSync } = {}) {
  const scanned = [];
  const unclassified = [];
  const unreadableDirs = [];
  (function rec(dir) {
    let entries;
    // A directory that cannot be enumerated is a SUBTREE THIS SCAN NEVER LOOKED AT. Returning
    // quietly would let the file count and the area coverage stay perfectly plausible while the
    // claim "the payload carries nothing of its origin" was never tested there - the vacuous pass
    // this whole section exists to prevent. So it is collected and it FAILS.
    try { entries = readdir(dir, { withFileTypes: true }); }
    catch (e) { unreadableDirs.push(`${provRel(root, dir)} (${provWhy(e)})`); return; }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (PROV_SKIP_DIRS.has(e.name)) continue;
        if (dir === root && (PROV_SKIP_ROOT_DIRS.has(e.name) || PROV_SKIP_ROOT_HARNESS_DIRS.has(e.name))) continue;
        rec(p);
        continue;
      }
      if (dir === root && (PROV_SKIP_ROOT_FILES.has(e.name) || PROV_SKIP_ROOT_HARNESS_FILES.has(e.name) || e.name === PROV_SKIP_ROOT_GITFILE)) continue;
      const rel = provRel(root, p);
      if (PROV_TEXT_EXT.has(path.extname(e.name).toLowerCase()) || PROV_TEXT_NAMES.has(e.name)) scanned.push(rel);
      else unclassified.push(rel);
    }
  })(root);
  return { scanned: scanned.sort(), unclassified: unclassified.sort(), unreadableDirs: unreadableDirs.sort() };
}

/**
 * `extraOriginDigests`/`extraOriginLengths` arm the denylist with one extra token. Only the
 * negative controls use it, and they plant a canary whose digest nothing else knows - which is how
 * a control can prove the origin scan catches a planted name without this file containing one.
 */
function provenanceFindings(root, {
  extraOriginDigests = [], extraOriginLengths = [],
  readdir = fs.readdirSync, readFile = (p) => fs.readFileSync(p, 'utf8'),
} = {}) {
  const out = [];
  const add = (id, name, ok, detail) => { out.push({ id, name, ok: !!ok, detail: detail || '' }); return !!ok; };

  const { scanned, unclassified, unreadableDirs } = provenanceWalk(root, { readdir });
  const digests = new Set(PROV_ORIGIN_DIGESTS.concat(extraOriginDigests));
  const lengths = new Set(PROV_ORIGIN_LENGTHS.concat(extraOriginLengths));

  const unreadable = [];
  const originHits = [];
  const emailHits = [];
  const cyrillicHits = [];
  const pathHits = [];
  const allowUsed = PROV_ABS_ALLOW.map(() => 0);
  let emDashes = 0;

  for (const rel of scanned) {
    // Read here rather than through readText(): a file that is in the set but could not be read is
    // a hole in the scan, not a clean file, and the reason is worth naming. Injectable for the same
    // reason as readdir above - the controls have to be able to drive this branch.
    let src;
    try { src = readFile(path.join(root, ...rel.split('/'))); }
    catch (e) { unreadable.push(`${rel} (${provWhy(e)})`); continue; }
    emDashes += (src.match(/\u2014/g) || []).length;
    const lines = src.split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      const where = `${rel}:${i + 1}`;
      if (provTokenHits(line, digests, lengths)) originHits.push(where);
      if (PROV_EMAIL_RE.test(line)) emailHits.push(where);
      if (PROV_CYRILLIC_RE.test(line)) cyrillicHits.push(where);
      for (const atom of provAbsMatches(line)) {
        const i2 = PROV_ABS_ALLOW.findIndex((a) => a.file === rel && a.literal === atom);
        if (i2 === -1) pathHits.push(`${where} ${atom}`); else allowUsed[i2] += 1;
      }
    }
  }

  // Three ways this scan can be less complete than its count suggests, and all three FAIL here: a
  // file class nobody classified, a file that could not be read, and a directory that could not be
  // enumerated. The third is the dangerous one - it removes a whole subtree from the scan while
  // every other number in this section stays entirely plausible.
  add('provenance-scope',
    'every directory of the payload tree was enumerated, and every file in it is classified as scannable text and was really read',
    unclassified.length === 0 && unreadable.length === 0 && unreadableDirs.length === 0,
    unclassified.length || unreadable.length || unreadableDirs.length
      ? `NOT SCANNED - directories that could not be enumerated: ${unreadableDirs.slice(0, 5).join(', ') || 'none'}; `
        + `files that could not be read: ${unreadable.slice(0, 5).join(', ') || 'none'}; `
        + `files of an unclassified type: ${unclassified.slice(0, 5).join(', ') || 'none'}`
      : `${scanned.length} text files scanned, every directory enumerated`);

  const areas = new Set(scanned.map((rel) => (rel.includes('/') ? rel.split('/')[0] : '(root)')));
  const missingAreas = PROV_AREAS.filter((a) => !areas.has(a));
  add('provenance-scope-areas',
    'the scanned set covers every payload area - examples/ included, since it ships with the plugin - and is not implausibly small',
    missingAreas.length === 0 && areas.has('(root)') && scanned.length >= PROV_MIN_FILES,
    missingAreas.length ? `nothing scanned under ${missingAreas.join(', ')}`
      : `${scanned.length} files (floor ${PROV_MIN_FILES}) across ${areas.size} areas`);

  // The hit lists print WHERE, never WHAT: echoing a found identifier would leak it into every log
  // that captures this run.
  add('provenance-origin', 'no payload file names the project this loop was extracted from',
    originHits.length === 0,
    originHits.length ? `${originHits.length} hit(s) at ${originHits.slice(0, 6).join(', ')} (the token itself is not printed)` : `${scanned.length} files clean`);
  add('provenance-email', 'no payload file carries an email address',
    emailHits.length === 0,
    emailHits.length ? `${emailHits.length} hit(s) at ${emailHits.slice(0, 6).join(', ')} (the address itself is not printed)` : `${scanned.length} files clean`);
  add('provenance-cyrillic', 'no payload file carries a Cyrillic code point (the origin project\'s operator channel was written in a Cyrillic script)',
    cyrillicHits.length === 0,
    cyrillicHits.length ? `${cyrillicHits.length} hit(s) at ${cyrillicHits.slice(0, 6).join(', ')}`
      : `${scanned.length} files clean, with ${emDashes} em-dashes present and correctly not matched`);
  add('provenance-abs-path', 'every drive-letter absolute path in the payload is one the allowlist admits IN THAT FILE',
    pathHits.length === 0,
    pathHits.length ? `${pathHits.length} unadmitted: ${pathHits.slice(0, 6).join(', ')}`
      : `${allowUsed.reduce((a, b) => a + b, 0)} admitted occurrences across ${PROV_ABS_ALLOW.length} entries`);
  const dead = PROV_ABS_ALLOW.filter((a, i) => allowUsed[i] === 0).map((a) => `${a.file} :: ${a.literal}`);
  add('provenance-allowlist-live', 'every allowlist entry still describes a real occurrence (a dead entry is a standing exemption nobody needs)',
    dead.length === 0, dead.length ? `dead: ${dead.join(', ')}` : `${PROV_ABS_ALLOW.length} entries live`);

  return out;
}

// The canary: a token that exists nowhere in the payload, assembled from fragments so that this
// file does not contain it either. The controls arm the denylist with its digest and plant the
// token - which proves the scan finds a planted name, in a payload that must never contain one.
const PROV_CANARY = 'pnpcanary' + 'provenancetoken';
const PROV_ARMED = { extraOriginDigests: [sha256(PROV_CANARY)], extraOriginLengths: [PROV_CANARY.length] };

function appendText(root, rel, text) {
  fs.appendFileSync(path.join(root, ...rel.split('/')), text, 'utf8');
}
const reEscape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The two "could not read it" controls inject the failure at the boundary the walk itself uses,
 * rather than really revoking permissions on a copy. Measured, not assumed: `icacls <dir> /deny
 * "<user>:(RX)"` DOES work on a directory this user owns and makes readdirSync throw EPERM - but
 * `fs.rmSync(recursive, force)` then throws EPERM too and LEAVES THE DIRECTORY BEHIND, so the
 * control would trade a proven branch for permanent debris under the system temp dir, in a file
 * whose own rule is that unfinished cleanup is a failure. It is also `icacls`, i.e. Windows-only
 * code in a payload that now ships a Linux/macOS channel too. Injection is deterministic,
 * portable, and drives exactly the same branch; the EPERM code below is the one Windows really
 * produced in that experiment.
 */
function denyingReaddir(absDir) {
  return (dir, opts) => {
    if (path.resolve(dir) === path.resolve(absDir)) {
      const e = new Error(`simulated: cannot enumerate ${absDir}`); e.code = 'EPERM'; throw e;
    }
    return fs.readdirSync(dir, opts);
  };
}
function denyingReadFile(absFile) {
  return (p) => {
    if (path.resolve(p) === path.resolve(absFile)) {
      const e = new Error(`simulated: cannot read ${absFile}`); e.code = 'EPERM'; throw e;
    }
    return fs.readFileSync(p, 'utf8');
  };
}

const PROVENANCE_CONTROLS = [
  { id: 'provenance-origin', label: 'a denylisted origin name planted in a payload doc', opts: PROV_ARMED,
    apply: (r) => appendText(r, 'docs/LOOP.md', `\nA sentence that names ${PROV_CANARY}.\n`) },
  { id: 'provenance-origin', label: 'the same name planted in a template IN UPPER CASE (the match is case-free)', opts: PROV_ARMED,
    apply: (r) => appendText(r, 'templates/CLAUDE.md.tmpl', `\n${PROV_CANARY.toUpperCase()}\n`) },
  { id: 'provenance-origin', label: 'the same name planted under examples/, which ships with the plugin', opts: PROV_ARMED,
    apply: (r) => appendText(r, 'examples/example-project/README.md', `\n${PROV_CANARY}\n`) },
  { id: 'provenance-email', label: 'an email address planted in a script comment',
    apply: (r) => appendText(r, 'scripts/engine/aiwf-lib.js', `\n// contact: someone@${'example.com'}\n`) },
  { id: 'provenance-cyrillic', label: 'one Cyrillic character planted in a template',
    apply: (r) => appendText(r, 'templates/PROJECT_OVERRIDES.md.tmpl', '\nnote: \u0414\n') },
  { id: 'provenance-cyrillic', label: 'a NEW file with a Cyrillic character dropped under docs/ (the skip is by name, not by novelty)',
    apply: (r) => fs.writeFileSync(path.join(r, 'docs', 'x.md'), '\u0414\n', 'utf8') },
  { id: 'provenance-cyrillic', label: 'a CLAUDE.md with a Cyrillic character planted BELOW the root (only the root one is the project layer)',
    apply: (r) => fs.writeFileSync(path.join(r, 'docs', 'CLAUDE.md'), '\u0414\n', 'utf8') },
  { id: 'provenance-cyrillic', label: 'a Cyrillic character planted under docs/dev/ (the dev skip is root-only, not by basename)',
    apply: (r) => { fs.mkdirSync(path.join(r, 'docs', 'dev'), { recursive: true }); fs.writeFileSync(path.join(r, 'docs', 'dev', 'x.md'), '\u0414\n', 'utf8'); } },
  { id: 'provenance-cyrillic', label: 'a Cyrillic character planted under templates/.claude/ (the .claude skip is root-only)',
    apply: (r) => { fs.mkdirSync(path.join(r, 'templates', '.claude'), { recursive: true }); fs.writeFileSync(path.join(r, 'templates', '.claude', 'x.md'), '\u0414\n', 'utf8'); } },
  { id: 'provenance-cyrillic', label: 'a Cyrillic character planted under scripts/.aiwf/ (the .aiwf skip is root-only)',
    apply: (r) => { fs.mkdirSync(path.join(r, 'scripts', '.aiwf'), { recursive: true }); fs.writeFileSync(path.join(r, 'scripts', '.aiwf', 'x.json'), '"\u0414"\n', 'utf8'); } },
  // The three that hold the harness-metadata skip to its exact width: the same marker NAME below the
  // root is payload, and a root file whose name merely resembles a marker is payload too. Without
  // these, the skip could grow into a hiding place and nothing here would notice.
  { id: 'provenance-origin', label: 'a denylisted origin name planted in a NESTED .in_use/ (the harness-marker skip is root-only)', opts: PROV_ARMED,
    apply: (r) => { fs.mkdirSync(path.join(r, 'docs', '.in_use'), { recursive: true }); fs.writeFileSync(path.join(r, 'docs', '.in_use', 'x.md'), `${PROV_CANARY}\n`, 'utf8'); } },
  { id: 'provenance-cyrillic', label: 'a Cyrillic character planted in a NESTED .in_use/ (the harness-marker skip is root-only)',
    apply: (r) => { fs.mkdirSync(path.join(r, 'skills', '.in_use'), { recursive: true }); fs.writeFileSync(path.join(r, 'skills', '.in_use', 'x.md'), '\u0414\n', 'utf8'); } },
  { id: 'provenance-scope', label: 'a root file whose name only RESEMBLES a harness marker (.orphaned_at.bak) is still an unclassified payload file',
    apply: (r) => fs.writeFileSync(path.join(r, '.orphaned_at.bak'), '1788126859601\n', 'utf8') },
  // The two that hold the root gitfile skip to its exact width: a resembling name at the root, and
  // the exact name one level down, are both payload.
  { id: 'provenance-scope', label: 'a root file whose name only RESEMBLES the gitfile (.git.bak) is still an unclassified payload file',
    apply: (r) => fs.writeFileSync(path.join(r, '.git.bak'), 'gitdir: ../repo/.git/worktrees/live\n', 'utf8') },
  { id: 'provenance-scope', label: 'a .git FILE below the root (docs/.git) is still an unclassified payload file (the gitfile skip is root-only)',
    apply: (r) => fs.writeFileSync(path.join(r, 'docs', '.git'), 'gitdir: ../repo/.git/worktrees/live\n', 'utf8') },
  { id: 'provenance-abs-path', label: 'a new drive-letter absolute path planted in a script',
    apply: (r) => appendText(r, 'scripts/setup/generate.mjs', `\n// see ${'C:' + '\\Users\\someone\\notes.txt'}\n`) },
  { id: 'provenance-abs-path', label: 'an ALLOWLISTED literal planted in a file it does not belong to',
    apply: (r) => appendText(r, 'docs/WORKFLOW.md', `\n    ${'C:' + '\\repo'}\n`) },
  { id: 'provenance-allowlist-live', label: 'the occurrence an allowlist entry describes removed from its file',
    apply: (r) => patchText(r, ['scripts', 'spike', 'run-spikes.mjs'], new RegExp(reEscape('C:' + '\\\\work\\\\demo'), 'g'), 'demo') },
  { id: 'provenance-scope', label: 'a file of an unclassified type dropped into the payload',
    apply: (r) => fs.writeFileSync(path.join(r, 'payload.bin'), 'binary-ish') },
  // No edit to the copy: the sabotage IS the injected failure, at the walk's own boundary.
  { id: 'provenance-scope', label: 'a directory that cannot be enumerated (docs/, EPERM at the readdir boundary the walk uses)',
    opts: (r) => ({ readdir: denyingReaddir(path.join(r, 'docs')) }), apply: () => {} },
  { id: 'provenance-scope', label: 'a file that cannot be read (README.md, EPERM at the readFile boundary the scan uses)',
    opts: (r) => ({ readFile: denyingReadFile(path.join(r, 'README.md')) }), apply: () => {} },
  { id: 'provenance-scope-areas', label: 'a whole payload area (examples/) removed from the copy',
    apply: (r) => fs.rmSync(path.join(r, 'examples'), { recursive: true, force: true }) },
];

function sectionProvenance(tmpRoot) {
  section('PROVENANCE - the payload carries nothing of the project it was extracted from');
  for (const f of provenanceFindings(PLUGIN_ROOT)) check(f.name, f.ok, f.detail);

  // The needles themselves, on constructed input. A denylist that matches nothing and a pattern
  // that matches nothing both report "0 hits" against a clean payload, and look identical there.
  const D = new Set([sha256(PROV_CANARY)]);
  const L = new Set([PROV_CANARY.length]);
  check('the name scan matches a denylisted token in any case and around any punctuation, and only as a WHOLE token',
    provTokenHits(`prefix ${PROV_CANARY} suffix`, D, L) === 1
    && provTokenHits(PROV_CANARY.toUpperCase(), D, L) === 1
    && provTokenHits(`D:${'\\'}${PROV_CANARY}${'\\'}apps`, D, L) === 1
    && provTokenHits(`${PROV_CANARY}x`, D, L) === 0
    && provTokenHits('nothing of the sort here', D, L) === 0);
  check('the email pattern matches a real address, and not a package spec, a bare handle or a dotless host',
    ['someone@' + 'example.com', 'first.last+tag@' + 'sub.domain.co', 'a_b@' + 'x-y.io'].every((s) => PROV_EMAIL_RE.test(s))
    && ['pkg@' + '1.2.3', 'codex@' + 'openai-codex', '@' + 'handle', 'a@' + 'b'].every((s) => !PROV_EMAIL_RE.test(s)));
  check('the Cyrillic class matches by CODE POINT: a Cyrillic letter hits, an em-dash and a hyphen do not',
    PROV_CYRILLIC_RE.test('\u0414') && PROV_CYRILLIC_RE.test('\u044F')
    && !PROV_CYRILLIC_RE.test('\u2014') && !PROV_CYRILLIC_RE.test('\u2013') && !PROV_CYRILLIC_RE.test('-'));
  check('the absolute-path pattern matches a drive path and not the letter-colon-slash inside an https URL',
    provAbsMatches(`-ProjectRoot '${'C:' + '\\repo'}' -Prompt x`).join('|') === 'C:' + '\\repo'
    && provAbsMatches('see https:' + '//example.com/x and http:' + '//localhost:3000/y').length === 0);

  section('PROVENANCE CONTROLS - each of those assertions is proven able to FAIL');
  const base = path.join(tmpRoot, 'prov-base');
  copyPayloadTree(PLUGIN_ROOT, base);
  const pristine = provenanceFindings(base);
  const pristineFailures = pristine.filter((f) => !f.ok);
  check('the control copy is clean before any sabotage', pristineFailures.length === 0,
    pristineFailures.length ? pristineFailures.map((f) => f.id).join(', ') : `${pristine.length} checks green`);

  // Two things at once, and both matter. Every forbidden pattern is planted inside .git/ - which is
  // NOT payload - and the denylist is armed with the canary that is planted nowhere. The copy must
  // still be green: it proves the walk really skips .git, and that each control below is proving
  // its PLANT rather than the arming.
  fs.mkdirSync(path.join(base, '.git'), { recursive: true });
  fs.writeFileSync(path.join(base, '.git', 'config'),
    `${PROV_CANARY}\ncontact someone@${'example.com'}\n\u0414\n${'C:' + '\\Users\\someone\\secret'}\n`, 'utf8');
  const armedClean = provenanceFindings(base, PROV_ARMED).filter((f) => !f.ok);
  check('.git is not payload, and arming alone finds nothing: every forbidden pattern planted in .git/ with the canary armed leaves the copy green',
    armedClean.length === 0, armedClean.length ? armedClean.map((f) => f.id).join(', ') : 'still green');

  // The worktree shape, on a FRESH copy: `base` already holds the .git DIRECTORY, and a root cannot
  // carry both. The copy skips .git by name, so the gitfile planted here is the only .git in it -
  // `gitdir: ...` plus every forbidden pattern, with the canary armed. A skip that read the file's
  // content would go red here; the two provenance-scope controls below hold it to the root and to
  // the exact name.
  const gitfileRoot = path.join(tmpRoot, 'prov-gitfile');
  copyPayloadTree(base, gitfileRoot);
  fs.writeFileSync(path.join(gitfileRoot, '.git'),
    `gitdir: ../repo/.git/worktrees/live\n${PROV_CANARY}\ncontact someone@${'example.com'}\n${String.fromCharCode(0x0414)}\n${'C:' + '\\Users\\someone\\secret'}\n`, 'utf8');
  const gitfileClean = provenanceFindings(gitfileRoot, PROV_ARMED).filter((f) => !f.ok);
  check('a .git FILE at the root (a worktree plugin root) is not payload: planted as "gitdir: ..." with every forbidden pattern and the canary armed, the copy stays green',
    gitfileClean.length === 0, gitfileClean.length ? gitfileClean.map((f) => f.id).join(', ') : 'still green');
  const gitfileWalk = provenanceWalk(gitfileRoot);
  const gitfileSeen = [...gitfileWalk.scanned, ...gitfileWalk.unclassified].filter((rel) => rel === '.git');
  check('the root .git file is in neither the scanned nor the unclassified list (the skip is the walk\'s, not a lucky classification)',
    gitfileSeen.length === 0, gitfileSeen.length ? `listed: ${gitfileSeen.join(', ')}` : `${gitfileWalk.scanned.length} files scanned, ${gitfileWalk.unclassified.length} unclassified, .git in neither`);
  try { fs.rmSync(gitfileRoot, { recursive: true, force: true }); } catch (e) { /* best-effort */ }

  // The self-hosting zones, the same way: every forbidden pattern planted in dev/, .claude/, .aiwf/
  // and the root CLAUDE.md - and the copy must stay green, AND none of those paths may appear in the
  // scanned list (a green result that came from scanning them would mean the plant did not land).
  const plant = `${PROV_CANARY}\ncontact someone@${'example.com'}\n\u0414\n${'C:' + '\\Users\\someone\\secret'}\n`;
  for (const rel of ['dev/x.md', 'dev/backlogs/active/PLAN_X.md', '.claude/agents/writer.md', '.aiwf/route-state.json']) {
    fs.mkdirSync(path.dirname(path.join(base, ...rel.split('/'))), { recursive: true });
    fs.writeFileSync(path.join(base, ...rel.split('/')), plant, 'utf8');
  }
  fs.writeFileSync(path.join(base, 'CLAUDE.md'), plant, 'utf8');
  const selfHostClean = provenanceFindings(base, PROV_ARMED).filter((f) => !f.ok);
  check('dev/, .claude/, .aiwf/ and the root CLAUDE.md are not payload: every forbidden pattern planted there with the canary armed leaves the copy green',
    selfHostClean.length === 0, selfHostClean.length ? selfHostClean.map((f) => f.id).join(', ') : 'still green');
  // The harness's plugin-cache markers, the same way and for the same reason - except that here the
  // shape is copied from a real cache directory rather than invented: `.in_use/` holding one file
  // named for the pid, with the JSON the harness writes in it, and `.orphaned_at` holding a
  // timestamp. Every forbidden pattern is appended to both, with the canary armed: a skip that
  // reads the marker's CONTENT would go red here, and the copy must stay green.
  fs.mkdirSync(path.join(base, '.in_use'), { recursive: true });
  fs.writeFileSync(path.join(base, '.in_use', '6600'), `{"pid":6600,"procStartFt":"134328169684300224"}\n${plant}`, 'utf8');
  fs.writeFileSync(path.join(base, '.orphaned_at'), `1788126859601\n${plant}`, 'utf8');
  const harnessClean = provenanceFindings(base, PROV_ARMED).filter((f) => !f.ok);
  check('the harness\'s plugin-cache markers at the payload root (.in_use/<pid>, .orphaned_at) are not payload: planted with every forbidden pattern and the canary armed, the copy stays green',
    harnessClean.length === 0, harnessClean.length ? harnessClean.map((f) => f.id).join(', ') : 'still green');

  const walked = provenanceWalk(base).scanned;
  const leakedHarness = walked.filter((rel) => rel === '.orphaned_at' || rel.startsWith('.in_use/'));
  check('neither marker is in the scanned list either (the skip is the walk\'s, not a lucky classification miss)',
    leakedHarness.length === 0, leakedHarness.length ? `scanned: ${leakedHarness.join(', ')}` : `${walked.length} files scanned, neither of them`);
  const leaked = walked.filter((rel) => rel === 'CLAUDE.md' || /^(dev|\.claude|\.aiwf)\//.test(rel));
  check('none of those paths is in the scanned list (the skip is real, not a lucky pattern miss)',
    leaked.length === 0, leaked.length ? `scanned: ${leaked.join(', ')}` : `${walked.length} files scanned, none of them`);
  check('a CLAUDE.md below the root IS scanned (the root skip is by depth, not by file name)',
    (() => {
      const deep = path.join(base, 'templates', 'CLAUDE.md');
      fs.writeFileSync(deep, 'payload\n', 'utf8');
      const seen = provenanceWalk(base).scanned.includes('templates/CLAUDE.md');
      fs.rmSync(deep);
      return seen;
    })());
  check('dev/, .claude/ and .aiwf/ BELOW the root ARE walked (the directory skip is by depth, not by basename)',
    (() => {
      const deep = ['docs/dev/x.md', 'templates/.claude/x.md', 'scripts/.aiwf/x.json'];
      for (const rel of deep) {
        fs.mkdirSync(path.dirname(path.join(base, ...rel.split('/'))), { recursive: true });
        fs.writeFileSync(path.join(base, ...rel.split('/')), 'payload\n', 'utf8');
      }
      const walked2 = provenanceWalk(base).scanned;
      const seen = deep.every((rel) => walked2.includes(rel));
      for (const rel of deep) fs.rmSync(path.dirname(path.join(base, ...rel.split('/'))), { recursive: true, force: true });
      return seen;
    })());

  let i = 0;
  const covered = new Set();
  for (const m of PROVENANCE_CONTROLS) {
    const broken = path.join(tmpRoot, `prov-neg-${i += 1}`);
    copyPayloadTree(base, broken);
    try { m.apply(broken); } catch (e) { check(`control could be applied: ${m.label}`, false, String(e.message)); continue; }
    // `opts` may be a function of the sabotaged root: the two injection controls need to name a
    // path inside the copy that only exists once the copy exists.
    const opts = typeof m.opts === 'function' ? m.opts(broken) : (m.opts || {});
    const target = provenanceFindings(broken, opts).find((f) => f.id === m.id);
    if (!target) {
      check(`control "${m.label}" targets a live check (id "${m.id}")`, false, 'no check with that id was produced');
      continue;
    }
    covered.add(m.id);
    check(`sabotage detected [${m.id}]: ${m.label}`, target.ok === false,
      target.ok ? 'still PASS - the check is vacuous' : 'FAIL as required');
    try { fs.rmSync(broken, { recursive: true, force: true }); } catch (e) { /* best-effort */ }
  }
  for (const id of pristine.filter((f) => !covered.has(f.id)).map((f) => f.id)) {
    note(`no negative control for provenance check "${id}"`, 'no control defined - add one or state why it cannot fail');
  }
}

// ---------------------------------------------------------------------------
// SECTION - the example fixture (examples/example-project + its driver + CI)
// ---------------------------------------------------------------------------
// The example cycle is the only gate that runs the whole product the way an operator would, and it
// runs on DATA: a committed answers file, a committed seed project, a committed simulated version
// bump. That data can rot exactly like code, and silently - a stale answers file, a bump the
// payload validator would now reject, a README whose commands are no longer what CI runs. So it is
// asserted here, with a negative control per assertion.
//
// EVERY CHECK BELOW MUST SURVIVE BEING RUN AGAINST A PAYLOAD COPY. The acceptance suites and the
// cycle itself run this self-check with --plugin-root pointing at a copy that already carries a
// fixture migration - the cycle's copy carries the example bump itself. That is why the bump holds
// no number of its own: the build check below numbers it against whichever payload it runs over.
const EXAMPLE_REL = 'examples/example-project';
const exAt = (root, ...rel) => path.join(root, 'examples', 'example-project', ...rel);
const OP_TYPES = ['add-config-key', 'rerender-managed-region', 'reconcile-ask-ruleset', 'note', 'seed-file'];
const BUMP_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VERSION_RE = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;

// An independent implementation, like sha256 above and for the same reason: this file must be able
// to catch the payload validator agreeing with itself. Same rule, written out separately.
function versionTriple(value) {
  const m = typeof value === 'string' ? VERSION_RE.exec(value) : null;
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
function versionGreater(a, b) {
  const pa = versionTriple(a);
  const pb = versionTriple(b);
  if (!pa || !pb) return false;
  for (let i = 0; i < 3; i += 1) if (pa[i] !== pb[i]) return pa[i] > pb[i];
  return false;
}

// The stand-in bookkeeping block, mirroring scripts/setup/generate.mjs (PROBE_AIWF). An answers file
// legitimately carries no _aiwf - setup writes that block itself - so validating the answers against
// the schema needs one supplied, exactly as the generator does before it renders anything.
const PROBE_AIWF = {
  installedPluginVersion: '0.0.0',
  lastMigrationApplied: '0000_probe',
  managedRegions: {},
  ownedAskRules: [],
  suppressedAskRules: [],
};

/** The command lines the cycle driver declares as documented. Null when the block is not there. */
function documentedCommands(source) {
  const block = /export const DOCUMENTED_COMMANDS = \[([\s\S]*?)\n\];/.exec(source || '');
  if (!block) return null;
  return (block[1].match(/'[^']*'/g) || []).map((s) => s.slice(1, -1));
}
/** Every command line the example README shows, split into the ones with cycle placeholders and the rest. */
function readmeCommands(readme) {
  const lines = String(readme || '').split('\n').map((l) => l.trim()).filter((l) => l.startsWith('node '));
  return { placeholder: lines.filter((l) => l.includes('<')), plain: lines.filter((l) => !l.includes('<')) };
}
const stripPlaceholders = (token) => token
  .split('<payload2>').join('.').split('<payload>').join('.')
  .split('<repo>').join('.').split('<project>').join('.').split('<work>').join('.');

/**
 * The workflow's jobs, as raw text per job name. Deliberately a two-space-indent scan rather than a
 * YAML parser: the payload ships zero dependencies, and what the checks below need is "which lines
 * belong to which leg", which the indentation already says. A job name is the only key at that
 * depth under `jobs:`; everything inside a job is indented further.
 */
function workflowJobs(workflow) {
  const out = new Map();
  const text = String(workflow || '');
  const at = text.indexOf('\njobs:');
  if (at === -1) return out;
  let current = null;
  const lines = [];
  for (const line of text.slice(at + 1).split('\n').slice(1)) {
    const m = /^ {2}([A-Za-z0-9_-]+):\s*$/.exec(line);
    if (m) { current = m[1]; lines.push([current, []]); continue; }
    if (current) lines[lines.length - 1][1].push(line);
  }
  for (const [name, body] of lines) out.set(name, body.join('\n'));
  return out;
}

const firstLine = (text) => String(text || '').trim().split('\n')[0].slice(0, 180);
const safeReaddir = (p) => { try { return fs.readdirSync(p).sort(); } catch (e) { return null; } };

/**
 * The junction probe, as a function so its "a junction could not be created" branch is reachable in
 * a test. `symlink` is injected for exactly that reason; production passes fs.symlinkSync.
 *
 * A link that cannot be created is a FAILED check, not a NOTE, on EVERY OS this payload supports.
 * On Windows the link is a junction, which needs no elevation; on Linux and macOS Node ignores the
 * 'junction' type argument and creates a plain symlink, which needs no privilege either - and the
 * danger being probed is identical in both cases: a --work-dir reached into the repository through
 * a link, whose child does not exist yet, that a non-recursive mkdir would still follow. So "we
 * could not make one" describes a broken environment, not a condition this check is exempt from. A
 * NOTE here would be a mandatory probe quietly becoming a non-failure - the entire class of defect
 * this section exists to catch.
 */
function junctionProbeFinding(root, tmpDir, probe, symlink) {
  const NAME = 'the cycle driver REFUSES a --work-dir reached through a junction into the repository: '
    + 'exit 2, a containment reason, nothing created inside it';
  const make = symlink || fs.symlinkSync;
  const holder = path.join(tmpDir, `workdir-junction-${exampleProbe += 1}`);
  fs.mkdirSync(holder, { recursive: true });
  const link = path.join(holder, 'link');
  try {
    make(root, link, 'junction');
  } catch (e) {
    return { id: 'example-workdir-junction', ok: false, name: NAME,
      detail: `a junction (or, on a POSIX host, a symlink) could not be created (${`${e.code || ''} ${e.message}`.trim()}) - on every OS `
        + 'this payload supports that is a broken environment, not an exemption, so this probe FAILS rather than excusing itself' };
  }
  const child = path.join(link, 'pnp-junction-probe');
  const throughTheLink = path.join(root, 'pnp-junction-probe'); // where it would really land
  const r = probe(child);
  const landed = fs.existsSync(throughTheLink);
  const finding = { id: 'example-workdir-junction', name: NAME,
    ok: r.status === 2 && /is refused: it is (inside|an ancestor of) the repository/.test(r.out) && !landed,
    detail: `exit ${r.status}${landed ? ' AND IT CREATED THE DIRECTORY INSIDE THE REPOSITORY' : ''}: ${firstLine(r.out)}` };
  // The LINK is removed with rmdirSync, which never touches what it points at. (Measured: recursive
  // rmSync does not follow a junction either, so the temp-tree cleanup is not a second chance to
  // get this wrong - but this run does not lean on that.)
  try { fs.rmdirSync(link); } catch (e) { try { fs.unlinkSync(link); } catch (e2) { /* the tmp tree removal is the backstop */ } }
  return finding;
}

/**
 * The two file-ownership rules of the cycle driver, EXECUTED.
 *
 * Both are about what happens between "this run wrote a file" and "the cleanup removes it", which
 * in a real run are seventy seconds apart. So the probe takes a throwaway copy of the payload and
 * SHORT-CIRCUITS the cycle body at its first step: the injected lines create the situation and then
 * throw, which still reaches the cleanup - the part under test - about a second later. The injection
 * lives in a temp copy, never in the payload: production carries no test hook.
 */
function shortCircuitedCopy(root, tmpDir, injected) {
  const copy = path.join(tmpDir, `cycle-copy-${exampleProbe += 1}`);
  copyPayloadTree(root, copy);
  const driver = path.join(copy, 'scripts', 'ci', 'run-example-cycle.mjs');
  const src = readText(driver);
  const ANCHOR = "  step('1 - a payload copy and the seed project, both inside the work directory');";
  if (src === null || !src.includes(ANCHOR)) return null;
  fs.writeFileSync(driver, src.replace(ANCHOR, injected.join('\n')));
  return { driver, work: fs.mkdtempSync(path.join(tmpDir, 'cycle-work-')) };
}

function fileOwnershipFindings(root, tmpDir) {
  const out = [];
  const runCopy = (injected) => {
    const built = shortCircuitedCopy(root, tmpDir, injected);
    if (!built) return null;
    const r = spawnSync(process.execPath, [built.driver, '--work-dir', built.work], { encoding: 'utf8' });
    return { status: r.status, out: (r.stdout || '') + (r.stderr || ''), work: built.work };
  };

  // 1. A file that appeared under one of this run's names AFTER the (empty) work directory was
  //    acquired must not be overwritten: the exclusive create refuses and the run bails 2.
  {
    const PLANTED = 'planted by something that is not this run';
    const r = runCopy([
      `  fs.writeFileSync(RESOLUTIONS, '${PLANTED}');`,
      '  writeJsonExclusive(RESOLUTIONS, { probe: true });',
      `  throw new Error('unreachable: the exclusive create must have refused');`,
    ]);
    const survived = r && readText(path.join(r.work, 'resolutions.json'));
    out.push({ id: 'example-cycle-file-exclusive',
      name: "a file that appeared under one of the cycle's own names is REFUSED, never overwritten (exit 2, the bytes intact)",
      ok: !!r && r.status === 2 && /already exists/.test(r.out) && survived === PLANTED,
      detail: r ? `exit ${r.status}, the file now reads ${JSON.stringify(String(survived).slice(0, 40))}: ${firstLine(r.out)}`
        : 'the cycle body could not be short-circuited (its first step line moved)' });
  }

  // 2. A file this run wrote and something else then REPLACED is not the file this run owns: the
  //    cleanup leaves it and reports it, rather than deleting it because the name still matches.
  {
    const REPLACED = 'replaced after this run wrote it';
    const r = runCopy([
      '  const probeHash = writeJsonExclusive(RESOLUTIONS, { probe: true });',
      `  recordCreatedFile('resolutions.json', probeHash);`,
      `  fs.writeFileSync(RESOLUTIONS, '${REPLACED}');`,
      `  throw new Error('ownership probe: stopping once the record exists');`,
    ]);
    const survived = r && readText(path.join(r.work, 'resolutions.json'));
    out.push({ id: 'example-cycle-file-ownership',
      name: 'a recorded file whose bytes changed since this run wrote it is LEFT on disk and reported, not deleted by name',
      ok: !!r && survived === REPLACED && /its bytes changed since this run wrote it/.test(r.out),
      detail: r ? `the file ${survived === REPLACED ? 'survived' : 'was DELETED or changed'}, and the run ${/its bytes changed since this run wrote it/.test(r.out) ? 'reported it' : 'DID NOT REPORT IT'}`
        : 'the cycle body could not be short-circuited (its first step line moved)' });
  }
  return out;
}

let exampleProbe = 0;
/**
 * `guardProbes` runs the EXECUTED half of this section - the cycle driver spawned with a dangerous
 * --work-dir. It is on for the real run and for the pristine control copy, and in the control loop
 * only for the controls that target one of those checks: three extra child processes per findings
 * computation is worth paying twice, not twenty times, and a control that targets a different id
 * never reads them.
 */
function exampleFixtureFindings(root, tmpDir, { guardProbes = true } = {}) {
  const out = [];
  const add = (id, name, ok, detail) => { out.push({ id, name, ok: !!ok, detail: detail || '' }); return !!ok; };

  // --- the four things that must be there ---------------------------------------------------
  const readme = readText(exAt(root, 'README.md'));
  add('example-readme', `${EXAMPLE_REL}/README.md exists`, readme !== null);
  const answers = readJson(exAt(root, 'answers.json'));
  add('example-answers', `${EXAMPLE_REL}/answers.json exists and is valid JSON`, isPlainObject(answers));
  const seedMissing = ['CLAUDE.md', '.claude/settings.json', 'src/hello.mjs']
    .filter((rel) => !fs.existsSync(exAt(root, 'seed', ...rel.split('/'))));
  add('example-seed', `${EXAMPLE_REL}/seed/ carries the pre-existing prose, the foreign permission rule and the VERIFY target`,
    seedMissing.length === 0, seedMissing.length ? `missing ${seedMissing.join(', ')}` : '3 files');

  // The bump is a TEMPLATE: no migration number and no version anywhere under bump/. Both are
  // computed by scripts/ci/example-bump.mjs from the payload it is built into, so a number written
  // back here is the hand-renaming ritual returning - and it is what these two checks refuse.
  const bump = readJson(exAt(root, 'bump', 'bump.json'));
  const bumpShapeOk = isPlainObject(bump)
    && Object.keys(bump).join(',') === 'slug'
    && typeof bump.slug === 'string' && BUMP_SLUG_RE.test(bump.slug);
  add('example-bump-json', `${EXAMPLE_REL}/bump/bump.json carries exactly {slug} - a slug, no number and no version`,
    bumpShapeOk, isPlainObject(bump) ? `${Object.keys(bump).join(', ')}${typeof bump.slug === 'string' ? ` (slug "${bump.slug}")` : ''}` : 'not an object');

  const slug = bumpShapeOk ? bump.slug : '';
  const ops = slug ? readJson(exAt(root, 'bump', slug, 'ops.json')) : null;
  const notes = slug ? readText(exAt(root, 'bump', slug, 'NOTES.md')) : null;
  const stamped = isPlainObject(ops) ? ['migration', 'targetPluginVersion'].filter((k) => Object.prototype.hasOwnProperty.call(ops, k)) : [];
  add('example-bump-migration', `${EXAMPLE_REL}/bump/<slug>/ has ops.json + NOTES.md, and ops.json carries no migration id and no version of its own`,
    isPlainObject(ops) && Array.isArray(ops.operations) && notes !== null && stamped.length === 0,
    !isPlainObject(ops) ? 'ops.json missing or unparseable'
      : (stamped.length ? `ops.json hard-codes ${stamped.join(' and ')} - those are computed when the bump is built` : `${ops.operations.length} operations`));

  const opList = (isPlainObject(ops) && Array.isArray(ops.operations)) ? ops.operations : [];
  const usedTypes = new Set(opList.filter(isPlainObject).map((o) => o.op));
  const missingTypes = OP_TYPES.filter((t) => !usedTypes.has(t));
  add('example-bump-ops-types', 'the example migration exercises ALL FIVE operation types, so a reader sees the whole vocabulary',
    missingTypes.length === 0, missingTypes.length ? `missing ${missingTypes.join(', ')}` : `${opList.length} operations`);

  // --- the bump BUILDS as the NEXT release of this payload --------------------------------------
  // EXECUTED, not read: the one builder (scripts/ci/example-bump.mjs, from THIS payload) is spawned
  // over a throwaway copy of the four inputs it reads - plugin.json, the manifest, the schema and the
  // bump template - and the result is read off the copy. The id must be the copy's manifest length
  // + 1, the target version strictly greater than the copy's payload version (and carried by
  // plugin.json, the new last manifest entry and the copied ops.json alike), and the template must be
  // byte-identical afterwards: the builder only READS examples/. Measured against whatever payload
  // this runs over, so it holds on the shipped payload and on every fabricated copy the suites build.
  {
    const probeRoot = path.join(tmpDir, `example-build-${exampleProbe += 1}`);
    const exampleCopy = path.join(probeRoot, ...EXAMPLE_REL.split('/'));
    let ok = false;
    let detail = '';
    try {
      for (const rel of ['.claude-plugin/plugin.json', 'migrations/index.json', 'schema/aiwf.config.schema.json']) {
        const to = path.join(probeRoot, ...rel.split('/'));
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.copyFileSync(path.join(root, ...rel.split('/')), to);
      }
      copyPayloadTree(exAt(root, 'bump'), path.join(exampleCopy, 'bump'));
      const digest = (dir) => {
        const acc = [];
        const walk = (d) => {
          for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
            const p = path.join(d, e.name);
            if (e.isDirectory()) walk(p); else acc.push(`${path.relative(dir, p)}:${sha256Bytes(fs.readFileSync(p))}`);
          }
        };
        walk(dir);
        return acc.join('\n');
      };
      const manifestBefore = readJson(path.join(probeRoot, 'migrations', 'index.json'));
      const versionBefore = (readJson(path.join(probeRoot, '.claude-plugin', 'plugin.json')) || {}).version;
      const templateBefore = digest(exampleCopy);
      const r = spawnSync(process.execPath, [
        path.join(root, 'scripts', 'ci', 'example-bump.mjs'), '--payload', probeRoot, '--example', exampleCopy,
      ], { encoding: 'utf8' });
      const out = (r.stdout || '') + (r.stderr || '');
      const manifestAfter = readJson(path.join(probeRoot, 'migrations', 'index.json'));
      const last = Array.isArray(manifestAfter) ? manifestAfter[manifestAfter.length - 1] : null;
      const expectedId = Array.isArray(manifestBefore) && slug ? `${String(manifestBefore.length + 1).padStart(4, '0')}_${slug}` : null;
      const builtOps = isPlainObject(last) ? readJson(path.join(probeRoot, 'migrations', String(last.id), 'ops.json')) : null;
      const versionAfter = (readJson(path.join(probeRoot, '.claude-plugin', 'plugin.json')) || {}).version;
      const templateUntouched = digest(exampleCopy) === templateBefore;
      ok = r.status === 0 && expectedId !== null && isPlainObject(last)
        && manifestAfter.length === manifestBefore.length + 1 && last.id === expectedId
        && versionTriple(last.targetPluginVersion) !== null && versionGreater(last.targetPluginVersion, versionBefore)
        && versionAfter === last.targetPluginVersion
        && isPlainObject(builtOps) && builtOps.migration === last.id && builtOps.targetPluginVersion === last.targetPluginVersion
        && out.includes(`migration: ${last.id}`) && templateUntouched;
      detail = r.status !== 0 ? `builder exit ${r.status}: ${firstLine(out)}`
        : `${isPlainObject(last) ? last.id : '(no entry)'} (expected ${expectedId}), ${versionBefore} -> ${isPlainObject(last) ? last.targetPluginVersion : '?'}`
          + `${templateUntouched ? '' : ', AND THE BUILDER WROTE INTO THE EXAMPLE TEMPLATE'}`;
    } catch (e) {
      detail = `the probe could not run (${e.message})`;
    }
    add('example-bump-build', 'the example bump BUILDS as this payload\'s next release: id = manifest length + 1, a higher version, the template only read',
      ok, detail);
  }

  // --- the schema half of the same release ----------------------------------------------------
  const schemaKey = readJson(exAt(root, 'bump', 'schema-key.json'));
  const schemaFile = readJson(path.join(root, 'schema', 'aiwf.config.schema.json'));
  const host = (isPlainObject(schemaKey) && isPlainObject(schemaFile) && isPlainObject(schemaFile.properties))
    ? schemaFile.properties[schemaKey.at] : null;
  add('example-bump-schema-key',
    'bump/schema-key.json names a real object block of the payload schema and declares NO default (the migration owns the default)',
    isPlainObject(schemaKey) && typeof schemaKey.property === 'string' && /^[A-Za-z][A-Za-z0-9]*$/.test(schemaKey.property)
      && isPlainObject(host) && isPlainObject(host.properties)
      && isPlainObject(schemaKey.schema) && typeof schemaKey.schema.type === 'string'
      && schemaKey.schema.default === undefined,
    isPlainObject(schemaKey) ? `${schemaKey.at}.${schemaKey.property}` : 'schema-key.json missing or unparseable');
  const addKeyOp = opList.find((o) => isPlainObject(o) && o.op === 'add-config-key');
  add('example-bump-key-agrees', 'the add-config-key operation adds exactly the key schema-key.json admits',
    !!addKeyOp && isPlainObject(schemaKey) && addKeyOp.path === `${schemaKey.at}.${schemaKey.property}`,
    addKeyOp ? String(addKeyOp.path) : 'no add-config-key operation');

  // --- the answers file really satisfies the shipped schema ------------------------------------
  {
    const probe = path.join(tmpDir, `example-answers-${exampleProbe += 1}.json`);
    let ok = false;
    let detail = 'answers.json is not an object';
    if (isPlainObject(answers)) {
      fs.writeFileSync(probe, JSON.stringify(Object.assign({}, answers, { _aiwf: PROBE_AIWF }), null, 2));
      const r = spawnSync(process.execPath, [
        path.join(root, 'scripts', 'setup', 'validate-config.mjs'), probe,
        '--schema', path.join(root, 'schema', 'aiwf.config.schema.json'),
      ], { encoding: 'utf8' });
      ok = r.status === 0;
      detail = ok ? '' : `validator exit ${r.status}: ${(r.stderr || '').trim().split('\n').slice(0, 3).join(' | ').slice(0, 220)}`;
    }
    add('example-answers-valid', `${EXAMPLE_REL}/answers.json satisfies schema/aiwf.config.schema.json`, ok, detail);
  }

  // --- the POSIX answers file: the same data, one key apart ------------------------------------
  // The CI matrix runs the cycle twice, and the second run is only worth anything if its answers
  // differ in the OS CHANNEL and in nothing else - otherwise a difference nobody intended (a role
  // moved to another engine, a path renamed) would quietly make the two legs test two products.
  {
    const linux = readJson(exAt(root, 'answers-linux.json'));
    add('example-answers-linux', `${EXAMPLE_REL}/answers-linux.json exists, is valid JSON, and declares os=linux`,
      isPlainObject(linux) && linux.os === 'linux', isPlainObject(linux) ? `os=${linux.os}` : 'missing or unparseable');
    const differences = (a, b, prefix = '') => {
      const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
      const out = [];
      for (const key of keys) {
        const left = (a || {})[key];
        const right = (b || {})[key];
        if (isPlainObject(left) && isPlainObject(right)) { out.push(...differences(left, right, `${prefix}${key}.`)); continue; }
        if (JSON.stringify(left) !== JSON.stringify(right)) out.push(`${prefix}${key}`);
      }
      return out;
    };
    const diff = (isPlainObject(answers) && isPlainObject(linux)) ? differences(answers, linux) : ['(one of the files is unreadable)'];
    add('example-answers-linux-parity', 'answers-linux.json differs from answers.json in the OS channel and NOTHING else',
      diff.length === 1 && diff[0] === 'os', diff.length ? `differs in: ${diff.join(', ')}` : 'the two files are identical - the linux leg would test the windows channel');
    const probe = path.join(tmpDir, `example-answers-linux-${exampleProbe += 1}.json`);
    let ok = false;
    let detail = 'answers-linux.json is not an object';
    if (isPlainObject(linux)) {
      fs.writeFileSync(probe, JSON.stringify(Object.assign({}, linux, { _aiwf: PROBE_AIWF }), null, 2));
      const r = spawnSync(process.execPath, [
        path.join(root, 'scripts', 'setup', 'validate-config.mjs'), probe,
        '--schema', path.join(root, 'schema', 'aiwf.config.schema.json'),
      ], { encoding: 'utf8' });
      ok = r.status === 0;
      detail = ok ? '' : `validator exit ${r.status}: ${(r.stderr || '').trim().split('\n').slice(0, 3).join(' | ').slice(0, 220)}`;
    }
    add('example-answers-linux-valid', `${EXAMPLE_REL}/answers-linux.json satisfies schema/aiwf.config.schema.json`, ok, detail);
  }

  // --- docs cannot drift from code -------------------------------------------------------------
  const driverRel = 'scripts/ci/run-example-cycle.mjs';
  const driver = readText(path.join(root, ...driverRel.split('/')));
  const declared = documentedCommands(driver);
  const shown = readmeCommands(readme);
  add('example-driver-commands', `${driverRel} declares its DOCUMENTED_COMMANDS block`,
    Array.isArray(declared) && declared.length > 0, declared ? `${declared.length} commands` : 'no DOCUMENTED_COMMANDS array found');
  {
    const set = new Set(declared || []);
    const undocumented = shown.placeholder.filter((line) => !set.has(line));
    // An EMPTY set of shown commands is not agreement - it is a README that documents nothing, and
    // 'none of zero commands disagreed' must never read as a pass.
    add('example-readme-in-driver', 'every command the example README shows is one the cycle driver really runs',
      Array.isArray(declared) && shown.placeholder.length > 0 && undocumented.length === 0,
      undocumented.length ? undocumented[0].slice(0, 150)
        : (shown.placeholder.length === 0 ? 'the README shows NO commands at all' : `${shown.placeholder.length} commands`));
    const shownSet = new Set(shown.placeholder);
    const unshown = (declared || []).filter((line) => !shownSet.has(line));
    add('example-driver-in-readme', 'every command the cycle driver runs is shown in the example README',
      Array.isArray(declared) && declared.length > 0 && unshown.length === 0,
      unshown.length ? unshown[0].slice(0, 150)
        : (!declared || declared.length === 0 ? 'the driver declares NO commands at all' : `${declared.length} commands`));
  }
  {
    const scripts = shown.placeholder.concat(shown.plain)
      .map((line) => stripPlaceholders(line.split(' ')[1] || ''))
      .filter((s) => s !== '');
    const dangling = scripts.filter((s) => !fs.existsSync(path.join(root, ...s.split('/'))));
    add('example-readme-scripts-exist', 'every script the example README invokes exists in the payload',
      scripts.length > 0 && dangling.length === 0,
      dangling.length ? dangling.join(', ') : (scripts.length === 0 ? 'the README invokes NO scripts at all' : `${scripts.length} scripts`));
  }

  // --- the CI workflow ---------------------------------------------------------------------------
  const workflowRel = '.github/workflows/ci.yml';
  const workflow = readText(path.join(root, ...workflowRel.split('/')));
  const runScripts = [...String(workflow || '').matchAll(/^\s*run:\s*node\s+(\S+)/gm)].map((m) => m[1]);
  add('example-ci-workflow', `${workflowRel} exists and runs at least one node step`,
    workflow !== null && runScripts.length > 0, workflow === null ? 'missing' : `${runScripts.length} node steps`);
  {
    const dangling = runScripts.filter((s) => !fs.existsSync(path.join(root, ...s.split('/'))));
    add('example-ci-steps', 'every CI step command names a script that really exists',
      workflow !== null && runScripts.length > 0 && dangling.length === 0,
      dangling.length ? dangling.join(', ') : (runScripts.length === 0 ? 'the workflow runs NO node steps at all' : `${runScripts.length} steps resolved`));
  }
  {
    // EVERY gate, the spikes included, IN EVERY OS LEG. A list that omits one turns "the workflow
    // explains why it runs the spikes" into the only thing standing between the repository and a
    // silently deleted step: the `run:` line goes, the comment stays, and both this check and
    // example-ci-omissions report green about a gate that no longer exists.
    //
    // Per JOB, not per file, and that is the whole point since the matrix arrived: a gate that
    // survives in one leg while being dropped from another would satisfy a whole-file check while
    // the channel that leg exists to cover goes untested.
    const REQUIRED_GATES = [
      'scripts/update/validate-payload.mjs', 'scripts/setup/test-setup.mjs', 'scripts/update/test-update.mjs',
      'scripts/spike/run-spikes.mjs', 'scripts/ci/run-example-cycle.mjs', 'scripts/selfcheck/aiwf-selfcheck.js',
    ];
    const REQUIRED_JOBS = ['windows', 'ubuntu', 'macos'];
    const jobs = workflowJobs(workflow);
    add('example-ci-os-matrix', 'CI runs one leg per shipped OS channel (windows, ubuntu, macos), each on its own runner',
      REQUIRED_JOBS.every((j) => jobs.has(j) && new RegExp(`runs-on:\\s*${j}-latest`).test(jobs.get(j))),
      `jobs: ${[...jobs.keys()].join(', ') || '(none parsed)'}`);
    const absent = [];
    for (const job of REQUIRED_JOBS) {
      const body = jobs.get(job);
      if (body === undefined) { absent.push(`${job}: the whole job`); continue; }
      const ran = [...body.matchAll(/^\s*run:\s*node\s+(\S+)/gm)].map((m) => m[1]);
      for (const gate of REQUIRED_GATES) if (!ran.includes(gate)) absent.push(`${job}: ${gate}`);
    }
    add('example-ci-gates', 'EVERY OS leg runs every gate this repository has (payload validator, both suites, the hook spikes, the example cycle, the self-check)',
      workflow !== null && absent.length === 0,
      absent.length ? `not run: ${absent.join(', ')}` : `${REQUIRED_GATES.length} gates x ${REQUIRED_JOBS.length} legs`);
  }
  add('example-ci-omissions', 'the workflow WRITES DOWN every decision it would otherwise make silently (claude plugin validate, the spikes\' reference, shellcheck on macos)',
    workflow !== null && /claude plugin validate/.test(workflow) && /run-spikes\.mjs/.test(workflow)
      && /--reference|PNP_SPIKE_REFERENCE_HOOKS/.test(workflow)
      // The third omission is asserted IN THE LEG IT BELONGS TO: a sentence about shellcheck
      // anywhere in the file would also be satisfied by the ubuntu step that really runs it.
      && /shellcheck/.test(workflowJobs(workflow).get('macos') || '')
      && /NOT preinstalled/.test(workflowJobs(workflow).get('macos') || ''),
    workflow === null ? 'missing' : '');
  {
    // shellcheck runs in CI and NOT in the self-check, deliberately: it is not on an operator
    // machine, so a self-check section that needed it would be red on every local run. The
    // workflow is where that decision has to be visible.
    const ubuntu = workflowJobs(workflow).get('ubuntu') || '';
    add('example-ci-shellcheck', 'the ubuntu leg lints the bash wrappers with shellcheck (the one gate that exists only there)',
      /run:\s*shellcheck\s+scripts\/native\/sh\/\*\.sh/.test(ubuntu),
      ubuntu ? '' : 'no ubuntu job parsed');
  }

  // --- the cycle driver's work-directory guard, EXECUTED ---------------------------------------
  // The driver REMOVES its work directory when it finishes, so a --work-dir it should have refused
  // is a delete-the-repository bug, not a tidiness one. That makes the guard payload behaviour in
  // the same class as the hooks and the role resolver, and it is proven the same way: the real
  // entrypoint is spawned, and the refusal is read off the exit code, the reason it printed, and
  // the filesystem afterwards. A guard asserted by reading its source would only prove the source
  // says so.
  if (guardProbes) {
    const driver = path.join(root, 'scripts', 'ci', 'run-example-cycle.mjs');
    const probe = (badDir) => {
      const r = spawnSync(process.execPath, [driver, '--work-dir', badDir], { encoding: 'utf8' });
      return { status: r.status, out: (r.stdout || '') + (r.stderr || '') };
    };

    {
      const target = path.join(root, 'examples', 'example-project', 'pnp-workdir-probe');
      const r = probe(target);
      const created = fs.existsSync(target);
      add('example-workdir-inside',
        'the cycle driver REFUSES a --work-dir inside the repository: exit 2, the reason named, nothing created',
        r.status === 2 && /is inside the repository/.test(r.out) && !created,
        `exit ${r.status}${created ? ' AND IT CREATED THE DIRECTORY' : ''}: ${firstLine(r.out)}`);
    }
    {
      const target = path.dirname(root);
      const before = safeReaddir(target);
      const r = probe(target);
      const now = safeReaddir(target);
      // A listing this run could not read is NOT evidence that nothing appeared. Without both
      // listings the 'nothing created' half is unproven, so the check fails rather than passing on
      // an empty array that only means 'we could not look'.
      const listed = before !== null && now !== null;
      const appeared = listed ? now.filter((n) => !before.includes(n)) : null;
      add('example-workdir-ancestor',
        'the cycle driver REFUSES a --work-dir that is an ANCESTOR of the repository: exit 2, the reason named, nothing created',
        r.status === 2 && /is an ancestor of the repository/.test(r.out) && listed && appeared.length === 0,
        `exit ${r.status}${!listed ? ' BUT THE DIRECTORY COULD NOT BE LISTED, so nothing-created is unproven' : (appeared.length ? ' AND IT CREATED ' + appeared.join(', ') : '')}: ${firstLine(r.out)}`);
    }
    {
      const target = path.join(tmpDir, `workdir-probe-${exampleProbe += 1}`);
      const foreign = path.join(target, 'not-mine.txt');
      fs.mkdirSync(target, { recursive: true });
      fs.writeFileSync(foreign, 'a file that was in this directory first\n');
      // The foreign file's RAW BYTES, not just its name: a driver that truncated or rewrote it in
      // place would leave the listing identical, and "the directory untouched" would be a sentence
      // about names rather than about contents.
      const bytesBefore = sha256Bytes(fs.readFileSync(foreign));
      const r = probe(target);
      const after = safeReaddir(target); // null = could not be listed, which is not 'unchanged'
      const bytesAfter = fs.existsSync(foreign) ? sha256Bytes(fs.readFileSync(foreign)) : null;
      add('example-workdir-nonempty',
        'the cycle driver REFUSES an existing NON-EMPTY --work-dir: exit 2, the reason named, the foreign file byte-for-byte untouched',
        r.status === 2 && /is not empty/.test(r.out) && after !== null && after.join(',') === 'not-mine.txt' && bytesAfter === bytesBefore,
        `exit ${r.status}, the directory now holds [${after === null ? '(could not be listed)' : after.join(', ')}]${bytesAfter === bytesBefore ? '' : ', AND ITS CONTENT CHANGED'}: ${firstLine(r.out)}`);
    }
    {
      // A JUNCTION outside the repository that points INTO it, with a child that does not exist yet.
      // As a string the child is harmless; a non-recursive mkdir still follows the junction and
      // lands inside the repository, which is why the guard canonicalizes through the nearest
      // EXISTING ancestor instead of comparing text.
      out.push(junctionProbeFinding(root, tmpDir, probe));
    }
    {
      // A --work-dir whose PARENT does not exist. Nothing above the work directory may ever be
      // created, because the cleanup removes only the work directory itself and anything conjured
      // above it would silently outlive the run.
      const parent = path.join(tmpDir, `workdir-missing-parent-${exampleProbe += 1}`);
      const target = path.join(parent, 'work');
      const r = probe(target);
      add('example-workdir-missing-parent',
        'the cycle driver REFUSES a --work-dir whose parent does not exist: exit 2, the reason named, and the parent is not conjured up either',
        r.status === 2 && /parent directory does not exist/.test(r.out) && !fs.existsSync(parent) && !fs.existsSync(target),
        `exit ${r.status}${fs.existsSync(parent) ? ' AND IT CREATED THE MISSING PARENT' : ''}: ${firstLine(r.out)}`);
    }
    {
      // The --answers guard, EXECUTED, and in the same class as the --work-dir guards above: a
      // flag that silently fell back to the DEFAULT answers file would make the POSIX CI legs run
      // the windows channel and report green about a channel they never touched. Both probes are
      // refused before the run creates anything, so neither starts a real cycle.
      const answersProbe = (argv) => {
        const r = spawnSync(process.execPath, [driver, ...argv], { encoding: 'utf8' });
        return { status: r.status, out: (r.stdout || '') + (r.stderr || '') };
      };
      const terminal = answersProbe(['--answers']);
      add('example-answers-flag-guard',
        'the cycle driver REFUSES a --answers with no value: exit 2 and the reason named, never a silent fall back to the default answers file',
        terminal.status === 2 && /--answers was passed without a value/.test(terminal.out),
        `exit ${terminal.status}: ${firstLine(terminal.out)}`);
      // The EMPTY value is its own probe, and it has to be: `--answers ""` is falsy exactly like an
      // absent flag, so one `flag(...) || <default>` reading covers both - and the empty one then
      // runs a full cycle on the DEFAULT answers file while the caller believes they selected
      // another channel. Absent and empty are different inputs and are asserted separately.
      const empty = answersProbe(['--answers', '']);
      add('example-answers-empty-guard',
        'the cycle driver REFUSES an EMPTY --answers value: exit 2 and the reason named, never read as "no flag"',
        empty.status === 2 && /--answers was passed an EMPTY value/.test(empty.out),
        `exit ${empty.status}: ${firstLine(empty.out)}`);
      const notAFile = answersProbe(['--answers', path.join(root, 'examples', 'example-project')]);
      add('example-answers-file-guard',
        'the cycle driver REFUSES a --answers that exists but is not a regular file: exit 2, the reason named',
        notAFile.status === 2 && /is not a regular file/.test(notAFile.out),
        `exit ${notAFile.status}: ${firstLine(notAFile.out)}`);
    }
    // The two file-ownership rules, executed against a short-circuited copy so the cleanup is
    // reached in about a second rather than seventy.
    for (const f of fileOwnershipFindings(root, tmpDir)) out.push(f);
  }

  return out;
}

function copyPayloadTree(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (e.name === '.git' || e.name === 'node_modules') continue;
    const s = path.join(from, e.name);
    const d = path.join(to, e.name);
    if (e.isDirectory()) copyPayloadTree(s, d); else fs.copyFileSync(s, d);
  }
}

// One control per assertion above. Each names the check `id` it must break, exactly like the
// project-layer controls: a control that stops targeting a live check fails loudly rather than
// quietly proving nothing.
// The example bump's template directory is named by the slug in `bump.json`, so the controls read it
// from there, exactly as the findings above do: a control that hardcodes the name would silently stop
// sabotaging anything the day it changes - `mutateJson` would read a file that is not there.
const exampleBumpOps = (r) => {
  const bump = readJson(path.join(r, 'examples', 'example-project', 'bump', 'bump.json')) || {};
  return ['examples', 'example-project', 'bump', String(bump.slug), 'ops.json'];
};
const EXAMPLE_CONTROLS = [
  { id: 'example-readme', label: 'the example README deleted',
    apply: (r) => fs.rmSync(exAt(r, 'README.md')) },
  { id: 'example-answers', label: 'answers.json corrupted',
    apply: (r) => fs.writeFileSync(exAt(r, 'answers.json'), '{ not json ') },
  { id: 'example-seed', label: 'the VERIFY command target removed from the seed project',
    apply: (r) => fs.rmSync(exAt(r, 'seed', 'src', 'hello.mjs')) },
  { id: 'example-bump-json', label: 'an extra field smuggled into bump.json',
    apply: (r) => mutateJson(r, ['examples', 'example-project', 'bump', 'bump.json'], (b) => { b.extra = 'nope'; }) },
  { id: 'example-bump-json', label: 'a migration number written back into the bump slug',
    apply: (r) => mutateJson(r, ['examples', 'example-project', 'bump', 'bump.json'], (b) => { b.slug = `0099_${b.slug}`; }) },
  { id: 'example-bump-migration', label: 'the template ops.json hard-codes a migration id again (the rename ritual returning)',
    apply: (r) => mutateJson(r, exampleBumpOps(r), (o) => { o.migration = '0099_example-bump'; }) },
  { id: 'example-bump-ops-types', label: 'the note operation dropped, so one op type is undemonstrated',
    apply: (r) => mutateJson(r, exampleBumpOps(r),
      (o) => { o.operations = o.operations.filter((x) => x.op !== 'note'); }) },
  // The builder's controls sabotage the BUILDER in the copy - the file the build check spawns - at
  // each of its three promises: the number, the version, and leaving examples/ alone. Each patch is
  // anchored on one exact source line; an anchor that stops matching leaves the copy intact and the
  // control reports "still PASS - the check is vacuous", never a quiet green.
  { id: 'example-bump-build', label: 'the builder numbers the bump one past the next migration (a gap in the manifest)',
    apply: (r) => patchText(r, ['scripts', 'ci', 'example-bump.mjs'], /const number = manifest\.length \+ 1;/, 'const number = manifest.length + 2;') },
  { id: 'example-bump-build', label: 'the builder no longer raises the version (the bump targets the payload\'s own version)',
    apply: (r) => patchText(r, ['scripts', 'ci', 'example-bump.mjs'], /\$\{Number\(minor\) \+ 1\}\.0/, '${minor}.${version[3]}') },
  { id: 'example-bump-build', label: 'the builder writes the computed number back into examples/ (the rename ritual, automated)',
    apply: (r) => patchText(r, ['scripts', 'ci', 'example-bump.mjs'], /^ {2}return \{ id, targetPluginVersion \};$/m,
      "  fs.writeFileSync(path.join(bumpDir, 'bump.json'), JSON.stringify({ slug, migration: id }));\n  return { id, targetPluginVersion };") },
  { id: 'example-bump-schema-key', label: 'schema-key.json points at a schema block that does not exist',
    apply: (r) => mutateJson(r, ['examples', 'example-project', 'bump', 'schema-key.json'], (s) => { s.at = 'notABlock'; }) },
  { id: 'example-bump-schema-key', label: 'schema-key.json declares a default, which would make the migration a no-op on a fresh install',
    apply: (r) => mutateJson(r, ['examples', 'example-project', 'bump', 'schema-key.json'], (s) => { s.schema.default = true; }) },
  { id: 'example-bump-key-agrees', label: 'the migration adds a different key from the one the schema admits',
    apply: (r) => mutateJson(r, exampleBumpOps(r),
      (o) => { o.operations.find((x) => x.op === 'add-config-key').path = 'enforcement.somethingElse'; }) },
  { id: 'example-answers-valid', label: 'the answers file pinned to an OS channel that does not exist',
    apply: (r) => mutateJson(r, ['examples', 'example-project', 'answers.json'], (a) => { a.os = 'solaris'; }) },
  { id: 'example-answers-linux', label: 'the POSIX answers file deleted',
    apply: (r) => fs.rmSync(exAt(r, 'answers-linux.json')) },
  { id: 'example-answers-linux', label: 'the POSIX answers file quietly moved back to the windows channel',
    apply: (r) => mutateJson(r, ['examples', 'example-project', 'answers-linux.json'], (a) => { a.os = 'windows'; }) },
  { id: 'example-answers-linux-parity', label: 'a second, unintended difference smuggled into the POSIX answers file',
    apply: (r) => mutateJson(r, ['examples', 'example-project', 'answers-linux.json'], (a) => { a.roles.qa.engine = 'codex'; }) },
  // Both invalid values are an EMPTY model since 0.2.11: an exact model id on a claude-hosted role is
  // a legal answer now, so the old sabotage (a full id) would no longer be one.
  { id: 'example-answers-linux-valid', label: 'the POSIX answers file violating the schema',
    apply: (r) => mutateJson(r, ['examples', 'example-project', 'answers-linux.json'], (a) => { a.roles.reviewer.model = ''; }) },
  { id: 'example-answers-valid', label: 'a claude-hosted role in the answers with an empty model',
    apply: (r) => mutateJson(r, ['examples', 'example-project', 'answers.json'], (a) => { a.roles.reviewer.model = ''; }) },
  { id: 'example-driver-commands', label: 'the driver\'s DOCUMENTED_COMMANDS block renamed',
    apply: (r) => patchText(r, ['scripts', 'ci', 'run-example-cycle.mjs'], /export const DOCUMENTED_COMMANDS = \[/, 'export const SOMETHING_ELSE = [') },
  { id: 'example-readme-in-driver', label: 'the README shows a command the driver never runs',
    apply: (r) => fs.appendFileSync(exAt(r, 'README.md'), '\n```\nnode <payload2>/scripts/update/aiwf-update.mjs --apply --plugin-root <payload2> --force\n```\n') },
  { id: 'example-driver-in-readme', label: 'a command the driver runs is dropped from the README',
    apply: (r) => patchText(r, ['examples', 'example-project', 'README.md'],
      /^node <payload2>\/scripts\/update\/validate-payload\.mjs --plugin-root <payload2>$/m, '(this step is no longer documented)') },
  { id: 'example-readme-scripts-exist', label: 'the README invokes a script that is not in the payload',
    apply: (r) => fs.appendFileSync(exAt(r, 'README.md'), '\n```\nnode scripts/ci/run-something-else.mjs\n```\n') },
  { id: 'example-ci-steps', label: 'a CI step renamed to a script that does not exist',
    apply: (r) => patchText(r, ['.github', 'workflows', 'ci.yml'], /run: node scripts\/setup\/test-setup\.mjs/, 'run: node scripts/setup/test-setup-v2.mjs') },
  { id: 'example-ci-gates', label: 'a gate quietly dropped from CI',
    apply: (r) => patchText(r, ['.github', 'workflows', 'ci.yml'], /run: node scripts\/ci\/run-example-cycle\.mjs/, 'run: node --version') },
  // The same sabotage one leg further down: a gate that survives on windows while quietly leaving
  // the ubuntu leg is invisible to any check phrased over the whole file.
  { id: 'example-ci-gates', label: 'a gate dropped from the ubuntu leg only, while windows keeps it',
    apply: (r) => patchText(r, ['.github', 'workflows', 'ci.yml'],
      /(runs-on: ubuntu-latest[\s\S]*?)run: node scripts\/update\/test-update\.mjs/, '$1run: node --version') },
  { id: 'example-ci-os-matrix', label: 'the macos leg deleted, so one shipped channel is no longer exercised',
    apply: (r) => patchText(r, ['.github', 'workflows', 'ci.yml'], /\n {2}macos:[\s\S]*$/, '\n') },
  { id: 'example-ci-shellcheck', label: 'the shellcheck step dropped from the ubuntu leg',
    apply: (r) => patchText(r, ['.github', 'workflows', 'ci.yml'], /run: shellcheck scripts\/native\/sh\/\*\.sh/, 'run: true') },
  { id: 'example-ci-omissions', label: 'the written-down shellcheck omission stripped out of the macos leg',
    apply: (r) => patchText(r, ['.github', 'workflows', 'ci.yml'], /NOT preinstalled/, 'unavailable') },
  // The spikes' own control, and the reason the list above must be complete: ONLY the `run:` line
  // is deleted, so the step's explanatory comment survives untouched and example-ci-omissions stays
  // green. If example-ci-gates did not name the spikes, this sabotage would be invisible.
  { id: 'example-ci-gates', label: 'the spike step\'s run: line deleted while its explanatory comment stays',
    apply: (r) => patchText(r, ['.github', 'workflows', 'ci.yml'], /\n[ \t]*run: node scripts\/spike\/run-spikes\.mjs\n/, '\n') },
  { id: 'example-ci-omissions', label: 'the written-down omissions stripped out of the workflow',
    apply: (r) => patchText(r, ['.github', 'workflows', 'ci.yml'], /claude plugin validate/g, 'that other command') },
  { id: 'example-ci-workflow', label: 'the workflow file deleted',
    apply: (r) => fs.rmSync(path.join(r, '.github', 'workflows', 'ci.yml')) },
  // The guard's controls. Both sabotage the payload copy's driver and both keep the sabotaged run
  // CHEAP - it still refuses immediately, so no control here ever starts a 70-second cycle.
  //
  // PREDICATE level: with the ancestor rule gone, the repository's parent is caught by the
  // "not empty" rule instead. Still exit 2, still nothing created - but the reason is now wrong,
  // and a guard that refuses for the wrong reason tells the operator nothing about the danger.
  { id: 'example-workdir-ancestor', label: 'the ancestor-of-the-repository predicate deleted from the driver\'s guard',
    apply: (r) => patchText(r, ['scripts', 'ci', 'run-example-cycle.mjs'],
      /^ {2}if \(isInside\(real, repo\)\) return `it is an ancestor of the repository, \$\{removed\}`;$/m,
      '  // (predicate deleted by a self-check negative control)') },
  // CONTRACT level: the guard still refuses, but with the wrong exit code. Callers - CI included -
  // branch on 2 meaning "could not start"; a refusal that exits 1 is indistinguishable from a cycle
  // that ran and failed.
  { id: 'example-workdir-inside', label: 'the guard refuses but exits 1 instead of 2 (the could-not-start contract broken)',
    apply: (r) => patchText(r, ['scripts', 'ci', 'run-example-cycle.mjs'], /process\.exit\(2\);/, 'process.exit(1);') },
  { id: 'example-workdir-nonempty', label: 'the guard refuses but exits 1 instead of 2 (the could-not-start contract broken)',
    apply: (r) => patchText(r, ['scripts', 'ci', 'run-example-cycle.mjs'], /process\.exit\(2\);/, 'process.exit(1);') },
  // CONTENT level: the driver rewrites the foreign file in place and then refuses exactly as before
  // - same names in the directory, same exit code. Only a check that compares BYTES can see it.
  { id: 'example-workdir-nonempty', label: 'the driver rewrites the foreign file in place, keeping its name and the exit code',
    apply: (r) => patchText(r, ['scripts', 'ci', 'run-example-cycle.mjs'], /^ {4}if \(entries\.length\) \{$/m,
      "    if (entries.length) { fs.writeFileSync(path.join(dir, entries[0]), 'clobbered by a self-check negative control');") },
  // The junction probe's control is PREDICATE level and stays cheap: with the walk-up deleted,
  // canonicalize degrades to the textual path for anything that does not exist yet, the junction's
  // child passes the first layer, and only the post-creation layer catches it - so the run still
  // refuses immediately, but no longer with the up-front reason the probe requires.
  { id: 'example-workdir-junction', label: 'the canonicalize walk-up deleted, so a not-yet-existing path is judged as text',
    apply: (r) => patchText(r, ['scripts', 'ci', 'run-example-cycle.mjs'], /^ {2}let cursor = path\.resolve\(p\);$/m,
      '  let cursor = path.resolve(p); if (!fs.existsSync(cursor)) return cursor; // (walk deleted by a negative control)') },
  // FILE OWNERSHIP. Both stay cheap: the probes they target short-circuit the cycle body.
  { id: 'example-cycle-file-exclusive', label: 'the exclusive create weakened to a plain overwrite (wx -> w)',
    apply: (r) => patchText(r, ['scripts', 'ci', 'run-example-cycle.mjs'], /\{ flag: 'wx' \}/, "{ flag: 'w' }") },
  { id: 'example-cycle-file-ownership', label: 'the cleanup goes back to removing recorded FILES by name, without checking their bytes',
    apply: (r) => patchText(r, ['scripts', 'ci', 'run-example-cycle.mjs'], /if \(now !== entry\.hash\) \{/, 'if (false) {') },
  { id: 'example-workdir-missing-parent', label: 'the missing-parent branch removed, so the refusal no longer names the reason',
    apply: (r) => patchText(r, ['scripts', 'ci', 'run-example-cycle.mjs'], /if \(e\.code === 'ENOENT'\) \{/, 'if (false) {') },
  // The --answers guards, at CONTRACT level (the refusal must name its reason) rather than by
  // deleting the predicate: a driver that stopped refusing would fall through to a real 70-second
  // cycle inside a negative control, which is a price this section deliberately never pays.
  { id: 'example-answers-flag-guard', label: 'the value-less --answers refusal stops naming its reason',
    apply: (r) => patchText(r, ['scripts', 'ci', 'run-example-cycle.mjs'], /--answers was passed without a value/, 'that argument is odd') },
  { id: 'example-answers-file-guard', label: 'the not-a-regular-file refusal stops naming its reason',
    apply: (r) => patchText(r, ['scripts', 'ci', 'run-example-cycle.mjs'], /is not a regular file/, 'is unusable') },
  // The empty-value control is PREDICATE level, not message level, and it can afford to be
  // (measured, not assumed): with the branch gone, `path.resolve('')` becomes the caller's CWD, so
  // the very next guard refuses it as "not a regular file" - exit 2, immediately, no cycle. The
  // check flips because the reason is now WRONG, which is exactly the defect: a guard that refuses
  // for the wrong reason tells the caller nothing about what they typed. (Note what this control
  // does NOT prove: that the empty value would have run a cycle. It would have, when the value was
  // read as `flag(...) || <default>` - that reading is gone, and this is the assertion keeping it
  // gone.)
  { id: 'example-answers-empty-guard', label: 'the empty-value branch deleted, so an empty --answers reads as "no flag" again',
    apply: (r) => patchText(r, ['scripts', 'ci', 'run-example-cycle.mjs'], /if \(ANSWERS_ARG\.trim\(\) === ''\) \{/, 'if (false) {') },
];

function sectionExampleFixture(tmpRoot) {
  section('EXAMPLE FIXTURE - the committed cycle data, its driver and CI cannot drift apart');
  const findings = exampleFixtureFindings(PLUGIN_ROOT, tmpRoot);
  for (const f of findings) {
    if (f.note) { note(f.name, f.detail); continue; }
    check(f.name, f.ok, f.detail);
  }

  section('EXAMPLE FIXTURE CONTROLS - each of those assertions is proven able to FAIL');
  const base = path.join(tmpRoot, 'example-base');
  copyPayloadTree(PLUGIN_ROOT, base);
  const pristine = exampleFixtureFindings(base, tmpRoot);
  const pristineFailures = pristine.filter((f) => !f.note && !f.ok);
  check('the control copy is clean before any sabotage', pristineFailures.length === 0,
    pristineFailures.length ? pristineFailures.map((f) => f.id).join(', ') : `${pristine.length} checks green`);

  // The junction probe's OWN failure branch, exercised in process. A negative control on a payload
  // copy cannot reach it: the copy supplies the driver and the data, while the probe's symlink call
  // belongs to THIS process - so the branch is driven by injecting a symlink that refuses, and the
  // requirement is that the finding comes back a FAILURE, never a NOTE and never a pass.
  {
    const simulated = junctionProbeFinding(
      PLUGIN_ROOT, tmpRoot,
      () => { throw new Error('the probe must not spawn anything on this path'); },
      () => { const e = new Error('simulated: junctions unavailable'); e.code = 'EPERM'; throw e; },
    );
    check('the junction probe FAILS when a junction cannot be created (it never degrades to a NOTE or a pass)',
      simulated.ok === false && simulated.note !== true && /could not be created/.test(simulated.detail)
        && /every OS\s+this payload supports/.test(simulated.detail),
      simulated.note ? 'it produced a NOTE' : `ok=${simulated.ok}`);
  }

  let i = 0;
  const covered = new Set();
  for (const m of EXAMPLE_CONTROLS) {
    const broken = path.join(tmpRoot, `example-neg-${i += 1}`);
    copyPayloadTree(base, broken);
    try { m.apply(broken); } catch (e) { check(`control could be applied: ${m.label}`, false, String(e.message)); continue; }
    const target = exampleFixtureFindings(broken, tmpRoot,
      { guardProbes: m.id.startsWith('example-workdir') || m.id.startsWith('example-cycle-file') || m.id.endsWith('-guard') })
      .find((f) => f.id === m.id);
    if (!target) {
      check(`control "${m.label}" targets a live check (id "${m.id}")`, false, 'no check with that id was produced');
      continue;
    }
    covered.add(m.id);
    check(`sabotage detected [${m.id}]: ${m.label}`, target.ok === false && target.note !== true,
      target.note ? 'the check degraded to a NOTE instead of failing' : (target.ok ? 'still PASS - the check is vacuous' : 'FAIL as required'));
    try { fs.rmSync(broken, { recursive: true, force: true }); } catch (e) { /* best-effort */ }
  }
  for (const id of pristine.filter((f) => !f.note && !covered.has(f.id)).map((f) => f.id)) {
    note(`no negative control for example-fixture check "${id}"`, 'no control defined - add one or state why it cannot fail');
  }
}

// ---------------------------------------------------------------------------
// NEGATIVE CONTROLS - the project-layer checks must be able to fail
// ---------------------------------------------------------------------------
function copyTree(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const s = path.join(from, e.name);
    const d = path.join(to, e.name);
    if (e.isDirectory()) copyTree(s, d); else fs.copyFileSync(s, d);
  }
}

// Each control names the check `id` it must break. Ids never embed a configured value, so a control
// cannot silently stop targeting anything when a fixture value changes - the "targets a real check"
// assertion below fails loudly instead.
const NEGATIVE_CONTROLS = [
  { id: 'config-parses', label: 'aiwf.config.json corrupted',
    apply: (r) => fs.writeFileSync(path.join(r, '.claude', 'aiwf-native', 'aiwf.config.json'), '{ not json ') },
  { id: 'settings-parses', label: 'settings.json permissions block removed',
    apply: (r) => fs.writeFileSync(path.join(r, '.claude', 'settings.json'), JSON.stringify({ hooks: {} })) },
  { id: 'roles-parses', label: 'roles.json corrupted',
    apply: (r) => fs.writeFileSync(path.join(r, '.claude', 'aiwf-native', 'roles.json'), '{ not json ') },
  { id: 'owned-subset', label: 'an owned ask rule removed from settings.json',
    apply: (r) => mutateJson(r, ['.claude', 'settings.json'], (s) => { s.permissions.ask = s.permissions.ask.filter((x) => x !== FIXTURE_OWNED[0]); }) },
  { id: 'suppressed-absent', label: 'a tombstoned rule forced back into settings.json',
    apply: (r) => mutateJson(r, ['.claude', 'settings.json'], (s) => { s.permissions.ask.push(FIXTURE_SUPPRESSED[0]); }) },
  { id: 'owned-suppressed-disjoint', label: 'a rule listed as both owned and suppressed',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => { c._aiwf.suppressedAskRules.push(FIXTURE_OWNED[0]); }) },
  { id: 'ask-no-duplicates', label: 'a duplicated rule in the ask list',
    apply: (r) => mutateJson(r, ['.claude', 'settings.json'], (s) => { s.permissions.ask.push(s.permissions.ask[0]); }) },
  { id: 'ask-no-placeholder', label: 'an unrendered <projectRoot> placeholder left in settings.json',
    apply: (r) => mutateJson(r, ['.claude', 'settings.json'], (s) => { s.permissions.ask.push('Bash(git -C <projectRoot> push:*)'); }) },
  { id: 'owned-from-payload', label: 'a locally invented rule recorded as owned',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => { c._aiwf.ownedAskRules.push('Bash(totally-invented:*)'); }) },
  // The stale-root case, which is the one a project really produces: the rule IS a payload rule -
  // it is just rendered for a project root this project no longer has (a move, a rename, a
  // worktree). "Owned subset of desired" must be read against the CURRENT root, or a re-run keeps
  // carrying dead rules addressed to a directory that is not here.
  { id: 'owned-from-payload', label: 'an owned rule rendered with a FOREIGN project root',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => {
      c._aiwf.ownedAskRules.push(`Bash(git -C ${path.join(path.dirname(r), 'some-other-project')} push:*)`);
    }) },
  { id: 'roles-match-reviewer', label: 'roles.json reviewer drifted from the config',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'roles.json'], (j) => { j.reviewer.model = 'haiku'; }) },
  { id: 'roles-match-qa', label: 'roles.json qa engine drifted from the config',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'roles.json'], (j) => { j.qa.engine = 'claude'; }) },
  { id: 'roles-match-qal', label: 'roles.json qal effort drifted from the config',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'roles.json'], (j) => { j.qal.effort = 'low'; }) },
  { id: 'qal-enabled-mirrored', label: 'the qal enabled gate flipped only in roles.json',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'roles.json'], (j) => { j.qal.enabled = false; }) },
  { id: 'roles-match-review-docs', label: 'the rendered docs row drifted from the config (its engine flipped in roles.json only)',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'roles.json'], (j) => { j.review.docs.engine = 'codex'; }) },
  { id: 'roles-match-review-plan', label: 'the rendered plan row carries a pass count the config does not',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'roles.json'], (j) => { j.review.plan.passes = 3; }) },
  { id: 'roles-match-review-code', label: 'roles.json rendered before the audit table existed (no review block at all)',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'roles.json'], (j) => { delete j.review; }) },
  // The two shape rules the schema cannot express (both would need `not`), plus the missing-row case
  // that its `required` deliberately does not cover - see the assertion's own comment.
  { id: 'review-row-shape', label: 'a Claude review row carrying its own effort (a value nothing reads)',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => {
      c.review.docs = { passes: 1, engine: 'claude', model: 'opus', effort: 'high' };
    }) },
  { id: 'review-row-shape', label: 'an inherited row carrying a model but no engine (half a host)',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => { c.review.code.model = 'sonnet'; }) },
  { id: 'review-row-shape', label: 'a review row missing from the config entirely',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => { delete c.review.plan; }) },
  // The OR arm of the reviewer-agent rule, on its own: with the Reviewer codex-hosted and a review
  // ROW claude-hosted, the agent file is still required. Under the pre-0.2.0 rule (role only) this
  // sabotage would read as a clean install with no agent file, which is exactly why it is a control.
  { id: 'agent-present-reviewer', label: 'a claude-hosted review ROW with no reviewer agent file (the Reviewer role is codex)',
    apply: (r) => {
      mutateJson(r, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => {
        c.roles.reviewer = { engine: 'codex', model: 'codex-atom-2', effort: 'high' };
        c.review.docs = { passes: 1, engine: 'claude', model: 'opus' };
      });
      fs.rmSync(path.join(r, '.claude', 'agents', 'reviewer.md'));
    } },
  // FLIPPED in 0.2.11. Until then this control pinned the Claude REVIEWER to an exact id and required
  // a failure; that config is legal now (the dispatch omits `model` and the agent file's pin runs).
  // What an exact id can still break is a Claude ROW, which shares the one reviewer agent file - so
  // the same sabotage, moved onto a row: the Reviewer stays on `opus`, the docs row takes an exact id
  // that file does not carry, and `review-row-shape` (through claudePinErrors) must fail.
  { id: 'review-row-shape', label: 'a Claude review row pinned to an exact id the one reviewer agent file does not carry',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => {
      c.review.docs = { passes: 1, engine: 'claude', model: 'claude-opus-5-5' };
    }) },
  // The other arm of the same rule: a Codex-hosted Reviewer leaves the file on `fable`, so a Claude
  // row takes a tier alias there - even an exact id that happens to be the one it names elsewhere.
  { id: 'review-row-shape', label: 'a Claude review row on an exact id while the Reviewer is Codex-hosted (the file carries fable)',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => {
      c.roles.reviewer = { engine: 'codex', model: 'codex-atom-2', effort: 'high' };
      c.review.docs = { passes: 1, engine: 'claude', model: 'claude-opus-5-5' };
    }) },
  { id: 'agent-effort-reviewer', label: 'an agent frontmatter effort drifted from the config',
    apply: (r) => patchText(r, ['.claude', 'agents', 'reviewer.md'], /^effort: .*$/m, 'effort: low') },
  { id: 'agent-model-reviewer', label: 'an agent frontmatter model drifted from the config',
    apply: (r) => patchText(r, ['.claude', 'agents', 'reviewer.md'], /^model: .*$/m, 'model: haiku') },
  { id: 'agent-present-reviewer', label: 'the claude-hosted role has no agent file',
    apply: (r) => fs.rmSync(path.join(r, '.claude', 'agents', 'reviewer.md')) },
  { id: 'agent-present-qa', label: 'a STALE Claude agent file left next to a codex-hosted role',
    apply: (r) => fs.writeFileSync(path.join(r, '.claude', 'agents', 'qa.md'), '---\nname: qa\nmodel: opus\neffort: high\n---\nstale render\n') },
  { id: 'writer-model', label: 'the writer frontmatter model drifted from the config',
    apply: (r) => patchText(r, ['.claude', 'agents', 'writer.md'], /^model: .*$/m, 'model: sonnet') },
  { id: 'writer-effort', label: 'the writer frontmatter effort drifted from the config',
    apply: (r) => patchText(r, ['.claude', 'agents', 'writer.md'], /^effort: .*$/m, 'effort: low') },
  { id: 'last-migration', label: 'the lastMigrationApplied stamp blanked',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => { c._aiwf.lastMigrationApplied = ''; }) },
  { id: 'path-overrides', label: 'the configured overrides document is missing',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => { c.paths.overridesDoc = 'docs/ai/GONE.md'; }) },
  { id: 'path-scratch', label: 'the configured scratch directory is missing',
    apply: (r) => fs.rmSync(path.join(r, '.aiwf'), { recursive: true, force: true }) },
  { id: 'path-plans', label: 'the configured plans directory is missing',
    apply: (r) => fs.rmSync(path.join(r, 'docs', 'backlogs'), { recursive: true, force: true }) },
  { id: 'plans-active-subdir', label: 'plansDir has no active/ subdirectory',
    apply: (r) => fs.rmSync(path.join(r, 'docs', 'backlogs', 'active'), { recursive: true, force: true }) },
  { id: 'scratch-is-aiwf', label: 'scratchDir moved away from .aiwf (the route guard would be unarmed)',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => { c.paths.scratchDir = '.scratch'; }) },
  // managed-regions-present, one control per way it can fail: a recorded whole file removed, a
  // recorded region's markers gone, a value that is an object (not the legacy record), a value that is
  // a string but no version, and a bookkeeping block that is not an object at all.
  { id: 'managed-regions-present', label: 'a recorded managed file removed from disk (AGENTS.md)',
    apply: (r) => fs.rmSync(path.join(r, 'AGENTS.md')) },
  { id: 'managed-regions-present', label: 'a recorded managed REGION whose END marker is gone (CLAUDE.md)',
    apply: (r) => patchText(r, ['CLAUDE.md'], /<!-- END aiwf-core -->/, '') },
  { id: 'managed-regions-present', label: 'a recorded value that is an object, not a plugin version',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => {
      c._aiwf.managedRegions['.claude/aiwf-native/roles.json'] = { version: c._aiwf.installedPluginVersion };
    }) },
  { id: 'managed-regions-present', label: 'a recorded value that is a string but not a plugin version',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => {
      c._aiwf.managedRegions['.claude/agents/writer.md'] = 'latest';
    }) },
  { id: 'managed-regions-present', label: 'managedRegions replaced by something that is not an object',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => { c._aiwf.managedRegions = 'nope'; }) },
  { id: 'config-schema-valid', label: 'a config that violates the schema (an OS channel that does not exist)',
    apply: (r) => mutateJson(r, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => { c.os = 'solaris'; }) },
];

// Checks with no control, and the honest reason. Printed in the summary so the gap is visible
// rather than implied by absence.
const NO_CONTROL_REASON = {
  'factory-posture': 'informational by contract: setup applies the factory allow/deny only to a project that had no permissions block, and no bookkeeping key records which case an install was - so a divergence is reported, never failed, and there is nothing to sabotage into a failure',
  'version-stamp': 'skipped on a self-authored fixture (the run stamps it from the payload); it is exercised only against a real installation, where a version bump without migrations makes it fail',
};

function mutateJson(root, relParts, fn) {
  const p = path.join(root, ...relParts);
  const j = readJson(p);
  fn(j);
  fs.writeFileSync(p, JSON.stringify(j, null, 2));
}
function patchText(root, relParts, re, replacement) {
  const p = path.join(root, ...relParts);
  fs.writeFileSync(p, readText(p).replace(re, replacement));
}

// The controls ALWAYS run against a fixture this function synthesised itself, never against the
// project passed with --project-fixture. Two reasons: a real installation must not be copied and
// mutated to satisfy fixture-specific expectations, and a control whose expected failure depends on
// someone else's configuration proves nothing about the checker.
function sectionNegativeControls(tmpRoot, pluginVersion) {
  section('NEGATIVE CONTROLS - each project-layer check is proven able to FAIL (own synthetic fixture)');
  const base = path.join(tmpRoot, 'neg-base');
  fs.mkdirSync(base, { recursive: true });
  writeFixture(base, pluginVersion);

  const pristine = projectLayerFindings(base, PLUGIN_ROOT, { selfAuthored: true });
  const pristineFailures = pristine.filter((f) => !f.note && !f.ok);
  check('the control fixture is clean before any sabotage', pristineFailures.length === 0,
    pristineFailures.length ? pristineFailures.map((f) => f.id).join(', ') : `${pristine.filter((f) => !f.note).length} checks green`);

  let i = 0;
  const covered = new Set();
  for (const m of NEGATIVE_CONTROLS) {
    const broken = path.join(tmpRoot, 'neg-' + (i += 1));
    copyTree(base, broken);
    try { m.apply(broken); } catch (e) { check(`control could be applied: ${m.label}`, false, String(e.message)); continue; }
    const findings = projectLayerFindings(broken, PLUGIN_ROOT, { selfAuthored: true });
    const target = findings.find((f) => f.id === m.id);
    if (!target) {
      check(`control "${m.label}" targets a live check (id "${m.id}")`, false, 'no check with that id was produced');
      continue;
    }
    covered.add(m.id);
    check(`sabotage detected [${m.id}]: ${m.label}`, target.ok === false && target.note !== true,
      target.note ? 'the check degraded to a NOTE instead of failing' : (target.ok ? 'still PASS - the check is vacuous' : 'FAIL as required'));
  }

  // The POSITIVE face of managed-regions-present: a bookkeeping block still in the LEGACY record shape
  // ({upstream, local, override}, written before the update overwrote) is present-but-legacy. It must
  // PASS and be reported as an observation - a check that failed it would fail every installation
  // that has not run /pnp:update since, while the control above (an object that is NOT the legacy
  // record) shows the value-shape half can still fail.
  {
    const legacy = path.join(tmpRoot, 'pos-legacy-regions');
    copyTree(base, legacy);
    mutateJson(legacy, ['.claude', 'aiwf-native', 'aiwf.config.json'], (c) => {
      for (const key of Object.keys(c._aiwf.managedRegions)) {
        c._aiwf.managedRegions[key] = { upstream: '0'.repeat(64), local: '0'.repeat(64), override: false };
      }
    });
    const found = projectLayerFindings(legacy, PLUGIN_ROOT, { selfAuthored: true });
    const target = found.find((f) => f.id === 'managed-regions-present');
    const seen = found.find((f) => f.id === 'managed-regions-legacy');
    check('positive fixture [managed-regions-present]: legacy {upstream, local, override} records PASS and are reported as an observation',
      !!target && target.ok === true && target.note !== true && !!seen && seen.observation === true,
      target ? `${target.detail}; observation: ${seen ? seen.detail : 'none'}` : 'no check with that id was produced');
  }

  // Honest coverage: which real checks have no control, and why.
  const uncontrolled = pristine.filter((f) => !f.note && !covered.has(f.id)).map((f) => f.id);
  for (const id of uncontrolled) {
    note(`no negative control for project-layer check "${id}"`,
      NO_CONTROL_REASON[id] || 'no control defined - add one or state why it cannot fail');
  }
  const unexercised = pristine.filter((f) => f.note && !f.observation).map((f) => f.id);
  if (unexercised.length) {
    console.log(`  (checks that were NOTEs on the control fixture, so no control applies: ${unexercised.join(', ')})`);
  }
}

// ---------------------------------------------------------------------------
// SECTION - SCOPE CONTROLS: the project scope can fail, and it runs nothing but the project checks
// ---------------------------------------------------------------------------
// The project scope is the run setup, update and /pnp:roles embed, so its narrowing is proven here,
// from the full run: a scope that cannot fail is not a check, and a scope that quietly grew back into
// payload sections would put their cost and their host dependency back on the apply path. Every face
// runs THIS file as a child: S1-S3 with --scope project against a project written by writeFixture
// under the scratch directory, the S4 faces with the refused values (--scope bogus, a bare --scope).
// The expected section titles are written out by hand, by their prefixes, never read from the
// strings the sections print.
//
// Two guards keep a broken scope from turning this section into a runaway. Each child carries
// SCOPE_CHILD_ENV, and a full run that finds it set refuses to spawn again (a FAIL, not a recursion).
// The refused-value faces point --plugin-root at a directory that is not a plugin, so a --scope value
// wrongly accepted stops at the plugin check - and that message does not name --scope.
const SCOPE_CHILD_ENV = 'AIWF_SELFCHECK_SCOPE_CHILD';
const SCOPE_PROJECT_TITLE_PREFIXES = ['PROJECT PLAN NAMING - ', 'PROJECT LAYER - ', 'COMMIT AUTOMATION - '];
const TALLY_LINE_RE = /^==== (\d+)\/(\d+) assertions passed ====$/;

function sectionScopeControls(tmpRoot, pluginVersion) {
  section('SCOPE CONTROLS - the project scope runs only the project checks, probes no host, and can fail');
  if (process.env[SCOPE_CHILD_ENV]) {
    check('SCOPE CONTROLS never runs inside its own child (a --scope project child ran the full scope)', false,
      `${SCOPE_CHILD_ENV} is set, so this full run was spawned as a project-scope child`);
    return;
  }
  const runChild = (pluginRoot, argv, env) => {
    const r = spawnSync(process.execPath, [__filename, '--plugin-root', pluginRoot, ...argv], {
      encoding: 'utf8', env: Object.assign({}, env || process.env, { [SCOPE_CHILD_ENV]: '1' }),
    });
    const lines = String(r.stdout || '').split('\n').map((l) => l.replace(/\r$/, ''));
    const filled = lines.filter((l) => l.trim() !== '');
    return { status: r.status, error: r.error, stderr: String(r.stderr || ''), lines, last: filled.length ? filled[filled.length - 1] : '' };
  };
  const projectRun = (root, env) => runChild(PLUGIN_ROOT, ['--scope', 'project', '--project-fixture', root], env);
  const exitText = (run) => (run.error ? `spawn error: ${run.error.message}` : `exit ${run.status}`);
  const fixtureCopy = (name) => {
    const root = path.join(tmpRoot, name);
    fs.mkdirSync(root, { recursive: true });
    writeFixture(root, pluginVersion);
    return root;
  };

  // S1: a healthy project. The child prints exactly the three project sections, the scope line, the
  // unprobed host line, and ends on the tally line.
  const healthy = fixtureCopy('scope-healthy');
  const s1 = projectRun(healthy);
  const s1Titles = s1.lines.filter((l) => l.startsWith('=== '));
  const s1TitlesOk = s1Titles.length === SCOPE_PROJECT_TITLE_PREFIXES.length
    && SCOPE_PROJECT_TITLE_PREFIXES.every((p, i) => s1Titles[i].startsWith(`=== ${p}`));
  const s1Scope = s1.lines.includes('scope           : project');
  const s1Host = s1.lines.includes('powershell host : (not probed: project scope)');
  const s1Tally = TALLY_LINE_RE.test(s1.last);
  check('[scope-S1] a healthy project: --scope project exits 0, prints only the three project sections and the scope line, probes no host, and ends on the tally line',
    s1.status === 0 && s1TitlesOk && s1Scope && s1Host && s1Tally,
    `${exitText(s1)}; sections: ${s1Titles.join(' | ') || '(none)'}; scope line ${s1Scope ? 'present' : 'MISSING'}; `
    + `host line ${s1Host ? 'unprobed' : 'NOT unprobed'}; last line: ${s1.last.slice(0, 80)}`);

  // S2: the same project with no host reachable at all - PATH holds only this node binary's directory
  // and the variables the bash discovery builds its Git-for-Windows candidates from are gone. Keys are
  // matched without regard to case, because Windows environment names have none.
  const hostless = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (!/^(path|programfiles|programw6432|programfiles\(x86\))$/i.test(k)) hostless[k] = v;
  }
  hostless.PATH = path.dirname(process.execPath);
  const s2 = projectRun(healthy, hostless);
  check('[scope-S2] the same project with no host reachable (PATH = the node directory only, no ProgramFiles*): exit 0 and the same tally as S1',
    s2.status === 0 && TALLY_LINE_RE.test(s2.last) && s2.last === s1.last,
    `${exitText(s2)}; tally "${s2.last.slice(0, 80)}", S1 "${s1.last.slice(0, 80)}"`);

  // S3: one managed artifact recorded in the bookkeeping is deleted. The child must go red and its
  // FAILURES block must name exactly the checks the full scope's own reading - projectLayerFindings,
  // what PROJECT LAYER prints - reports not ok on the same copy, in-process.
  const broken = fixtureCopy('scope-broken');
  fs.rmSync(path.join(broken, '.claude', 'agents', 'writer.md'));
  const expected = projectLayerFindings(broken, PLUGIN_ROOT, { selfAuthored: false })
    .filter((f) => !f.note && !f.ok).map((f) => f.name);
  const s3 = projectRun(broken);
  const from = s3.lines.indexOf('FAILURES:');
  const failed = (from === -1 ? [] : s3.lines.slice(from + 1))
    .map((l) => /^ {2}- \[(.*?)\] (.*)$/.exec(l)).filter(Boolean).map((m) => ({ section: m[1], name: m[2] }));
  const sorted = (list) => JSON.stringify(list.slice().sort());
  check('[scope-S3] a project with a recorded managed artifact deleted: exit 1, and FAILURES names exactly what projectLayerFindings reports not ok on it',
    s3.status === 1 && expected.length > 0 && failed.every((f) => f.section.startsWith('PROJECT LAYER - '))
    && sorted(failed.map((f) => f.name)) === sorted(expected),
    `${exitText(s3)}; in-process not ok: ${expected.join(' | ') || '(none)'}; child FAILURES: `
    + `${failed.map((f) => `[${f.section.slice(0, 20)}] ${f.name}`).join(' | ') || '(none)'}`);

  // S4: a third value and a bare trailing flag are refused before anything runs.
  const notAPlugin = path.join(tmpRoot, 'not-a-plugin-root');
  fs.mkdirSync(notAPlugin, { recursive: true });
  const bogus = runChild(notAPlugin, ['--scope', 'bogus']);
  check('[scope-S4] --scope bogus is refused: exit 2, and the message names --scope',
    bogus.status === 2 && bogus.stderr.includes('--scope'), `${exitText(bogus)}; stderr: ${bogus.stderr.trim().slice(0, 120)}`);
  const bare = runChild(notAPlugin, ['--scope']);
  check('[scope-S4] a bare trailing --scope is refused: exit 2, and the message names --scope',
    bare.status === 2 && bare.stderr.includes('--scope'), `${exitText(bare)}; stderr: ${bare.stderr.trim().slice(0, 120)}`);
}

// The project scope (--scope project): exactly the checks that read the project passed as
// --project-fixture, in this order - and nothing that needs a PowerShell or bash host.
function runProjectScope(projectRoot, selfAuthored) {
  sectionProjectPlanNaming(projectRoot);
  sectionProjectLayer(projectRoot, selfAuthored);
  sectionCommitAutomation(projectRoot);
}

// ---------------------------------------------------------------------------
// The full scope: ONE canonical table, and the groups it is dealt in
// ---------------------------------------------------------------------------
// The table's order is the report's order, in-process and parallel alike. `group` says which
// sections share one process when the run is parallel (--jobs above 1); a group is simply every
// entry carrying that number, so no second list exists that could drift from this one. The groups
// keep together what shares state or a path: the example fixture and the negative controls (the
// exampleProbe counter, the probe paths inside the repository); the four readers of the project
// (plan naming, project layer, commit automation and its controls); the bash host report first in
// the group that holds the bash wrappers (the host is selected at module load in every process; the
// section only reports it). The two wrapper sections - each a long run of host
// starts - stand in different groups. `c` is the run's context: { tmpRoot, PROJECT, selfAuthored,
// pluginVersion }.
const SECTION_TABLE = [
  // First, because every bash-channel finding after it is only as trustworthy as this selection.
  { name: 'sectionBashHost', group: 1, run: (c) => sectionBashHost() },
  { name: 'sectionGate1Identity', group: 2, run: (c) => sectionGate1Identity(c.tmpRoot) },
  { name: 'sectionGate2', group: 2, run: (c) => sectionGate2(c.tmpRoot) },
  { name: 'sectionGate2Mode', group: 2, run: (c) => sectionGate2Mode(c.tmpRoot) },
  { name: 'sectionPlanRefNaming', group: 4, run: (c) => sectionPlanRefNaming(c.tmpRoot, c.PROJECT) },
  { name: 'sectionGate4', group: 3, run: (c) => sectionGate4() },
  { name: 'sectionGate3', group: 2, run: (c) => sectionGate3(c.tmpRoot) },
  { name: 'sectionGate3Toggle', group: 2, run: (c) => sectionGate3Toggle(c.tmpRoot) },
  { name: 'sectionGate3Surface', group: 2, run: (c) => sectionGate3Surface(c.tmpRoot) },
  { name: 'sectionGate3Planning', group: 2, run: (c) => sectionGate3Planning(c.tmpRoot) },
  { name: 'sectionConfigSchema', group: 3, run: (c) => sectionConfigSchema(c.tmpRoot) },
  { name: 'sectionMigrationPayload', group: 3, run: (c) => sectionMigrationPayload(c.tmpRoot) },
  { name: 'sectionHookWiring', group: 3, run: (c) => sectionHookWiring() },
  { name: 'sectionMarketplace', group: 3, run: (c) => sectionMarketplace(c.tmpRoot) },
  { name: 'sectionWrappers', group: 2, run: (c) => sectionWrappers(c.tmpRoot) },
  { name: 'sectionShWrappers', group: 1, run: (c) => sectionShWrappers(c.tmpRoot) },
  { name: 'sectionPlanGate', group: 3, run: (c) => sectionPlanGate(c.tmpRoot) },
  { name: 'sectionRunHeader', group: 3, run: (c) => sectionRunHeader(c.tmpRoot) },
  { name: 'sectionResolver', group: 4, run: (c) => sectionResolver(c.tmpRoot) },
  { name: 'sectionRolesCommand', group: 4, run: (c) => sectionRolesCommand(c.tmpRoot, c.pluginVersion) },
  { name: 'sectionPayloadIntegrity', group: 4, run: (c) => sectionPayloadIntegrity(c.tmpRoot) },
  { name: 'sectionProvenance', group: 4, run: (c) => sectionProvenance(c.tmpRoot) },
  { name: 'sectionExampleFixture', group: 4, run: (c) => sectionExampleFixture(c.tmpRoot) },
  { name: 'sectionProjectLayer', group: 4, run: (c) => sectionProjectLayer(c.PROJECT, c.selfAuthored) },
  { name: 'sectionDraftsObservations', group: 4, run: (c) => sectionDraftsObservations(c.tmpRoot) },
  { name: 'sectionE2eTraceObservation', group: 4, run: (c) => sectionE2eTraceObservation(c.tmpRoot) },
  { name: 'sectionCommitAutomation', group: 4, run: (c) => sectionCommitAutomation(c.PROJECT) },
  { name: 'sectionCommitAutomationControls', group: 4, run: (c) => sectionCommitAutomationControls(c.tmpRoot) },
  { name: 'sectionNegativeControls', group: 4, run: (c) => sectionNegativeControls(c.tmpRoot, c.pluginVersion) },
  { name: 'sectionScopeControls', group: 4, run: (c) => sectionScopeControls(c.tmpRoot, c.pluginVersion) },
];
const TABLE_BY_NAME = new Map(SECTION_TABLE.map((e) => [e.name, e]));
const GROUP_COUNT = Math.max(...SECTION_TABLE.map((e) => e.group));

// Whole groups, round-robin: group g goes to child ((g - 1) mod n) + 1. Each slot lists its section
// names in canonical order, because the table is walked in that order.
function dealGroups(n) {
  const slots = Array.from({ length: n }, () => []);
  for (const e of SECTION_TABLE) slots[(e.group - 1) % n].push(e.name);
  return slots;
}

// ---------------------------------------------------------------------------
// The group child: runs the sections its marker names and returns them as one JSON document
// ---------------------------------------------------------------------------
// The marker (GROUP_CHILD_ENV) is a JSON object: { sections: [names, canonical order], selfAuthored:
// bool - the parent's judgement of the fixture, scratch: a directory the parent created and removes,
// out: the path of this child's result document }. The project is the --project-fixture argument;
// a group child never writes, judges or removes it. Every refusal is a reason string, never a skip.
function readChildMarker() {
  const plan = { sections: [], selfAuthored: false, scratch: null, out: null, project: null, error: null };
  let m = null;
  try { m = JSON.parse(GROUP_CHILD_MARKER); } catch (e) { m = null; }
  if (!isPlainObject(m)) { plan.error = `${GROUP_CHILD_ENV} does not hold a JSON object`; return plan; }
  if (typeof m.out === 'string' && m.out !== '') plan.out = m.out;
  const fixture = argValue('--project-fixture');
  const seen = new Set();
  const unknown = [];
  const repeated = [];
  for (const name of Array.isArray(m.sections) ? m.sections : []) {
    if (typeof name !== 'string' || !TABLE_BY_NAME.has(name)) unknown.push(String(name));
    else if (seen.has(name)) repeated.push(name);
    seen.add(name);
  }
  if (plan.out === null) plan.error = 'the marker names no result document (out)';
  else if (!Array.isArray(m.sections) || m.sections.length === 0) plan.error = 'the marker names no section';
  else if (unknown.length) plan.error = `the marker names an unknown section: ${unknown.join(', ')}`;
  else if (repeated.length) plan.error = `the marker names a section twice: ${repeated.join(', ')}`;
  else if (typeof m.selfAuthored !== 'boolean') plan.error = 'the marker carries no boolean selfAuthored';
  else if (typeof m.scratch !== 'string' || m.scratch === '' || !fs.existsSync(m.scratch)) plan.error = 'the marker names no existing scratch directory';
  else if (!fixture) plan.error = 'the group child was started without --project-fixture';
  if (plan.error) return plan;
  plan.sections = m.sections.slice();
  plan.selfAuthored = m.selfAuthored;
  plan.scratch = m.scratch;
  plan.project = path.resolve(fixture);
  return plan;
}

// A no-op: the first statement inside the group child's `try`, a fixed line the update suite's
// crash cases plant their throw against.
function markChildStarted() {}

function runGroupChild(pluginVersion) {
  const childPlan = readChildMarker();
  if (childPlan.out === null) {
    console.error(`aiwf-selfcheck: group child: ${childPlan.error}, so no result document can be written.`);
    process.exitCode = 1;
    return;
  }
  const doc = { crashed: false, headline: null, detail: null, sections: [] };
  // Nothing reaches this process's stdout: every line a section prints lands in the buffer of the
  // entry that is running. A section that swaps console.log itself (DRAFTS OBSERVATIONS does)
  // restores this function, so its own capture keeps working.
  const realLog = console.log;
  let buffer = null;
  console.log = (...args) => { if (buffer) buffer.push(`${util.format(...args)}\n`); };
  const ctx = { tmpRoot: childPlan.scratch, PROJECT: childPlan.project, selfAuthored: childPlan.selfAuthored, pluginVersion };
  // One document entry per table ENTRY, by index range into the accounts: an entry that sets several
  // section titles (WRAPPERS does) owns every title it set, each with its own seconds.
  const record = (name, run) => {
    const entry = { name, title: null, text: '', ms: 0, titles: [], results: [], notes: [], observations: [] };
    doc.sections.push(entry);
    const from = { r: results.length, n: notes.length, o: observations.length, s: sectionStarts.length };
    const startedAt = Date.now();
    buffer = [];
    try {
      run();
    } finally {
      const end = Date.now();
      const starts = sectionStarts.slice(from.s);
      entry.text = buffer.join('');
      entry.ms = end - startedAt;
      entry.title = starts.length ? starts[0].title : null;
      entry.titles = starts.map((s, i) => ({ title: s.title, ms: (i + 1 < starts.length ? starts[i + 1].at : end) - s.at }));
      entry.results = results.slice(from.r);
      entry.notes = notes.slice(from.n);
      entry.observations = observations.slice(from.o);
      buffer = null;
    }
  };
  try {
    markChildStarted();
    if (childPlan.error) {
      record('(dealing)', () => {
        section('(dealing)');
        check(`the group child refused its marker: ${childPlan.error}`, false, 'no section ran in this child');
      });
    } else {
      for (const name of childPlan.sections) record(name, () => TABLE_BY_NAME.get(name).run(ctx));
    }
  } catch (e) {
    // The same contract as main's catch: the throw is recorded, never lost, and what ran before it
    // stays in the document (the entry that threw keeps what it printed up to the throw).
    doc.crashed = true;
    const { headline, detail } = describeThrowable(e);
    doc.headline = headline;
    doc.detail = detail;
  } finally {
    console.log = realLog;
    process.exitCode = doc.crashed || results.some((r) => !r.ok) ? 1 : 0;
    fs.writeFileSync(childPlan.out, JSON.stringify(doc));
  }
}

// ---------------------------------------------------------------------------
// The parallel parent: deals the groups, waits for every child, prints their text in canonical order
// ---------------------------------------------------------------------------
// Resolves - never rejects - with the child's exit, signal, spawn error and both streams.
function spawnGroupChild(args, env) {
  return new Promise((resolve) => {
    const out = [];
    const err = [];
    let settled = false;
    const done = (code, signal, error) => {
      if (settled) return;
      settled = true;
      resolve({ code, signal, error, stdout: Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8') });
    };
    let child;
    try {
      child = spawn(process.execPath, args, { env, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) {
      done(null, null, e);
      return;
    }
    child.stdout.on('data', (d) => out.push(d));
    child.stderr.on('data', (d) => err.push(d));
    child.on('error', (e) => done(null, null, e));
    child.on('close', (code, signal) => done(code, signal, null));
  });
}

async function runGroupChildren(ctx, n, childScratch) {
  const children = dealGroups(n).map((names, i) => {
    // Each child's scratch root sits where an in-process run's does, so the paths the sections
    // print have the same shape either way.
    const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'pnp-selfcheck-'));
    childScratch.push(scratch);
    return { k: i + 1, names, scratch, out: path.join(ctx.tmpRoot, `group-child-${i + 1}.json`) };
  });
  // The dealing is observable in a run's log, on stderr: the report on stdout carries nothing new.
  for (const ch of children) console.error(`aiwf-selfcheck: child ${ch.k}: ${ch.names.join(', ')}`);
  const runs = await Promise.all(children.map((ch) => spawnGroupChild(
    [__filename, '--plugin-root', PLUGIN_ROOT, '--project-fixture', ctx.PROJECT, '--scope', 'full'],
    Object.assign({}, process.env, {
      [GROUP_CHILD_ENV]: JSON.stringify({ sections: ch.names, selfAuthored: ctx.selfAuthored, scratch: ch.scratch, out: ch.out }),
    }))));

  const outcome = children.map((ch, i) => {
    const doc = readJson(ch.out);
    const valid = isPlainObject(doc) && Array.isArray(doc.sections) && doc.sections.every(isPlainObject);
    return { ch, run: runs[i], doc: valid ? doc : null };
  });
  const rows = [];
  const list = (v) => (Array.isArray(v) ? v : []);
  const emit = (e) => {
    process.stdout.write(typeof e.text === 'string' ? e.text : '');
    for (const r of list(e.results)) results.push(r);
    for (const r of list(e.notes)) notes.push(r);
    for (const r of list(e.observations)) observations.push(r);
    const titles = list(e.titles);
    if (titles.length) for (const t of titles) rows.push({ title: String(t.title), ms: Number(t.ms) || 0 });
    else rows.push({ title: String(e.name), ms: Number(e.ms) || 0 });
  };
  const byName = new Map();
  for (const o of outcome) {
    for (const e of o.doc ? o.doc.sections : []) {
      if (o.ch.names.includes(e.name) && !byName.has(e.name)) byName.set(e.name, e);
    }
  }
  // Canonical order first; then whatever a child returned outside its slot (its marker refusal).
  for (const entry of SECTION_TABLE) if (byName.has(entry.name)) emit(byName.get(entry.name));
  for (const o of outcome) {
    for (const e of o.doc ? o.doc.sections : []) if (!o.ch.names.includes(e.name)) emit(e);
  }

  // One `(uncaught)` block per child that crashed, died, or came back without all of its sections.
  let crashed = false;
  const tail = (text) => {
    const lines = String(text || '').split('\n').map((l) => l.replace(/\r$/, '')).filter((l) => l.trim() !== '');
    return lines.length ? lines.slice(-20) : ['(the child wrote nothing to stderr)'];
  };
  for (const { ch, run, doc } of outcome) {
    const reported = new Set(doc ? doc.sections.map((e) => e.name) : []);
    const missing = ch.names.filter((name) => !reported.has(name));
    const cleanExit = run.error === null && (run.code === 0 || run.code === 1);
    if (doc && !doc.crashed && cleanExit && missing.length === 0) continue;
    crashed = true;
    const exitText = run.error ? `spawn error: ${run.error.message}`
      : (run.code !== null ? `exit code ${run.code}` : `signal ${run.signal}`);
    let headline;
    let detailLines;
    if (doc && doc.crashed) {
      headline = String(doc.headline);
      detailLines = String(doc.detail || '').split('\n');
    } else if (run.error) {
      headline = `child ${ch.k} could not be started`;
      detailLines = tail(run.stderr);
    } else if (!doc) {
      headline = `child ${ch.k} exited ${run.code !== null ? run.code : run.signal} without a result document`;
      detailLines = tail(run.stderr);
    } else {
      headline = `child ${ch.k} exited ${run.code !== null ? run.code : run.signal} without a result for ${missing.length} of its sections`;
      detailLines = tail(run.stderr);
    }
    section('(uncaught)');
    check(`the self-check crashed before it finished: ${headline}`, false,
      `child ${ch.k}, ${exitText}; its sections that never ran: ${missing.join(', ') || 'none'}`);
    for (const line of detailLines) console.log(`    ${line}`);
  }
  return { crashed, rows };
}

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------
async function main() {
  const pluginJson = readJson(path.join(PLUGIN_ROOT, '.claude-plugin', 'plugin.json'));
  const pluginVersion = (pluginJson && pluginJson.version) || '0.0.0';

  if (IS_GROUP_CHILD) {
    runGroupChild(pluginVersion);
    return;
  }

  let fixtureArg = argValue('--project-fixture');
  let temporary = false;
  let selfAuthored = false;
  if (!fixtureArg) {
    fixtureArg = fs.mkdtempSync(path.join(os.tmpdir(), 'pnp-selfcheck-project-'));
    temporary = true;
  }
  const PROJECT = path.resolve(fixtureArg);
  if (!fs.existsSync(PROJECT) || isEmptyDir(PROJECT)) {
    fs.mkdirSync(PROJECT, { recursive: true });
    writeFixture(PROJECT, pluginVersion);
    selfAuthored = true;
  }

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pnp-selfcheck-'));

  console.log('PromptAndPray self-check');
  console.log(`plugin root     : ${PLUGIN_ROOT} (version ${pluginVersion})`);
  console.log(`project layer   : ${PROJECT}${selfAuthored ? '  [synthetic fixture written by this run]' : '  [existing installation]'}`);
  console.log(`scope           : ${SCOPE}`);
  console.log(`powershell host : ${SCOPE === 'full' ? (PWSH || '(none found)') : '(not probed: project scope)'}`);
  console.log(`scratch         : ${tmpRoot}`);
  if (selfAuthored) {
    console.log('NOTE: the project layer was authored by this run, so its checks prove the CHECKER works,');
    if (SCOPE === 'full') {
      console.log('      not that a real installation is healthy. The NEGATIVE CONTROLS section below then');
      console.log('      breaks a copy of it and requires every one of those checks to actually fail.');
    } else {
      console.log('      not that a real installation is healthy.');
    }
  }

  const ctx = { tmpRoot, PROJECT, selfAuthored, pluginVersion };
  const children = Math.min(JOBS, GROUP_COUNT);
  const childScratch = [];
  let childRows = null;
  let crashed = false;
  try {
    if (SCOPE === 'project') {
      runProjectScope(PROJECT, selfAuthored);
    } else if (children === 1) {
      for (const entry of SECTION_TABLE) entry.run(ctx);
    } else {
      // The fixture above is written only by this process, before any child starts, and removed
      // only by the `finally` below, after every child has exited.
      const merged = await runGroupChildren(ctx, children, childScratch);
      childRows = merged.rows;
      if (merged.crashed) crashed = true;
    }
  } catch (e) {
    // A section that THROWS must not take the report with it. Before this catch existed the
    // exception escaped main() uncaught: the tally, the FAILURES block and the exit code below
    // never ran, so the only thing the operator saw was output that stopped mid-run - and a run
    // that stops mid-run reads exactly like a run whose output was truncated somewhere else.
    // Three things are owed here, and a report that skips any one of them still misleads:
    //   1. the thrown value itself - an Error with its full stack, anything else rendered field by
    //      field - on STDOUT, the stream the rest of the report uses and the one
    //      `scripts/selfcheck/run-selfcheck.mjs` relays verbatim to the operator;
    //   2. a synthetic FAILURE in `results`, so the tally counts it, the FAILURES block names it
    //      and process.exitCode below is 1. A crashed run must never exit 0;
    //   3. everything that ran BEFORE the crash stays in `results` and stays printed - a partial
    //      report is evidence, a discarded one is not.
    // The cleanup in `finally` is unchanged and still runs, exactly as it did for the uncaught case.
    //
    // Nothing below may throw. `throw` accepts any value, so the rendering goes through
    // describeThrowable(), which is written to be incapable of throwing - a secondary exception
    // raised while reporting a crash would escape past all three points above and land the operator
    // back at exactly the silence this handler was added to remove.
    crashed = true;
    const { headline, detail } = describeThrowable(e);
    section('(uncaught)');
    check(`the self-check crashed before it finished: ${headline}`, false,
      'every section after this one never ran');
    for (const line of detail.split('\n')) console.log(`    ${line}`);
  } finally {
    try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch (e) { /* best-effort */ }
    for (const dir of childScratch) { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* best-effort */ } }
    if (temporary && !KEEP_FIXTURE) { try { fs.rmSync(PROJECT, { recursive: true, force: true }); } catch (e) { /* best-effort */ } }
  }

  const failed = results.filter((r) => !r.ok);
  if (crashed) {
    console.log('\n---- INCOMPLETE RUN ----');
    console.log('A section threw, so every section after it never ran. The COVERAGE text below describes what a');
    console.log('COMPLETE run executes; this run proved only the assertions printed above it. The crash is counted');
    console.log('as a failure, so neither the tally nor the exit code can read as a pass.');
  }
  console.log('\n---- COVERAGE (honest) ----');
  if (SCOPE === 'project') {
    console.log('PROJECT SCOPE (--scope project): this run read only the project passed as --project-fixture, in');
    console.log('three sections - PROJECT PLAN NAMING (its active plans carry only their own ticket prefix), PROJECT');
    console.log('LAYER (ownership, rendered artifacts, bookkeeping) and COMMIT AUTOMATION (its commit hooks, reported');
    console.log('as a [NOTE]).');
    console.log('NOT RUN in this scope: every payload section (the hooks, the resolvers, the wrappers, the schema,');
    console.log('the migrations, the marketplace, payload integrity, provenance, the example fixture); no PowerShell');
    console.log('or bash host was probed or spawned; and no negative control ran - the controls that prove these');
    console.log('checks can fail, and that this scope can, run in the full scope.');
    console.log('The full check is `/pnp:selfcheck` (this file without --scope, or with --scope full).');
  } else {
    console.log('BASH HOST: the binary this run chose is selected by ORDER (the Git-for-Windows locations before');
    console.log('the bare name) and by a FUNCTIONAL probe - the candidate must resolve a real absolute path handed');
    console.log('to it as an argv atom - never by `bash -c \'exit 0\'`, which every candidate on such a machine');
    console.log('passes. The choice is printed as a [NOTE] row. The expected probe argv is written out by hand in');
    console.log('that section and the production one is PINNED to it, so a probe made permissive cannot move the');
    console.log('expectation with it; blindness of a real binary is decided by that hand-written argv, never by the');
    console.log('code under test. ONE face drives selection through findBash\'s OWN candidate construction, with two');
    console.log('equally working hosts, so only the ORDER can decide its answer; the other three hand it a chosen');
    console.log('candidate list, two of them over the production probe and one - the pre-fix control - replacing');
    console.log('that probe too. The control must then select the path-blind host, while the production probe, over');
    console.log('a list holding only that host, must yield no host at all rather than a broken one.');
    console.log('EXECUTED: all three enforcement hooks, run as the harness runs them (identity matrix, the two');
    console.log('captured live payloads, the dispatch gate\'s ask/passthrough matrix in its factory mode AND its');
    console.log('enforcement.dispatchGate off-plan mode - where the only silent path is a Ticket: <REF> line whose');
    console.log('ref is really in an active PLAN, the configured paths.plansDir is proven to be read, and every');
    console.log('non-"off-plan" state of the key asks anyway; the gate\'s own ticket lookup is ALSO run in-process');
    console.log('against fixtures, where the targeted read of PLAN_<ABBR>.md is proven to content-read no other plan');
    console.log('(a decoy plan sorting before it carries the same ref) and a legacy plan name is proven still findable');
    console.log('by the fallback scan,');
    console.log('and the PLAN_<ABBR>.md / <ABBR>-<NNN> naming rule is asserted on this project\'s own active plans with');
    console.log('a two-leg control (a clean fixture with headings really counted, a sabotaged copy that must fail)');
    console.log('- and the route-state');
    console.log('guard across R2/R3/unusable/cleared/absent state, and its enforcement.routeWriteGuard toggle,');
    console.log('whose every failure mode leaves the guard ARMED - and the git-verb gate on BOTH shell tools');
    console.log('(matcher Bash|PowerShell, each command judged in its own tool\'s dialect), whose');
    console.log('three branches are asserted as PAIRS: the same command from a subagent and from the main session');
    console.log('(deny vs silent), each form the shipped rules do NOT spell out - git.exe outside push/merge/rebase,');
    console.log('every -C form, an unstripped wrapper such as sudo or npx or a flagged xargs, irregular whitespace,');
    console.log('a newline-split command - against the nearest form that IS rule-matched (ask vs silent), the forms');
    console.log('the harness itself already gates (a chained subcommand, a stripped wrapper, an env prefix) proven');
    console.log('SILENT so no dialog is added where one exists, and the same identity on');
    console.log('an ask-class and a read-only verb (deny vs silent), with every shipped git rule parsed into its');
    console.log('literal invocation FORM and held against the hook\'s own accept-space in BOTH directions - each');
    console.log('modelled form must be accepted, each accepted form must be carried by a rule, and the -C forms');
    console.log('must be refused - with a control per direction on a sabotaged copy of the ruleset, run once per');
    console.log('shell tool, plus the BIDIRECTIONAL mirror between the two tools\' rule lists: every Bash rule has a');
    console.log('PowerShell twin and every PowerShell rule a Bash base, each direction with its own control) - the role');
    console.log('resolver at its real entrypoint,');
    console.log('including the claude factory fallback and the qal enabled gate - and the config validator at');
    console.log('its own CLI entrypoint, in both directions (a healthy config is accepted, the mistakes the');
    console.log('interview can produce are rejected), with its own controls for a broken schema and a');
    console.log('validator stripped of its assertions.');
    console.log('The MIGRATION PAYLOAD is validated at the runner\'s own validator entrypoint, in both directions:');
    console.log('the shipped manifest and every ops.json are accepted, and a gap, a duplicate id, a non-monotonic');
    console.log('version, a last entry that is not the payload version, an orphan directory, an unknown op type or');
    console.log('field, and a traversal path are each REJECTED.');
    console.log('The EXAMPLE FIXTURE - the committed answers file, seed project and simulated version bump under');
    console.log('examples/example-project/ - is asserted as data that cannot rot: the answers really satisfy the');
    console.log('shipped schema (at the validator\'s own entrypoint), the bump template carries no number and');
    console.log('its builder is EXECUTED to prove it lands as the payload\'s next migration and a higher version,');
    console.log('the migration demonstrates all five op types, and the');
    console.log('README, the cycle driver and the CI workflow are compared against each other in both directions.');
    console.log('Every one of those assertions has its own negative control on a sabotaged payload copy.');
    console.log('The cycle driver is also EXECUTED there: it is spawned with a --work-dir inside the repository,');
    console.log('one above it, one reached through a junction into it, one that is not empty and one whose parent');
    console.log('does not exist, and each must exit 2 having created nothing - that directory is deleted when the');
    console.log('run ends, so a guard asserted by reading its source would only prove the source says so.');
    console.log('PROVENANCE: every text file of the payload - defined by extension/known name; .git and');
    console.log('node_modules excluded at any depth; the self-hosting zones dev/, .claude/, .aiwf/ and the');
    console.log('root CLAUDE.md excluded at the ROOT ONLY (a same-named directory or file below the root is');
    console.log('scanned, and controls plant forbidden content in both places to prove the boundary sits');
    console.log('where it is claimed), and the harness\'s plugin-cache markers .in_use/ and .orphaned_at');
    console.log('excluded the same way, by exact name at the root of a marketplace installation only;');
    console.log('with an unclassified file, an unreadable file and a directory that');
    console.log('could not be enumerated each counted as a FAILURE rather than skipped (a dropped subtree');
    console.log('leaves every other number in the section plausible) - is');
    console.log('scanned for the origin project\'s names (held as digests, never as text), for email');
    console.log('addresses, for Cyrillic code points and for drive-letter absolute paths outside a per-file');
    console.log('allowlist. Each of those has its own negative control on a sabotaged payload copy; the');
    console.log('needles themselves are exercised on constructed input, since a pattern that matches nothing');
    console.log('reports the same "0 hits" as a clean payload. What is NOT proven: that the three name');
    console.log('digests have the preimages they claim - a payload that must not contain those names cannot');
    console.log('carry the proof, so the controls prove the mechanism and the digests are stated data.');
    console.log('PROSE IS NOT PINNED: no doctrine sentence, verbatim phrase or cross-file literal count is asserted -');
    console.log('prose in docs/ and skills/ is read in place, and a reworded sentence is a prose change. The skills');
    console.log('are checked for PRESENCE (frontmatter, the Step 0 contract, the --check interlock), the payload');
    console.log('cross-references for EXISTENCE, and every /pnp:<cmd> for a shipped skill.');
    console.log('MARKETPLACE: the repository is its own marketplace (local checkout or GitHub) - the');
    console.log('manifest exists, parses, names itself and its owner, carries exactly one plugin entry');
    console.log('whose name matches plugin.json, whose source is "./" and which carries NO version');
    console.log('(plugin.json is the only version source); each of those has its own negative control on');
    console.log('a sabotaged copy of the two manifests.');
    console.log('STATIC: the wrapper flag locks, asserted as exact ARGV PAIRS rather than bare words (so a');
    console.log('flag switched in the argv while the old word survives in a comment still fails), the hook');
    console.log('wiring, the wrapper sources of BOTH channels (ASCII-only everywhere, LF-only for the bash');
    console.log('one, counted at byte level), and the payload cross-references.');
    console.log('PROJECT LAYER: owned/suppressed ask-rule bookkeeping - including that every OWNED rule is a');
    console.log('member of the payload ruleset rendered for THIS project root, so a rule left behind by a moved');
    console.log('or renamed project fails as loudly as an invented one - rendered artifacts agreeing with the');
    console.log('config, the conditional-render contract (a Claude agent file exists iff its role is');
    console.log('claude-hosted), every recorded managed artifact PRESENT on disk at a recorded plugin version (a');
    console.log('managed artifact\'s content is not compared - an update overwrites it), and version bookkeeping -');
    console.log('proven able to fail by the negative controls,');
    console.log('which run against a fixture this script synthesises for that purpose alone. Checks with no');
    console.log('control are named individually above, each with its reason. The four (observed) rows - plans');
    console.log('drafts/, plans readiness/, whether git ignores the scratch directory and whether plansDir lies');
    console.log('under it - are observations:');
    console.log('reported, never counted, outside the negative controls, and listed again under OBSERVED ON THE');
    console.log('INSPECTED PROJECT like every observation() row.');
    console.log('COMMIT AUTOMATION: the inspected project is read for an active pre-commit/post-commit hook and');
    console.log('for a core.hooksPath that moves them, and one is reported as a [NOTE] - never a failure, because');
    console.log('such a hook is a legitimate choice - carrying the limit it creates: the click covers one commit');
    console.log('invocation, not the final tree content. Both directions are asserted on repositories the section');
    console.log('builds itself - only git\'s own .sample hooks produce nothing, an injected executable post-commit');
    console.log('produces exactly the note, a core.hooksPath redirect is followed away from the hooks directory, a');
    console.log('submodule-shaped .git FILE is followed to the real git directory, and a LINKED WORKTREE is');
    console.log('followed through its commondir to the COMMON directory where git keeps hooks and config (with the');
    console.log('inverse asserted too: a hook planted in the per-worktree directory, where git never looks, is not');
    console.log('reported). The effective core.hooksPath is resolved the way git layers it: a [core "sub"]');
    console.log('subsection is not [core], the LAST assignment wins, plain [include] files are followed to a');
    console.log('3-hop cap (so a self-including config terminates), and a per-worktree config.worktree overrides');
    console.log('the shared config. The VALUE is parsed as git parses one, each rule asserted on the reader\'s own');
    console.log('return: an unquoted # or ; starts a comment wherever it stands, the escapes are \\" \\\\ \\n \\t \\b');
    console.log('(a quoted \\t is a TAB), a trailing backslash continues the value on the next line, ~/ expands');
    console.log('against the home directory, and a value git itself refuses - an unknown escape, an unterminated');
    console.log('quote - is read as no value rather than as a guess. What is NOT proven or claimed: what such a');
    console.log('hook DOES to a commit (only that one is armed); that a hooksPath armed only through a conditional');
    console.log('[includeIf] is seen - it is NOT, because evaluating git\'s conditions wrongly would be worse than');
    console.log('not evaluating them; that a ~user/ path is resolved - it is refused, since another user\'s home is');
    console.log('not knowable from here; and that extensions.worktreeConfig is set - config.worktree is honoured');
    console.log('whenever the file exists, which errs toward seeing a hook rather than missing one.');
    console.log('SCOPE CONTROLS: the project scope (--scope project, the run setup, update and /pnp:roles embed) is');
    console.log('run as a child of this run: on a healthy project it exits 0 and prints only its three sections');
    console.log('(PROJECT PLAN NAMING, PROJECT LAYER, COMMIT AUTOMATION) and the unprobed host line; with no host');
    console.log('reachable at all it reaches the same tally; on a project with a recorded managed artifact deleted');
    console.log('it exits 1 naming exactly the checks PROJECT LAYER\'s own reading finds not ok; and a third scope');
    console.log('value or a bare --scope exits 2.');
    console.log('NOT PROVEN, and not claimed: that the harness ENFORCES the declarative permission rules, that it');
    console.log('RENDERS the Yes/No dialog for an "ask" decision, or that it matches those rules the way the gates');
    console.log('assume (per subcommand, past the stripped wrappers). None of that is reachable from Node: it rests');
    console.log('on Claude Code\'s own permission documentation plus the operator\'s live observations, which is why');
    console.log('Gate 4\'s passthrough branch is written down as a host dependency. Nor is the OS sandbox posture of');
    console.log('the wrappers - that is enforced by the operating system and the external engine, and only its');
    console.log('flags are checked here.');
  }
  if (notes.length) {
    console.log('\nNOT EXERCISED IN THIS RUN (deliberately not counted as passes):');
    for (const n of notes) console.log(`  - ${n.name}: ${n.why}`);
  }
  if (observations.length) {
    console.log('\nOBSERVED ON THE INSPECTED PROJECT (notes, not assertions - nothing here is a failure):');
    for (const n of observations) console.log(`  - ${n.name}: ${n.why}`);
  }
  printSlowestSections(childRows);
  console.log(`\n==== ${results.length - failed.length}/${results.length} assertions passed ====`);
  if (failed.length) {
    console.log('FAILURES:');
    for (const f of failed) console.log(`  - [${f.section}] ${f.name}`);
  }
  process.exitCode = failed.length ? 1 : 0;
}

main();
