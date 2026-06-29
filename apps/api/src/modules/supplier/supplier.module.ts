import { Module } from '@nestjs/common';

import { CollectionAccessModule } from '../../common/collection/collection-access.module';
import { SupplierController } from './supplier.controller';
import { SupplierService } from './supplier.service';

@Module({
  imports: [CollectionAccessModule],
  controllers: [SupplierController],
  providers: [SupplierService],
  exports: [SupplierService],
})
export class SupplierModule {}
