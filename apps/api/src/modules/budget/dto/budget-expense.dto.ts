import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class BudgetExpenseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  budgetId!: number;

  @ApiProperty()
  amount!: number;

  @ApiProperty()
  category!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty()
  date!: Date;

  @ApiPropertyOptional({ type: Number, nullable: true })
  linkedItemId!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  notes!: string | null;

  @ApiProperty()
  organizationId!: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  createdById!: number | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
