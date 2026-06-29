import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

import { useVideoCall } from './hooks/use-video-call';

const VideoCallPage = lazy(() => import('./page').then((m) => ({ default: m.VideoCallPage })));

const CallProvider = lazy(() =>
  import('./components/call-provider').then((m) => ({ default: m.CallProvider })),
);

export const videoCallModule: ModuleDefinition = {
  id: 'video-call',
  moduleKey: 'video-call',
  translationKey: 'videoCall.title',
  descriptionKey: 'videoCall.description',
  icon: 'video',
  svgIcon: 'video-call',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  providesNotifications: true,
  category: 'communication',
  guestAccess: 'none',

  route: {
    path: 'lab/video-call',
    element: VideoCallPage,
  },

  // Global stream: maintains the WebRTC signaling connection
  notificationProvider: {
    useUnreadCount: () => ({ data: undefined, isLoading: false }),
    useStream: () => {
      useVideoCall();
    },
  },

  // Global overlays: incoming call toast + active call fullscreen
  globalOverlay: CallProvider,
  search: null,
};
