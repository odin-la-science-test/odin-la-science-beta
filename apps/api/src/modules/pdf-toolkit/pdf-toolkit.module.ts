import { Module } from '@nestjs/common';

import { PdfToolkitController } from './pdf-toolkit.controller';
import { PdfToolkitService } from './pdf-toolkit.service';

/**
 * `pdf-toolkit` — PRODUCT-kind module (AgDR-LOCAL-0047) owning the `ols-pdf`
 * document library. Exports the service so other modules can reuse the PDF
 * ops (the dual SHARED-SERVICE capability) without duplicating the engine.
 */
@Module({
  controllers: [PdfToolkitController],
  providers: [PdfToolkitService],
  exports: [PdfToolkitService],
})
export class PdfToolkitModule {}
