#!/usr/bin/env node
// Supply-chain image-pinning fitness function — AgDR-0134 (digest/version pinning).
//
// The sibling check-deployed-image.ts asserts the decided ENGINE (redis-vs-Valkey)
// via `image_contains`, and explicitly defers version/digest pinning to "AgDR-0134's
// concern". Nothing actually enforced that concern — so deployed services drifted to
// `:latest` (metabase / pact-broker / turbo-cache / unleash on the live VPS) while the
// repo composes carried digest pins, undetected. This check closes that gap.
//
// Layer 2 (default): scans deploy/ compose files — FAIL on any third-party image
//   tagged `:latest` or untagged.
// Layer 3 (`--live <file>`): one image ref per line (e.g. `docker inspect` output
//   over a least-privilege SSH key) — FAIL on any live `:latest`/untagged third-party
//   image. This is what catches repo-pinned-but-live-latest drift.
//
// Locally-built / first-party images are exempt: OLS app images (forgejo registry +
// `ols-*:tag` build outputs) are content-addressed by their CI `:sha` tag, not by a
// public registry digest. Third-party images MUST be `@sha256:` digest-pinned or carry
// a specific version tag (not `:latest`).
//
// Runs under Node native TypeScript type-stripping (no tsx), per run-all.ts.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const deployDir = join(root, 'deploy');

const liveIdx = process.argv.indexOf('--live');
const liveFile = liveIdx !== -1 ? process.argv[liveIdx + 1] : undefined;

// First-party / locally-built images are exempt (CI `:sha` content-addressing).
const FIRST_PARTY = [
  /^forgejo\.odinlascience\.fr\//, // OLS app registry (ols-backend/ols-frontend:sha)
  /^ols-[a-z0-9-]+:/, // locally-built (ols-postgres, ols-postgres-backup)
];
const isFirstParty = (img: string): boolean => FIRST_PARTY.some((re) => re.test(img));

// An image is pinned iff it carries an `@sha256:` digest OR a specific (non-latest)
// version tag. Untagged or `:latest` is a violation.
function pinViolation(img: string): string | null {
  if (isFirstParty(img)) return null;
  // strip an env-default like ${TAG:-latest} → treat as the default
  const resolved = img.replace(/\$\{[A-Z0-9_]+:-([^}]+)\}/g, '$1');
  if (resolved.includes('@sha256:')) return null; // digest-pinned ✓
  const lastColon = resolved.lastIndexOf(':');
  const lastSlash = resolved.lastIndexOf('/');
  const tag = lastColon > lastSlash ? resolved.slice(lastColon + 1) : '';
  if (!tag) return 'no tag (defaults to :latest)';
  if (tag === 'latest') return ':latest (floating — not reproducible)';
  return null; // specific version tag ✓ (digest would be stronger but tag is acceptable)
}

// ── Collect the image references to check ─────────────────────────────────────
function imagesInFile(p: string): string[] {
  const out: string[] = [];
  for (const raw of readFileSync(p, 'utf-8').split('\n')) {
    const m = raw.match(/^\s*image:\s*(\S.*)$/);
    if (!m || !m[1]) continue;
    // strip inline `# comment` in code (image refs never contain '#') —
    // avoids a backtracking-prone regex.
    const v = (m[1].split('#')[0] ?? '').trim().replace(/^["']|["']$/g, '');
    if (v) out.push(v);
  }
  return out;
}

function collectComposeImages(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...collectComposeImages(p));
    else if (/\.ya?ml$/.test(e.name) && !/\.local\.ya?ml$/.test(e.name))
      out.push(...imagesInFile(p));
  }
  return out;
}

let images: { img: string; src: string }[];
let layer: string;
if (liveFile) {
  layer = 'Layer 3 — LIVE (VPS)';
  images = readFileSync(liveFile, 'utf-8')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((img) => ({ img, src: 'live' }));
} else {
  layer = 'Layer 2 — repo (deploy/)';
  images = existsSync(deployDir)
    ? [...new Set(collectComposeImages(deployDir))].map((img) => ({ img, src: 'deploy/' }))
    : [];
}

// ── Verify ────────────────────────────────────────────────────────────────────
console.log(
  `\x1b[1mimage-pinning\x1b[0m (AgDR-0134) — ${images.length} third-party image(s) [${layer}]\n`,
);
let failures = 0;
for (const { img } of images) {
  if (isFirstParty(img)) continue;
  const v = pinViolation(img);
  if (v) {
    console.error(`  \x1b[31mFAIL\x1b[0m ${img} — ${v}`);
    failures++;
  }
}
if (failures > 0) {
  console.error(
    `\n\x1b[31m${failures} unpinned image(s) — AgDR-0134 requires digest/version pinning.\x1b[0m`,
  );
  process.exit(1);
}
console.log(`\x1b[32mAll third-party images pinned (no :latest).\x1b[0m`);
