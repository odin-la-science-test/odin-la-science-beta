import { Test, type TestingModule } from '@nestjs/testing';

import { MfaController } from './mfa.controller';
import { MfaService } from './mfa.service';

jest.mock('otplib', () => ({
  authenticator: { options: {}, generate: jest.fn(), verify: jest.fn() },
  generateSecret: jest.fn(() => 'TESTSECRET'),
  generateURI: jest.fn(() => 'otpauth://totp/Test?secret=TESTSECRET'),
  verifySync: jest.fn(),
}));
jest.mock('./mfa.service');

function mockReq(userId = 1n) {
  return { user: { id: userId } } as any;
}

const mockMfaService = {
  setupMfa: jest.fn(),
  verifyAndEnable: jest.fn(),
  getRemainingCodesCount: jest.fn(),
  regenerateCodes: jest.fn(),
  disable: jest.fn(),
};

async function buildController(): Promise<MfaController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [MfaController],
    providers: [{ provide: MfaService, useValue: mockMfaService }],
  }).compile();
  return module.get(MfaController);
}

describe('MfaController', () => {
  let controller: MfaController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  it('setup returns secret + QR', async () => {
    mockMfaService.setupMfa.mockResolvedValue({
      secret: 'TESTSECRET',
      qrCodeUrl: 'data:image/png;base64,abc',
      otpauthUrl: 'otpauth://totp/Test',
    });
    const result = await controller.setup(mockReq());
    expect(mockMfaService.setupMfa).toHaveBeenCalledWith(1n);
    expect(result.secret).toBe('TESTSECRET');
  });

  it('enable returns recoveryCodes', async () => {
    mockMfaService.verifyAndEnable.mockResolvedValue({
      recoveryCodes: ['A', 'B'],
    });
    const result = await controller.enable(mockReq(), {
      token: '123456',
    });
    expect(mockMfaService.verifyAndEnable).toHaveBeenCalledWith(1n, '123456');
    expect(result.recoveryCodes).toHaveLength(2);
  });

  it('recoveryCodes returns the remaining count', async () => {
    mockMfaService.getRemainingCodesCount.mockResolvedValue({ remaining: 6 });
    const result = await controller.recoveryCodes(mockReq());
    expect(result.remaining).toBe(6);
  });

  it('regenerateCodes returns the new codes', async () => {
    mockMfaService.regenerateCodes.mockResolvedValue({
      recoveryCodes: ['X', 'Y', 'Z'],
    });
    const result = await controller.regenerateCodes(mockReq(), {
      token: '654321',
    });
    expect(mockMfaService.regenerateCodes).toHaveBeenCalledWith(1n, '654321');
    expect(result.recoveryCodes).toHaveLength(3);
  });

  it('disable calls mfa.disable and returns nothing', async () => {
    mockMfaService.disable.mockResolvedValue(undefined);
    const result = await controller.disable(mockReq(), {
      currentPassword: 'Pass1!',
      token: '000000',
    });
    expect(mockMfaService.disable).toHaveBeenCalledWith(1n, 'Pass1!', '000000');
    expect(result).toBeUndefined();
  });
});
