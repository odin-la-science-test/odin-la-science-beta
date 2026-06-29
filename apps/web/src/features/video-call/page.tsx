import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Video } from 'lucide-react';

import { Button } from '@/components/ui';

import { NewCallDialog } from './components/new-call-dialog';

export function VideoCallPage() {
  const { t } = useTranslation();
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4">
      <div className="glass-surface flex h-14 w-14 items-center justify-center rounded-full">
        <Video className="h-7 w-7 text-muted-foreground/60" />
      </div>
      <div className="text-center">
        <p className="text-sm font-medium">{t('videoCall.title')}</p>
        <p className="mt-1 text-xs text-muted-foreground">{t('videoCall.description')}</p>
      </div>
      <Button onClick={() => setDialogOpen(true)}>{t('videoCall.newCall')}</Button>
      <NewCallDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  );
}

export default VideoCallPage;
