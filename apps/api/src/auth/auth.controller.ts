import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';

import { isRecord } from '../common/type-guards';
import { PrismaService } from '../prisma/prisma.service';
import { UserDto } from '../user/dto/user.dto';
import { AuthService } from './auth.service';
import {
  accessTtlSeconds,
  clearAuthCookies,
  setAccessCookie,
  setAuthCookies,
} from './auth-cookies';
import { AuthResponseDto } from './dto/auth-response.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { GuestResponseDto } from './dto/guest-response.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResendVerificationDto } from './dto/resend-verification.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { RevokeSessionPublicDto } from './dto/revoke-session-public.dto';
import { EmailVerificationService } from './email-verification.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { PasswordResetService } from './password-reset.service';
import { extractDeviceInfo, extractIpAddress } from './util/device-info';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly passwordResetService: PasswordResetService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  @Post('register')
  @Throttle({ auth: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Register' })
  @ApiResponse({ status: 201, type: AuthResponseDto })
  async register(
    @Body() dto: RegisterDto,
    @Req() req: Request,
    @Res({ passthrough: true }) reply: Response,
  ): Promise<AuthResponseDto> {
    const { device, ip } = this.extractClient(req);
    const result = await this.authService.register(dto, device, ip, req);
    setAuthCookies(reply, this.config, result.accessToken, result.refreshToken);
    return {
      expiresIn: accessTtlSeconds(this.config),
      user: UserDto.from(result.user),
    };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ auth: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Login' })
  @ApiResponse({ status: 200, type: AuthResponseDto })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) reply: Response,
  ): Promise<AuthResponseDto> {
    const { device, ip } = this.extractClient(req);
    const result = await this.authService.login(dto, device, ip, req);
    setAuthCookies(reply, this.config, result.accessToken, result.refreshToken);
    return {
      expiresIn: accessTtlSeconds(this.config),
      user: UserDto.from(result.user),
    };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ auth: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Refresh token' })
  @ApiResponse({ status: 200, type: AuthResponseDto })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) reply: Response,
  ): Promise<AuthResponseDto> {
    const cookies: unknown = req.cookies;
    const refreshToken =
      isRecord(cookies) && typeof cookies.refresh_token === 'string' ? cookies.refresh_token : '';
    const { device, ip } = this.extractClient(req);
    const result = await this.authService.refresh(refreshToken, device, ip, req);
    setAuthCookies(reply, this.config, result.accessToken, result.refreshToken);
    return {
      expiresIn: accessTtlSeconds(this.config),
      user: UserDto.from(result.user),
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout' })
  @ApiResponse({ status: 204 })
  async logout(@Req() req: Request, @Res({ passthrough: true }) reply: Response): Promise<void> {
    const user = req.user;
    if (user?.sessionId) {
      await this.authService.logout(user.sessionId);
    }
    clearAuthCookies(reply);
  }

  @Post('revoke-session')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ auth: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Revoke a session without JWT (for SessionLimitDialog before login)',
  })
  @ApiResponse({ status: 204 })
  async revokeSessionPublic(@Body() dto: RevokeSessionPublicDto): Promise<void> {
    await this.authService.revokeSessionPublic(dto.email, dto.password, dto.sessionId);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Current profile' })
  @ApiResponse({ status: 200, type: UserDto })
  async me(@Req() req: Request): Promise<UserDto> {
    const authUser = req.user!;
    if (authUser.isGuest || authUser.id == null) {
      throw new UnauthorizedException('User not found');
    }
    const user = await this.prisma.user.findUnique({
      where: { id: authUser.id },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return UserDto.from(user);
  }

  @Get('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify an email via token' })
  @ApiResponse({ status: 200 })
  async verifyEmail(@Query('token') token: string): Promise<{ success: boolean }> {
    await this.emailVerificationService.verifyEmail(token);
    return { success: true };
  }

  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  @Throttle({ 'sensitive-hour': { limit: 10, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Resend verification email' })
  @ApiResponse({ status: 200 })
  async resendVerification(@Body() dto: ResendVerificationDto): Promise<{ success: boolean }> {
    // PUBLIC (AgDR-0188): the verification link is opened by a not-yet-logged-in
    // user, so this must not require a JWT. Mirrors forgot-password — email in
    // body, anti-enumeration: always return a generic success regardless of
    // whether the address exists or is already verified (the service no-ops
    // silently in those cases).
    await this.emailVerificationService.resendVerification(dto.email);
    return { success: true };
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ 'sensitive-hour': { limit: 10, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Request a password reset' })
  @ApiResponse({ status: 200 })
  async forgotPassword(
    @Body() dto: ForgotPasswordDto,
    @Req() req: Request,
  ): Promise<{ success: boolean }> {
    const { ip } = this.extractClient(req);
    await this.passwordResetService.requestPasswordReset(dto.email, ip);
    return { success: true };
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ 'sensitive-hour': { limit: 10, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Reset password' })
  @ApiResponse({ status: 200 })
  async resetPassword(
    @Body() dto: ResetPasswordDto,
    @Req() req: Request,
  ): Promise<{ success: boolean }> {
    const { ip } = this.extractClient(req);
    await this.passwordResetService.resetPassword(dto.token, dto.newPassword, ip);
    return { success: true };
  }

  @Post('guest')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get a guest token' })
  @ApiResponse({ status: 200, type: GuestResponseDto })
  async guest(@Res({ passthrough: true }) reply: Response): Promise<GuestResponseDto> {
    const result = await this.authService.createGuestToken();
    setAccessCookie(reply, this.config, result.accessToken, result.expiresIn);
    return {
      expiresIn: result.expiresIn,
      user: {
        id: result.guestId,
        email: '',
        firstName: '',
        lastName: '',
        role: 'GUEST',
        avatarId: null,
        emailVerified: false,
      },
    };
  }

  private extractClient(req: Request): { device: string; ip: string } {
    return { device: extractDeviceInfo(req), ip: extractIpAddress(req) };
  }
}
