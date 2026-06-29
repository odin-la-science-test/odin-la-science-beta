// Server-authoritative registry of the audited action classes (AgDR-LOCAL-0029).
//
// AgDR-LOCAL-0029 binds, for OLS's regulated LIMS, the confirm-gate that paved-road
// AgDR-0217 defers to the consumer: the regulated, irreversible action classes
// (AgDR-LOCAL-0010 quality stack + AgDR-LOCAL-0011 ELN lifecycle) must never be
// executed by the AI `ask` layer without a human (OWASP LLM06 — human-in-the-loop;
// ISO/IEC 17025 audit trail).
//
// This registry is the SERVER-SIDE source of truth (never a client-supplied flag —
// AgDR-LOCAL-0029 §"Enforcement locus: server-side … never a client-only check").
// Today the `ask` layer is navigation-only: it resolves a query to a *module* and
// navigates there (AgDR-0217 §2 — navigation is free to auto-resolve), and the
// audited actions below are executed only when a human clicks the real, authz-guarded
// control. The enforced invariant this registry backs is therefore: the `ask`
// resolver can never emit an audited *action* execution. The `endpoints` field
// records the precise classes so that any future `ask → execute` extension is built
// to consult this gate, rather than retro-fitting it.

/** The audited action classes (AgDR-LOCAL-0010 / -0011), keyed by their module. */
export const AUDITED_ACTION_CLASSES = {
  // AgDR-LOCAL-0010 — quality stack
  validation: {
    module: 'validation',
    label: 'QualityValidation approve/reject',
    endpoints: ['PATCH /validations/:id/approve', 'PATCH /validations/:id/reject'],
  },
  'oos-alert': {
    module: 'oos-alert',
    label: 'OutOfSpecAlert resolution',
    endpoints: ['PATCH /oos-alerts/:id/resolve'],
  },
  sop: {
    module: 'sop',
    label: 'StandardProcedure create/version/approve',
    endpoints: ['POST /sops', 'PATCH /sops/:id/approve', 'PATCH /sops/:id/status'],
  },
  // AgDR-LOCAL-0011 — ELN notebook lifecycle (signature, counter-signature,
  // DRAFT → IN_REVIEW → SIGNED). Endpoints deferred per AgDR-LOCAL-0011 (data
  // model exists; lifecycle endpoints not yet implemented) — recorded here so the
  // gate covers them the moment they land.
  notebook: {
    module: 'notebook',
    label: 'ELN signature / counter-signature / lifecycle transition',
    endpoints: ['(deferred per AgDR-LOCAL-0011 — endpoints not yet implemented)'],
  },
} as const;

/** Module keys whose actions are audited (irreversible / regulated). */
export const AUDITED_ACTION_MODULE_KEYS: ReadonlySet<string> = new Set(
  Object.keys(AUDITED_ACTION_CLASSES),
);

/**
 * Whether a resolved module/command id belongs to an audited action class.
 * The `ask` resolver consults this to guarantee it never auto-executes an audited
 * action; navigation to an audited module remains free (AgDR-0217 §2).
 */
export function isAuditedActionModule(id: string): boolean {
  return AUDITED_ACTION_MODULE_KEYS.has(id);
}
