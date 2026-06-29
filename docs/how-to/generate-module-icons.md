# Generating OLS icons and logos

Operational guide for producing or completing the custom icon set for OLS modules.

## Why not Lucide

Lucide is a **generic** icon set (single-stroke mono line icons). Excellent for buttons/UI, but for identifying a _product_ (a module) it looks cheap: no differentiation, no recognisable "object", no OLS identity. Odoo, Infomaniak, Microsoft 365 all have custom illustrated icons per module → immediate quality signal.

**Decision**: we keep Lucide for fine UI (buttons, states, navigation), we replace **only the module icons** (hub cards) with a consistent custom set.

---

## Chosen tool: Recraft V4

- **Model**: `recraftv4`, style `vector_illustration`
- **Output**: native vector SVG (no raster), transparent background
- **API**: `POST https://external.api.recraft.ai/v1/images/generations`
- **Key**: variable `RECRAFT_API_KEY` — never commit.

Rejected alternatives: Ideogram V2 (PNG only), FLUX (raster), Midjourney (no API).

---

## Art direction

**Style**: flat vector illustration, transparent background, **no container** baked into the SVG. Microsoft Fluent Design as reference.

**Base prompt**:

```
flat vector icon, transparent background, no container, no outlines, no strokes,
no text, microsoft fluent icon style, solid fill only, bold simple shapes, maximum 3 elements,
```

**Palettes by identity**:

| Identity          | Modules                             | SVG palette                  |
| ----------------- | ----------------------------------- | ---------------------------- |
| **Atlas (Munin)** | bacteriology, mycology              | `#4A35A0 -> #9C7DFF` violet  |
| **Lab (Hugin)**   | all others (30 including phylogeny) | `#059669 -> #34D399` emerald |

> Phylogeny is **Hugin Lab** (emerald palette).

**API parameters**:

```python
{
    "prompt": BASE + object_description + ", " + palette,
    "style": "vector_illustration",
    "model": "recraftv4",
    "size": "1024x1024",
    "n": 1,
    "response_format": "url",
}
```

---

## Current set — 52 icons (32 module + 7 category + 12 security + 1 logo, May 2026)

Files in `icons-source/final-icons/` and `apps/web/public/module-icons/`.

### Atlas (Munin) — violet

| SVG file           | Feature      | svgIcon        |
| ------------------ | ------------ | -------------- |
| `bacteriology.svg` | bacteriology | `bacteriology` |
| `mycology.svg`     | mycology     | `mycology`     |
| `virology.svg`     | virology     | `virology`     |

### Lab (Hugin) — emerald

| SVG file               | Feature       | svgIcon            |
| ---------------------- | ------------- | ------------------ |
| `phylogeny.svg`        | phylogeny     | `phylogeny`        |
| `calendar.svg`         | calendar      | `calendar`         |
| `messaging.svg`        | chat          | `messaging`        |
| `notebook.svg`         | notebook      | `notebook`         |
| `mail.svg`             | mail          | `mail`             |
| `contact.svg`          | contacts      | `contact`          |
| `note.svg`             | notes         | `note`             |
| `quickshare.svg`       | quickshare    | `quickshare`       |
| `notification.svg`     | notifications | `notification`     |
| `organization.svg`     | organization  | `organization`     |
| `support.svg`          | support       | `support`          |
| `storage-location.svg` | storage       | `storage-location` |
| `supplier.svg`         | suppliers     | `supplier`         |
| `inventory.svg`        | inventory     | `inventory`        |
| `equipment.svg`        | equipment     | `equipment`        |
| `project.svg`          | projects      | `project`          |
| `reservation.svg`      | reservation   | `reservation`      |
| `meeting.svg`          | meeting       | `meeting`          |
| `budget.svg`           | budget        | `budget`           |
| `cell-culture.svg`     | cell-culture  | `cell-culture`     |
| `reference.svg`        | references    | `reference`        |
| `microplate.svg`       | microplate    | `microplate`       |
| `buffer-calc.svg`      | buffer-calc   | `buffer-calc`      |
| `biotools.svg`         | biotools      | `biotools`         |
| `validation.svg`       | validation    | `validation`       |
| `oos-alert.svg`        | oos-alert     | `oos-alert`        |
| `sop.svg`              | sop           | `sop`              |
| `cell-count.svg`       | cell-count    | `cell-count`       |
| `biblio-watch.svg`     | biblio-watch  | `biblio-watch`     |
| `video-call.svg`       | video-call    | `video-call`       |

---

## Current set — 7 category icons (May 2026)

Files in `icons-source/categories/` and `apps/web/public/module-icons/`.
Maps in `src/lib/module-registry/types.ts` → `CATEGORY_SVG_ICONS` (default) and
`CATEGORY_SVG_ICONS_LAB` (Lab override for the `sciences` category).

