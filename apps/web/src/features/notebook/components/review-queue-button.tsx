import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ClipboardCheck } from 'lucide-react';

// Import Badge from its leaf module, not the shared barrel: the barrel
// transitively reaches the module registry and would add an avoidable import
// cycle through this feature's definition (#482).
import { Badge } from '@/components/modules/shared/badge';
import { Button } from '@/components/ui';

import { useReviewQueue } from '../hooks';

// ═══════════════════════════════════════════════════════════════════════════
// REVIEW-QUEUE BUTTON — the entry point to the cross-notebook "to sign" inbox
// (#482), injected into the notebook list's context bar via the factory's
// contextBarTrailingSlot. Shows a live count of entries awaiting the current
// user's signature; hidden count when zero.
// ═══════════════════════════════════════════════════════════════════════════

export function ReviewQueueButton() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data } = useReviewQueue();
  const count = data?.length ?? 0;

  return (
    <Button
      variant="outline"
      size="sm"
      className="gap-1.5"
      onClick={() => void navigate('/lab/notebook/to-sign')}
    >
      <ClipboardCheck className="h-4 w-4" />
      {t('notebook.reviewQueue.toSign')}
      {count > 0 && (
        <Badge variant="secondary" size="sm">
          {count}
        </Badge>
      )}
    </Button>
  );
}
