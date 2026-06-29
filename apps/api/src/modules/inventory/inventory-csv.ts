import type { InventoryItem } from '@prisma/client';

import { escapeCsvCell } from '../../common/csv/escape-csv';

const HEADER =
  'id,name,type,quantity,unit,minQuantity,lotNumber,supplier,expirationDate,createdAt';

/** Serialise inventory items to a CSV string (extracted to keep the service lean). */
export function buildInventoryCsv(items: InventoryItem[]): string {
  const rows = items.map((i) =>
    [
      i.id.toString(),
      escapeCsvCell(i.name),
      escapeCsvCell(i.type),
      i.quantity.toString(),
      escapeCsvCell(i.unit ?? ''),
      i.minQuantity?.toString() ?? '',
      escapeCsvCell(i.lotNumber ?? ''),
      escapeCsvCell(i.supplier ?? ''),
      i.expirationDate?.toISOString() ?? '',
      i.createdAt.toISOString(),
    ].join(','),
  );
  return [HEADER, ...rows].join('\n');
}
