"use client";

import { useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Activity,
  Check,
  ChevronRight,
  Moon,
  Stethoscope,
  Utensils,
} from "lucide-react";
import {
  BUILT_IN_SYMPTOMS,
  MOOD_OPTIONS,
  QUICK_CHECKIN_SYMPTOM_KEYS,
  STRESS_LEVELS,
} from "@/constants/tracking-options";
import { addDays, formatDisplayDate, getTodayIsoDate } from "@/lib/calculations/dates";
import { deleteSymptomEntry, saveSymptomEntry, upsertDailyCheckIn } from "@/lib/db/repositories";
import { DEFAULT_SETTINGS_ID, db } from "@/lib/db/schema";
import { evaluateSafetyAlerts } from "@/lib/safety/rules";
import { SafetyAlertsList } from "@/components/safety/safety-alerts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroupLabel, FieldLabel, Input, Textarea } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { ErrorBanner, LoadingState, SuccessBanner } from "@/components/ui/states";
import { cn } from "@/lib/utils";
import type { ISODate, MoodOption, StressLevel } from "@/types/domain";

const QUICK_SYMPTOMS = BUILT_IN_SYMPTOMS.filter((s) =>
  (QUICK_CHECKIN_SYMPTOM_KEYS as readonly string[]).includes(s.key)
);

