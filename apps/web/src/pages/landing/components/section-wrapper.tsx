import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface SectionWrapperProps {
  children: ReactNode;
  className?: string;
  id?: string;
}

/**
 * Wraps a landing section with vertical padding.
 * Content flows naturally — scroll hook handles viewport-based navigation.
 */
export function SectionWrapper({ children, className, id }: Readonly<SectionWrapperProps>) {
  return (
    <div
      id={id}
      className={cn(
        'relative w-full px-4 pt-16 pb-12 sm:px-6 sm:pt-20 sm:pb-16 lg:px-8',
        className,
      )}
    >
      <div className="mx-auto w-full max-w-7xl">{children}</div>
    </div>
  );
}
