---
id: AgDR-0059
timestamp: 2026-05-07T16:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-06-07
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/frontend/apps/web/package.json
    sha256: ed162f5f06e1b07333c50a9cb82c76d9c1b17f1ce04bc950702e81de4e800d33
---

# Bespoke read-only month-grid calendar view — no event-scheduler library by default

> In the context of a paved-road calendar VIEW over a CRUD collection (an event = a dated row), I decided a bespoke CSS month grid via the shared view-system with no event-scheduler library by default, to keep calendar a generic theme-native view mode, accepting that week/day time-grid, recurrence, or drag would re-open this (trip-wire: react-big-calendar).

_Supersedes the original choice (adopt `react-big-calendar`): rewritten in-place per build-phase rewrite-over after the consumer retired the react-big-calendar surface and the calendar proved to be a read-only month overview, not a scheduler; git is the history._

## Context

- The calendar is one of the shared collection **view modes** (`table` / `cards` / `calendar`) the view-system offers to any module with a date field — used by ~10 modules (calendar, equipment, inventory, meeting, reservation, cell-count, cell-culture, oos-alert, quickshare, archive), not a dedicated scheduler app.
- What the view actually does: a 7-column CSS month grid that buckets a collection's rows by a single `startAt` date, caps items/day with a "+N" overflow, prev/next month nav, click → select. NO week/day view, NO time grid, NO overlapping-event layout, NO drag/resize, NO all-day lane, NO recurrence expansion (the backend `findByRange` is interval-overlap only).
- An event-scheduler library exists to provide exactly those absent features; adopting one for a read-only month overview over-buys, and re-imports a foreign CSS stylesheet (no library is Tailwind/shadcn-native) into a generic cross-module view.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Bespoke CSS month grid via the shared view-system (chosen)** | Theme-native (Tailwind tokens); zero dependency + zero foreign CSS; one generic view reused by ~10 modules; an event = a normal collection row | Read-only month overview only; week/day/recurrence/DnD would have to be built (the trip-wire) |
| `react-big-calendar` v1 (MIT) | The boring incumbent for a REAL React event scheduler (~1.04M weekly dl, 2026-06 release, React 19, MIT); month/week/day/agenda + opt-in DnD; `dateFnsLocalizer` reuses date-fns (AgDR-0053) | Over-buys for a month overview; ships its own non-Tailwind CSS (~53 KB gz); re-imports the surface OLS deliberately retired |
| `@fullcalendar/react` | Most feature-complete; most-starred | **Core is MIT** (corrects the earlier claim that it is GPL-3) — but resource/timeline/scheduler views need a paid `schedulerLicenseKey` (~$480/dev) and the bundle is heavier (~44 KB gz core + plugins) |
| `@schedule-x/react` | Modern, MIT core, dark mode, Google-Calendar-like | Smaller ecosystem; Preact internals; freemium premium tier |
| Toast UI Calendar | — | Stale (last release 2022), heaviest, no declared React 19 support — reject |
| `react-day-picker` / shadcn "Calendar" | — | A DATE PICKER, not an event scheduler — wrong abstraction |

## Decision

Render the calendar as a **bespoke CSS month grid inside the shared collection view-system**, with **no event-scheduler library by default**, **because** the library-justifying cost (Nylas, Bryntum/LogRocket) — time-grid week/day, overlapping-event layout, drag/resize, RRULE recurrence, DST — is precisely what the consumer does NOT implement: the calendar is a read-only month overview where an event is a dated collection row. shadcn ships no event-scheduler block (its "Calendar" is `react-day-picker`, a date picker), so copy-paste-and-own bespoke is a legitimate boring pattern in that gap. Adopting react-big-calendar (the boring library for a real scheduler) or FullCalendar (MIT core, paywalled scheduler views) would over-buy and re-import non-Tailwind CSS into a generic view used by ~10 modules. 0 tokens.

## Trip-wire — adopt react-big-calendar v1 (MIT) when, and only when

The product genuinely needs ANY of: time-grid **week/day** views, **overlapping-event** layout, **drag-to-reschedule / resize**, or **RRULE recurrence** expansion. At that threshold the bespoke grid stops being the boring choice and react-big-calendar v1 becomes it: MIT, `dateFnsLocalizer` (reuse the date-fns adopted per AgDR-0053 — never `momentLocalizer`), opt-in `withDragAndDrop` addon, and the MIT-included `resources` prop for room/person lanes; theme its `.rbc-*` classes via Tailwind `@layer components` and give events an `aria-label` (WCAG 2.2 AA). Until then, do NOT add a calendar library. (FullCalendar only if paid resource/timeline views are justified — a deliberate token spend + an explicit AgDR revision.)

## Consequences

- The calendar stays a generic view mode: no new dependency, no foreign CSS, theme-native via Tailwind tokens; an event is a dated collection row.
- `recurrence` / `allDay` exist on the calendar DTO but the bespoke view does not expand/lay them out; the consumer editor therefore **hides the recurrence control** until rendering exists, so the UI does not promise a WEEKLY event it would show on a single day. Re-enable when the trip-wire fires.
- **Forbidden until the trip-wire**: adding react-big-calendar / FullCalendar / Schedule-X "to be safe"; importing a calendar library's CSS into the shared view; using `react-day-picker` (a date picker) as an event calendar.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — a bespoke synthesis over the shared view-system; the library landscape below is the comparison evidence. **Accessed:** 2026-06-07
**Alignment:** N/A

**Justification:** No vendor doc or standards body prescribes bespoke-vs-library for a generic collection calendar view; the decision is synthesised from the 2026 library landscape + build-vs-buy evidence in `## Artifacts`, matched against the consumer's actual read-only month scope.

## Artifacts

- React event-calendar landscape (npm / GitHub, 2026-06): react-big-calendar v1.20 (MIT, ~1.04M wk dl, React 19); @fullcalendar/react v6 (MIT core + paid scheduler); @schedule-x v4 (MIT core, Preact internals); Toast UI Calendar (stale, last release 2022).
- shadcn ships no event-scheduler block — its "Calendar" is react-day-picker (a date picker): <https://ui.shadcn.com/docs/components/calendar> + shadcn-ui/ui Discussion #3214.
- Build-vs-buy cost (week/day time-grid, overlap, recurrence, DST are where a library earns its keep): Nylas + Bryntum/LogRocket calendar build-vs-buy analyses.
- FullCalendar licensing — core MIT, premium scheduler/resource/timeline views paid: <https://fullcalendar.io/pricing>.
- date-fns localizer (future-adoption recipe): <https://date-fns.org/docs/Locale>.
- Related: [AgDR-0053](AgDR-0053-date-fns-v4-as-canonical-date-library-with-temporal-trip-wire.md) (date-fns localizer), [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) (license/cost — free-OSS preference), [AgDR-0080](AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md) (generated contract types).
