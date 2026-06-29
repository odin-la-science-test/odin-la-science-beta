// MSW request handlers
// Doc: https://mswjs.io/docs/getting-started
// AgDR-0114: API handlers are created via `createOpenApiHttp<paths>()` so handler
// PATHS (+ params/query) are type-checked against the committed OpenAPI contract
// (openapi-typescript `schema.d.ts`). A removed/renamed endpoint now fails tsc
// instead of drifting silently. Response BODIES use `response.untyped(...)` for
// now — full body-typing via `response(status).json(...)` is a follow-up that
// needs the stale test fixtures reconciled to their DTOs (tracked in 0114 notes).
// Non-contract paths (i18n /locales, endpoints absent from the OpenAPI spec) use
// the raw msw `http`.
import { http as rawHttp, HttpResponse } from 'msw';
import { createOpenApiHttp } from 'openapi-msw';

import type { paths } from '@/api/generated/schema';

// i18next-http-backend fetches /locales/{lng}/common.json at app startup
// (see src/i18n.ts loadPath). In test env there's no dev server, so these
// requests would fall through to real fetch → ECONNREFUSED. Serving the
// same JSON via MSW lets useTranslation() return real strings instead of
// the key fallback, so test assertions on translated text pass.
import enCommon from '../../../public/locales/en/common.json';
import frCommon from '../../../public/locales/fr/common.json';

// Typed http for OpenAPI-contract paths (path/param/query checked against `paths`).
const http = createOpenApiHttp<paths>();

const testUser = {
  id: '1',
  email: 'test@ols.fr',
  firstName: 'Test',
  lastName: 'User',
  role: 'USER',
  avatarId: null,
  authProvider: 'LOCAL',
  emailVerified: true,
  mustChangePassword: false,
};

// ─── Test data ───

const testContacts = [
  {
    id: 1,
    firstName: 'Alice',
    lastName: 'Dupont',
    email: 'alice@example.fr',
    phone: '0601020304',
    organization: 'CNRS',
    jobTitle: 'Chercheuse',
    notes: '',
    favorite: true,
    createdAt: '2026-01-15T10:00:00Z',
    updatedAt: '2026-01-15T10:00:00Z',
  },
  {
    id: 2,
    firstName: 'Bob',
    lastName: 'Martin',
    email: 'bob@example.fr',
    phone: '0611223344',
    organization: 'INSERM',
    jobTitle: 'Technicien',
    notes: 'Note de test',
    favorite: false,
    createdAt: '2026-02-01T08:00:00Z',
    updatedAt: '2026-02-01T08:00:00Z',
  },
];

const testBacteria = [
  {
    id: 1,
    species: 'Staphylococcus aureus',
    strain: 'ATCC 25923',
    gram: 'POSITIVE',
    morpho: 'COCCI',
    catalase: true,
    oxydase: false,
    coagulase: true,
    lactose: false,
    indole: false,
    mannitol: true,
    mobilite: false,
    hemolyse: 'BETA',
    confidenceScore: 95,
    pathogenicity: 'Pathogene opportuniste',
    habitat: 'Peau, muqueuses',
    maldiProfile: null,
    mlst: 'ST8',
    genomeSize: 2.8,
    resistanceGenes: ['mecA'],
    virulenceFactors: ['PVL', 'TSST-1'],
    plasmids: [],
    snpSignature: [],
    apiCodes: [],
  },
  {
    id: 2,
    species: 'Escherichia coli',
    strain: 'K-12',
    gram: 'NEGATIVE',
    morpho: 'BACILLI',
    catalase: true,
    oxydase: false,
    coagulase: false,
    lactose: true,
    indole: true,
    mannitol: true,
    mobilite: true,
    hemolyse: 'GAMMA',
    confidenceScore: 88,
    pathogenicity: null,
    habitat: 'Intestin',
    maldiProfile: null,
    mlst: 'ST10',
    genomeSize: 4.6,
    resistanceGenes: [],
    virulenceFactors: [],
    plasmids: [],
    snpSignature: [],
    apiCodes: [],
  },
];

const testNotifications = [
  {
    id: 1,
    type: 'CONTACT_ADDED',
    title: 'Contact ajouté',
    message: 'Alice Dupont a été ajouté à vos contacts',
    actionUrl: '/lab/contacts',
    metadata: null,
    read: false,
    createdAt: '2026-04-10T14:00:00Z',
  },
  {
    id: 2,
    type: 'SYSTEM',
    title: 'Mise à jour',
    message: 'Nouvelle version disponible',
    actionUrl: null,
    metadata: null,
    read: true,
    createdAt: '2026-04-09T10:00:00Z',
  },
];

