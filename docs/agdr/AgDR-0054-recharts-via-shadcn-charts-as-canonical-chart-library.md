---
id: AgDR-0054
timestamp: 2026-05-07T12:00:00Z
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

# Recharts v3 via shadcn/ui Charts as the canonical charts library

> In the context of a React + Tailwind + shadcn/ui paved-road needing a charts library, where Recharts via shadcn/ui Charts is React charting library with first-class shadcn integration, I decided Recharts via shadcn Charts as chart library, to achieve shadcn-aligned charts, accepting Recharts's older SVG-only rendering vs canvas-based alternatives.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Recharts v3 via shadcn/ui Charts** | Native shadcn integration; Tailwind `--chart-N` CSS variables; SVG a11y; React 19 stable; PostHog production endorsement; 0 tokens | SVG DOM degrades >100k points (trip wire ECharts) |
| Tremor npm | Polished defaults | **Maintenance mode since Jan 2025**; pivot to copy-paste; migration debt |
| Chart.js / react-chartjs-2 | Mature, widely used | Canvas rendering = WCAG AA failure; zero shadcn alignment |
| visx v4 (Airbnb) | TypeScript-first | v4 alpha May 2026, no stable React 19; v3 only primitives |
| Nivo | Polished | Emotion CSS-in-JS clash Tailwind; no shadcn alignment |
| Apache ECharts | Feature-rich (geo, 3D) | Canvas a11y; ~900 KB; no shadcn integration |
| D3 raw | Full control | Every chart bespoke; innovation token prohibitive |

## Decision

Adopt the following charts stack (paved road v1) **because** consuming Recharts via shadcn Charts wrappers gives WCAG-compatible SVG rendering, native Tailwind design-token integration, React 19 stable support, and production B2B SaaS validation (PostHog example) — all transitively via the already-committed shadcn ecosystem (zero new ecosystem, 0 innovation tokens).

### 1. Install via shadcn CLI

```bash
pnpm dlx shadcn@latest add chart
# then per chart variant
pnpm dlx shadcn@latest add chart-area-default
pnpm dlx shadcn@latest add chart-bar-default
pnpm dlx shadcn@latest add chart-line-default
pnpm dlx shadcn@latest add chart-pie-donut
```

Chart files copied into `apps/web/src/components/ui/chart.tsx` (owned, editable).

### 2. Mandatory `ChartConfig` per chart

```ts
// apps/web/src/components/dashboards/revenue-chart.tsx
import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts';
import {
 ChartConfig,
 ChartContainer,
 ChartTooltip,
 ChartTooltipContent,
} from '@/components/ui/chart';

const chartConfig = {
 mrr: { label: 'MRR (€)', color: 'var(--chart-1)' },
 arr: { label: 'ARR (€)', color: 'var(--chart-2)' },
} satisfies ChartConfig;

export function RevenueChart({ data }: { data: RevenuePoint[] }) {
 return (
 <ChartContainer config={chartConfig} className="h-72 w-full">
 <BarChart data={data}>
 <CartesianGrid vertical={false} />
 <XAxis dataKey="month" tickLine={false} axisLine={false} />
 <ChartTooltip content={<ChartTooltipContent />} />
 <Bar dataKey="mrr" fill="var(--color-mrr)" radius={4} />
 <Bar dataKey="arr" fill="var(--color-arr)" radius={4} />
 </BarChart>
 </ChartContainer>
 );
}
```

`label` + `color` per series: TypeScript enforces it via `satisfies ChartConfig`.

### 3. Tailwind theme tokens only

`apps/web/src/index.css` (AgDR-0042 Tailwind v4):

```css
@theme {
 --chart-1: oklch(0.646 0.222 41.116);
 --chart-2: oklch(0.6 0.118 184.704);
 --chart-3: oklch(0.398 0.07 227.392);
 --chart-4: oklch(0.828 0.189 84.429);
 --chart-5: oklch(0.769 0.188 70.08);
}
```

NEVER hardcoded hex in chart files. Light/dark theme switch via `@variant dark` redefines tokens.

### 4. Accessibility tested via Playwright a11y

Per AgDR-0115 Playwright + AgDR-0141 WCAG 2.2 AA: every chart page in scenes (per AgDR-0046) gets an `axe-core` Playwright assertion + keyboard-tab navigation through tooltip/legend.

