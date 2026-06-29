import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';

import {
  AlertPriority,
  AuthProvider,
  BacterialMorphology,
  CultureStatus,
  EquipmentStatus,
  EventColor,
  FungusCategory,
  FungusType,
  GramStatus,
  HemolysisType,
  KanbanStatus,
  MeetingStatus,
  MembershipStatus,
  NotebookEntryStatus,
  NotebookEntryTemplate,
  NoteColor,
  OosStatus,
  OrganizationRole,
  OrganizationType,
  PhyloDrawingMode,
  PhyloMethod,
  PrismaClient,
  ProjectStatus,
  RecurrenceType,
  ReservationStatus,
  SopStatus,
  UserRole,
  ValidationStatus,
  WatchFrequency,
} from '../src/generated/prisma/client';
// Dependency-free shared constants (AgDR-LOCAL-0046 Stage 1). The seed runs in a
// standalone ts-node process and cannot import the NestJS services, but this module
// has no Nest / Prisma imports, so the relative import resolves exactly like the
// generated-client import above — single source of truth, no mirrored consts.
import {
  ATLAS_MODULE_KEYS,
  SYSTEM_ORG_NAME,
} from '../src/modules/collection/atlas-catalog.constants';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const ARGON2_OPTIONS: argon2.Options = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

async function hash(password: string): Promise<string> {
  return argon2.hash(password, ARGON2_OPTIONS);
}

/**
 * Idempotently provision the platform org + one `system:true` reference catalog per
 * Atlas module, then FILE the existing curated reference rows (source not `org:*`,
 * not yet filed) into the matching catalog (AgDR-LOCAL-0046 Stage 1). Re-running the
 * seed re-finds the same org/catalogs and re-files only still-unfiled curated rows,
 * so it never duplicates a catalog nor steals an org-forked row.
 */
async function seedAtlasSystemCatalogs(
  prismaClient: typeof prisma,
  bootstrapUserId: bigint,
): Promise<void> {
  console.log('  → atlas reference catalogs (AgDR-LOCAL-0046)');

  // Platform org — a real row with a real owner FK (never NULL): the catalog access
  // path assumes a non-null Collection.organizationId (labels NULL-owner friction).
  const platformOrg =
    (await prismaClient.organization.findFirst({ where: { name: SYSTEM_ORG_NAME } })) ??
    (await prismaClient.organization.create({
      data: {
        name: SYSTEM_ORG_NAME,
        description: 'Platform-owned reference catalogs (read-only; fork to edit).',
        type: OrganizationType.AUTRE,
        createdById: bootstrapUserId,
      },
    }));

  for (const moduleId of ATLAS_MODULE_KEYS) {
    const catalog =
      (await prismaClient.collection.findFirst({
        where: { moduleId, organizationId: platformOrg.id, system: true, deletedAt: null },
      })) ??
      (await prismaClient.collection.create({
        data: {
          name: `Reference catalog - ${moduleId}`,
          moduleId,
          system: true,
          forkable: true,
          defaultCollection: true,
          organizationId: platformOrg.id,
          createdById: bootstrapUserId,
        },
      }));

    // File still-unfiled curated rows into the catalog. A curated row = `source` not
    // starting with `org:` (the org-fork discriminator). `collectionId: null` filters
    // to rows not yet filed, keeping the re-run idempotent and never re-homing an
    // org-forked row. Per-table because each catalog is a distinct model; the WHERE /
    // DATA shape is identical across them (all carry source/collectionId/organizationId).
    const where = { collectionId: null, NOT: { source: { startsWith: 'org:' } } } as const;
    const data = { collectionId: catalog.id, organizationId: platformOrg.id } as const;
    const filed =
      moduleId === 'bacteriology'
        ? await prismaClient.bacterium.updateMany({ where, data })
        : moduleId === 'mycology'
          ? await prismaClient.fungus.updateMany({ where, data })
          : await prismaClient.viralStrain.updateMany({ where, data });
    console.log(`    ✓ ${moduleId}: ${filed.count} reference row(s) filed`);
  }
}

async function seedDev() {
  console.log('Seeding dev users...');

  // Mots de passe dev visibles intentionnellement — source de vérité pour les tests locaux.
  // Le upsert met à jour le password à chaque re-seed pour rester idempotent.
  const devUsers = [
    { email: 'admin@example.com', firstName: 'Admin', lastName: 'User', role: UserRole.SITE_ADMIN, password: 'Admin1234!' },
    { email: 'student@example.com', firstName: 'Student', lastName: 'User', role: UserRole.USER, password: 'Student1234!' },
    { email: 'pro@example.com', firstName: 'Pro', lastName: 'User', role: UserRole.USER, password: 'Pro12345!' },
    { email: 'guest@example.com', firstName: 'Guest', lastName: 'User', role: UserRole.GUEST, password: 'Guest123!' },
  ];

  for (const u of devUsers) {
    const hashedPassword = await hash(u.password);
    await prisma.user.upsert({
      where: { email: u.email },
      update: { password: hashedPassword },
      create: {
        email: u.email,
        password: hashedPassword,
        firstName: u.firstName,
        lastName: u.lastName,
        role: u.role,
        authProvider: AuthProvider.LOCAL,
        emailVerified: true,
        mustChangePassword: false,
      },
    });
    console.log(`  ✓ ${u.email} (${u.role}) — mdp: ${u.password}`);
  }

  await seedDevData();
}

