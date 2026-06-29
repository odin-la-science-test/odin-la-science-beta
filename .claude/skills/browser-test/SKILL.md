---
name: browser-test
description: Exhaustive real-browser E2E testing of the project frontend via Playwright MCP, with dynamic route discovery. Use to verify every route renders AND looks/behaves correctly (no broken layout, no overlay rendered behind other elements, no clipped or un-interpolated UI) under every access role, or for the /autofix frontend phase.
---

# browser-test — exhaustive real-browser E2E (Playwright MCP)

Per [AgDR-0115](../../../docs/agdr/AgDR-0115-playwright-as-e2e-test-framework.md). Authored to [AgDR-0221](../../../docs/agdr/AgDR-0221-skill-command-authoring-discipline.md): the route/feature list is **discovered at runtime**, never hardcoded.

> **Verification-skill** (AgDR-0221 · AgDR-0222): surface=front UI (runtime), discovery=router+registry, oracle=render/console + metamorphic (occlusion/layout invariance), sink → ledger (N, AgDR-0228) + paved-road-issue-from-finding.

**Objective:** prove two things for the whole frontend — (1) **it loads** (renders, no JS error, no 5xx, no unwanted redirect, not blank) and (2) **it looks & behaves correctly** (every interactive element opens its floating UI on top, un-clipped, clickable; no broken layout/overflow; no un-interpolated i18n; responsive holds).

**Why both axes:** "no console error" is necessary but not sufficient — an overlay rendered _behind_ another element, a clipped dropdown, a literal `{{count}}`, or overflowing text emit **zero console errors and stay in the a11y tree**, so render-only oracles report them OK. Axis 2 (Step 4) is the only thing that catches them.

**Scope boundary:** pixel-baseline visual regression is owned by the committed `toHaveScreenshot`/Storybook suite ([AgDR-0117](../../../docs/agdr/AgDR-0117-visual-regression-testing-storybook-test-runner-and-playwright-snapshots.md)) and full a11y by `@axe-core/playwright` ([AgDR-0118](../../../docs/agdr/AgDR-0118-axe-core-playwright-as-e2e-accessibility-ci-tool.md)). This interactive run has no committed baselines, so it uses structural/occlusion/layout oracles + screenshots for review, and **defers pixel-diffing** to that suite.

**Graduation rule ([AgDR-0238](../../../docs/agdr/AgDR-0238-playwright-agent-division-and-test-agents.md)):** this MCP run is the discovery instrument, never the regression asset. A confirmed finding once fixed — and any load-bearing flow this sweep validates as stable — graduates into a committed `@playwright/test` spec (AgDR-0115 path; author via the planner/generator Test Agents when wired) so later runs never re-pay live browsing for a never-changing check. List graduation candidates in the Step-5 report.

**Parameters** (`{{FRONTEND_URL}}`, `{{FRONTEND_REPO}}`, `{{ROUTER_FILE}}`, `{{MODULE_REGISTRY}}`, `{{ORG}}`, credentials ← project seed) are scaffold defaults — **re-derive at runtime** (Step 2). Treat every concrete value/module-name/UI-string below as an illustrative example, not ground truth: assert on structure/ARIA roles, not volatile i18n copy.

**Playwright rule:** one browser session for the whole run; never close it between steps.

## Step 0 — reliable-signal rules (govern every assertion; each was a real miss)

1. **Settle before asserting.** `browser_navigate` resolves on `load`, but SPA content + data queries mount ~0.5–2s later — `browser_wait_for` (loader gone / `time: 1.5`) before reading console/snapshot. The inline navigate console count is too early to trust.
2. **A failed request surfaces as a console error** (`Failed to load resource: … status N`) — so `0 console errors after settle` doubles as the no-5xx oracle.
3. **The console buffer resets per navigation** (startup warnings re-log; a constant warning count is normal). To catch an error you navigated past, revisit + settle.
4. **On counter disagreement, the log file wins** — read the exact entry from `.playwright-mcp/console-*.log`.
5. **a11y tree ≠ pixels.** A lazy `main` often shows empty in the snapshot, and layering/clipping is invisible to it — confirm with `browser_take_screenshot` + `browser_evaluate`, not the a11y snapshot alone.

## Step 1 — dynamic route discovery (the completeness invariant)

Enumerate routes from source-of-truth, never a hardcoded list:

- **Static routes** ← read `{{ROUTER_FILE}}` (React Router 7 per AgDR-0044): path, type (public/protected/error), component.
- **Dynamic module routes** ← read `{{MODULE_REGISTRY}}` + each module definition: path, platform→URL-prefix, access rights (guest-allowed / admin-only / alternative admin view), and param child routes (`:id`) which need a live entity id (resolve from list data or document the skip).

Emit the inventory (counts by type + total) **before** any test runs.

## Step 2 — setup

Resolve the real dev URL from the framework config (e.g. vite `server.port`) — **don't trust a hardcoded port** — and confirm the served `<title>` is this project before testing (a different app may hold the conventional port). Navigate home (snapshot + screenshot), then log in as admin and verify the authenticated home (no console error after settle).

