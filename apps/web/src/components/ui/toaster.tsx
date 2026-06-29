// SHADCN_VERSION_AT_COPY: unknown (version not pinned in repo; provenance recorded per AgDR-0047)
import { Toast as ToastPrimitives } from '@base-ui/react/toast';

import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from '@/components/ui/toast';
import type { ToastData } from '@/hooks/use-toast';

// ═══════════════════════════════════════════════════════════════════════════
// TOASTER — global toast container (AgDR-0047, Base UI toast manager)
// ═══════════════════════════════════════════════════════════════════════════
// The toast list is read from Base UI's manager via useToastManager(), which
// must run inside <ToastProvider> — hence the split into a ToastList child.

export function Toaster() {
  return (
    <ToastProvider>
      <ToastViewport>
        <ToastList />
      </ToastViewport>
    </ToastProvider>
  );
}

function ToastList() {
  const { toasts } = ToastPrimitives.useToastManager();

  return toasts.map((toast) => {
    const data = toast.data as ToastData | undefined;
    return (
      <Toast key={toast.id} toast={toast} variant={data?.variant}>
        <div className="grid gap-1">
          {toast.title && <ToastTitle>{toast.title}</ToastTitle>}
          {toast.description && <ToastDescription>{toast.description}</ToastDescription>}
        </div>
        {data?.action}
        <ToastClose />
      </Toast>
    );
  });
}
