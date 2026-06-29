import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';

import { AppService } from './app.service';

// CONVENTIONS.md §Controllers deviation (documented exception): the root ping is
// a deliberately public, unauthenticated, @SkipThrottle() liveness-style probe —
// it carries no JwtAuthGuard / @ApiBearerAuth on purpose so external uptime
// checks can hit it without a token. It exposes no data (a static greeting).
@ApiTags('App')
@SkipThrottle()
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Root endpoint — ping' })
  @ApiResponse({ status: 200, description: 'Static greeting', type: String })
  getHello(): string {
    return this.appService.getHello();
  }
}
