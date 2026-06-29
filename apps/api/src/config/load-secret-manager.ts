// AgDR-0069 — optional runtime secret fetch from OVHcloud Secret Manager (AgDR-0105).
//
// OVH Secret Manager exposes a HashiCorp Vault KV2-compatible API over **mutual
// TLS**: the app authenticates with an OKMS *access certificate* (client cert +
// private key) and verifies the server with the OKMS CA — there is no bearer
// token. When OVH_SECRET_MANAGER_ADDR + _CERT + _KEY are set, fetch the KV2 secret
// at boot and merge its key/values into `process.env` BEFORE the zod env
// validation runs (`ConfigModule.forRoot({ validate })` executes during
// `NestFactory.create`). The rest of the app then consumes them via
// `@nestjs/config` unchanged — no SecretsService, no per-consumer refactor.
//
// Unset → NO-OP: secrets come from the environment (`.env` injected at
// compose-up), i.e. the current behaviour. So this ships inert; the cutover is
// mounting the cert/key/CA + setting the env vars + a restart.
//
// The store is authoritative for the keys it provides: configured-but-unreachable
// THROWS (loud — an opted-in managed store being unreachable is an ops incident,
// not a reason to silently fall back to a possibly-empty environment).
// No `node-vault` / `undici` dependency — a single mTLS GET via `node:https`.

import { readFileSync } from 'node:fs';
import { request } from 'node:https';

interface VaultKvV2Response {
  data?: { data?: Record<string, unknown> };
}

interface MtlsOptions {
  cert: string;
  key: string;
  ca?: string;
  timeoutMs: number;
}

export interface HttpGetResult {
  status: number;
  body: string;
}

/** Single mTLS GET via node:https. Injectable so the loader stays unit-testable. */
export type MtlsGet = (url: string, opts: MtlsOptions) => Promise<HttpGetResult>;

const mtlsGet: MtlsGet = (url, { cert, key, ca, timeoutMs }) =>
  new Promise<HttpGetResult>((resolve, reject) => {
    const req = request(url, { method: 'GET', cert, key, ca, timeout: timeoutMs }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => resolve({ status: res.statusCode ?? 0, body }));
    });
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error(`request timed out after ${timeoutMs}ms`)));
    req.end();
  });

export async function loadSecretManagerSecrets(
  env: NodeJS.ProcessEnv = process.env,
  httpGet: MtlsGet = mtlsGet,
): Promise<void> {
  const addr = env.OVH_SECRET_MANAGER_ADDR;
  const certFile = env.OVH_SECRET_MANAGER_CERT;
  const keyFile = env.OVH_SECRET_MANAGER_KEY;
  // Not configured (no endpoint or no mTLS material) → environment-only behaviour.
  if (!addr || !certFile || !keyFile) return;

  const path = (env.OVH_SECRET_MANAGER_PATH ?? 'secret/data/ols').replace(/^\//, '');
  const url = `${addr.replace(/\/$/, '')}/v1/${path}`;
  const timeoutMs = Number(env.OVH_SECRET_MANAGER_TIMEOUT_MS ?? 5000);
  const caFile = env.OVH_SECRET_MANAGER_CA;

  let cert: string;
  let key: string;
  let ca: string | undefined;
  try {
    cert = readFileSync(certFile, 'utf8');
    key = readFileSync(keyFile, 'utf8');
    ca = caFile ? readFileSync(caFile, 'utf8') : undefined;
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    throw new Error(`OVH Secret Manager: cannot read mTLS cert/key/CA files: ${reason}`);
  }

  let res: HttpGetResult;
  try {
    res = await httpGet(url, { cert, key, ca, timeoutMs });
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    throw new Error(`OVH Secret Manager fetch failed (${url}): ${reason}`);
  }

  if (res.status !== 200) {
    throw new Error(
      `OVH Secret Manager returned HTTP ${res.status} for "${path}" (cert? IAM policy? wrong path?)`,
    );
  }

  const body = JSON.parse(res.body) as VaultKvV2Response;
  const secrets = body.data?.data;
  if (!secrets || typeof secrets !== 'object') {
    throw new Error(
      `OVH Secret Manager response for "${path}" had no data.data object (expected KV v2 shape)`,
    );
  }

  // The store is authoritative for the keys it provides; other env vars are left as-is.
  // KV secrets are scalar strings in practice; coerce primitives, skip non-scalars.
  for (const [secretKey, value] of Object.entries(secrets)) {
    if (typeof value === 'string') {
      env[secretKey] = value;
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      env[secretKey] = String(value);
    }
  }
}
