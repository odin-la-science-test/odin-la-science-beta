import { Laptop, Smartphone, Tablet } from 'lucide-react';

import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// DEVICE ICON — UA-string → device-class icon heuristic.
//
// Single source of truth for the substring→icon classification (android/iphone
// → phone, ipad/tablet → tablet, else → laptop). Shared by the auth session-
// limit dialog and the profile sessions section so the rules cannot drift.
// ═══════════════════════════════════════════════════════════════════════════

interface DeviceIconProps {
  deviceInfo: string;
  className?: string;
}

export function DeviceIcon({ deviceInfo, className }: Readonly<DeviceIconProps>) {
  const lower = deviceInfo.toLowerCase();
  const cls = cn('h-4 w-4 text-muted-foreground', className);
  if (lower.includes('android') || lower.includes('iphone'))
    return <Smartphone className={cls} strokeWidth={1.5} />;
  if (lower.includes('ipad') || lower.includes('tablet'))
    return <Tablet className={cls} strokeWidth={1.5} />;
  return <Laptop className={cls} strokeWidth={1.5} />;
}