| SVG file                | Category                | Palette      |
| ----------------------- | ----------------------- | ------------ |
| `cat-sciences.svg`      | sciences                | violet Atlas |
| `cat-sciences-lab.svg`  | sciences (Lab override) | emerald Lab  |
| `cat-labo.svg`          | labo                    | emerald Lab  |
| `cat-outils.svg`        | outils                  | emerald Lab  |
| `cat-organisation.svg`  | organisation            | emerald Lab  |
| `cat-qualite.svg`       | qualite                 | emerald Lab  |
| `cat-communication.svg` | communication           | emerald Lab  |

---

## Landing-page security icons

`apps/web/public/module-icons/` also holds 12 `security-*.svg` files — 6 concepts
(`european`, `headers`, `https`, `jwt`, `rgpd`, `sanitization`), each in a light and a
`-dark` variant. They are consumed by the marketing landing page
(`src/pages/landing/sections/security-section.tsx`), not by the module hub, so they are
out of scope for the per-module icon workflow above.

---

## Platform logos (May 2026)

Files in `icons-source/logos/`. Concept: **pair of ravens** (Munin and Hugin, Odin's two ravens).

| File                   | Description                                    | Status          |
| ---------------------- | ---------------------------------------------- | --------------- |
| `munin-logo-raven.svg` | Munin Atlas — violet raven                     | selected option |
| `munin-logo-atom.svg`  | Atom alternative (rejected — looks like React) | —               |
| `hugin-logo-raven.svg` | Hugin Lab — emerald raven                      | selected option |
| `hugin-logo-flask.svg` | Flask alternative                              | —               |

**Typical logo prompt**:

```
flat vector logo mark, transparent background, no outlines, no strokes, no text,
microsoft fluent icon style, solid fill only, bold simple shapes,
a bold raven bird silhouette facing [left|right], single large wing spread upward,
minimal abstract shape, smooth [violet|emerald] gradient fill
```

---

## React integration (modules)

SVGs in `apps/web/public/module-icons/` (served statically via Vite public/).

Field in `ModuleDefinition`:

```typescript
// src/lib/module-registry/types.ts
svgIcon?: string;  // SVG name without extension, resolved via /module-icons/{svgIcon}.svg
```

Hub card rendering (`src/components/modules/layout/dashboard-page-template.tsx`):

```tsx
const iconNode = module.svgIcon ? (
  <img src={`/module-icons/${module.svgIcon}.svg`} alt="" aria-hidden className="h-9 w-9" />
) : (
  <DynamicIcon name={module.icon} className="h-full w-full" strokeWidth={1.5} />
);
// FeatureCard receives iconWrapperClassName="flex" to lift the h-6 w-6 constraint
```

---

## Adding an icon for a new module

1. Choose the palette (violet Atlas or emerald Lab).
2. Call the Recraft API (script below).
3. Review in `icons-source/final-icons/review.html` (serve with `python -m http.server 8773`).
4. Copy to `apps/web/public/module-icons/<name>.svg`.
5. Add `svgIcon: '<name>'` in `src/features/<module>/definition.ts`.
6. Verify in the hub locally.

**One-shot script**:

```python
import json, urllib.request

KEY = "<RECRAFT_API_KEY>"
BASE = ("flat vector icon, transparent background, no container, no outlines, no strokes, "
        "no text, microsoft fluent icon style, solid fill only, bold simple shapes, "
        "maximum 3 elements, ")
EMERALD = "smooth emerald to teal gradient fill #059669 to #34D399"
VIOLET  = "smooth violet to purple gradient fill #4A35A0 to #9C7DFF"

body = json.dumps({
    "prompt": BASE + "<object_description>, " + EMERALD,
    "style": "vector_illustration", "model": "recraftv4",
    "size": "1024x1024", "n": 1, "response_format": "url",
}).encode()
req = urllib.request.Request(
    "https://external.api.recraft.ai/v1/images/generations", data=body,
    headers={"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"},
    method="POST"
)
with urllib.request.urlopen(req, timeout=60) as resp:
    url = json.loads(resp.read())["data"][0]["url"]
with urllib.request.urlopen(
    urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
) as r:
    open("output.svg", "wb").write(r.read())
```

Success rate: ~80% on first try. If there is an issue, re-run with an alternative metaphor or add "extremely simple", "maximum 2 shapes".

---

## Progress status

| Task                                    | Status | Date       |
| --------------------------------------- | ------ | ---------- |
| Set of 37 module icons                  | done   | 2026-05-06 |
| React hub cards integration             | done   | 2026-05-06 |
| Munin/Hugin logos (4 options generated) | done   | 2026-05-06 |
| 7 category icons (cat-\*.svg)           | done   | 2026-05-07 |
| Classic sidebar category integration    | done   | 2026-05-07 |
| Munin logo finalised and integrated     | done   | 2026-05-06 |
| Hugin logo finalised and integrated     | done   | 2026-05-06 |
| Landing page update                     | todo   | —          |
