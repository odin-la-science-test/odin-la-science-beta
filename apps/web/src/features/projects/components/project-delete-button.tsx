import { Trash2 } from 'lucide-react';

import { Button } from '@/components/ui';

// ═══════════════════════════════════════════════════════════════════════════
// PROJECT DELETE BUTTON — the detail-panel delete trigger shared by the project,
// milestone and experiment detail panels. All three use the same one-click
// outline-destructive trigger; that style is one piece of knowledge for the
// projects module (DRY same-knowledge across 3 sites, AgDR-0154), so it lives
// here once. (No confirm dialog is added — behaviour is preserved verbatim.)
// ═══════════════════════════════════════════════════════════════════════════

export function ProjectDeleteButton({
  onDelete,
  disabled,
}: Readonly<{ onDelete: () => void; disabled?: boolean }>) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={onDelete}
      disabled={disabled}
      className="h-7 gap-1.5 text-xs text-destructive hover:text-destructive"
    >
      <Trash2 className="h-3 w-3" />
    </Button>
  );
}
