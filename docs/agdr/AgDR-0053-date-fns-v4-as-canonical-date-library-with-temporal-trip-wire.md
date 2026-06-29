---
id: AgDR-0053
timestamp: 2026-05-08T02:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/frontend/apps/web/package.json
    sha256: da3a8a6bc0fd8e4375b856bd8e45b277e39007d6b30d0603b9f8bf0413d06f71
---

# date-fns v4 as the canonical date/time library with Temporal API trip wire

> In the context of a TypeScript paved-road needing a date/time library, I decided date-fns v4 as date library, to achieve tree-shakeable functional date utilities, accepting Temporal migration when browser support matures.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **date-fns v4 + `@date-fns/tz`** | Already bundled via shadcn (zero duplication); 33M weekly DL highest; tree-shakable per-function; native TS types; Zod-friendly; future Temporal migration easy via boundary code | Bundle ~12-15 KB (acceptable per AgDR-0142); requires `@date-fns/tz` companion for IANA zones |
| Day.js + plugins | Smallest core (~2 KB); Moment-ish API | TS plugin friction (module augmentation); doubles bundle alongside shadcn-bundled date-fns; plugin registration ceremony |
| Luxon | Best Intl-driven timezone story | ~22 KB no tree-shake; ~14M DL bus-factor; doubles bundle alongside shadcn |
| Temporal API native-only | Stage 4 standard; designed correctly | Safari/JSC not shipped May 2026; polyfill ~40 KB; trip wire when Safari ships |
| Native `Date` only | Zero deps | Mutable; parsing UB; no IANA zones; error-prone arithmetic |
| Moment.js | Legacy familiarity | Formal maintenance mode since Sept 2020; 70+ KB monolith |
| 2 libraries (Day.js + date-fns transitive) | "Best of both" | Bundle duplication anti-pattern; cognitive split |

## Decision

Adopt the following date/time stack (paved road v1) **because** date-fns v4 is transitively bundled via shadcn/ui Calendar (AgDR-0047) → react-day-picker v9, AND has highest adoption (33M weekly DL), AND choosing anything else doubles the date footprint, AND boundary code design preserves future Temporal migration optionality without API churn:

### 1. Canonical library: date-fns v4

```typescript
// apps/web/src/lib/dates.ts
import { format, parseISO, addDays, differenceInDays } from 'date-fns';
import { tz } from '@date-fns/tz'; // IANA timezone companion

export function formatInUserTz(iso: string, locale: Locale, timezone: string): string {
 return format(parseISO(iso), 'PPpp', { in: tz(timezone), locale });
}
```

### 2. Wire format: ISO-8601 with offset (`z.iso.datetime`)

```typescript
// packages/contracts/src/schemas/event.ts
import { z } from 'zod';

export const EventSchema = z.object({
 id: z.string().uuid(),
 startsAt: z.iso.datetime({ offset: true }), // RFC 3339 with timezone offset
 endsAt: z.iso.datetime({ offset: true }),
});
```

### 3. Storage: Postgres `timestamptz` via Prisma (per AgDR-0083/0084)

```prisma
model Event {
 id String @id @default(uuid) @db.Uuid
 startsAt DateTime @map("starts_at") @db.Timestamptz(6)
 endsAt DateTime @map("ends_at") @db.Timestamptz(6)
}
```

Prisma returns native `Date` at the boundary; immediately wrap in date-fns helpers in services.

### 4. Locale loading via react-i18next

```typescript
// apps/web/src/lib/date-locale.ts
import { enUS, fr, de, es } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

const localeMap = { en: enUS, fr, de, es };

export function useDateLocale() {
 const { i18n } = useTranslation();
 return localeMap[i18n.language as keyof typeof localeMap] ?? enUS;
}
```

Per-locale imports = tree-shakable, no all-locales bundle penalty.

### 5. Boundary code design (Temporal migration ready)

All date manipulation flows through `apps/web/src/lib/dates.ts` + `apps/api/src/lib/dates.ts` helpers — NEVER `new Date` directly in business logic. When Temporal ships Safari + react-day-picker drops date-fns, replace helper internals (boundary remains stable).

### 6. Trip wires documented