export function DailyCheckInView() {
  const [date, setDate] = useState<ISODate>(getTodayIsoDate());
  const [mood, setMood] = useState<MoodOption | undefined>(undefined);
  const [stressLevel, setStressLevel] = useState<StressLevel | undefined>(undefined);
  const [painScore, setPainScore] = useState<number>(0);
  const [selectedQuickSymptoms, setSelectedQuickSymptoms] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const data = useLiveQuery(async () => {
    const safetyWindowStart = addDays(getTodayIsoDate(), -30);
    const [settings, checkIn, daySymptoms, periods, bleedingLogs, symptomEntries, clinicalConcerns] =
      await Promise.all([
        db.settings.get(DEFAULT_SETTINGS_ID),
        db.dailyCheckIns.where("date").equals(date).first(),
        db.symptomEntries.where("date").equals(date).toArray(),
        db.periods.toArray(),
        db.bleedingLogs.where("date").aboveOrEqual(safetyWindowStart).toArray(),
        db.symptomEntries.where("date").aboveOrEqual(safetyWindowStart).toArray(),
        db.clinicalConcerns.toArray(),
      ]);
    return { settings, checkIn, daySymptoms, periods, bleedingLogs, symptomEntries, clinicalConcerns };
  }, [date]);

  const [syncedData, setSyncedData] = useState<typeof data>(undefined);
  if (data && data !== syncedData) {
    setSyncedData(data);
    setMood(data.checkIn?.mood);
    setStressLevel(data.checkIn?.stressLevel);
    setPainScore(data.checkIn?.painScore ?? 0);
    setNotes(data.checkIn?.notes ?? "");
    const existingKeys = new Set(data.daySymptoms.map((s) => s.symptomKey));
    setSelectedQuickSymptoms(
      QUICK_SYMPTOMS.filter((s) => existingKeys.has(s.key)).map((s) => s.key)
    );
  }

  if (!data) {
    return <LoadingState label="Loading daily check-in..." />;
  }

  function toggleQuickSymptom(key: string) {
    setSelectedQuickSymptoms((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await upsertDailyCheckIn({
        date,
        mood,
        stressLevel,
        painScore,
        notes: notes.trim() || undefined,
      });

      const existingByKey = new Map(
        (data?.daySymptoms ?? []).map((s) => [s.symptomKey, s])
      );
      const selectedSet = new Set(selectedQuickSymptoms);

      for (const key of selectedQuickSymptoms) {
        if (existingByKey.has(key)) continue;
        const meta = BUILT_IN_SYMPTOMS.find((s) => s.key === key);
        if (!meta) continue;
        await saveSymptomEntry({
          date,
          category: meta.category,
          symptomKey: meta.key,
          symptomLabel: meta.label,
          severity: painScore >= 7 ? 4 : painScore >= 4 ? 3 : 2,
        });
      }

      for (const quickSym of QUICK_SYMPTOMS) {
        if (!selectedSet.has(quickSym.key)) {
          const existing = existingByKey.get(quickSym.key);
          if (existing) {
            await deleteSymptomEntry(existing.id);
          }
        }
      }

      setFeedback(`Check-in saved for ${formatDisplayDate(date)}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save check-in.");
    } finally {
      setSaving(false);
    }
  }

  const enabled = data.settings?.enabledTrackers;
  const subTrackers = [
    {
      enabled: enabled?.symptoms ?? true,
      href: "/log/symptoms",
      label: "Detailed symptoms",
      desc: "Categories, severity, duration & custom",
      icon: Stethoscope,
      tint: "bg-rose-soft text-rose-strong",
    },
    {
      enabled: enabled?.nutrition ?? true,
      href: "/log/nutrition",
      label: "Nutrition & water",
      desc: "Meals, optional tags & hydration",
      icon: Utensils,
      tint: "bg-sage-soft text-sage-strong",
    },
    {
      enabled: enabled?.activity ?? true,
      href: "/log/activity",
      label: "Movement",
      desc: "Activities, duration & gentle notes",
      icon: Activity,
      tint: "bg-lavender-soft text-lavender-strong",
    },
    {
      enabled: enabled?.sleep ?? true,
      href: "/log/sleep",
      label: "Sleep",
      desc: "Bedtime, wake time & rest quality",
      icon: Moon,
      tint: "bg-subtle text-ink",
    },
  ].filter((t) => t.enabled);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">Daily check-in</h1>
          <p className="mt-1 text-sm text-muted">
            A calm 1–2 minute snapshot. Every field is optional.
          </p>
        </div>
        <div className="w-full sm:w-44">
          <FieldLabel htmlFor="checkin-date" className="sr-only">
            Check-in date
          </FieldLabel>
          <Input
            id="checkin-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      {feedback ? <SuccessBanner message={feedback} onDismiss={() => setFeedback(null)} /> : null}
      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      <SafetyAlertsList
        alerts={evaluateSafetyAlerts({
          periods: data.periods,
          bleedingLogs: data.bleedingLogs,
          symptomEntries: data.symptomEntries,
          clinicalConcerns: data.clinicalConcerns,
          today: date,
        })}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <Card className="lg:col-span-7 xl:col-span-8">
          <CardHeader>
            <CardTitle>How are you feeling?</CardTitle>
            <CardDescription>
              Select any mood, stress level, or quick symptoms that fit today.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-6">
              {/* Mood */}
              <div>
                <FieldGroupLabel id="checkin-mood-label">Mood (optional)</FieldGroupLabel>
                <div
                  role="group"
                  aria-labelledby="checkin-mood-label"
                  className="grid grid-cols-3 gap-2 sm:grid-cols-6"
                >
                  {MOOD_OPTIONS.map((opt) => {
                    const selected = mood === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setMood(selected ? undefined : opt.value)}
                        className={cn(
                          "min-h-11 rounded-xl border px-2 py-2 text-xs font-semibold transition-colors cursor-pointer",
                          selected
                            ? "border-lavender-strong bg-lavender-strong text-on-accent"
                            : "border-border-soft bg-canvas text-ink hover:bg-subtle"
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stress */}
              <div>
                <FieldGroupLabel id="checkin-stress-label">Stress level (optional)</FieldGroupLabel>
                <div
                  role="group"
                  aria-labelledby="checkin-stress-label"
                  className="grid grid-cols-3 gap-2"
                >
                  {STRESS_LEVELS.map((opt) => {
                    const selected = stressLevel === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setStressLevel(selected ? undefined : opt.value)}
                        className={cn(
                          "min-h-11 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer",
                          selected
                            ? "border-lavender-strong bg-lavender-strong text-on-accent"
                            : "border-border-soft bg-canvas text-ink hover:bg-subtle"
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick symptoms */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <FieldGroupLabel id="checkin-sym-label" className="mb-0">
                    Quick symptoms (optional)
                  </FieldGroupLabel>
                  <Link
                    href="/log/symptoms"
                    className="text-xs font-semibold text-lavender-strong hover:underline"
                  >
                    All categories &amp; custom &rarr;
                  </Link>
                </div>
                <div
                  role="group"
                  aria-labelledby="checkin-sym-label"
                  className="grid grid-cols-2 gap-2 sm:grid-cols-3"
                >
                  {QUICK_SYMPTOMS.map((sym) => {
                    const selected = selectedQuickSymptoms.includes(sym.key);
                    return (
                      <button
                        key={sym.key}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleQuickSymptom(sym.key)}
                        className={cn(
                          "flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer",
                          selected
                            ? "border-lavender-strong bg-lavender-strong text-on-accent"
                            : "border-border-soft bg-canvas text-ink hover:bg-subtle"
                        )}
                      >
                        <span>{sym.label}</span>
                        {selected ? <Check className="h-3.5 w-3.5 shrink-0" /> : null}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[11px] text-muted">
                  Quick symptoms save with a default severity based on your pain slider—edit
                  severity or duration anytime in Symptoms.
                </p>
              </div>

              {/* Pain Slider */}
              <div>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <FieldLabel htmlFor="checkin-pain" className="mb-0">
                    Pain intensity (0–10)
                  </FieldLabel>
                  <span className="font-semibold tabular-nums text-lavender-strong">
                    {painScore} / 10
                  </span>
                </div>
                <Slider
                  id="checkin-pain"
                  aria-label="Pain intensity from 0 to 10"
                  min={0}
                  max={10}
                  step={1}
                  value={painScore}
                  onValueChange={setPainScore}
                />
                <div className="flex justify-between text-[11px] text-muted">
                  <span>0 (No pain)</span>
                  <span>5 (Moderate)</span>
                  <span>10 (Severe)</span>
                </div>
                {painScore >= 8 ? (
                  <div
                    role="alert"
                    className="mt-2.5 rounded-xl border border-urgent-border bg-urgent-bg p-3 text-xs text-urgent-text leading-relaxed"
                  >
                    <strong>Severe pain logged ({painScore}/10).</strong> If this pain is
                    sudden, severe, or disrupting your daily life, please seek prompt
                    medical evaluation rather than relying on app tracking alone.
                  </div>
                ) : null}
              </div>

              {/* Optional Notes */}
              <div>
                <FieldLabel htmlFor="checkin-notes">Notes (optional)</FieldLabel>
                <Textarea
                  id="checkin-notes"
                  placeholder="Anything helpful to remember about today..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={1500}
                />
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={saving}>
                {saving ? "Saving..." : "Save check-in"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Deeper Tracking Modules */}
        <section
          aria-label="Specific tracking tools"
          className="space-y-3 lg:col-span-5 xl:col-span-4 lg:sticky lg:top-8"
        >
          <h2 className="text-base font-semibold text-ink">Log specific areas</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {subTrackers.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border-soft bg-surface p-4 hover:border-lavender/70 hover:bg-subtle/40 transition-colors duration-150"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${item.tint}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">{item.label}</p>
                      <p className="text-xs text-muted">{item.desc}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted shrink-0" />
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
