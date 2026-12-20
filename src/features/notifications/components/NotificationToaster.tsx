import { X } from "lucide-react";
import { useNotificationCenter } from "@/features/notifications/hooks/use-notification-center";

export default function NotificationToaster() {
  const { toasts, dismissToast, openToast } = useNotificationCenter();

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[22rem] max-w-[calc(100vw-2rem)] flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="alert"
          data-testid="notification-toast"
          className="pointer-events-auto rounded-lg border border-border bg-card p-4 shadow-lg"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold">{toast.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {toast.message}
              </p>
            </div>

            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X size={16} />
            </button>
          </div>

          {toast.route && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => openToast(toast)}
                className="rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
              >
                View
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
