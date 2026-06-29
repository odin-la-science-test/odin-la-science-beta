import type { TFunction } from 'i18next';

import { Badge } from '@/components/modules/shared';
import type { CardConfig, ColumnDef } from '@/components/modules/types';

import type { PhyloMethod, PhyloNode, PhyloTree } from './types';
import { getPhyloMethodLabelKey } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// PHYLOGENY CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// ─── Method badge variant ───

function getMethodVariant(method: PhyloMethod): 'default' | 'secondary' | 'outline' {
  switch (method) {
    case 'NJ':
      return 'default';
    case 'UPGMA':
      return 'secondary';
    case 'ML':
      return 'outline';
  }
}

// ─── Tree Columns ───

export function getPhyloTreeColumns(_data: PhyloTree[], t: TFunction): ColumnDef<PhyloTree>[] {
  return [
    {
      key: 'name',
      header: t('phylogeny.name'),
      sortable: true,
      render: (_value, row) => <span className="truncate font-medium">{row.name}</span>,
    },
    {
      key: 'method',
      header: t('phylogeny.methodLabel'),
      sortable: true,
      width: '130px',
      render: (_value, row) => (
        <Badge variant={getMethodVariant(row.method)} size="sm">
          {t(getPhyloMethodLabelKey(row.method))}
        </Badge>
      ),
    },
    {
      key: 'nodeCount',
      header: t('phylogeny.nodeCount'),
      sortable: true,
      width: '100px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">{row.nodeCount}</span>
      ),
    },
    {
      key: 'updatedAt',
      header: t('phylogeny.updatedAt'),
      sortable: true,
      width: '110px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">
          {new Date(row.updatedAt).toLocaleDateString(undefined, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      ),
    },
  ];
}

// ─── Tree Card Config ───

export function getPhyloTreeCardConfig(t: TFunction): CardConfig<PhyloTree> {
  return {
    titleField: 'name',
    descriptionField: 'description',
    infoFields: [
      {
        key: 'method',
        label: t('phylogeny.methodLabel'),
        render: (_value, row) => (
          <Badge variant={getMethodVariant(row.method)} size="sm">
            {t(getPhyloMethodLabelKey(row.method))}
          </Badge>
        ),
      },
      {
        key: 'nodeCount',
        label: t('phylogeny.nodeCount'),
        render: (_value, row) => (
          <span className="text-xs text-muted-foreground">
            {row.nodeCount} {t('phylogeny.nodes')}
          </span>
        ),
      },
    ],
  };
}

// ─── Node Columns ───

export function getPhyloNodeColumns(_data: PhyloNode[], t: TFunction): ColumnDef<PhyloNode>[] {
  return [
    {
      key: 'label',
      header: t('phylogeny.node.label'),
      sortable: true,
      render: (_value, row) => {
        const label = row.label;
        if (!label)
          return (
            <span className="text-muted-foreground italic">{t('phylogeny.node.unlabeled')}</span>
          );
        return <span className="truncate font-medium">{label}</span>;
      },
    },
    {
      key: 'branchLength',
      header: t('phylogeny.node.branchLength'),
      sortable: true,
      width: '120px',
      render: (_value, row) => {
        const bl = row.branchLength;
        if (bl == null) return <span className="text-muted-foreground">—</span>;
        return <span className="font-mono text-sm text-muted-foreground">{bl.toFixed(4)}</span>;
      },
    },
    {
      key: 'childCount',
      header: t('phylogeny.node.children'),
      sortable: true,
      width: '100px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">{row.childCount}</span>
      ),
    },
    {
      key: 'linkedSpeciesModule',
      header: t('phylogeny.node.linkedModule'),
      width: '130px',
      render: (_value, row) => {
        const mod = row.linkedSpeciesModule;
        if (!mod) return <span className="text-muted-foreground">—</span>;
        return (
          <Badge variant="outline" size="sm">
            {mod}
          </Badge>
        );
      },
    },
  ];
}

// ─── Node Card Config ───

export function getPhyloNodeCardConfig(t: TFunction): CardConfig<PhyloNode> {
  return {
    titleField: 'label',
    infoFields: [
      {
        key: 'branchLength',
        label: t('phylogeny.node.branchLength'),
        render: (_value, row) => {
          const bl = row.branchLength;
          return (
            <span className="font-mono text-xs text-muted-foreground">
              {bl != null ? bl.toFixed(4) : '—'}
            </span>
          );
        },
      },
      {
        key: 'childCount',
        label: t('phylogeny.node.children'),
        render: (_value, row) => (
          <span className="text-xs text-muted-foreground">{row.childCount}</span>
        ),
      },
    ],
  };
}
