import { Module } from '@nestjs/common';

import { QuickShareController } from './quickshare.controller';
import { QuickShareService } from './quickshare.service';
import { QuickShareCleanupScheduler } from './quickshare-cleanup.scheduler';
import { QuickShareStorageService } from './quickshare-storage.service';

@Module({
  controllers: [QuickShareController],
  providers: [QuickShareService, QuickShareStorageService, QuickShareCleanupScheduler],
  exports: [QuickShareService],
})
export class QuickShareModule {}