const testSessions = [
  {
    id: 'session-1',
    deviceInfo: 'Chrome on Windows',
    ipAddress: '192.168.1.1',
    current: true,
    createdAt: '2026-04-10T08:00:00Z',
    lastActiveAt: '2026-04-11T12:00:00Z',
  },
  {
    id: 'session-2',
    deviceInfo: 'Safari on iPhone',
    ipAddress: '10.0.0.1',
    current: false,
    createdAt: '2026-04-08T16:00:00Z',
    lastActiveAt: '2026-04-09T09:00:00Z',
  },
];

// Helper: untyped JSON response (path is typed by openapi-msw; body deferred).
const json = (response: { untyped: (r: Response) => Response }, data: unknown, status = 200) =>
  response.untyped(HttpResponse.json(data as Parameters<typeof HttpResponse.json>[0], { status }));

export const handlers = [
  // ─── i18next translations (HttpBackend mock — not an OpenAPI path) ───
  rawHttp.get('/locales/en/common.json', () => HttpResponse.json(enCommon)),
  rawHttp.get('/locales/fr/common.json', () => HttpResponse.json(frCommon)),

  // ─── Auth ───
  http.post('/api/v1/auth/login', async ({ request, response }) => {
    const body = (await request.json()) as { email: string; password: string };
    if (body.email === 'test@ols.fr' && body.password === 'password123') {
      return json(response, { user: testUser, expiresIn: 900000 });
    }
    return json(response, { message: 'Invalid credentials' }, 401);
  }),

  http.post('/api/v1/auth/register', async ({ request, response }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return json(response, { user: { ...testUser, ...body, id: '2' }, expiresIn: 900000 });
  }),

  http.post('/api/v1/auth/guest', ({ response }) => {
    return json(response, {
      user: {
        ...testUser,
        id: '3',
        email: 'guest_abc@ols.fr',
        role: 'GUEST',
        firstName: 'Guest',
        lastName: '',
      },
      expiresIn: 900000,
    });
  }),

  http.post('/api/v1/auth/logout', ({ response }) => response(204).empty()),

  http.post('/api/v1/auth/refresh', ({ response }) => json(response, { expiresIn: 900000 })),

  // ─── Users ───
  http.get('/api/v1/users/me', ({ response }) => json(response, testUser)),

  http.put('/api/v1/users/me/avatar', async ({ request, response }) => {
    const body = await request.json();
    return json(response, { ...testUser, avatarId: body.avatarId });
  }),

  http.put('/api/v1/users/me/password', ({ response }) => response(204).empty()),

  // Spec declares 200 with no body schema (contract gap), but the app reads the
  // preferences object → raw http to return it.
  rawHttp.get('/api/v1/users/me/preferences', () =>
    HttpResponse.json({
      preferencesJson: '{}',
      lastModified: '2026-04-10T08:00:00Z',
      version: 1,
    }),
  ),

  // ─── Sessions ───
  http.get('/api/v1/sessions', ({ response }) => json(response, testSessions)),

  http.delete('/api/v1/sessions/{sessionId}', ({ response }) => response(204).empty()),

  http.delete('/api/v1/sessions', ({ response }) => response(204).empty()),

  // ─── Contacts ───
  http.get('/api/v1/contacts', ({ response }) =>
    json(response, { data: testContacts, meta: { total: testContacts.length } }),
  ),

  http.post('/api/v1/contacts', async ({ request, response }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return json(response, { ...testContacts[0], ...body, id: 99 }, 201);
  }),

  http.get('/api/v1/contacts/search', ({ request, response }) => {
    const url = new URL(request.url);
    const query = url.searchParams.get('query')?.toLowerCase() ?? '';
    const filtered = testContacts.filter(
      (c) =>
        c.firstName.toLowerCase().includes(query) ||
        c.lastName.toLowerCase().includes(query) ||
        c.email.toLowerCase().includes(query),
    );
    return json(response, { data: filtered, meta: { total: filtered.length } });
  }),

  http.get('/api/v1/contacts/{id}', ({ params, response }) => {
    const contact = testContacts.find((c) => c.id === Number(params.id));
    if (!contact) return json(response, { message: 'Not found' }, 404);
    return json(response, contact);
  }),

  http.put('/api/v1/contacts/{id}', async ({ params, request, response }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const contact = testContacts.find((c) => c.id === Number(params.id));
    return json(response, { ...contact, ...body });
  }),

  http.delete('/api/v1/contacts/{id}', ({ response }) => response(204).empty()),

  http.patch('/api/v1/contacts/{id}/favorite', ({ params, response }) => {
    const contact = testContacts.find((c) => c.id === Number(params.id));
    return json(response, { ...contact, favorite: !contact?.favorite });
  }),

  // ─── Bacteriology ───
  http.get('/api/v1/bacteria', ({ response }) =>
    json(response, { data: testBacteria, meta: { total: testBacteria.length } }),
  ),

  http.get('/api/v1/bacteria/search', ({ request, response }) => {
    const url = new URL(request.url);
    const query = url.searchParams.get('query')?.toLowerCase() ?? '';
    const filtered = testBacteria.filter((b) => b.species.toLowerCase().includes(query));
    return json(response, { data: filtered, meta: { total: filtered.length } });
  }),

  http.get('/api/v1/bacteria/{id}', ({ params, response }) => {
    const bacterium = testBacteria.find((b) => b.id === Number(params.id));
    if (!bacterium) return json(response, { message: 'Not found' }, 404);
    return json(response, bacterium);
  }),

  // ─── Notifications ───
  http.get('/api/v1/notifications', ({ response }) =>
    json(response, {
      data: testNotifications,
      meta: {
        totalElements: testNotifications.length,
        page: 0,
        size: 10,
        totalPages: 1,
      },
      links: { self: '?page=0&size=10', next: null, prev: null },
    }),
  ),

  http.get('/api/v1/notifications/unread-count', ({ response }) =>
    json(response, { count: testNotifications.filter((n) => !n.read).length }),
  ),

  // Spec defines PUT (orval client calls PUT) — the prior PATCH mock never matched.
  http.put('/api/v1/notifications/{id}/read', ({ params, response }) => {
    const notif = testNotifications.find((n) => n.id === Number(params.id));
    return json(response, { ...notif, read: true });
  }),

  http.patch('/api/v1/notifications/read-all', ({ response }) => response(204).empty()),

  http.delete('/api/v1/notifications/{id}', ({ response }) => response(204).empty()),

  // ─── Mycology ───
  http.get('/api/v1/fungi', ({ response }) => {
    const testFungi = [
      {
        id: 1,
        species: 'Aspergillus niger',
        type: 'Moisissure',
        category: 'Saprophyte',
        description: 'Champignon filamenteux commun',
        habitat: 'Sol, matière organique',
        morphology: 'Filamenteux, conidies noires',
        aerobic: true,
        dimorphic: false,
        encapsulated: false,
        melaninProducer: true,
        reproduction: 'Asexuée',
        confidenceScore: 90,
        pathogenicity: 'Opportuniste',
        secondaryMetabolites: ['ochratoxine'],
        enzymes: ['amylase', 'lipase'],
        degradableSubstrates: [],
        hosts: [],
        toxins: null,
        allergens: null,
      },
      {
        id: 2,
        species: 'Candida albicans',
        type: 'Levure',
        category: 'Pathogene',
        description: 'Levure opportuniste',
        habitat: 'Muqueuses',
        morphology: 'Levure ovale, pseudohyphes',
        aerobic: true,
        dimorphic: true,
        encapsulated: false,
        melaninProducer: false,
        reproduction: 'Bourgeonnement',
        confidenceScore: 85,
        pathogenicity: 'Pathogene opportuniste',
        secondaryMetabolites: [],
        enzymes: ['protéase'],
        degradableSubstrates: [],
        hosts: ['Humain'],
        toxins: null,
        allergens: null,
      },
    ];
    return json(response, { data: testFungi, meta: { total: testFungi.length } });
  }),

  http.get('/api/v1/fungi/search', ({ request, response }) => {
    const url = new URL(request.url);
    const query = url.searchParams.get('query')?.toLowerCase() ?? '';
    const allFungi = [
      { id: 1, species: 'Aspergillus niger', confidenceScore: 90 },
      { id: 2, species: 'Candida albicans', confidenceScore: 85 },
    ];
    const filtered = allFungi.filter((f) => f.species.toLowerCase().includes(query));
    return json(response, { data: filtered, meta: { total: filtered.length } });
  }),

  http.get('/api/v1/fungi/{id}', ({ params, response }) =>
    json(response, {
      id: Number(params.id),
      species: 'Aspergillus niger',
      confidenceScore: 90,
    }),
  ),

  // ─── Notes ───
  http.get('/api/v1/notes', ({ response }) => {
    const testNotes = [
      {
        id: 1,
        title: 'Protocole extraction ADN',
        content: '<p>Etape 1: Lyse cellulaire</p>',
        color: 'DEFAULT',
        pinned: true,
        tags: ['protocole', 'ADN'],
        imageUrl: null,
        createdAt: '2026-03-15T10:00:00Z',
        updatedAt: '2026-03-15T10:00:00Z',
        ownerName: 'Test User',
      },
      {
        id: 2,
        title: 'Notes de cours mycologie',
        content: '<p>Classification des champignons</p>',
        color: 'BLUE',
        pinned: false,
        tags: ['cours', 'mycologie'],
        imageUrl: null,
        createdAt: '2026-03-20T14:00:00Z',
        updatedAt: '2026-03-20T14:00:00Z',
        ownerName: 'Test User',
      },
    ];
    return json(response, { data: testNotes, meta: { total: testNotes.length } });
  }),

  http.post('/api/v1/notes', async ({ request, response }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return json(
      response,
      {
        id: 99,
        ...body,
        color: body.color ?? 'DEFAULT',
        pinned: body.pinned ?? false,
        tags: body.tags ?? [],
        imageUrl: null,
        createdAt: '2026-04-11T12:00:00Z',
        updatedAt: '2026-04-11T12:00:00Z',
        ownerName: 'Test User',
      },
      201,
    );
  }),

  http.get('/api/v1/notes/search', ({ response }) =>
    json(response, { data: [], meta: { total: 0 } }),
  ),

  http.delete('/api/v1/notes/{id}', ({ response }) => response(204).empty()),

  // ─── QuickShare ───
  http.get('/api/v1/quickshare', ({ response }) => {
    const testShares = [
      {
        id: 1,
        shareCode: 'ABC123',
        title: 'Code snippet',
        type: 'TEXT',
        textContent: 'console.log("hello")',
        files: [],
        downloadCount: 3,
        maxDownloads: null,
        expiresAt: null,
        createdAt: '2026-04-10T09:00:00Z',
        ownerName: 'Test User',
        recipientEmail: null,
        expired: false,
        downloadLimitReached: false,
        shareUrl: '/quickshare/d/ABC123',
      },
    ];
    return json(response, { data: testShares, meta: { total: testShares.length } });
  }),

  http.post('/api/v1/quickshare/text', async ({ request, response }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return json(
      response,
      {
        id: 99,
        shareCode: 'NEW456',
        type: 'TEXT',
        ...body,
        files: [],
        downloadCount: 0,
        createdAt: '2026-04-11T12:00:00Z',
        ownerName: 'Test User',
        expired: false,
        downloadLimitReached: false,
        shareUrl: '/quickshare/d/NEW456',
      },
      201,
    );
  }),

  http.get('/api/v1/quickshare/search', ({ response }) =>
    json(response, { data: [], meta: { total: 0 } }),
  ),

  http.delete('/api/v1/quickshare/{id}', ({ response }) => response(204).empty()),

  // ─── Modules (catalog) ───
  http.get('/api/v1/modules/accessible', ({ response }) => json(response, [])),

  http.get('/api/v1/modules', ({ response }) => json(response, { data: [], meta: { total: 0 } })),

  // ─── Labels ───
  http.get('/api/v1/labels/{module}/{category}', ({ response }) =>
    json(response, { data: [], meta: { total: 0 } }),
  ),

  // ─── Favorites (not in OpenAPI spec → raw http) ───
  rawHttp.get('/api/v1/favorites', () => HttpResponse.json({ data: [], meta: { total: 0 } })),

  rawHttp.get('/api/v1/favorites/:entityType', () =>
    HttpResponse.json({ data: [], meta: { total: 0 } }),
  ),

  // ─── Collections ───
  http.get('/api/v1/collections', ({ response }) =>
    json(response, { data: [], meta: { total: 0 } }),
  ),

  http.get('/api/v1/collections/default', ({ response }) =>
    json(response, {
      id: 1,
      name: 'Défaut',
      moduleId: 'contacts',
      visibility: 'PRIVATE',
      editPolicy: 'OWNER',
      forkable: false,
    }),
  ),

  // ─── Support (not in OpenAPI spec → raw http) ───
  rawHttp.get('/api/v1/support/tickets', () => HttpResponse.json({ data: [], meta: { total: 0 } })),

  // ─── Organization ───
  http.get('/api/v1/organizations', ({ response }) =>
    json(response, { data: [], meta: { total: 0 } }),
  ),

  // ─── Progress ───
  http.get('/api/v1/progress', ({ response }) => json(response, { id: 1, level: 1, xp: 0 })),
];
