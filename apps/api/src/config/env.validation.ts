import { z } from 'zod';

/**
 * Environment-variable validation schema (Zod — AgDR-0065).
 * EBSE guide: env-config — every required var is validated at startup.
 * The application refuses to start if a var is missing or invalid.
 *
 * Zod notes (env variables always arrive as strings):
 * - `z.coerce.boolean()` is a trap (`Boolean('false') === true`) → booleans
 *   go through `booleanFromEnv`, which maps 'true'/'false' → bool.
 * - `z.coerce.number()` converts numbers; `.default()` short-circuits absence.
 * - `z.looseObject` (and NOT `strictObject`) lets out-of-schema variables
 *   through, otherwise `ConfigService.get` would no longer see them.
 */

/** Boolean from an env variable ('true'/'false' string → boolean). */
function booleanFromEnv(defaultValue: boolean) {
  return z
    .preprocess((value) => {
      if (typeof value === 'boolean') return value;
      if (value === 'true') return true;
      if (value === 'false') return false;
      return value; // any other value is rejected by z.boolean()
    }, z.boolean())
    .default(defaultValue);
}

/** Optional URL that also accepts the empty string (parity with Joi `.allow('')`). */
const optionalUrl = z.union([z.url(), z.literal('')]);

export const envSchema = z
  .looseObject({
    // Server
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
    // Graceful-shutdown drain window in ms (AgDR-0072): time between flipping
    // /health/ready to 503 and closing the app, so the load balancer observes
    // the unready state and stops routing before the server closes.
    SHUTDOWN_DRAIN_MS: z.coerce.number().int().min(0).default(5000),

    // Database — postgres(ql) scheme required
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),

    // Redis (cache + rate limiting)
    REDIS_HOST: z.string().default('localhost'),
    REDIS_PORT: z.coerce.number().int().min(1).max(65535).default(6379),
    // Redis password — required in dev and prod
    REDIS_PASSWORD: z.string().min(1),

    // JWT auth — HMAC-SHA256 key, minimum 32 chars (256 bits)
    JWT_SECRET: z.string().min(32),
    // Access-token lifetime in seconds (max 15 min — OWASP)
    JWT_ACCESS_EXPIRATION: z.coerce.number().int().min(60).max(900).default(900),
    // Refresh-token lifetime in seconds (default 7 days)
    JWT_REFRESH_EXPIRATION: z.coerce.number().int().min(3600).default(604800),

    // Cookies
    COOKIE_SECURE: booleanFromEnv(false),

    // CORS — comma-separated list of allowed origins
    CORS_ORIGINS: z.string().default('http://localhost:3000'),

    // Frontend
    FRONTEND_URL: z.url(),

    // Email
    MAIL_ENABLED: booleanFromEnv(false),
    SMTP_HOST: z.string().default(''),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
    SMTP_USER: z.string().default(''),
    SMTP_PASSWORD: z.string().default(''),
    MAIL_FROM_ADDRESS: z.email().default('noreply@odinlascience.fr'),
    MAIL_FROM_NAME: z.string().default('Odin La Science'),

    // Google OAuth (optional)
    GOOGLE_CLIENT_ID: z.string().default(''),
    GOOGLE_CLIENT_SECRET: z.string().default(''),
    GOOGLE_REDIRECT_URI: optionalUrl.default(
      'http://localhost:3000/api/auth/oauth2/google/callback',
    ),

    // Generic OIDC issuer (optional, AgDR-0187) — populate all four to enable a
    // second federated-login provider via openid-client discovery (institutional
    // IdP, etc.). Empty by default; OidcService.isConfigured('generic') gates use.
    OIDC_ISSUER_URL: z.string().default(''),
    OIDC_CLIENT_ID: z.string().default(''),
    OIDC_CLIENT_SECRET: z.string().default(''),
    OIDC_REDIRECT_URI: z.string().default(''),
    OIDC_SCOPE: z.string().default('openid email profile'),

    // CAS — Université de Lille (optional)
    CAS_SERVER_URL: z.url().default('https://cas.univ-lille.fr/cas'),
    CAS_SERVICE_URL: optionalUrl.default('http://localhost:3000/api/auth/cas/callback'),

    // TOTP / MFA — AES-256-GCM key (64 hex chars = 32 bytes) — REQUIRED
    TOTP_ENCRYPTION_KEY: z
      .string()
      .length(64)
      .regex(/^[0-9a-fA-F]+$/, 'doit etre composee de caracteres hexadecimaux'),

    // Swagger (disabled in prod by default)
    SWAGGER_ENABLED: booleanFromEnv(false),
    SWAGGER_USER: z.string().default(''),
    SWAGGER_PASSWORD: z.string().default(''),

    // Prometheus /metrics Basic-auth gate (AgDR-0069 single-source env contract).
    // When both are set the Express /metrics route requires Basic auth; left
    // empty, the route relies on the upstream Caddy path block.
    PROMETHEUS_USER: z.string().default(''),
    PROMETHEUS_PASSWORD: z.string().default(''),

    // MinIO (object storage)
    // eslint-disable-next-line sonarjs/no-clear-text-protocols -- internal MinIO endpoint default over the docker network; TLS terminates at the edge proxy
    MINIO_ENDPOINT: z.url().default('http://minio:9000'),
    MINIO_ROOT_USER: z.string().min(1), // MinIO access key
    MINIO_ROOT_PASSWORD: z.string().min(1), // MinIO secret key

    // File storage — per-user quota in bytes (default 500 MB)
    STORAGE_QUOTA_BYTES_PER_USER: z.coerce
      .number()
      .int()
      .min(1024 * 1024)
      .default(500 * 1024 * 1024),

    // GlitchTip / Sentry (optional — error tracking)
    SENTRY_DSN: optionalUrl.optional(),
    SENTRY_ENVIRONMENT: z.string().default('development'),
    SENTRY_TRACES_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0.2),

    // OpenTelemetry (optional — distributed tracing)
    OTEL_EXPORTER_OTLP_ENDPOINT: optionalUrl.optional(),
    OTEL_SERVICE_NAME: z.string().default('ols-backend'),

    // Unleash feature flags (AgDR-0148 — optional; absent ⇒ flags resolve to
    // their caller-supplied defaults, so local/CI boot is platform-independent)
    UNLEASH_URL: optionalUrl.optional(),
    UNLEASH_API_TOKEN: z.string().optional(),

    // Self-hosted LLM gateway (AgDR-0174) — the ONLY in-app AI corrector
    // (AgDR-0206) via the EU Mistral model on Ollama (AgDR-0218/0219). Absent ⇒
    // text correction is unavailable (ai.service throws ServiceUnavailable);
    // there is no rule-based fallback. .optional(): absence is the valid
    // "feature off" state, not a required var.
    LITELLM_BASE_URL: optionalUrl.optional(),
    LITELLM_API_KEY: z.string().optional(),
    AI_CORRECTION_MODEL: z.string().default('mistral-self-host'),

    // TURN relay (coturn) for WebRTC — #635 / AgDR-LOCAL-0014 trip-wire (a).
    // All optional: absent ⇒ STUN-only fallback (today's behaviour, calls still
    // work for the ~90% of peers not behind symmetric NAT). TURN_STATIC_AUTH_SECRET
    // is the coturn `static-auth-secret` shared with the relay; only the derived
    // ephemeral credential is ever sent to the browser (never the raw secret —
    // AgDR-0163). TURN_URLS is a comma-separated list of turn:/turns: URLs.
    TURN_STATIC_AUTH_SECRET: z.string().optional(),
    TURN_URLS: z.string().optional(),
    TURN_CRED_TTL_SECONDS: z.coerce.number().int().min(60).default(3600),
    // C2PA / ISO 22144 Content Credential signing (AgDR-LOCAL-0040 #487). The
    // ES256 cert + key for the lab-as-origin inspection Content Credential.
    // Secrets ⇒ injected from OVH Secret Manager (AgDR-0105). Absent ⇒ the
    // sealed export signs with the built-in C2PA test certificate, flagged
    // signerTrust='development' (NOT a production trust anchor). .optional():
    // absence is the valid "dev signer" state, not a boot error.
    C2PA_SIGN_CERT_PEM: z.string().optional(),
    C2PA_SIGN_KEY_PEM: z.string().optional(),
    // RFC 3161 timestamp authority. c2pa-node's local signer REQUIRES a reachable
    // TSA, so the Content-Credential export makes a network call to it at sign
    // time. Absent ⇒ the C2PA library's built-in default TSA. Override to point at
    // your own/another TSA; signing fails (the endpoint 500s, other exports are
    // unaffected) if the TSA is unreachable.
    C2PA_TSA_URL: optionalUrl.optional(),
  })
  .refine((env) => !env.MAIL_ENABLED || env.SMTP_HOST.trim().length > 0, {
    error: 'SMTP_HOST est requis quand MAIL_ENABLED=true',
    path: ['SMTP_HOST'],
  });

export type Env = z.infer<typeof envSchema>;

/**
 * `validate` function for `ConfigModule.forRoot` (replaces the Joi
 * `validationSchema` option). Throws a readable error at boot — the application
 * refuses to start — if a variable is missing or invalid. All errors are
 * reported at once (equivalent to the old Joi `abortEarly: false`).
 */
export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => {
        const path = issue.path.join('.') || '(racine)';
        return `  - ${path}: ${issue.message}`;
      })
      .join('\n');
    throw new Error(`Validation des variables d'environnement echouee :\n${details}`);
  }
  return result.data;
}
