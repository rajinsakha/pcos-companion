"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CalendarClock, ChevronDown, Info, Stethoscope } from "lucide-react";
import type { SafetyAlert } from "@/lib/safety/rules";
import { cn } from "@/lib/utils";

export function SafetyAlertsList({ alerts }: { alerts: SafetyAlert[] }) {
  const [acknowledgedIds, setAcknowledgedIds] = useState<string[]>([]);

  if (alerts.length === 0) return null;

  return (
    <section aria-label="Health safety notices" className="space-y-3">
      {alerts.map((alert) => {
        const isUrgent = alert.severity === "urgent";
        const isReview = alert.severity === "review";
        const isCollapsed = !isUrgent && acknowledgedIds.includes(alert.id);

        const Icon = isUrgent
          ? AlertTriangle
          : isReview
            ? Stethoscope
            : CalendarClock;

        return (
          <div
            key={alert.id}
            role={isUrgent ? "alert" : "status"}
            className={cn(
              "rounded-2xl border p-4",
              isUrgent
                ? "border-urgent-border bg-urgent-bg text-urgent-text"
                : isReview
                  ? "border-review-border bg-review-bg text-review-text"
                  : "border-lavender/45 bg-lavender-soft text-ink"
            )}
          >
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
                  isUrgent
                    ? "bg-urgent-text/10 text-urgent-text"
                    : isReview
                      ? "bg-review-text/10 text-review-text"
                      : "bg-lavender-strong/10 text-lavender-strong"
                )}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold">
                      {isUrgent
                        ? "Urgent guidance"
                        : isReview
                          ? "Clinician review suggested"
                          : "Cycle reminder"}
                    </span>
                    <span className="text-[11px] opacity-80">
                      Refs: {alert.citations.map((c) => `[${c}]`).join("")}
                    </span>
                  </div>
                  {!isUrgent ? (
                    <button
                      type="button"
                      aria-expanded={!isCollapsed}
                      onClick={() =>
                        setAcknowledgedIds((prev) =>
                          prev.includes(alert.id)
                            ? prev.filter((id) => id !== alert.id)
                            : [...prev, alert.id]
                        )
                      }
                      className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold underline cursor-pointer"
                    >
                      {isCollapsed ? "Show details" : "Reviewed"}
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 transition-transform",
                          !isCollapsed && "rotate-180"
                        )}
                      />
                    </button>
                  ) : null}
                </div>

                <h2 className="text-sm font-bold leading-snug">{alert.title}</h2>

                {!isCollapsed ? (
                  <>
                    <p className="text-sm leading-relaxed opacity-95">{alert.body}</p>
                    <p className="text-xs opacity-85">{alert.triggerDetail}</p>
                    <div className="pt-1 flex flex-wrap gap-3 text-xs font-semibold">
                      <Link href="/profile/records" className="underline">
                        Add question for clinician
                      </Link>
                      <Link href="/insights/report" className="underline">
                        Prepare visit summary
                      </Link>
                      <Link
                        href="/profile/settings#clinical-references"
                        className="inline-flex items-center gap-1 underline"
                      >
                        <Info className="h-3 w-3" />
                        View clinical sources
                      </Link>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
