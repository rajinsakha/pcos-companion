"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { Activity, ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { ACTIVITY_TYPES } from "@/constants/tracking-options";
import {
  addDays,
  formatDisplayDate,
  formatMinutesAsHours,
  getTodayIsoDate,
} from "@/lib/calculations/dates";
import {
  addCustomCatalogItem,
  deleteActivityEntry,
  saveActivityEntry,
} from "@/lib/db/repositories";
import { db } from "@/lib/db/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  SuccessBanner,
} from "@/components/ui/states";
import { cn } from "@/lib/utils";
import type {
  ActivityEntry,
  ActivityIntensity,
  ActivityType,
  ISODate,
} from "@/types/domain";

export function ActivityTrackerView() {
  const today = getTodayIsoDate();
  const [editing, setEditing] = useState<ActivityEntry | null>(null);
  const [date, setDate] = useState<ISODate>(today);
  const [activityType, setActivityType] = useState<ActivityType>("walking");
  const [customLabel, setCustomLabel] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("30");
  const [intensity, setIntensity] = useState<ActivityIntensity | "">("gentle");
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const data = useLiveQuery(async () => {
    const [entries, customActivities] = await Promise.all([
      db.activityEntries.orderBy("date").reverse().toArray(),
      db.customCatalog.where("kind").equals("activity").toArray(),
    ]);
    return { entries, customActivities };
  }, []);

  const weeklySummary = useMemo(() => {
    if (!data) return null;
    const sevenDaysAgo = addDays(today, -6);
    const weekEntries = data.entries.filter(
      (e) => e.date >= sevenDaysAgo && e.date <= today
    );
    const totalMinutes = weekEntries.reduce((sum, e) => sum + e.durationMinutes, 0);
    const activeDays = new Set(weekEntries.map((e) => e.date)).size;
    return { totalMinutes, activeDays, sessions: weekEntries.length };
  }, [data, today]);

  if (!data || !weeklySummary) {
    return <LoadingState label="Loading movement logs..." />;
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const cleanedCustom = customLabel.trim();
      await saveActivityEntry(
        {
          date,
          activityType,
          customLabel: activityType === "custom" ? cleanedCustom : undefined,
          durationMinutes: Number(durationMinutes),
          intensity: intensity || undefined,
          notes: notes.trim() || undefined,
        },
        editing?.id
      );

      if (
        activityType === "custom" &&
        cleanedCustom &&
        !data?.customActivities.some(
          (c) => c.label.toLowerCase() === cleanedCustom.toLowerCase()
        )
      ) {
        await addCustomCatalogItem({ kind: "activity", label: cleanedCustom });
      }

      setEditing(null);
      setCustomLabel("");
      setDurationMinutes("30");
      setNotes("");
      setFeedback("Movement entry saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save activity.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/log"
          className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-lavender-strong hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Daily Check-In
        </Link>
        <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">Physical activity</h1>
        <p className="mt-1 text-sm text-muted">
          Gradual, enjoyable movement and rest—never a punishment for food or symptoms.
        </p>
      </div>

      {feedback ? <SuccessBanner message={feedback} /> : null}
      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-7">
          {/* Weekly Summary */}
          <Card className="bg-lavender-soft/50 border-lavender/35">
        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
          <div className="rounded-xl bg-surface p-3 border border-border-soft">
            <p className="text-[11px] font-medium text-muted">Last 7 days</p>
            <p className="mt-0.5 text-lg font-bold text-ink">
              {formatMinutesAsHours(weeklySummary.totalMinutes)}
            </p>
          </div>
          <div className="rounded-xl bg-surface p-3 border border-border-soft">
            <p className="text-[11px] font-medium text-muted">Movement days</p>
            <p className="mt-0.5 text-lg font-bold text-ink">
              {weeklySummary.activeDays} / 7
            </p>
          </div>
          <div className="rounded-xl bg-surface p-3 border border-border-soft">
            <p className="text-[11px] font-medium text-muted">Sessions</p>
            <p className="mt-0.5 text-lg font-bold text-ink">
              {weeklySummary.sessions}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Activity Form */}
      <Card>
        <CardHeader>
          <CardTitle>{editing ? "Edit movement log" : "Log movement"}</CardTitle>
          <CardDescription>
            Choose an activity type, duration, and optional intensity.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {ACTIVITY_TYPES.map((act) => (
                <button
                  key={act.value}
                  type="button"
                  aria-pressed={activityType === act.value}
                  onClick={() => setActivityType(act.value)}
                  className={cn(
                    "min-h-11 sm:min-h-10 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer",
                    activityType === act.value
                      ? "border-lavender-strong bg-lavender-strong text-on-accent"
                      : "border-border-soft bg-canvas text-ink hover:bg-subtle"
                  )}
                >
                  {act.label}
                </button>
              ))}
            </div>

            {activityType === "custom" ? (
              <div className="space-y-2">
                <FieldLabel htmlFor="custom-act">Custom activity name</FieldLabel>
                <Input
                  id="custom-act"
                  required
                  placeholder="e.g. Pilates, dancing, gardening"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                />
                {data.customActivities.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {data.customActivities.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setCustomLabel(item.label)}
                        className="rounded-full bg-subtle px-2.5 py-1 text-xs text-ink hover:bg-lavender-soft cursor-pointer"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <FieldLabel htmlFor="act-date">Date</FieldLabel>
                <Input
                  id="act-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="act-duration">Duration (minutes)</FieldLabel>
                <Input
                  id="act-duration"
                  type="number"
                  inputMode="numeric"
                  required
                  min={1}
                  max={1440}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="act-intensity">Intensity (optional)</FieldLabel>
                <Select
                  id="act-intensity"
                  value={intensity}
                  onChange={(e) =>
                    setIntensity(e.target.value as ActivityIntensity | "")
                  }
                >
                  <option value="">Not specified</option>
                  <option value="gentle">Gentle</option>
                  <option value="moderate">Moderate</option>
                  <option value="vigorous">Vigorous</option>
                </Select>
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="act-notes">Notes (optional)</FieldLabel>
              <Textarea
                id="act-notes"
                placeholder="How did your energy feel before and after?"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex gap-2">
              <Button type="submit">
                {editing ? "Update movement" : "Save movement"}
              </Button>
              {editing ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditing(null);
                    setNotes("");
                  }}
                >
                  Cancel edit
                </Button>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>
        </div>

        {/* Activity History */}
        <section aria-label="Movement history" className="space-y-3 lg:col-span-5">
        <h2 className="text-base font-semibold text-ink">Movement history</h2>
        {data.entries.length === 0 ? (
          <EmptyState
            icon={<Activity className="h-6 w-6" />}
            title="No movement logged yet"
            description="Even a 10-minute walk or gentle stretch counts—rest days are part of a sustainable rhythm too."
          />
        ) : (
          <div className="space-y-2.5">
            {data.entries.map((entry) => {
              const title =
                entry.activityType === "custom"
                  ? entry.customLabel || "Custom activity"
                  : ACTIVITY_TYPES.find((a) => a.value === entry.activityType)?.label ??
                    entry.activityType;
              return (
                <Card key={entry.id}>
                  <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-ink">{title}</p>
                        <Badge variant="lavender">
                          {formatMinutesAsHours(entry.durationMinutes)}
                        </Badge>
                        {entry.intensity ? (
                          <Badge variant="muted">{entry.intensity}</Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-muted">{formatDisplayDate(entry.date)}</p>
                      {entry.notes ? (
                        <p className="text-xs text-ink/90">{entry.notes}</p>
                      ) : null}
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditing(entry);
                          setDate(entry.date);
                          setActivityType(entry.activityType);
                          setCustomLabel(entry.customLabel ?? "");
                          setDurationMinutes(String(entry.durationMinutes));
                          setIntensity(entry.intensity ?? "");
                          setNotes(entry.notes ?? "");
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Delete movement entry"
                        onClick={() => setPendingDeleteId(entry.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-urgent-text" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeleteId)}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteId(null);
        }}
        title="Delete this movement log?"
        description="Remove this activity entry from your movement history."
        onConfirm={async () => {
          if (!pendingDeleteId) return;
          await deleteActivityEntry(pendingDeleteId);
          setFeedback("Movement entry deleted.");
        }}
      />
    </div>
  );
}
