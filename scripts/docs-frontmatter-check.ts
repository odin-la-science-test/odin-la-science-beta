#!/usr/bin/env node
// AgDR-0144 documentation-hygiene checker (paved-road; canonical source in
// sensa-paved-road templates/monorepo-base/scripts/). The Diataxis quadrant
// READMEs promise "CI enforces presence + last_updated <12 months staleness" —
// this is that CI. Node native TypeScript type-stripping (no tsx / no deps),
// same convention as scripts/lint-migrations.ts. Invoke via `pnpm docs:frontmatter`.
//
// For every governed docs/*.md it requires the AgDR-0144 frontmatter schema
// (title / description / last_updated / audience / status; agdr_refs optional)
// and fails if last_updated is missing, unparseable, or older than 12 months.
//
// Excludes are TWO layers:
//   1. Universal (paved-road): the AgDR mirror, spr-generated aggregations,
//      gitignored scratch notes, and the agent-config / repo-meta files.
//   2. Consumer-specific: one path per line in `docs/.frontmatter-ignore`
//      (# comments allowed) — e.g. docs deferred to a later workstream, or
//      customer-facing docs that belong on the external site (AgDR-0145).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const DOCS_ROOT = 'docs';
const IGNORE_FILE = 'docs/.frontmatter-ignore';
const REQUIRED = ['title', 'description', 'last_updated', 'audience', 'status'] as const;
const AUDIENCE = new Set(['developer', 'operator', 'architect']);
const STATUS = new Set(['draft', 'review', 'published']);
const STALE_MONTHS = 12;

// Universal paved-road excludes (not documentation-quadrant content).
const EXCLUDE_PREFIXES = ['docs/agdr/'];
const EXCLUDE_EXACT = new Set([
  'docs/sre/calendar.md', // spr-generated aggregation (managed markers)
  'docs/AGENTS.md', // agent config (AgDR-0158/0191, spr-mirrored)
  'docs/CLAUDE.md',
  'docs/CONTRIBUTORS.md', // repo-meta
  'docs/CONVENTIONS.md',
]);

// Consumer-specific excludes from docs/.frontmatter-ignore (optional).
if (existsSync(IGNORE_FILE)) {
  for (const raw of readFileSync(IGNORE_FILE, 'utf-8').split('\n')) {
    const line = raw.split('#')[0].trim();
    if (line) EXCLUDE_EXACT.add(line.split('\\').join('/'));
  }
}

function isExcluded(rel: string): boolean {
  const p = rel.split('\\').join('/');
  if (p.endsWith('.local.md')) return true;
  if (EXCLUDE_EXACT.has(p)) return true;
  return EXCLUDE_PREFIXES.some((pre) => p.startsWith(pre));
}

function walk(dir: string, out: string[]): void {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (entry.endsWith('.md')) out.push(full);
  }
}

function parseFrontmatter(body: string): Record<string, string> | null {
  if (!body.startsWith('---\n') && !body.startsWith('---\r\n')) return null;
  const end = body.indexOf('\n---', 3);
  if (end === -1) return null;
  const block = body.slice(body.indexOf('\n') + 1, end);
  const fm: Record<string, string> = {};
  for (const line of block.split('\n')) {
    const trimmed = line.trim();
    const idx = trimmed.indexOf(':');
    if (idx <= 0) continue;
    const key = trimmed.slice(0, idx);
    if (!/^[a-z_]+$/.test(key)) continue;
    fm[key] = trimmed
      .slice(idx + 1)
      .trim()
      .replace(/^['"]|['"]$/g, '')
      .trim();
  }
  return fm;
}

const now = new Date();
const staleCutoff = new Date(now.getFullYear(), now.getMonth() - STALE_MONTHS, now.getDate());

const files: string[] = [];
walk(DOCS_ROOT, files);

const errors: string[] = [];
let checked = 0;

for (const file of files) {
  const rel = relative('.', file).split('\\').join('/');
  if (isExcluded(rel)) continue;
  checked++;
  const fm = parseFrontmatter(readFileSync(file, 'utf-8'));
  if (!fm) {
    errors.push(`${rel}: missing YAML frontmatter (AgDR-0144 schema required)`);
    continue;
  }
  for (const key of REQUIRED) {
    if (!fm[key]) errors.push(`${rel}: frontmatter missing required key '${key}'`);
  }
  if (fm.audience && !AUDIENCE.has(fm.audience))
    errors.push(`${rel}: audience '${fm.audience}' not in {developer,operator,architect}`);
  if (fm.status && !STATUS.has(fm.status))
    errors.push(`${rel}: status '${fm.status}' not in {draft,review,published}`);
  if (fm.last_updated) {
    const d = new Date(fm.last_updated);
    if (Number.isNaN(d.getTime()))
      errors.push(`${rel}: last_updated '${fm.last_updated}' is not a valid date`);
    else if (d < staleCutoff)
      errors.push(`${rel}: last_updated '${fm.last_updated}' is >${STALE_MONTHS} months stale`);
  }
}

if (errors.length > 0) {
  console.error(`\x1b[31m✖ docs frontmatter check — ${errors.length} error(s):\x1b[0m`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(
  `\x1b[32m✓ docs frontmatter check passed\x1b[0m (${checked} governed doc(s), AgDR-0144)`,
);