- **Temporal API native** when (a) Safari/JSC ships Temporal AND (b) react-day-picker v10+ drops date-fns dependency → migrate helpers internals to `Temporal.ZonedDateTime`/`Temporal.PlainDate`/`Temporal.Instant`; boundary unchanged
- **Luxon** if heavy timezone-math becomes dominant workload (e.g., scheduling across 50+ time zones with DST edge cases) — only as targeted module replacement, not full app migration
- **`@js-temporal/polyfill`** if Temporal needed before Safari ships AND bundle penalty acceptable

## Consequences

### Anti-patterns explicitly forbidden

- `new Date` direct in business logic (use date-fns helpers)
- Native Date arithmetic (`+`, `-`, `getTime` math) — use date-fns `addDays`, `differenceInDays`
- Moment.js / `moment-timezone` import (legacy)
- Day.js or Luxon alongside shadcn date-fns (bundle duplication)
- Native `Date.parse` (parsing UB per ECMAScript)
- Multiple date libraries in same bundle
- Server-side timezone math without explicit IANA zone (use `@date-fns/tz`)

### Token budget

McKinley innovation tokens spent: **0**. date-fns transitively bundled via AgDR-0047 shadcn; `@date-fns/tz` MIT OSS; zero new boundary token.

## Baseline & Deviations

**Baseline:** [date-fns v4 — IANA timezone via @date-fns/tz](https://blog.date-fns.org/v40-with-time-zone-support/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260212085708/https://blog.date-fns.org/v40-with-time-zone-support/
**SourceTier:** vendor-blog
**Alignment:** Full

**Verified aspects:**
- **Per-function ESM imports** for tree-shaking (`import { format, parseISO } from 'date-fns'`) — matches date-fns v4 verbatim guidance "Only the icons you import are included in your final bundle" equivalent
- **`@date-fns/tz` companion** for IANA timezone math via the `in: tz('Europe/Paris')` option — aligned with v4 release notes adopting the new option-based timezone API
- **Per-locale imports** (`date-fns/locale/fr`, `enUS`, etc.) wired through react-i18next per AgDR-0051, matching date-fns docs' locale tree-shaking guidance
- **Immutable native `Date` at boundaries only** (Prisma return type), wrapped immediately in date-fns helpers — aligned with date-fns positioning as a "function-set over native Date"
- **ISO-8601 with offset wire format** via `z.iso.datetime({ offset: true })` (RFC 3339) — date-fns parses/formats this canonically via `parseISO`/`formatISO`

## Artifacts

- Boundary helpers: `apps/web/src/lib/dates.ts`, `apps/api/src/lib/dates.ts`
- Locale resolver: `apps/web/src/lib/date-locale.ts`
- Wire schemas: `packages/contracts/src/schemas/*.ts` (`z.iso.datetime({ offset: true })`)
- Prisma schema: `timestamptz` columns (per AgDR-0084)

External sources:

- [date-fns (canonical)](https://date-fns.org/)
- [date-fns v4 release (IANA timezone via @date-fns/tz)](https://blog.date-fns.org/v40-with-time-zone-support/)
- [@date-fns/tz npm](https://www.npmjs.com/package/@date-fns/tz)
- [react-day-picker v9 — date-fns bundled](https://daypicker.dev/upgrading)
- [shadcn/ui Calendar (uses react-day-picker v9)](https://ui.shadcn.com/docs/components/calendar)
- [TC39 proposal-temporal (Stage 4)](https://github.com/tc39/proposal-temporal)
- [Node.js 26.0.0 release notes (Temporal default May 5 2026)](https://nodejs.org/en/blog/release/v26.0.0)
- [Help Net Security — Node.js 26 Temporal default](https://www.helpnetsecurity.com/2026/05/07/node-js-26-released/)
- [@js-temporal/polyfill](https://github.com/js-temporal/temporal-polyfill)
- [Moment.js — Project status (maintenance mode Sept 2020)](https://momentjs.com/docs/#/-project-status/)
- [Day.js](https://day.js.org/)
- [Luxon](https://moment.github.io/luxon/)
- [Bloomberg JS blog — Temporal 9-year journey](https://bloomberg.github.io/js-blog/post/temporal/)
- [Zod v4 — z.iso.datetime](https://zod.dev/?id=isodatetime)
- [npmtrends — date-fns vs dayjs vs luxon vs moment](https://www.npmtrends.com/date-fns-vs-dayjs-vs-luxon-vs-moment)
