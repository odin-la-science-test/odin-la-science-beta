import { Injectable } from '@nestjs/common';

import { AvailableSolutionDto } from './dto/available-solution.dto';

@Injectable()
export class BufferCalcService {
  /**
   * Returns the solutions available for the buffer calculator.
   * For now returns an empty array — will be connected to the inventory module via SPI.
   */
  getAvailableSolutions(): AvailableSolutionDto[] {
    return [];
  }
}
