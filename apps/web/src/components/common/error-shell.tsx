import type { ReactNode } from 'react';

import { SparklesBackground } from './backgrounds';
import { QuickSettings } from './quick-settings';

interface ErrorShellProps {
  children: ReactNode;
}

export function ErrorShell({ children }: Readonly<ErrorShellProps>) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4 sm:p-6 md:p-8">
      <SparklesBackground />
      <QuickSettings />
      {children}
    </div>
  );
}
