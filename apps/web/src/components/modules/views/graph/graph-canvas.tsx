import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  addEdge,
  type Connection,
  type Edge,
  MarkerType,
  type Node,
  type NodeChange,
  type NodeMouseHandler,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
} from '@xyflow/react';
import { LayoutGrid, Network } from 'lucide-react';

import type { EntityLinkDto } from '@/api/generated/schemas';
// Direct module path (not the shared barrel) — avoids the registry import cycle
// (no-circular, AgDR-0023): the barrel re-exports the module registry.
import { EmptyState } from '@/components/modules/shared/empty-state';
import { Button } from '@/components/ui';
import {
  useCanvasLayout,
  useCreateEntityLink,
  useMyEntityLinks,
  useUpsertCanvasLayout,
} from '@/features/entity-link/hooks';
import { toast } from '@/hooks/use-toast';
import i18n from '@/i18n';
import { logger } from '@/lib/logger';
import {
  canvasNodeKey,
  type CanvasNodePosition,
  useCanvasLayoutStore,
  useCanvasPositions,
} from '@/stores/canvas-layout-store';
import { useThemeStore } from '@/stores/theme-store';

import { dagreLayout } from './dagre-layout';

import '@xyflow/react/dist/style.css';

// ═══════════════════════════════════════════════════════════════════════════
// GRAPH CANVAS (AgDR-0232 / AgDR-LOCAL-0037 Phase 2) — the heavy React-Flow +
// dagre node-edge canvas, lazy-loaded by graph-view.tsx so neither lib enters
// the main bundle (AgDR-0030). Renders the collection's visible items as nodes
// and the owner-scoped EntityLink edges among them as edges.
//
// Position resolution, per node, in priority order (AgDR-LOCAL-0037 §3 — node
// coordinates are per-user VIEW STATE, never record content):
//   1. the local optimistic store (just-dragged, instant);
//   2. the backend CanvasLayout (durable, cross-device);
//   3. dagre auto-layout (first visit / "Auto-layout" toggle).
// A drag writes (1) immediately, then debounces the durable PUT (2).
//
// Theming follows the OLS design system (AgDR-0141 / AgDR-LOCAL-0003/0017): the
// canvas is `colorMode`-driven off the theme store (no white nodes/controls on a
// dark theme), transparent so the single shell pattern shows through (no React
// Flow Background dots), and ships no default Controls widget (scroll + fitView
// cover pan/zoom). The accessible alternative is the sibling `table` view in the
// view-mode selector (AgDR-LOCAL-0037 §6), plus React Flow v12's built-in
// keyboard/ARIA a11y — not an in-view duplicate table.
// ═══════════════════════════════════════════════════════════════════════════

const PERSIST_DEBOUNCE_MS = 600;
/** Default edge type for a user-drawn link (AgDR-LOCAL-0037 §5 allow-list). */
const DEFAULT_LINK_TYPE = 'relates-to';

interface GraphCanvasProps<T extends { id: number }> {
  /** The collection's visible items — the graph's candidate nodes. */
  items: T[];
  /** Persistence/canvas key (the collection key) — scopes positions + layout. */
  canvasKey: string;
  /** Canonical AgDR-0231 entity slug of the items (from `fields.entityType`). */
  entityType?: string;
  /** Item field rendered as a node label (from `fields.labelField`). */
  labelField?: string;
  /** Open the detail panel for the clicked node (the canonical selection→detail
   * mechanism shared with table/cards views, ViewRendererProps.onSelect). */
  onSelect?: (item: T) => void;
  /** Currently-selected item id — highlights the matching node. */
  selectedId?: number;
}

/** Read an item's display label: the labelField, else a common name field, else the id. */
function nodeLabel<T extends { id: number }>(item: T, labelField?: string): string {
  const record = item as Record<string, unknown>;
  const candidate = labelField ? record[labelField] : (record.name ?? record.title ?? record.label);
  // Only strings/numbers make a sensible label; anything else falls back to the id.
  if (typeof candidate === 'string' && candidate !== '') return candidate;
  if (typeof candidate === 'number') return String(candidate);
  return `#${item.id}`;
}

export function GraphCanvas<T extends { id: number }>(props: Readonly<GraphCanvasProps<T>>) {
  return (
    <ReactFlowProvider>
      <GraphCanvasInner {...props} />
    </ReactFlowProvider>
  );
}

