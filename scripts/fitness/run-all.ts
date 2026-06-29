#!/usr/bin/env node
// Architectural fitness functions runner — AgDR-0156 (Neal Ford fitness
// functions) + AgDR-0178 follow-through. Locally-runnable `pnpm fitness:check`
// is MANDATORY per AgDR-0156: it aggregates OLS's Tier-1+2 architectural
// verifiers behind one command so drift surfaces before CI.
//
// Runs under Node's native TypeScript type-stripping (no tsx dependency), the
// same convention as scripts/lint-migrations.ts. Invoke via `pnpm fitness:check`
// (which passes `--check`).
//
// Each verifier is a self-contained command returning exit 0 (pass) / non-zero
// (fail). Add new Tier-2 verifiers here as their AgDRs land. NOTE: until the
// sensa paved-road CLI scaffolds the canonical consumer fitness set (AgDR-0156
// §I.F.4, not yet built), this orchestrator wires the verifiers OLS owns today.
import { spawnSync } from 'node:child_process';

interface Verifier {
  name: string;
  agdr: string;
  command: string;
}

const VERIFIERS: Verifier[] = [
  {
    name: 'dependency boundaries (no-circular + layer rules)',
    agdr: 'AgDR-0023',
    command: 'pnpm deps:graph',
  },
  {
    name: 'prisma migration expand/contract safety',
    agdr: 'AgDR-0085',
    command: 'pnpm lint:migrations',
  },
  {
    name: 'deployment conformance (declared engine vs deployed image)',
    agdr: 'AgDR-0156',
    command: 'node scripts/fitness/check-deployed-image.ts',
  },
  {
    name: 'docs prose/terminology (Vale — skips if vale absent locally)',
    agdr: 'AgDR-0211',
    command: 'bash scripts/fitness/run-vale.sh',
  },
  {
    name: 'markdown cross-file consistency (lychee links + codegen markers)',
    agdr: 'AgDR-0200',
    command:
      'bash scripts/fitness/run-lychee-and-codegen-with-markers-cross-file-markdown-consistency.sh',
  },
  {
    name: 'compose config validity (parses, no .env needed)',
    agdr: 'AgDR-0100',
    command: 'bash scripts/fitness/run-compose-config.sh',
  },
  {
    name: 'Caddyfile validity (caddy validate)',
    agdr: 'AgDR-0103',
    command: 'bash scripts/fitness/run-caddy-validate.sh',
  },
  {
    name: 'governance index freshness (code→AgDR map up to date)',
    agdr: 'AgDR-0182',
    command: 'node scripts/fitness/gen-governance-index.ts',
  },
  {
    name: 'LOCAL AgDR conformance (verifications schema + authoring discipline)',
    agdr: 'AgDR-0156',
    command: 'node scripts/git-hooks/agdr-conformance.ts --locals-only',
  },
  {
    name: 'verification catalogue freshness (paved mirror + LOCAL)',
    agdr: 'AgDR-0156',
    command: 'node scripts/fitness/gen-verification-catalogue.ts',
  },
  {
    name: 'cross-file copy-paste detector (jscpd threshold)',
    agdr: 'AgDR-0029',
    command: 'pnpm cpd',
  },
  {
    // Behavioural complement to jscpd: the accepted cross-module soft-delete copies
    // (AgDR-0067 §6) MUST stay semantically identical — every restore() gates on
    // `deletedAt: { not: null }` so a never-deleted row 404s, not 200s. jscpd counts
    // duplication; this asserts the one behaviour that silently drifted across ~10
    // services (audit #3 + #7). The verifier already existed but was unwired.
    name: 'service-layer restore() deleted-row guard (AgDR-0067 §6 copy divergence)',
    agdr: 'AgDR-0067',
    command: 'bash scripts/fitness/run-nestjs-flat-feature-modules-with-service-layer-pattern.sh',
  },
  {
    // Wider half of the AgDR-0067 §6 invariant (audit #7, #111): a soft-delete
    // service must never return tombstoned rows from its READ paths — every
    // find on its own soft-deleted model constrains `deletedAt` (directly or via
    // a recognized scope-injector). TS-compiler-API based (resolves the `where`
    // binding), since ~45% of finds build `where` separately; intentional
    // cross-soft-delete reads opt out with an audited marker.
    name: 'service-layer soft-delete no-leak (AgDR-0067 §6 read paths)',
    agdr: 'AgDR-0067',
    command: 'node scripts/fitness/check-soft-delete-no-leak.ts',
  },
  {
    name: 'dead code + unused deps (knip)',
    agdr: 'AgDR-0032',
    command: 'pnpm deadcode',
  },
  {
    // AgDR-LOCAL-0018 trip-wire (a): file-touching modules depend on the
    // FileStoragePort abstraction, never the concrete MinioService S3 client —
    // this is what keeps the backend swap (SeaweedFS/Nextcloud) an adapter swap.
    name: 'file-storage port discipline (modules use FileStoragePort, not MinioService)',
    agdr: 'AgDR-LOCAL-0018',
    command: 'bash scripts/fitness/run-file-storage-port-discipline.sh',
  },
  {
    // AgDR-LOCAL-0007 trip-wire (c) + AgDR-0231: registry↔catalogue parity AND every
    // overlay-resolved entity slug (entitySlug ?? moduleKey) ∈ the canonical morph
    // map. Previously authored but UNWIRED (the doc claimed "mechanical" while the
    // harness silently skipped it) — the same unwired-guard class as the restore()
    // guard above; wiring it here closes that gap.
    name: 'registry↔catalogue + morph-map parity (overlay entity slugs)',
    agdr: 'AgDR-LOCAL-0007',
    command: 'bash scripts/fitness/run-modulekey-catalogue-sync.sh',
  },
  {
    // Meta-guard (AgDR-0231 corollary): every run-*.sh / check-*.ts verifier MUST be
    // wired into this array — "a guard that exists but nothing runs it is not a
    // guard". This failure mode hit twice (modulekey-sync + the restore() guard).
    name: 'fitness harness coverage (no unwired verifier)',
    agdr: 'AgDR-0156',
    command: 'bash scripts/fitness/run-fitness-harness-coverage.sh',
  },
  {
    // #355 — static brand SVGs (served as raw URLs, not via svgr) must stay
    // SVGO-clean; the build had no SVGO step for them. Dependency-free cruft gate.
    name: 'brand SVG optimization (no editor cruft)',
    agdr: 'AgDR-0142',
    command: 'node scripts/fitness/check-svg-optimized.ts',
  },
  {
    // #627 — docs-site is a SEPARATE pnpm workspace (Astro builds on Vite 7, the app
    // pins Vite 8), so the root pnpm.overrides cannot reach it. The repo-wide trivy fs
    // scan reads docs-site/pnpm-lock.yaml, so a CVE there blocks CI with no root-level
    // fix — its OWN pnpm.overrides is the only lever. This guards that block (vite +
    // esbuild pins) from being silently dropped. Delete at the AgDR-0145 reconvergence
    // trigger (Astro ships stable Vite-8 support → fold docs-site into the root).
    name: 'docs-site CVE-coverage overrides (separate workspace keeps own pnpm.overrides)',
    agdr: 'AgDR-0145',
    command: 'node scripts/fitness/check-docs-site-overrides.ts',
  },
  {
    // AgDR-LOCAL-0015 / AgDR-0051: en/fr locale key parity. The i18n design bans
    // dynamic t() keys so missing keys can't ship — but nothing enforced en≡fr key
    // sets, and 2 fr-only keys had already drifted in. This closes that gap.
    name: 'i18n locale parity (en/fr key sets identical)',
    agdr: 'AgDR-LOCAL-0015',
    command: 'node scripts/fitness/check-i18n-locale-parity.ts',
  },
  {
    // #149 Phase 1 (interim, deletable after the Phase-2 host-owned footer): panel/
    // sidebar editors must use the shared SidebarFormBody + SidebarFormActions pair
    // (bounded scroll + pinned `shrink-0 border-t` footer), never a hand-rolled
    // footer that clips in the bounded panel slot. Heuristic guard against the
    // bypass class that bit an external calendar module.
    name: 'sidebar/panel editor footer genericity (shared pinned footer)',
    agdr: 'AgDR-0230',
    command: 'node scripts/fitness/check-sidebar-footer-genericity.ts',
  },
  {
    // #490 / AgDR-0240 + AgDR-LOCAL-0021 §3a: the default editable-field map is
    // DERIVED from the OpenAPI Update/PATCH contract, not re-declared per module —
    // a removed/renamed/non-PATCH-able field surfaces here, not as a silent runtime
    // no-op. Check-mode: fails if the committed manifest is stale vs the contract
    // (regenerate with `node scripts/codegen/gen-editable-field-map.ts --write`).
    name: 'editable-field-map freshness (derived from OpenAPI contract)',
    agdr: 'AgDR-0240',
    command: 'node scripts/codegen/gen-editable-field-map.ts',
  },
  {
    // issue #166 (candidate spr schema invariant): every TOP-LEVEL owner-scoped
    // model carries an ownerId-leading index. Generalises the ad-hoc StorageLocation
    // + PhyloTree fixes; excludes parent-FK-scoped aggregate children (which would
    // get dead write-amplifying indexes) via a schema-only relation discriminator.
    name: 'owner-scoped index invariant (top-level ownerId models indexed)',
    agdr: 'AgDR-0085',
    command: 'node scripts/fitness/check-owner-scoped-index.ts',
  },
  {
    // #507 (relands the #166 idea on the post-ffb0866e org-owned model): every
    // TOP-LEVEL org-owned soft-deletable model carries both [organizationId] and
    // [organizationId, deletedAt] indexes — the hot tenant predicate is
    // `organization_id = ? AND deleted_at IS NULL`. Additive sibling of the
    // ownerId check (16 ownerId models still exist); excludes aggregate-children
    // and the non-soft-delete org-structure/join tables via a schema-only
    // discriminator.
    name: 'org-scoped index invariant (top-level organizationId models indexed)',
    agdr: 'AgDR-LOCAL-0038',
    command: 'node scripts/fitness/check-org-scoped-index.ts',
  },
  {
    // Layer-2 (repo composes). Layer-3 (live VPS) runs via `--live` in CI/SSH —
    // it is what catches repo-pinned-but-live-:latest drift that the engine-only
    // check-deployed-image.ts misses by design.
    name: 'supply-chain image pinning (no :latest)',
    agdr: 'AgDR-0134',
    command: 'node scripts/fitness/check-image-pinning.ts',
  },
  {
    // #416 — the AgDR index (docs/agdr/local/AGDR-INDEX.md) was regenerated by a
    // script declared `invocation: automated` but never wired here, so it drifted
    // stale on disk. Check-mode (no --write) fails when stale.
    name: 'AgDR index freshness (paved mirror + LOCAL)',
    agdr: 'AgDR-0182',
    command: 'node scripts/fitness/gen-agdr-index.ts',
  },
  {
    // #417 — same unwired-generator class: the /sweep operational-surfaces
    // inventory (docs/sre/operational-surfaces.md) drifted stale.
    name: 'operational-surfaces inventory freshness',
    agdr: 'AgDR-0215',
    command: 'node scripts/fitness/gen-operational-surfaces.ts',
  },
  {
    // #418 — AgDR-LOCAL-0033 declared BOTH capability-coverage scripts run under
    // fitness:check; neither was wired. (a) the manifest freshness check …
    name: 'capability-coverage manifest freshness',
    agdr: 'AgDR-LOCAL-0033',
    command: 'node scripts/fitness/gen-capability-coverage-manifest.ts',
  },
  {
    // … and (b) the reachability assertion (every feature dir wired into the registry).
    name: 'capability-coverage reachability (no coded-but-unwired feature)',
    agdr: 'AgDR-LOCAL-0033',
    command: 'node scripts/fitness/run-capability-coverage-manifest.ts',
  },
  {
    // #420 / #428 — the AgDR-0221 skill-authoring discipline verifier (size budget,
    // imperative count, hardcoded URLs). #428: its default glob `**/skills/*/SKILL.md`
    // matched ZERO files because node:fs globSync does not descend into the .opencode /
    // .claude DOT-dirs; it now globs both roots explicitly and FAILS on zero-match.
    // Findings stay warnings until SKILL_STRICT=1 (corpus mid-slim), so this gate is
    // green today while still surfacing over-budget skills (e.g. pentest > 200 lines).
    name: 'skill authoring discipline (size budget, imperatives, hardcoded URLs)',
    agdr: 'AgDR-0221',
    command: 'node scripts/fitness/run-skill-authoring-discipline.ts',
  },
];

const checkMode = process.argv.includes('--check');
console.log(
  `\x1b[1mArchitectural fitness functions\x1b[0m (AgDR-0156)${checkMode ? ' — check mode' : ''}\n`,
);

const failures: string[] = [];
for (const v of VERIFIERS) {
  process.stdout.write(`▶ ${v.name} [${v.agdr}] … `);
  // eslint-disable-next-line sonarjs/os-command -- commands are static literals from VERIFIERS above; no user input is interpolated.
  const r = spawnSync(v.command, { stdio: ['ignore', 'pipe', 'pipe'], shell: true });
  if (r.status === 0) {
    console.log('\x1b[32mPASS\x1b[0m');
  } else {
    console.log('\x1b[31mFAIL\x1b[0m');
    const out = `${r.stdout ?? ''}${r.stderr ?? ''}`.trim();
    if (out) console.error(out.split('\n').slice(-20).join('\n'));
    failures.push(`${v.name} [${v.agdr}]`);
  }
}

if (failures.length > 0) {
  console.error(`\n\x1b[31m${failures.length} fitness verifier(s) failed:\x1b[0m`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`\n\x1b[32mAll ${VERIFIERS.length} fitness verifier(s) passed.\x1b[0m`);