### 5. Trip wires documented

- **Apache ECharts** when dataset >~100k data points (SVG DOM degrades) OR geographic maps / 3D / sankey-with-100+-nodes / Treemap-XL needs (1 token spend + AgDR revision scoped to that one chart, not global migration)
- **visx v3** when bespoke viz that shadcn+Recharts composition cannot express (e.g., custom force-directed graph, hex-binning) — primitives only, every viz hand-built (1 token spend + AgDR revision)
- **D3 raw** never adopted directly; only via visx v3 if reached

## Consequences

### Cost

Recharts MIT + shadcn MIT = **€0/mo**. Zero new vendor relationship. Bundle weight already accounted for via shadcn AgDR-0047.

### Anti-patterns explicitly forbidden

- Importing raw Recharts components without `<ChartContainer>` wrapper (skips design system + a11y defaults)
- Hardcoded hex color in chart files (must use `--chart-N` CSS variables)
- Adopting Tremor `npm` package (maintenance mode since Jan 2025)
- Adopting Chart.js (Canvas a11y fails AgDR-0004)
- Adopting Apache ECharts globally without trip-wire justification
- Mixing chart libraries across the app (one canonical = Recharts via shadcn)

### Token budget

McKinley innovation tokens spent: **0**. Recharts transitively bundled via shadcn (AgDR-0047); React + Tailwind + TypeScript already committed; zero new ecosystem.

## Baseline & Deviations

**Baseline:** [shadcn/ui Charts module (built on Recharts)](https://ui.shadcn.com/charts) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20250515135715/https://ui.shadcn.com/charts
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Install via shadcn CLI** (`pnpm dlx shadcn@latest add chart` + per-variant `chart-area-default` / `chart-bar-default` / etc.) — matches shadcn documented installation flow verbatim
- **Consumption via shadcn wrappers** (`<ChartContainer>`, `<ChartTooltip>`, `<ChartTooltipContent>`, `<ChartLegend>`) — never raw `recharts` components in feature code, matching shadcn philosophy "components own the source"
- **Mandatory `ChartConfig` typed via `satisfies ChartConfig`** with `label` + `color` per series — matches shadcn Charts type-safety guidance for screen-reader series names and theme tokens
- **Tailwind `--chart-1..--chart-5` CSS variables** declared in `@theme` block — matches shadcn theming convention for light/dark switch via `@variant dark`
- **No hardcoded hex colors** in chart files — enforced consumption of design tokens, matching shadcn Tailwind v4 alignment
- **ESLint guardrail** restricting raw `recharts` imports to `apps/web/src/components/ui/chart.tsx` only — enforces wrapper-only consumption pattern documented by shadcn

## Artifacts

- Shadcn chart primitives: `apps/web/src/components/ui/chart.tsx` (copied via `shadcn@latest add chart`)
- Per-feature chart components: `apps/web/src/scenes/<scene>/components/*-chart.tsx` (per AgDR-0046 scenes pattern)
- Tailwind theme tokens: `apps/web/src/index.css` (`--chart-1..--chart-5` per theme)
- Playwright a11y assertions: `apps/web/e2e/charts.spec.ts` (per AgDR-0115)
- Lint rule: `eslint.config.ts` rule forbidding `import * from 'recharts'` outside `apps/web/src/components/ui/chart.tsx` (enforce shadcn-wrapper-only consumption)

External sources:

- [shadcn/ui Charts module (built on Recharts)](https://ui.shadcn.com/charts)
- [Recharts — official site (v3 React 19 support)](https://recharts.org/)
- [PostHog shadcn-charts production example](https://github.com/PostHog/posthog-shadcn-charts-example)
- [Tremor npm package maintenance-mode notice (pivot to copy-paste)](https://tremor.so/docs/getting-started/installation)
- [Chart.js accessibility limitations (Canvas only `aria-label`)](https://www.chartjs.org/docs/latest/general/accessibility.html)
- [visx (Airbnb) — primitives, no high-level charts](https://airbnb.io/visx/)
- [Apache ECharts (Canvas, ~900 KB minzipped)](https://echarts.apache.org/en/index.html)
- [Vercel templates filter "Charts" (shadcn-Recharts dominant)](https://vercel.com/templates?type=charts)
