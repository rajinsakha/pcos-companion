"use client";

import { useEffect } from "react";
import { BRAND } from "@/config/brand";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Niko error boundary:", error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <div className="rounded-2xl border border-border-soft bg-surface p-6 space-y-4">
        <h1 className="font-serif text-2xl font-medium text-ink">
          Something interrupted {BRAND.name}
        </h1>
        <p className="text-sm leading-relaxed text-muted">
          Your saved health records are still safe on this device. Try reloading
          the screen below.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={reset}>Try again</Button>
          <Button
            variant="outline"
            onClick={() => {
              if (typeof window !== "undefined") window.location.reload();
            }}
          >
            Reload page
          </Button>
        </div>
        {error?.message ? (
          <details className="pt-2 text-xs text-muted">
            <summary className="cursor-pointer font-medium">
              Technical details
            </summary>
            <p className="mt-1.5 break-words rounded-lg bg-subtle p-2.5 font-mono text-[11px]">
              {error.message}
            </p>
          </details>
        ) : null}
      </div>
    </div>
  );
}
