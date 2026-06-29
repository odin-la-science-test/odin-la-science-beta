import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  type Connection,
  type Edge,
  MarkerType,
  type Node,
  type NodeChange,
  useEdgesState,
  useNodesState,
} from '@xyflow/react';

import {
  useCanvas,
  useCreateBlock,
  useCreateLink,
  useDeleteBlock,
  useDeleteLink,
  useDeleteMaterial,
  useUpdateBlock,
} from './canvas-hooks';
import type { BlockNodeData } from './components/block-node';
import type { NotebookBlock, NotebookBlockLink, NotebookBlockType, NotebookCanvas } from './types';

// ===============================================================
// useEntryCanvas — all the React-Flow state + persistence wiring for the entry
// block canvas, extracted from the component so the view stays lean. Every
// gesture (drag, resize, connect, delete) persists through the canvas hooks.
// ===============================================================

function blockToNode(block: NotebookBlock, data: Omit<BlockNodeData, 'block'>): Node {
  return {
    id: String(block.id),
    type: 'block',
    position: { x: block.x, y: block.y },
    width: block.width,
    height: block.height,
    data: { ...data, block },
  };
}

function linkToEdge(link: NotebookBlockLink): Edge {
  return {
    id: String(link.id),
    source: String(link.sourceBlockId),
    target: String(link.targetBlockId),
    label: link.label ?? undefined,
    markerEnd: { type: MarkerType.ArrowClosed },
  };
}

interface HandlerDeps {
  notebookId: number;
  entryId: number;
  readOnly: boolean;
  canvas: NotebookCanvas | undefined;
  onNodesChange: (changes: NodeChange[]) => void;
}

function persistNodeChange(
  c: NodeChange,
  update: ReturnType<typeof useUpdateBlock>,
): void {
  if (c.type === 'position' && c.dragging === false && c.position) {
    void update.mutate({ blockId: Number(c.id), data: { x: c.position.x, y: c.position.y } });
  }
  if (c.type === 'dimensions' && c.resizing === false && c.dimensions) {
    void update.mutate({
      blockId: Number(c.id),
      data: { width: c.dimensions.width, height: c.dimensions.height },
    });
  }
}

function useCanvasHandlers({ notebookId, entryId, readOnly, canvas, onNodesChange }: HandlerDeps) {
  const createBlock = useCreateBlock(notebookId, entryId);
  const updateBlock = useUpdateBlock(notebookId, entryId);
  const createLink = useCreateLink(notebookId, entryId);
  const deleteLink = useDeleteLink(notebookId, entryId);

  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      onNodesChange(changes);
      if (readOnly) return;
      for (const c of changes) persistNodeChange(c, updateBlock);
    },
    [onNodesChange, readOnly, updateBlock],
  );

  const onConnect = useCallback(
    (c: Connection) => {
      if (readOnly || !c.source || !c.target) return;
      void createLink.mutate({ sourceBlockId: Number(c.source), targetBlockId: Number(c.target) });
    },
    [readOnly, createLink],
  );

  const onEdgesDelete = useCallback(
    (deleted: Edge[]) => {
      if (readOnly) return;
      for (const e of deleted) void deleteLink.mutate(Number(e.id));
    },
    [readOnly, deleteLink],
  );

  const onAddBlock = useCallback(
    (type: NotebookBlockType) => {
      const number = (canvas?.blocks.length ?? 0) + 1;
      void createBlock.mutate({ type, number, x: 40 + number * 24, y: 40 + number * 24 });
    },
    [canvas, createBlock],
  );

  return { handleNodesChange, onConnect, onEdgesDelete, onAddBlock };
}

export function useEntryCanvas(notebookId: number, entryId: number, readOnly: boolean) {
  const { data: canvas, isLoading } = useCanvas(notebookId, entryId);
  const updateBlock = useUpdateBlock(notebookId, entryId);
  const deleteBlock = useDeleteBlock(notebookId, entryId);
  const deleteMaterial = useDeleteMaterial(notebookId, entryId);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [materialBlockId, setMaterialBlockId] = useState<number | null>(null);

  const nodeData = useMemo<Omit<BlockNodeData, 'block'>>(
    () => ({
      readOnly,
      onSave: (blockId: number, patch: { label?: string; content?: string }) =>
        void updateBlock.mutate({ blockId, data: patch }),
      onDelete: (blockId: number) => void deleteBlock.mutate(blockId),
      onAddMaterial: (blockId: number) => setMaterialBlockId(blockId),
      onDeleteMaterial: (blockId: number, usageId: number) =>
        void deleteMaterial.mutate({ blockId, usageId }),
    }),
    [readOnly, updateBlock, deleteBlock, deleteMaterial],
  );

  useEffect(() => {
    if (!canvas) return;
    setNodes(canvas.blocks.map((b) => blockToNode(b, nodeData)));
    setEdges(canvas.links.map(linkToEdge));
  }, [canvas, nodeData, setNodes, setEdges]);

  const handlers = useCanvasHandlers({ notebookId, entryId, readOnly, canvas, onNodesChange });

  return {
    nodes,
    edges,
    isLoading,
    materialBlockId,
    setMaterialBlockId,
    onEdgesChange,
    ...handlers,
  };
}
