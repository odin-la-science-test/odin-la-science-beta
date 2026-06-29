/**
 * ViroDB reference-strain ingestion (#630, AgDR-LOCAL-0044).
 *
 * Parses `ViroData_Global.json` (18,206 reference virus strains) into the
 * shared-reference virology models added in #629:
 *   - `ViralTaxon`  — ICTV realm-rooted rank chain, deduped by scientificName
 *   - `ViralStrain` — one row per reference strain, idempotent upsert by the
 *                     `@unique` external anchor (`nom_souche`, verified unique)
 *
 * Idempotent: re-running reuses existing taxa and skips existing strains
 * (`createMany({ skipDuplicates: true })` on the `externalId` unique constraint).
 *
 * Usage:
 *   pnpm --filter @ols/api exec ts-node scripts/import-virodb.ts <path-to-ViroData_Global.json>
 *
 * Note on `genomeComposition`: the ViroDB `type_genome` field is coarse
 * ("Virus à ADN" / "Virus à ARN" / "Inconnu") and does NOT carry Baltimore-group
 * resolution, so the Baltimore enum is left null rather than guessed — the
 * column is populated later from an ICTV/VMR source that carries the group
 * (LOCAL-0044 trip-wire a). Per-source attribution: see the data-sources.md
 * issue (#631); ViroDB strains carry no GenBank/UniProt accessions in this dump.
 */
/* eslint-disable no-console -- CLI import script: progress + summary to stdout is the intended output. */
import { readFileSync } from 'node:fs';

import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient, ViralRank } from '../src/generated/prisma/client';

const NR = 'Non renseigné'; // ViroDB sentinel for "not provided"
const UNKNOWN = 'Inconnu';
const clean = (v?: string | null): string | null =>
  !v || v === NR || v === UNKNOWN ? null : v.trim();

interface ViroRecord {
  nom_souche: string;
  nom_scientifique: string;
  realm?: string;
  kingdom?: string;
  phylum?: string;
  classe_virale?: string;
  ordre_viral?: string;
  sous_ordre?: string;
  famille_virale?: string;
  sous_famille?: string;
  genre_viral?: string;
  espece_virale?: string;
  type_genome?: string;
  hote_specifique?: string;
  structure_pdb?: { pdb_id?: string } | null;
}

interface TaxonColumns {
  scientificName: string;
  realm: string | null;
  kingdom: string | null;
  phylum: string | null;
  class: string | null;
  order: string | null;
  suborder: string | null;
  family: string | null;
  subfamily: string | null;
  genus: string | null;
  species: string | null;
}

function toTaxonColumns(r: ViroRecord): TaxonColumns {
  return {
    scientificName: r.nom_scientifique.trim(),
    realm: clean(r.realm),
    kingdom: clean(r.kingdom),
    phylum: clean(r.phylum),
    class: clean(r.classe_virale),
    order: clean(r.ordre_viral),
    suborder: clean(r.sous_ordre),
    family: clean(r.famille_virale),
    subfamily: clean(r.sous_famille),
    genus: clean(r.genre_viral),
    species: clean(r.espece_virale),
  };
}

/** Deepest populated rank in the chain — recorded as the node's own `rank`. */
function deepestRank(t: TaxonColumns): ViralRank | null {
  if (t.species) return ViralRank.SPECIES;
  if (t.genus) return ViralRank.GENUS;
  if (t.subfamily) return ViralRank.SUBFAMILY;
  if (t.family) return ViralRank.FAMILY;
  if (t.suborder) return ViralRank.SUBORDER;
  if (t.order) return ViralRank.ORDER;
  if (t.class) return ViralRank.CLASS;
  if (t.phylum) return ViralRank.PHYLUM;
  if (t.kingdom) return ViralRank.KINGDOM;
  if (t.realm) return ViralRank.REALM;
  return null;
}

const BATCH = 1000;

async function main(): Promise<void> {
  const jsonPath = process.argv[2];
  if (!jsonPath) {
    throw new Error('Usage: ts-node scripts/import-virodb.ts <path-to-ViroData_Global.json>');
  }
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
  const prisma = new PrismaClient({ adapter });

  console.log(`Reading ${jsonPath} …`);
  const records: ViroRecord[] = JSON.parse(readFileSync(jsonPath, 'utf8'));
  console.log(`Parsed ${records.length} records.`);

  try {
    // --- Pass 1: taxa (dedupe by scientificName; no @unique → find-or-create) ---
    const wanted = new Map<string, TaxonColumns>();
    for (const r of records) {
      if (!r.nom_scientifique || r.nom_scientifique === NR) continue;
      const cols = toTaxonColumns(r);
      if (!wanted.has(cols.scientificName)) wanted.set(cols.scientificName, cols);
    }

    const existing = await prisma.viralTaxon.findMany({
      select: { id: true, scientificName: true },
    });
    const taxonIdByName = new Map<string, bigint>();
    for (const t of existing) taxonIdByName.set(t.scientificName, t.id);

    const toCreate = [...wanted.values()].filter((c) => !taxonIdByName.has(c.scientificName));
    console.log(
      `Taxa: ${wanted.size} unique, ${existing.length} existing, ${toCreate.length} to create.`,
    );
    for (let i = 0; i < toCreate.length; i += BATCH) {
      const slice = toCreate.slice(i, i + BATCH).map((c) => ({ ...c, rank: deepestRank(c) }));
      await prisma.viralTaxon.createMany({ data: slice });
    }
    if (toCreate.length > 0) {
      const refreshed = await prisma.viralTaxon.findMany({
        select: { id: true, scientificName: true },
      });
      for (const t of refreshed) taxonIdByName.set(t.scientificName, t.id);
    }

    // --- Pass 2: strains (idempotent createMany on the [source, externalId] unique) ---
    const strainData = records
      .map((r) => {
        const taxonId = taxonIdByName.get(r.nom_scientifique?.trim());
        if (!taxonId) return null;
        const host = clean(r.hote_specifique);
        const pdb = r.structure_pdb?.pdb_id ? [r.structure_pdb.pdb_id] : [];
        return {
          // Provenance tag (AgDR-LOCAL-0046 Stage 0): every row this script writes
          // originates from the ViroDB six-source set.
          source: 'virodb',
          externalId: r.nom_souche,
          name: r.nom_souche,
          taxonId,
          hostRange: host ? [host] : [],
          genbankAccessions: [],
          pdbStructureIds: pdb,
          uniprotAccessions: [],
        };
      })
      .filter((s): s is NonNullable<typeof s> => s !== null);

    let inserted = 0;
    for (let i = 0; i < strainData.length; i += BATCH) {
      const slice = strainData.slice(i, i + BATCH);
      const res = await prisma.viralStrain.createMany({ data: slice, skipDuplicates: true });
      inserted += res.count;
      if ((i / BATCH) % 5 === 0)
        console.log(`  strains: ${i + slice.length}/${strainData.length} …`);
    }

    const [taxaTotal, strainTotal] = await Promise.all([
      prisma.viralTaxon.count(),
      prisma.viralStrain.count(),
    ]);
    console.log(
      `Done. Inserted ${inserted} new strains. DB now holds ${taxaTotal} taxa, ${strainTotal} strains.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
