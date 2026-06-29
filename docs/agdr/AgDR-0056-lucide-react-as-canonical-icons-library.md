---
id: AgDR-0056
timestamp: 2026-05-07T14:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: ISC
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

# `lucide-react` as the canonical icons library (shadcn/ui default)

> In the context of a React + shadcn/ui paved-road needing an icons library, where lucide-react is icons library and the shadcn/ui default, I decided lucide-react as icons library, to achieve shadcn-aligned icon coverage with tree-shakeable imports, accepting lucide's smaller icon set vs Material/Heroicons.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`lucide-react`** | shadcn default; ~1700 icons ISC; per-icon ESM tree-shaking; React 19 OK; 0 tokens | None for our context |
| `@radix-ui/react-icons` | From shadcn primitive vendor | shadcn migrated away (#5837); ~300 icons; dormant |
| Heroicons (Tailwind Labs) | Tailwind-house aesthetic | ~300 icons → gap forces 2nd set; not shadcn default |
| Phosphor (`@phosphor-icons/react`) | Multiple weights (regular/bold/duotone) | shadcn opt-in not default; aesthetic preference token cost |
| Tabler Icons | Large free set | shadcn opt-in not default |
| `react-icons` | Wraps 30+ sets | Tree-shaking historically broken (#574); multi-set audit liability |
| Font Awesome React | Mature | Pro paid; free limited; clash AgDR-0003 |
| `@mui/icons-material` | Material Design | Aesthetic clash shadcn/Tailwind; MUI peer deps |
| Barrel `import *` | Convenience | Defeats tree-shaking (~700 KB) |

## Decision

Adopt the following icons stack (paved road v1) **because** Lucide is already the shadcn `components.json` default (`"iconLibrary": "lucide"`) — every shadcn block snippet copy-pasted via the CLI imports from `lucide-react`, so picking anything else means rewriting every snippet at adoption time (innovation token cost with zero functional gain). 0 tokens, zero new vendor.

### 1. Install (already transitive via shadcn `init`)

```bash
pnpm add lucide-react
# components.json (per AgDR-0047) already has:
# {
# "iconLibrary": "lucide"
# }
```

### 2. Per-icon import + accessible usage

```tsx
// Decorative icon next to text label
import { Check } from 'lucide-react';

<button>
 <Check aria-hidden className="size-4" />
 Save
</button>

// Icon-only button — MUST have aria-label
import { X } from 'lucide-react';

<button aria-label="Close" onClick={onClose}>
 <X aria-hidden className="size-4" />
</button>
```

### 3. ESLint guardrail (no barrel imports)

```ts
// eslint.config.ts (add to existing config per AgDR-0025)
{
 rules: {
 'no-restricted-syntax': [
 'error',
 {
 selector: "ImportDeclaration[source.value='lucide-react'] ImportNamespaceSpecifier",
 message: "Barrel import from lucide-react defeats tree-shaking. Import each icon by name: import { Check, X } from 'lucide-react'.",
 },
 ],
 },
},
```

### 4. Sizing via Tailwind `size-N` only

NEVER use `<Icon width={16} height={16} />` — use `className="size-4"` (Tailwind v4 utility = `width: 1rem; height: 1rem`) so icons reuse design tokens per AgDR-0042.

### 5. Trip wires documented

- **Phosphor (`@phosphor-icons/react`) scoped to `/scenes/marketing/**` ONLY** when marketing pages need duotone / fill weights Lucide cannot express (1 token spend + AgDR revision scoped to that route, NOT global migration)
- **One-off inline SVG** for missing brand/social glyphs (Lucide gaps are rare in 1700 icons; prefer inline SVG over importing a second library for a single glyph)
- **Reopen decision** when product UI (not marketing) needs >2 weights per glyph — at that point evaluate Phosphor as global replacement or as second set

## Consequences

### Cost

Lucide ISC = **€0/mo**. Zero new vendor (already transitive via shadcn AgDR-0047).

### Anti-patterns explicitly forbidden

- Barrel `import * as Icons from 'lucide-react'` (defeats tree-shaking, ships ~700 KB)
- Inline icon sizing via `width`/`height` props instead of Tailwind `size-N`
- Mixing icon libraries across the app (one canonical = Lucide; trip wire scoped)
- Icon-only buttons without `aria-label` (WCAG AA failure per AgDR-0141)
- Decorative icons without `aria-hidden` (screen reader announces "image")
- Adopting `react-icons` (audit liability + tree-shaking)
- Adopting `@mui/icons-material` (Material clash shadcn aesthetic)

### Token budget

McKinley innovation tokens spent: **0**. Lucide is shadcn default = transitively committed via AgDR-0047.

## Baseline & Deviations

**Baseline:** [shadcn/ui — November 2024 Icons changelog (Lucide as default)](https://ui.shadcn.com/docs/changelog/2024-11-icons) + [Lucide for React guide](https://lucide.dev/guide/packages/lucide-react) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260515095356/https://ui.shadcn.com/docs/changelog/2024-11-icons
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **shadcn `components.json` ships `"iconLibrary": "lucide"`** — adopted as-is; no override
- **Per-icon named imports** (`import { Check, X } from 'lucide-react'`) — matches Lucide React guide verbatim "Only the icons you import are included in your final bundle"
- **`aria-hidden` on decorative icons next to text** — matches Lucide a11y guide (icons render inline SVG and pass-through ARIA props)
- **`aria-label` on icon-only buttons** — matches Lucide a11y guide + WCAG 2.2 SC 1.1.1 Non-text Content
- **Tailwind `size-N` utility for sizing** (`<Check className="size-4" />`) — matches shadcn/Tailwind v4 documented sizing pattern, reuses design tokens
- **ESLint `no-restricted-syntax` blocking `ImportNamespaceSpecifier`** from `lucide-react` — enforces the tree-shaking requirement documented in the Lucide guide

## Artifacts

- shadcn `components.json` (per AgDR-0047) with `"iconLibrary": "lucide"`
- Lucide consumed across: `apps/web/src/components/ui/*` (shadcn primitives), `apps/web/src/scenes/**/components/*` (per AgDR-0046 scenes pattern)
- ESLint guardrail: `eslint.config.ts` (`no-restricted-syntax` blocking namespace import from `lucide-react`)
- Storybook (if adopted later): icon catalogue browser via Lucide's official `lucide.dev/icons` (no in-repo catalogue needed)

External sources:

- [shadcn/ui — November 2024 Icons changelog (Lucide as default)](https://ui.shadcn.com/docs/changelog/2024-11-icons)
- [Lucide for React guide (per-icon tree-shaking)](https://lucide.dev/guide/packages/lucide-react)
- [lucide-react on npm](https://www.npmjs.com/package/lucide-react)
- [Lucide React 19 discussion #2234](https://github.com/lucide-icons/lucide/discussions/2234)
- [shadcn-ui/ui issue #5837 (Radix → Lucide migration)](https://github.com/shadcn-ui/ui/issues/5837)
- [shadcn-ui/ui discussion #2603 (react-icons vs Lucide)](https://github.com/shadcn-ui/ui/discussions/2603)
- [react-icons tree-shaking issue #574](https://github.com/react-icons/react-icons/issues/574)
- [Heroicons (Tailwind Labs)](https://heroicons.com/)
- [Phosphor Icons React](https://github.com/phosphor-icons/react)
- [WCAG 2.2 — Non-text Content (1.1.1)](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html)
