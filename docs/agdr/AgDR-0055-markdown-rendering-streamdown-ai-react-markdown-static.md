---
id: AgDR-0055
timestamp: 2026-05-07T13:00:00Z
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
    config: templates/frontend/apps/web/src/components/markdown/markdown-renderer.tsx
    sha256: 4d1db7fd245d5ea3a59f0eb5da8b0be59de460d5ea66739d21e436295b07561a
---

# Markdown rendering stack — `streamdown` v2 (AI streaming) + `react-markdown` v10 (UGC + static) + `shiki` (code) + `@tailwindcss/typography` (styling)

> In the context of a paved-road rendering markdown in two contexts, where streamdown v2 handles AI streaming and react-markdown v10 handles static, I decided streamdown + react-markdown as the markdown rendering stack, to achieve specialized rendering per context, accepting two-library maintenance.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`streamdown` v2 (AI streaming) + `react-markdown` v10 (UGC/static)** | Production-verified split (Vercel ai-chatbot ships streamdown, no react-markdown); safe-by-default; Tailwind aligned; ≤1 token | Two components to maintain; streamdown lock-in (mitigated by drop-in API) |
| Single `react-markdown` for both | One lib, 0 tokens | Tears on streamed half-tokens; teams reinvent buffering wrappers poorly |
| Single `streamdown` for both | One lib | Younger, less battle-tested for non-AI UGC; `rehype-harden` not needed for trusted static docs |
| MDX (`@mdx-js/react`) | Rich docs (component-in-markdown) | Executes JSX → unsafe UGC; overkill tooltips; our docs are `.md` not `.mdx` |
| `marked` | Mature, fast | Vanilla JS, forces unsafe HTML injection + manual DOMPurify |
| `markdown-it` | Plugins ecosystem | Same unsafe HTML injection foot-gun |
| `micromark` direct | Low-level CommonMark | Wrong abstraction (react-markdown internal) |
| Custom react-markdown + buffer wrapper | Stays on react-markdown only | Reinvents streamdown poorly; every 2025 blog post got it wrong |
| Canvas renderer | N/A | WCAG AA failure (AgDR-0141) |

## Decision

Adopt the following markdown rendering stack (paved road v1) **because** the production-verified Vercel `ai-chatbot` template confirms react-markdown alone is insufficient for streamed AI output (token tearing) while remaining the boring incumbent for trusted static + UGC paths — splitting by surface buys streaming safety at a half-token cost while keeping every other property (safe-by-default, Tailwind aligned, WCAG-compatible DOM, 0 new vendor relationship since Vercel AI SDK already adopted per AgDR-0174).

### 1. Install

```bash
pnpm add react-markdown remark-gfm rehype-sanitize streamdown shiki @tailwindcss/typography
```

### 2. Surface-routed renderer components

```tsx
// apps/web/src/components/markdown/markdown-renderer.tsx
// Static + UGC paths. Safe-by-default (no raw HTML).
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';

export function MarkdownRenderer({ children }: { children: string }) {
 return (
 <div className="prose prose-sm dark:prose-invert max-w-none">
 <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
 {children}
 </ReactMarkdown>
 </div>
 );
}
```

```tsx
// apps/web/src/components/markdown/streamdown-renderer.tsx
// AI-streamed paths only. Tolerates incomplete syntax during stream.
import { Streamdown } from 'streamdown';

export function StreamdownRenderer({ children }: { children: string }) {
 return (
 <div className="prose prose-sm dark:prose-invert max-w-none">
 <Streamdown>{children}</Streamdown>
 </div>
 );
}
```

```tsx
// apps/web/src/components/markdown/trusted-markdown-renderer.tsx
// DOCS ONLY. Allows raw HTML for in-repo authored docs. NEVER for UGC.
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';

export function TrustedMarkdownRenderer({ children }: { children: string }) {
 return (
 <div className="prose prose-sm dark:prose-invert max-w-none">
 <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
 {children}
 </ReactMarkdown>
 </div>
 );
}
```

### 3. Tailwind v4 typography plugin

```css
/* apps/web/src/index.css */
@import 'tailwindcss';
@plugin '@tailwindcss/typography';
```

### 4. ESLint guardrails

```ts
// eslint.config.ts (add to existing config per AgDR-0025)
{
 rules: {
 'react/no-danger': 'error',
 },
},
{
 files: ['apps/web/src/**/*.{ts,tsx}'],
 ignores: ['apps/web/src/scenes/ai/**', 'apps/web/src/components/markdown/streamdown-renderer.tsx'],
 rules: {
 'no-restricted-imports': ['error', { paths: [{ name: 'streamdown', message: 'Use <StreamdownRenderer> only inside AI scenes (apps/web/src/scenes/ai/**).' }] }],
 },
},
{
 files: ['apps/web/src/**/*.{ts,tsx}'],
 ignores: ['apps/web/src/components/markdown/trusted-markdown-renderer.tsx'],
 rules: {
 'no-restricted-imports': ['error', { paths: [{ name: 'rehype-raw', message: 'rehype-raw is restricted to <TrustedMarkdownRenderer> (in-repo authored docs only). Never use on UGC.' }] }],
 },
},
```

### 5. Trip wires documented

