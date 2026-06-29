#!/usr/bin/env node
// #355 / AgDR-0142 (web performance budget) — keep the static brand SVGs
// SVGO-clean. The icons in apps/web/public/module-icons are served as raw URLs
// (never through vite-plugin-svgr), so SVGO never runs on them in the build; a
// vector editor (Inkscape/Illustrator) ships kilobytes of metadata/comments per
// file. This is the recurring "SVGO step" the build lacked: a dependency-free
// gate flagging the unambiguous markers SVGO's default preset strips. A new icon
// committed straight from an editor trips this until optimized:
//   pnpm dlx svgo -f apps/web/public/module-icons --recursive
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'apps/web/public/module-icons';

// Markers SVGO's default preset removes — their presence ⇒ the file is raw editor
// output, not optimized. (We do not shell out to svgo: a fast, offline, no-fetch
// gate that runs reliably on the restricted-egress CI runner.)
const CRUFT: readonly { marker: string; why: string }[] = [
  { marker: '<?xml', why: 'XML prolog' },
  { marker: '<!--', why: 'comment' },
  { marker: '<metadata', why: 'metadata block' },
  { marker: '<sodipodi:', why: 'Sodipodi element' },
  { marker: 'inkscape:', why: 'Inkscape namespace/attr' },
  { marker: 'sodipodi:', why: 'Sodipodi namespace/attr' },
  { marker: 'xmlns:dc', why: 'Dublin Core namespace' },
  { marker: 'xmlns:cc', why: 'Creative Commons namespace' },
  { marker: 'xmlns:rdf', why: 'RDF namespace' },
];

const files = readdirSync(DIR)
  .filter((f) => f.endsWith('.svg'))
  .sort((a, b) => a.localeCompare(b));

let failed = 0;
for (const f of files) {
  const svg = readFileSync(join(DIR, f), 'utf8');
  const hits = CRUFT.filter((c) => svg.includes(c.marker)).map((c) => c.why);
  if (hits.length > 0) {
    failed++;
    console.error(`✗ ${f}: ${hits.join(', ')}`);
  }
}

if (failed > 0) {
  console.error(
    `\n${failed}/${files.length} brand SVG(s) carry editor cruft SVGO strips — run:\n  pnpm dlx svgo -f ${DIR} --recursive\n(#355 / AgDR-0142)`,
  );
  process.exit(1);
}
console.log(`OK: ${files.length} brand SVG(s) free of editor cruft (SVGO-clean).`);