async function seedDevData() {
  console.log('Seeding dev data...');

  const admin = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@example.com' } });
  const ownerId = admin.id;

  // ── Organisation propriétaire (AgDR-LOCAL-0038 : les modèles labo sont org-owned) ──
  // L'org possède les données ; `ownerId` (admin) devient l'auteur (`createdById`).
  const org = await prisma.organization.create({
    data: {
      name: 'Laboratoire de démonstration',
      createdById: admin.id,
      memberships: {
        create: { userId: admin.id, role: OrganizationRole.OWNER, status: MembershipStatus.ACTIVE },
      },
    },
  });
  const organizationId = org.id;

  const d = (offsetDays: number, hour = 9) => {
    const now = new Date();
    const dt = new Date(now);
    dt.setDate(dt.getDate() + offsetDays);
    dt.setHours(hour, 0, 0, 0);
    return dt;
  };

  // ── Bactéries (science module — no ownerId) ──────────────────────
  console.log('  → bacteria');
  await prisma.bacterium.createMany({
    data: [
      {
        species: 'Staphylococcus aureus',
        strain: 'MRSA-252',
        gram: GramStatus.POSITIVE,
        morpho: BacterialMorphology.COCCI,
        catalase: true,
        oxydase: false,
        coagulase: true,
        mannitol: true,
        hemolyse: HemolysisType.BETA,
        pathogenicity: 'Pathogène opportuniste majeur. Responsable d\'infections nosocomiales et communautaires.',
        habitat: 'Peau, muqueuses, environnement hospitalier.',
        resistanceGenes: ['mecA', 'vanA', 'blaZ'],
        virulenceFactors: ['protein A', 'TSST-1', 'leukotoxin PVL'],
        plasmids: [],
        snpSignature: [],
        apiCodes: [],
      },
      {
        species: 'Escherichia coli',
        strain: 'K-12 MG1655',
        gram: GramStatus.NEGATIVE,
        morpho: BacterialMorphology.BACILLI,
        catalase: true,
        oxydase: false,
        lactose: true,
        indole: true,
        mobilite: true,
        hemolyse: HemolysisType.GAMMA,
        pathogenicity: 'Commensal intestinal. Certaines souches pathogènes (EHEC, EPEC, ETEC).',
        habitat: 'Tractus gastro-intestinal des mammifères.',
        resistanceGenes: ['blaTEM-1', 'sul1'],
        virulenceFactors: ['LPS', 'fimbriae type 1', 'curli'],
        plasmids: ['pUC19'],
        snpSignature: [],
        apiCodes: [],
      },
      {
        species: 'Pseudomonas aeruginosa',
        strain: 'PA01',
        gram: GramStatus.NEGATIVE,
        morpho: BacterialMorphology.BACILLI,
        catalase: true,
        oxydase: true,
        mobilite: true,
        hemolyse: HemolysisType.BETA,
        pathogenicity: 'Pathogène opportuniste. Infections pulmonaires (mucoviscidose), brûlures, immunodéprimés.',
        habitat: 'Sol, eau, environnements humides.',
        resistanceGenes: ['mexAB-oprM', 'ampC', 'blaVIM'],
        virulenceFactors: ['exotoxine A', 'pyocyanine', 'alginate'],
        plasmids: [],
        snpSignature: [],
        apiCodes: [],
      },
      {
        species: 'Streptococcus pneumoniae',
        strain: 'ATCC 49619',
        gram: GramStatus.POSITIVE,
        morpho: BacterialMorphology.COCCI,
        catalase: false,
        oxydase: false,
        coagulase: false,
        hemolyse: HemolysisType.ALPHA,
        pathogenicity: 'Pathogène respiratoire majeur. Pneumonie, méningite, otite.',
        habitat: 'Nasopharynx humain.',
        resistanceGenes: ['pbp2b', 'tetM'],
        virulenceFactors: ['capsule polysaccharidique', 'pneumolysine', 'IgA protéase'],
        plasmids: [],
        snpSignature: [],
        apiCodes: [],
      },
      {
        species: 'Bacillus subtilis',
        strain: '168',
        gram: GramStatus.POSITIVE,
        morpho: BacterialMorphology.BACILLI,
        catalase: true,
        oxydase: true,
        mobilite: true,
        hemolyse: HemolysisType.GAMMA,
        pathogenicity: 'Non pathogène. Modèle de laboratoire, producteur d\'enzymes industrielles.',
        habitat: 'Sol, végétaux, tube digestif.',
        resistanceGenes: [],
        virulenceFactors: [],
        plasmids: [],
        snpSignature: [],
        apiCodes: [],
      },
    ],
    skipDuplicates: true,
  });
  console.log('    ✓ 5 bactéries');

  // ── Champignons (science module — no ownerId) ────────────────────
  console.log('  → fungi');
  await prisma.fungus.createMany({
    data: [
      {
        species: 'Aspergillus fumigatus',
        type: FungusType.MOISISSURES,
        category: FungusCategory.PATHOGENES,
        description: 'Principal agent d\'aspergillose invasive chez l\'immunodéprimé.',
        habitat: 'Sol, compost, air.',
        optimalTemperature: 37,
        maximalTemperature: 50,
        aerobic: true,
        dimorphic: false,
        pathogenicity: 'Aspergillose invasive, aspergillose broncho-pulmonaire allergique.',
        secondaryMetabolites: ['gliotoxine', 'fumagilline'],
        enzymes: ['protéase', 'lipase'],
        degradableSubstrates: ['cellulose', 'kératine'],
        hosts: ['humain', 'oiseau'],
        apiCodes: [],
      },
      {
        species: 'Candida albicans',
        type: FungusType.LEVURES,
        category: FungusCategory.PATHOGENES,
        description: 'Levure commensale opportuniste, principale cause de candidoses.',
        habitat: 'Muqueuses humaines.',
        optimalTemperature: 37,
        aerobic: true,
        dimorphic: true,
        encapsulated: false,
        pathogenicity: 'Candidoses superficielles et profondes (candidémies).',
        secondaryMetabolites: ['farnesol'],
        enzymes: ['phospholipase', 'protéase'],
        degradableSubstrates: [],
        hosts: ['humain'],
        apiCodes: [],
      },
      {
        species: 'Penicillium chrysogenum',
        type: FungusType.MOISISSURES,
        category: FungusCategory.CULTURE,
        description: 'Producteur de pénicilline. Modèle historique de la biologie des moisissures.',
        habitat: 'Sol, aliments, air intérieur.',
        optimalTemperature: 23,
        aerobic: true,
        dimorphic: false,
        pathogenicity: 'Faible pathogénicité. Allergie possible.',
        secondaryMetabolites: ['pénicilline', 'chrysogénine'],
        enzymes: ['glucoamylase'],
        degradableSubstrates: ['amidon', 'cellulose'],
        hosts: [],
        apiCodes: [],
      },
    ],
    skipDuplicates: true,
  });
  console.log('    ✓ 3 champignons');

  // ── Atlas reference catalogs (system collections + fork-to-edit) ──────────
  // AgDR-LOCAL-0046 Stage 1: expose each catalog as a read-only system collection
  // owned by the platform org; orgs fork it to get an editable copy.
  await seedAtlasSystemCatalogs(prisma, ownerId);

  // ── Équipements (requis pour les réservations) ──────────────────
  console.log('  → equipments');
  const eq1 = await prisma.equipment.upsert({
    where: { id: BigInt(1) },
    update: {},
    create: {
      name: 'Microscope confocal LSM 900',
      type: 'Microscope',
      brand: 'Zeiss',
      status: EquipmentStatus.OPERATIONAL,
      organizationId,
      createdById: ownerId,
    },
  });
  const eq2 = await prisma.equipment.upsert({
    where: { id: BigInt(2) },
    update: {},
    create: {
      name: 'PCR Thermocycleur T100',
      type: 'PCR',
      brand: 'Bio-Rad',
      status: EquipmentStatus.OPERATIONAL,
      organizationId,
      createdById: ownerId,
    },
  });
  const eq3 = await prisma.equipment.upsert({
    where: { id: BigInt(3) },
    update: {},
    create: {
      name: 'Centrifugeuse Eppendorf 5810R',
      type: 'Centrifugeuse',
      brand: 'Eppendorf',
      status: EquipmentStatus.MAINTENANCE,
      organizationId,
      createdById: ownerId,
    },
  });

  // ── Réservations ────────────────────────────────────────────────
  console.log('  → reservations');
  const reservations = [
    { equipmentId: eq1.id, startDate: d(0, 9), endDate: d(0, 11), status: ReservationStatus.CONFIRMED, purpose: 'Imagerie cellules HeLa — marquage DAPI' },
    { equipmentId: eq1.id, startDate: d(0, 14), endDate: d(0, 16), status: ReservationStatus.PENDING, purpose: 'Observation biofilm Pseudomonas' },
    { equipmentId: eq2.id, startDate: d(1, 8), endDate: d(1, 10), status: ReservationStatus.CONFIRMED, purpose: 'PCR diagnostic Listeria' },
    { equipmentId: eq2.id, startDate: d(1, 13), endDate: d(1, 15), status: ReservationStatus.CANCELLED, purpose: 'RT-PCR annulée — réactifs manquants' },
    { equipmentId: eq3.id, startDate: d(2, 9), endDate: d(2, 10), status: ReservationStatus.PENDING, purpose: 'Isolation protéines membranaires' },
    { equipmentId: eq1.id, startDate: d(3, 10), endDate: d(3, 12), status: ReservationStatus.CONFIRMED, purpose: 'Microscopie fluorescence levures' },
    { equipmentId: eq2.id, startDate: d(4, 9), endDate: d(4, 11), status: ReservationStatus.PENDING, purpose: 'PCR colonie — screening transformants' },
  ];
  for (const r of reservations) {
    await prisma.reservation.create({ data: { ...r, ownerId } });
  }
  console.log(`    ✓ ${reservations.length} réservations`);

  // ── Projets + Expériences + Jalons ──────────────────────────────
  console.log('  → projects');
  const project1 = await prisma.project.create({
    data: {
      name: 'Étude virulence Staphylococcus aureus',
      description: 'Analyse des facteurs de virulence et résistance aux antibiotiques.',
      status: ProjectStatus.ACTIVE,
      startDate: d(-30),
      endDate: d(60),
      organizationId,
      createdById: ownerId,
    },
  });
  const project2 = await prisma.project.create({
    data: {
      name: 'Optimisation milieu culture Aspergillus',
      description: 'Screening composition milieux pour maximiser la sporulation.',
      status: ProjectStatus.ACTIVE,
      startDate: d(-10),
      organizationId,
      createdById: ownerId,
    },
  });
  await prisma.project.create({
    data: {
      name: 'Projet pilote microbiome intestinal',
      description: 'Étude préliminaire — métagénomique.',
      status: ProjectStatus.DRAFT,
      organizationId,
      createdById: ownerId,
    },
  });

  const experiments = [
    { projectId: project1.id, name: 'CMI antibiotiques panel 1', kanbanStatus: KanbanStatus.DONE, status: ProjectStatus.COMPLETED, startDate: d(-25), endDate: d(-5), protocol: 'Méthode EUCAST — dilution en bouillon MH.' },
    { projectId: project1.id, name: 'Extraction protéines surface', kanbanStatus: KanbanStatus.IN_PROGRESS, status: ProjectStatus.ACTIVE, startDate: d(-10), protocol: 'Lyse mécanique + centrifugation différentielle.' },
    { projectId: project1.id, name: 'Western blot toxines', kanbanStatus: KanbanStatus.TODO, status: ProjectStatus.DRAFT, protocol: 'SDS-PAGE 12% + transfert nitrocellulose.' },
    { projectId: project2.id, name: 'Screening milieu de base', kanbanStatus: KanbanStatus.DONE, status: ProjectStatus.COMPLETED, startDate: d(-8), endDate: d(-2) },
    { projectId: project2.id, name: 'Test suppléments carbone', kanbanStatus: KanbanStatus.IN_PROGRESS, status: ProjectStatus.ACTIVE, startDate: d(-2) },
    { projectId: project2.id, name: 'Analyse sporulation J7', kanbanStatus: KanbanStatus.TODO, status: ProjectStatus.DRAFT },
  ];
  for (const exp of experiments) {
    await prisma.experiment.create({ data: { ...exp, organizationId, createdById: ownerId } });
  }

  await prisma.milestone.createMany({
    data: [
      { projectId: project1.id, name: 'Rendu rapport intermédiaire', dueDate: d(15), status: ProjectStatus.ACTIVE, organizationId, createdById: ownerId },
      { projectId: project1.id, name: 'Soumission article', dueDate: d(50), status: ProjectStatus.DRAFT, organizationId, createdById: ownerId },
      { projectId: project2.id, name: 'Validation protocole sporulation', dueDate: d(10), status: ProjectStatus.ACTIVE, organizationId, createdById: ownerId },
    ],
  });
  console.log(`    ✓ 3 projets, ${experiments.length} expériences, 3 jalons`);

  // ── Cell Cultures + Medium Changes ───────────────────────────────
  console.log('  → cell cultures');
  const culture1 = await prisma.cellCulture.create({
    data: {
      name: 'HeLa — passage 42',
      species: 'Homo sapiens',
      strain: 'HeLa',
      status: CultureStatus.ACTIVE,
      passageNumber: 42,
      confluencePercent: 75,
      flaskCount: 3,
      nextPassageDate: d(2),
      notes: 'Morphologie normale, légère agrégation observée.',
      organizationId,
      createdById: ownerId,
    },
  });
  const culture2 = await prisma.cellCulture.create({
    data: {
      name: 'HEK293T — transfection stable',
      species: 'Homo sapiens',
      strain: 'HEK293T',
      status: CultureStatus.ACTIVE,
      passageNumber: 15,
      confluencePercent: 90,
      flaskCount: 2,
      nextPassageDate: d(1),
      organizationId,
      createdById: ownerId,
    },
  });
  await prisma.cellCulture.create({
    data: {
      name: 'CHO-K1 — archive',
      species: 'Cricetulus griseus',
      strain: 'CHO-K1',
      status: CultureStatus.ARCHIVED,
      passageNumber: 28,
      organizationId,
      createdById: ownerId,
    },
  });

  const mediumChanges = [
    { cultureId: culture1.id, changedAt: d(-4), mediumType: 'DMEM complet', volume: 10, performedBy: 'Admin User' },
    { cultureId: culture1.id, changedAt: d(-2), mediumType: 'DMEM complet', volume: 10, performedBy: 'Admin User' },
    { cultureId: culture1.id, changedAt: d(0), mediumType: 'DMEM complet + puromycine', volume: 10, performedBy: 'Admin User', notes: 'Ajout sélection antibiotique' },
    { cultureId: culture2.id, changedAt: d(-3), mediumType: 'DMEM/F12', volume: 15, performedBy: 'Admin User' },
    { cultureId: culture2.id, changedAt: d(-1), mediumType: 'DMEM/F12', volume: 15, performedBy: 'Admin User' },
  ];
  for (const mc of mediumChanges) {
    await prisma.mediumChange.create({ data: { ...mc, organizationId, createdById: ownerId } });
  }
  console.log(`    ✓ 3 cultures, ${mediumChanges.length} medium changes`);

  // ── MicroPlates + Wells ──────────────────────────────────────────
  console.log('  → microplates');
  const plate1 = await prisma.microPlate.create({
    data: { name: 'Plaque viabilité HeLa — J3', format: '96', description: 'Test MTT 96 puits — traitement doxorubicine', organizationId, createdById: ownerId },
  });
  await prisma.microPlate.create({
    data: { name: 'Screening antibiotiques — S. aureus', format: '384', description: 'Panel 12 antibiotiques × 8 concentrations', organizationId, createdById: ownerId },
  });

  const rows = ['A', 'B', 'C', 'D', 'E'];
  const cols = 12;
  const wellData = [];
  for (const row of rows.slice(0, 4)) {
    for (let col = 1; col <= cols; col++) {
      const viability = 40 + Math.floor((row.charCodeAt(0) - 65) * 15 + col * 3) % 60;
      wellData.push({
        plateId: plate1.id,
        row,
        column: col,
        sampleId: `HeLa-DOX-${row}${col}`,
        sampleType: col <= 4 ? 'control' : 'test',
        viability,
        condition: col <= 4 ? 'contrôle' : col <= 8 ? '1µM DOX' : '5µM DOX',
        organizationId,
        createdById: ownerId,
      });
    }
  }
  for (let col = 1; col <= cols; col++) {
    wellData.push({ plateId: plate1.id, row: 'E', column: col, organizationId, createdById: ownerId });
  }
  await prisma.well.createMany({ data: wellData });
  console.log(`    ✓ 2 plaques, ${wellData.length} puits`);

  // ── Budgets + Dépenses ───────────────────────────────────────────
  console.log('  → budgets');
  const budget1 = await prisma.budget.create({
    data: {
      name: 'Budget labo 2026 — S1',
      totalAmount: 25000,
      currency: 'EUR',
      period: '2026-S1',
      description: 'Budget semestriel — consommables, réactifs, équipements.',
      categoryBudgetCaps: { reactifs: 10000, equipement: 8000, consommables: 5000, formation: 2000 },
      organizationId,
      createdById: ownerId,
    },
  });
  await prisma.budget.create({
    data: {
      name: 'Budget projet Staphylococcus',
      totalAmount: 8000,
      currency: 'EUR',
      linkedProjectId: project1.id,
      categoryBudgetCaps: { reactifs: 4000, equipement: 2000, consommables: 2000 },
      organizationId,
      createdById: ownerId,
    },
  });

  const expenses = [
    { budgetId: budget1.id, description: 'Anticorps anti-PCNA — western blot', amount: 450, category: 'reactifs', date: d(-20) },
    { budgetId: budget1.id, description: 'DMEM haut glucose supplémenté ×10', amount: 320, category: 'consommables', date: d(-18) },
    { budgetId: budget1.id, description: 'Pipettes Eppendorf 1mL ×200', amount: 180, category: 'consommables', date: d(-15) },
    { budgetId: budget1.id, description: 'Kit Qiagen RNeasy extraction ARN', amount: 680, category: 'reactifs', date: d(-12) },
    { budgetId: budget1.id, description: 'Formation microscopie confocale campus', amount: 1200, category: 'formation', date: d(-8) },
    { budgetId: budget1.id, description: 'Réparation centrifugeuse Eppendorf', amount: 950, category: 'equipement', date: d(-5) },
    { budgetId: budget1.id, description: 'Agarose gel electrophoresis ×500g', amount: 290, category: 'reactifs', date: d(-3) },
  ];
  for (const e of expenses) {
    await prisma.budgetExpense.create({ data: { ...e, organizationId, createdById: ownerId } });
  }
  console.log(`    ✓ 2 budgets, ${expenses.length} dépenses`);

  // ── Notebook + Entrées ───────────────────────────────────────────
  console.log('  → notebooks');
  const notebook1 = await prisma.notebook.create({
    data: { name: 'Cahier de labo — Staphylococcus 2026', description: 'Expériences virulence et antibiothérapie', organizationId, createdById: ownerId },
  });
  await prisma.notebook.create({
    data: { name: 'Cahier mycologie — Aspergillus', organizationId, createdById: ownerId },
  });

  const entries = [
    {
      notebookId: notebook1.id,
      title: 'Protocole CMI doxycycline',
      content: 'Dilution en bouillon Mueller-Hinton. Inoculum 5×10⁵ UFC/mL. Lecture à 24h à 600nm.',
      entryDate: d(-20),
      template: NotebookEntryTemplate.PROTOCOL,
      status: NotebookEntryStatus.SIGNED,
      tags: 'antibiotique,CMI,protocole',
      alertPriority: null,
    },
    {
      notebookId: notebook1.id,
      title: 'Résultats CMI — souche MRSA-01',
      content: 'CMI doxycycline : 0.5 µg/mL. CMI vancomycine : 1 µg/mL. Sensible aux deux.',
      entryDate: d(-15),
      template: NotebookEntryTemplate.RESULT,
      status: NotebookEntryStatus.IN_REVIEW,
      tags: 'MRSA,résultats,CMI',
      alertPriority: AlertPriority.HIGH,
      dueDate: d(5),
    },
    {
      notebookId: notebook1.id,
      title: 'Observation microscope — biofilm J48h',
      content: 'Biofilm mature observé à ×40. Matrice extracellulaire dense. Photos enregistrées.',
      entryDate: d(-10),
      template: NotebookEntryTemplate.OBSERVATION,
      status: NotebookEntryStatus.DRAFT,
      tags: 'biofilm,microscopie,observation',
      alertPriority: AlertPriority.MEDIUM,
    },
    {
      notebookId: notebook1.id,
      title: 'Note Western blot — toxine A',
      content: 'Bande à ~25 kDa visible pour les 3 souches testées. Contrôle négatif propre.',
      entryDate: d(-5),
      template: NotebookEntryTemplate.RESULT,
      status: NotebookEntryStatus.DRAFT,
      tags: 'western-blot,toxine',
      alertPriority: AlertPriority.CRITICAL,
      dueDate: d(3),
    },
    {
      notebookId: notebook1.id,
      title: 'Protocole extraction ADN génomique',
      content: 'Kit DNeasy Blood & Tissue. 1.5mL culture nuit. Elution 200µL AE buffer.',
      entryDate: d(-2),
      template: NotebookEntryTemplate.PROTOCOL,
      status: NotebookEntryStatus.DRAFT,
      tags: 'ADN,extraction,protocole',
      alertPriority: null,
    },
  ];
  for (const entry of entries) {
    await prisma.notebookEntry.create({ data: { ...entry, organizationId, createdById: ownerId } });
  }
  console.log(`    ✓ 2 cahiers, ${entries.length} entrées`);

  // ── Biblio-Watch ─────────────────────────────────────────────────
  console.log('  → biblio-watch');
  const watchAlerts = [
    {
      name: 'MRSA résistance antibiotiques',
      keywords: ['MRSA', 'methicillin-resistant', 'antibiotic resistance', 'Staphylococcus aureus'],
      sources: ['PubMed', 'bioRxiv'],
      frequency: WatchFrequency.DAILY,
      lastRunAt: d(-1),
    },
    {
      name: 'Aspergillus fumigatus mycologie',
      keywords: ['Aspergillus fumigatus', 'invasive aspergillosis', 'antifungal'],
      sources: ['PubMed', 'mycology journals'],
      frequency: WatchFrequency.WEEKLY,
      lastRunAt: d(-7),
    },
    {
      name: 'Biofilm formation mécanismes',
      keywords: ['biofilm', 'quorum sensing', 'extracellular matrix'],
      sources: ['PubMed'],
      frequency: WatchFrequency.WEEKLY,
    },
  ];
  for (const w of watchAlerts) {
    await prisma.watchAlert.create({ data: { ...w, ownerId } });
  }
  console.log(`    ✓ ${watchAlerts.length} alertes biblio-watch`);

  // ── Contacts ─────────────────────────────────────────────────────
  console.log('  → contacts');
  await prisma.contact.createMany({
    data: [
      { firstName: 'Marie', lastName: 'Dupont', email: 'marie.dupont@chu-bordeaux.fr', phone: '+33556789012', organization: 'CHU Bordeaux', jobTitle: 'Biologiste médicale', ownerId },
      { firstName: 'Pierre', lastName: 'Martin', email: 'p.martin@pasteur.fr', organization: 'Institut Pasteur', jobTitle: 'Chercheur microbiologie', ownerId },
      { firstName: 'Sophie', lastName: 'Legrand', email: 's.legrand@inserm.fr', phone: '+33145689034', organization: 'INSERM', jobTitle: 'Directrice de recherche', favorite: true, ownerId },
      { firstName: 'Thomas', lastName: 'Bernard', email: 'thomas.bernard@sanofi.com', organization: 'Sanofi', jobTitle: 'Responsable R&D', ownerId },
      { firstName: 'Julie', lastName: 'Rousseau', email: 'j.rousseau@cnrs.fr', organization: 'CNRS UMR 5089', jobTitle: 'Ingénieure de recherche', ownerId },
    ],
  });
  console.log('    ✓ 5 contacts');

  // ── Notes ────────────────────────────────────────────────────────
  console.log('  → notes');
  await prisma.note.createMany({
    data: [
      { title: 'Protocole congélation cellules', content: 'DMSO 10% dans SVF. Descente -1°C/min. Stockage -196°C azote liquide.', color: NoteColor.BLUE, pinned: true, tags: 'cryopréservation,cellules,protocole', ownerId },
      { title: 'Commande réactifs urgente', content: 'Anticorps anti-CD3 épuisé. Commander chez Miltenyi — ref 130-050-301. Délai 3j.', color: NoteColor.RED, tags: 'commande,urgent', ownerId },
      { title: 'Résultats préliminaires FACS', content: 'Population CD4+ : 42%. CD8+ : 31%. Ratio inversé chez patient P03. À confirmer.', color: NoteColor.GREEN, tags: 'cytométrie,résultats', ownerId },
      { title: 'Idées expériences à tester', content: '1. Test inhibiteurs topoisomérase II\n2. Comparaison viabilité 37°C vs 39°C\n3. ChIP-seq promoteur gène cible', color: NoteColor.YELLOW, pinned: true, tags: 'idées,planification', ownerId },
    ],
  });
  console.log('    ✓ 4 notes');

  // ── Emplacements de stockage ─────────────────────────────────────
  console.log('  → storage locations');
  const room = await prisma.storageLocation.create({
    data: { name: 'Salle de stockage principale', code: 'LABO-A101', type: 'salle', temperature: 20, description: 'Salle climatisée principale', organizationId, createdById: ownerId },
  });
  const fridge1 = await prisma.storageLocation.create({
    data: { name: 'Réfrigérateur 4°C — réactifs', code: 'FRIDGE-01', type: 'réfrigérateur', parentLocationId: room.id, temperature: 4, organizationId, createdById: ownerId },
  });
  const freezer = await prisma.storageLocation.create({
    data: { name: 'Congélateur -20°C', code: 'FREEZE-01', type: 'congélateur', parentLocationId: room.id, temperature: -20, organizationId, createdById: ownerId },
  });
  await prisma.storageLocation.create({
    data: { name: 'Congélateur -80°C — archives', code: 'ULT-80-01', type: 'ultra-froid', parentLocationId: room.id, temperature: -80, description: 'Échantillons biologiques long terme', organizationId, createdById: ownerId },
  });
  console.log('    ✓ 4 emplacements');

  // ── Inventaire ───────────────────────────────────────────────────
  console.log('  → inventory');
  await prisma.inventoryItem.createMany({
    data: [
      { name: 'DMEM haut glucose', type: 'Milieu de culture', quantity: 8, unit: 'flacons 500mL', minQuantity: 3, supplier: 'Gibco', storageLocationId: fridge1.id, expirationDate: d(180), organizationId, createdById: ownerId },
      { name: 'SVF — sérum de veau fœtal', type: 'Supplément culture', quantity: 4, unit: 'flacons 100mL', minQuantity: 2, supplier: 'Sigma-Aldrich', storageLocationId: freezer.id, lotNumber: 'SVF-2025-047', organizationId, createdById: ownerId },
      { name: 'Anticorps anti-PCNA (WB)', type: 'Anticorps primaire', quantity: 1, unit: 'tube 100µg', minQuantity: 1, supplier: 'Abcam', storageLocationId: freezer.id, lotNumber: 'AB-PC-2026', expirationDate: d(365), organizationId, createdById: ownerId },
      { name: 'Kit DNeasy Blood & Tissue', type: 'Kit extraction', quantity: 2, unit: 'kits ×50 prep', supplier: 'Qiagen', storageLocationId: fridge1.id, organizationId, createdById: ownerId },
      { name: 'Agarose électrophorèse', type: 'Réactif', quantity: 450, unit: 'g', minQuantity: 100, supplier: 'Bio-Rad', storageLocationId: room.id, organizationId, createdById: ownerId },
      { name: 'Pipettes 1mL Eppendorf', type: 'Consommable', quantity: 180, unit: 'unités', minQuantity: 50, supplier: 'Eppendorf', storageLocationId: room.id, organizationId, createdById: ownerId },
    ],
  });
  console.log('    ✓ 6 items inventaire');

  // ── Fournisseurs ─────────────────────────────────────────────────
  console.log('  → suppliers');
  const supplier1 = await prisma.supplier.create({
    data: { name: 'Sigma-Aldrich (Merck)', email: 'commandes.fr@merck.com', phone: '+33800730504', website: 'https://www.sigmaaldrich.com', paymentTerms: '30 jours nets', deliveryDelay: '3-5 jours ouvrés', notes: 'Compte client : OLS-2024-SA', organizationId, createdById: ownerId },
  });
  await prisma.supplier.create({
    data: { name: 'Thermo Fisher Scientific', email: 'service.fr@thermofisher.com', phone: '+33130844100', website: 'https://www.thermofisher.com', paymentTerms: '45 jours fin de mois', deliveryDelay: '2-7 jours', organizationId, createdById: ownerId },
  });
  await prisma.supplierContact.create({
    data: { supplierId: supplier1.id, name: 'François Delacroix', email: 'f.delacroix@merck.com', phone: '+33612345678', role: 'Commercial labo', organizationId, createdById: ownerId },
  });
  console.log('    ✓ 2 fournisseurs, 1 contact fournisseur');

  // ── Réunions ─────────────────────────────────────────────────────
  console.log('  → meetings');
  await prisma.meeting.createMany({
    data: [
      { title: 'Réunion équipe hebdomadaire', description: 'Point avancement projets + résultats semaine', date: d(-7), startTime: d(-7, 10), endTime: d(-7, 11), location: 'Salle de conf. B204', organizerId: ownerId, status: MeetingStatus.COMPLETED, ownerId },
      { title: 'Comité de pilotage — Staphylococcus', description: 'Présentation résultats CMI et biofilm au PI', date: d(3), startTime: d(3, 14), endTime: d(3, 16), location: 'Amphithéâtre A', organizerId: ownerId, status: MeetingStatus.SCHEDULED, ownerId },
      { title: 'Formation microscopie confocale', date: d(7), startTime: d(7, 9), endTime: d(7, 12), location: 'Plateforme imagerie', organizerId: ownerId, status: MeetingStatus.SCHEDULED, ownerId },
    ],
  });
  console.log('    ✓ 3 réunions');

  // ── Événements calendrier ────────────────────────────────────────
  console.log('  → calendar events');
  await prisma.calendarEvent.createMany({
    data: [
      { title: 'Passage HeLa p43', startAt: d(2, 10), endAt: d(2, 11), color: EventColor.GREEN, recurrence: RecurrenceType.NONE, ownerId },
      { title: 'Deadline rapport trimestriel', startAt: d(14, 9), allDay: true, color: EventColor.RED, recurrence: RecurrenceType.NONE, ownerId },
      { title: 'Séminaire microbiologie — Pr. Leclerc', startAt: d(5, 14), endAt: d(5, 16), location: 'Amphithéâtre principal', color: EventColor.BLUE, recurrence: RecurrenceType.NONE, ownerId },
      { title: 'Réunion lab hebdo', startAt: d(1, 10), endAt: d(1, 11), color: EventColor.YELLOW, recurrence: RecurrenceType.WEEKLY, ownerId },
    ],
  });
  console.log('    ✓ 4 événements calendrier');

  // ── Organisation ─────────────────────────────────────────────────
  console.log('  → organization');
  const org2 = await prisma.organization.create({
    data: {
      name: 'Équipe Bactériologie Moléculaire — INSERM UMR 1234',
      description: 'Équipe de recherche focalisée sur la résistance aux antibiotiques et la virulence bactérienne.',
      type: OrganizationType.INSTITUT,
      website: 'https://inserm.fr/umr1234',
      createdById: ownerId,
    },
  });
  await prisma.organizationMembership.create({
    data: { organizationId: org2.id, userId: ownerId, role: OrganizationRole.OWNER, status: MembershipStatus.ACTIVE },
  });
  console.log('    ✓ 1 organisation, 1 membre');

  // ── Alertes OOS ──────────────────────────────────────────────────
  console.log('  → OOS alerts');
  await prisma.outOfSpecAlert.createMany({
    data: [
      { sourceModule: 'cell-culture', entityId: culture1.id, parameter: 'Viabilité cellulaire', expectedMin: 85, actualValue: 72, status: OosStatus.OPEN, detectedAt: d(-1), organizationId, createdById: ownerId },
      { sourceModule: 'inventory', entityId: BigInt(1), parameter: 'Stock SVF', expectedMin: 2, actualValue: 1, status: OosStatus.INVESTIGATED, investigationNotes: 'Commande passée le J-1. Livraison attendue J+2.', detectedAt: d(-3), organizationId, createdById: ownerId },
      { sourceModule: 'equipment', entityId: eq3.id, parameter: 'Température centrifugeuse', expectedMin: 4, expectedMax: 6, actualValue: 8.5, status: OosStatus.RESOLVED, resolvedBy: 'Admin User', resolvedAt: d(-1), detectedAt: d(-5), organizationId, createdById: ownerId },
    ],
  });
  console.log('    ✓ 3 alertes OOS');

  // ── Validations qualité ──────────────────────────────────────────
  console.log('  → quality validations');
  await prisma.qualityValidation.createMany({
    data: [
      { sourceModule: 'notebook', entityId: BigInt(1), status: ValidationStatus.APPROVED, submittedBy: 'Admin User', validatedBy: 'Pro User', validatedAt: d(-10), comments: 'Protocole conforme aux bonnes pratiques de laboratoire.', organizationId, createdById: ownerId },
      { sourceModule: 'sop', entityId: BigInt(1), status: ValidationStatus.PENDING, submittedBy: 'Admin User', organizationId, createdById: ownerId },
      { sourceModule: 'cell-culture', entityId: culture2.id, status: ValidationStatus.REJECTED, submittedBy: 'Admin User', validatedBy: 'Pro User', validatedAt: d(-2), comments: 'Données de confluence insuffisantes. Refaire le suivi sur 72h.', organizationId, createdById: ownerId },
    ],
  });
  console.log('    ✓ 3 validations qualité');

  // ── SOPs ─────────────────────────────────────────────────────────
  console.log('  → SOPs');
  await prisma.standardProcedure.createMany({
    data: [
      { title: 'Protocole passage cellules adhérentes', version: '2.1', content: '1. Observer confluence (objectif 70-80%)\n2. Aspirer milieu\n3. Rincer PBS 1×\n4. Trypsiniser 3-5 min à 37°C\n5. Neutraliser avec DMEM complet\n6. Centrifuger 300g × 5 min\n7. Resuspendre et compter\n8. Répartir selon ratio de passage', category: 'Culture cellulaire', status: SopStatus.ACTIVE, approvedBy: 'Pro User', approvedAt: d(-30), effectiveDate: d(-28), reviewDate: d(335), tags: 'culture,passage,cellules', organizationId, createdById: ownerId },
      { title: 'Extraction ADN génomique bactérien', version: '1.0', content: 'Kit DNeasy Blood & Tissue (Qiagen). Culot 1.5mL culture nuit. Suivre protocole fabricant. Mesure NanoDrop : ratio 260/280 ≥ 1.8.', category: 'Biologie moléculaire', status: SopStatus.ACTIVE, tags: 'ADN,extraction,bactérie', organizationId, createdById: ownerId },
      { title: 'Mesure CMI par microdilution', version: '1.3', content: 'Méthode EUCAST. Milieu Mueller-Hinton. Inoculum 5×10⁵ UFC/mL. Incubation 18-24h à 35°C. Lecture absorbance 600nm.', category: 'Antibiogramme', status: SopStatus.DRAFT, tags: 'CMI,antibiotique,EUCAST', organizationId, createdById: ownerId },
    ],
  });
  console.log('    ✓ 3 SOPs');

  // ── Arbre phylogénétique ─────────────────────────────────────────
  console.log('  → phylogeny');
  const tree = await prisma.phyloTree.create({
    data: { name: 'Phylogénie Staphylococcus spp.', method: PhyloMethod.NJ, drawingMode: PhyloDrawingMode.CONVENTIONAL, description: 'Arbre NJ basé sur séquences 16S ARNr', organizationId, createdById: ownerId },
  });
  const rootNode = await prisma.phyloNode.create({
    data: { treeId: tree.id, label: 'Staphylococcus (root)', organizationId, createdById: ownerId },
  });
  const node1 = await prisma.phyloNode.create({
    data: { treeId: tree.id, label: 'S. aureus', parentNodeId: rootNode.id, branchLength: 0.05, linkedSpeciesModule: 'bacteriology', organizationId, createdById: ownerId },
  });
  const node2 = await prisma.phyloNode.create({
    data: { treeId: tree.id, label: 'S. epidermidis', parentNodeId: rootNode.id, branchLength: 0.08, organizationId, createdById: ownerId },
  });
  await prisma.phyloNode.create({
    data: { treeId: tree.id, label: 'S. saprophyticus', parentNodeId: rootNode.id, branchLength: 0.12, organizationId, createdById: ownerId },
  });
  const trait = await prisma.characterTrait.create({
    data: { treeId: tree.id, name: 'Coagulase', description: 'Production de coagulase libre', organizationId, createdById: ownerId },
  });
  await prisma.nodeTrait.createMany({
    data: [
      { nodeId: node1.id, traitId: trait.id, value: 'positif', organizationId, createdById: ownerId },
      { nodeId: node2.id, traitId: trait.id, value: 'négatif', organizationId, createdById: ownerId },
    ],
  });
  console.log('    ✓ 1 arbre phylo, 4 nœuds, 1 trait');

  // ── Comptages cellulaires ────────────────────────────────────────
  console.log('  → cell counts');
  await prisma.cellCount.createMany({
    data: [
      { date: d(-10), sampleId: 'NFS-2026-001', totalWbc: 7200, neutrophils: 4100, lymphocytes: 2300, monocytes: 500, eosinophils: 250, basophils: 50, erythrocytes: BigInt(4800000), platelets: BigInt(230000), organizationId, createdById: ownerId },
      { date: d(-5), sampleId: 'NFS-2026-002', totalWbc: 11500, neutrophils: 8200, lymphocytes: 2400, monocytes: 600, eosinophils: 200, basophils: 100, erythrocytes: BigInt(4600000), platelets: BigInt(185000), notes: 'Hyperleucocytose à neutrophiles — infection bactérienne suspectée.', organizationId, createdById: ownerId },
      { date: d(-2), sampleId: 'CC-HeLa-J3', concentration: 1250000, volume: 1, dilutionFactor: 10, organizationId, createdById: ownerId },
    ],
  });
  console.log('    ✓ 3 comptages cellulaires');

  // ── Références bibliographiques ──────────────────────────────────
  console.log('  → biblio references');
  await prisma.biblioReference.createMany({
    data: [
      { title: 'Antibiotic resistance mechanisms in Staphylococcus aureus', authors: 'Lakhundi S, Zhang K', journal: 'Microbiology and Molecular Biology Reviews', year: 2018, doi: '10.1128/MMBR.00043-18', type: 'article', tags: 'MRSA,résistance,mécanismes', ownerId },
      { title: 'Biofilm formation and antibiotic tolerance in Pseudomonas aeruginosa', authors: 'Høiby N, Bjarnsholt T, Givskov M', journal: 'FEMS Immunology & Medical Microbiology', year: 2010, doi: '10.1111/j.1574-695X.2010.00636.x', type: 'review', tags: 'biofilm,Pseudomonas,tolérance', ownerId },
      { title: 'HeLa cell contamination in cell culture', authors: 'Lucey BP et al.', journal: 'Archives of Pathology & Laboratory Medicine', year: 2009, type: 'article', tags: 'HeLa,contamination,culture', ownerId },
      { title: 'EUCAST: determination of minimum inhibitory concentrations', authors: 'European Committee on Antimicrobial Susceptibility Testing', year: 2003, type: 'guideline', tags: 'CMI,EUCAST,méthode', ownerId },
    ],
  });
  console.log('    ✓ 4 références bibliographiques');

  // ── Archives ─────────────────────────────────────────────────────
  console.log('  → archive');
  await prisma.archiveEntry.createMany({
    data: [
      { sourceModule: 'projects', entityId: BigInt(999), entityType: 'project', entitySnapshot: JSON.stringify({ name: 'Projet pilote Legionella 2025', status: 'COMPLETED', description: 'Étude préliminaire terminée' }), tags: 'projet,2025,Legionella', notes: 'Archivé après publication résultats.', ownerId },
      { sourceModule: 'cell-culture', entityId: BigInt(998), entityType: 'cell-culture', entitySnapshot: JSON.stringify({ name: 'CHO-K1 production batch 2025', status: 'ARCHIVED', passageNumber: 45 }), tags: 'cellules,production,2025', ownerId },
    ],
  });
  console.log('    ✓ 2 archives');

  console.log('\nDev data seeded ✓');
}

