import { useTranslation } from 'react-i18next';
import {
  Background,
  Controls,
  Panel,
  ReactFlow,
  ReactFlowProvider,
} from '@xyflow/react';

import {
  BLOCK_TYPE_COLOR,
  getBlockTypeLabelKey,
  NOTEBOOK_BLOCK_TYPES,
  type NotebookBlockType,
} from '../types';
import { useEntryCanvas } from '../use-entry-canvas';
import { BlockNode } from './block-node';
import { MaterialPickerDialog } from './material-picker-dialog';

import '@xyflow/react/dist/style.css';

const nodeTypes = { block: BlockNode };

function AddBlockToolbar({ onAdd }: Readonly<{ onAdd: (t: NotebookBlockType) => void }>) {
  const { t } = useTranslation();
  return (
    <div className="flex max-w-[260px] flex-wrap gap-1 rounded-lg border border-border/40 bg-card/95 p-1.5 shadow-sm">
      {NOTEBOOK_BLOCK_TYPES.map((type) => (
        <button
          key={type}
          type="button"
          onClick={() => onAdd(type)}
          className="rounded px-1.5 py-0.5 text-xs font-medium text-white"
          style={{ backgroundColor: BLOCK_TYPE_COLOR[type] }}
        >
          {t(getBlockTypeLabelKey(type))}
        </button>
      ))}
    </div>
  );
}

interface EntryCanvasProps {
  readonly notebookId: number;
  readonly entryId: number;
  readonly readOnly: boolean;
}

function EntryCanvasInner({ notebookId, entryId, readOnly }: EntryCanvasProps) {
  const { t } = useTranslation();
  const canvas = useEntryCanvas(notebookId, entryId, readOnly);

  if (canvas.isLoading) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        {t('common.loading')}
      </div>
    );
  }

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={canvas.nodes}
        edges={canvas.edges}
        nodeTypes={nodeTypes}
        onNodesChange={canvas.handleNodesChange}
        onEdgesChange={canvas.onEdgesChange}
        onConnect={canvas.onConnect}
        onEdgesDelete={canvas.onEdgesDelete}
        nodesConnectable={!readOnly}
        nodesDraggable={!readOnly}
        fitView
        proOptions={{ hideAttribution: true }}
      >
        <Background />
        <Controls />
        {!readOnly && (
          <Panel position="top-left">
            <AddBlockToolbar onAdd={canvas.onAddBlock} />
          </Panel>
        )}
      </ReactFlow>
      {canvas.materialBlockId != null && (
        <MaterialPickerDialog
          notebookId={notebookId}
          entryId={entryId}
          blockId={canvas.materialBlockId}
          onClose={() => canvas.setMaterialBlockId(null)}
        />
      )}
    </div>
  );
}

export function EntryCanvas(props: EntryCanvasProps) {
  return (
    <ReactFlowProvider>
      <EntryCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
