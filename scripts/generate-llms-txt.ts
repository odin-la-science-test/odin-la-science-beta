#!/usr/bin/env node
// AgDR-0144 `llms.txt` generator (Anthropic / llmstxt.org AI-navigation
// standard). Emits docs/llms.txt from the frontmatter of the governed docs —
// any docs/*.md that carries a `title` + `description` frontmatter (so the
// scope tracks the frontmatter pass automatically; the AgDR mirror and
// un-frontmattered carve-outs are skipped without a duplicated exclude list).
// Node native TS-strip, no deps. Invoke via `pnpm docs:llms`; CI checks the
// committed file is up to date (`--check`).
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const DOCS_ROOT = 'docs';
const OUT = 'docs/llms.txt';

function walk(dir: string, out: string[]): void {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === 'agdr') continue; // vendored AgDR mirror — not navigation
      walk(full, out);
    } else if (entry.endsWith('.md')) out.push(full);
  }
}

function frontmatter(body: string): Record<string, string> | null {
  if (!body.startsWith('---\n') && !body.startsWith('---\r\n')) return null;
  const end = body.indexOf('\n---', 3);
  if (end === -1) return null;
  const fm: Record<string, string> = {};
  for (const line of body.slice(body.indexOf('\n') + 1, end).split('\n')) {
    const trimmed = line.trim();
    const idx = trimmed.indexOf(':');
    if (idx <= 0) continue;
    const key = trimmed.slice(0, idx);
    if (!/^[a-z_]+$/.test(key)) continue;
    fm[key] = trimmed
      .slice(idx + 1)
      .trim()
      .replace(/^['"]|['"]$/g, '')
      .replace(/''/g, "'")
      .trim();
  }
  return fm;
}

const files: string[] = [];
walk(DOCS_ROOT, files);

const byGroup = new Map<string, { rel: string; title: string; desc: string }[]>();
for (const file of files.sort()) {
  const fm = frontmatter(readFileSync(file, 'utf-8'));
  if (!fm?.title || !fm?.description) continue;
  const rel = relative(DOCS_ROOT, file).split('\\').join('/');
  const group = rel.includes('/') ? rel.slice(0, rel.indexOf('/')) : '(root)';
  if (!byGroup.has(group)) byGroup.set(group, []);
  byGroup.get(group)!.push({ rel, title: fm.title, desc: fm.description });
}

const lines: string[] = [
  '# OLS — internal documentation',
  '',
  '> Auto-generated from `docs/` frontmatter (AgDR-0144). AI-navigation index per the',
  '> llms.txt standard. Regenerate with `pnpm docs:llms`; do not edit by hand.',
  '',
];
for (const group of [...byGroup.keys()].sort()) {
  lines.push(`## ${group}`, '');
  for (const d of byGroup.get(group)!) lines.push(`- [${d.title}](${d.rel}): ${d.desc}`);
  lines.push('');
}
const content = lines.join('\n');

if (process.argv.includes('--check')) {
  let current = '';
  try {
    current = readFileSync(OUT, 'utf-8');
  } catch {
    /* missing */
  }
  if (current !== content) {
    console.error(`\x1b[31m✖ ${OUT} is out of date — run \`pnpm docs:llms\`\x1b[0m`);
    process.exit(1);
  }
  console.log(`\x1b[32m✓ ${OUT} up to date\x1b[0m`);
} else {
  writeFileSync(OUT, content, 'utf-8');
  console.log(`\x1b[32m✓ wrote ${OUT}\x1b[0m (${files.length} scanned)`);
}
