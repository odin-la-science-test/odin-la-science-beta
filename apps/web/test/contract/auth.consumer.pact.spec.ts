// @vitest-environment node
import { MatchersV3, PactV3 } from '@pact-foundation/pact';
import path from 'path';

// Raw `fetch` (not the app's `@/api/http` client) — the consumer migrated off
// axios in AgDR-0052, and a contract test must hit pact's ephemeral mock server
// directly: the app client hardcodes the /api/v1 prefix and would fire its
// refresh-and-retry/forceLogout flow on the 401 interaction below.

const { like, string, integer } = MatchersV3;

const provider = new PactV3({
  consumer: 'OLS-Frontend',
  provider: 'OLS-Backend',
  dir: path.resolve(process.cwd(), 'pacts'),
  logLevel: 'warn',
  pactfileWriteMode: 'overwrite',
});

describe('OLS-Frontend -> OLS-Backend contract (auth)', () => {
  it('POST /auth/login renvoie user + expiresIn sur credentials valides', async () => {
    await provider
      .given('un utilisateur test@ols.fr existe')
      .uponReceiving('une requete de login avec credentials valides')
      .withRequest({
        method: 'POST',
        path: '/api/v1/auth/login',
        headers: { 'Content-Type': 'application/json' },
        body: { email: 'test@ols.fr', password: 'password123' },
      })
      .willRespondWith({
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: {
          user: like({
            id: integer(1),
            email: string('test@ols.fr'),
            firstName: string('Test'),
            lastName: string('User'),
            role: string('USER'),
          }),
          expiresIn: integer(900_000),
        },
      })
      .executeTest(async (mockServer) => {
        const res = await fetch(`${mockServer.url}/api/v1/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'test@ols.fr', password: 'password123' }),
        });
        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.user).toHaveProperty('email');
        expect(data).toHaveProperty('expiresIn');
      });
  });

  it('POST /auth/login renvoie 401 sur credentials invalides', async () => {
    await provider
      .given('aucun etat particulier')
      .uponReceiving('une requete de login avec credentials invalides')
      .withRequest({
        method: 'POST',
        path: '/api/v1/auth/login',
        headers: { 'Content-Type': 'application/json' },
        body: { email: 'wrong@ols.fr', password: 'badpassword' },
      })
      .willRespondWith({
        status: 401,
        headers: { 'Content-Type': 'application/problem+json; charset=utf-8' },
        body: like({
          type: string('about:blank'),
          title: string('Unauthorized'),
          status: integer(401),
          detail: string('Unauthorized'),
          instance: string('/api/v1/auth/login'),
          timestamp: string('2026-04-23T00:00:00'),
        }),
      })
      .executeTest(async (mockServer) => {
        // `fetch` (unlike axios) does not reject on non-2xx — assert the status.
        const res = await fetch(`${mockServer.url}/api/v1/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'wrong@ols.fr', password: 'badpassword' }),
        });
        expect(res.status).toBe(401);
      });
  });

  it('GET /users/me renvoie le profil utilisateur authentifie', async () => {
    await provider
      .given('un utilisateur est authentifie')
      .uponReceiving('une requete GET /users/me avec token valide')
      .withRequest({
        method: 'GET',
        path: '/api/v1/users/me',
        headers: { Authorization: like('Bearer token') },
      })
      .willRespondWith({
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: like({
          id: integer(1),
          email: string('test@ols.fr'),
          firstName: string('Test'),
          lastName: string('User'),
          role: string('USER'),
        }),
      })
      .executeTest(async (mockServer) => {
        const res = await fetch(`${mockServer.url}/api/v1/users/me`, {
          headers: { Authorization: 'Bearer token' },
        });
        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data).toHaveProperty('email');
      });
  });
});
