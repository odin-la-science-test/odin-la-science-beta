// AgDR conformance hook — TypeScript strict port.
// Invoke via Node 22+ native --experimental-strip-types or tsx.
// Local extension to me2resh/agent-decision-record. Spec: docs/agdr/agdr-template.md.
// Install (orchestrator): .git/hooks/pre-commit invokes this file.
//
// Aligned with AgDR-0008 (TS strict), AgDR-0009 (Node LTS), AgDR-0013 (Husky).
//
// Blocks commit if any staged docs/agdr/AgDR-*.md or docs/agdr/local/AgDR-LOCAL-*.md
// fails the conformance rules. Paved-road and consumer-side AgDR-LOCAL files share
// the same R1-R28 quality bar per AgDR-0006 §"Mechanism specification" point 2.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { join, basename, dirname } from 'node:path';
import { createHash } from 'node:crypto';

// R29 strict-scope prefixes: paths under these dirs MUST exist (this repo OWNS them).
// `scripts/fitness/` is intentionally OUT-OF-SCOPE for now — T2 fitness scripts are
// authored cluster-by-cluster post I.F.3; they'll move under R29 in a later batch.
const PAVED_ROAD_OWNED_PREFIXES = ['templates/', 'fragments/checklists/', 'fragments/runbooks/'];
function isPavedRoadOwned(p: string): boolean {
  const norm = p.replace(/\\/g, '/');
  return PAVED_ROAD_OWNED_PREFIXES.some((prefix) => norm.startsWith(prefix));
}
function isTemplatePath(p: string): boolean {
  return p.replace(/\\/g, '/').startsWith('templates/');
}
function sha256OfFile(absPath: string): string {
  return createHash('sha256').update(readFileSync(absPath)).digest('hex');
}

type Frontmatter = Record<string, string>;

const RED = '\x1b[0;31m';
const GRN = '\x1b[0;32m';
const YEL = '\x1b[1;33m';
const NC = '\x1b[0m';

let exitCode = 0;

function fail(file: string, message: string): void {
  console.log(`${RED}AgDR conformance FAILED${NC} for ${file}:`);
  console.log(`  - ${message}`);
  exitCode = 1;
}

const repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], {
  encoding: 'utf-8',
}).trim();
const agdrDir = join(repoRoot, 'docs', 'agdr');
const localAgdrDir = join(agdrDir, 'local');

// Distinguish paved-road repo (owns docs/agdr/AgDR-NNNN-*.md) from consumer
// repo (owns docs/agdr/local/AgDR-LOCAL-NNNN-*.md ; the paved-road files in
// docs/agdr/ are vendored-immutable per AgDR-0006 and already validated upstream).
// Heuristic: consumer repos carry a `.paved-road.lock.json` at root (AgDR-0007).
const isConsumerRepo = existsSync(join(repoRoot, '.paved-road.lock.json'));

// --all: scan every AgDR. In the paved-road repo, scans docs/agdr/ + docs/agdr/local/.
// In a consumer repo, scans only docs/agdr/local/ (vendored paved-road AgDRs are
// validated in their home repo; re-running R29/R30 here would fail on templates/
// paths that don't exist in the consumer).
//
// --locals-only: scan only docs/agdr/local/ AND skip the repo-wide URL discipline
// pass. Useful for fast standalone validation of consumer-side AgDR-LOCAL files
// without paying the full corpus-wide URL HEAD cost. Implies --all over locals.
const allMode = process.argv.includes('--all') || process.argv.includes('--locals-only');
const localsOnlyMode = process.argv.includes('--locals-only');
let staged: string[];
if (allMode) {
  const pavedRoad =
    isConsumerRepo || localsOnlyMode
      ? []
      : readdirSync(agdrDir)
          .filter((f) => /^AgDR-\d{4}-.+\.md$/.test(f))
          .map((f) => `docs/agdr/${f}`);
  const localFiles = existsSync(localAgdrDir)
    ? readdirSync(localAgdrDir)
        .filter((f) => /^AgDR-LOCAL-\d{4}-.+\.md$/.test(f))
        .map((f) => `docs/agdr/local/${f}`)
    : [];
  staged = [...pavedRoad, ...localFiles];
} else {
  const stagedRaw = execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACM'], {
    encoding: 'utf-8',
  });
  staged = stagedRaw.split('\n').filter(
    (l) =>
      // In a consumer repo, vendored paved-road AgDR edits are out-of-scope
      // (they should not be edited per AgDR-0006 vendored-immutable invariant ;
      // if someone stages one, that's an alignment bug — but this hook's job
      // is to validate consumer-owned content, not to police vendored drift,
      // which is `spr sync`'s responsibility via lockfile SHA tracking).
      (!isConsumerRepo && /^docs\/agdr\/AgDR-\d{4}-.*\.md$/.test(l)) ||
      /^docs\/agdr\/local\/AgDR-LOCAL-\d{4}-.*\.md$/.test(l),
  );
}

// Note: do NOT early-exit if staged.length === 0 — the repo-wide R36/R38 URL pass
// at the bottom of this file may still apply to non-AgDR staged files (or to the
// whole repo in --all mode).

const COST_MODELS = [
  'free-self-host',
  'free-saas-tier',
  'freemium-gated',
  'paid-only',
  'not-applicable',
];
const BORING_CHOICES = ['boring', 'modern', 'forced-move', 'not-applicable'];
const SYNTHESIS_KINDS = ['standard-adoption', 'forced-synthesis', 'meta-policy'];
const SOURCE_TIERS = [
  'vendor-docs',
  'vendor-blog',
  'peer-reviewed',
  'standards-body',
  'community-repo',
  'independent-press',
  'personal-blog',
];
const REQUIRED_FM_FIELDS = [
  'id',
  'timestamp',
  'agent',
  'model',
  'trigger',
  'status',
  'language',
  'license',
  'license_osi',
  'cost_model',
  'boring_choice',
  'synthesis_kind',
];

// AgDR-0156 verifications-list closed vocabularies (subject × mechanism × invocation)
const V_SUBJECTS = ['template', 'code', 'deployment', 'runtime', 'process'];
const V_MECHANISMS = [
  'hash-pin',
  'script',
  'linter',
  'test',
  'metric',
  'monitor',
  'checklist',
  'runbook',
];
const V_INVOCATIONS = ['automated', 'manual'];

// AgDR-0215 — `tool` is an OPEN identifier, not a closed taxonomy: the generated
// docs/sre/operational-surfaces.md IS the enumeration of adopted tools, so the
// rule validates slug SHAPE only (lowercase kebab, anti-typo) — never membership.
// Freezing a tool enum here would re-drift and duplicate the generated inventory.
const OS_TOOL_SLUG = /^[a-z0-9][a-z0-9-]*$/;

// Load AI-farm denylist once (per AgDR-0176 §R36)
function loadDenylist(): Set<string> {
  const path = join(repoRoot, 'fragments', 'citation-quality', 'ai-farm-denylist.txt');
  if (!existsSync(path)) return new Set();
  return new Set(
    readFileSync(path, 'utf-8')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'))
      .map((l) => l.toLowerCase()),
  );
}

// Load the R38 URL allowlist once (per AgDR-0176) — hosts to SKIP in the link-rot
// HEAD check. Intended for the consumer's own auth-gated forge/git host (private
// repos return 404 to anonymous HEAD, indistinguishable from link-rot) and other
// known-good hosts that cannot be HEAD-verified. One host per line; a bare host
// matches that host and any of its subdomains. Consumer-extendable.
function loadUrlAllowlist(): Set<string> {
  const path = join(repoRoot, 'fragments', 'citation-quality', 'url-allowlist.txt');
  if (!existsSync(path)) return new Set();
  return new Set(
    readFileSync(path, 'utf-8')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'))
      .map((l) => l.toLowerCase()),
  );
}
const urlAllowlistHosts = loadUrlAllowlist();

