---
id: AgDR-0040
timestamp: 2026-05-12T17:45:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: OFL-1.1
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

# Inter (variable, self-hosted) as the canonical paved-road font family

> In the context of a Tailwind-based paved-road UI needing a canonical font family, where Inter is UI font, I decided Inter variable self-hosted as the paved-road font, to achieve maximum readability, self-hosted privacy, and ecosystem alignment, accepting font-file size.

## Context

- Typography family is orthogonal to font sizing/scaling (already covered by [AgDR-0039](AgDR-0039-density-presets-and-font-size-scaling.md)). This AgDR is **only about the family**, not size/density/scale.
- B2B SaaS UIs at our tier (Figma, Linear, Notion, Shopify, Mozilla, GitHub Primer) overwhelmingly adopt Inter for product UI; the choice is well-trodden.
- The paved road targets multi-language content (AgDR-0051 ships React-i18next; expansion beyond FR/EN expected) — the font family MUST cover Latin Extended + Cyrillic + Greek + Vietnamese at minimum.
- GDPR / privacy posture: the 2022 Munich district court ruling against Google Fonts auto-fetch (LG München I, Az. 3 O 17493/20) made CDN-fetched fonts a legal risk in EU jurisdictions. Self-hosting eliminates the issue. The paved-road default is therefore self-host, not CDN.
- OLS reference line 75) uses "Inter via system stack" — OLS-continuity bias toward Inter.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Inter (variable, self-hosted via `@fontsource-variable/inter`)** | 7+ year boring incumbent for SaaS UI; adopters Figma/Linear/Notion/Shopify/Mozilla/GitHub at our tier; full Latin + Latin-ext + Cyrillic + Greek + Vietnamese coverage; variable wght 100-900 + slnt in single file; shadcn/cli v4 first-class preset; OFL-1.1; npm self-host packaged via Fontsource (5.2.x maintained); tabular numerals + slashed-zero OpenType features available | One bundled asset (~110 KB woff2 gzipped for latin + latin-ext subset); requires `@font-face` declaration + Tailwind v4 `--font-sans` override |
| Geist (Vercel, 2023) | shadcn/cli v4 preset (default demo); modern; Vercel polish | **Latin-only — no Cyrillic / Greek / Vietnamese**, disqualifying for multi-language paved-road scope; 2-year-old, mindshare concentrated in Vercel ecosystem; weaker adopter signal outside vercel.com properties |
| IBM Plex Sans | Extensive coverage incl. Arabic, CJK, Devanagari, Hebrew, Thai; OFL-1.1; mature | Branding signal is "IBM corporate / banking", not B2B SaaS startup tone; variable-font workflow less polished than Inter (static-files-first); weaker mindshare in startup SaaS tier |
| Roboto / Roboto Flex | Apache-2.0; full coverage; Google-mature | Strong "Android / Google" brand association in SaaS UI 2026; not the boring incumbent in our tier (Inter is); less polish for desktop UI |
| System font stack (`-apple-system, BlinkMacSystemFont, Segoe UI, …`) | Zero bandwidth; zero install; zero GDPR concern | No brand consistency cross-OS (SF on macOS, Segoe on Windows, Roboto on Android — three different fonts for the same UI); incompatible with a reproducible design system; not what our adopter tier uses |
| Google-Fonts CDN | Easy `<link>` install | 2022 Munich ruling = user IP sent to Google = GDPR consent / DPA exposure; flaky availability not under our control |
| Bespoke custom font | Maximum brand control | Cost (commission designer 6-figure typical); maintenance burden; no boring; not paved-road default — projects with strong brand requirements override per-project (Phase I.E override mechanism) |

## Decision

Chosen: **Inter (variable, self-hosted via `@fontsource-variable/inter`)**, because (1) it is the **boring incumbent for B2B SaaS product UI** at our tier — Figma, Linear, Notion, Shopify, Mozilla, and GitHub Primer all adopt it, the choice is 7+ years mature; (2) it provides the **full script coverage** the multi-language paved-road scope requires — Latin, Latin Extended, Cyrillic, Greek, Vietnamese — which Geist (Latin-only) cannot satisfy; (3) **self-hosting via Fontsource is the GDPR-clean default** — the `@fontsource-variable/inter` npm package serves the font from the application's own origin, eliminating the Munich-2022 Google-Fonts ruling exposure that any CDN-fetched font carries in EU jurisdictions; (4) **the variable file is a single woff2 covering wght 100-900 + slnt** (~110 KB gzipped for latin + latin-ext) versus 9+ static files — ~80% smaller install footprint than multi-static; (5) **shadcn/ui CLI v4 ships an `inter` preset** as a first-class one-flag install (`init --font inter`), pairing cleanly with the AgDR-0047 component stack; (6) the **OpenType features** required for SaaS UI (tabular numerals `tnum`, slashed zero, case-sensitive forms) are all available; (7) **OLS-continuity** — OLS already uses Inter in production. 0 McKinley innovation tokens spent (boring within the SaaS UI font segment that our adopter tier defines).

