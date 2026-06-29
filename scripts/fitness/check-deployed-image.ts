#!/usr/bin/env node
// Deployment-conformance fitness function — AgDR-0156 §4 (subject: deployment).
//
// Compares each AgDR's declared deployment invariant against what OLS actually
// declares in deploy/compose/*.yml. This is the "Layer 2" (repo) check: it reads
// the committed compose files, NOT the live VPS (Layer 3 — opt-in, separate).
//
// It closes the divergence-blindness that let a host run `redis` while AgDR-0091
// mandated Valkey, or MinIO while AgDR-0090 mandated SeaweedFS: nothing compared
// the *declared* engine to the *deployed* image. Now `pnpm fitness:check` does.
//
// Each `subject: deployment` AgDR entry carries an `expect:` map:
//   expect: { image_contains: 'valkey/valkey' }            # engine present anywhere
//   expect: { service: redis, image_contains: 'valkey/valkey' }  # scoped to a service
//   expect: { service: web, image: 'nginx:alpine' }        # exact image
// `image_contains` asserts the decided ENGINE (redis-vs-valkey is the invariant);
// exact-version/digest pinning is AgDR-0134's concern, not this check's.
//
// Runs under Node native TypeScript type-stripping (no tsx), per run-all.ts.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const composeDir = join(root, 'deploy/compose');
const agdrDir = join(root, 'docs/agdr');

// Layer 3 (opt-in): `--live <file>` compares against the images ACTUALLY running
// on the VPS (one image ref per line, e.g. `docker ps --format '{{.Image}}'` piped
// over a least-privilege forced-command SSH key). Without it, Layer 2 (repo compose)
// is checked. CI runs Layer 3 on a schedule to catch repo-vs-prod drift.
const liveIdx = process.argv.indexOf('--live');
const liveFile = liveIdx !== -1 ? process.argv[liveIdx + 1] : undefined;
const liveImages = liveFile
  ? readFileSync(liveFile, 'utf-8')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
  : null;

// ── 1. Build a service -> image map across every compose file ─────────────────
// Collect deployed compose files recursively (SeaweedFS lives in a subdir),
// excluding *.local.yml — the local-dev stack legitimately runs different images
// (e.g. local MinIO) and is not the deployed target.
function walkCompose(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walkCompose(p));
    else if (/^docker-compose.*\.ya?ml$/.test(e.name) && !/\.local\.ya?ml$/.test(e.name))
      out.push(p);
  }
  return out;
}

