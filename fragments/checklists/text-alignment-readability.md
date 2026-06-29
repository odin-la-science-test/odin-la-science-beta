# Checklist — text alignment (AgDR-0220)

Text alignment is not mechanically provable (no linter knows whether a given string is a
"short heading" or a wrapping paragraph, nor how many lines it renders at 360px), so it is
verified by the author / reviewer on every PR that adds or changes rendered text.

For every such change, confirm:

## Body text

- [ ] All sentence / paragraph / body copy is **`text-left`**, on both marketing and app surfaces.
- [ ] No body copy relies on `text-center` / `text-right` / `justify`.

## Centered exception (allowed only when ALL hold)

- [ ] The element is a **heading, CTA, eyebrow, label, or short callout** — not a sentence.
- [ ] It renders in **≤ 2 lines at every breakpoint**, checked at ~**360px** (not only desktop).
- [ ] It sits in a **fully-centered block** — no centered heading directly above left-aligned body in the same block (shared-edge).
- [ ] The surface is **marketing (vitrine/landing)**. Product/app UI (shell, dashboards, module pages, forms, tables) is **always left-aligned, headings included**.

## Shared edge

- [ ] A heading and its subtitle (and a label and its input) **share one alignment and one left edge**.
- [ ] When a subtitle is left-aligned, its heading is left-aligned too; both live in one centered, width-bounded column (e.g. `mx-auto max-w-2xl text-left`).
