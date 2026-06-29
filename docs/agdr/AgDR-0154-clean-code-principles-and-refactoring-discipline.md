---
id: AgDR-0154
timestamp: 2026-05-08T17:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/clean-code-principles-and-refactoring-discipline.md
---

# Clean code principles + refactoring discipline — DRY/KISS/YAGNI/SOLID + Clean Code + Pragmatic Programmer + Sandi Metz Rules + Fowler refactoring catalogue + Tidy First/Boy Scout (umbrella)

> In the context of a paved-road needing code-quality discipline beyond linting, where DRY/KISS/YAGNI/SOLID plus Clean Code (Martin) plus Refactoring (Fowler) are references, I decided those principles + refactoring discipline as quality baseline, to achieve shared vocabulary for code review and refactoring decisions, accepting principles as guidelines not rules.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Adopt published reference set (DRY/KISS/YAGNI/SOLID + Clean Code + PoSD + Sandi Metz + Fowler + Tidy First/Boy Scout)** | Decades-adopted shared vocabulary; 0 tokens; works for human + AI authors | Documentation discipline; some judgment required (not mechanical) |
| Bespoke clean-code rule list | Custom fit | Re-invents what published references cover; loses shared vocab |
| Style guides only (Airbnb, Standard) | Mechanical | Style ≠ principles; Prettier already covers style |
| GoF Design Patterns as primary | Mature OOP vocabulary | Tactical solutions, not principles; complement not substitute |
| Dogmatic application | Easy to enforce | Hunt/Thomas/Beck themselves warn against dogma; produces over-abstraction |

## Decision

Adopt the canonical published reference set as canonical clean code principles + refactoring discipline umbrella, **because** every reference cited has decades of industry adoption with shared vocabulary value (a code review saying "violates SRP" or "Extract Method here" assumes the reference); bespoke rule lists re-invent and lose shared vocabulary; style-only guides cover formatting which Prettier already enforces; design patterns are tactical not principles; dogmatism is anti-pattern per the references' own authors. The principles apply universally to human and AI authors — the integration mechanism (CLAUDE.md,.cursorrules) is a separate decision out of scope here. 0 tokens.

### 1. The principles set (cite + apply)

| Principle | Source | One-line |
|---|---|---|
| **DRY** | Hunt & Thomas, *Pragmatic Programmer* 1999 | "Every piece of knowledge must have a single authoritative representation" |
| **Rule of Three** | Don Roberts via Fowler | Defer extracting _coincidentally-similar_ code until the 3rd occurrence (same-knowledge dup → extract at the 2nd, per DRY) |
| **Wrong Abstraction** | Sandi Metz RailsConf 2014 | Prefer duplication over the wrong abstraction |
| **KISS** | Kelly Johnson 1960 | Keep It Simple, Stupid |
| **YAGNI** | Kent Beck, XP | "You Aren't Gonna Need It" |
| **SOLID** | Robert C. Martin | SRP / OCP / LSP / ISP / DIP |
| **Clean Code** | R.C. Martin 2008 | Naming, functions, comments, error handling |
| **A Philosophy of Software Design** | Ousterhout 2018 | Deep modules, complexity management |
| **Sandi Metz Rules** | Metz 2013 | ≤100 LOC class, ≤5 LOC method, ≤4 params |
| **Fowler Refactoring** | Fowler 1999/2018 | Catalogue of named transformations |
| **Tidy First** | Kent Beck 2024 | Separate tidy commits from feature commits |
| **Boy Scout Rule** | R.C. Martin | "Leave the campground cleaner than you found it" |

### 2. Sandi Metz Rules with escape hatch

```ts
// Default thresholds
// • Class ≤ 100 LOC
// • Method ≤ 5 LOC
// • ≤ 4 method parameters

// Exceeding requires inline comment:
// SandiMetz: NestJS controller with 8 REST endpoints — splitting per-route
// would fragment routing semantics; prefer single class.
@Controller('users')
export class UsersController {
 //... 6 endpoints, ~120 LOC total
}
```

### 3. Same-knowledge test for DRY (primary) + Rule of Three (coincidence guard)

DRY is about duplication of **knowledge / intent**, not text — Hunt & Thomas: "every piece of **knowledge** must have a single, unambiguous, authoritative representation" (per _distinct knowledge_, not per code occurrence); they explicitly warn "DRY is not 'no duplication'". Sandi Metz's _Wrong Abstraction_ targets the same axis from the other side: she does **not** condemn all early extraction — she warns against assuming **coincidentally similar** code represents a universal abstraction. So the decision test is **"is this the same knowledge?"**, not an occurrence count:

