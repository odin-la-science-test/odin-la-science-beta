#!/usr/bin/env node
// Sidebar/panel editor footer-genericity fitness function — AgDR-0230 / AgDR-LOCAL-0034.
// (#149 Phase 1, interim — cheap + deletable once the host owns the editor footer in
// Phase 2, at which point a module physically cannot supply its own footer.)
//
// Panel/sidebar editors rendered in the SecondarySidebar (CollectionLayout / DetailPanel)
// must use the shared, host-blessed SidebarFormBody + SidebarFormActions pair (bounded
// `flex-1 overflow-y-auto` scroll + pinned `shrink-0 border-t` footer), NOT a hand-rolled
// footer. A footer placed in the scroll region or without `shrink-0` clips in the bounded
// panel slot — the exact failure class that bit an external calendar module.
//
// This is an admitted HEURISTIC (it cannot prove visual non-clipping); it catches the two
// detectable bypasses:
//   (A) importing one of SidebarFormBody / SidebarFormActions without the other — the pair
//       must be used together for a correct bounded-scroll + pinned-footer; or
//   (B) rendering a hand-rolled footer-shaped element (a `border-t` row carrying action
//       buttons, i.e. the pinned-footer chrome) WITHOUT using SidebarFormActions.
//
// Runs under Node native TypeScript type-stripping (no tsx), per run-all.ts.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';

const root = process.cwd();
const featuresDir = join(root, 'apps', 'web', 'src', 'features');

// Glob equivalent of features/*/components/{*editor*,*-form*,*-panel*}.tsx
const NAME_RE = /(editor|-form|-panel)[^/]*\.tsx$/i;

function collectEditorFiles(dir: string): string[] {
  const out: string[] = [];
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...collectEditorFiles(full));
    } else if (full.includes(`${join('components')}`) && NAME_RE.test(basename(full))) {
      out.push(full);
    }
  }
  return out;
}

// A hand-rolled pinned-footer shape: a `border-t` element that also carries action
// buttons (submit / <Button …>) — i.e. the footer chrome the shared component owns.
function hasHandRolledFooter(src: string): boolean {
  if (!src.includes('border-t')) return false;
  return src.includes('<Button') || src.includes("type='submit'") || src.includes('type="submit"');
}

const files = collectEditorFiles(featuresDir);

console.log(
  `\x1b[1msidebar-footer-genericity\x1b[0m (AgDR-0230 / AgDR-LOCAL-0034) — ${files.length} editor/form/panel file(s)\n`,
);

const failures: string[] = [];
for (const file of files) {
  const src = readFileSync(file, 'utf8');
  const usesBody = src.includes('SidebarFormBody');
  const usesActions = src.includes('SidebarFormActions');
  const rel = file.slice(root.length + 1).replaceAll('\\', '/');

  // Rule A — the pair must be used together.
  if (usesBody !== usesActions) {
    const present = usesBody ? 'SidebarFormBody' : 'SidebarFormActions';
    const missing = usesBody ? 'SidebarFormActions' : 'SidebarFormBody';
    failures.push(
      `${rel} — uses ${present} without ${missing}: the bounded-scroll + pinned-footer pair must be used together (AgDR-0230 / AgDR-LOCAL-0034).`,
    );
    continue;
  }

  // Rule B — a hand-rolled footer-shaped element without the shared SidebarFormActions.
  if (!usesActions && hasHandRolledFooter(src)) {
    failures.push(
      `${rel} — renders a hand-rolled \`border-t\` action footer without SidebarFormActions: panel/sidebar editors must delegate footer chrome to the shared host-blessed component or it clips in the bounded slot (AgDR-0230 / AgDR-LOCAL-0034).`,
    );
  }
}

if (failures.length > 0) {
  for (const f of failures) console.error(`  \x1b[31mFAIL\x1b[0m ${f}`);
  console.error(
    `\n\x1b[31m${failures.length} editor(s) bypass the shared pinned-footer (AgDR-0230 / AgDR-LOCAL-0034). Use SidebarFormBody + SidebarFormActions from @/components/modules/shared.\x1b[0m`,
  );
  process.exit(1);
}

console.log(
  `\x1b[32mAll panel/sidebar editors use the shared SidebarFormBody + SidebarFormActions footer.\x1b[0m`,
);
