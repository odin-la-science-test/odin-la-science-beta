import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { getLoggerToken } from 'nestjs-pino';

import { OAuthController } from './oauth.controller';
import { OAuthAuthService } from './oauth-auth.service';
import { OAuthStateService } from './oauth-state.service';
import { OidcService } from './oidc.service';

jest.mock('otplib', () => ({
  authenticator: { options: {}, generate: jest.fn(), verify: jest.fn() },
  generateSecret: jest.fn(() => 'TESTSECRET'),
  generateURI: jest.fn(() => 'otpauth://totp/Test?secret=TESTSECRET'),
  verifySync: jest.fn(),
}));
jest.mock('./oauth-auth.service');
jest.mock('./oauth-state.service');
jest.mock('./oidc.service');

function mockReply() {
  return {
    redirect: jest.fn(),
    code: jest.fn().mockReturnThis(),
    send: jest.fn(),
    cookie: jest.fn(),
  } as any;
}

function mockReq() {
  return {
    headers: { 'user-agent': 'test-agent' },
    socket: { remoteAddress: '127.0.0.1' },
  } as any;
}

const mockOAuthAuthService = {
  authenticateWithGoogle: jest.fn(),
  authenticateWithCas: jest.fn(),
};

const mockOAuthStateService = {
  store: jest.fn(),
  consume: jest.fn(),
};

const mockOidcService = {
  isConfigured: jest.fn(),
  buildAuthUrl: jest.fn(),
  exchangeCode: jest.fn(),
};

const mockConfig = {
  get: jest.fn((key: string) => {
    const values: Record<string, string> = {
      GOOGLE_CLIENT_ID: 'google-client-id',
      GOOGLE_REDIRECT_URI: 'http://localhost/callback',
      FRONTEND_URL: 'http://localhost:3000',
      CAS_SERVER_URL: 'https://cas.example.com',
      CAS_SERVICE_URL: 'http://localhost/cas-callback',
      COOKIE_SECURE: 'false',
      JWT_ACCESS_EXPIRATION: '900',
      JWT_REFRESH_EXPIRATION: '604800',
    };
    return values[key];
  }),
};

async function buildController(): Promise<OAuthController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [OAuthController],
    providers: [
      {
        provide: getLoggerToken(OAuthController.name),
        useValue: {
          info: jest.fn(),
          warn: jest.fn(),
          error: jest.fn(),
          debug: jest.fn(),
        },
      },
      { provide: OAuthAuthService, useValue: mockOAuthAuthService },
      { provide: OAuthStateService, useValue: mockOAuthStateService },
      { provide: OidcService, useValue: mockOidcService },
      { provide: ConfigService, useValue: mockConfig },
    ],
  }).compile();
  return module.get(OAuthController);
}

describe('OAuthController', () => {
  let controller: OAuthController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  // googleLogin

  it('googleLogin redirects to Google + stores the PKCE verifier by state', async () => {
    mockOidcService.isConfigured.mockReturnValue(true);
    mockOidcService.buildAuthUrl.mockResolvedValue({
      url: 'https://accounts.google.com/o/oauth2/v2/auth?state=random-state',
      state: 'random-state',
      codeVerifier: 'verifier-xyz',
    });
    const reply = mockReply();
    await controller.googleLogin(reply);
    expect(reply.redirect).toHaveBeenCalledWith(expect.stringContaining('accounts.google.com'));
    expect(mockOAuthStateService.store).toHaveBeenCalledWith('random-state', 'verifier-xyz');
  });

  // googleCallback

  it('googleCallback redirects to /oauth-callback?status=success after successful auth', async () => {
    mockOAuthStateService.consume.mockResolvedValue('verifier-xyz');
    mockOidcService.exchangeCode.mockResolvedValue({
      sub: 'g-sub',
      email: 'u@ols.fr',
    });
    mockOAuthAuthService.authenticateWithGoogle.mockResolvedValue({
      accessToken: 'acc',
      refreshToken: 'ref',
      user: { id: 1n, email: 'u@ols.fr' },
    });
    const reply = mockReply();
    await controller.googleCallback('code-abc', 'valid-state', mockReq(), reply);
    expect(mockOidcService.exchangeCode).toHaveBeenCalledWith(
      'google',
      'code-abc',
      'valid-state',
      'verifier-xyz',
    );
    expect(reply.redirect).toHaveBeenCalledWith(expect.stringContaining('status=success'));
  });

  it('googleCallback redirects to /login?error=google_error if state is invalid', async () => {
    mockOAuthStateService.consume.mockResolvedValue(null);
    const reply = mockReply();
    await controller.googleCallback('code-abc', 'bad-state', mockReq(), reply);
    expect(reply.redirect).toHaveBeenCalledWith(expect.stringContaining('error=google_error'));
    expect(mockOAuthAuthService.authenticateWithGoogle).not.toHaveBeenCalled();
  });

  it('googleCallback redirects to /login?error=google_error if code is missing', async () => {
    const reply = mockReply();
    await controller.googleCallback('', 'state', mockReq(), reply);
    expect(reply.redirect).toHaveBeenCalledWith(expect.stringContaining('error=google_error'));
  });

  // casLogin

  it('casLogin redirects to the CAS server', () => {
    const reply = mockReply();
    controller.casLogin(reply);
    expect(reply.redirect).toHaveBeenCalledWith(expect.stringContaining('cas.example.com'));
  });

  // casCallback

  it('casCallback redirects to /oauth-callback?status=success after successful CAS auth', async () => {
    mockOAuthAuthService.authenticateWithCas.mockResolvedValue({
      accessToken: 'acc',
      refreshToken: 'ref',
      user: { id: 2n, email: 'cas@ols.fr' },
    });
    const reply = mockReply();
    await controller.casCallback('ticket-abc', mockReq(), reply);
    expect(reply.redirect).toHaveBeenCalledWith(expect.stringContaining('status=success'));
  });

  it('casCallback redirects to /login?error=cas_error if ticket is missing', async () => {
    const reply = mockReply();
    await controller.casCallback('', mockReq(), reply);
    expect(reply.redirect).toHaveBeenCalledWith(expect.stringContaining('error=cas_error'));
  });
});
