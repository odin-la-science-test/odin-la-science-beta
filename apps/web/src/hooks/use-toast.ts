import type { ReactNode } from 'react';
import { Toast as ToastPrimitives } from '@base-ui/react/toast';

import { type ToastActionElement, toastManager, type ToastVariant } from '@/components/ui/toast';

// ═══════════════════════════════════════════════════════════════════════════
// USE TOAST — toast notifications (AgDR-0047: Base UI toast manager)
// ═══════════════════════════════════════════════════════════════════════════
// The Radix-era reducer store was replaced by Base UI's standalone toast
// manager (defined in @/components/ui/toast). `toast(...)` keeps its exact call
// signature so the ~245 call sites are unchanged — it just forwards to
// `toastManager.add()`. The variant + optional action element ride in `data`
// so the Toaster can style/render them.

interface ToastInput {
  title?: ReactNode;
  description?: ReactNode;
  variant?: ToastVariant;
  action?: ToastActionElement;
}

interface ToastData {
  variant?: ToastVariant;
  action?: ToastActionElement;
}

function toast({ title, description, variant, action }: ToastInput) {
  const id = toastManager.add({
    title,
    description,
    type: variant,
    data: { variant, action } satisfies ToastData,
  });
  return {
    id,
    dismiss: () => toastManager.close(id),
    update: ({ title: t, description: d, variant: v, action: a }: ToastInput) =>
      toastManager.update(id, {
        title: t,
        description: d,
        type: v,
        data: { variant: v, action: a } satisfies ToastData,
      }),
  };
}

// Backward-compatible hook (used by <Toaster/>, inside the Provider). Returns
// the live toast list + the module-level `toast()` + a dismiss helper.
function useToast() {
  const manager = ToastPrimitives.useToastManager();
  return {
    toasts: manager.toasts,
    toast,
    dismiss: (toastId?: string) => manager.close(toastId),
  };
}

export { toast, type ToastData, useToast };
