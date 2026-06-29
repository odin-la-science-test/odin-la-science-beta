// USERS API — backed by the orval-generated client (AgDR-0080).
import type { UserDto, UserSearchResultDto } from '@/api/generated/schemas';
import {
  userControllerChangePassword,
  userControllerSearch,
  userControllerUpdateAvatar,
  userControllerUpdateMe,
} from '@/api/generated/users/users';
import type { ApiResult } from '@/api/module-api-factory';

export type UserSearchResult = UserSearchResultDto;
export type UserDTO = UserDto;

export const usersApi = {
  search: (query: string): Promise<ApiResult<UserSearchResultDto[]>> =>
    userControllerSearch({ query }).then((r) => ({ data: r.data })),

  updateProfile: (data: { firstName: string; lastName: string }): Promise<ApiResult<UserDto>> =>
    userControllerUpdateMe(data).then((d) => ({ data: d })),

  updateAvatar: (avatarId: string | null): Promise<ApiResult<UserDto>> =>
    userControllerUpdateAvatar({ avatarId }).then((d) => ({ data: d })),

  // A 401 here means the *current* password is wrong (a recoverable domain error),
  // NOT a session expiry — skipAuthRedirect prevents the interceptor from
  // refreshing-then-logging-out and ejecting the user (the handler shows an inline
  // "current password incorrect" toast on UNAUTHORIZED instead).
  changePassword: (currentPassword: string, newPassword: string) =>
    userControllerChangePassword({ currentPassword, newPassword }, { skipAuthRedirect: true }),
};
