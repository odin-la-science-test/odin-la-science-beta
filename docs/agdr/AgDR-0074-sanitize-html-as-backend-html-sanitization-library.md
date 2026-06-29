---
id: AgDR-0074
timestamp: 2026-05-07T15:30:00Z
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
    config: templates/backend/apps/api/src/common/sanitization/sanitize.service.ts
    sha256: 4df07d2594d3d10c6d2683c49dcfa7ce1760464490a8db9b47737bcf891bee06
---

# `sanitize-html` as the backend HTML sanitization library

> In the context of a NestJS backend accepting user-supplied HTML, where sanitize-html is Node HTML sanitization library, I decided sanitize-html as the backend HTML sanitization library, to achieve XSS-safe HTML handling, accepting sanitize-html's older API and bundle weight.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`sanitize-html` v2 (apostropheHQ)** | MIT; ~4M weekly dl; org-backed; allowlist-first; Node.js native (no DOM dep); per-attribute URL validation; TypeScript types bundled; 0 tokens | None for our context |
| `DOMPurify` (server-side) | Battle-tested browser lib | Requires `jsdom` (~80 KB) for Node.js = 2 deps; jsdom is heavyweight |
| `isomorphic-dompurify` | Bridges DOMPurify to Node.js | Thin wrapper + jsdom dep; single-author; fewer downloads than sanitize-html |
| `xss` (leizongmin) | Allowlist-based; MIT; ~2M dl | `@types/xss` separate; per-attribute function rules less composable |
| Custom regex | No dep | HTML is not regular; OWASP-documented bypass vectors |
| Frontend-only sanitization | UX aid | NOT a security boundary; any client bypasses it |

## Decision

Adopt **`sanitize-html` v2** as the server-side HTML sanitization library **because** it is the Node.js boring incumbent for this exact problem — explicit allowlist model (not denylist), no DOM runtime dependency (unlike DOMPurify), org-backed (ApostropheCMS), TypeScript types bundled, per-attribute URL scheme allowlist handling `<a href>` XSS vectors out of the box. 0 tokens.

### 1. Install

```bash
pnpm add sanitize-html
# Types are bundled — no @types/sanitize-html needed in v2.x
```

### 2. Shared options constant (single source of truth)

```ts
// apps/api/src/infrastructure/sanitization/html-sanitize-options.ts
import type { IOptions } from 'sanitize-html';

// Scoped to TipTap v2 output (adjust if editor changes per app needs)
export const ALLOWED_HTML_OPTS: IOptions = {
 allowedTags: [
 'p', 'br',
 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
 'ul', 'ol', 'li',
 'blockquote', 'pre', 'code',
 'strong', 'em', 'u', 's',
 'a',
 'img',
 ],
 allowedAttributes: {
 a: ['href', 'target', 'rel'],
 img: ['src', 'alt', 'width', 'height'],
 code: ['class'], // TipTap adds language class for shiki
 },
 allowedSchemes: ['http', 'https', 'mailto'],
 allowedSchemesByTag: {
 img: ['https'], // images: HTTPS only (no http hotlinking)
 },
 transformTags: {
 a: (tagName, attribs) => ({
 tagName,
 attribs: {
...attribs,
 rel: 'noopener noreferrer', // always add rel for external links
 target: '_blank',
 },
 }),
 },
};
```

### 3. Zod `.transform` integration — sanitize on WRITE

```ts
// apps/api/src/infrastructure/sanitization/sanitize-html.schema.ts
import { z } from 'zod';
import sanitizeHtml from 'sanitize-html';
import { ALLOWED_HTML_OPTS } from './html-sanitize-options';

// Reusable Zod schema for any rich-text HTML field in DTOs
export const htmlField = z
.string
.max(100_000) // guard against extremely large payloads before sanitizing
.transform((value) => sanitizeHtml(value, ALLOWED_HTML_OPTS));

// Usage in DTO schema (per AgDR-0065 Zod-first DTO pattern)
// apps/api/src/modules/posts/dto/create-post.dto.ts
import { htmlField } from '@/infrastructure/sanitization/sanitize-html.schema';

export const CreatePostSchema = z.object({
 title: z.string().min(1).max(200),
 content: htmlField, // sanitized before hitting Prisma
});

export type CreatePostDto = z.infer<typeof CreatePostSchema>;
```

### 4. NestJS controller / service — nothing extra needed

```ts
// The ZodValidationPipe (per AgDR-0065) runs the schema including.transform
// before the controller method receives the DTO — sanitization is transparent

@Post()
async create(@Body() dto: CreatePostDto) {
 // dto.content is ALREADY sanitized by Zod transform
 return this.postsService.create(dto);
}
```

### 5. Image `src` CDN allowlist (trip wire — add when image upload is live)