const svcImage = new Map<string, string>();
if (existsSync(composeDir)) {
  for (const file of walkCompose(composeDir)) {
    let inServices = false;
    let cur: string | null = null;
    for (const raw of readFileSync(file, 'utf-8').split('\n')) {
      const top = raw.match(/^([a-z0-9_-]+):\s*$/);
      if (top) {
        inServices = top[1] === 'services';
        cur = null;
        continue;
      }
      if (!inServices) continue;
      const svc = raw.match(/^ {2}([a-z0-9_-]+):\s*$/);
      if (svc) {
        cur = svc[1] ?? null;
        continue;
      }
      const img = raw.match(/^ {4}image:(.+)$/);
      if (img && cur) svcImage.set(cur, (img[1] ?? '').trim().replace(/^["']|["']$/g, ''));
    }
  }
}

// Also collect base images from build Dockerfiles under deploy/ (built services
// like the WAL-G-augmented postgres have no compose `image:` line — their engine
// is the Dockerfile `FROM`). These join the "any service" image pool.
const fromImages: string[] = [];
function walkDockerfiles(dir: string): void {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walkDockerfiles(p);
    else if (/dockerfile/i.test(e.name)) {
      for (const raw of readFileSync(p, 'utf-8').split('\n')) {
        const m = raw.match(/^FROM\s+(\S+)/i);
        if (m) fromImages.push((m[1] ?? '').replace(/^["']|["']$/g, ''));
      }
    }
  }
}
const deployDir = join(root, 'deploy');
if (existsSync(deployDir)) walkDockerfiles(deployDir);

// ── 2. Extract `subject: deployment` entries from the AgDR corpus ──────────────
interface DepCheck {
  agdr: string;
  service?: string;
  imageContains?: string;
  image?: string;
}
const checks: DepCheck[] = [];
for (const f of readdirSync(agdrDir).filter((x) => /^AgDR-\d{4}-.+\.md$/.test(x))) {
  const lines = readFileSync(join(agdrDir, f), 'utf-8').split('\n');
  if (lines[0] !== '---') continue;
  const close = lines.indexOf('---', 1);
  if (close === -1) continue;
  const fm = lines.slice(1, close);
  const vIdx = fm.findIndex((l) => /^verifications:/.test(l));
  if (vIdx === -1) continue;
  let curSubject: string | null = null;
  for (let i = vIdx + 1; i < fm.length; i++) {
    const l = fm[i] ?? '';
    if (/^[a-z0-9_]+:/.test(l)) break;
    const item = l.match(/^ *-(.*)$/);
    if (item) {
      curSubject = null;
      const kv = (item[1] ?? '').trim().match(/^([a-z0-9_]+):(.*)$/);
      if (kv && kv[1] === 'subject') curSubject = (kv[2] ?? '').trim();
      continue;
    }
    const fld = l.match(/^ +([a-z0-9_]+):(.*)$/);
    if (!fld) continue;
    if (fld[1] === 'subject') curSubject = (fld[2] ?? '').trim();
    if (fld[1] === 'expect' && curSubject === 'deployment') {
      const exp = fld[2] ?? '';
      // Inline-map parse via char-class split (no backtracking-prone regex).
      const pick = (key: string): string | undefined => {
        const seg = exp
          .split(/[{},]/)
          .map((s) => s.trim())
          .find((s) => s.startsWith(key + ':'));
        return seg
          ? seg
              .slice(key.length + 1)
              .trim()
              .replace(/^['"]|['"]$/g, '')
          : undefined;
      };
      checks.push({
        agdr: f.slice(0, 9),
        service: pick('service'),
        imageContains: pick('image_contains'),
        image: pick('image'),
      });
    }
  }
}

// ── 3. Verify each declared invariant against the compose reality ─────────────
let failures = 0;
const scopeLabel = liveImages
  ? `${liveImages.length} LIVE image(s) [Layer 3 — VPS]`
  : `${svcImage.size} compose service(s) [Layer 2 — repo]`;
console.log(
  `\x1b[1mdeployment-conformance\x1b[0m (AgDR-0156 §4) — ${checks.length} check(s) over ${scopeLabel}\n`,
);
for (const c of checks) {
  let actualImages: string[];
  if (liveImages) {
    actualImages = liveImages;
  } else if (c.service) {
    const img = svcImage.get(c.service);
    if (img === undefined) {
      console.error(
        `  \x1b[31mFAIL\x1b[0m ${c.agdr}: service '${c.service}' not declared in deploy/compose`,
      );
      failures++;
      continue;
    }
    actualImages = [img];
  } else {
    actualImages = [...svcImage.values(), ...fromImages];
  }
  const matcher = c.imageContains;
  let ok: boolean;
  if (matcher) ok = actualImages.some((im) => im.includes(matcher));
  else if (c.image) ok = actualImages.some((im) => im === c.image);
  else ok = true;
  if (ok) {
    console.log(
      `  \x1b[32mPASS\x1b[0m ${c.agdr}: ${c.service ?? '(any service)'} → image matches '${c.imageContains ?? c.image}'`,
    );
  } else {
    console.error(
      `  \x1b[31mFAIL\x1b[0m ${c.agdr}: ${c.service ?? '(any service)'} image '${actualImages.join(', ')}' does not match expected '${c.imageContains ?? c.image}'`,
    );
    failures++;
  }
}

if (failures > 0) {
  console.error(`\n\x1b[31m${failures} deployment-conformance check(s) failed.\x1b[0m`);
  process.exit(1);
}
console.log(`\n\x1b[32mAll deployment-conformance checks passed.\x1b[0m`);
