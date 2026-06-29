// AgDR-0215 — auto-derived operational-surfaces inventory. Inverts every AgDR's
// `operational_surface:` list (the inspectable surfaces a human/agent triages —
// dashboards, error trackers, log queries, issue/CI/dep queues) into the
// /sweep inventory at docs/sre/operational-surfaces.md. Mirror of the
// governs:->GOVERNANCE-INDEX pattern (AgDR-0182) on the codegen-with-markers
// rails (AgDR-0200): run with --write to update, without to diff (CI gate).
//
// Producer (sensa-paved-road): scans the paved corpus (docs/agdr/AgDR-NNNN-*.md).
// Consumer (a project with .paved-road.lock.json): scans the paved mirror PLUS
// its own docs/agdr/local/AgDR-LOCAL-NNNN-*.md so the consumer's concrete
// surfaces (its real Grafana / GlitchTip / Forgejo) appear alongside the paved
// ones. docs/sre/ is the consumer's own tree (not the vendored agdr mirror),
// so writing there is safe in both roles.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';

const root = process.cwd();
const pavedDir = join(root, 'docs/agdr');
const localDir = join(pavedDir, 'local');
const isConsumer = existsSync(join(root, '.paved-road.lock.json'));

interface Surface {
  id: string;
  file: string;
  tool: string;
  locator: string;
  inspect: string;
}

const surfaces: Surface[] = [];

function scan(dir: string, pattern: RegExp): void {
  if (!existsSync(dir)) return;
  for (const f of readdirSync(dir).filter((x) => pattern.test(x))) {
    const id = f.match(/^(AgDR-(?:LOCAL-)?\d{4})/)?.[1];
    if (!id) continue;
    const lines = readFileSync(join(dir, f), 'utf-8').split('\n');
    if (lines[0] !== '---') continue;
    const close = lines.indexOf('---', 1);
    if (close === -1) continue;
    const fm = lines.slice(1, close);
    const startIdx = fm.findIndex((l) => /^operational_surface:\s*(.*)$/.test(l));
    if (startIdx === -1) continue;
    const inline = (fm[startIdx]!.match(/^operational_surface:\s*(.*)$/)![1] || '').trim();
    if (inline === 'false') continue;
    const strip = (v: string) =>
      v
        .replace(/\s+#.*$/, '')
        .trim()
        .replace(/^["']|["']$/g, '');
    let cur: Partial<Surface> | null = null;
    for (let i = startIdx + 1; i < fm.length; i++) {
      const l = fm[i]!;
      if (/^[a-z0-9_]+:/.test(l)) break;
      if (l.trim() === '') continue;
      const item = l.match(/^\s*-\s*(.*)$/);
      if (item) {
        if (cur && cur.tool)
          surfaces.push({
            id,
            file: f,
            tool: cur.tool,
            locator: cur.locator ?? '',
            inspect: cur.inspect ?? '',
          });
        cur = {};
        const kv = (item[1] ?? '').match(/^([a-z0-9_]+):\s*(.*)$/);
        if (kv) (cur as Record<string, string>)[kv[1]!] = strip(kv[2] ?? '');
        continue;
      }
      const fld = l.match(/^\s+([a-z0-9_]+):\s*(.*)$/);
      if (fld && cur) (cur as Record<string, string>)[fld[1]!] = strip(fld[2] ?? '');
    }
    if (cur && cur.tool)
      surfaces.push({
        id,
        file: f,
        tool: cur.tool,
        locator: cur.locator ?? '',
        inspect: cur.inspect ?? '',
      });
  }
}

scan(pavedDir, /^AgDR-\d{4}-.+\.md$/);
if (isConsumer) scan(localDir, /^AgDR-LOCAL-\d{4}-.+\.md$/);
surfaces.sort((a, b) => a.tool.localeCompare(b.tool) || a.id.localeCompare(b.id));

const esc = (s: string) => s.replace(/\|/g, '\\|');
const note =
  '_Auto-derived by `scripts/fitness/gen-operational-surfaces.ts`' +
  (isConsumer ? ' (paved mirror + LOCAL)' : '') +
  ` — do not edit by hand. ${surfaces.length} surface(s) across ${new Set(surfaces.map((s) => s.tool)).size} tool(s)._`;

const L: string[] = [];
L.push('<!-- prettier-ignore-start -->');
// MD034: a locator may legitimately be a bare URL (e.g. the LiteLLM alias from
// AgDR-0219); markdownlint --fix would wrap it in <…> and break this generated
// file's freshness check. Disable it for the auto-derived block (the URL is
// sourced verbatim from the AgDR's operational_surface locator, not authored here).
L.push('<!-- markdownlint-disable MD034 -->');
L.push(note);
L.push('');
L.push('| Tool | Where to inspect (locator) | What to look for | AgDR |');
L.push('|------|----------------------------|------------------|------|');
for (const s of surfaces) {
  const href = s.id.startsWith('AgDR-LOCAL') ? `../agdr/local/${s.file}` : `../agdr/${s.file}`;
  L.push(`| \`${esc(s.tool)}\` | ${esc(s.locator)} | ${esc(s.inspect)} | [${s.id}](${href}) |`);
}
L.push('<!-- markdownlint-enable MD034 -->');
L.push('<!-- prettier-ignore-end -->');
const out = L.join('\n');

const begin = '<!-- BEGIN_OPERATIONAL_SURFACES -->';
const end = '<!-- END_OPERATIONAL_SURFACES -->';

const path = join(root, 'docs/sre/operational-surfaces.md');
let content: string;
if (existsSync(path)) {
  content = readFileSync(path, 'utf-8');
} else {
  content = [
    '# Operational surfaces — the /sweep inventory (auto-derived)',
    '',
    'Every inspectable operational surface declared by an AgDR `operational_surface:`',
    'field — the dashboards, error trackers, log queries and issue/CI/dependency',
    'queues a human or agent goes to *triage*. This is the source the `/sweep` skill',
    'walks; it is **not** a fitness-function list (those live in the verification',
    'catalogue). Regenerated by `scripts/fitness/gen-operational-surfaces.ts`',
    '(AgDR-0215, codegen-with-markers per AgDR-0200). Concrete instance URLs are',
    'specialized by the consumer in its `docs/agdr/local/` AgDRs.',
    '',
    begin,
    end,
    '',
  ].join('\n');
}

const bi = content.indexOf(begin);
const ei = content.indexOf(end);
if (bi === -1 || ei === -1) {
  console.error('markers not found in ' + path);
  process.exit(2);
}
const next = content.slice(0, bi + begin.length) + '\n' + out + '\n' + content.slice(ei);
if (process.argv.includes('--write')) {
  if (next !== content) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, next);
    console.log(`operational surfaces written: ${surfaces.length} surface(s)`);
  } else console.log('operational surfaces already up to date');
} else if (next !== content) {
  console.error(
    'operational-surfaces.md is STALE — run: npx tsx scripts/fitness/gen-operational-surfaces.ts --write',
  );
  process.exit(1);
} else {
  console.log(`operational surfaces up to date (${surfaces.length} surface(s))`);
}