## Consequences

- All paved-road projects MUST declare Inter Variable as `--font-sans` in their Tailwind v4 theme block, served via `@fontsource-variable/inter` self-hosted (NOT Google Fonts CDN).
- A canonical `@font-face` declaration ships in the paved-road frontend template (CLI Phase I.F will pose it).
- The OpenType features `font-feature-settings: 'tnum' 1, 'zero' 1, 'cv05' 1;` SHOULD be enabled in the global stylesheet for tabular numerals + slashed zero (data tables, financial figures, audit logs UX).
- Per-project override is allowed via the Phase I.E override mechanism — a project with strong brand requirements (e.g., a bespoke commissioned typeface, or licensed type like Söhne) declares the override and replaces `--font-sans` accordingly. The paved-road default remains Inter.
- Display / monospace / serif fonts are **out of scope** of this AgDR. Trip-wire AgDR-0040a for monospace (likely JetBrains Mono or Geist Mono) when a code-display surface emerges (admin SQL console, settings JSON viewer per AgDR-0055 trip wire).
- Trip wire to **re-evaluate** Inter if: (a) Rasmus Andersson adopts a non-OSS posture, (b) a credibly-boring successor emerges with broader script coverage and stronger adopter tier, (c) variable-font runtime support degrades in a major browser.

### Anti-patterns explicitly forbidden

- Loading Inter from `fonts.googleapis.com` or `fonts.gstatic.com` (GDPR exposure — must self-host)
- Mixing multiple display sans-serif fonts in the same app (drift, bundle bloat)
- Loading static (non-variable) Inter when the variable file covers all needs (~80% larger footprint)
- Skipping the latin-ext subset for projects with FR/ES/IT/PT/PL/CS users (broken diacritics)
- Per-component `font-family` overrides outside the global theme block

## Baseline & Deviations

**Baseline:** [Inter official site (rsms.me/inter) and Fontsource Inter package documentation (fontsource.org/fonts/inter)](https://rsms.me/inter/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260510163303/https://rsms.me/inter/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- Variable font adopted as the canonical artefact (per [Inter README "Inter is a variable font"](https://github.com/rsms/inter))
- Self-host via `@fontsource-variable/inter` package follows the official Fontsource pattern (per [Fontsource Inter page](https://fontsource.org/fonts/inter))
- Latin + latin-ext + Cyrillic + Greek + Vietnamese subsets available as documented (per [Fontsource Inter subsets list](https://fontsource.org/fonts/inter))

## Artifacts

- [Inter official site (rsms.me/inter)](https://rsms.me/inter/) — primary baseline reference, adopter list
- [rsms/inter GitHub repository](https://github.com/rsms/inter) — source, releases, OFL-1.1 license
- [Fontsource Inter package documentation](https://fontsource.org/fonts/inter) — self-host install instructions, subsets list
- [@fontsource-variable/inter on npm](https://www.npmjs.com/package/@fontsource-variable/inter) — package registry page (5.2.x)
- [SIL Open Font License 1.1 text (official site openfontlicense.org)](https://openfontlicense.org/)
- [Google Fonts GDPR exposure (Wikipedia summary referencing LG München I 3 O 17493/20)](https://en.wikipedia.org/wiki/Google_Fonts) — GDPR rationale for self-host
- [shadcn/cli v4 changelog — `inter` and `geist` font presets](https://ui.shadcn.com/docs/changelog/2026-03-cli-v4)
- [Tailwind v4 `@theme` font customization docs](https://tailwindcss.com/docs/font-family) — `--font-sans` override pattern
- Sister AgDR (sizing, NOT family): [AgDR-0039 density presets and font-size scaling](AgDR-0039-density-presets-and-font-size-scaling.md)
- Sister AgDR (consumer integration): [AgDR-0047 shadcn/ui + Base UI as component pattern](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md)
- Sister AgDR (i18n scope motivating script coverage): [AgDR-0051 i18n stack react-i18next + ICU + BCP-47](AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md)
- OLS reference: line 75 — "Inter via system stack" in OLS production
