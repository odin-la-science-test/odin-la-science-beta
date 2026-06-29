import type { BadgeProps } from '@/components/modules/shared';
// ═══════════════════════════════════════════════════════════════════════════
// SUPPORT CONFIG
// Shared styles + semantic variant maps for the support module,
// following the same pattern as bacteriology/config.tsx.
// Admin/user table + filter configs live in admin-config.tsx / user-config.tsx.
// ═══════════════════════════════════════════════════════════════════════════

// ─── Semantic variant maps ───

type BadgeVariant = NonNullable<BadgeProps['variant']>;

export function getStatusVariant(status: string): BadgeVariant {
  switch (status) {
    case 'RESOLVED':
      return 'success';
    case 'IN_PROGRESS':
    case 'REOPENED':
      return 'warning';
    case 'CLOSED':
      return 'secondary';
    case 'OPEN':
    default:
      return 'outline';
  }
}

export function getPriorityVariant(priority: string): BadgeVariant {
  switch (priority) {
    case 'CRITICAL':
      return 'destructive';
    case 'HIGH':
      return 'warning';
    case 'MEDIUM':
      return 'outline';
    case 'LOW':
    default:
      return 'secondary';
  }
}