const SPDX_PRIMARY_ALLOWED =
  /^(MIT|Apache-2\.0|BSD-2-Clause|BSD-3-Clause|ISC|MPL-2\.0|GPL-2\.0(-only|-or-later)?|GPL-3\.0(-only|-or-later)?|LGPL-2\.0(-only|-or-later)?|LGPL-2\.1(-only|-or-later)?|LGPL-3\.0(-only|-or-later)?|AGPL-3\.0(-only|-or-later)?|CC0-1\.0|CC-BY-4\.0|CC-BY-SA-4\.0|Unlicense|Zlib|EPL-1\.0|EPL-2\.0|0BSD|BSL-1\.0|PostgreSQL|Python-2\.0|OpenSSL|MS-PL|MS-RL|OFL-1\.1|OFL-1\.1-RFN|OFL-1\.1-no-RFN|Proprietary|proprietary|not-applicable)$/;

const today = new Date().toISOString().slice(0, 10);
const sixMoAgoDate = new Date();
sixMoAgoDate.setMonth(sixMoAgoDate.getMonth() - 6);
const sixMoAgo = sixMoAgoDate.toISOString().slice(0, 10);

function parseFrontmatter(content: string): { fm: Frontmatter | null; body: string } {
  const lines = content.split('\n');
  if (lines[0] !== '---') return { fm: null, body: content };
  const closeIdx = lines.indexOf('---', 1);
  if (closeIdx === -1) return { fm: null, body: content };
  const fm: Frontmatter = {};
  for (const line of lines.slice(1, closeIdx)) {
    const m = line.match(/^([a-z0-9_]+):\s*(.*)$/);
    if (m && m[1] !== undefined && m[2] !== undefined) {
      const val = m[2].trim().replace(/^["']|["']$/g, '');
      fm[m[1]] = val;
    }
  }
  return { fm, body: lines.slice(closeIdx + 1).join('\n') };
}

// AgDR-0156 §5 — parse the `verifications:` frontmatter list into structured entries.
// Kept separate from parseFrontmatter (line-based scalar parser) so the 40+ existing
// scalar rules are unaffected. Returns present=false when no `verifications:` key.
interface VEntry {
  subject?: string;
  mechanism?: string;
  invocation?: string;
  config?: string;
  sha256?: string;
  script?: string;
  tool?: string;
  expect?: string;
  checklist?: string;
  runbook?: string;
}
function parseVerifications(content: string): {
  present: boolean;
  isEmpty: boolean;
  entries: VEntry[];
} {
  const lines = content.split('\n');
  if (lines[0] !== '---') return { present: false, isEmpty: false, entries: [] };
  const closeIdx = lines.indexOf('---', 1);
  if (closeIdx === -1) return { present: false, isEmpty: false, entries: [] };
  const fmLines = lines.slice(1, closeIdx);
  const startIdx = fmLines.findIndex((l) => /^verifications:\s*(.*)$/.test(l));
  if (startIdx === -1) return { present: false, isEmpty: false, entries: [] };
  // startIdx !== -1 was checked above, so fmLines[startIdx] is defined and the
  // regex (same pattern as findIndex) is guaranteed to match.
  const inline = (fmLines[startIdx]!.match(/^verifications:\s*(.*)$/)![1] || '').trim();
  if (inline === '[]') return { present: true, isEmpty: true, entries: [] };
  const strip = (v: string) =>
    v
      .replace(/\s+#.*$/, '')
      .trim()
      .replace(/^["']|["']$/g, '');
  const entries: VEntry[] = [];
  let cur: VEntry | null = null;
  for (let i = startIdx + 1; i < fmLines.length; i++) {
    const line = fmLines[i]!;
    if (/^[a-z0-9_]+:/.test(line)) break; // next top-level frontmatter key
    if (line.trim() === '') continue;
    const itemMatch = line.match(/^\s*-\s*(.*)$/);
    if (itemMatch) {
      cur = {};
      entries.push(cur);
      const kv = (itemMatch[1] ?? '').match(/^([a-z0-9_]+):\s*(.*)$/);
      if (kv) (cur as Record<string, string>)[kv[1]!] = strip(kv[2] ?? '');
      continue;
    }
    const fieldMatch = line.match(/^\s+([a-z0-9_]+):\s*(.*)$/);
    if (fieldMatch && cur)
      (cur as Record<string, string>)[fieldMatch[1]!] = strip(fieldMatch[2] ?? '');
  }
  return { present: true, isEmpty: false, entries };
}

// AgDR-0156 §5 — validate a verifications list: enum membership + per-mechanism
// required fields + R29 path existence + R30 hash-pin SHA (per-entry).
function validateVerifications(file: string, entries: VEntry[]): void {
  entries.forEach((e, idx) => {
    const at = `verifications[${idx}]`;
    if (!e.subject || !V_SUBJECTS.includes(e.subject))
      fail(
        file,
        `R20 — ${at} subject='${e.subject ?? ''}' invalid; must be one of: ${V_SUBJECTS.join(', ')} (AgDR-0156 §2)`,
      );
    if (!e.mechanism || !V_MECHANISMS.includes(e.mechanism))
      fail(
        file,
        `R20 — ${at} mechanism='${e.mechanism ?? ''}' invalid; must be one of: ${V_MECHANISMS.join(', ')} (no bespoke vocabulary, AgDR-0156 §2)`,
      );
    if (e.invocation && !V_INVOCATIONS.includes(e.invocation))
      fail(
        file,
        `R20 — ${at} invocation='${e.invocation}' invalid; must be 'automated' or 'manual'`,
      );
    const m = e.mechanism;
    if (m === 'hash-pin') {
      if (!e.config) fail(file, `R20 — ${at} mechanism=hash-pin requires 'config:'`);
    } else if (
      m === 'script' ||
      m === 'linter' ||
      m === 'test' ||
      m === 'metric' ||
      m === 'monitor'
    ) {
      if (!e.script && !e.tool)
        fail(file, `R20 — ${at} mechanism=${m} requires 'script:' or 'tool:'`);
      if ((e.subject === 'deployment' || e.subject === 'runtime') && !e.expect)
        fail(
          file,
          `R20 — ${at} subject=${e.subject} requires 'expect:' (declared value to compare against the deployed state)`,
        );
    } else if (m === 'checklist') {
      if (!e.checklist) fail(file, `R20 — ${at} mechanism=checklist requires 'checklist:'`);
    } else if (m === 'runbook') {
      if (!e.runbook) fail(file, `R20 — ${at} mechanism=runbook requires 'runbook:'`);
    }
    const paths: Array<[string, string | undefined]> = [
      ['config', e.config],
      ['script', e.script],
      ['checklist', e.checklist],
      ['runbook', e.runbook],
    ];
    for (const [pname, pval] of paths) {
      if (!pval) continue;
      if (!existsSync(join(repoRoot, pval))) {
        if (isPavedRoadOwned(pval))
          fail(
            file,
            `R29 — ${at} ${pname} points to non-existent paved-road artefact: '${pval}' (dangling pointer is a corpus integrity bug)`,
          );
        else
          console.log(
            `${YEL}R20 PATH WARN${NC} for ${file}: ${at} ${pname} non-existent path '${pval}' (legacy/consumer path; non-blocking until CLI lands)`,
          );
      }
    }
    if (m === 'hash-pin' && e.config && isTemplatePath(e.config)) {
      const abs = join(repoRoot, e.config);
      const pinned = (e.sha256 || '').toLowerCase();
      if (existsSync(abs)) {
        if (!pinned)
          fail(
            file,
            `R30 — ${at} hash-pin config under templates/** ('${e.config}') requires 'sha256:' (per AgDR-0156 §2a). Compute with: sha256sum ${e.config}`,
          );
        else if (!/^[0-9a-f]{64}$/.test(pinned))
          fail(file, `R30 — ${at} sha256 malformed: '${pinned}' (must be 64 hex chars, lowercase)`);
        else {
          const actual = sha256OfFile(abs);
          if (pinned !== actual)
            fail(
              file,
              `R30 — ${at} sha256 mismatch for '${e.config}'\n     pinned:  ${pinned}\n     actual:  ${actual}\n     (template content drifted from pin — update frontmatter intentionally if the edit was deliberate)`,
            );
        }
      }
    }
  });
}

// AgDR-0215 — parse the `operational_surface:` block. Value is `false` (no
// inspectable surface) or a list of { tool, locator, inspect } entries. Kept
// separate from the scalar parseFrontmatter (the list form leaves an empty
// scalar value, so it cannot live in REQUIRED_FM_FIELDS). Mirror of
// parseVerifications. Returns present=false when the key is absent.
interface OSEntry {
  tool?: string;
  locator?: string;
  inspect?: string;
}
function parseOperationalSurface(content: string): {
  present: boolean;
  isFalse: boolean;
  entries: OSEntry[];
} {
  const lines = content.split('\n');
  if (lines[0] !== '---') return { present: false, isFalse: false, entries: [] };
  const closeIdx = lines.indexOf('---', 1);
  if (closeIdx === -1) return { present: false, isFalse: false, entries: [] };
  const fmLines = lines.slice(1, closeIdx);
  const startIdx = fmLines.findIndex((l) => /^operational_surface:\s*(.*)$/.test(l));
  if (startIdx === -1) return { present: false, isFalse: false, entries: [] };
  // startIdx !== -1 was checked above, so fmLines[startIdx] is defined and the
  // regex (same pattern as findIndex) is guaranteed to match.
  const inline = (fmLines[startIdx]!.match(/^operational_surface:\s*(.*)$/)![1] || '').trim();
  if (inline === 'false') return { present: true, isFalse: true, entries: [] };
  const strip = (v: string) =>
    v
      .replace(/\s+#.*$/, '')
      .trim()
      .replace(/^["']|["']$/g, '');
  const entries: OSEntry[] = [];
  let cur: OSEntry | null = null;
  for (let i = startIdx + 1; i < fmLines.length; i++) {
    const line = fmLines[i]!;
    if (/^[a-z0-9_]+:/.test(line)) break; // next top-level frontmatter key
    if (line.trim() === '') continue;
    const itemMatch = line.match(/^\s*-\s*(.*)$/);
    if (itemMatch) {
      cur = {};
      entries.push(cur);
      const kv = (itemMatch[1] ?? '').match(/^([a-z0-9_]+):\s*(.*)$/);
      if (kv) (cur as Record<string, string>)[kv[1]!] = strip(kv[2] ?? '');
      continue;
    }
    const fieldMatch = line.match(/^\s+([a-z0-9_]+):\s*(.*)$/);
    if (fieldMatch && cur)
      (cur as Record<string, string>)[fieldMatch[1]!] = strip(fieldMatch[2] ?? '');
  }
  return { present: true, isFalse: false, entries };
}

// AgDR-0215 R52 — operational_surface required (forcing function for /sweep
// coverage); value is `false` or a non-empty list of well-formed entries.
function validateOperationalSurface(file: string, content: string): void {
  const os = parseOperationalSurface(content);
  if (!os.present) {
    fail(
      file,
      `R52 — frontmatter missing required 'operational_surface:' — set 'false' if this AgDR exposes no inspectable surface, or a list of { tool, locator, inspect } entries (per AgDR-0215)`,
    );
    return;
  }
  if (os.isFalse) return;
  if (os.entries.length === 0) {
    fail(
      file,
      `R52 — operational_surface present but is neither 'false' nor a non-empty list (per AgDR-0215)`,
    );
    return;
  }
  os.entries.forEach((e, idx) => {
    const at = `operational_surface[${idx}]`;
    if (!e.tool || !OS_TOOL_SLUG.test(e.tool))
      fail(
        file,
        `R52 — ${at} tool='${e.tool ?? ''}' invalid; must be a lowercase-kebab slug (open vocabulary — the generated operational-surfaces.md is the enumeration, AgDR-0215)`,
      );
    if (!e.locator)
      fail(
        file,
        `R52 — ${at} requires 'locator:' (dashboard UID / project slug / LogQL query / Forgejo REST path)`,
      );
    if (!e.inspect)
      fail(file, `R52 — ${at} requires 'inspect:' (the triage question — what to look for)`);
  });
}

function getSection(content: string, name: string): string {
  const re = new RegExp(`^## ${name}\\b[\\s\\S]*?(?=^## |$(?![\\r\\n]))`, 'mi');
  const m = content.match(re);
  return m ? m[0] : '';
}

function stagedContent(file: string): string {
  const raw = allMode
    ? readFileSync(join(repoRoot, file), 'utf-8')
    : execFileSync('git', ['show', `:${file}`], { encoding: 'utf-8' });
  return raw.replace(/\r\n/g, '\n');
}

for (const file of staged) {
  const base = basename(file);
  let content: string;
  try {
    content = stagedContent(file);
  } catch (e) {
    fail(file, `cannot read staged content: ${(e as Error).message}`);
    continue;
  }

  // R1: filename. Paved-road AgDRs live at docs/agdr/AgDR-NNNN-slug.md.
  // Consumer-side AgDR-LOCAL files live at docs/agdr/local/AgDR-LOCAL-NNNN-slug.md
  // per AgDR-0006 §Mechanism point 2 — both share the same R1-R28 quality bar.
  const isLocalFile = file.replace(/\\/g, '/').startsWith('docs/agdr/local/');
  const filenameRe = isLocalFile
    ? /^AgDR-LOCAL-\d{4}-[a-z0-9-]+\.md$/
    : /^AgDR-\d{4}-[a-z0-9-]+\.md$/;
  if (!filenameRe.test(base)) {
    fail(
      file,
      isLocalFile
        ? 'filename must match AgDR-LOCAL-NNNN-slug.md (lowercase slug)'
        : 'filename must match AgDR-NNNN-slug.md (lowercase slug)',
    );
    continue;
  }
  // Derive fileId by extracting the AgDR id prefix. Works for both
  // `AgDR-NNNN` (9 chars) and `AgDR-LOCAL-NNNN` (15 chars). The match is
  // anchored so we don't trip on greedy `-` consumption in slugs.
  const idMatch = base.match(/^(AgDR-(?:LOCAL-)?\d{4})-/);
  const fileId = idMatch ? idMatch[1] : '';

  // R2: frontmatter
  const { fm, body } = parseFrontmatter(content);
  if (!fm) {
    fail(file, "missing or unclosed frontmatter (must start with '---' on line 1)");
    continue;
  }
  if (Object.keys(fm).length === 0) {
    fail(file, 'frontmatter block is empty');
    continue;
  }

  // R3: required fields
  for (const field of REQUIRED_FM_FIELDS) {
    if (!fm[field]) {
      fail(file, `frontmatter missing required field: ${field}`);
    }
  }

  // R4: language
  if (fm.language !== 'en') {
    fail(file, `language must be 'en', got '${fm.language}'`);
  }

  // R5: id. Paved-road: AgDR-NNNN. Consumer-side AgDR-LOCAL: AgDR-LOCAL-NNNN.
  const idRe = isLocalFile ? /^AgDR-LOCAL-\d{4}$/ : /^AgDR-\d{4}$/;
  if (!idRe.test(fm.id || '')) {
    fail(
      file,
      isLocalFile
        ? `id must match AgDR-LOCAL-NNNN, got '${fm.id}'`
        : `id must match AgDR-NNNN, got '${fm.id}'`,
    );
  } else if (fm.id !== fileId) {
    fail(file, `id (${fm.id}) does not match filename prefix (${fileId})`);
  }

  // R6: license_osi
  if (!['true', 'false', 'not-applicable'].includes(fm.license_osi ?? '')) {
    fail(file, `license_osi must be 'true', 'false', or 'not-applicable', got '${fm.license_osi}'`);
  }

  // R7: cost_model
  if (!COST_MODELS.includes(fm.cost_model ?? '')) {
    fail(file, `cost_model must be one of: ${COST_MODELS.join(', ')}; got '${fm.cost_model}'`);
  }

  // R8: cost_exception_reason
  if (fm.cost_model === 'freemium-gated' || fm.cost_model === 'paid-only') {
    if (!fm.cost_exception_reason) {
      fail(file, `cost_model=${fm.cost_model} requires non-empty cost_exception_reason field`);
    }
  }

  // R9: H1
  if (!/^# .+/m.test(content)) {
    fail(file, "missing H1 title (line starting with '# ')");
  }

  // R10: Y-statement within first 30 body lines
  const bodyFirst30 = body.split('\n').slice(0, 30).join('\n');
  if (!/^> In the context of/m.test(bodyFirst30)) {
    fail(
      file,
      "missing Y-statement: blockquote starting with '> In the context of' within first 30 body lines",
    );
  }

  // R11: Options Considered table ≥2 data rows
  const optsSection = getSection(content, 'Options Considered');
  if (!optsSection) {
    fail(file, "missing '## Options Considered' section");
  } else {
    const pipeRows = (optsSection.match(/^\|.+\|.+\|/gm) || []).length;
    if (pipeRows - 2 < 2) {
      fail(file, `Options Considered table needs at least 2 data rows (found ${pipeRows - 2})`);
    }
  }

  // R12: Decision contains 'because'
  const decisionSection = getSection(content, 'Decision');
  if (!decisionSection) {
    fail(file, "missing '## Decision' section");
  } else if (!/because/i.test(decisionSection)) {
    fail(file, "'## Decision' section must contain the word 'because'");
  }

  // R13: Artifacts ≥3 distinct URLs
  const artifactsSection = getSection(content, 'Artifacts');
  if (!artifactsSection) {
    fail(file, "missing '## Artifacts' section");
  } else {
    const urls = new Set<string>();
    const urlRe = /https?:\/\/[^\s<>")]+/g;
    let m;
    while ((m = urlRe.exec(artifactsSection)) !== null) {
      urls.add(m[0]);
    }
    if (urls.size < 3) {
      fail(
        file,
        `Artifacts section must cite at least 3 distinct external URLs (web sources); found ${urls.size}`,
      );
    }
  }

  // R14: boring_choice
  if (!BORING_CHOICES.includes(fm.boring_choice ?? '')) {
    fail(
      file,
      `boring_choice must be one of: ${BORING_CHOICES.join(', ')}; got '${fm.boring_choice}'`,
    );
  }

  // R15: boring_exception_reason
  if (fm.boring_choice === 'modern' && !fm.boring_exception_reason) {
    fail(
      file,
      "boring_choice=modern requires non-empty boring_exception_reason field (per Dan McKinley 'three paragraphs of pain' framing)",
    );
  }

  // R17: cross-AgDR link integrity
  const linkMatches = content.matchAll(/\(AgDR-\d{4}-[a-z0-9-]+\.md\)/g);
  const badLinks = new Set<string>();
  for (const lm of linkMatches) {
    const target = lm[0].slice(1, -1);
    if (!existsSync(join(agdrDir, target))) {
      badLinks.add(target);
    }
  }
  if (badLinks.size) {
    fail(
      file,
      `broken cross-AgDR link(s) — target file(s) do not exist: ${[...badLinks].join(',')}`,
    );
  }

  // R18: SPDX
  const licenseTrimmed = (fm.license || '').trim();
  const licensePrimary = (licenseTrimmed.split(/ \+ | \(/)[0] ?? '').trim();
  if (!SPDX_PRIMARY_ALLOWED.test(licensePrimary)) {
    fail(
      file,
      `license '${licensePrimary}' not a recognized SPDX identifier (https://spdx.org/licenses/) — primary token must be one of MIT/Apache-2.0/BSD-*/ISC/MPL-2.0/GPL-*/LGPL-*/AGPL-3.0/CC0-1.0/CC-BY-*/Unlicense/Zlib/EPL-2.0/0BSD/BSL-1.0/Proprietary/not-applicable`,
    );
  }

  // R20: typed verification_* fields (per AgDR-0001 §5)
  if (fm.verification) {
    fail(
      file,
      "R20 — legacy 'verification:' field is retired (replaced by typed verification_config: / verification_script: / verification_checklist: / verification_runbook: per AgDR-0001 §5)",
    );
  }
  // R52: operational_surface (AgDR-0215) — required forcing function for /sweep coverage
  validateOperationalSurface(file, content);

  const verif = parseVerifications(content);
  if (verif.present) {
    // ── New model: verifications list (AgDR-0156 §5) — subject × mechanism × invocation ──
    validateVerifications(file, verif.entries);
  } else {
    // ── Legacy tier model (dual-accepted during the AgDR-0156 verifications migration window) ──
    const tier = fm.tier;
    const vConfig = fm.verification_config || '';
    const vScript = fm.verification_script || '';
    const vChecklist = fm.verification_checklist || '';
    const vRunbook = fm.verification_runbook || '';
    if (!tier) {
      fail(
        file,
        "R20 — missing 'tier:' frontmatter field (every AgDR must declare tier 1/2/3/4 per AgDR-0156)",
      );
    } else if (!/^[1-4]$/.test(tier)) {
      fail(
        file,
        `R20 — tier='${tier}' invalid; must be 1, 2, 3, or 4 per AgDR-0156 classification`,
      );
    } else {
      if (tier === '1') {
        if (!vConfig)
          fail(
            file,
            "R20 — tier=1 requires 'verification_config:' field (canonical config artefact pointer)",
          );
        if (vScript)
          fail(
            file,
            "R20 — tier=1 must NOT declare 'verification_script:' (only verification_config: allowed)",
          );
        if (vChecklist)
          fail(
            file,
            "R20 — tier=1 must NOT declare 'verification_checklist:' (only verification_config: allowed)",
          );
        if (vRunbook)
          fail(
            file,
            "R20 — tier=1 must NOT declare 'verification_runbook:' (only verification_config: allowed)",
          );
      } else if (tier === '2') {
        if (!vScript)
          fail(
            file,
            "R20 — tier=2 requires 'verification_script:' field (executable check artefact pointer)",
          );
        if (vChecklist)
          fail(
            file,
            "R20 — tier=2 must NOT declare 'verification_checklist:' (only verification_script: + optional verification_config: allowed)",
          );
        if (vRunbook)
          fail(
            file,
            "R20 — tier=2 must NOT declare 'verification_runbook:' (only verification_script: + optional verification_config: allowed)",
          );
      } else if (tier === '3') {
        if (!vChecklist)
          fail(
            file,
            "R20 — tier=3 requires 'verification_checklist:' field (PR review checklist fragment pointer)",
          );
        if (vConfig)
          fail(
            file,
            "R20 — tier=3 must NOT declare 'verification_config:' (only verification_checklist: allowed)",
          );
        if (vScript)
          fail(
            file,
            "R20 — tier=3 must NOT declare 'verification_script:' (only verification_checklist: allowed)",
          );
        if (vRunbook)
          fail(
            file,
            "R20 — tier=3 must NOT declare 'verification_runbook:' (only verification_checklist: allowed)",
          );
      } else if (tier === '4') {
        if (!vRunbook)
          fail(
            file,
            "R20 — tier=4 requires 'verification_runbook:' field (calendar/runbook fragment pointer)",
          );
        if (vConfig)
          fail(
            file,
            "R20 — tier=4 must NOT declare 'verification_config:' (only verification_runbook: allowed)",
          );
        if (vScript)
          fail(
            file,
            "R20 — tier=4 must NOT declare 'verification_script:' (only verification_runbook: allowed)",
          );
        if (vChecklist)
          fail(
            file,
            "R20 — tier=4 must NOT declare 'verification_checklist:' (only verification_runbook: allowed)",
          );
      }
      // R20 PATH / R29 / R30 — path existence + drift detection
      //   R20 (WARN)  — non-existent path NOT under paved-road-owned dir (legacy consumer-project paths)
      //   R29 (FAIL)  — non-existent path UNDER paved-road-owned dir (templates/, scripts/fitness/, fragments/*)
      //   R30 (FAIL)  — verification_config under templates/** requires matching verification_config_sha256
      const pathFields = {
        verification_config: vConfig,
        verification_script: vScript,
        verification_checklist: vChecklist,
        verification_runbook: vRunbook,
      };
      for (const [name, val] of Object.entries(pathFields)) {
        if (!val) continue;
        const abs = join(repoRoot, val);
        if (!existsSync(abs)) {
          if (isPavedRoadOwned(val)) {
            fail(
              file,
              `R29 — ${name} points to non-existent paved-road artefact: '${val}' (this repo OWNS files under ${PAVED_ROAD_OWNED_PREFIXES.join(', ')}; dangling pointer is a corpus integrity bug)`,
            );
          } else {
            console.log(
              `${YEL}R20 PATH WARN${NC} for ${file}: ${name} points to non-existent path: '${val}' (legacy consumer-project path; non-blocking until I.F.4 CLI lands)`,
            );
          }
        }
      }

      // R30 — SHA-256 pin for templates/** verification_config
      if (vConfig && isTemplatePath(vConfig)) {
        const abs = join(repoRoot, vConfig);
        const pinned = (fm.verification_config_sha256 || '').toLowerCase();
        if (existsSync(abs)) {
          if (!pinned) {
            fail(
              file,
              `R30 — verification_config points under templates/** ('${vConfig}') but 'verification_config_sha256:' is missing (per AgDR-0156 §2a). Compute with: sha256sum ${vConfig}`,
            );
          } else if (!/^[0-9a-f]{64}$/.test(pinned)) {
            fail(
              file,
              `R30 — verification_config_sha256 malformed: '${pinned}' (must be 64 hex chars, lowercase)`,
            );
          } else {
            const actual = sha256OfFile(abs);
            if (pinned !== actual) {
              fail(
                file,
                `R30 — verification_config_sha256 mismatch for '${vConfig}'\n     pinned:  ${pinned}\n     actual:  ${actual}\n     (template content drifted from pin — update frontmatter intentionally if the edit was deliberate)`,
              );
            }
          }
        }
      }
    }
  }

  // R21-R28: Baseline & Deviations (AgDR-0005)
  const bdSection = getSection(content, 'Baseline & Deviations');
  if (!bdSection) {
    fail(
      file,
      "missing '## Baseline & Deviations' section (AgDR-0005 — required for vendor-doc alignment traceability)",
    );
  } else {
    if (!/^\*\*Baseline:\*\*/m.test(bdSection)) {
      fail(file, "Baseline & Deviations missing '**Baseline:**' line");
    }
    const accessedMatch = bdSection.match(/\*\*Accessed:\*\*\s+(\d{4}-\d{2}-\d{2})/);
    if (!accessedMatch) {
      fail(file, "Baseline & Deviations missing '**Accessed:** YYYY-MM-DD' (ISO-8601)");
    } else {
      const accessed = accessedMatch[1] ?? '';
      if (accessed > today) {
        fail(file, `Accessed date '${accessed}' is in the future (today=${today})`);
      }
      if (accessed < sixMoAgo) {
        console.log(
          `${YEL}AgDR BASELINE STALENESS WARNING${NC} for ${file}: Baseline accessed > 6 months ago (${accessed}) — consider re-verification`,
        );
      }
    }
    const alignMatch = bdSection.match(/\*\*Alignment:\*\*\s+(Full|Partial|N\/A)/);
    if (!alignMatch) {
      fail(
        file,
        "Baseline & Deviations missing '**Alignment:**' value (must be Full, Partial, or N/A)",
      );
    } else {
      const align = alignMatch[1] ?? '';
      if (align === 'Full') {
        if (!/^\*\*Verified aspects:\*\*/m.test(bdSection)) {
          fail(file, "Alignment=Full requires '**Verified aspects:**' list");
        } else {
          const va = bdSection.match(/\*\*Verified aspects:\*\*([\s\S]*?)(?=\n\*\*[A-Z]|\n## |$)/);
          const aspects = va ? ((va[1] ?? '').match(/^-\s+.+/gm) || []).length : 0;
          if (aspects < 3) {
            fail(file, `Alignment=Full requires ≥3 Verified aspects (found ${aspects})`);
          }
        }
      }
      if (align === 'Partial') {
        if (!/^\*\*Deviations:\*\*/m.test(bdSection)) {
          fail(file, "Alignment=Partial requires '**Deviations:**' table");
        } else {
          const dev = bdSection.match(/\*\*Deviations:\*\*([\s\S]*?)(?=\n\*\*[A-Z]|\n## |$)/);
          if (dev) {
            const devTable = dev[1] ?? '';
            const headerOk =
              /\|\s*Aspect\s*\|\s*Baseline recommendation\s*\|\s*Our choice\s*\|\s*Rationale\s*\|/.test(
                devTable,
              );
            if (!headerOk) {
              fail(
                file,
                "Alignment=Partial Deviations table must have header '| Aspect | Baseline recommendation | Our choice | Rationale |'",
              );
            }
            const allRows = (devTable.match(/^\|.+\|.+\|/gm) || []).length;
            const dataRows = allRows - 2;
            if (dataRows < 1) {
              fail(
                file,
                `Alignment=Partial Deviations table must have ≥1 data row (found ${dataRows})`,
              );
            }
            const dataRowLines = (devTable.match(/^\|.+\|/gm) || []).slice(2);
            const emptyCells = dataRowLines.filter((l) => /\|\s*\|/.test(l)).length;
            if (emptyCells > 0) {
              fail(
                file,
                'Alignment=Partial Deviations table has empty cells (all 4 columns must be filled)',
              );
            }
          }
        }
      }
      if (align === 'N/A') {
        if (!/^\*\*Justification:\*\*/m.test(bdSection)) {
          fail(file, "Alignment=N/A requires '**Justification:**' paragraph");
        } else {
          const j = bdSection.match(/\*\*Justification:\*\*([\s\S]*?)(?=\n\*\*[A-Z]|\n## |$)/);
          const justText = j ? (j[1] ?? '').replace(/\s/g, '') : '';
          if (justText.length < 20) {
            fail(
              file,
              `Alignment=N/A Justification must be ≥20 non-whitespace chars (found ${justText.length})`,
            );
          }
        }
      }
    }

    // R33-R37: Citation source quality (per AgDR-0176)
    const baselineLine = bdSection.match(/\*\*Baseline:\*\*\s+(.+)/);
    const baselineValue = baselineLine ? (baselineLine[1] ?? '').trim() : '';
    const isNABaseline =
      /\[None applicable\]\(N\/?A\)/i.test(baselineValue) ||
      /^\s*N\/?A\s*$/i.test(baselineValue) ||
      !baselineValue;

    if (!isNABaseline) {
      // R33: Archived presence
      const archivedMatch = bdSection.match(/\*\*Archived:\*\*\s+(\S+)/);
      if (!archivedMatch) {
        fail(
          file,
          "R33 — Baseline & Deviations missing '**Archived:**' (Internet Archive Wayback URL) — required when Baseline is not N/A (per AgDR-0176)",
        );
      } else if (!/^https:\/\/web\.archive\.org\/web\/\d+\/.+$/.test(archivedMatch[1] ?? '')) {
        // R34: Archived format
        fail(
          file,
          `R34 — '**Archived:**' must match 'https://web.archive.org/web/[0-9]+/...' pattern; got '${archivedMatch[1]}'`,
        );
      }
      // R35: SourceTier presence + enum
      const tierMatch = bdSection.match(/\*\*SourceTier:\*\*\s+(\S+)/);
      if (!tierMatch) {
        fail(
          file,
          `R35 — Baseline & Deviations missing '**SourceTier:**' (one of: ${SOURCE_TIERS.join(', ')}) — required when Baseline is not N/A (per AgDR-0176)`,
        );
      } else {
        const stier = (tierMatch[1] ?? '').trim();
        if (!SOURCE_TIERS.includes(stier)) {
          fail(
            file,
            `R35 — SourceTier='${stier}' invalid; must be one of: ${SOURCE_TIERS.join(', ')}`,
          );
        } else if (
          stier === 'personal-blog' &&
          (fm.tier === '1' ||
            parseVerifications(content).entries.some((e) => e.mechanism === 'hash-pin'))
        ) {
          // R37: personal-blog WARN on a mechanical/hash-pin decision (tier:1 legacy OR a hash-pin verifications entry)
          console.log(
            `${YEL}R37 WARN${NC} for ${file}: SourceTier='personal-blog' on a hash-pin/tier:1 AgDR — consider corroborating with vendor-docs / standards-body / peer-reviewed`,
          );
        }
      }
    }
  }

  // R36 + R38: moved to repo-wide async pass after this for-loop.

  // R41-R42: synthesis_kind presence + enum (per AgDR-0177)
  if (!fm.synthesis_kind) {
    fail(
      file,
      `R41 — frontmatter missing required 'synthesis_kind' (one of: ${SYNTHESIS_KINDS.join(', ')}) per AgDR-0177`,
    );
  } else if (!SYNTHESIS_KINDS.includes(fm.synthesis_kind)) {
    fail(
      file,
      `R42 — synthesis_kind='${fm.synthesis_kind}' invalid; must be one of: ${SYNTHESIS_KINDS.join(', ')} ('full-invention' is deliberately forbidden — reframe as forced-synthesis with documented standard search, or as meta-policy)`,
    );
  }

  // R43: forced-synthesis requires ## Standard search evidence section with ≥3 named standards (per AgDR-0177)
  if (fm.synthesis_kind === 'forced-synthesis') {
    const sseSection = getSection(content, 'Standard search evidence');
    if (!sseSection) {
      fail(
        file,
        "R43 — synthesis_kind=forced-synthesis requires '## Standard search evidence' body section (per AgDR-0177)",
      );
    } else {
      const namedStandards = (sseSection.match(/^-\s+\*\*[^*]+\*\*/gm) || []).length;
      if (namedStandards < 3) {
        fail(
          file,
          `R43 — '## Standard search evidence' must list ≥3 named standards (bullet format '- **Name** ...'); found ${namedStandards}`,
        );
      }
    }
  }

  // R44: user_validated_* required on R44 triggers (per AgDR-0177)
  const r44Trigger =
    ['forced-synthesis', 'meta-policy'].includes(fm.synthesis_kind ?? '') ||
    fm.boring_choice === 'modern' ||
    ['paid-only', 'freemium-gated'].includes(fm.cost_model ?? '');
  if (r44Trigger) {
    if (!fm.user_validated_date || !/^\d{4}-\d{2}-\d{2}$/.test(fm.user_validated_date)) {
      fail(
        file,
        `R44 — this AgDR triggers user-validation (synthesis_kind=${fm.synthesis_kind}, boring_choice=${fm.boring_choice}, cost_model=${fm.cost_model}) and requires 'user_validated_date:' (YYYY-MM-DD); got '${fm.user_validated_date}'. STOP. Ask the user "Valides-tu cette décision ?", wait for explicit yes, then fill the field with today's date and re-commit. Do not self-validate (see AGENTS.md).`,
      );
    }
    if (!fm.user_validated_by || fm.user_validated_by.trim() === '') {
      fail(
        file,
        `R44 — this AgDR triggers user-validation and requires non-empty 'user_validated_by:' (user name). STOP. Ask the user, fill in their name, re-commit. Do not self-validate.`,
      );
    }
    if (fm.status === 'executed' && (!fm.user_validated_date || !fm.user_validated_by)) {
      fail(
        file,
        "R44 — status='executed' on a user-validation-required AgDR forbidden without user_validated_date + user_validated_by populated",
      );
    }
  }

  // R45: Tier-4 runbook requires companion audit-log file (per AgDR-0178)
  if (fm.verification_runbook) {
    const runbookBase = basename(fm.verification_runbook, '.md');
    const auditLog = join(repoRoot, 'fragments', 'runbooks', 'audit-log', `${runbookBase}.log`);
    if (!existsSync(auditLog)) {
      fail(
        file,
        `R45 — Tier-4 AgDR with verification_runbook='${fm.verification_runbook}' requires companion audit-log file 'fragments/runbooks/audit-log/${runbookBase}.log' (may be empty — structural anchor per AgDR-0178)`,
      );
    }
  }

  // R46: Y-statement strict upstream Tip 5 (per AgDR-0001)
  // Match the Y-statement blockquote (lines starting with '>') immediately after the title.
  const yBlockMatch = content.match(/^# .+\n+((?:^>.*(?:\n|$))+)/m);
  if (yBlockMatch) {
    const yBlock = yBlockMatch[1] ?? '';
    // Multi-paragraph check: blank '>' line OR blank line inside the > block
    if (/^>\s*$/m.test(yBlock)) {
      fail(
        file,
        "R46 — Y-statement must be single-paragraph (no blank '>' lines); upstream me2resh format is one paragraph (per AgDR-0001)",
      );
    }
    const yText = yBlock.replace(/^>\s?/gm, '').replace(/\s+/g, ' ').trim();
    const wordCount = yText.split(/\s+/).filter(Boolean).length;
    if (wordCount > 60) {
      fail(
        file,
        `R46 — Y-statement is ${wordCount} words (BLOCK threshold 60); upstream Tip 5: "if it's too long, the decision might be too big". Tighten or split the decision.`,
      );
    } else if (wordCount > 40) {
      console.log(
        `${YEL}R46 WARN${NC} for ${file}: Y-statement is ${wordCount} words (WARN > 40, BLOCK > 60) — consider tightening`,
      );
    }
  }

  // R47: impossible cell — boring_choice=not-applicable + synthesis_kind=standard-adoption (per AgDR-0177)
  if (fm.boring_choice === 'not-applicable' && fm.synthesis_kind === 'standard-adoption') {
    fail(
      file,
      "R47 — impossible cell: boring_choice='not-applicable' + synthesis_kind='standard-adoption' is contradictory (adopting a named standard IS choosing a tool/artefact — set boring_choice to the standard's actual posture)",
    );
  }

  // R51: supersedes target validity, conditional (per AgDR-0001)
  if (fm.supersedes && fm.supersedes.trim() !== '') {
    const sup = fm.supersedes.trim();
    if (!/^AgDR-\d{4}$/.test(sup)) {
      fail(file, `R51 — supersedes='${sup}' must match 'AgDR-NNNN' pattern`);
    } else {
      const targetFile = readdirSync(agdrDir).find(
        (f) => f.startsWith(`${sup}-`) && f.endsWith('.md'),
      );
      if (!targetFile) {
        fail(file, `R51 — supersedes='${sup}' references a non-existent AgDR file in docs/agdr/`);
      }
    }
  }
}

// R16: corpus-wide WARN — modern tokens. In a consumer repo, the vendored
// paved-road corpus has its own innovation token accounting (managed upstream) ;
// re-counting here would warn about choices the consumer doesn't control.
if (exitCode === 0 && !isConsumerRepo) {
  const allAgdrs = readdirSync(agdrDir).filter((f) => /^AgDR-\d{4}-/.test(f));
  const modernList: string[] = [];
  for (const f of allAgdrs) {
    const content = readFileSync(join(agdrDir, f), 'utf-8');
    const { fm } = parseFrontmatter(content);
    if (fm && fm.status === 'executed' && fm.boring_choice === 'modern') {
      modernList.push(f);
    }
  }
  if (modernList.length > 3) {
    console.log(
      `${YEL}AgDR INNOVATION TOKEN BUDGET WARNING${NC}: ${modernList.length} modern choices (Dan McKinley budget = 3)`,
    );
    console.log('Modern AgDRs contributing to spend:');
    for (const f of modernList) console.log(`  - ${f}`);
    console.log(
      "Per McKinley, the 3-token budget is 'fixed for a long while' but not absolute. Document the exception in your commit message if conscious overspend.",
    );
  }
}

if (exitCode === 0) {
  console.log(`${GRN}AgDR conformance OK${NC} (${staged.length} file(s) checked)`);
}

// R19: corpus-wide numbering holes (warning). Same consumer-repo skip rationale
// as R16 — the vendored paved-road numbering is managed upstream.
if (exitCode === 0 && !isConsumerRepo) {
  const ids = readdirSync(agdrDir)
    .filter((f) => /^AgDR-\d{4}-/.test(f))
    .map((f) => parseInt(f.slice(5, 9), 10))
    .sort((a, b) => a - b);
  if (ids.length) {
    const min = ids[0] ?? 0;
    const max = ids[ids.length - 1] ?? 0;
    const set = new Set(ids);
    const holes: string[] = [];
    for (let i = min; i <= max; i++) {
      if (!set.has(i)) holes.push(`AgDR-${String(i).padStart(4, '0')}`);
    }
    if (holes.length) {
      console.log(
        `${YEL}AgDR NUMBERING HOLES${NC} (corpus-wide WARNING — not blocking): ${holes.join(' ')}`,
      );
      console.log('Consider renumbering on next refactor pass for dense sequence.');
    }
  }
}

// R36 + R38 + R39 + R40: repo-wide URL discipline (per AgDR-0176)
//   R36 — every URL's domain MUST NOT appear in fragments/citation-quality/ai-farm-denylist.txt
//   R38 — every URL must resolve (HEAD, follow ≤5 redirects, 10s timeout). BLOCK on 4xx/5xx/DNS-not-found. WARN on timeout/conn-refused/network-error.
//   R39 — 30-day cache at fragments/citation-quality/url-status.cache (gitignored). New URLs always verified.
//   R40 — skip lock files, build artefacts, .min.js, and lines containing magic comment `# agdr-skip-url-check` or `// agdr-skip-url-check`.

const SKIP_FILE_RES: RegExp[] = [
  /(?:^|\/)pnpm-lock\.yaml$/i,
  /(?:^|\/)package-lock\.json$/i,
  /(?:^|\/)yarn\.lock$/i,
  /(?:^|\/)Cargo\.lock$/i,
  /(?:^|\/)poetry\.lock$/i,
  /(?:^|\/)uv\.lock$/i,
  /(?:^|\/)Pipfile\.lock$/i,
  /(?:^|\/)\.lock$/i,
  /(?:^|\/)dist\//i,
  /(?:^|\/)build\//i,
  /(?:^|\/)node_modules\//i,
  /(?:^|\/)\.git\//i,
  /(?:^|\/)\.next\//i,
  /(?:^|\/)\.turbo\//i,
  /\.min\.js$/i,
  /\.min\.css$/i,
];
const SKIP_LINE_RE = /(?:#|\/\/)\s*agdr-skip-url-check\b/;
const TEXT_FILE_RE =
  /\.(?:md|mdx|ts|tsx|js|jsx|mjs|cjs|py|sh|bash|zsh|fish|yml|yaml|json|toml|conf|cron|ini|env|example|sample|cfg|properties|xml|html|css|scss|less|sql|rs|go|java|kt|rb|php|c|cpp|h|hpp|swift|hcl|tf|tfvars|nix|fish|lua|r|jl|dart|graphql|gql|proto)$/i;
const TEXT_FILE_NAMED =
  /^(?:Makefile|Dockerfile|CODEOWNERS|MEMORY|README|LICENSE|CHANGELOG|CONTRIBUTING|AUTHORS|NOTICE|\.gitignore|\.gitattributes|\.editorconfig|\.dockerignore|AGENTS\.md)$/i;
const URL_RE = /https?:\/\/[^\s<>"'\\`,)\]}]+/g;
const URL_CACHE_PATH = join(repoRoot, 'fragments', 'citation-quality', 'url-status.cache');
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const HEAD_TIMEOUT_MS = 10_000;
const URL_CONCURRENCY = 10;

type CacheEntry = { status: string; date: string };

function loadUrlCache(): Map<string, CacheEntry> {
  const cache = new Map<string, CacheEntry>();
  if (!existsSync(URL_CACHE_PATH)) return cache;
  for (const line of readFileSync(URL_CACHE_PATH, 'utf-8').split('\n')) {
    const parts = line.split('\t');
    if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
      cache.set(parts[0], { status: parts[1], date: parts[2] });
    }
  }
  return cache;
}

function saveUrlCache(cache: Map<string, CacheEntry>): void {
  const dir = dirname(URL_CACHE_PATH);
  if (!existsSync(dir)) return;
  const lines: string[] = [];
  for (const [url, entry] of cache) lines.push(`${url}\t${entry.status}\t${entry.date}`);
  writeFileSync(URL_CACHE_PATH, lines.join('\n') + '\n');
}

function isCacheFresh(entry: CacheEntry): boolean {
  const verified = new Date(entry.date).getTime();
  if (isNaN(verified)) return false;
  return Date.now() - verified <= CACHE_TTL_MS;
}

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

async function tryMethod(
  url: string,
  method: 'HEAD' | 'GET',
  extraHeaders: Record<string, string> = {},
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HEAD_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method,
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': UA, Accept: '*/*', ...extraHeaders },
    });
    if (res.status >= 200 && res.status < 300) return '2xx';
    return `${res.status}`;
  } catch (e: unknown) {
    const err = e as { name?: string; code?: string; cause?: { code?: string } };
    if (err.name === 'AbortError') return 'TIMEOUT';
    const code = err.cause?.code || err.code || '';
    if (code === 'ENOTFOUND') return 'DNS_NOTFOUND';
    if (code === 'ECONNREFUSED') return 'CONN_REFUSED';
    if (code === 'ETIMEDOUT' || code === 'UND_ERR_CONNECT_TIMEOUT') return 'TIMEOUT';
    if (code === 'ENETUNREACH' || code === 'EHOSTUNREACH') return 'NETWORK_UNREACHABLE';
    return 'NETWORK_ERROR';
  } finally {
    clearTimeout(timer);
  }
}

async function checkUrl(url: string): Promise<string> {
  // 1) HEAD first — fastest, no body download
  const headStatus = await tryMethod(url, 'HEAD');
  if (headStatus === '2xx') return '2xx';
  // DNS failure means the host itself doesn't resolve — GET cannot help.
  if (headStatus === 'DNS_NOTFOUND') return 'DNS_NOTFOUND';
  if (['TIMEOUT', 'CONN_REFUSED', 'NETWORK_ERROR', 'NETWORK_UNREACHABLE'].includes(headStatus))
    return headStatus;
  // 2) GET fallback with Range: bytes=0-0 — for HEAD-incompatible/anti-bot servers
  // (npmjs, medium, hn, gitlab, and many WAFs that 404 or 403 a bare HEAD but
  // serve GET). A 404 on HEAD is NOT trusted as link-rot until GET also fails.
  const getStatus = await tryMethod(url, 'GET', { Range: 'bytes=0-0' });
  return getStatus;
}

function shouldSkipFile(path: string): boolean {
  const norm = path.replace(/\\/g, '/');
  return SKIP_FILE_RES.some((re) => re.test(norm));
}

function isTextFile(path: string): boolean {
  const name = basename(path);
  return TEXT_FILE_NAMED.test(name) || TEXT_FILE_RE.test(name);
}

function listAllTextFiles(): string[] {
  const out: string[] = [];
  const walk = (rel: string): void => {
    const abs = rel ? join(repoRoot, rel) : repoRoot;
    let entries;
    try {
      entries = readdirSync(abs, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const childRel = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (shouldSkipFile(childRel + '/')) continue;
        if (e.name.startsWith('.git')) continue;
        walk(childRel);
      } else if (e.isFile() && isTextFile(e.name) && !shouldSkipFile(childRel)) {
        out.push(childRel);
      }
    }
  };
  walk('');
  return out;
}

let scanFiles: string[];
if (localsOnlyMode) {
  // --locals-only: skip the repo-wide URL pass entirely. Consumer projects
  // running this against `docs/agdr/local/` typically don't want to pay the
  // N-thousand-URLs HEAD cost across the vendored paved-road corpus.
  scanFiles = [];
} else if (allMode) {
  scanFiles = listAllTextFiles();
} else {
  const all = execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACM'], {
    encoding: 'utf-8',
  });
  scanFiles = all
    .split('\n')
    .filter(Boolean)
    .filter((f) => isTextFile(f) && !shouldSkipFile(f));
}

const urlCache = loadUrlCache();
const denylistFinal = loadDenylist();
let cacheDirty = false;

// 1) Extract all (file, url) pairs, applying R40 line-skip
type FileUrl = { file: string; url: string };
const fileUrlPairs: FileUrl[] = [];
const seenPerFile = new Map<string, Set<string>>();
for (const file of scanFiles) {
  const abs = join(repoRoot, file);
  if (!existsSync(abs)) continue;
  let raw: string;
  try {
    raw = readFileSync(abs, 'utf-8');
  } catch {
    continue;
  }
  if (raw.length > 5_000_000) continue; // skip files > 5 MB
  raw = raw.replace(/\r\n/g, '\n');
  const seen = new Set<string>();
  for (const line of raw.split('\n')) {
    if (SKIP_LINE_RE.test(line)) continue;
    const ms = line.match(URL_RE);
    if (!ms) continue;
    for (const m of ms) {
      // strip trailing prose / markdown punctuation (.,;:!?> and * _ ~ `)
      const cleaned = m.replace(/[.,;:!?>*_~`]+$/, '');
      // URL_RE stops at ')', so a Wikipedia-style `Foo_(bar)` arrives truncated as
      // `Foo_(bar` (unmatched '('). That is an extraction artifact, not link-rot —
      // skip rather than BLOCK.
      if ((cleaned.match(/\(/g) || []).length !== (cleaned.match(/\)/g) || []).length) continue;
      // Drop template-placeholder URLs (any `{…}` var like `{doi}`, `${var}`, `<%= %>`).
      if (cleaned.includes('{') || /<%=/.test(cleaned)) continue;
      // R38 scope: skip hosts that can never resolve publicly — loopback and
      // single-label (dot-less) hostnames (docker-compose service names like
      // `minio`, `seaweedfs-s3`). These are local/internal by construction, not
      // link-rot candidates; HEAD-checking them yields false DNS_NOTFOUND/404
      // BLOCKs (the link-rot gate is for external citations, AgDR-0176).
      try {
        const parsed = new URL(cleaned);
        const host = parsed.hostname.toLowerCase();
        if (
          host === 'localhost' ||
          host === '0.0.0.0' ||
          host === '::1' ||
          /^127\./.test(host) ||
          !host.includes('.') ||
          // consumer-configured allowlist (own auth-gated forge, etc.)
          urlAllowlistHosts.has(host) ||
          [...urlAllowlistHosts].some((a) => host.endsWith('.' + a)) ||
          // CI action references (`owner/repo@ref`) are version-pin syntax, not
          // navigable URLs — the forge 404s on the `@ref` path (false link-rot).
          parsed.pathname.includes('@') ||
          // RFC 2606 / RFC 6761 reserved-for-documentation domains — intentional
          // non-resolving examples in docs, never real citations.
          /(^|\.)(example\.(com|net|org)|example|test|invalid)$/.test(host)
        )
          continue;
      } catch {
        /* malformed URL — leave for downstream handling */
      }
      if (!seen.has(cleaned)) {
        seen.add(cleaned);
        fileUrlPairs.push({ file, url: cleaned });
      }
    }
  }
  seenPerFile.set(file, seen);
}

// 2) R36: denylist (cheap, no I/O — do first, may BLOCK before any HTTP)
if (denylistFinal.size > 0) {
  for (const { file, url } of fileUrlPairs) {
    let domain = '';
    try {
      domain = new URL(url).hostname.toLowerCase();
    } catch {
      continue;
    }
    for (const banned of denylistFinal) {
      if (domain === banned || domain.endsWith('.' + banned)) {
        fail(
          file,
          `R36 — URL uses denylisted domain '${domain}' (matched fragments/citation-quality/ai-farm-denylist.txt entry '${banned}'); occurrence: ${url}`,
        );
        break;
      }
    }
  }
}

// 3) R38 + R39: HEAD verification with cache, parallel batches
const distinctUrls = Array.from(new Set(fileUrlPairs.map((p) => p.url)));
const urlsToCheck = distinctUrls.filter((u) => {
  const c = urlCache.get(u);
  return !c || !isCacheFresh(c);
});

if (urlsToCheck.length > 0) {
  if (allMode || urlsToCheck.length > 5) {
    console.log(
      `R38 verifying ${urlsToCheck.length} URL(s) via HEAD (${distinctUrls.length - urlsToCheck.length} from 30-day cache)...`,
    );
  }
  for (let i = 0; i < urlsToCheck.length; i += URL_CONCURRENCY) {
    const batch = urlsToCheck.slice(i, i + URL_CONCURRENCY);
    const results = await Promise.all(
      batch.map(async (u) => {
        const status = await checkUrl(u);
        return { url: u, status };
      }),
    );
    for (const { url, status } of results) {
      urlCache.set(url, { status, date: today });
      cacheDirty = true;
    }
  }
}

// 4) R38: act on each URL's status (BLOCK / WARN), report per file
const reportedBlock = new Set<string>(); // dedupe `${file}\t${url}` reports
for (const { file, url } of fileUrlPairs) {
  const entry = urlCache.get(url);
  if (!entry) continue;
  const key = `${file}\t${url}`;
  if (reportedBlock.has(key)) continue;
  reportedBlock.add(key);
  if (entry.status === '2xx') continue;
  if (entry.status === '404' || entry.status === 'DNS_NOTFOUND') {
    // BLOCK only on link-rot (404) or hallucinated domain (DNS_NOTFOUND).
    fail(
      file,
      `R38 — URL '${url}' resolves to ${entry.status} (link-rot or hallucinated domain). BLOCK per AgDR-0176. Fix the URL, or add line-magic '# agdr-skip-url-check' if intentionally non-resolving (example/test/RFC-reserved).`,
    );
  } else {
    // 403/405/429/5xx + network errors → WARN (anti-bot, no-HEAD-support, rate-limit, transient).
    console.log(
      `${YEL}R38 WARN${NC} for ${file}: URL '${url}' returned '${entry.status}' (non-fatal — anti-bot / no-HEAD-support / rate-limit / transient / network error). Will re-check after 30-day cache lapses.`,
    );
  }
}

if (cacheDirty) {
  saveUrlCache(urlCache);
}

// Windows/Node: the R38 URL pass uses global `fetch` (undici), whose keep-alive
// socket pool leaves async handles open. Calling process.exit() with those still
// open trips a libuv assertion (`!(handle->flags & UV_HANDLE_CLOSING)`, src/win/
// async.c) and aborts the pre-commit hook (code 127) on win32. Close undici's
// global dispatcher first so the pool is torn down before we exit. Best-effort +
// guarded: no-op on platforms/Node builds where the symbol or close() is absent,
// so this cannot regress the Linux/CI path.
try {
  const dispatcher = (globalThis as unknown as Record<symbol, { close?: () => Promise<void> }>)[
    Symbol.for('undici.globalDispatcher.1')
  ];
  if (dispatcher && typeof dispatcher.close === 'function') {
    await dispatcher.close();
  }
} catch {
  /* best-effort socket-pool teardown — ignore */
}

process.exit(exitCode);
