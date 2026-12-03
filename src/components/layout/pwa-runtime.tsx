"use client";

import { useEffect, useState } from "react";
import { RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  applyServiceWorkerUpdate,
  registerAppServiceWorker,
} from "@/lib/pwa/service-worker";

export function PwaRuntime() {
  const [isOffline, setIsOffline] = useState(false);
  const [waitingRegistration, setWaitingRegistration] =
    useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    const syncOnline = () => setIsOffline(!navigator.onLine);
    syncOnline();
    window.addEventListener("online", syncOnline);
    window.addEventListener("offline", syncOnline);

    if (process.env.NODE_ENV === "production") {
      registerAppServiceWorker((reg) => {
        setWaitingRegistration(reg);
      });
    } else if ("serviceWorker" in navigator) {
      // Unregister any leftover production SW on localhost so Next.js Fast Refresh works cleanly
      navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const reg of regs) {
          reg.unregister();
        }
      });
      if ("caches" in window) {
        caches.keys().then((keys) => {
          for (const key of keys) {
            if (key.startsWith("pcos-companion-shell")) {
              caches.delete(key);
            }
          }
        });
      }
    }

    let refreshing = false;
    const handleControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };
    navigator.serviceWorker?.addEventListener("controllerchange", handleControllerChange);

    return () => {
      window.removeEventListener("online", syncOnline);
      window.removeEventListener("offline", syncOnline);
      navigator.serviceWorker?.removeEventListener(
        "controllerchange",
        handleControllerChange
      );
    };
  }, []);

  return (
    <>
      {isOffline ? (
        <div
          role="status"
          aria-live="polite"
          className="sticky top-0 z-40 flex items-center justify-center gap-2 border-b border-border-soft bg-lavender-soft px-4 py-2 text-xs font-medium text-ink"
        >
          <WifiOff className="h-3.5 w-3.5 text-lavender-strong shrink-0" />
          <span>Offline mode — your entries continue saving locally on this device.</span>
        </div>
      ) : null}

      {waitingRegistration ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-lavender/50 bg-surface p-3.5 shadow-[var(--shadow-floating)] md:bottom-6"
        >
          <div className="flex items-center gap-2.5 text-sm text-ink">
            <RefreshCw className="h-4 w-4 text-lavender-strong shrink-0" />
            <span>A newer version of the app is ready.</span>
          </div>
          <Button
            size="sm"
            onClick={() => applyServiceWorkerUpdate(waitingRegistration)}
          >
            Update
          </Button>
        </div>
      ) : null}
    </>
  );
}