```ts
// ✓ Same knowledge — the sites MUST change together by definition
//   (a shared UI primitive, an identical props/type contract, one business rule):
//   extract at the 2ND occurrence. Waiting manufactures drift — the two copies
//   diverge, the exact incoherence DRY exists to prevent.

// ⏳ Coincidental similarity — looks alike today, encodes independent decisions
//   that will diverge: do NOT extract early. The Rule of Three (Don Roberts via
//   Fowler) is the heuristic proxy — by the 3rd occurrence you can tell it is
//   structural, not a coincidence. Premature extraction here yields the Wrong
//   Abstraction (§6): a function accreting params/conditionals as the cases diverge.
```

PR review checklist (per AgDR-0155) asks: "Same knowledge or coincidental similarity?" — same knowledge extracts at the 2nd occurrence; coincidental similarity defers to the 3rd. The count is a proxy for that judgment, never the rule itself.

### 4. Fowler vocabulary in commit messages

```
refactor: Extract Method calculateTotal from CartService
refactor: Move Function formatCurrency to formatters/
refactor: Replace Conditional with Polymorphism in PaymentMethod
refactor: Introduce Parameter Object for Stripe.charge.create
```

Per [AgDR-0014](AgDR-0014-conventional-commits-adoption.md) Conventional Commits.

### 5. Tidy First — separate commits

```bash
# Feature work flow
git commit -m "refactor: Rename UserDao to UserRepository (Tidy First)"
git commit -m "refactor: Extract validateEmail from UserService (Tidy First)"
git commit -m "feat(auth): add email verification flow"
# Reviewer reads tidies separately (no behavior change), then feature
```

### 6. Wrong Abstraction counter-case (Sandi Metz)

When a duplication looks tempting to extract but the cases are *similar but not identical*, prefer duplication. Extracting "almost the same" creates a function with conditional branches based on caller context — the wrong abstraction.

```ts
// ❌ Wrong abstraction — function with 3 boolean params
function format(amount: number, withCurrency: boolean, withSign: boolean, padded: boolean) { /*... */ }

// ✓ Duplication preferred until cases converge
function formatCurrency(n: number) { /*... */ }
function formatSigned(n: number) { /*... */ }
function formatPadded(n: number) { /*... */ }
```

### 7. Enforcement layering

| Layer | Mechanism | Catches |
|---|---|---|
| Mechanical | ESLint `complexity` / `max-lines` / `max-params` / `max-depth` (per AgDR-0025) | Sandi Metz numeric rules |
| Mechanical | sonarjs duplicate detection (AgDR-0027) | Block-level duplication |
| Human PR review | Per AgDR-0155 checklist | Rule of Three, Wrong Abstraction, premature SOLID, Tidy First adherence |
| AI PR review | PR-Agent (AgDR-0175) | Surface candidates for human review |

### 8. Scope boundary (explicit)

This AgDR defines **principles**. It does NOT define:
- How AI agents consume them (CLAUDE.md,.cursorrules, system prompt injection) — separate integration decision out of scope
- Specific ESLint rule values (covered by AgDR-0025)
- PR review process (covered by AgDR-0155)
- Test code refactoring discipline (covered by AgDR-0111)

### 9. Trip wires

- **Sandi Metz Rules formalized as ESLint hard limit** (no escape hatch comment): trip wire if escape-hatch comments exceed ~10% of files (signal of bureaucratic violation rather than legitimate exceptions)
- **TDD mandate** (per AgDR-0111 currently developer discretion): trip wire if quality regressions trace to test-after authoring at scale
- **DDD tactical patterns** (per AgDR-0067): trip wire when domain logic complexity warrants Aggregate/Value Object vocabulary explicitly
- **Specific language style guide** (Airbnb / Google TypeScript): trip wire if Prettier+ESLint defaults insufficient for team consistency

## Consequences

### Cost

All references = published books + free public articles. = **€0/mo**. Zero new vendor.

### Anti-patterns explicitly forbidden

