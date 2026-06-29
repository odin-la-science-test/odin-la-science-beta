import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks';

import { useAddMaterial, useInventoryPick } from '../canvas-hooks';
import type { InventoryItem } from '../types';

// ===============================================================
// MATERIAL PICKER — choose an inventory item + quantity to consume in a MATERIAL
// block. Recording it decrements the item's stock (backend SPI). The picker only
// lists items in numeric inventory (user requirement).
// ===============================================================

interface MaterialPickerDialogProps {
  readonly notebookId: number;
  readonly entryId: number;
  readonly blockId: number;
  readonly onClose: () => void;
}

function ItemFields({
  items,
  itemId,
  setItemId,
  quantity,
  setQuantity,
}: Readonly<{
  items: InventoryItem[];
  itemId: string;
  setItemId: (v: string) => void;
  quantity: string;
  setQuantity: (v: string) => void;
}>) {
  const { t } = useTranslation();
  const selected = items.find((i) => String(i.id) === itemId);
  return (
    <>
      <Select value={itemId} onValueChange={(v) => setItemId(v ?? '')}>
        <SelectTrigger>
          <SelectValue placeholder={t('notebook.block.material.pickItem')} />
        </SelectTrigger>
        <SelectContent>
          {items.map((i) => (
            <SelectItem key={i.id} value={String(i.id)}>
              {i.name} — {i.quantity}
              {i.unit ? ` ${i.unit}` : ''}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        type="number"
        value={quantity}
        onChange={(e) => setQuantity(e.target.value)}
        placeholder={
          selected?.unit
            ? `${t('notebook.block.material.quantity')} (${selected.unit})`
            : t('notebook.block.material.quantity')
        }
      />
    </>
  );
}

export function MaterialPickerDialog({
  notebookId,
  entryId,
  blockId,
  onClose,
}: MaterialPickerDialogProps) {
  const { t } = useTranslation();
  const { data: items = [] } = useInventoryPick();
  const addMaterial = useAddMaterial(notebookId, entryId);
  const [itemId, setItemId] = useState<string>('');
  const [quantity, setQuantity] = useState('');

  const qty = Number.parseFloat(quantity);
  const canAdd = !!itemId && qty > 0 && !addMaterial.isPending;

  const handleAdd = async () => {
    if (!canAdd) return;
    try {
      await addMaterial.mutateAsync({
        blockId,
        data: { inventoryItemId: Number(itemId), quantity: qty },
      });
      toast({ title: t('notebook.block.material.added') });
      onClose();
    } catch {
      toast({ title: t('notebook.block.material.addError'), variant: 'destructive' });
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('notebook.block.material.pickTitle')}</DialogTitle>
        </DialogHeader>
        <ItemFields
          items={items}
          itemId={itemId}
          setItemId={setItemId}
          quantity={quantity}
          setQuantity={setQuantity}
        />
        <PickerFooter canAdd={canAdd} onCancel={onClose} onAdd={() => void handleAdd()} />
      </DialogContent>
    </Dialog>
  );
}

function PickerFooter({
  canAdd,
  onCancel,
  onAdd,
}: Readonly<{ canAdd: boolean; onCancel: () => void; onAdd: () => void }>) {
  const { t } = useTranslation();
  return (
    <DialogFooter>
      <Button variant="outline" size="sm" onClick={onCancel}>
        {t('notebook.cancel')}
      </Button>
      <Button size="sm" variant="accent" disabled={!canAdd} onClick={onAdd}>
        {t('notebook.block.material.add')}
      </Button>
    </DialogFooter>
  );
}
