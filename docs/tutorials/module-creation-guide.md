---
title: 'Module Creation Guide'
description: 'Learning-oriented walkthrough for creating a backend (NestJS) + frontend (React) module on the OLS platform (Diataxis tutorials quadrant, per AgDR-0144). The normative reuse + registry contract it exercises is owned by AgDR-LOCAL-0004 + AgDR-LOCAL-0008.'
last_updated: '2026-06-06'
audience: 'developer'
status: 'published'
agdr_refs: ['AgDR-LOCAL-0004', 'AgDR-LOCAL-0008']
---

# OLS Module Creation Guide

Complete guide for creating a new module on the Odin La Science platform. Covers the backend (NestJS) and the frontend (React), with all available resources.

## Prerequisites

- Have the OLS monorepo cloned (apps: `apps/api`, `apps/web`)
- Have read the `CONVENTIONS.md` of each app (this guide explains _how_ to create a module; the conventions explain the _rules_ to follow)
- Have Node.js 22+, pnpm 9+, and Docker installed locally
- Understand the basics of NestJS (modules, controllers, services) and React (components, hooks)

## Expected outcome

After this guide, you will have created:

- A complete NestJS module (controller, service, DTO, module) with JWT-protected CRUD endpoints
- A React module registered in the module registry, with route, page, types, API client, hooks and definition
- A working link between the frontend and backend locally

> **Project management**: before starting, create a ticket in the [Forgejo issues](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues) and assign it to yourself.

---

## Table of contents