- Bespoke clean-code rule list (re-invents shared vocabulary)
- Extracting **coincidentally-similar** code on 1-2 occurrences (Wrong Abstraction risk; apply the Rule of Three). The opposite failure is just as real: leaving **same-knowledge** duplication un-extracted causes drift — extract that at the 2nd occurrence (DRY)
- Sandi Metz Rules violated without escape-hatch comment
- Refactor + feature in same commit (violates Tidy First)
- Refactor PR title without Fowler vocabulary (lost shared language)
- Style-guide-only adoption as substitute for principles (Prettier already covers style)
- Dogmatic application of principles without judgment (every reference's authors warn against)
- Defining the AI-agent integration mechanism inside this AgDR (separate decision)

### Token budget

McKinley innovation tokens spent: **0**. Every reference cited has 5-25+ years of industry adoption.

## Baseline & Deviations

**Baseline:** [Hunt & Thomas — Pragmatic Programmer (DRY)](https://pragprog.com/titles/tpp20/the-pragmatic-programmer-20th-anniversary-edition/) + [Robert C. Martin — Clean Code + SOLID](https://www.oreilly.com/library/view/clean-code-a/9780136083238/) + [Sandi Metz — Rules](https://thoughtbot.com/blog/sandi-metz-rules-for-developers) + [Martin Fowler — Refactoring catalogue](https://martinfowler.com/books/refactoring.html) + [Kent Beck — Tidy First?](https://www.oreilly.com/library/view/tidy-first/9781098151232/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260420122758/https://pragprog.com/titles/tpp20/the-pragmatic-programmer-20th-anniversary-edition/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Sandi Metz Rules | Metz 2013: ≤100 LOC class, ≤5 LOC method, ≤4 params, ≤1 instance variable per controller action — "broken with cause + comment" allowed | Same numeric thresholds; `// SandiMetz: <reason>` inline comment required to exceed; ESLint `complexity`/`max-lines`/`max-params` mechanise (per AgDR-0025) | Adopts thresholds + Metz's own escape-hatch convention; mechanical floor via ESLint; "broken-with-cause" judgment via PR review |
| DRY application | Hunt & Thomas: "every piece of knowledge must have a single authoritative representation"; explicitly warn "DRY is not 'no duplication'" | Primary test = **same knowledge?** (knowledge, not text). Same-knowledge duplication → extract at the 2nd occurrence; coincidentally-similar code → defer to the 3rd (Rule of Three) to avoid the Wrong Abstraction. PR review (AgDR-0155) asks "same knowledge or coincidental?", not a raw count; sonarjs (AgDR-0027) + jscpd (AgDR-0029) flag candidate locations — the knowledge test is the judgment | Faithful to the sourced DRY definition (knowledge, not occurrence count) and to Metz's actual target (coincidental similarity, not all early extraction); the prior "forbid extraction on 1-2 occurrences" framing over-generalised and blocked legitimate same-knowledge extraction |
| Tidy First commit separation | Beck 2024: separate tidy commits from feature commits | Mandatory: refactor commits separate from feature commits; Conventional Commits `refactor:` type (per AgDR-0014); Fowler vocabulary in title (`Extract Method`, `Move Function`, `Replace Conditional with Polymorphism`) | Operationalises Beck's discipline via existing commit convention; Fowler vocab makes reviewer intent immediately clear |
| Refactoring vocabulary | Fowler catalogue is reference vocabulary; not enforced | Recommended (not mandated) in PR titles + commit messages for refactor commits | Free-text recommendation rather than strict mandate; reviewers immediately understand transformation kind |
| AI-agent applicability | Baseline references predate AI-agent authoring | Principles apply uniformly to humans and AI agents; HOW principles are surfaced to AI agents (CLAUDE.md,.cursorrules) is explicitly OUT OF SCOPE here (separate integration decision) | Avoids conflating principles with their consumption mechanism; principles are the stable layer, integration changes per agent runtime |

## Artifacts

- This AgDR (the canonical reference set)
- ESLint complexity rules: `eslint.config.ts` (per AgDR-0025)
- Duplicate detection: eslint-plugin-sonarjs (per AgDR-0027)
- PR review process (judgment items): AgDR-0155 (forthcoming this batch)
- Conventional Commits vocabulary: per AgDR-0014
- Cross-references: AgDR-0025 (ESLint), 0026 (Prettier), 0008 (TS strict), 0014 (Conventional Commits), 0027 (sonarjs), 0067 (NestJS layering — DDD tactical refinement), 0175 (PR-Agent AI), 0046 (scenes), 0111 (testing — TDD policy)

External sources:

- [Hunt & Thomas — *The Pragmatic Programmer* (DRY)](https://pragprog.com/titles/tpp20/the-pragmatic-programmer-20th-anniversary-edition/)
- [Robert C. Martin — Clean Code](https://www.oreilly.com/library/view/clean-code-a/9780136083238/)
- [Robert C. Martin — SOLID principles](https://blog.cleancoder.com/uncle-bob/2020/10/18/Solid-Relevance.html)
- [John Ousterhout — A Philosophy of Software Design (2018)](https://web.stanford.edu/~ouster/cgi-bin/aPoSD.php) <!-- # agdr-skip-url-check -->
- [Sandi Metz — Rules](https://thoughtbot.com/blog/sandi-metz-rules-for-developers)
- [Sandi Metz — The Wrong Abstraction (RailsConf 2014)](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction)
- [Martin Fowler — Refactoring (catalogue)](https://martinfowler.com/books/refactoring.html)
- [Martin Fowler — Refactoring web catalogue](https://refactoring.com/catalog/)
- [Kent Beck — Tidy First?](https://www.oreilly.com/library/view/tidy-first/9781098151232/)
- [Kent Beck — XP / YAGNI](https://martinfowler.com/bliki/Yagni.html)
- [Don Roberts — Rule of Three (via Fowler)](https://en.wikipedia.org/wiki/Rule_of_three_(computer_programming)) <!-- # agdr-skip-url-check -->
