import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class BudgetDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  totalAmount!: number;

  @ApiProperty()
  currency!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  period!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  description!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  linkedProjectId!: number | null;

  @ApiProperty({ type: 'object', additionalProperties: { type: 'number' } })
  categoryBudgetCaps!: Record<string, number>;

  @ApiProperty({ description: 'Sum of expenses' })
  totalSpent!: number;

  @ApiProperty({ description: 'totalAmount − totalSpent' })
  remainingAmount!: number;

  @ApiProperty({ description: 'Number of expenses' })
  expenseCount!: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  collectionId!: number | null;

  @ApiProperty()
  organizationId!: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  createdById!: number | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  deletedAt!: Date | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
