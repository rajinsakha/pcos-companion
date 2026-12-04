"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-surface/60 px-6 py-9 text-center",
        className
      )}
    >
      {icon ? (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-lavender-soft text-lavender-strong">
          {icon}
        </div>
      ) : null}
      <p className="text-[15px] font-semibold text-ink">{title}</p>
      <p className="mt-1 max-w-[46ch] text-sm text-muted leading-relaxed">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/**
 * Content-shaped skeleton loader (replaces centered spinner per Operate UX standards).
 */
export function LoadingState({
  label = "Loading your local records…",
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="space-y-6 animate-pulse"
    >
      <span className="sr-only">{label}</span>
      <div className="space-y-2">
        <div className="h-7 w-48 rounded-lg bg-subtle" />
        <div className="h-4 w-72 max-w-full rounded-md bg-subtle/80" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="h-40 rounded-2xl border border-border-soft bg-surface p-5">
            <div className="h-5 w-32 rounded-md bg-subtle" />
            <div className="mt-4 h-8 w-24 rounded-lg bg-subtle" />
            <div className="mt-5 h-10 w-full rounded-xl bg-subtle/70" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="h-28 rounded-2xl border border-border-soft bg-surface" />
            <div className="h-28 rounded-2xl border border-border-soft bg-surface" />
          </div>
        </div>
        <div className="space-y-4 lg:col-span-4">
          <div className="h-28 rounded-2xl border border-border-soft bg-surface" />
          <div className="h-44 rounded-2xl border border-border-soft bg-surface" />
        </div>
      </div>
    </div>
  );
}

export function ErrorBanner({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-2xl border border-urgent-border bg-urgent-bg p-4 text-sm text-urgent-text"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error message"
          className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-lg text-xs font-semibold underline hover:bg-urgent-text/10 cursor-pointer"
        >
          Dismiss
        </button>
      ) : null}
    </div>
  );
}

export function SuccessBanner({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss?: () => void;
}) {
  const [dismissedMessage, setDismissedMessage] = React.useState<string | null>(
    null
  );

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      if (onDismiss) {
        onDismiss();
      } else {
        setDismissedMessage(message);
      }
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);

  if (dismissedMessage === message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-between gap-3 rounded-2xl border border-sage/60 bg-sage-soft px-4 py-3 text-sm font-medium text-sage-strong"
    >
      <div className="flex items-center gap-2.5">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => {
          if (onDismiss) onDismiss();
          else setDismissedMessage(message);
        }}
        className="inline-flex h-11 w-11 -mr-1.5 shrink-0 items-center justify-center rounded-xl hover:bg-sage-strong/10 cursor-pointer"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
