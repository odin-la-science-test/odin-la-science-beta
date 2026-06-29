import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { DenyGuestGuard } from './deny-guest.guard';
import { MfaDisableDto } from './dto/mfa-disable.dto';
import { MfaVerifyDto } from './dto/mfa-verify.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { MfaService } from './mfa.service';

@ApiTags('Auth')
@Controller('auth/mfa')
@UseGuards(JwtAuthGuard, DenyGuestGuard)
@ApiBearerAuth()
export class MfaController {
  constructor(private readonly mfa: MfaService) {}

  @Post('setup')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Initialize MFA (generate secret + QR code)' })
  async setup(
    @Req() req: Request,
  ): Promise<{ secret: string; qrCodeUrl: string; otpauthUrl: string }> {
    return this.mfa.setupMfa(BigInt(req.user!.id));
  }

  @Post('enable')
  @ApiOperation({
    summary: 'Enable MFA — returns recovery codes (display once)',
  })
  async enable(
    @Req() req: Request,
    @Body() dto: MfaVerifyDto,
  ): Promise<{ recoveryCodes: string[] }> {
    return this.mfa.verifyAndEnable(BigInt(req.user!.id), dto.token);
  }

  @Get('recovery-codes')
  @ApiOperation({ summary: 'Number of unused recovery codes' })
  async recoveryCodes(@Req() req: Request): Promise<{ remaining: number }> {
    return this.mfa.getRemainingCodesCount(BigInt(req.user!.id));
  }

  @Post('recovery-codes/regenerate')
  @ApiOperation({
    summary: 'Regenerate recovery codes (TOTP required)',
  })
  async regenerateCodes(
    @Req() req: Request,
    @Body() dto: MfaVerifyDto,
  ): Promise<{ recoveryCodes: string[] }> {
    return this.mfa.regenerateCodes(BigInt(req.user!.id), dto.token);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Disable MFA (password + TOTP code required)' })
  async disable(@Req() req: Request, @Body() dto: MfaDisableDto): Promise<void> {
    await this.mfa.disable(BigInt(req.user!.id), dto.currentPassword, dto.token);
  }
}