0. [Decomposition principles](#0-decomposition-principles)
1. [Overview](#1-overview)
2. [Choosing the layout](#2-choosing-the-layout)
3. [Backend — Create the module](#3-backend--create-the-module)
4. [Frontend — Create the module](#4-frontend--create-the-module)
5. [Shell extension points](#5-shell-extension-points)
6. [Platform resource catalog](#6-platform-resource-catalog)
7. [Checklists](#7-checklists)
8. [Reference modules](#8-reference-modules)

---

## 0. Decomposition principles

### Use → Extend → Create

The reuse ladder you apply throughout this guide — **Use → Extend → Create**, and in particular _"extend a factory's **config** (new prop, new slot); never wrap its output"_ — is a **mandatory rule**, so it lives in [`apps/web/CONVENTIONS.md` § "Mandatory UI reuse"](../../apps/web/CONVENTIONS.md#mandatory-ui-reuse) (owned by [AgDR-LOCAL-0004](../agdr/local/AgDR-LOCAL-0004-module-registry-extension-architecture.md)), not here — a tutorial shows the rule in action, the conventions state it. Read it there first; the [`platform-catalog.md`](../reference/platform-catalog.md) is the "what exists to reuse" companion.

> Example: need for a view toggle in a collection page → no new wrapper component, but `contextBarTrailingSlot` in the factory config + Zustand store for the toggle state.

---

**Before creating a module**, verify that the scope is correct. A poorly decomposed module (too large, mixed entities) is harder to maintain than a well-scoped module.

### One module = one main entity

Each module has **one single main entity** and one single workflow. If the domain has multiple entities, ask this question for each one:

> **"Does this entity make sense on its own, without its parent?"**

| Answer                                                     | Action                                          | Example                                                                                               |
| ---------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **Yes** — the entity exists independently                  | **Separate module**                             | A freezer (`StorageLocation`) exists before you put reagents in it → `emplacements` module            |
| **No** — the entity only exists in the context of a parent | **Sub-entity** (child route in the same module) | A member (`OrganizationMembership`) does not exist without its organization → stays in `organization` |

### Additional criteria

If the main test is not sufficient, these criteria decide:

| Criterion                                            | → Separate module                                                            | → Sub-entity                                      |
| ---------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------- |
| **Consumed by 3+ modules** (via SPI)                 | Yes (e.g.: storage locations consumed by inventory, equipment, cell-culture) | No                                                |
| **Different workflow** from the main entity          | Yes (e.g.: equipment maintenance ≠ stock management)                         | No                                                |
| **User accesses it directly** (not through a parent) | Yes (e.g.: "Storage Locations" page in the hub)                              | No (e.g.: members are seen by clicking on an org) |

### Concrete examples

| Initial domain                                             | Entities                                             | Final decomposition                                                                            |
| ---------------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| "Inventory" (stocks + equipment + storage locations)       | InventoryItem, Equipment, StorageLocation            | 3 modules: `inventaire`, `equipement`, `emplacements` — different workflows and consumers      |
| "Organization" (org + members + supervision)               | Organization, Membership, Supervision                | 1 module `organization` — members and supervision only exist in the context of an org          |
| "Project management" (projects + milestones + experiments) | Project, Milestone, Experiment                       | 1 module `gestion-projets` — milestones and experiments are children of a project (drill-down) |
| "Quality control" (validation + OOS + SOPs)                | QualityValidation, OutOfSpecAlert, StandardProcedure | 3 modules: `validation`, `alertes-oos`, `gestion-sop` — independent workflows                  |

> **Rule**: when in doubt, prefer smaller, well-scoped modules. It is easier to make two modules communicate (via SPI/events) than to untangle an oversized module.

### The 3 data types

Each piece of data in a module falls into one of these 3 types. **Choose the type carefully before coding.**

| Type       | Criterion                                                             | Storage                                        | User can add?            | Example                                                       |
| ---------- | --------------------------------------------------------------------- | ---------------------------------------------- | ------------------------ | ------------------------------------------------------------- |
| **Entity** | Makes sense on its own, own workflow, consumed by 3+ modules          | Own module (dedicated table, full CRUD)        | Yes (CRUD)               | Storage location, Contact, Inventory item                     |
| **Enum**   | Backend code reacts differently depending on the value (`if/switch`)  | Prisma enum (schema.prisma)                    | No (fixed list from dev) | EquipmentStatus (OPERATIONAL → no alert, MAINTENANCE → alert) |
| **Label**  | Just for display, filtering, grouping. Code never reacts to the value | `labels` table in DB, generic `common/` system | Yes (name + color)       | Item type, Brand, Unit                                        |

**How to choose:**

> **"Does the backend code do an `if` or `switch` on this value?"**
>
> - **Yes** → Prisma Enum. Declared in `schema.prisma`, TypeScript protects against typos. The user chooses from the fixed list.
> - **No** → DB Label. The user can create their own values. Zero string comparison in the code.
> - If it's more than a label (rich fields, workflow) → Entity / separate module (see previous section).

**Strict rules:**

- **Never** compare a string against a label (`if (type === 'REAGENT')` is forbidden)
- If the code ever needs to react to a specific label → that is the signal to convert it to a Prisma enum
- Labels pre-populated by the platform have `is_system = true` and cannot be deleted by the user
- Prisma enums are used only when the code has different behaviour depending on the value

### Cross-module references (ModuleLink)

When an entity references an entity from another module (e.g., an inventory item references a storage location), the link must be **clickable** in the UI.

**Backend**: store a `BigInt` ID (no Prisma cross-module relation) and resolve via the target module's service if necessary.

**Frontend**: use the `<ModuleLink>` component from `@/components/modules/shared`:

```tsx
import { ModuleLink } from '@/components/modules/shared';

// In a detail panel or a table column
<ModuleLink to="/lab/storage" entityId={item.storageLocationId}>
  {item.storageLocationName}
</ModuleLink>;
```

The component:

- Displays a clickable link with the module's accent color
- `stopPropagation` to avoid triggering the table row click
- If `entityId` is provided, navigates with `?selected=ID` — the target module auto-opens the detail panel for that entity

**Display convention**: short code in tables (compact), full name in detail panels (readable).

---

## 1. Overview

An OLS module is an autonomous functional domain (bacteriology, contacts, notifications...). It consists of:

- **Backend**: folder in `modules/{module_name}/` with module, service, controller, DTOs
- **Frontend**: folder in `src/features/{module}/` with definition, types, API, hooks, page, components

**Fundamental principle**: the core NEVER references a module by name. Everything goes through the central registry (`ModuleDefinition` + `registry.register()`). Adding a module = creating its files + registering it. No core file to modify (except `module-registry/index.ts` for the import).

---

## 2. Choosing the layout

**Frontend** — All modules use one of two layouts:

| Layout                      | Factory / Component                                | When to use                                                    | Examples                                                                  |
| --------------------------- | -------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------- |
| **Collection**              | `createCollectionPage()`                           | Module with a list of entities (table, cards, detail, filters) | Bacteriology, Contacts, Inventory, Equipment                              |
| **Collection + Drill-down** | `createCollectionPage()` + `createDrilldownPage()` | Parent collection with navigation to a filtered sub-collection | Lab notebook (→ entries), Plate management (→ wells), Budget (→ expenses) |
| **Sections**                | `<SectionsLayout>`                                 | Pages with TOC + scrollable sections (calculators, config)     | BioTools, Buffer calculator, Settings, Profile                            |
| **Frontend-only**           | `<SectionsLayout>` or custom                       | Module without a backend (pure calculations, no persistence)   | BioTools                                                                  |

The platform (accent color + background) is determined by the parent `PlatformProvider` in the router — Atlas = violet/Dots, Lab = emerald/Grids. No prop to pass.

### Intra-module data patterns

Within the same module, entities can have different relationship patterns:

| Pattern                         | When to use                                                            | Example                                                   | Reference               |
| ------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------- | ----------------------- |
| **Single entity**               | Simple module, one single entity                                       | Inventory (InventoryItem), SOP (StandardProcedure)        | `features/inventory/`   |
| **Parent → child (drill-down)** | Sub-entity that has no meaning without its parent, needs table/filters | Notebook → NotebookEntry, Budget → BudgetExpense          | `features/notebook/`    |
| **Internal join table**         | Many-to-many grouping between two entities of the same module          | Reference + ReferenceCollection + ReferenceCollectionItem | `features/collections/` |
| **Self-ref**                    | Entity with parent-child hierarchy on itself                           | StorageLocation (parentLocation), PhyloNode (parentNode)  | `features/storage/`     |

### Calculation patterns

| Pattern                   | When to use                                        | Example                                                | How                                                             |
| ------------------------- | -------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------------- |
| **Aggregates in the DTO** | The parent DTO needs a total/count on its children | Budget.totalSpent = SUM(expenses), Notebook.entryCount | The mapper injects the child repository and computes at mapping |
| **Default filter**        | A module must filter on an enum at load            | SOP shows ACTIVE by default                            | `useFilters` returns the filter with an initial value           |
| **Dynamic filters**       | Filter options coming from DB labels               | Inventory filters by item type                         | `useFilters` hook that fetches labels via `useLabels()`         |

**Backend** — The choice of architecture type depends on the module (see `apps/api/CONVENTIONS.md`): Science (identification abstractions), CRUD owned (ownership by user), or System (specific logic). Other types can be created if necessary.

---

## 3. Backend — Create the module

### 3.1 Directory structure

```
modules/{module_name}/
  {name}.module.ts       -> NestJS declaration (@Module)
  {name}.service.ts      -> Business logic (@Injectable, PrismaService)
  {name}.controller.ts   -> HTTP endpoints (@Controller, guards, decorators)
  dto/
    create-{name}.dto.ts -> Creation DTO (class-validator + @ApiProperty)
    update-{name}.dto.ts -> Update DTO (optional fields)
    {name}.dto.ts        -> API response DTO
```

No repository or mapper layer: Prisma is injected directly into the service.

### 3.2 Science module (identification)

Read-only module with a scoring engine (e.g.: bacteriology, mycology).

**Step 1 — Prisma schema.** Add the model in `prisma/schema.prisma` and generate (`pnpm prisma generate`).

**Step 2 — Response DTO.** Entity fields with `@ApiProperty`:

```typescript
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class VirusDto {
  @ApiProperty() id!: number;
  @ApiProperty() species!: string;
  @ApiPropertyOptional() enveloped!: boolean | null;
  @ApiPropertyOptional() genomeType!: string | null;
  @ApiPropertyOptional() confidenceScore?: number;
}
```

**Step 3 — Identification DTO.** Optional criteria for scoring:

```typescript
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class IdentifyVirusDto {
  @IsOptional() @IsBoolean() enveloped?: boolean;
  @IsOptional() @IsString() genomeType?: string;
  // ... scoring criteria
}
```

**Step 4 — Service.** Prisma injected, manual scoring:

```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import type { Virus } from '@prisma/client';

@Injectable()
export class VirusService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Virus[]> {
    return this.prisma.virus.findMany({ orderBy: { species: 'asc' } });
  }

  async findById(id: bigint): Promise<Virus> {
    const virus = await this.prisma.virus.findUnique({ where: { id } });
    if (!virus) throw new NotFoundException(`Virus ${id} not found`);
    return virus;
  }

  async search(query: string): Promise<Virus[]> {
    return this.prisma.virus.findMany({
      where: { species: { contains: query, mode: 'insensitive' } },
    });
  }

  async identifyByProfile(dto: IdentifyVirusDto): Promise<{ virus: Virus; score: number }[]> {
    const all = await this.prisma.virus.findMany();
    return all
      .map((v) => {
        let score = 0;
        if (dto.enveloped !== undefined && v.enveloped === dto.enveloped) score++;
        if (dto.genomeType !== undefined && v.genomeType === dto.genomeType) score++;
        return { virus: v, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score);
  }
}
```

**Step 5 — Controller.**

```typescript
import { Controller, Get, Post, Param, Body, ParseIntPipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { VirusService } from './virus.service';

@ApiTags('Virology')
@ApiBearerAuth()
@Controller('viruses')
@UseGuards(JwtAuthGuard)
export class VirusController {
  constructor(private readonly virusService: VirusService) {}

  @Get()
  @ApiOperation({ summary: 'List all viruses' })
  findAll() {
    return this.virusService.findAll();
  }

  @Get(':id')
  findById(@Param('id', ParseIntPipe) id: number) {
    return this.virusService.findById(BigInt(id));
  }

  @Get('search')
  search(@Query('query') query: string) {
    return this.virusService.search(query);
  }

  @Post('identify')
  identify(@Body() dto: IdentifyVirusDto) {
    return this.virusService.identifyByProfile(dto);
  }
}
```

**Step 6 — Module.**

```typescript
import { Module } from '@nestjs/common';
import { VirusController } from './virus.controller';
import { VirusService } from './virus.service';

@Module({
  controllers: [VirusController],
  providers: [VirusService],
  exports: [VirusService],
})
export class VirologyModule {}
```

### 3.3 CRUD owned module

Modules where each entity belongs to a user (notes, contacts, budgets...).

**Step 1 — Prisma schema.** Add the model with `ownerId BigInt`, business fields, and optionally `deletedAt DateTime?` (soft delete). Generate: `pnpm prisma generate`.

**Step 2 — DTOs.**

```typescript
// create-my-entity.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, MaxLength } from 'class-validator';

export class CreateMyEntityDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;
}

// update-my-entity.dto.ts — same fields, all optional
export class UpdateMyEntityDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;
}
```

**Step 3 — Service.** Always filter by `ownerId` to isolate data:

```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateMyEntityDto } from './dto/create-my-entity.dto';
import { UpdateMyEntityDto } from './dto/update-my-entity.dto';

@Injectable()
export class MyEntityService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllByOwner(ownerId: bigint) {
    return this.prisma.myEntity.findMany({
      where: { ownerId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: bigint, ownerId: bigint) {
    const entity = await this.prisma.myEntity.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (!entity) throw new NotFoundException(`Entity ${id} not found`);
    return entity;
  }

  async create(dto: CreateMyEntityDto, ownerId: bigint) {
    return this.prisma.myEntity.create({
      data: { ...dto, ownerId },
    });
  }

  async update(id: bigint, dto: UpdateMyEntityDto, ownerId: bigint) {
    await this.findById(id, ownerId); // verify ownership
    return this.prisma.myEntity.update({ where: { id }, data: dto });
  }

  async delete(id: bigint, ownerId: bigint): Promise<void> {
    await this.findById(id, ownerId);
    await this.prisma.myEntity.update({
      where: { id },
      data: { deletedAt: new Date() }, // soft delete
    });
  }
}
```

**Step 4 — Controller.** Inject the current user via `@CurrentUser()`:

```typescript
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import { CurrentUser } from '../../auth/current-user.decorator';
import type { AuthUser } from '../../auth/jwt.strategy';
import { MyEntityService } from './my-entity.service';

@ApiTags('MyEntity')
@ApiBearerAuth()
@Controller('my-entities')
@UseGuards(JwtAuthGuard)
export class MyEntityController {
  constructor(private readonly service: MyEntityService) {}

  @Get()
  @ApiOperation({ summary: 'List my entities' })
  findAll(@CurrentUser() user: AuthUser) {
    return this.service.findAllByOwner(BigInt(user.id));
  }

  @Get(':id')
  findById(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.service.findById(BigInt(id), BigInt(user.id));
  }

  @Post()
  @UseGuards(DenyGuestGuard)
  create(@Body() dto: CreateMyEntityDto, @CurrentUser() user: AuthUser) {
    return this.service.create(dto, BigInt(user.id));
  }

  @Put(':id')
  @UseGuards(DenyGuestGuard)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMyEntityDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.update(BigInt(id), dto, BigInt(user.id));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(DenyGuestGuard)
  delete(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.service.delete(BigInt(id), BigInt(user.id));
  }
}
```

**Standard endpoints:**

| Method   | Path    | Description               |
| -------- | ------- | ------------------------- |
| `GET`    | `/`     | List (filtered by owner)  |
| `GET`    | `/{id}` | Detail by ID              |
| `POST`   | `/`     | Create                    |
| `PUT`    | `/{id}` | Update                    |
| `DELETE` | `/{id}` | Delete (204, soft delete) |

Optional endpoints: `PATCH /{id}/pin`, `PATCH /{id}/restore`.

**Step 5 — Module.**

```typescript
import { Module } from '@nestjs/common';
import { MyEntityController } from './my-entity.controller';
import { MyEntityService } from './my-entity.service';

@Module({
  controllers: [MyEntityController],
  providers: [MyEntityService],
  exports: [MyEntityService],
})
export class MyEntityModule {}
```

### 3.4 System / Custom module

Free structure. Follow the general conventions (`@Injectable`, class-validator, `@ApiTags`, `@ApiOperation`).

### 3.5 Backend finalisation

1. **Register in `app.module.ts`** — import `MyEntityModule` in the `imports` list
2. **Prisma schema** — verify migrations: `pnpm prisma migrate dev --name add-my-entity`
3. **Tests** — create `{name}.service.spec.ts` (unit test with mocked PrismaService)

### 3.6 Notifications

To send a notification from a service, inject `NotificationService` and call `send()`. SSE push and persistence are handled automatically.

If the new module adds a **new notification type**:

1. Backend: add the value in `NotificationType` (Prisma enum)
2. Frontend: add the icon/color in `notification-rendering.tsx`, the label in `types.ts`, and the translations in `fr.json`/`en.json`

> **Rule**: events for side-effects, SPI for queries. See `apps/api/CONVENTIONS.md` section "Inter-module communication" for details.

---

## 4. Frontend — Create the module

### 4.1 Directory structure

```
src/features/{module}/
  definition.ts           -- ModuleDefinition (contract with the core)  [REQUIRED]
  types.ts                -- TypeScript types of the module              [REQUIRED]
  api.ts                  -- API layer (backend endpoints)               [REQUIRED]
  hooks.ts                -- React Query hooks                           [REQUIRED]
  page.tsx                -- Main page                                   [REQUIRED]
  config.tsx              -- Module-specific config (columns, filters...)  [IF NEEDED]
  identification-config.ts -- Identification config (science modules)   [IF IDENTIFICATION]
  components/             -- Components internal to the module
    index.ts
    {entity}-detail.tsx
    {entity}-list.tsx
    {entity}-editor.tsx
  index.ts                -- Public barrel export
```

### 4.2 Step by step

**1. Define the types** (`types.ts`) — Main entity interface, create/update request types, enums.

```typescript
export interface Virus {
  id: number;
  species: string;
  apiCode: string;
  enveloped: boolean | null;
  genomeType: string | null;
  confidenceScore?: number; // science modules only
}
```

**2. Create the API** (`api.ts`) — Two options:

```typescript
// Option A: Science module — factory
import { createModuleApi } from '@/api/module-api-factory';
import { api } from '@/api';

export const virologyApi = createModuleApi<Virus, VirusSearchParams, VirusProfile>(
  api,
  '/viruses',
  // identification: true by default
);

// Option B: CRUD/custom module — manual
export const contactsApi = {
  getMyContacts: () => api.get<Contact[]>('/contacts'),
  getById: (id: number) => api.get<Contact>(`/contacts/${id}`),
  create: (data: CreateContactRequest) => api.post<Contact>('/contacts', data),
  update: (id: number, data: UpdateContactRequest) => api.put<Contact>(`/contacts/${id}`, data),
  delete: (id: number) => api.delete(`/contacts/${id}`),
  search: (query: string) => api.get<Contact[]>(`/contacts/search`, { params: { query } }),
};
```

**3. Create the hooks** (`hooks.ts`) — Two options:

```typescript
// Option A: Science module — factory
import { createModuleHooks } from '@/hooks/create-module-hooks';

const hooks = createModuleHooks(virologyApi, 'viruses');
export const useViruses = hooks.useList;
export const useVirus = hooks.useItem;
export const useVirusSearch = hooks.useSearch;
export const useIdentifyByProfile = hooks.useIdentifyByProfile;
export const useIdentifyByApiCode = hooks.useIdentifyByApiCode;
export const virologyKeys = hooks.keys;

// Option B: CRUD module — manual hooks
export function useMyContacts() {
  return useQuery({ queryKey: ['contacts'], queryFn: () => contactsApi.getMyContacts() });
}
export function useCreateContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: contactsApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['contacts'] }),
  });
}
```

**4. Create the page** (`page.tsx`) — According to the chosen layout:

| Layout     | Method                           | Example                                                        |
| ---------- | -------------------------------- | -------------------------------------------------------------- |
| Collection | `createCollectionPage()` factory | `features/bacteriology/page.tsx`, `features/contacts/page.tsx` |
| Config     | `<SectionsLayout>` component     | `features/settings/page.tsx`, `features/profile/page.tsx`      |

All collection modules use the same `createCollectionPage` factory. The platform (accent color + background) is automatically derived from the parent `PlatformProvider` — no need to pass `accentColor` as a prop.

Collection module example:

```typescript
import { createCollectionPage } from '@/lib/create-collection-page';

export const VirusPage = createCollectionPage<Virus>({
  moduleKey: 'virology',
  title: (t) => t('virology.title'),
  icon: 'bug',
  backTo: '/atlas',

  // Data
  useData: useViruses,
  useSearch: useVirusSearch,

  // Declarative rendering (columns required, cardConfig optional)
  columns: (data, t) => getVirusColumns(t),
  cardConfig: (t) => getVirusCardConfig(t),
  filters: (t) => getVirusFilters(t),
  computeStats: (data, t) => computeVirusStats(data, t),

  // Detail + editor
  renderDetail: ({ item, onClose, onEdit }) => <VirusDetail virus={item} onEdit={onEdit} />,
  renderEditor: ({ item, onSaved, onCancel, moduleKey }) => <VirusEditor virus={item} onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />,
  hasEdit: true,

  // Optional
  identification: IdentificationTools,
  exportColumns: (data, t) => getVirusExportColumns(t),
  defaultSort: { key: 'species', direction: 'asc' },
  translations: (t) => ({ /* ... */ }),

  // entityActions is AUTOMATIC: favorites, annotations and bookmarks are active by default.
  // Override only if needed (entityType different from moduleKey, custom renderFavoriteAction, or opt-out):
  // entityActions: { annotations: { entityType: 'virus' } },  // if entityType ≠ moduleKey
  // entityActions: { favorite: false },                        // opt-out of favorite
  // entityActions: false,                                      // disable everything

  // Batch deletion (optional)
  useBatchDelete: useDeleteViruses,  // Hook returning an async function (ids: number[]) => void
});
```

> **Note**: the Notes quickCapture shortcut (Alt+N) is a global keybinding, not an option of `createCollectionPage`.
>
> **Dynamic filters**: if the filter options come from DB labels, use `useFilters` (hook) instead of `filters` (static function). `useFilters` is called inside the component and can use `useLabels()` to fetch the options. See `features/inventory/config.tsx` for an example.

Settings/config module example:

```tsx
import { SectionsLayout } from '@/components/modules/layout';
import { FormSection } from '@/components/modules/shared';

export function ProfilePage() {
  const { t } = useTranslation();
  return (
    <SectionsLayout
      title={t('profile.title')}
      icon={User}
      sections={[]} // sections for TOC, empty if no TOC
      toc={false}
      search={false}
    >
      <FormSection title="General" delay={0}>
        {/* fields */}
      </FormSection>
    </SectionsLayout>
  );
}
```

**5. Create the definition** (`definition.ts`) — The contract with the core:

```typescript
import { lazy } from 'react';
import type { ModuleDefinition } from '@/lib/module-registry/types';

const VirusPage = lazy(() => import('./page').then((m) => ({ default: m.VirusPage })));

export const virologyModule: ModuleDefinition = {
  id: 'virology',
  translationKey: 'virology.title',
  icon: 'bug', // name in MODULE_ICONS_MAP
  accentColor: MUNIN_PRIMARY, // import from '@/lib/accent-colors'
  platform: 'atlas', // 'atlas' | 'lab' | 'system'

  route: {
    path: 'atlas/virology', // relative path (without /)
    element: VirusPage,
  },

  // --- Everything below is OPTIONAL ---

  // Federated search (accessible via @ and # in the command palette)
  search: {
    resultTypeKey: 'virology.title',
    resultIcon: 'bug',
    resultRoute: '/atlas/virology',
    // @ mode: full-text entity search
    search: async (query) => {
      const response = await virologyApi.search(query);
      return response.data.map((item) => ({
        id: item.id,
        title: item.species,
        subtitle: item.apiCode,
      }));
    },
    // # mode: search by tag (optional — presence = module supports tag search)
    searchByTag: async (tag) => {
      const response = await virologyApi.searchByTag(tag);
      return response.data.map((item) => ({
        id: item.id,
        title: item.species,
        subtitle: item.tags?.join(', '),
        tags: item.tags,
      }));
    },
  },

  // Commands in the palette (accessible via > in the command palette)
  commands: [
    {
      id: 'virus-identify',
      labelKey: 'virology.commands.identify',
      icon: 'flask-conical',
      action: () => {
        /* ... */
      },
      shortcut: 'Ctrl+I',
    },
  ],

  // Navigable sections (for SectionsLayout modules — auto-discovered in the palette)
  sections: [
    { id: 'overview', icon: 'eye', labelKey: 'virology.sections.overview', keywords: ['summary'] },
    {
      id: 'genome',
      icon: 'dna',
      labelKey: 'virology.sections.genome',
      keywords: ['sequence', 'dna'],
    },
  ],

  // Compact panel in the activity bar (sidebar)
  activityPanel: {
    titleKey: 'virology.title',
    icon: 'bug',
    component: lazy(() => import('./components/virology-panel')),
    priority: 40,
    // Reactive hook for the badge (optional)
    useBadgeCount: () => {
      const { data } = useVirusAlertCount();
      return data?.count ?? 0;
    },
  },

  // Tabs in the bottom panel
  bottomPanelTabs: [
    {
      id: 'virus-overview',
      labelKey: 'virology.tabs.overview',
      icon: 'activity',
      moduleKey: 'virology',
      component: VirusOverviewPanel,
    },
  ],

  // Widgets for the dashboard
  widgets: [
    {
      id: 'recent-identifications',
      titleKey: 'virology.widgets.recent',
      icon: 'clock',
      component: RecentIdentificationsWidget,
      defaultSize: { w: 3, h: 3 },
      minSize: { w: 2, h: 2 },
      defaultVisible: true,
      // Optional: user-configurable settings
      settings: [
        {
          key: 'compact',
          type: 'boolean',
          labelKey: 'virology.settings.compact',
          defaultValue: false,
        },
      ],
    },
  ],
};
```

**6. Register the module** — In `src/lib/module-registry/index.ts`:

```typescript
import { virologyModule } from '@/features/virology/definition';
registry.register(virologyModule);
```

**7. Add the icon** — If the Lucide icon is not yet in `MODULE_ICONS_MAP` (`src/lib/module-icons.ts`), add it.

**8. Add translations** — Run `pnpm run i18n:extract`.

### 4.3 Drill-Down pattern (parent → child)

When a collection module needs to navigate to a sub-collection filtered by a parent (e.g.: Organization → Members), use the drill-down pattern. The parent uses `createCollectionPage`, the child uses the `createDrilldownPage` factory which automatically handles route param extraction, dynamic breadcrumb, and data scoping to the parent.

**When to use it:** a click on an element in the parent collection must open a new page with a filtered collection (not just a detail panel).

**Step 1 — Declare the child route** in `definition.ts`:

```typescript
route: {
  path: 'lab/organization',
  element: OrganizationPage,
  children: [
    {
      path: 'lab/organization/:id',
      element: lazy(() => import('./components/members-page').then((m) => ({ default: m.MembersPage }))),
    },
  ],
},
```

The router automatically detects `children` and creates child routes via `buildModuleRoutes()`.

**Step 2 — Add navigation in the parent.** From the detail panel or the table row:

```typescript
<Button onClick={() => navigate(`/lab/organization/${organization.id}`)}>
  {t('organization.manageMembers')}
  <ArrowRight className="h-3.5 w-3.5 ml-auto" />
</Button>
```

**UX tip** — if the user has only one parent, navigate automatically:

```typescript
useEffect(() => {
  if (data && data.length === 1) {
    navigate(`/lab/organization/${data[0].id}`, { replace: true });
  }
}, [data, navigate]);
```

**Step 3 — Create the child page** with `createDrilldownPage`:

```typescript
import { createDrilldownPage } from '@/lib/create-drilldown-page';

export const MembersPage = createDrilldownPage<Organization, OrganizationMembership>({
  moduleKey: 'organization-members',
  icon: 'users',
  parentRoute: '/lab/organization',

  // Parent — fetch the detail for the breadcrumb and title
  useParentDetail: useOrganizationDetail,
  getParentName: (org) => org.name,

  // Child data — automatically scoped to parentId
  useData: useOrganizationMembers,
  columns: getMemberColumns,
  cardConfig: getMemberCardConfig,
  defaultSort: { key: 'userFullName', direction: 'asc' },

  // Detail + editor — parentId is automatically injected into renderEditor props
  renderDetail: ({ item, onClose }) => <MemberDetailPanel member={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, parentId }) => (
    <MemberEditor orgId={parentId} onSaved={onSaved} onCancel={onCancel} />
  ),
  newItemConfig: { labelKey: 'organization.addMember' },

  // Translations — parentName is the resolved parent name (or undefined while loading)
  translations: (t, parentName) => ({
    title: parentName ? `${parentName} — ${t('organization.members')}` : t('organization.members'),
    searchPlaceholder: t('organization.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('organization.emptyTitle'),
    emptyDatabase: t('organization.noMembers'),
    searchNoResults: (query: string) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
});
```

**What `createDrilldownPage` handles automatically:**

| Aspect                     | Handled by the factory                                                             |
| -------------------------- | ---------------------------------------------------------------------------------- |
| **Parent ID**              | Extracted via `useParams()` from the `:id` route                                   |
| **Breadcrumb**             | Registers the parent name via `useBreadcrumbStore.setLabel()` (cleanup on unmount) |
| **Scoped data**            | Calls `useData(parentId)` with memoisation                                         |
| **Back navigation**        | `backTo` points to `parentRoute`                                                   |
| **parentId in the editor** | Automatically injected into `renderEditor` props                                   |

**Reference module**: Organisation (`features/organization/`) — see `definition.ts` for the route, `page.tsx` for the parent, `components/members-page.tsx` for the child.

---

## 5. Shell extension points

Each module **chooses** what it wants to use. Nothing is imposed. Three levels:

### 5.1 Free (automatic, zero config)

**For all modules:**

| Feature                          | What happens                                                                               | Source                      |
| -------------------------------- | ------------------------------------------------------------------------------------------ | --------------------------- |
| **Router**                       | Route created automatically                                                                | `definition.route`          |
| **Breadcrumbs**                  | Breadcrumb trail generated from the path                                                   | `definition.translationKey` |
| **Command palette** (navigation) | Module accessible via the palette                                                          | `definition.route.path`     |
| **Atlas / Lab Hub**              | Module appears in the catalog                                                              | `definition.platform`       |
| **Quick Shortcuts** dashboard    | Shortcut available                                                                         | Registry                    |
| **Progress tracking**            | Module visits tracked automatically                                                        | `ModuleLifecycleWrapper`    |
| **Error boundary**               | Errors isolated per module                                                                 | Router                      |
| **Accent color**                 | Module color injected via CSS var                                                          | `PlatformProvider`          |
| **Route guards**                 | Guest access controlled automatically                                                      | `GuestModuleGuard`          |
| **Generic tour**                 | If no custom tour is declared, a standard tour is injected (table, detail, filters, stats) | `registry.register()`       |

**For Collection modules (createCollectionPage):**

| Feature                   | What happens                                          | Source                                                                 |
| ------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------- |
| **Favorites**             | Favorite button active by default                     | `createCollectionPage` (opt-out: `entityActions: { favorite: false }`) |
| **Annotations**           | Annotation panel active by default                    | `createCollectionPage` (derives `entityType` from `moduleKey`)         |
| **Bookmarks**             | Bookmarks dialog active by default                    | `createCollectionPage` (derives `moduleId` from `moduleKey`)           |
| **Detail panel**          | Secondary sidebar auto                                | `CollectionLayout`                                                     |
| **Filter panel**          | Primary sidebar auto (if `filters` declared)          | `CollectionLayout`                                                     |
| **Comparison tab**        | Bottom panel tab auto                                 | `CollectionComparisonPanel`                                            |
| **Toolbar actions**       | New, view mode, selection, export                     | `CollectionLayout`                                                     |
| **Status bar**            | Count, pagination, sort, view mode                    | `CollectionLayout`                                                     |
| **Workspace persistence** | State (filters, sort, selection, page) saved/restored | `useModuleShell`                                                       |

**For CRUD modules (createCrudHooks):**

| Feature                  | What happens                                                  | Source                                                         |
| ------------------------ | ------------------------------------------------------------- | -------------------------------------------------------------- |
| **Activity logging**     | Create/delete/toggle auto-logged in the bottom panel          | Derived from `moduleId` + registry (accentColor + i18n prefix) |
| **Undo/redo**            | History refreshed on each mutation                            | `createCrudHooks`                                              |
| **Optimistic mutations** | Cache updated before server response                          | `createCrudHooks` (default `true`)                             |
| **Event bus**            | Events emitted on create/update/delete (if `events` declared) | `createCrudHooks`                                              |

### 5.2 Opt-in via `ModuleDefinition`

The module declares these fields in `definition.ts` and the shell reads them automatically.

| Shell zone                               | Field to define      | Example                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Command palette** — `>` commands       | `commands[]`         | `{ id: 'gram-stain', labelKey: '...', icon: 'flask-conical', action: () => {...}, shortcut: 'Ctrl+G' }`                                                                                                                                                                                                                                                                                                                                                                  |
| **Federated search** `@`                 | `search`             | `{ resultTypeKey: '...', search: async (query) => [...] }` — full-text entity                                                                                                                                                                                                                                                                                                                                                                                            |
| **Tag search** `#`                       | `search.searchByTag` | `searchByTag: async (tag) => [...]` — presence = module supports `#` mode                                                                                                                                                                                                                                                                                                                                                                                                |
| **Command palette** — navigable sections | `sections[]`         | `{ id: 'dilution', icon: 'droplets', labelKey: '...', keywords?: ['c1v1'] }` — auto-discovered via `registry.getSections()`, navigation to `/{route}#{id}`, auto-scroll by `SectionsLayout`                                                                                                                                                                                                                                                                              |
| **Activity bar** — compact panel         | `activityPanel`      | `{ titleKey: '...', icon: '...', component: lazy(() => import('./components/my-panel')), priority?: 50, useBadgeCount?: () => number }` — simplified panel visible in the activity bar sidebar. `useBadgeCount` is an optional React hook to display a reactive badge on the icon.                                                                                                                                                                                       |
| **Bottom panel** — tabs                  | `bottomPanelTabs[]`  | `{ id: '...', labelKey: '...', icon: '...', moduleKey: '...', component: MyPanel }` — in IDE mode: tab in the bottom panel. In classic/mobile mode: accessible via the toolbar overflow menu ("...") and rendered in a slide-up overlay.                                                                                                                                                                                                                                 |
| **Sidebar panels** — custom panels       | `sidebarPanels[]`    | `{ id: 'settings', labelKey: '...', icon: 'settings', defaultZone: 'primary', component: lazy(() => import('./components/my-panel')) }` — panel in the primary or secondary sidebar. The ID is automatically prefixed with the module ID (`{moduleId}-{panelId}`). `defaultZone`: `'primary'` (filters/tools, on the left) or `'secondary'` (detail, on the right). The user can drag-and-drop panels between zones in IDE mode. In classic mode, both zones are merged. |
| **Dashboard** — widgets                  | `widgets[]`          | `{ id, titleKey, icon, component, defaultSize: { w: 3, h: 3 }, minSize?, maxSize?, defaultVisible, settings? }` — 6-column grid (lg), row height 80px. `settings`: array of `WidgetSettingDef` (`boolean` or `select`) for user-configurable options (displayed via a gear in edit mode). The widget reads its settings via `useWidgetSettings(id, defs)`. The wrapper uses `@container` — widgets can use `@xs:`, `@sm:`, `@md:` variants to adapt to their own size.   |

### Tour guide

Each module has a guided tour. **Collection** modules receive a **generic default tour** (table, detail, filters, stats) without declaring anything. For a custom tour or for non-collection modules, declare the `tour` field in `definition.ts`.

> **DEV validation**: the registry warns in the console if a module has no tour (after generic injection).

**For a custom tour:**

1. Add `data-tour="..."` attributes on the module's key elements (reuse shared attributes when possible: `collection-table`, `detail-panel`, `filter-panel`, `search-input`, `stats-bar`)
2. Declare the steps in `definition.ts`:

```typescript
tour: [
  { element: '[data-tour="collection-table"]', titleKey: 'myModule.tour.table.title', descriptionKey: 'myModule.tour.table.description' },
  { element: '[data-tour="detail-panel"]', titleKey: 'myModule.tour.detail.title', descriptionKey: 'myModule.tour.detail.description', side: 'left' },
],
```

1. Add the i18n keys in `fr.json` and `en.json` under `{module}.tour.{step}.{title|description}`

**Behaviour:** The tour triggers automatically on the first visit to the module. The user can relaunch it from the Help menu.

**Shared `data-tour` attributes:** The `DataTable`, `FilterPanel`, `DetailPanel`, `SearchInput`, `ModuleContextBar` components already add their `data-tour` attribute — no need to redo it in the module.

### 5.3 Opt-in via stores (fine-grained control)

The module registers/unregisters in Zustand stores on mount/unmount of its page.

| Shell zone                                      | Store / Hook                            | What the module controls                                                                                                                                                                |
| ----------------------------------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Status bar**                                  | `useStatusBarItems(prefix, items[])`    | Text, icon, position (left/right), tooltip, onClick, priority                                                                                                                           |
| **Toolbar / Title bar**                         | `useModuleToolbarStore.register({...})` | Generic actions (`ModuleAction[]`) exposed in the toolbar row and/or title bar menus. Use the builders from `@/lib/module-action-builders` or create custom actions                     |
| **Filter panel** (primary sidebar by default)   | Via `useModuleShell` (automatic)        | Content of the filter panel (portal in the sidebar, managed by `panel-registry-store`)                                                                                                  |
| **Detail panel** (secondary sidebar by default) | Via `useModuleShell` (automatic)        | Content of the detail panel (portal in the sidebar, managed by `panel-registry-store`)                                                                                                  |
| **Tabs**                                        | `useTabsStore.addTab({...})`            | Create/activate a tab in the tab bar                                                                                                                                                    |
| **Recents**                                     | `useWorkspaceStore.addRecent({...})`    | Add to recent modules in the Explorer                                                                                                                                                   |
| **Activity log** (bottom panel)                 | Auto via `createCrudHooks`              | **Automatic** for CRUD modules (derived from `moduleId`). For custom mutations outside the factory, use `logActivity(config, operation, icon)` exported by `@/hooks/create-crud-hooks`. |

> **Note**: `createCollectionPage` automatically handles registration in all these stores via the `useModuleShell` hook. For custom modules, do it manually (register on mount, unregister on unmount).
>
> **Note**: the "Tools" button in the toolbar only appears IF the module has registered a toolbar or filters. Modules without tools (e.g.: Notes) do not display it.

---

## 6. Platform resource catalog

See [reference/platform-catalog.md](../reference/platform-catalog.md) — exhaustive catalog of everything the core makes available to modules (UI primitives, layouts, shared components, factories, stores, hooks, types, icons, backgrounds, menus).

---

## 7. Checklists

### 7.1 Backend checklist

- [ ] Prisma schema added (`prisma/schema.prisma`) + `pnpm prisma migrate dev`
- [ ] DTOs (response + create + update) with class-validator validations + `@ApiProperty`
- [ ] Service (`@Injectable`, `PrismaService` injected, ownership check for CRUD)
- [ ] Controller (`@ApiTags`, `@ApiOperation`, `@UseGuards(JwtAuthGuard)`, search param = `query`)
- [ ] `DenyGuestGuard` on mutations (POST/PUT/DELETE)
- [ ] Module registered in `app.module.ts`
- [ ] `pnpm test` passes

### 7.2 Frontend checklist

- [ ] `types.ts` — Types defined and exported
- [ ] `api.ts` — Endpoints connected (search param = `query`)
- [ ] `hooks.ts` — React Query hooks
- [ ] `page.tsx` — Page with the chosen layout (Collection or Config)
- [ ] `definition.ts` — Complete ModuleDefinition
- [ ] `index.ts` — Barrel export
- [ ] Module registered in `src/lib/module-registry/index.ts`
- [ ] Icon added in `MODULE_ICONS_MAP` if necessary
- [ ] `pnpm run i18n:extract` executed
- [ ] `pnpm run build` passes
- [ ] `pnpm run lint` passes

---

## 8. Reference modules

| Module            | Platform | Backend                 | Frontend                  | Layout                                          |
| ----------------- | -------- | ----------------------- | ------------------------- | ----------------------------------------------- |
| Bacteriology      | Atlas    | `modules/bacteriology/` | `features/bacteriology/`  | `createCollectionPage` + identification         |
| Contacts          | Lab      | `modules/contact/`      | `features/contacts/`      | `createCollectionPage` + editor                 |
| Notes             | Lab      | `modules/note/`         | `features/notes/`         | `createCollectionPage` + editor                 |
| QuickShare        | Lab      | `modules/quickshare/`   | `features/quickshare/`    | `createCollectionPage` + editor                 |
| Organisation      | Lab      | `modules/organization/` | `features/organization/`  | `createCollectionPage` + drill-down (→ members) |
| Notifications     | Lab      | `modules/notification/` | `features/notifications/` | `createCollectionPage` (minimal)                |
| Annotations       | Lab      | `modules/annotation/`   | `features/annotations/`   | `createCollectionPage` + editor                 |
| Study collections | Lab      | `modules/collection/`   | `features/collections/`   | `createCollectionPage` + editor                 |
| Settings          | —        | —                       | `features/settings/`      | `SectionsLayout`                                |
| Profile           | —        | —                       | `features/profile/`       | `SectionsLayout`                                |

> For any new module, start by copying the closest reference module and adapting. All collection modules use `createCollectionPage` with a `config.tsx` file for columns, filters and stats.
