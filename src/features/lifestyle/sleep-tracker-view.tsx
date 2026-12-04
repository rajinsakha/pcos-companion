"use client";

import { useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, Moon, Pencil, Trash2 } from "lucide-react";
import {
  calculateSleepDurationMinutes,
  formatDisplayDate,
  formatMinutesAsHours,
  getTodayIsoDate,
} from "@/lib/calculations/dates";
import { deleteSleepEntry, upsertSleepEntry } from "@/lib/db/repositories";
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
import { FieldGroupLabel, FieldLabel, Input, Textarea } from "@/components/ui/input";
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  SuccessBanner,
} from "@/components/ui/states";
import { cn } from "@/lib/utils";
import type { ISODate } from "@/types/domain";

const QUALITY_LABELS: Record<number, string> = {
  1: "1 · Very restless",
  2: "2 · Light",
  3: "3 · Okay",
  4: "4 · Restful",
  5: "5 · Deep & restorative",
};

export function SleepTrackerView() {
  const [date, setDate] = useState<ISODate>(getTodayIsoDate());
  const [bedtime, setBedtime] = useState("23:00");
  const [wakeTime, setWakeTime] = useState("07:00");
  const [manualDurationHours, setManualDurationHours] = useState("");
  const [quality, setQuality] = useState<number>(3);
  const [interruptions, setInterruptions] = useState("0");
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const data = useLiveQuery(async () => {
    const [dayEntry, history] = await Promise.all([
      db.sleepEntries.where("date").equals(date).first(),
      db.sleepEntries.orderBy("date").reverse().limit(21).toArray(),
    ]);
    return { dayEntry, history };
  }, [date]);

  const [syncedData, setSyncedData] = useState<typeof data>(undefined);
  if (data && data !== syncedData) {
    setSyncedData(data);
    if (data.dayEntry) {
      setBedtime(data.dayEntry.bedtime ?? "");
      setWakeTime(data.dayEntry.wakeTime ?? "");
      setManualDurationHours(
        data.dayEntry.durationMinutes !== undefined
          ? String(Math.round((data.dayEntry.durationMinutes / 60) * 10) / 10)
          : ""
      );
      setQuality(data.dayEntry.quality ?? 3);
      setInterruptions(String(data.dayEntry.interruptions ?? 0));
      setNotes(data.dayEntry.notes ?? "");
    }
  }

  if (!data) {
    return <LoadingState label="Loading sleep history..." />;
  }

  const autoMinutes =
    bedtime && wakeTime ? calculateSleepDurationMinutes(bedtime, wakeTime) : null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const parsedDuration = manualDurationHours
        ? Math.round(Number(manualDurationHours) * 60)
        : (autoMinutes ?? undefined);

      await upsertSleepEntry({
        date,
        bedtime: bedtime || undefined,
        wakeTime: wakeTime || undefined,
        durationMinutes: parsedDuration,
        quality,
        interruptions: interruptions ? Number(interruptions) : 0,
        notes: notes.trim() || undefined,
      });
      setFeedback(`Sleep saved for ${formatDisplayDate(date)}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save sleep entry.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link
            href="/log"
            className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-lavender-strong hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Daily Check-In
          </Link>
          <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">Sleep</h1>
          <p className="mt-1 text-sm text-muted">
            Record bedtime, wake time, sleep quality, and nighttime interruptions.
          </p>
        </div>
        <div className="w-full sm:w-44">
          <FieldLabel htmlFor="sleep-date" className="sr-only">
            Date
          </FieldLabel>
          <Input
            id="sleep-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      {feedback ? <SuccessBanner message={feedback} /> : null}
      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <Card className="lg:col-span-7">
          <CardHeader>
          <CardTitle>Log rest for {formatDisplayDate(date)}</CardTitle>
          <CardDescription>
            Duration is calculated automatically from bedtime and wake time, or enter hours directly.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <FieldLabel htmlFor="sleep-bed">Bedtime (optional)</FieldLabel>
                <Input
                  id="sleep-bed"
                  type="time"
                  value={bedtime}
                  onChange={(e) => {
                    setBedtime(e.target.value);
                    setManualDurationHours("");
                  }}
                />
              </div>
              <div>
                <FieldLabel htmlFor="sleep-wake">Wake time (optional)</FieldLabel>
                <Input
                  id="sleep-wake"
                  type="time"
                  value={wakeTime}
                  onChange={(e) => {
                    setWakeTime(e.target.value);
                    setManualDurationHours("");
                  }}
                />
              </div>
              <div>
                <FieldLabel htmlFor="sleep-hours">
                  Duration in hours{" "}
                  {autoMinutes && !manualDurationHours
                    ? `(auto: ${formatMinutesAsHours(autoMinutes)})`
                    : "(optional)"}
                </FieldLabel>
                <Input
                  id="sleep-hours"
                  type="number"
                  inputMode="decimal"
                  step="0.25"
                  min={0}
                  max={24}
                  placeholder={autoMinutes ? (autoMinutes / 60).toFixed(1) : "7.5"}
                  value={manualDurationHours}
                  onChange={(e) => setManualDurationHours(e.target.value)}
                />
              </div>
            </div>

            <div>
              <FieldGroupLabel id="sleep-quality-label">Sleep quality (1–5)</FieldGroupLabel>
              <div
                role="group"
                aria-labelledby="sleep-quality-label"
                className="grid grid-cols-5 gap-1.5"
              >
                {[1, 2, 3, 4, 5].map((q) => (
                  <button
                    key={q}
                    type="button"
                    aria-pressed={quality === q}
                    onClick={() => setQuality(q)}
                    className={cn(
                      "min-h-11 rounded-xl border text-xs font-semibold cursor-pointer",
                      quality === q
                        ? "border-lavender-strong bg-lavender-strong text-on-accent"
                        : "border-border-soft bg-canvas text-ink hover:bg-subtle"
                    )}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-xs text-muted">{QUALITY_LABELS[quality]}</p>
            </div>

            <div className="sm:w-48">
              <FieldLabel htmlFor="sleep-interruptions">
                Nighttime interruptions
              </FieldLabel>
              <Input
                id="sleep-interruptions"
                type="number"
                inputMode="numeric"
                min={0}
                max={30}
                value={interruptions}
                onChange={(e) => setInterruptions(e.target.value)}
              />
            </div>

            <div>
              <FieldLabel htmlFor="sleep-notes">Notes (optional)</FieldLabel>
              <Textarea
                id="sleep-notes"
                placeholder="Dreams, night sweats, caffeine timing, or what helped you rest..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <Button type="submit">Save sleep log</Button>
          </form>
        </CardContent>
      </Card>

      {/* Sleep History */}
      <section aria-label="Sleep history" className="space-y-3 lg:col-span-5">
        <h2 className="text-base font-semibold text-ink">Recent sleep logs</h2>
        {data.history.length === 0 ? (
          <EmptyState
            icon={<Moon className="h-6 w-6" />}
            title="No sleep logs yet"
            description="Tracking sleep duration and rest quality can help you notice energy and mood trends over time."
          />
        ) : (
          <div className="space-y-2.5">
            {data.history.map((s) => (
              <Card key={s.id}>
                <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-ink">
                        {formatDisplayDate(s.date)}
                      </p>
                      {s.durationMinutes !== undefined ? (
                        <Badge variant="lavender">
                          {formatMinutesAsHours(s.durationMinutes)}
                        </Badge>
                      ) : null}
                      {s.quality ? (
                        <Badge variant="sage">Quality {s.quality}/5</Badge>
                      ) : null}
                      {s.interruptions ? (
                        <Badge variant="muted">
                          {s.interruptions} interruption{s.interruptions === 1 ? "" : "s"}
                        </Badge>
                      ) : null}
                    </div>
                    {s.bedtime || s.wakeTime ? (
                      <p className="text-xs text-muted">
                        {s.bedtime ?? "—"} &rarr; {s.wakeTime ?? "—"}
                      </p>
                    ) : null}
                    {s.notes ? <p className="text-xs text-ink/90">{s.notes}</p> : null}
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setDate(s.date)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label="Delete sleep log"
                      onClick={() => setPendingDeleteId(s.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-urgent-text" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeleteId)}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteId(null);
        }}
        title="Delete this sleep log?"
        description="Remove this night's sleep entry from your history."
        onConfirm={async () => {
          if (!pendingDeleteId) return;
          await deleteSleepEntry(pendingDeleteId);
          setFeedback("Sleep entry deleted.");
        }}
      />
    </div>
  );
}
