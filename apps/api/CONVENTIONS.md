# OLS Backend — Conventions

Source de verite pour les regles et conventions obligatoires du backend NestJS.
Pour les commandes, le demarrage et la stack : voir [README.md](README.md).

---

## Git & Workflow

> Voir les regles Git & Workflow dans le [CLAUDE.md racine](../CLAUDE.md#conventions-git).

---

## Architecture

### Structure des fichiers

```
src/
  auth/                   -- JWT, sessions, OAuth, MFA, guards, schedulers
    dto/                  -- DTOs auth (login, register, session, etc.)
    exceptions/           -- Exceptions metier auth
    schedulers/           -- Nettoyage sessions/tokens expires
    util/                 -- Utilitaires (device fingerprint, HIBP, TOTP, etc.)
  common/
    circuit-breaker/      -- CircuitBreakerService
    filters/              -- GlobalExceptionFilter (RFC 9457)
    interceptors/         -- AuditLogInterceptor
  config/
    env.validation.ts     -- Validation des variables d'environnement (Zod, AgDR-0065/0069)
  email/                  -- EmailService (Nodemailer)
  health/                 -- Health check endpoint
  modules/{module}/       -- Modules metier (un dossier par module)
    {module}.controller.ts
    {module}.service.ts
    {module}.module.ts
    dto/
      create-{entity}.dto.ts
      update-{entity}.dto.ts
      {entity}.dto.ts        -- DTO de reponse
  prisma/                 -- PrismaService + PrismaModule
  user/                   -- Gestion utilisateurs
  generated/prisma/       -- Types Prisma generes — NE PAS MODIFIER MANUELLEMENT
```

### Ajouter un module

1. Creer `src/modules/{kebab}/` avec controller, service, module, dto/
2. Enregistrer dans `src/app.module.ts`
3. Pas de modification a faire dans les guards globaux ni dans main.ts

---

## Nommage

| Element         | Convention                               | Exemple                               |
| --------------- | ---------------------------------------- | ------------------------------------- |
| Dossier module  | kebab-case                               | `src/modules/storage-location/`       |
| Fichiers        | kebab-case                               | `create-budget.dto.ts`                |
| Classes         | PascalCase                               | `BudgetController`, `CreateBudgetDto` |
| Services NestJS | `{Domain}Service`                        | `BudgetService`                       |
| Guards          | `{Name}Guard`                            | `JwtAuthGuard`, `DenyGuestGuard`      |
| DTOs entree     | `Create{Entity}Dto`, `Update{Entity}Dto` | `CreateBudgetDto`                     |
| DTOs reponse    | `{Entity}Dto`                            | `BudgetDto`                           |

---

## Controllers

### Pattern obligatoire

```typescript
@ApiTags('Nom affiché dans Swagger')
@ApiBearerAuth()
@Controller('resource-plural')       // kebab-case, pluriel
@UseGuards(JwtAuthGuard)             // JWT obligatoire sur toute la classe
export class MyController {
  constructor(private readonly myService: MyService) {}

  @Get()
  @ApiOperation({ summary: '...' })
  @ApiResponse({ status: 200, type: [MyDto] })
  async findAll(@CurrentUser() user: AuthUser): Promise<MyDto[]> { ... }

  @Post()
  @UseGuards(DenyGuestGuard)          // Interdit aux invites (GUEST) sur les writes
  @ApiOperation({ summary: '...' })
  @ApiResponse({ status: 201, type: MyDto })
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateMyDto): Promise<MyDto> { ... }
}
```

**Regles** :

- `JwtAuthGuard` toujours au niveau classe — jamais omis
- `DenyGuestGuard` sur chaque endpoint write (POST, PUT, PATCH, DELETE)
- `CurrentUser()` pour recuperer l'utilisateur authentifie
- Annotation Swagger `@ApiOperation` + `@ApiResponse` sur chaque endpoint
- **Jamais exposer un modele Prisma directement** — toujours mapper via une methode `toDto()`

### Mapping DTO explicite

```typescript
private toDto(entity: MyEntity): MyDto {
  const dto = new MyDto();
  dto.id = Number(entity.id);
  dto.name = entity.name;
  // ... mapper chaque champ explicitement
  return dto;
}
```

**Interdit** : `return entity as MyDto` ou spread `{ ...entity }`.

---

## DTOs

Les DTOs sont pilotes par Zod via `nestjs-zod` (AgDR-0065) — plus de
`class-validator` / `class-transformer`. Un schema `z.strictObject(...)` est la
source de verite : la classe DTO en est derivee par `createZodDto`, et le meme
schema alimente la generation OpenAPI via `@nestjs/swagger`.

```typescript
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { MyStatus } from '../../../common/enums';
import { isoDateString } from '../../../common/validation/zod-helpers';

export const CreateMySchema = z.strictObject({
  name: z.string().min(1).max(255).describe('...'),
  description: z.string().optional(),
  effectiveDate: isoDateString.optional(),
  participantIds: z.array(z.int()).optional(),
  status: z.enum(MyStatus).optional(),
});

export class CreateMyDto extends createZodDto(CreateMySchema) {}
```

**Regles** :

- Schema d'abord (`z.strictObject` — `strict` rejette les cles inconnues, equivalent de l'ancien `forbidNonWhitelisted`), puis `class CreateMyDto extends createZodDto(...)`
- Validateurs courants : `z.string().min(1)` (obligatoire non vide), `.max(N)` (longueur), `.optional()` (champ optionnel), `z.number()` / `z.int()`, `z.array(...)`
- `.describe('...')` porte la documentation OpenAPI (remplace `@ApiProperty({ description })`) — aucun decorator Swagger sur les champs
- Enums : `z.enum(MyStatus)` ou `MyStatus` est importe depuis `../../../common/enums` (re-export des enums Prisma, AgDR-0067) ; ne pas redefinir d'enum TypeScript local au DTO
- Dates : `isoDateString` depuis `common/validation/zod-helpers` (equivalent fidele de l'ancien `@IsDateString()`)
- Pipe global `AppValidationPipe` (`createZodValidationPipe`, AgDR-0065) — declare une fois dans `main.ts`, jamais a re-declarer ; il valide les DTOs `createZodDto` et mappe l'echec sur `BadRequestException` (`message: string[]`)

---

## Services

### Pattern obligatoire

```typescript
@Injectable()
export class MyService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(ownerId: bigint): Promise<MyEntity[]> {
    return this.prisma.myEntity.findMany({
      where: { ownerId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: bigint, ownerId: bigint): Promise<MyEntity> {
    const entity = await this.prisma.myEntity.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (!entity) throw new NotFoundException(`MyEntity ${id} introuvable`);
    return entity;
  }
}
```

**Regles** :

- Injection directe de `PrismaService` — pas de couche repository separee
- Les queries user-scoped incluent TOUJOURS `ownerId` dans le `where`
- Soft delete : `deletedAt: null` dans toutes les queries de lecture
- Lever des exceptions NestJS : `NotFoundException`, `ForbiddenException`, `ConflictException`, `BadRequestException`
- **Jamais lever une Error brute** — toujours une sous-classe de `HttpException`

### Pagination

Le service retourne une slice + le compte ; le controller la mappe vers
l'**enveloppe canonique AgDR-0076 `{ data, meta, links }`** via le helper `toPage`
(dans `src/common/dto/page.dto.ts`). Ne jamais renvoyer le shape Spring Data
historique `{ content, totalElements }` sur le fil.

```typescript
// service — slice + compte
async findPaged(ownerId: bigint, page: number, size: number): Promise<{ content: T[]; totalElements: number }> {
  const where = { ownerId, deletedAt: null };
  const [content, totalElements] = await this.prisma.$transaction([
    this.prisma.myEntity.findMany({ where, skip: page * size, take: size, orderBy: { createdAt: 'desc' } }),
    this.prisma.myEntity.count({ where }),
  ]);
  return { content, totalElements };
}

// controller — enveloppe canonique
return toPage(result.content.map(MyDto.from), {
  totalElements: result.totalElements,
  page,
  size,
});
```

- Page : 0-indexed
- Param URL : `page` et `size` (pas `offset`/`limit`)
- Réponse sur le fil (AgDR-0076) : `{ data: T[], meta: { totalElements, page, size, totalPages }, links: { self, next, prev } }`

### Recherche

- Param URL de recherche : toujours `query` (coherent avec le frontend)
- Filtre Prisma : `{ contains: query, mode: 'insensitive' }`

---

## Auth & Guards

| Guard                       | Usage                                                          |
| --------------------------- | -------------------------------------------------------------- |
| `JwtAuthGuard`              | JWT valide requis — a placer sur toutes les classes controller |
| `DenyGuestGuard`            | Bloque le role GUEST — a placer sur tous les endpoints write   |
| `ThrottlerBehindProxyGuard` | Rate limiting derriere proxy — endpoints auth uniquement       |

**Decorateur `CurrentUser()`** : extrait l'utilisateur depuis le JWT. Retourne un objet `AuthUser` avec `id`, `role`, `isGuest`, etc.

**Guest vs authentifie** :

- Guest : token JWT avec `role: 'GUEST'`, `isGuest: true`
- Authentifie : token JWT avec `role: 'USER'` ou `'ADMIN'`
- DenyGuestGuard leve 403 si `role === 'GUEST'`

---

## Gestion des erreurs

**GlobalExceptionFilter** (global, dans `src/common/filters/`) — RFC 9457 Problem
Details + extensions AgDR-0079 (`type` = URI dérivée du registre `ERROR_CODES`,
`code` machine-readable, `traceId` OTel, `params` optionnels) :

```json
{
  "type": "https://api.example.com/problems/resource-not-found",
  "title": "Not Found",
  "status": 404,
  "detail": "Budget 42 not found",
  "instance": "/api/v1/budgets/42",
  "code": "resource.not_found",
  "traceId": "…",
  "timestamp": "2026-04-21T10:00:00.000Z"
}
```

Le `type` n'est JAMAIS `about:blank` : c'est une URI `…/problems/<code-en-kebab>`
dérivée du `code` du registre canonique `ERROR_CODES` (AgDR-0079). Le frontend
i18n-traduit via ce `code` machine-readable ; `detail` reste en anglais.

**Codes Prisma mappes automatiquement** :

- `P2002` (unique constraint) → 409 Conflict
- `P2025` (record not found) → 404 Not Found

**Regles** :

- Ne jamais construire une reponse d'erreur manuellement — lever une exception NestJS
- Jamais exposer une stack trace dans la reponse (le filter s'en charge)
- `Content-Type: application/problem+json` automatique sur toutes les erreurs

---

## Logging

- **Pino** via `nestjs-pino` — jamais `console.*`
- **AuditLogInterceptor** global (dans `src/common/interceptors/`) — trace toutes les requetes (method, path, status, userId, ip, duration)
- **Redact Pino** configure dans `app.module.ts` — le corps des requetes n'est jamais logge (prevention de fuite de secrets)
- Injecter le logger : `@InjectPinoLogger(MyService.name) private readonly logger: PinoLogger`

---

## Swagger / OpenAPI

- Route : `/swagger` (actif en dev uniquement — desactive en prod via config)
- Schema OpenAPI genere dans `docs/openapi.json` (utilise par le frontend pour generer les types)
- **Obligatoire** sur chaque endpoint : `@ApiOperation({ summary: '...' })` + `@ApiResponse({ status: N, type: XxxDto })`
- **Obligatoire** sur chaque controller : `@ApiTags('...')` + `@ApiBearerAuth()`

---

## Configuration & environnement

- Variables d'environnement validees au demarrage via `src/config/env.validation.ts` (Zod, AgDR-0065/0069)
- **Jamais acceder a `process.env` directement dans un service** — injecter `ConfigService`
- Voir `apps/api/.env.example` pour la liste complete des variables

---

## ORM (Prisma)

- Schema source de verite : `prisma/schema.prisma`
- Migrations : `pnpm prisma migrate dev` (dev) / `pnpm prisma migrate deploy` (prod)
- Types generes : `src/generated/prisma/` — **NE PAS MODIFIER**
- `PrismaService` est le seul point d'acces a la base — pas de queries SQL brutes
- BigInt : les IDs Prisma sont `BigInt` — convertir en `Number` dans les DTOs de reponse

---

## Tests

- Framework : **Jest**, config dans `jest` dans `package.json` ou `jest.config.ts`
- Fichiers : `*.spec.ts` co-localises avec le fichier source
- Tests E2E : dans `test/` (NestJS default)
- Commande : `pnpm test` (watch), `pnpm test:cov` (couverture)
- Principe TDD : test-first sur logique métier (services, calculs), test-after acceptable sur glue (controllers, modules NestJS).

---

## API

- Prefixe global : `/api/v1/`
- Encoding : UTF-8, JSON
- Framework HTTP : **Express** (adaptateur NestJS par defaut) — types `Request`/`Response` depuis `express`
- CORS : configure dans `main.ts` via `CORS_ORIGINS` env var (liste separee par virgules)
- Cookies : httpOnly (JWT), geres par `cookie-parser`
