# OLS Modules

## Existing modules

> **Status legend**: `frontend+backend` = implemented on both sides | `backend-only` = implemented on the backend side, no frontend page yet | `planned` = not yet implemented

| Module               | Backend (`modules/`) | Frontend (`features/`) | Platform | Status           | Description                                                                          |
| -------------------- | -------------------- | ---------------------- | -------- | ---------------- | ------------------------------------------------------------------------------------ |
| bacteriology         | `bacteriology/`      | `bacteriology/`        | Atlas    | frontend+backend | Identification and catalog of bacteria                                               |
| mycology             | `mycology/`          | `mycology/`            | Atlas    | frontend+backend | Identification and catalog of fungi                                                  |
| phylogenie           | `phylogeny/`         | `phylogeny/`           | Atlas    | frontend+backend | Creation of phylogenetic trees                                                       |
| contacts             | `contact/`           | `contacts/`            | Lab      | frontend+backend | Personal contact management                                                          |
| notes                | `note/`              | `notes/`               | Lab      | frontend+backend | Note taking                                                                          |
| quickshare           | `quickshare/`        | `quickshare/`          | Lab      | frontend+backend | Quick file sharing                                                                   |
| annotations          | `annotation/`        | `annotations/`         | Lab      | frontend+backend | Annotations on entities                                                              |
| collections          | `collection/`        | `collections/`         | Lab      | frontend+backend | Cross-cutting study collections                                                      |
| signets              | `signet/`            | `signets/`             | Lab      | frontend+backend | Cross-module bookmarks                                                               |
| notifications        | `notification/`      | `notifications/`       | Lab      | frontend+backend | Real-time notifications                                                              |
| organization         | `organization/`      | `organization/`        | Lab      | frontend+backend | Organization and member management                                                   |
| support              | `support/`           | `support/`             | Lab      | frontend+backend | Support tickets                                                                      |
| calendar             | `calendar/`          | `calendar/`            | Lab      | frontend+backend | Personal calendar and scheduling                                                     |
| emplacements         | `storage-location/`  | `storage/`             | Lab      | frontend+backend | Physical lab mapping                                                                 |
| fournisseurs         | `supplier/`          | `suppliers/`           | Lab      | frontend+backend | Lab suppliers                                                                        |
| inventaire           | `inventory/`         | `inventory/`           | Lab      | frontend+backend | Reagent/consumable stocks                                                            |
| equipement           | `equipment/`         | `equipment/`           | Lab      | frontend+backend | Laboratory equipment                                                                 |
| gestion-projets      | `project/`           | `projects/`            | Lab      | frontend+backend | Project tracking                                                                     |
| reservation          | `reservation/`       | `reservation/`         | Lab      | frontend+backend | Room and equipment booking                                                           |
| meeting              | `meeting/`           | `meeting/`             | Lab      | frontend+backend | Meeting management                                                                   |
| gestion-budget       | `budget/`            | `budget/`              | Lab      | frontend+backend | Lab budget                                                                           |
| suivi-culture-cell   | `cell-culture/`      | `cell-culture/`        | Lab      | frontend+backend | Cell culture tracking                                                                |
| cahier-de-labo       | `notebook/`          | `notebook/`            | Lab      | frontend+backend | Electronic lab notebook (ELN)                                                        |
| references           | `reference/`         | `references/`          | Lab      | frontend+backend | Bibliographic reference management                                                   |
| gestion-de-plaques   | `microplate/`        | `microplate/`          | Lab      | frontend+backend | Microplate management                                                                |
| calcul-de-tampon     | `buffer-calc/`       | `buffer-calc/`         | Lab      | frontend+backend | Buffer calculator                                                                    |
| biotools             | —                    | `biotools/`            | Lab      | frontend+backend | Calculators (stateless frontend-only module)                                         |
| validation           | `validation/`        | `validation/`          | Lab      | frontend+backend | Validation/approval                                                                  |
| alertes-oos          | `oos-alert/`         | `oos-alert/`           | Lab      | frontend+backend | Out-of-specification (OOS) management                                                |
| gestion-sop          | `sop/`               | `sop/`                 | Lab      | frontend+backend | SOP/MOD management                                                                   |
| archive              | `archive/`           | `archive/`             | Lab      | frontend+backend | Archiving linked to all modules                                                      |
| stockage-cloud       | `file-storage/`      | `file-storage/`        | Lab      | frontend+backend | File storage and management                                                          |
| cellules-de-comptage | `cell-count/`        | `cell-count/`          | Lab      | frontend+backend | Cell counting                                                                        |
| biblio-watch         | `biblio-watch/`      | `biblio-watch/`        | Lab      | frontend+backend | Federated search + scientific monitoring                                             |
| mail                 | `mail/`              | `mail/`                | Lab      | frontend+backend | Internal Gmail-style messaging (threads, attachments)                                |
| favorites            | `favorites/`         | —                      | —        | backend-only     | Favorites (frontend to implement)                                                    |
| history              | `history/`           | —                      | —        | backend-only     | Action history (audit trail)                                                         |
| labels               | `label/`             | —                      | —        | backend-only     | System + user labels per module/category (GET/POST/DELETE /labels/:module/:category) |
| module-access        | `module-access/`     | —                      | —        | backend-only     | Module access management                                                             |
| presence             | `presence/`          | —                      | —        | backend-only     | User online presence                                                                 |
| progress             | `progress/`          | —                      | —        | backend-only     | Pedagogical progress                                                                 |
| messaging            | `messaging/`         | `chat/`                | Lab      | frontend+backend | Integrated instant messaging                                                         |
| video-call           | `video-call/`        | `video-call/`          | Lab      | frontend+backend | Real-time WebRTC video calls (up to ~4 participants, mesh topology)                  |
| inspection           | `inspection/`        | `inspection/`          | Lab      | frontend+backend | Cross-cutting inspection-readiness score + audit-review + sealed evidence export     |

