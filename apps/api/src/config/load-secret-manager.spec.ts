import { loadSecretManagerSecrets, type MtlsGet } from './load-secret-manager';

// Use this test file itself as a stand-in existing file for the cert/key/CA paths
// so the loader's readFileSync succeeds; the actual mTLS call is injected (faked),
// so the file *contents* are irrelevant here.
const certFiles = {
  OVH_SECRET_MANAGER_CERT: __filename,
  OVH_SECRET_MANAGER_KEY: __filename,
  OVH_SECRET_MANAGER_CA: __filename,
};

describe('loadSecretManagerSecrets (AgDR-0069, mTLS)', () => {
  it('is a no-op when ADDR / CERT / KEY are unset (environment-only)', async () => {
    const httpGet = jest.fn();
    const env: NodeJS.ProcessEnv = { EXISTING: 'keep' };

    await loadSecretManagerSecrets(env, httpGet);

    expect(httpGet).not.toHaveBeenCalled();
    expect(env).toEqual({ EXISTING: 'keep' });
  });

  it('reads the KV2 secret over mTLS and merges into env (coercing scalars)', async () => {
    const httpGet: MtlsGet = jest.fn().mockResolvedValue({
      status: 200,
      body: JSON.stringify({
        data: {
          data: {
            JWT_SECRET: 'from-sm',
            PORT: 8080,
            FLAG: true,
            NESTED: { a: 1 },
          },
        },
      }),
    });
    const env: NodeJS.ProcessEnv = {
      OVH_SECRET_MANAGER_ADDR: 'https://eu-west-par.okms.ovh.net/api/dom',
      ...certFiles,
      EXISTING: 'keep',
    };

    await loadSecretManagerSecrets(env, httpGet);

    expect(httpGet).toHaveBeenCalledWith(
      'https://eu-west-par.okms.ovh.net/api/dom/v1/secret/data/ols',
      expect.objectContaining({
        cert: expect.any(String),
        key: expect.any(String),
      }),
    );
    expect(env.JWT_SECRET).toBe('from-sm');
    expect(env.PORT).toBe('8080'); // number coerced
    expect(env.FLAG).toBe('true'); // boolean coerced
    expect(env.NESTED).toBeUndefined(); // non-scalar skipped
    expect(env.EXISTING).toBe('keep'); // untouched
  });

  it('honours OVH_SECRET_MANAGER_PATH and normalises a leading slash', async () => {
    const httpGet: MtlsGet = jest.fn().mockResolvedValue({
      status: 200,
      body: JSON.stringify({ data: { data: {} } }),
    });

    await loadSecretManagerSecrets(
      {
        OVH_SECRET_MANAGER_ADDR: 'https://x.okms.ovh.net/api/dom/',
        ...certFiles,
        OVH_SECRET_MANAGER_PATH: '/secret/data/custom',
      },
      httpGet,
    );

    expect(httpGet).toHaveBeenCalledWith(
      'https://x.okms.ovh.net/api/dom/v1/secret/data/custom',
      expect.anything(),
    );
  });

  it('throws on a non-200 response (bad cert / IAM policy / wrong path)', async () => {
    const httpGet: MtlsGet = jest.fn().mockResolvedValue({ status: 403, body: '' });

    await expect(
      loadSecretManagerSecrets(
        {
          OVH_SECRET_MANAGER_ADDR: 'https://x.okms.ovh.net/api/dom',
          ...certFiles,
        },
        httpGet,
      ),
    ).rejects.toThrow(/HTTP 403/);
  });

  it('throws when the store is unreachable (mTLS GET rejects)', async () => {
    const httpGet: MtlsGet = jest.fn().mockRejectedValue(new Error('ECONNREFUSED'));

    await expect(
      loadSecretManagerSecrets(
        {
          OVH_SECRET_MANAGER_ADDR: 'https://x.okms.ovh.net/api/dom',
          ...certFiles,
        },
        httpGet,
      ),
    ).rejects.toThrow(/fetch failed.*ECONNREFUSED/);
  });

  it('throws when the response is not KV2 shaped', async () => {
    const httpGet: MtlsGet = jest.fn().mockResolvedValue({
      status: 200,
      body: JSON.stringify({ wrong: 'shape' }),
    });

    await expect(
      loadSecretManagerSecrets(
        {
          OVH_SECRET_MANAGER_ADDR: 'https://x.okms.ovh.net/api/dom',
          ...certFiles,
        },
        httpGet,
      ),
    ).rejects.toThrow(/no data\.data/);
  });

  it('throws when the cert/key files cannot be read', async () => {
    const httpGet = jest.fn();

    await expect(
      loadSecretManagerSecrets(
        {
          OVH_SECRET_MANAGER_ADDR: 'https://x.okms.ovh.net/api/dom',
          OVH_SECRET_MANAGER_CERT: '/nonexistent/client.crt',
          OVH_SECRET_MANAGER_KEY: '/nonexistent/client.key',
        },
        httpGet,
      ),
    ).rejects.toThrow(/cannot read mTLS/);
    expect(httpGet).not.toHaveBeenCalled();
  });
});
