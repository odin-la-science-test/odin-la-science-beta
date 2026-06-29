import { Test, type TestingModule } from '@nestjs/testing';
import { AuthProvider, type User, UserRole } from '@prisma/client';

import type { AuthUser } from '../auth/jwt.strategy';
import type { ChangePasswordDto } from './dto/change-password.dto';
import { PublicUserDto } from './dto/public-user.dto';
import type { UpdateUserDto } from './dto/update-user.dto';
import { UserDto } from './dto/user.dto';
import { UserSearchResultDto } from './dto/user-search-result.dto';
import { UserController } from './user.controller';
import { UserService } from './user.service';

const mockUser: User = {
  id: 1n,
  email: 'u@ols.fr',
  password: null,
  firstName: 'Alice',
  lastName: 'Dupont',
  role: UserRole.USER,
  avatarId: null,
  authProvider: AuthProvider.LOCAL,
  externalId: null,
  emailVerified: true,
  mustChangePassword: false,
  mfaEnabled: false,
  mfaSecret: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockReqUser: AuthUser = {
  id: 1n,
  email: 'u@ols.fr',
  role: UserRole.USER,
  isGuest: false,
  sessionId: 'sess',
};

const mockUserService = {
  findById: jest.fn(),
  findPaged: jest.fn(),
  search: jest.fn(),
  update: jest.fn(),
  changePassword: jest.fn(),
  getPreferences: jest.fn(),
  updatePreferences: jest.fn(),
  deleteAccount: jest.fn(),
};

async function buildController(): Promise<UserController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [UserController],
    providers: [{ provide: UserService, useValue: mockUserService }],
  }).compile();
  return module.get(UserController);
}

describe('UserController', () => {
  let controller: UserController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  it('me returns a UserDto', async () => {
    mockUserService.findById.mockResolvedValue(mockUser);
    const result = await controller.me(mockReqUser);
    expect(mockUserService.findById).toHaveBeenCalledWith(mockReqUser.id);
    expect(result).toBeInstanceOf(UserDto);
    expect(result.email).toBe(mockUser.email);
  });

  it('findAll returns a paginated list', async () => {
    mockUserService.findPaged.mockResolvedValue({
      content: [mockUser],
      totalElements: 1,
    });
    const result = await controller.findAll(0, 20);
    expect(mockUserService.findPaged).toHaveBeenCalledWith(0, 20);
    expect(result.content).toHaveLength(1);
    expect(result.totalElements).toBe(1);
    expect(result.page).toBe(0);
    expect(result.size).toBe(20);
  });

  it('search returns matching users', async () => {
    mockUserService.search.mockResolvedValue([mockUser]);
    const result = await controller.search('alice');
    expect(mockUserService.search).toHaveBeenCalledWith('alice');
    expect(result.data).toHaveLength(1);
    expect(result.meta.total).toBe(1);
    expect(result.data[0]).toBeInstanceOf(UserSearchResultDto);
    expect(result.data[0].email).toBe(mockUser.email);
  });

  it('findById returns a PublicUserDto', async () => {
    mockUserService.findById.mockResolvedValue(mockUser);
    const result = await controller.findById(1);
    expect(mockUserService.findById).toHaveBeenCalledWith(BigInt(1));
    expect(result).toBeInstanceOf(PublicUserDto);
  });

  it('updateMe updates the profile', async () => {
    mockUserService.update.mockResolvedValue(mockUser);
    const dto: UpdateUserDto = { firstName: 'Bob', lastName: 'Martin' };
    const result = await controller.updateMe(mockReqUser, dto);
    expect(mockUserService.update).toHaveBeenCalledWith(mockReqUser.id, dto);
    expect(result).toBeInstanceOf(UserDto);
  });

  it('changePassword delegates to userService.changePassword', async () => {
    mockUserService.changePassword.mockResolvedValue(undefined);
    const dto: ChangePasswordDto = {
      currentPassword: 'old',
      newPassword: 'new-password-123',
    };
    await controller.changePassword(mockReqUser, dto);
    expect(mockUserService.changePassword).toHaveBeenCalledWith(mockReqUser.id, dto);
  });

  it('getPreferences returns the preferences', async () => {
    const prefs = { preferencesJson: '{}', version: 1 };
    mockUserService.getPreferences.mockResolvedValue(prefs);
    const result = await controller.getPreferences(mockReqUser);
    expect(mockUserService.getPreferences).toHaveBeenCalledWith(mockReqUser.id);
    expect(result).toBe(prefs);
  });

  it('deleteMyAccount delegates to userService.deleteAccount', async () => {
    mockUserService.deleteAccount.mockResolvedValue(undefined);
    await controller.deleteMyAccount(mockReqUser);
    expect(mockUserService.deleteAccount).toHaveBeenCalledWith(mockReqUser.id);
  });
});
