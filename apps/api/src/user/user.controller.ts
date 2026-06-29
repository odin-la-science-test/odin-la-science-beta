import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../auth/current-user.decorator';
import { DenyGuestGuard } from '../auth/deny-guest.guard';
import type { AuthUser } from '../auth/jwt.strategy';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiCollectionResponse, type Collection, toCollection } from '../common/dto/collection.dto';
import { PagePipe, SizePipe } from '../common/validation/parse-bounded-int.pipe';
import { RequiredQueryPipe } from '../common/validation/required-query.pipe';
import { ChangePasswordDto } from './dto/change-password.dto';
import { PublicUserDto } from './dto/public-user.dto';
import { UpdateAvatarDto } from './dto/update-avatar.dto';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserDto } from './dto/user.dto';
import { UserDataExportDto } from './dto/user-data-export.dto';
import { UserSearchResultDto } from './dto/user-search-result.dto';
import { UserService } from './user.service';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('me')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Current profile' })
  @ApiResponse({ status: 200, type: UserDto })
  async me(@CurrentUser() authUser: AuthUser): Promise<UserDto> {
    const user = await this.userService.findById(authUser.id);
    return UserDto.from(user);
  }

  @Get()
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'List users (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiResponse({ status: 200 })
  async findAll(@Query('page', PagePipe) page: number, @Query('size', SizePipe) size: number) {
    const result = await this.userService.findPaged(page, size);
    return {
      content: result.content.map((u) => PublicUserDto.from(u)),
      totalElements: result.totalElements,
      page,
      size,
    };
  }

  @Get('search')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Search users' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(UserSearchResultDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
  ): Promise<Collection<UserSearchResultDto>> {
    const users = await this.userService.search(query);
    return toCollection(users.map((u) => UserSearchResultDto.from(u)));
  }

  @Get(':id')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Public profile of a user' })
  @ApiResponse({ status: 200, type: PublicUserDto })
  async findById(@Param('id', ParseIntPipe) id: number): Promise<PublicUserDto> {
    const user = await this.userService.findById(BigInt(id));
    return PublicUserDto.from(user);
  }

  @Patch('me')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Update profile (first name, last name)' })
  @ApiResponse({ status: 200, type: UserDto })
  async updateMe(@CurrentUser() authUser: AuthUser, @Body() dto: UpdateUserDto): Promise<UserDto> {
    const user = await this.userService.update(authUser.id, dto);
    return UserDto.from(user);
  }

  @Put('me/password')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Change password' })
  @ApiResponse({ status: 204 })
  async changePassword(
    @CurrentUser() authUser: AuthUser,
    @Body() dto: ChangePasswordDto,
  ): Promise<void> {
    await this.userService.changePassword(authUser.id, dto);
  }

  @Get('me/preferences')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Get user preferences' })
  @ApiResponse({ status: 200 })
  async getPreferences(@CurrentUser() authUser: AuthUser) {
    return this.userService.getPreferences(authUser.id);
  }

  @Put('me/preferences')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({
    summary: 'Update preferences (optimistic locking)',
  })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 409, description: 'Version conflict' })
  async updatePreferences(@CurrentUser() authUser: AuthUser, @Body() dto: UpdatePreferencesDto) {
    return this.userService.updatePreferences(authUser.id, {
      preferencesJson: dto.preferencesJson,
      version: dto.version,
    });
  }

  @Put('me/avatar')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Update avatar' })
  @ApiResponse({ status: 200, type: UserDto })
  async updateAvatar(
    @CurrentUser() authUser: AuthUser,
    @Body() dto: UpdateAvatarDto,
  ): Promise<UserDto> {
    const user = await this.userService.updateAvatar(authUser.id, dto.avatarId);
    return UserDto.from(user);
  }

  @Get('me/export')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Export my personal data (GDPR Art.20)' })
  @ApiResponse({ status: 200, type: UserDataExportDto })
  async exportMyData(@CurrentUser() authUser: AuthUser): Promise<UserDataExportDto> {
    return this.userService.exportData(authUser.id);
  }

  @Delete('me')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete my account (GDPR Art.17)' })
  @ApiResponse({ status: 204, description: 'Deleted' })
  async deleteMyAccount(@CurrentUser() authUser: AuthUser): Promise<void> {
    await this.userService.deleteAccount(authUser.id);
  }
}