- **AgDR-0055a "Code highlighting standalone"** when in-app code editor / non-markdown code display surface emerges (e.g., admin SQL console, JSON viewer) — at that point evaluate Monaco / CodeMirror / Prism standalone separately
- **`react-markdown` fallback for streaming** if Vercel `streamdown` stalls (>6 months no release OR repo archive) — drop-in API swap + small token buffer wrapper (mechanical migration)
- **MDX adoption** if marketing pages with embedded React components emerge (separate scope from app paved road)
- **`@streamdown/math` and `@streamdown/mermaid`** opt-in per scene only when needed (avoid blanket bundle weight)

## Consequences

### Cost

react-markdown MIT + streamdown MIT + shiki MIT + @tailwindcss/typography MIT = **€0/mo**. Zero new vendor relationship (Vercel AI SDK already adopted per AgDR-0174).

### Anti-patterns explicitly forbidden

- Single renderer for both AI-streamed and static surfaces (streaming tears on half-tokens)
- Unsafe HTML injection anywhere outside the three vetted renderer files (`react/no-danger = error`)
- `rehype-raw` outside `<TrustedMarkdownRenderer>` (UGC HTML injection risk)
- `streamdown` import outside AI scenes (per AgDR-0046 scenes pattern)
- Bespoke typography CSS instead of `prose` class (`@tailwindcss/typography` is canonical)
- MDX for UGC (executes JSX = arbitrary code)
- marked / markdown-it / micromark direct (forces unsafe HTML pattern in React)
- Canvas-based markdown renderer (WCAG AA failure)
- Custom token-buffer wrapper around react-markdown (reinvents streamdown poorly)

### Token budget

McKinley innovation tokens spent: **≤1**. streamdown is the only non-zero token (~9 months mature May 2026, drop-in API mitigates lock-in); react-markdown + shiki + @tailwindcss/typography = 0 tokens each.

## Baseline & Deviations

**Baseline:** [remarkjs/react-markdown — security model](https://github.com/remarkjs/react-markdown#security) + [vercel/streamdown](https://github.com/vercel/streamdown) + [vercel/ai-chatbot template](https://github.com/vercel/ai-chatbot) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260426211015/https://github.com/remarkjs/react-markdown
**SourceTier:** community-repo
**Alignment:** Full

**Verified aspects:**
- **`react-markdown` v10 + `remark-gfm` + `rehype-sanitize`** for static + UGC paths — matches react-markdown README security guidance verbatim ("does not use innerHTML… parses to syntax tree → virtual DOM") and `rehype-sanitize` documented as the canonical sanitizer
- **`streamdown` for AI-streamed surfaces** — matches Vercel `ai-chatbot` official template which ships streamdown + `@streamdown/*` companions and explicitly excludes `react-markdown` for streaming
- **`@tailwindcss/typography` v0.5.x with `prose prose-sm dark:prose-invert max-w-none`** wrapper — matches tailwindlabs/tailwindcss-typography documented Tailwind v4 `@plugin` directive usage
- **`shiki` for code highlighting** — matches both react-markdown ecosystem (via `rehype-shiki`) and streamdown peer dependency
- **`react/no-danger` ESLint rule = error globally** — matches `eslint-plugin-react` documented best practice for safe-by-default HTML handling
- **`rehype-raw` restricted to `<TrustedMarkdownRenderer>`** for in-repo authored docs only — matches rehype security guidance that `rehype-raw` must never combine with untrusted input

## Artifacts

- Renderer components: `apps/web/src/components/markdown/{markdown-renderer,streamdown-renderer,trusted-markdown-renderer}.tsx`
- Tailwind plugin: `apps/web/src/index.css` (`@plugin '@tailwindcss/typography'`)
- ESLint guardrails: `eslint.config.ts` (`react/no-danger`, restricted imports for `streamdown` and `rehype-raw`)
- AI streaming consumer: `apps/web/src/scenes/ai/components/chat-message.tsx` (consumes `<StreamdownRenderer>` over Vercel AI SDK `useChat` stream per AgDR-0174)
- Static consumers: `apps/web/src/scenes/help/`, `apps/web/src/components/tooltips/markdown-tooltip.tsx`

External sources:

- [remarkjs/react-markdown v10 (security model)](https://github.com/remarkjs/react-markdown#security)
- [vercel/streamdown (drop-in for react-markdown, AI streaming)](https://github.com/vercel/streamdown)
- [Vercel changelog — Introducing Streamdown](https://vercel.com/changelog/introducing-streamdown)
- [Vercel changelog — Streamdown v2](https://vercel.com/changelog/streamdown-v2)
- [vercel/ai-chatbot template (ships streamdown + shiki, no react-markdown)](https://github.com/vercel/ai-chatbot)
- [tailwindlabs/tailwindcss-typography v0.5.19 (Tailwind v4 compatible)](https://github.com/tailwindlabs/tailwindcss-typography)
- [shiki (syntax highlighting)](https://shiki.style/)
- [eslint-plugin-react `react/no-danger` rule](https://github.com/jsx-eslint/eslint-plugin-react/blob/master/docs/rules/no-danger.md)
- [rehype-sanitize (default schema)](https://github.com/rehypejs/rehype-sanitize)
- [remark-gfm (GitHub Flavored Markdown)](https://github.com/remarkjs/remark-gfm)
