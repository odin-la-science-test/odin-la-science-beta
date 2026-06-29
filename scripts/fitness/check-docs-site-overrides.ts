#!/usr/bin/env node
// #627 / AgDR-0145 (amended) — docs-site CVE-coverage guard. docs-site is a
// deliberately SEPARATE pnpm workspace (own lockfile): latest stable Astro builds
// on vite ^7 while the root app pins vite 8, so the two cannot share a Vite major
// (AgDR-0145 OLS reference + re-evaluation trigger). The repo-wide trivy fs scan
// (.forgejo/workflows/security.yml, no path filters) reads docs-site/pnpm-lock.yaml,
// so a CVE there blocks CI — but it is UNFIXABLE from the root pnpm.overrides,
// because pnpm overrides only apply at a workspace root (pnpm.io/settings). The
// only lever is docs-site's OWN pnpm.overrides; if that block is silently dropped,
// a transitive-dep CVE becomes a CI deadlock (it happened with vite). This guard
// asserts the block stays present and carries the security-bridge pins.
//
// Dependency-free + offline (no fetch): parses docs-site/package.json only, the
// same convention as the other scripts/fitness/check-*.ts verifiers, so it runs on
// the restricted-egress CI runner. Re-evaluation trigger (AgDR-0145): when Astro
// ships stable Vite-8 support, fold docs-site into the root workspace (one
// lockfile, inherits root pnpm.overrides) and DELETE this guard.
import { readFileSync } from 'node:fs';

const PKG = 'docs-site/package.json';

// The keys docs-site's pnpm.overrides MUST keep — the security bridge that root
// overrides cannot reach. `vite` is the whole reason for the separate workspace
// (pinned to the interim Vite-7 window); `esbuild` is the recurring transitive
// CVE surface under the Astro/Vite toolchain. Drop either and a CVE there blocks
// CI with no root-level fix.
const REQUIRED_OVERRIDE_KEYS: readonly string[] = ['vite', 'esbuild'];

const pkg = JSON.parse(readFileSync(PKG, 'utf8')) as {
  pnpm?: { overrides?: Record<string, unknown> };
};

const overrides = pkg.pnpm?.overrides;

if (!overrides || typeof overrides !== 'object' || Object.keys(overrides).length === 0) {
  console.error(
    `✗ ${PKG}: missing or empty \`pnpm.overrides\` block.\n\n` +
      'docs-site is a separate pnpm workspace; the root pnpm.overrides cannot reach it ' +
      '(pnpm overrides apply only at a workspace root). Without its own overrides, a ' +
      'transitive-dep CVE here blocks the repo-wide trivy fs scan with no fixable lever. ' +
      'Restore the block (AgDR-0145 amended, #627).',
  );
  process.exit(1);
}

const missing = REQUIRED_OVERRIDE_KEYS.filter((k) => !(k in overrides));

if (missing.length > 0) {
  console.error(
    `✗ ${PKG}: \`pnpm.overrides\` is missing required security-bridge pin(s): ` +
      `${missing.join(', ')}.\n\n` +
      'These pins are the only CVE-remediation lever for the separate docs-site ' +
      'workspace (the root pnpm.overrides cannot reach it). Keep them so a CVE in the ' +
      'Astro/Vite toolchain stays fixable without deadlocking CI (AgDR-0145 amended, #627).',
  );
  process.exit(1);
}

console.log(
  `OK: ${PKG} keeps its own pnpm.overrides with the security-bridge pin(s): ` +
    `${REQUIRED_OVERRIDE_KEYS.join(', ')} (AgDR-0145 / #627).`,
);
