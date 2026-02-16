import { createContext } from 'react';
import type { ConfirmTone } from '@/components/common/ConfirmDialog';
import type { ToastVariant } from '@/components/common/ToastViewport';

export interface ToastOptions {
  title: string;
  message?: string;
  variant?: ToastVariant;
  durationMs?: number;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
}

export interface UIContextValue {
  toast: (options: ToastOptions) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

export const UIContext = createContext<UIContextValue | undefined>(undefined);
