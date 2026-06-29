// AgDR-0228 — reachability fitness function (the "coded-but-unwired" guard).
//
// The discovery invariant (AgDR-0221) enumerates from the RUNTIME authority (the
// registry index, the router, the OpenAPI contract). That authority cannot see a
// feature that was coded but never wired into it — the silent blind spot. This
// check closes it with a DOUBLE enumeration + diff (the out-of-band reachability
// injection of Delm, TOSEM 2024): the FILESYSTEM authority (feature dirs on disk,
// controller files) vs the RUNTIME authority (index.ts imports + register() calls,
// OpenAPI paths). A divergence is a coded-but-unwired surface — surfaced here as a
// hard finding instead of a silent absence in the manifest.
//
// Producer (no apps/web) → skips and exits clean. Consumer → runs the diff.
// Frontend divergences FAIL (exit 1); the API check is best-effort/advisory (the
// controller↔contract path mapping is fuzzy under @nestjs/versioning prefixes).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const featuresDir = join(root, 'apps/web/src/features');
const indexPath = join(root, 'apps/web/src/lib/module-registry/index.ts');
const modulesDir = join(root, 'apps/api/src/modules');
const openapiPath = join(root, 'apps/api/docs/openapi.json');

if (!existsSync(featuresDir) || !existsSync(indexPath)) {
  console.log('reachability: no frontend registry found (producer role) — skipped');
  process.exit(0);
}

const hard: string[] = [];
const advisory: string[] = [];

// ── Frontend: feature dirs on disk vs registry index.ts (HARD) ─────────────
const featureDirs = readdirSync(featuresDir).filter((d) =>
  existsSync(join(featuresDir, d, 'definition.ts')),
);
const index = readFileSync(indexPath, 'utf-8');

// var → dir from the import lines, and the set of register()'d vars.
const imports = new Map<string, string>();
for (const m of index.matchAll(
  /import\s*\{\s*(\w+)\s*\}\s*from\s*'@\/features\/([^']+)\/definition'/g,
)) {
  imports.set(m[1]!, m[2]!);
}
const registered = new Set(
  [...index.matchAll(/registry\.register\(\s*(\w+)\s*\)/g)].map((m) => m[1]!),
);

const importedDirs = new Set(imports.values());
const registeredDirs = new Set(
  [...imports.entries()].filter(([v]) => registered.has(v)).map(([, d]) => d),
);

for (const dir of featureDirs) {
  if (!importedDirs.has(dir)) {
    hard.push(
      `feature '${dir}' has a definition.ts but is NOT imported in module-registry/index.ts — coded but unwired (invisible to every verifier)`,
    );
  } else if (!registeredDirs.has(dir)) {
    hard.push(`feature '${dir}' is imported but never registry.register()'d — wired but inert`);
  }
}
for (const dir of importedDirs) {
  if (!featureDirs.includes(dir)) {
    hard.push(
      `module-registry/index.ts imports '@/features/${dir}/definition' but no definition.ts exists there — dangling registration`,
    );
  }
}

// ── API: controllers on disk vs OpenAPI contract (ADVISORY, best-effort) ───
if (existsSync(modulesDir) && existsSync(openapiPath)) {
  const oaPaths = Object.keys(JSON.parse(readFileSync(openapiPath, 'utf-8')).paths ?? {});
  const controllers = readdirSync(modulesDir, { recursive: true })
    .map(String)
    .filter((f) => f.endsWith('.controller.ts'));
  for (const rel of controllers) {
    const src = readFileSync(join(modulesDir, rel), 'utf-8');
    const m =
      src.match(/@Controller\(\s*['"]([^'"]+)['"]/) ??
      src.match(/@Controller\(\s*\{[^}]*path:\s*['"]([^'"]+)['"]/);
    const prefix = m?.[1];
    if (prefix && !oaPaths.some((p) => p.includes(prefix))) {
      advisory.push(
        `controller '${rel}' (@Controller '${prefix}') has no matching path in openapi.json — possibly unexposed contract (best-effort match)`,
      );
    }
  }
}

// ── Report ─────────────────────────────────────────────────────────────────
console.log(
  `reachability: ${featureDirs.length} feature dirs, ${importedDirs.size} imported, ${registeredDirs.size} registered`,
);
for (const a of advisory) console.log(`  · advisory: ${a}`);
if (hard.length === 0) {
  console.log(
    `reachability OK — every feature on disk is wired into the registry (0 coded-but-unwired)`,
  );
  process.exit(0);
}
console.error(`\nreachability FAILED — ${hard.length} coded-but-unwired finding(s):`);
for (const h of hard) console.error(`  ✗ ${h}`);
process.exit(1);
