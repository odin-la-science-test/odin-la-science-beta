import { Check, Loader2 } from 'lucide-react';

import type { SaveStatus } from '@/hooks/use-inline-auto-save';

export function SaveIndicator({ status }: Readonly<{ status: SaveStatus }>) {
  if (status === 'saving') {
    return <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />;
  }
  if (status === 'saved') {
    return <Check className="h-3 w-3 animate-in text-emerald-500 duration-200 fade-in" />;
  }
  return null;
}