async function seedProd() {
  console.log('Seeding prod users...');

  const seedAdminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!seedAdminPassword) {
    throw new Error('SEED_ADMIN_PASSWORD env var is required for prod seed');
  }

  // SEED_PROD_USERS: JSON array of {email,firstName,lastName,password?} — ne jamais commiter d'emails personnels
  // Exemple: '[{"email":"user@example.com","firstName":"Prénom","lastName":"Nom","password":"MonMdp!"}]'
  // Si password absent, SEED_ADMIN_PASSWORD est utilisé en fallback.
  let extraUsers: { email: string; firstName: string; lastName: string; password?: string }[] = [];
  const prodUsersJson = process.env.SEED_PROD_USERS;
  if (prodUsersJson) {
    try {
      extraUsers = JSON.parse(prodUsersJson);
    } catch {
      throw new Error('SEED_PROD_USERS doit être un JSON valide');
    }
  }

  // SEED_PROD_ADMIN_EMAIL: bootstrap admin email — sourced from env to avoid
  // committing a real business email into version control (GDPR / AgDR-0133).
  const prodAdminEmail = process.env.SEED_PROD_ADMIN_EMAIL ?? 'admin@example.com';

  const prodUsers = [
    { email: prodAdminEmail, firstName: 'Admin', lastName: 'OLS', password: seedAdminPassword },
    ...extraUsers.map((u) => ({ ...u, password: u.password ?? seedAdminPassword })),
  ];

  for (const u of prodUsers) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        password: await hash(u.password),
        firstName: u.firstName,
        lastName: u.lastName,
        role: UserRole.SITE_ADMIN,
        authProvider: AuthProvider.LOCAL,
        emailVerified: true,
        mustChangePassword: true,
      },
    });
    console.log(`  ✓ ${u.email}`);
  }
}

async function main() {
  const mode = process.env.SEED_MODE ?? 'dev';

  if (mode === 'prod') {
    await seedProd();
  } else {
    await seedDev();
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
