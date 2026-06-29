#!/usr/bin/env node
// Fitness verifier (AgDR-LOCAL-0015 i18n scope fr/en + AgDR-0051 i18next): en/fr
// locale KEY PARITY. The i18n architecture bans dynamic t() keys precisely so a
// missing key can't ship silently — but nothing enforced that `en` and `fr` carry
// the SAME key set, and fr-only keys had already drifted in (suppliers.validation
// websiteInvalid / phoneTooLong). This asserts every leaf key in en/common.json
// exists in fr/common.json and vice-versa. Runs under Node's native TS stripping.
import { readFileSync } from 'node:fs';

const LOCALES = 'apps/web/public/locales';

function flatten(obj, prefix, out) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, key, out);
    else out.add(key);
  }
  return out;
}

const en = flatten(JSON.parse(readFileSync(`${LOCALES}/en/common.json`, 'utf8')), '', new Set());
const fr = flatten(JSON.parse(readFileSync(`${LOCALES}/fr/common.json`, 'utf8')), '', new Set());

const onlyEn = [...en].filter((k) => !fr.has(k)).sort();
const onlyFr = [...fr].filter((k) => !en.has(k)).sort();

if (onlyEn.length > 0 || onlyFr.length > 0) {
  if (onlyEn.length > 0)
    console.error(`Keys in en but MISSING in fr (${onlyEn.length}):\n  ${onlyEn.join('\n  ')}`);
  if (onlyFr.length > 0)
    console.error(`Keys in fr but MISSING in en (${onlyFr.length}):\n  ${onlyFr.join('\n  ')}`);
  console.error('\nFAIL: en/fr locale key parity broken (AgDR-LOCAL-0015 / AgDR-0051).');
  process.exit(1);
}

console.log(`OK: en/fr common.json key parity (${en.size} keys each).`);
