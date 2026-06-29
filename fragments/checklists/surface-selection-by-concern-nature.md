<!-- Source: AgDR-0229 -->

# Surface-SELECTION by concern-nature — conformance checklist (AgDR-0229)

Tier-3 manual-review checklist. For any UI concern a surface renders (inspector, focused task, active session, multi-selection actions, command, wide supplementary view), confirm it is routed to a shell region by its **declared nature**, not hand-placed inline. The discriminant is **modal-vs-non-modal**: present modally only to focus/choose; otherwise run alongside to support.

## Concern declares a nature; the shell derives the surface

- [ ] The concern declares its **nature** (persistent-support / support-following-selection / wide-supplementary / focused-task / universal-command / persistent-session / on-multi-selection); the surface is **derived**, not hand-coded with a fixed-width `div` or a bespoke `position:fixed` overlay / one-off portal.
- [ ] The nature → surface-class mapping is honoured: persistent support → leading side region; inspector → **trailing side region** (not inline, not a sheet on desktop); wide supplementary (output/diff/overview) → bottom region; focused transient task → modal/sheet; universal command → command surface; persistent session → global overlay; multi-selection → contextual selection bar.

## Modal-vs-non-modal discriminant

- [ ] A **focused, self-contained task** (user must finish/ack before returning, needs no reference to the underlying content) is modal/sheet — and is **user-initiated**, never pushed mid-flow.
- [ ] A **continuous-support** concern (the user must keep seeing/using the content: filters, inspector, output) is **non-modal** — a side/bottom region, never a blocking modal.

## Window-size-class degradation

- [ ] The same surface **degrades by window-size class without changing concept**: trailing side region → resizable sheet in compact; bottom region → modal bottom sheet; leading nav → bottom navigation; an inspector never silently becomes a content-blocking modal.
- [ ] Modal/sheet on compact is **one at a time** (full-screen / bottom sheet with detents + swipe-to-dismiss).

## Modes

- [ ] A **persistent session** (active call) and a **selection** mode carry **≥2 redundant active-state indicators** + an obvious exit (NN/g Modes — mode-slip risk).

## Boundary

- [ ] This concern's **placement-by-KIND** (where the whole module goes) is governed by AgDR-0224, and its **content-renderer/view-mode** by AgDR-0207 — those are not re-decided here; only which surface a single concern lives in.
