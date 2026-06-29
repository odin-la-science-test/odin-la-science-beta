// AgDR-0228 — capability-coverage manifest generator.
//
// Inverts the consumer's PRODUCT authority sources — the frontend module-registry
// (apps/web/src/features/*/definition.ts), the backend tier catalogue
// (module-catalogue.ts) and the OpenAPI contract (apps/api/docs/openapi.json) —
// into ONE machine-readable manifest: the "should-exist" denominator T for the
// verification-skill family. This makes the AgDR-0221 discovery invariant /
// AgDR-0222 breadth axis PERSISTENT and diffable run-over-run, instead of an
// ephemeral per-run enumeration. Sibling of gen-operational-surfaces.ts (AgDR-0215),
// on the codegen-with-markers rails (AgDR-0200): --write emits, bare run is the CI gate.
//
// Producer (sensa-paved-road, no apps/web registry) → emits an empty manifest and
// exits clean. Consumer (.paved-road.lock.json present) → scans the real sources.
// Static parse only (the registry is a runtime singleton importing React/JSX, so it
// cannot be `import`ed under tsx); definition.ts files are Prettier-formatted, so a
// top-level object key is anchored at exactly two leading spaces.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = process.cwd();
const featuresDir = join(root, 'apps/web/src/features');
const cataloguePath = join(root, 'apps/api/src/modules/module-access/module-catalogue.ts');
const openapiPath = join(root, 'apps/api/docs/openapi.json');
const outPath = join(root, 'docs/qa/capability-coverage-manifest.json');

// The shell contribution surfaces a module may declare (ModuleDefinition, AgDR-0224).
// Each present surface is a coverage target the verifiers must each exercise.
const SURFACE_KEYS = [
  'search',
  'commands',
  'sections',
  'bottomPanelTabs',
  'widgets',
  'activityPanel',
  'sidebarPanels',
  'tour',
  'settings',
  'tips',
  'collection',
  'globalOverlay',
  'notificationProvider',
  'adminView',
] as const;

// The large cross-product axes (AgDR-0228) — declared, not enumerated here; the
// verifiers combine route × these via pairwise (29119-4 / NIST ACTS) at test time.
const AXES = {
  formFactor: ['desktop', 'mobile'],
  role: ['guest', 'free', 'professional', 'admin'],
  state: ['empty', 'loading', 'error', 'populated'],
} as const;

interface Capability {
  moduleKey: string | null;
  id: string | null;
  platform: string | null;
  kind: string | null;
  category: string | null;
  tier: string;
  guestAccess: string | null;
  route: string | null;
  surfaces: string[];
  file: string;
}

function objectBody(src: string): string {
  const m = src.match(/export const \w+:\s*ModuleDefinition\s*=\s*\{/);
  return m ? src.slice(src.indexOf(m[0])) : src;
}

function scalar(body: string, key: string): string | null {
  const m = body.match(new RegExp('\\n {2}' + key + ":\\s*'([^']*)'"));
  return m ? m[1] : null;
}

function hasSurface(body: string, key: string): boolean {
  const m = body.match(new RegExp('\\n {2}' + key + ':\\s*(.*)'));
  if (!m) return false;
  const v = m[1].trim().replace(/,$/, '');
  return v !== 'null' && v !== '';
}

function routePath(body: string): string | null {
  const m = body.match(/\n {2}route:\s*\{[\s\S]*?path:\s*'([^']*)'/);
  return m ? m[1] : null;
}

function parseKeyset(src: string, name: string): string[] {
  const m = src.match(new RegExp(name + '\\s*=\\s*\\[([\\s\\S]*?)\\]'));
  if (!m) return [];
  return [...m[1].matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]!);
}

// ── tier lookup from the backend catalogue (the access authority) ──────────
const tierOf: Record<string, string> = {};
if (existsSync(cataloguePath)) {
  const cat = readFileSync(cataloguePath, 'utf-8');
  const tiers: [string, string][] = [
    ['MUNIN_ATLAS_KEYS', 'munin-atlas'],
    ['HUGIN_LAB_COMMON_KEYS', 'lab-common'],
    ['HUGIN_LAB_PROFESSIONAL_KEYS', 'lab-professional'],
    ['SYSTEM_AND_OVERLAY_KEYS', 'system-overlay'],
  ];
  for (const [name, tier] of tiers) for (const k of parseKeyset(cat, name)) tierOf[k] = tier;
}

// ── frontend capabilities (the product surface) ────────────────────────────
const capabilities: Capability[] = [];
if (existsSync(featuresDir)) {
  for (const dir of readdirSync(featuresDir).sort()) {
    const file = join(featuresDir, dir, 'definition.ts');
    if (!existsSync(file)) continue;
    const body = objectBody(readFileSync(file, 'utf-8'));
    const moduleKey = scalar(body, 'moduleKey');
    capabilities.push({
      moduleKey,
      id: scalar(body, 'id'),
      platform: scalar(body, 'platform'),
      kind: scalar(body, 'kind'),
      category: scalar(body, 'category'),
      tier: (moduleKey && tierOf[moduleKey]) || 'ungated',
      guestAccess: scalar(body, 'guestAccess'),
      route: routePath(body),
      surfaces: SURFACE_KEYS.filter((k) => hasSurface(body, k)),
      file: `apps/web/src/features/${dir}/definition.ts`,
    });
  }
}

// ── API endpoints (the contract surface) ───────────────────────────────────
const endpoints: { method: string; path: string }[] = [];
const VERBS = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'options']);
if (existsSync(openapiPath)) {
  const oa = JSON.parse(readFileSync(openapiPath, 'utf-8'));
  for (const [p, methods] of Object.entries(oa.paths ?? {})) {
    for (const method of Object.keys(methods as object)) {
      if (VERBS.has(method.toLowerCase()))
        endpoints.push({ method: method.toLowerCase(), path: p });
    }
  }
  endpoints.sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method));
}

// the breadth denominator T: each capability × its declared surfaces, + endpoints.
const surfaceCells = capabilities.reduce((n, c) => n + c.surfaces.length, 0);
const manifest = {
  $schema: 'AgDR-0228 capability-coverage manifest',
  generatedBy: 'scripts/fitness/gen-capability-coverage-manifest.ts',
  axes: AXES,
  capabilities,
  api: { endpointCount: endpoints.length, endpoints },
  totals: {
    modules: capabilities.length,
    surfaceCells,
    endpoints: endpoints.length,
    // T = the should-exist denominator the ledger diffs N against.
    T: surfaceCells + capabilities.length + endpoints.length,
  },
};

const next = JSON.stringify(manifest, null, 2) + '\n';
const prev = existsSync(outPath) ? readFileSync(outPath, 'utf-8') : '';

if (process.argv.includes('--write')) {
  if (next !== prev) {
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, next);
    console.log(
      `capability-coverage manifest written: ${manifest.totals.modules} modules, ` +
        `${surfaceCells} surface cells, ${endpoints.length} endpoints → T=${manifest.totals.T}`,
    );
  } else console.log('capability-coverage manifest already up to date');
} else if (next !== prev) {
  console.error(
    'capability-coverage-manifest.json is STALE — run: npx tsx scripts/fitness/gen-capability-coverage-manifest.ts --write',
  );
  process.exit(1);
} else {
  console.log(`capability-coverage manifest up to date (T=${manifest.totals.T})`);
}
