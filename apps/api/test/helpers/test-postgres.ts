import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { spawnSync } from 'child_process';
import { Wait } from 'testcontainers';

export interface TestPostgresHandle {
  container: StartedPostgreSqlContainer;
  uri: string;
  cleanup: () => Promise<void>;
}

/**
 * Spawn an isolated Postgres for integration tests + run prisma migrations.
 *
 * Two modes, selected by the `OLS_TEST_NETWORK` env var:
 *
 * - **Local (unset)** — original pattern: bridged container, host-port wait,
 *   `getConnectionUri()` exposing the mapped host port. Node runs on the host
 *   (Windows / macOS / Linux dev box) and reaches Postgres via 127.0.0.1.
 *
 * - **CI (set)** — the job container runs on a per-workflow Docker bridge net.
 *   `kube-router` (k3s CNI co-located on the runner host) enforces
 *   `FORWARD policy DROP` which prevents bridge → host-published-port traffic,
 *   so the default host-port wait strategy times out (AgDR-0107 §gotcha #5 — DooD
 *   networking; diagnosed 2026-05-28). Workaround: attach the Postgres container to the same network
 *   as the job, wait on the readiness log line, and address Postgres by its
 *   internal container DNS name on port 5432 — bridge-internal traffic is not
 *   touched by kube-router's FORWARD chain.
 *
 * The job CI step that exports `OLS_TEST_NETWORK` lives in
 * `.forgejo/workflows/api-deploy.yml` (the `test` job).
 */
export async function startTestPostgres(): Promise<TestPostgresHandle> {
  const networkMode = process.env.OLS_TEST_NETWORK;

  let builder = new PostgreSqlContainer('postgres:16-alpine');

  if (networkMode) {
    builder = builder
      .withNetworkMode(networkMode)
      .withWaitStrategy(Wait.forLogMessage(/database system is ready to accept connections/u, 2));
  }

  const container = await builder.start();

  const uri = networkMode ? buildInternalUri(container) : container.getConnectionUri();

  process.env.DATABASE_URL = uri;

  const prismaBin = `${process.cwd()}/node_modules/.bin/prisma${process.platform === 'win32' ? '.cmd' : ''}`;
  // eslint-disable-next-line sonarjs/os-command -- hardcoded prisma CLI in integration-test setup, no user input
  const migration = spawnSync(prismaBin, ['migrate', 'deploy'], {
    shell: true,
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: uri },
    stdio: 'pipe',
  });
  if (migration.status !== 0 || migration.error) {
    const stdout = migration.stdout?.toString() ?? '';
    const stderr = migration.stderr?.toString() ?? '';
    await container.stop().catch(() => undefined);
    throw new Error(
      `prisma migrate deploy failed (status=${String(migration.status)}): ${migration.error?.message ?? ''}\nstdout: ${stdout}\nstderr: ${stderr}`,
    );
  }

  return {
    container,
    uri,
    cleanup: async () => {
      await container.stop();
    },
  };
}

function buildInternalUri(container: StartedPostgreSqlContainer): string {
  const name = container.getName().replace(/^\//u, '');
  return `postgresql://${container.getUsername()}:${container.getPassword()}@${name}:5432/${container.getDatabase()}`;
}