## Collection sharing (cross-cutting)

Collections are the **org-owned shareable containers** for lab records (AgDR-LOCAL-0023, applies AgDR-0213). The model, end to end:

- **Ownership**: a collection belongs to the **organization** (`organizationId`, surviving the creator's departure — same pattern as the org-owned records of AgDR-LOCAL-0038); the creator is kept as attribution (`createdById`). A solo user's personal lab (auto-created at signup) plays the org role.
- **Visibility tiers** (`CollectionVisibility`): `PRIVATE` (creator + explicitly-added members), `TEAM` (the whole owning lab — UI label "Team"/"Mon labo"), `PUBLIC` (opt-in read-only publishing through the quickshare share-link path — **never** an implicit cross-lab read on the instance).
- **Roles & edit policy**: members are `VIEWER` or `EDITOR` (`CollectionMembership`); writes are gated by `CollectionEditPolicy` (`OWNER_ONLY` / `COLLABORATORS` / `TEAM`). Sharing settings and membership are creator-only.
- **Record inheritance**: a record carrying a `collectionId` **inherits the collection's access** — module endpoints (list/search/findById/update/delete) consult the shared `CollectionAccessResolver` (`apps/api/src/common/collection/`), so a collection VIEWER sees the records filed into it and an EDITOR can modify them, across all 15 collection-carrying modules. Filing a record into a collection requires edit access on that collection.
- **Duplicate (fork)**: opt-in per collection (`forkable`), copy-with-lineage (`forkedFromId`); user-facing label is always "Duplicate"/"Dupliquer" ("Copie de <name>"), never the VCS jargon.

## Inspection & evidence (cross-cutting)

The `inspection` surface (AgDR-LOCAL-0040, #478) is a **read/export projection over the immutable, hash-chained AuditLog** (AgDR-0136), scoped to the owning lab (`organizationId`, AgDR-LOCAL-0038). It is `kind:'cross-cutting'` and joins via the utility front-door (AgDR-LOCAL-0036), never the product hub; it owns no write-model and is never tier-gated. Its faces:

- **Inspection-readiness score** (`GET /inspection/readiness`) — an always-on 0–100 heuristic + per-axis breakdown computed from existing signals (hash-chain integrity, notebook counter-signature coverage, SOP currency, …). Each axis maps to accreditation clause clusters; see [conformite/inspection-evidence.md](../conformite/inspection-evidence.md). Unmeasured axes are reported `not_measured` and excluded from the mean — the score **never** goes green below full coverage (over-claim trip-wire).
- **Audit-review** (`GET /inspection/audit-review`) — an org-scoped, server-paged projection of the audit trail, filterable by actor type (human / AI / system / user / guest), action, target and date range. The hash-chain columns are **not** projected into this browse view.
- **Sealed evidence export** (`POST /inspection/export`, itself audited) — a downloadable, **hash-chain-verifiable** JSON bundle (21 CFR §11.10(b) copies suitable for inspection): the canonical rows **with** their per-row chain hashes, the readiness snapshot, the live full-chain verify status, and a self-describing manifest (the offline rowHash recipe). The manifest disclaimer states the bundle is verifiable but **not yet cryptographically signed**; the signed Merkle root + standalone verifier remain the follow-up (paved kernel AgDR-0236 + a signing key).
- **PDF rendering** (`POST /inspection/export/pdf`, itself audited) — a human-readable PDF of the same bundle (non-cryptographic; the JSON stays authoritative).
- **C2PA Content Credential** (`POST /inspection/export/c2pa`, itself audited — AgDR-LOCAL-0040 decision-point #2, #487) — the bundle emitted as a **signed SVG** carrying an embedded C2PA / ISO 22144 manifest: lab-as-origin (`claim_generator`) + EU AI Act Art. 50(2) AI-output disclosure, hard-binding back to the AgDR-0136 chain head. SVG carrier because c2pa-rs 0.49 cannot embed into PDF; signed with the lab's ES256 cert (AgDR-0105) or the built-in test cert (`signerTrust=development`). A **complementary interoperability skin**, never the source of truth — the durable root stays the AgDR-0136 signed chain. The native `c2pa-node` is compiled from Rust source on the alpine/musl image (no musl prebuilt).

This is evidence-**assist**, NOT a certification — see the disclaimer in [conformite/inspection-evidence.md](../conformite/inspection-evidence.md).

## Planned modules

All modules listed above are implemented. The enrichment backlog (new features on existing modules) is managed in [explanation/roadmap-modules.md](../explanation/roadmap-modules.md).

## Inter-module schema

Contracts between modules: main entities, emitted/consumed events, exposed SPI. This schema is the reference BEFORE coding — any inter-module communication must be planned here.

### Existing communication

```
quickshare   --ShareCreatedEvent-->     notifications (notif), contacts (auto-create contact)
support      --TicketRepliedEvent-->    notifications
support      --TicketStatusChangedEvent--> notifications
auth         --NewLoginEvent-->         notifications
organization --MemberAddedEvent-->      notifications
organization --MemberRemovedEvent-->    notifications
organization --MemberRoleChangedEvent--> notifications
catalog      --ModuleAccessGrantedEvent--> notifications
* (all)      --CrudActionEvent-->       history (audit trail)
```

Existing SPIs:

- `UserQuerySPI`: findByEmail, findById, search, existsByEmail, getCurrentUser
- `OrganizationQuerySPI`: getOrganizationIdsForUser, isUserMemberOf, getUserRoleInOrg, isSupervisorOf
- `UserDataSPI`: exportUserData, deleteUserData (GDPR)
- `FileStoragePort`: store/load/loadStream/remove/removeMany/exists/presignedUrl (backend-neutral physical seam over an S3 backend via `S3StorageAdapter`). DB-entity tracking + validation/keygen/delivery are per-module + shared helpers, not on the port. Consumed by: file-storage, note, quickshare, mail, messaging.

### Cross-module entity vocabulary — the `entityType` morph map

Published Language (per [AgDR-LOCAL-0012](../agdr/local/AgDR-LOCAL-0012-inter-module-spi-contract.md)) for the cross-module user-metadata layer (annotations, signets, favorites), governed by [AgDR-LOCAL-0008](../agdr/local/AgDR-LOCAL-0008-cross-module-user-metadata-layer.md).

The polymorphic `(entityType, entityId)` reference uses a single canonical `entityType` vocabulary — a **morph map** in the Laravel/Rails sense:

- **Form:** lowercase-kebab slug identifying the **target entity** (not its module). A single-entity module defaults its slug to `moduleKey`; modules exposing several entity types (e.g. drill-down children) declare an explicit slug per entity. Examples: `bacterium`, `fungus`, `inventory-item`, `sop-procedure`, `storage-location`, `reference`, `supplier`, `note`, `contact`, `notebook-entry`.
- **Source of truth:** the slug set is **generated** from the `ModuleDefinition` declarations (the morph map, sibling to the backend `ALL_MODULE_KEYS` catalogue) — never hand-maintained here, so this table cannot drift. Adding a module needs zero metadata-side change.
- **Validation:** annotations, signets and favorites validate `entityType` identically — membership in the generated morph map (positive/allow-list validation, OWASP ASVS 5.1.3). No standalone per-module enum; no free-string acceptance.

> The PascalCase Prisma-model-name form is explicitly **not** used (Laravel morph-map guidance: decouple the stored discriminator from internal class names so it survives renames).

### New modules — entities and contracts

#### emplacements

```
Entities:
  StorageLocation      — id, name, code, type (DB label), parentLocation (self-ref),
                         temperature, description, owner (User)

Pattern: simple collection (createCollectionPage) — displays the hierarchy

Consumes: nothing (foundation module)
Emitted events: none

Exposed SPI:
  StorageQuerySPI
    - findById(id: number): Promise<StorageLocationDTO>
    - getLocationsForUser(userEmail: string): Promise<StorageLocationDTO[]>
    - searchLocations(query: string, userEmail: string): Promise<StorageLocationDTO[]>

Note: each location has an auto-generated `code` (R-1, FRZ-1, DRW-2) based on the type.
The fullPath uses codes (R-1 > FRZ-1 > DRW-1), the fullPathNames uses names
(Room 101 > Freezer A > Drawer 1). Display convention: code in tables, name in detail.
```

#### fournisseurs

```
Entities:
  Supplier             — id, name, siret, website, address, phone, email,
                         paymentTerms, deliveryDelay, notes, owner (User)
  SupplierContact      — id, supplier (Supplier), name, email,
                         phone, role (commercial/support/billing)

Pattern: simple collection (createCollectionPage), SupplierContact read-only list in the detail panel

Consumes: nothing (foundation module)
Emitted events: none

Exposed SPI:
  SupplierQuerySPI
    - findById(id: number): Promise<SupplierDTO>
    - searchSuppliers(query: string, userEmail: string): Promise<SupplierDTO[]>
    - getSuppliersForUser(userEmail: string): Promise<SupplierDTO[]>
```

#### inventaire

```
Entities:
  InventoryItem        — id, name, type (DB label), quantity, unit (DB label),
                         minQuantity, lotNumber, supplier (denormalized name String, not an SPI reference),
                         expirationDate, storageLocationId (→StorageLocation via StorageQuerySPI),
                         notes, owner (User)

Pattern: simple collection (createCollectionPage)

Consumes:
  StorageQuerySPI      — to select the storage location

Emitted events:
  StockLowEvent(itemId, itemName, currentQty, threshold, ownerEmail)         → notifications
  ItemExpiredEvent(itemId, itemName, expirationDate, ownerEmail)              → notifications

Exposed SPI:
  InventoryQuerySPI
    - findItemById(id: number): Promise<InventoryItemDTO>
    - searchItems(query: string, userEmail: string): Promise<InventoryItemDTO[]>
```

#### equipement

```
Entities:
  Equipment            — id, name, type, brand (DB label), model, serialNumber,
                         status (OPERATIONAL/MAINTENANCE/OUT_OF_SERVICE — Prisma enum),
                         nextMaintenanceDate, locationId (→StorageLocation via StorageQuerySPI),
                         notes, owner (User)

Pattern: simple collection (createCollectionPage)

Consumes:
  StorageQuerySPI      — to select the location

Emitted events:
  EquipmentMaintenanceDueEvent(equipmentId, name, dueDate, ownerEmail)       → notifications, calendar

Exposed SPI:
  EquipmentQuerySPI
    - findById(id: number): Promise<EquipmentDTO>
    - findAvailableEquipment(query: string): Promise<EquipmentDTO[]>
```

#### calendar (formerly planning — delivered and fixed)

```
Entities:
  CalendarEvent        — id, title, description, startAt (Date/ISO 8601), endAt (Date/ISO 8601),
                         allDay, location, color (enum), recurrence (enum),
                         deletedAt, owner (User)

Pattern: CRUD owned

Consumes: nothing (foundation module)
Emitted events: none

Exposed SPI:
  CalendarCommandSPI (implemented by CalendarEventService)
    - createEvent(title: string, description: string, startAt: Date, endAt: Date, userEmail: string, sourceModule: string): Promise<number>
    - cancelEvent(eventId: number): Promise<void>
  CalendarQuerySPI (implemented by CalendarEventService)
    - getEventsForUser(email: string, start: Date, end: Date): Promise<CalendarEventSummary[]>

UserDataSPI: CalendarUserDataService (GDPR export/delete)
```

#### suivi-culture-cell

```
Entities:
  CellCulture          — id, name, species, strain, status (ACTIVE/ARCHIVED/CONTAMINATED),
                         passageNumber, origin, owner (User), organization
  Passage              — id, culture (CellCulture), passageNumber, date, medium (→InventoryItem via SPI),
                         splitRatio, notes, performedBy (User)
  CultureMedium        — id, name, composition, preparationProtocol, volume, preparedBy (User),
                         preparedAt, expirationDate
  CryoSample           — id, culture (CellCulture), location (→StorageLocation via SPI), frozenAt,
                         frozenBy (User), cellCount, viability, notes

Consumes:
  InventoryQuerySPI      — for media, stocks
  CalendarCommandSPI     — to create passage reminders

Emitted events:
  PassageCreatedEvent(cultureId, cultureName, nextPassageDate, ownerEmail)   → calendar (auto reminder)
  MediumCreatedEvent(mediumName, volume, ownerEmail)                         → inventaire (stock addition)
  CultureContaminatedEvent(cultureId, cultureName, ownerEmail)               → notifications (alert)

Exposed SPI:
  CellCultureQuerySPI
    - findActiveCultures(ownerEmail: string): Promise<CellCulture[]>
    - getCulture(id: number): Promise<CellCulture>
```

#### gestion-de-plaques

```
Entities:
  MicroPlate           — id, name, format (6/12/24/48/96/384), owner (User), createdAt
  Well                 — id, plate (MicroPlate), row, column, sampleType, sampleId,
                         content, concentration, volume, notes

Consumes:
  InventoryQuerySPI      — for samples/reagents in the wells
  CellCultureQuerySPI    — to link a well to a culture

Emitted events:
  PlateCompletedEvent(plateId, plateName, ownerEmail)                        → notifications
```

#### gestion-projets

```
Entities:
  Project              — id, name, description, status (DRAFT/ACTIVE/COMPLETED/ARCHIVED),
                         startDate, endDate, owner (User), organization
  ProjectMember        — id, project (Project), user (User), role (LEAD/CONTRIBUTOR/OBSERVER)
  Milestone            — id, project (Project), name, dueDate, status, description
  Experiment           — id, project (Project), milestone (opt), name, protocol, status,
                         assignee (User), startDate, endDate, notes

Consumes:
  CalendarCommandSPI     — to sync milestones with the calendar
  UserQuerySPI           — to add members
  OrganizationQuerySPI   — to check permissions

Emitted events:
  MilestoneReachedEvent(projectId, projectName, milestoneName, ownerEmail)   → notifications
  ExperimentCompletedEvent(experimentId, experimentName, ownerEmail)          → notifications

Exposed SPI:
  ProjectQuerySPI
    - getProjectsForUser(email: string): Promise<Project[]>
    - getProject(id: number): Promise<Project>
```

#### cahier-de-labo

```
Entities:
  Notebook             — id, name, owner (User), createdAt
  NotebookEntry        — id, notebook (Notebook), title, content (rich text/blocks),
                         entryDate, tags, attachments

Consumes: nothing (standalone module)

Emitted events:
  EntryCreatedEvent(notebookId, entryTitle, ownerEmail)                      → notifications (opt)

Exposed SPI:
  NotebookQuerySPI
    - getEntriesForUser(email: string): Promise<NotebookEntry[]>  (for archive)
```

#### biotools

```
Entities: none (pure calculators, no persistence)

Sections: dilution, concentration, molecular-weight, serial-dilution, ph-buffer, optical-density, image-analysis

Consumes: nothing
Emitted events: none
Exposed SPI: none

Note: frontend-only module + stateless endpoints (calculations). No Prisma entity, no events.
      The image-analysis section uses the shared ImageViewer component (Canvas API, client-side).
```

#### calcul-de-tampon

```
Entities: none (pure calculator)

Consumes:
  InventoryQuerySPI      — to list available solutions and their concentrations

Emitted events: none
Exposed SPI: none

Note: hybrid module — frontend for the calculation UI, backend just a stateless endpoint
       + SPI query to inventory for available solutions.
```

#### cellules-de-comptage

```
Entities:
  CellCount            — id, date, sampleId, owner (User), totalWbc, differential (JSON),
                         anomalies (JSON), erythrocytes, platelets, concentration, notes

Consumes: nothing (standalone module, manual input)

Emitted events:
  AbnormalCountEvent(countId, anomalyType, ownerEmail)                       → notifications (alert)

Exposed SPI: none
```

#### validation

```
Entities:
  QualityValidation    — id, sourceModule, entityId, status (PENDING/APPROVED/REJECTED),
                         submittedBy (User), validatedBy (User), validatedAt, comments

Pattern: simple collection (createCollectionPage)

Consumes:
  UserQuerySPI           — for validators
  OrganizationQuerySPI   — for approval permissions

Emitted events:
  ValidationRequestedEvent(sourceModule, entityId, submitterEmail)            → notifications
  ValidationCompletedEvent(sourceModule, entityId, status, validatorEmail)    → notifications

Exposed SPI:
  QualityValidationSPI
    - requestValidation(sourceModule: string, entityId: number, submitterEmail: string): Promise<number>
    - getValidationStatus(sourceModule: string, entityId: number): Promise<ValidationStatus>
```

#### alertes-oos

```
Entities:
  OutOfSpecAlert       — id, sourceModule, entityId, parameter, expectedMin, expectedMax,
                         actualValue, status (OPEN/INVESTIGATED/RESOLVED), detectedAt

Pattern: simple collection (createCollectionPage)

Emitted events:
  OutOfSpecDetectedEvent(sourceModule, parameter, actualValue, ownerEmail)    → notifications
```

#### gestion-sop

```
Entities:
  StandardProcedure    — id, title, version, content (rich text), category, approvedBy (User),
                         approvedAt, status (DRAFT/ACTIVE/ARCHIVED), organization

Pattern: simple collection (createCollectionPage)

Consumes:
  UserQuerySPI           — for approvers
  OrganizationQuerySPI   — for permissions
```

#### gestion-budget

```
Entities:
  Budget               — id, name, totalAmount, period (year/quarter), organization
  BudgetExpense        — id, budget (Budget), amount, category (CONSUMABLE/EQUIPMENT/SERVICE/
                         TRAVEL/PUBLICATION/PERSONNEL/OTHER), description, date,
                         linkedItemId (opt → InventoryItem), createdBy (User)

Consumes:
  InventoryQuerySPI      — to link an expense to an item
  OrganizationQuerySPI   — for budget permissions per org

Emitted events:
  BudgetThresholdEvent(budgetId, budgetName, percentUsed, ownerEmail)        → notifications

Exposed SPI: none
```

#### reservation

```
Entities:
  Reservation          — id, resource (→Equipment via EquipmentQuerySPI), user (User), startDate, endDate,
                         status (PENDING/CONFIRMED/CANCELLED), notes

Consumes:
  EquipmentQuerySPI      — for the list of bookable equipment
  CalendarCommandSPI     — to block the slot in the calendar

Emitted events:
  ReservationCreatedEvent(equipmentName, startDate, ownerEmail)              → notifications
  ReservationCancelledEvent(equipmentName, startDate, ownerEmail)            → notifications
```

#### meeting

```
Entities:
  Meeting              — id, title, description, date, duration, location, organizer (User),
                         participants (User[]), status

Consumes:
  CalendarCommandSPI     — to sync with the calendar
  UserQuerySPI           — for participants

Emitted events:
  MeetingScheduledEvent(meetingId, title, date, participantEmails)            → notifications, calendar
```

#### phylogenie

```
Entities:
  PhyloTree            — id, name, method (NJ/UPGMA/ML), owner (User), createdAt
  PhyloNode            — id, tree (PhyloTree), label, parentNode (self-ref), branchLength,
                         linkedSpeciesModule, linkedSpeciesId (opt → bacterio/myco)

Consumes: nothing (links to bacterio/myco are simple ID references, not SPI)

Emitted events: none
Exposed SPI: none
```

#### references

```
Entities:
  Reference            — id, title, authors, journal, year, doi, abstract, type (ARTICLE/BOOK/
                         THESIS/CONFERENCE/OTHER), tags, pdfUrl, owner (User)
  ReferenceCollection  — id, name, owner (User)
  ReferenceCollectionItem — id, collection, reference

Consumes: nothing
Emitted events: none
Exposed SPI:
  ReferenceQuerySPI
    - findByDoi(doi: string): Promise<Reference>  (for cahier-de-labo which might cite)
```

#### archive

```
Entities:
  ArchiveEntry         — id, sourceModule, entityId, entityType, entitySnapshot (JSON TEXT),
                         tags (comma-separated), notes, archivedAt, owner (User),
                         createdAt, updatedAt (no deletedAt — hard delete only)

Consumes: nothing (MVP — manual entry, modules will later call the archive)
Emitted events: none
Exposed SPI: none
```

#### signets

```
Entities:
  Signet           — id, name, description, owner (User), createdAt, updatedAt
  SignetItem       — id, signet (Signet), moduleId (string), entityId (number),
                     notes, addedAt

Pattern: simple collection (createCollectionPage)

Consumes: nothing (foundation module — moduleId + entityId are opaque references)
Emitted events: none

Exposed SPI:
  SignetQuerySPI (implemented by SignetService)
    - getSignetsForUser(email: string): Promise<Signet[]>
    - addItem(signetId: number, moduleId: string, entityId: number, notes: string, email: string): Promise<SignetItem>

Note: SignetItems point to any module by (moduleId, entityId).
      ModuleLink on the frontend resolves navigation to the target entity.
```

#### mail

```
Entities:
  InternalMailThread      — id, subject, createdAt, updatedAt
  InternalMail            — id, threadId, senderId, body, replyToId (self-ref),
                            senderDeletedAt, createdAt
  InternalMailRecipient   — id, mailId, recipientId, readAt, deletedAt
  InternalMailAttachment  — id, mailId, originalFilename, storedFilename,
                            mimeType, size, createdAt

API:
  POST   /mail                            — new thread (multipart: subject, body, recipientIds[], files[])
  POST   /mail/threads/:id/reply          — reply (multipart: body, files[])
  GET    /mail/inbox                      — threads where I am a recipient (paginated)
  GET    /mail/sent                       — threads where I sent (paginated)
  GET    /mail/unread-count
  GET    /mail/threads/:id                — thread detail + mark as read
  DELETE /mail/threads/:id                — soft delete (inbox + sent for me)
  GET    /mail/:mailId/attachments/:attId — download attachment

Consumes:
  UserQuerySPI             — to verify existence of recipients
  FileStoragePort          — attachment storage (bucket: ols-mail)

Emitted events:
  INTERNAL_MAIL_RECEIVED → notifications (notification.type = 'INTERNAL_MAIL_RECEIVED')
```

#### messaging

```
Frontend: features/chat/ (moduleKey: 'messaging', platform: 'lab').
Backend:  modules/messaging/ (WebSocket gateway + service).

Interactions:
  - Consumes UserQuerySPI
  - Emits MessageReceivedEvent → notifications
```

#### video-call

```
Frontend: features/video-call/ (moduleKey: 'video-call', platform: 'lab').
Backend:  modules/video-call/ (WebSocket gateway /video-call — pure signaling, no DB).

WebRTC signaling (mesh topology, max ~4 participants):
  Namespace: /video-call
  Auth:      JWT cookie (same middleware as messaging)

  Client → server events:
    call:start       { conversationId, participantUserIds? }   — create/open a room
    call:join        { roomId }                                — join an existing room
    call:reject      { roomId }                               — reject the call
    call:leave                                                 — leave the room
    call:offer       { to: socketId, sdp }                    — forward SDP offer
    call:answer      { to: socketId, sdp }                    — forward SDP answer
    call:ice         { to: socketId, candidate }              — forward ICE candidate
    call:mute        { muted }                                — broadcast local audio mute state

  Server → client events:
    call:incoming       { roomId, conversationId, callerId, callerName }
    call:existing-peers { peers: [{ peerId, userId }] }       — sent to the new participant
    call:peer-joined    { roomId, peerId, userId }             — sent to existing participants
    call:peer-left      { peerId }
    call:offer          { from: socketId, userId, sdp }
    call:answer         { from: socketId, sdp }
    call:ice            { from: socketId, candidate }
    call:mute           { peerId, audioMuted }                — a peer toggled its audio mute
    call:rejected       { userId }
    call:error          { message }

STUN: stun:stun.l.google.com:19302 (no TURN — MVP)

Consumes: nothing (no SPI, rooms are ephemeral in memory)
Emitted events: none (no notifications integration in MVP)
```

#### stockage-cloud (filestorage)

```
Entities:
  StoredFile          — id, name, originalFilename, storedFilename, path, size,
                        mimeType, description, owner (User),
                        createdAt, updatedAt, deletedAt (soft delete)

Consumes: nothing
Emitted events: none

Exposed SPI:
  FileStoragePort (common/storage; bound to S3StorageAdapter @Global)
    Backend-neutral physical object-storage seam (per-bucket):
    - store(bucket, key, data, contentType?): Promise<void>
    - load(bucket, key): Promise<Buffer>           // buffered
    - loadStream(bucket, key): Promise<Readable>    // streaming (preferred for delivery)
    - remove(bucket, key) / removeMany(bucket, keys): Promise<void>
    - exists(bucket, key): Promise<boolean>
    - presignedUrl(bucket, key, expirySecs?): Promise<string>
    Shared pure helpers (same module, not methods on the port):
    - generateObjectKey / sanitizeObjectKey  (object-key.ts)
    - validateFile / validateFiles + per-feature policies  (file-validation.ts, file-policies.ts)
    - sendFile / buildContentDisposition  (file-delivery.ts; RFC 5987 + CRLF-safe)
    Bucket names: the StorageBucket registry (bucket.ts).

Consumed by: file-storage, note, quickshare, mail, messaging — each injects the
port; DB-entity tracking stays in the module's own service.

Note: a Nextcloud backend = a new adapter bound to FileStoragePort instead of
      S3StorageAdapter; consumers do not change (AgDR-LOCAL-0018).
```

### Existing modules impacted by the new ones

| Existing module         | Required update                                                                                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| notifications           | Add NotificationType for each new module (StockLow, ItemExpired, MaintenanceDue, PassageCreated, CultureContaminated, MilestoneReached, ValidationRequested, etc.) + listeners |
| contacts                | No impact                                                                                                                                                                      |
| notes                   | Optional image per note (imageUrl, upload/download/delete via /api/notes/{id}/image). Uses the shared ImageViewer component for viewing                                        |
| annotations             | Potentially add the new entityType (inventory-item, cell-culture, project, etc.)                                                                                               |
| collections             | Potentially add the new moduleId (inventaire, suivi-culture-cell, etc.)                                                                                                        |
| organization            | OrganizationQuerySPI already exposed — new modules use it as-is                                                                                                                |
| bacteriology / mycology | No direct impact. phylogenie references them by ID without SPI                                                                                                                 |

## LIMS coverage

The LIMS is not a single module but a set of features covered by the modules above:

| LIMS feature                                                                  | Covered by                                         |
| ----------------------------------------------------------------------------- | -------------------------------------------------- |
| Sample management (registration, traceability, storage, aliquoting, barcodes) | inventaire, suivi-culture-cell, gestion-de-plaques |
| Workflow (processes, assignment, calendar, tracking)                          | gestion-projets, calendar                          |
| Data & analyses (result entry, calculations, ELN)                             | cahier-de-labo, biotools, calcul-de-tampon         |
| Quality control (validation, OOS, audit trail, SOPs)                          | validation, alertes-oos, gestion-sop               |
| Resources & environment (stocks, maintenance, qualifications)                 | inventaire, equipement                             |
| Reporting (CoA, KPIs, PDF/Excel export)                                       | Cross-cutting (export in each module)              |
| Admin & security (roles, encryption, SSO)                                     | Core OLS (auth, organization, security)            |

## Assignment

| Module     | Dev                                                 |
| ---------- | --------------------------------------------------- |
| messaging  | External dev (delivered)                            |
| calendar   | External dev (delivered, fixed by Gabriel / Claude) |
| All others | Gabriel / Claude                                    |

## Recommended implementation order

> All modules below are implemented. The order below is kept for historical reference.

```
[DONE] Layer 0 (foundations)  : emplacements, fournisseurs, inventaire, equipement, cahier-de-labo
[DONE] Layer 1 (business)     : suivi-culture-cell, gestion-de-plaques, gestion-projets
[DONE] Layer 2 (tools)        : biotools, calcul-de-tampon, cellules-de-comptage
[DONE] Layer 3 (social)       : meeting, reservation
[DONE] Layer 4 (advanced)     : phylogenie, references, archive, gestion-budget,
                                 validation, alertes-oos, gestion-sop, stockage-cloud

[DONE] Layer 5 (enrichments)  : biblio-watch (frontend+backend available)
[DONE] Out-of-layer           : messaging (frontend+backend available)
```

### Associated enrichments (delta to implement)

The specs in the "Partner-requested improvements" section constitute the priority enrichment backlog:

| Module             | Main enrichment                                                        | Estimated effort |
| ------------------ | ---------------------------------------------------------------------- | ---------------- |
| cahier-de-labo     | Templates, DRAFT/IN_REVIEW/SIGNED lifecycle, signature, PropertyHeader | M                |
| gestion-projets    | Kanban + Gantt views                                                   | M                |
| suivi-culture-cell | Confluence, MediumChange, passage alerts, incubator tab                | M                |
| gestion-de-plaques | viability/condition fields, colored PlateViewer component              | S                |
| reservation        | Calendar + Timeline views                                              | M                |
| phylogenie         | CharacterTrait/NodeTrait (cladistics), drawingMode                     | S                |
| gestion-budget     | categoryBudgetCaps, Recharts dashboard, export                         | S                |
| messaging          | Stabilisation and integration (frontend+backend available)             | M                |

## Partner-requested improvements

> Detailed enrichment specs have been moved to `explanation/roadmap-modules.md` (backlog document) to keep this reference file concise.
> See: [explanation/roadmap-modules.md](../explanation/roadmap-modules.md)
