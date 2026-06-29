import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Handle, type NodeProps, NodeResizer, Position } from '@xyflow/react';
import { Boxes, Plus, Trash2, X } from 'lucide-react';

import type { MaterialUsage, NotebookBlock } from '../types';
import { BLOCK_TYPE_COLOR, getBlockTypeLabelKey } from '../types';

// ===============================================================
// BLOCK NODE — a single typed canvas block (React Flow custom node). Draggable
// + resizable (NodeResizer); content auto-saves on blur. MATERIAL blocks list
// their inventory usages and expose an "add material" action.
// ===============================================================

export interface BlockNodeData {
  block: NotebookBlock;
  readOnly: boolean;
  onSave: (blockId: number, patch: { label?: string; content?: string }) => void;
  onDelete: (blockId: number) => void;
  onAddMaterial: (blockId: number) => void;
  onDeleteMaterial: (blockId: number, usageId: number) => void;
  [key: string]: unknown;
}

function MaterialList({
  blockId,
  usages,
  readOnly,
  onAdd,
  onDelete,
}: Readonly<{
  blockId: number;
  usages: MaterialUsage[];
  readOnly: boolean;
  onAdd: (blockId: number) => void;
  onDelete: (blockId: number, usageId: number) => void;
}>) {
  const { t } = useTranslation();
  return (
    <div className="mt-1 space-y-1">
      {usages.map((u) => (
        <div key={u.id} className="flex items-center gap-1.5 text-xs">
          <Boxes className="h-3 w-3 shrink-0 text-amber-500" />
          <span className="min-w-0 flex-1 truncate">{u.itemName}</span>
          <span className="font-medium">
            {u.quantity}
            {u.unit ? ` ${u.unit}` : ''}
          </span>
          {!readOnly && (
            <button
              type="button"
              aria-label={t('notebook.block.material.remove')}
              onClick={() => onDelete(blockId, u.id)}
              className="text-muted-foreground hover:text-destructive"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      ))}
      {!readOnly && (
        <button
          type="button"
          onClick={() => onAdd(blockId)}
          className="flex items-center gap-1 text-xs text-amber-600 hover:underline"
        >
          <Plus className="h-3 w-3" />
          {t('notebook.block.material.add')}
        </button>
      )}
    </div>
  );
}

function BlockHeader({
  block,
  color,
  readOnly,
  onDelete,
}: Readonly<{
  block: NotebookBlock;
  color: string;
  readOnly: boolean;
  onDelete: (blockId: number) => void;
}>) {
  const { t } = useTranslation();
  return (
    <div
      className="flex items-center gap-1.5 px-2 py-1 text-xs font-semibold text-white"
      style={{ backgroundColor: color }}
    >
      <span className="rounded bg-white/25 px-1">{block.number || '·'}</span>
      <span className="flex-1 truncate">{t(getBlockTypeLabelKey(block.type))}</span>
      {!readOnly && (
        <button
          type="button"
          aria-label={t('notebook.block.delete')}
          onClick={() => onDelete(block.id)}
          className="opacity-80 hover:opacity-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

function BlockNodeImpl({ data, selected }: NodeProps) {
  const { t } = useTranslation();
  const { block, readOnly, onSave, onDelete, onAddMaterial, onDeleteMaterial } =
    data as BlockNodeData;
  const color = BLOCK_TYPE_COLOR[block.type];
  const [content, setContent] = useState(block.content ?? '');

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden rounded-lg border-2 bg-card shadow-sm"
      style={{ borderColor: color }}
    >
      <NodeResizer isVisible={selected && !readOnly} minWidth={200} minHeight={120} color={color} />
      <Handle type="target" position={Position.Left} />
      <Handle type="source" position={Position.Right} />
      <BlockHeader block={block} color={color} readOnly={readOnly} onDelete={onDelete} />
      <div className="min-h-0 flex-1 overflow-auto p-2">
        <textarea
          value={content}
          readOnly={readOnly}
          onChange={(e) => setContent(e.target.value)}
          onBlur={() => content !== (block.content ?? '') && onSave(block.id, { content })}
          placeholder={t('notebook.block.contentPlaceholder')}
          className="h-full w-full resize-none border-0 bg-transparent text-sm outline-none nodrag"
        />
        {block.type === 'MATERIAL' && (
          <MaterialList
            blockId={block.id}
            usages={block.usages}
            readOnly={readOnly}
            onAdd={onAddMaterial}
            onDelete={onDeleteMaterial}
          />
        )}
      </div>
    </div>
  );
}

export const BlockNode = memo(BlockNodeImpl);
