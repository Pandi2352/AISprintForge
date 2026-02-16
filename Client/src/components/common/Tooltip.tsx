import type { ReactNode } from 'react';
import { cn } from '@/utils';

interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  side?: 'top' | 'bottom';
  className?: string;
}

export function Tooltip({ content, children, side = 'top', className }: TooltipProps) {
  return (
    <span className={cn('group relative inline-flex', className)}>
      {children}
      <span
        className={cn(
          'pointer-events-none absolute left-1/2 z-[95] hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-xs text-white shadow-md group-hover:block group-focus-within:block',
          side === 'top' ? 'bottom-[calc(100%+0.4rem)]' : 'top-[calc(100%+0.4rem)]',
        )}
      >
        {content}
      </span>
    </span>
  );
}
