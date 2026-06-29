import { Module } from '@nestjs/common';

import { CollectionAccessModule } from '../../common/collection/collection-access.module';
import { BudgetController } from './budget.controller';
import { BudgetService } from './budget.service';

@Module({
  imports: [CollectionAccessModule],
  controllers: [BudgetController],
  providers: [BudgetService],
  exports: [BudgetService],
})
export class BudgetModule {}
