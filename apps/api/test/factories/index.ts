/**
 * Factories de données de test — faker-js + fishery.
 * Usage : `ContactFactory.build()`, `ContactFactory.buildList(5)`,
 *          `ContactFactory.build({ firstName: 'Alice' })`
 * Guide EBSE test-data [BONNE PRATIQUE].
 */
import { faker } from '@faker-js/faker/locale/fr';
import { Factory } from 'fishery';

// ── Contact ────────────────────────────────────────────────────────────────

export const ContactFactory = Factory.define(() => ({
  firstName: faker.person.firstName(),
  lastName: faker.person.lastName(),
  email: faker.internet.email(),
  phone: faker.phone.number({ style: 'national' }),
  organization: faker.company.name(),
  jobTitle: faker.person.jobTitle(),
  notes: null as string | null,
  favorite: false,
  collectionId: null as number | null,
}));

// ── Note ──────────────────────────────────────────────────────────────────

export const NoteFactory = Factory.define(() => ({
  title: faker.lorem.sentence({ min: 3, max: 7 }),
  content: faker.lorem.paragraphs({ min: 1, max: 3 }),
  color: null as string | null,
  pinned: false,
  tags: null as string | null,
  collectionId: null as number | null,
}));

// ── Annotation ────────────────────────────────────────────────────────────

export const AnnotationFactory = Factory.define(() => ({
  entityType: faker.helpers.arrayElement(['Contact', 'Note', 'Bacterium']),
  entityId: faker.number.int({ min: 1, max: 9999 }),
  content: faker.lorem.sentence(),
  color: faker.helpers.arrayElement(['YELLOW', 'GREEN', 'BLUE', 'PINK'] as const),
}));

// ── Inventory item ────────────────────────────────────────────────────────

export const InventoryItemFactory = Factory.define(() => ({
  name: faker.commerce.productName(),
  type: faker.helpers.arrayElement(['REACTIF', 'CONSOMMABLE', 'EQUIPEMENT']),
  quantity: faker.number.int({ min: 1, max: 100 }),
  unit: faker.helpers.arrayElement(['mL', 'L', 'g', 'kg', 'unité']),
  minQuantity: faker.number.int({ min: 0, max: 10 }),
  lotNumber: `LOT${faker.string.alphanumeric(6).toUpperCase()}`,
  supplier: faker.company.name(),
  expirationDate: null as string | null,
  storageLocationId: null as number | null,
  notes: null as string | null,
  collectionId: null as number | null,
}));

// ── Equipment ─────────────────────────────────────────────────────────────

export const EquipmentFactory = Factory.define(() => ({
  name: faker.commerce.productName(),
  type: faker.helpers.arrayElement(['Centrifugation', 'Spectroscopie', 'PCR', 'Microscopie']),
  brand: faker.company.name(),
  model: faker.string.alphanumeric({ length: 6, casing: 'upper' }),
  serialNumber: `SN${faker.string.alphanumeric(8).toUpperCase()}`,
  status: faker.helpers.arrayElement(['OPERATIONAL', 'MAINTENANCE', 'OUT_OF_SERVICE'] as const),
  nextMaintenanceDate: null as string | null,
  locationId: null as number | null,
  notes: null as string | null,
  collectionId: null as number | null,
}));

// ── User (pour setup FK dans tests Testcontainers) ────────────────────────

export const UserFactory = Factory.define(() => ({
  email: faker.internet.email(),
  firstName: faker.person.firstName(),
  lastName: faker.person.lastName(),
}));
