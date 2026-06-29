// Canonical error code registry — paved-road baseline per AgDR-0079.
// Codes follow Stripe-style hierarchical dot-separated naming.
// Consumer projects extend by merging additional entries; do not rename or
// repurpose the baseline codes since clients may have i18n bindings on them.

export const ERROR_CODES = {
  // auth
  'auth.invalid_credentials': { status: 401, title: 'Invalid credentials' },
  'auth.session_expired': { status: 401, title: 'Session expired' },
  'auth.mfa_required': { status: 401, title: 'MFA required' },
  'auth.mfa_invalid': { status: 401, title: 'MFA code invalid' },
  'auth.session_limit_exceeded': {
    status: 409,
    title: 'Session limit exceeded',
  },
  'auth.provider_conflict': {
    status: 409,
    title: 'Authentication provider conflict',
  },

  // authorization
  'authorization.role_insufficient': {
    status: 403,
    title: 'Insufficient role',
  },
  'authorization.tenant_mismatch': {
    status: 403,
    title: 'Tenant access denied',
  },
  'authorization.email_unverified': {
    status: 403,
    title: 'Email not verified',
  },

  // validation
  'validation.schema': { status: 422, title: 'Validation failed' },
  'validation.field_required': { status: 422, title: 'Field required' },
  'validation.field_format': { status: 422, title: 'Invalid field format' },
  'validation.field_range': { status: 422, title: 'Value out of range' },
  'validation.relation': { status: 422, title: 'Invalid relation' },
  'validation.password_pwned': {
    status: 422,
    title: 'Password found in known breaches',
  },

  // resource
  'resource.not_found': { status: 404, title: 'Resource not found' },
  'resource.deleted': { status: 410, title: 'Resource deleted' },

  // request (client-side request errors that are not payload-schema failures)
  'request.method_not_allowed': { status: 405, title: 'Method not allowed' },
  'request.payload_too_large': { status: 413, title: 'Payload too large' },
  'request.unsupported_media_type': { status: 415, title: 'Unsupported media type' },

  // conflict
  'conflict.unique_violation': {
    status: 409,
    title: 'Resource already exists',
  },
  'conflict.optimistic_lock': { status: 409, title: 'Concurrent update' },
  'conflict.foreign_key': { status: 409, title: 'Referenced resource missing' },

  // rate / idempotency
  'rate_limit.exceeded': { status: 429, title: 'Rate limit exceeded' },
  'idempotency.key_conflict': {
    status: 409,
    title: 'Idempotency key conflict',
  },
  'idempotency.key_required': { status: 400, title: 'Idempotency key required' },
  'idempotency.in_flight': { status: 409, title: 'Idempotency request in flight' },
  'idempotency.body_mismatch': { status: 422, title: 'Idempotency body mismatch' },

  // payment
  'payment.card_declined': { status: 402, title: 'Payment declined' },

  // feature availability (the dependency is up; the capability is intentionally off)
  'feature.disabled': { status: 503, title: 'Feature disabled' },

  // infra
  'infra.database_unavailable': { status: 503, title: 'Database unavailable' },
  // Generic 503 — a dependency the request needed is unavailable, but it is NOT
  // necessarily the database (e.g. Redis or the object store). The bare-503
  // fallback (AgDR-0079): a non-DB outage must not be mislabelled DB-down (#724).
  'infra.service_unavailable': { status: 503, title: 'Service unavailable' },
  'infra.storage_unavailable': { status: 503, title: 'Storage unavailable' },
  'infra.upstream_timeout': { status: 504, title: 'Upstream timeout' },
  'infra.unexpected': { status: 500, title: 'Internal server error' },
} as const;

export type ErrorCode = keyof typeof ERROR_CODES;