function GraphCanvasInner<T extends { id: number }>({
  items,
  canvasKey,
  entityType,
  labelField,
  onSelect,
  selectedId,
}: Readonly<GraphCanvasProps<T>>) {
  const { t } = useTranslation();
  // Drive React Flow's color mode off the OLS theme so nodes/edges/handles read
  // against the active theme instead of React Flow's light defaults (#471).
  const theme = useThemeStore((s) => s.theme);
  const colorMode = theme === 'light' ? 'light' : 'dark';

  const { data: linksResponse, isLoading: linksLoading } = useMyEntityLinks();
  const { data: layoutResponse } = useCanvasLayout(canvasKey);
  const upsertLayout = useUpsertCanvasLayout();
  const createLink = useCreateEntityLink();

  const cachedPositions = useCanvasPositions(canvasKey);
  const setPosition = useCanvasLayoutStore((s) => s.setPosition);
  const setCanvasPositions = useCanvasLayoutStore((s) => s.setCanvasPositions);

  // The visible-node id set (typed) — only edges between two visible nodes are
  // drawn, and (when entityType is known) both endpoints must match the slug.
  const visibleIds = useMemo(() => new Set(items.map((i) => i.id)), [items]);

  const labelById = useMemo(() => {
    const map = new Map<number, string>();
    for (const item of items) map.set(item.id, nodeLabel(item, labelField));
    return map;
  }, [items, labelField]);

  // Resolve a clicked node id back to its source item for onSelect.
  const itemById = useMemo(() => {
    const map = new Map<string, T>();
    for (const item of items) map.set(String(item.id), item);
    return map;
  }, [items]);

  const edges = useMemo<EntityLinkDto[]>(() => {
    const all = linksResponse?.data ?? [];
    return all.filter((e) => {
      const typesOk = !entityType || (e.sourceType === entityType && e.targetType === entityType);
      return typesOk && visibleIds.has(e.sourceId) && visibleIds.has(e.targetId);
    });
  }, [linksResponse, entityType, visibleIds]);

  // Durable backend positions, keyed `entityType:entityId`.
  const backendPositions = useMemo(() => {
    const map = new Map<string, CanvasNodePosition>();
    for (const p of layoutResponse?.data ?? []) {
      map.set(canvasNodeKey(p.entityType, p.entityId), { x: p.x, y: p.y });
    }
    return map;
  }, [layoutResponse]);

  // Build the React-Flow node/edge graph (positions resolved or dagre'd below).
  const flowEdges = useMemo<Edge[]>(
    () =>
      edges.map((e) => ({
        id: String(e.id),
        source: String(e.sourceId),
        target: String(e.targetId),
        label: e.linkType,
        markerEnd: { type: MarkerType.ArrowClosed },
      })),
    [edges],
  );

  const baseNodes = useMemo<Node[]>(() => {
    const built: Node[] = items.map((item) => ({
      id: String(item.id),
      position: { x: 0, y: 0 },
      data: { label: labelById.get(item.id) ?? `#${item.id}` },
      selected: selectedId !== undefined && item.id === selectedId,
    }));
    // Resolve each node's position: optimistic cache → backend → (later) dagre.
    const needsLayout: Node[] = [];
    const positioned = built.map((node) => {
      const slugKey = entityType ? canvasNodeKey(entityType, Number(node.id)) : node.id;
      const cached = cachedPositions[slugKey];
      const backend = backendPositions.get(slugKey);
      const pos = cached ?? backend;
      if (pos) return { ...node, position: { x: pos.x, y: pos.y } };
      needsLayout.push(node);
      return node;
    });
    // Any node without a stored position → dagre auto-layout for the whole set.
    if (needsLayout.length > 0 && positioned.length > 0) {
      return dagreLayout(positioned, flowEdges);
    }
    return positioned;
  }, [items, labelById, cachedPositions, backendPositions, entityType, flowEdges, selectedId]);

  const [nodes, setNodes, onNodesChange] = useNodesState(baseNodes);
  const [rfEdges, setRfEdges] = useEdgesState(flowEdges);

  // Keep React-Flow state in sync when the source data/positions change.
  useEffect(() => setNodes(baseNodes), [baseNodes, setNodes]);
  useEffect(() => setRfEdges(flowEdges), [flowEdges, setRfEdges]);

  // Debounced durable persist of a dragged node.
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const persist = useCallback(
    (nodeId: string, x: number, y: number) => {
      if (!entityType) return; // no slug → optimistic cache only (can't key the PUT).
      const entityId = Number(nodeId);
      setPosition(canvasKey, entityType, entityId, { x, y });
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        upsertLayout.mutate(
          { canvasKey, entityType, entityId, x, y },
          {
            onError: (err) => logger.error('canvas-layout upsert failed', err),
          },
        );
      }, PERSIST_DEBOUNCE_MS);
    },
    [canvasKey, entityType, setPosition, upsertLayout],
  );

  useEffect(() => () => void (debounceRef.current && clearTimeout(debounceRef.current)), []);

  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      onNodesChange(changes);
      for (const change of changes) {
        if (change.type === 'position' && change.position && change.dragging === false) {
          persist(change.id, change.position.x, change.position.y);
        }
      }
    },
    [onNodesChange, persist],
  );

  // Draw an edge between two nodes → create an EntityLink (AgDR-LOCAL-0037 §3/§5).
  // Optimistically render the edge; the create's invalidation re-syncs it to the
  // server id, or it is dropped + a toast shown on failure. Keying both endpoints
  // needs the entity slug, so connecting is off when `entityType` is absent.
  const handleConnect = useCallback(
    (conn: Connection) => {
      if (!entityType || !conn.source || !conn.target || conn.source === conn.target) return;
      const tempId = `tmp-${conn.source}-${conn.target}`;
      setRfEdges((eds) =>
        addEdge(
          {
            ...conn,
            id: tempId,
            label: DEFAULT_LINK_TYPE,
            markerEnd: { type: MarkerType.ArrowClosed },
          },
          eds,
        ),
      );
      createLink.mutate(
        {
          sourceType: entityType,
          sourceId: Number(conn.source),
          targetType: entityType,
          targetId: Number(conn.target),
          linkType: DEFAULT_LINK_TYPE,
        },
        {
          onError: (err) => {
            logger.error('entity-link create failed', err);
            setRfEdges((eds) => eds.filter((e) => e.id !== tempId));
            toast({ title: i18n.t('common.saveError'), variant: 'destructive' });
          },
        },
      );
    },
    [entityType, createLink, setRfEdges],
  );

  // Click a node → open the detail panel (parity with table/cards views, #472).
  const handleNodeClick = useCallback<NodeMouseHandler>(
    (_, node) => {
      const item = itemById.get(node.id);
      if (item && onSelect) onSelect(item);
    },
    [itemById, onSelect],
  );

  // Re-run dagre on demand and write the new positions to the optimistic cache.
  const handleAutoLayout = useCallback(() => {
    const laidOut = dagreLayout(nodes, rfEdges);
    setNodes(laidOut);
    if (entityType) {
      const positions: Record<string, CanvasNodePosition> = {};
      for (const n of laidOut) {
        positions[canvasNodeKey(entityType, Number(n.id))] = { x: n.position.x, y: n.position.y };
      }
      setCanvasPositions(canvasKey, positions);
    }
  }, [nodes, rfEdges, setNodes, entityType, canvasKey, setCanvasPositions]);

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Network}
        title={t('graph.empty.title')}
        description={t('graph.empty.description')}
      />
    );
  }

  return (
    <div
      className="relative h-full min-h-[420px]"
      role="application"
      aria-label={t('graph.canvasAriaLabel')}
      aria-busy={linksLoading}
    >
      <ReactFlow
        nodes={nodes}
        edges={rfEdges}
        onNodesChange={handleNodesChange}
        onNodeClick={handleNodeClick}
        onConnect={handleConnect}
        isValidConnection={(c) => !!c.source && c.source !== c.target}
        colorMode={colorMode}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        proOptions={{ hideAttribution: true }}
        nodesConnectable={!!entityType}
        elementsSelectable
        style={{ background: 'transparent' }}
      >
        {/* Per-view control via React Flow's themed Panel, not a bespoke toolbar
            (AgDR-LOCAL-0025). The sibling Table view is the accessible alternative. */}
        <Panel position="top-right">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleAutoLayout}
            className="h-7 gap-1.5 px-2 text-muted-foreground hover:text-foreground"
          >
            <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.5} />
            {t('graph.autoLayout')}
          </Button>
        </Panel>
      </ReactFlow>
    </div>
  );
}