```ts
// Extend ALLOWED_HTML_OPTS.transformTags when object storage CDN domain is known:
transformTags: {
 img: (tagName, attribs) => {
 const allowed = new URL(attribs.src ?? '');
 if (!['cdn.yourdomain.com', 'assets.yourdomain.com'].includes(allowed.hostname)) {
 return { tagName: 'span', attribs: {} }; // strip external images
 }
 return { tagName, attribs };
 },
},
```

### 6. Trip wires documented

- **Image CDN hostname allowlist**: activate `transformTags.img` CDN check when object storage upload is live (per AgDR-0090); external image `src` = privacy leak (third-party tracking pixel) + CSP violation
- **`xss` fallback**: if apostropheHQ archives `sanitize-html` (>12 months no release), swap to `leizongmin/xss` (MIT, allowlist model, ~2M weekly dl) — API translation is mechanical (different option keys, same security semantics)
- **Math / LaTeX trip wire**: if rich text editor adds KaTeX output (`<span class="katex">` + nested SVG), extend `ALLOWED_HTML_OPTS` via a separate `MATH_HTML_OPTS` that merges with base opts; do NOT add KaTeX tags to the global opts (SVG allowlist is a wide surface)
- **File attachment embeds**: `<iframe>` / `<video>` / `<audio>` NOT in allowedTags by default; trip wire to add with `allowedAttributes` src-domain checks if product adds embedded media

## Consequences

### Cost

sanitize-html MIT = **€0/mo**. Zero new vendor relationship. No runtime dependency (no jsdom, no DOM mock).

### Anti-patterns explicitly forbidden

- Sanitizing on READ (DB query / serializer): causes double-sanitization + fails to protect data persisted before sanitizer was added
- Frontend-only sanitization (not a security boundary; any client sends raw HTML directly to API)
- DOMPurify + jsdom on server (heavyweight, 2 deps, not designed for Node.js)
- Custom regex HTML sanitization (HTML is not a regular language; OWASP-documented bypass)
- Denylist approach (listing what to reject): always incomplete; new HTML features add new vectors
- `<a href>` without `allowedSchemes` restriction (allows `javascript:` XSS vector)
- `<img src>` without `https` scheme restriction (allows HTTP hotlinking tracking pixels)
- Per-field copy-pasted `sanitize-html` option objects (one shared `ALLOWED_HTML_OPTS` constant mandatory)
- Skipping `rel="noopener noreferrer"` on links (tabnapping attack vector)

### Token budget

McKinley innovation tokens spent: **0**. sanitize-html is the Node.js boring incumbent for server-side HTML sanitization, org-backed, MIT, no DOM runtime dependency.

## Baseline & Deviations

**Baseline:** [apostrophecms/sanitize-html README](https://github.com/apostrophecms/sanitize-html) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260514101834/https://github.com/apostrophecms/sanitize-html
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| `allowedTags` | Library ships a permissive default list (~40 tags) | Explicit narrow allowlist scoped to TipTap output (`p h1-h6 ul ol li blockquote pre code strong em u s a br img`) | Default list is too broad for B2B SaaS rich text; smaller surface reduces XSS risk |
| `allowedSchemes` on `<a href>` | Library defaults include `http https ftp mailto` | Restrict to `http https mailto` only; `<img>` HTTPS only | `ftp`/`data:`/`javascript:`/`vbscript:` are XSS vectors; HTTPS-only on images blocks tracking pixels |
| Integration layer | README examples call `sanitizeHtml` ad-hoc per use site | Centralized `ALLOWED_HTML_OPTS` + Zod `.transform` at DTO boundary; sanitize on WRITE | Prevents per-field option drift; aligns with paved-road Zod-first validation (AgDR-0065) |
| `<a>` link rewriting | Not prescribed | `transformTags.a` always injects `rel="noopener noreferrer"` + `target="_blank"` | Defends against tabnapping (OWASP) without per-call discipline |

## Artifacts

- Shared options: `apps/api/src/infrastructure/sanitization/html-sanitize-options.ts`
- Zod schema helper: `apps/api/src/infrastructure/sanitization/sanitize-html.schema.ts`
- Consumers: `apps/api/src/modules/**/dto/*.dto.ts` (all rich text HTML fields)
- Sanitization runs transparently via ZodValidationPipe (per AgDR-0065) before any Prisma write

External sources:

- [apostrophecms/sanitize-html — GitHub (MIT, allowlist model)](https://github.com/apostrophecms/sanitize-html)
- [sanitize-html on npm (v2.13.1)](https://www.npmjs.com/package/sanitize-html)
- [DOMPurify README — server-side usage requires DOM implementation](https://github.com/cure53/DOMPurify#server-side-usage)
- [OWASP XSS Prevention Cheat Sheet (allowlist vs denylist)](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
- [leizongmin/js-xss — trip wire fallback (MIT)](https://github.com/leizongmin/js-xss)
- [OWASP — Reverse Tabnabbing (noopener noreferrer)](https://owasp.org/www-community/attacks/Reverse_Tabnabbing)