Recover, don't STOP, on: **stale profile lock** (`"Browser is already in use … --isolated"` → kill only the processes bound to the MCP profile dir, never the user's real browser; if you can't identify them, ask); **session limit** (409 / max-sessions dialog → revoke a stale session, retry; note any literal `{{...}}` placeholder there as a Step-4 i18n finding). Only STOP if login still fails (frontend unreachable / backend down).

## Step 3 — per-route render protocol ("it loads")

For every discovered route, applying Step 0: `navigate` → settle → `console_messages` (no JS error / failed resource) → `take_screenshot` (visible content, not blank) → confirm the final URL is expected (or an intended redirect). Protected routes additionally: no unwanted redirect to login, no 404/error/perpetual-spinner in body. A fast no-settle sweep is a smoke pass only — the authoritative pass settles per route (Step 0.1).

**Access-right variants:** admin-view modules → verify the admin view loads, and the user-view toggle (if any) switches it; guest-allowed modules → guest session, access granted (no redirect) **and** no endpoint it calls returns 403 for guests; guest-denied modules → guest session redirects to the hub, no crash.

## Step 4 — visual & interaction correctness ("it looks & behaves correctly")

Run on each representative screen (every hub, the shell, ≥1 collection + 1 form + 1 communication module) and **every floating-UI surface** reachable.

**4.1 Overlay sweep** — catches "popup hidden behind / clipped / not clickable". Enumerate triggers from the DOM (menus, `<select>`/combobox, command palette, profile menu, notifications, kebab/"more" menus, tooltips on hover, date pickers, dialogs, context menus, toasts, collapsible panels). For each: open it (Playwright **actionability** auto-checks _Visible·Stable·Receives-events·Enabled_ — a click that times out on a visible trigger is itself an occlusion finding); then assert layering with `browser_evaluate`:

```js
() => {
  const p = document.querySelector('[role="menu"],[role="dialog"],[role="listbox"]');
  if (!p) return { err: 'overlay not in DOM' };
  const r = p.getBoundingClientRect();
  const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  return {
    onTop: p.contains(top),
    clipped: p.scrollWidth > p.clientWidth,
    offViewport: r.right > innerWidth || r.bottom > innerHeight || r.left < 0 || r.top < 0,
  };
};
```

`onTop:false` → rendered behind (z-index/stacking/portal bug). `offViewport`/`clipped` → clipped/escaping. Screenshot to confirm; verify Esc/outside-click dismisses and focus returns.

**4.2 Layout / i18n scan** (`browser_evaluate`, per page): horizontal overflow (`documentElement.scrollWidth > clientWidth`); off-viewport main regions; **un-interpolated i18n** — scan visible text for `/\{\{[^}]+\}\}/` (any hit = missing interpolation, console-silent); clipped text where the full string matters.

**4.3 Critical flows** (admin, real interactions): **Auth** (logout→login; wrong password → visible inline error, anchor on `role="alert"` not copy; valid login → authenticated state; profile/settings load). **Navigation** (each entry point; nav links present, on-top, clickable — 4.1 on the menus). **Communication** (open the module + a conversation; thread renders by screenshot; no error after settle). **CRUD** (open list; create → form/dialog opens on-top (4.1) with all fields; close unsaved). **Responsive** (375×812: home+login screenshot, 4.1 on mobile nav + 4.2 overflow; restore 1280×800). **Error** (`/no-such-route` → the router's NotFound renders by screenshot, no white crash).

## Step 5 — report

State: URL tested (flag if a conventional port served a different app); routes discovered vs tested (0 skips unless documented; list param-route skips); flows 6/6; overlay surfaces triggered + layout/i18n scans. Then per-route render results, visual/interaction results, flow results, and findings (each with a screenshot + console/elementFromPoint excerpt). End with GLOBAL STATUS OK/KO.

Severity: white crash / auth bypass = **critique**; functional break, overlay-behind that blocks interaction, perpetual spinner = **majeur**; cosmetic clipping, un-interpolated i18n, console-silent guest 403 = **mineur**.

Close with the **graduation candidates** (AgDR-0238): stable validated flows and fixed findings worth a committed `@playwright/test` regression spec.

## Step 6 — issue creation (delegated)

For each FAIL, invoke **[paved-road-issue-from-finding](../paved-road-issue-from-finding/SKILL.md)** (it owns dedup, labels, critical-path, and the correct forge — on a Forgejo paved road, the agent `write:issue` token via REST per AgDR-0214, not `gh`). Finding: `title [BROWSER-FAIL] <route-or-surface> — <desc>`, severity, `repo {{ORG}}/{{FRONTEND_REPO}}`, `labels [browser-test, bug, <severity>]` (+ `ux` for visual/layout/i18n), `critical_path` (auth routes), body (role + problem + screenshot + excerpt).

## Parallelism

Route batches MAY parallelise via the Task tool (`subagent_type: explore`, [AgDR-0167](../../../docs/agdr/AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md)) — but each worker needs its **own** browser session (Playwright MCP shares no state; two sessions on one profile collide on the lock). One worker = one isolated browser.

## References

Router `{{FRONTEND_REPO}}/{{ROUTER_FILE}}` (AgDR-0044) · registry `{{FRONTEND_REPO}}/{{MODULE_REGISTRY}}` · Playwright [actionability](https://playwright.dev/docs/actionability) (occlusion oracle) + [visual comparisons](https://playwright.dev/docs/test-snapshots) · AgDR-0115/0117/0118.
