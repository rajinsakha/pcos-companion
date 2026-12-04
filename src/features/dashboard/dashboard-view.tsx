"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Activity,
  BookOpen,
  CalendarDays,
  ChevronRight,
  Clock,
  GlassWater,
  HeartPulse,
  Info,
  Minus,
  Moon,
  Plus,
  PlusCircle,
  Sparkles,
  Stethoscope,
  Utensils,
} from "lucide-react";
import { CLINICAL_COPY } from "@/constants/clinical-copy";
import { computeCycleSnapshot } from "@/lib/calculations/cycle";
import { addDays, formatDisplayDate, getTodayIsoDate } from "@/lib/calculations/dates";
import {
  upsertDailyCheckIn,
  upsertHydrationLog,
  upsertPeriod,
} from "@/lib/db/repositories";
import { DEFAULT_PROFILE_ID, DEFAULT_SETTINGS_ID, db } from "@/lib/db/schema";
import { evaluateSafetyAlerts } from "@/lib/safety/rules";
import { CycleArcDial } from "@/components/cycle/cycle-arc-dial";
import { SafetyAlertsList } from "@/components/safety/safety-alerts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState, LoadingState, SuccessBanner } from "@/components/ui/states";
import type { MoodOption, TrackerModuleKey } from "@/types/domain";

const QUICK_MOODS: { value: MoodOption; label: string }[] = [
  { value: "calm", label: "Calm" },
  { value: "great", label: "Good" },
  { value: "neutral", label: "Steady" },
  { value: "anxious", label: "Anxious" },
  { value: "sad", label: "Low" },
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function DashboardView() {
  const today = getTodayIsoDate();
  const [showEstimateDetails, setShowEstimateDetails] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const data = useLiveQuery(async () => {
    const safetyWindowStart = addDays(today, -30);
    const [
      profile,
      settings,
      periods,
      bleedingLogs,
      symptomEntries,
      recentSymptoms,
      clinicalConcerns,
      todayCheckIn,
      todayMeals,
      todayHydration,
      todayActivities,
      todaySleep,
      appointments,
      recentCheckIns,
      recentSleep,
      recentMeals,
      recentActivities,
    ] = await Promise.all([
      db.profile.get(DEFAULT_PROFILE_ID),
      db.settings.get(DEFAULT_SETTINGS_ID),
      db.periods.toArray(),
      db.bleedingLogs.where("date").aboveOrEqual(safetyWindowStart).toArray(),
      db.symptomEntries.where("date").aboveOrEqual(safetyWindowStart).toArray(),
      db.symptomEntries.orderBy("date").reverse().limit(4).toArray(),
      db.clinicalConcerns.toArray(),
      db.dailyCheckIns.where("date").equals(today).first(),
      db.mealEntries.where("date").equals(today).toArray(),
      db.hydrationLogs.where("date").equals(today).first(),
      db.activityEntries.where("date").equals(today).toArray(),
      db.sleepEntries.where("date").equals(today).first(),
      db.appointments.toArray(),
      db.dailyCheckIns.orderBy("date").reverse().limit(3).toArray(),
      db.sleepEntries.orderBy("date").reverse().limit(3).toArray(),
      db.mealEntries.orderBy("date").reverse().limit(3).toArray(),
      db.activityEntries.orderBy("date").reverse().limit(3).toArray(),
    ]);
    return {
      profile,
      settings,
      periods,
      bleedingLogs,
      symptomEntries,
      recentSymptoms,
      clinicalConcerns,
      todayCheckIn,
      todayMeals,
      todayHydration,
      todayActivities,
      todaySleep,
      appointments,
      recentCheckIns,
      recentSleep,
      recentMeals,
      recentActivities,
    };
  }, [today]);

  const computed = useMemo(() => {
    if (!data) return null;
    const showPredictions = data.settings?.showCyclePredictions ?? true;
    const snapshot = computeCycleSnapshot(data.periods, today, showPredictions);
    const alerts = evaluateSafetyAlerts({
      periods: data.periods,
      bleedingLogs: data.bleedingLogs,
      symptomEntries: data.symptomEntries,
      clinicalConcerns: data.clinicalConcerns,
      today,
    });

    const todaySymptoms = data.symptomEntries.filter((s) => s.date === today);
    const enabled = data.settings?.enabledTrackers ?? {
      symptoms: true,
      nutrition: true,
      activity: true,
      sleep: true,
      moodStress: true,
    };

    const completionByKey: Record<TrackerModuleKey, boolean> = {
      symptoms: todaySymptoms.length > 0,
      nutrition:
        data.todayMeals.length > 0 ||
        (data.todayHydration !== undefined && data.todayHydration.waterCount > 0),
      activity: data.todayActivities.length > 0,
      sleep: data.todaySleep !== undefined,
      moodStress: data.todayCheckIn !== undefined,
    };

    const activeKeys = (Object.keys(enabled) as TrackerModuleKey[]).filter(
      (k) => enabled[k]
    );
    const loggedCount = activeKeys.filter((k) => completionByKey[k]).length;

    const upcomingAppointments = data.appointments
      .filter((a) => a.date >= today || (a.followUpDate && a.followUpDate >= today))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 2);

    const recentItems = [
      ...data.periods.slice(-3).map((p) => ({
        id: `p-${p.id}`,
        date: p.startDate,
        label: p.endDate
          ? `Period (${formatDisplayDate(p.startDate, { month: "short", day: "numeric" })} – ${formatDisplayDate(p.endDate, { month: "short", day: "numeric" })})`
          : `Period started ${formatDisplayDate(p.startDate, { month: "short", day: "numeric" })}`,
        category: "Cycle",
        href: "/cycle",
      })),
      ...data.recentSymptoms.map((s) => ({
        id: `s-${s.id}`,
        date: s.date,
        label: `${s.symptomLabel} (severity ${s.severity}/5)`,
        category: "Symptom",
        href: "/log/symptoms",
      })),
      ...data.recentCheckIns.map((c) => ({
        id: `c-${c.id}`,
        date: c.date,
        label: `Daily check-in${c.mood ? ` · ${c.mood}` : ""}`,
        category: "Check-in",
        href: "/log",
      })),
      ...data.recentSleep.map((s) => ({
        id: `sl-${s.id}`,
        date: s.date,
        label: `Sleep${s.durationMinutes ? ` (${(s.durationMinutes / 60).toFixed(1)}h)` : ""}`,
        category: "Sleep",
        href: "/log/sleep",
      })),
      ...data.recentMeals.map((m) => ({
        id: `m-${m.id}`,
        date: m.date,
        label: `${m.mealType[0].toUpperCase()}${m.mealType.slice(1)}: ${m.foodNotes}`,
        category: "Meal",
        href: "/log/nutrition",
      })),
      ...data.recentActivities.map((a) => ({
        id: `a-${a.id}`,
        date: a.date,
        label: `${a.customLabel || a.activityType.replace("_", " ")} (${a.durationMinutes} min)`,
        category: "Movement",
        href: "/log/activity",
      })),
    ]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5);

    const dialReferenceDays = snapshot.typicalCycleLengthRange
      ? Math.round(
          (snapshot.typicalCycleLengthRange.min +
            snapshot.typicalCycleLengthRange.max) /
            2
        )
      : 35;

    return {
      snapshot,
      alerts,
      enabled,
      completionByKey,
      activeTotal: activeKeys.length,
      loggedCount,
      upcomingAppointments,
      recentItems,
      dialReferenceDays,
    };
  }, [data, today]);

  if (!data || !computed) {
    return <LoadingState label="Loading your daily overview..." />;
  }

  const {
    snapshot,
    alerts,
    enabled,
    completionByKey,
    activeTotal,
    loggedCount,
    dialReferenceDays,
  } = computed;
  const greetingName = data.profile?.displayName
    ? `, ${data.profile.displayName}`
    : "";

  const waterUnit = data.settings?.waterUnit ?? "glasses";
  const waterStep = waterUnit === "ml" ? 250 : 1;
  const currentWater = data.todayHydration?.waterCount ?? 0;

  async function handleQuickMood(mood: MoodOption) {
    await upsertDailyCheckIn({
      date: today,
      mood,
      stressLevel: data?.todayCheckIn?.stressLevel,
      painScore: data?.todayCheckIn?.painScore,
      notes: data?.todayCheckIn?.notes,
    });
  }

  async function handleWaterDelta(delta: number) {
    const next = Math.max(0, currentWater + delta);
    await upsertHydrationLog({
      date: today,
      waterCount: next,
      waterUnit,
      sugaryDrinks: data?.todayHydration?.sugaryDrinks,
      notes: data?.todayHydration?.notes,
    });
  }

  const allQuickCards: {
    key: TrackerModuleKey;
    label: string;
    subtitle: string;
    logged: boolean;
    href: string;
    icon: typeof Stethoscope;
    tint: string;
  }[] = [
    {
      key: "symptoms",
      label: "Symptoms",
      subtitle: completionByKey.symptoms ? "Logged today" : "How you feel",
      logged: completionByKey.symptoms,
      href: "/log/symptoms",
      icon: Stethoscope,
      tint: "bg-rose-soft text-rose-strong",
    },
    {
      key: "nutrition",
      label: "Meals & water",
      subtitle: completionByKey.nutrition ? "Logged today" : "Food & hydration",
      logged: completionByKey.nutrition,
      href: "/log/nutrition",
      icon: Utensils,
      tint: "bg-sage-soft text-sage-strong",
    },
    {
      key: "activity",
      label: "Movement",
      subtitle: completionByKey.activity ? "Logged today" : "Gentle or active",
      logged: completionByKey.activity,
      href: "/log/activity",
      icon: Activity,
      tint: "bg-lavender-soft text-lavender-strong",
    },
    {
      key: "sleep",
      label: "Sleep",
      subtitle: completionByKey.sleep ? "Logged today" : "Rest & quality",
      logged: completionByKey.sleep,
      href: "/log/sleep",
      icon: Moon,
      tint: "bg-subtle text-ink",
    },
  ];
  const quickCards = allQuickCards.filter((c) => enabled[c.key]);

  return (
    <div className="space-y-6">
      {/* Editorial Greeting Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[34px]">
            {getGreeting()}
            {greetingName}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {formatDisplayDate(today, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        <Button asChild size="sm">
          <Link href="/log">
            <PlusCircle className="h-4 w-4" />
            Full check-in
          </Link>
        </Button>
      </div>

      {/* Safety prompts (only rendered when triggered by real logs) */}
      {feedback ? (
        <SuccessBanner message={feedback} onDismiss={() => setFeedback(null)} />
      ) : null}
      <SafetyAlertsList alerts={alerts} />

      {/* Desktop 2-column workspace (mobile stays cleanly stacked) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Main Column */}
        <div className="space-y-6 lg:col-span-7 xl:col-span-8">
          {/* Cycle Hero Card with Visual Arc Dial */}
          <Card className="overflow-hidden border-lavender/35 bg-gradient-to-br from-lavender-soft/75 via-surface to-surface">
            <CardContent className="p-5 sm:p-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4 sm:gap-5">
                  <CycleArcDial
                    currentDay={snapshot.currentCycleDay}
                    referenceDays={dialReferenceDays}
                    isOnPeriodToday={snapshot.isOnPeriodToday}
                  />

                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-[0.08em] text-lavender-strong">
                        Your cycle
                      </span>
                      {snapshot.isOnPeriodToday ? (
                        <Badge variant="rose">Period active</Badge>
                      ) : null}
                    </div>

                    {snapshot.hasRecordedPeriods &&
                    snapshot.currentCycleDay !== null ? (
                      <>
                        <p className="font-serif text-xl font-medium leading-snug text-ink sm:text-2xl">
                          Cycle day {snapshot.currentCycleDay}
                        </p>
                        <p className="text-xs text-muted">
                          Started{" "}
                          {formatDisplayDate(snapshot.latestPeriod!.startDate, {
                            month: "short",
                            day: "numeric",
                          })}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-serif text-xl font-medium leading-snug text-ink">
                          Ready when you are
                        </p>
                        <p className="text-xs text-muted">
                          Log a period start to see your cycle day and personal rhythm.
                        </p>
                      </>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1.5">
                      {!snapshot.isOnPeriodToday ? (
                        <Button
                          size="sm"
                          variant="rose"
                          onClick={async () => {
                            await upsertPeriod({ startDate: today });
                            setFeedback("Period start logged for today.");
                          }}
                        >
                          Period started
                        </Button>
                      ) : snapshot.latestPeriod && !snapshot.latestPeriod.endDate ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            const active = snapshot.latestPeriod!;
                            await upsertPeriod(
                              {
                                startDate: active.startDate,
                                endDate: today,
                                notes: active.notes,
                              },
                              active.id
                            );
                            setFeedback("Period end logged for today.");
                          }}
                        >
                          Period ended
                        </Button>
                      ) : null}
                      <Link
                        href="/cycle"
                        className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-border-soft bg-surface/90 px-3 py-1.5 text-xs font-semibold text-lavender-strong transition-colors duration-150 hover:bg-subtle"
                      >
                        Open cycle
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              {/* Compact Estimate Footer Strip */}
              <div className="mt-5 border-t border-border-soft/80 pt-3.5">
                {snapshot.estimate.status === "available" &&
                snapshot.estimate.windowStart &&
                snapshot.estimate.windowEnd ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-muted">
                      Estimated window:{" "}
                      <span className="font-semibold text-ink">
                        {formatDisplayDate(snapshot.estimate.windowStart, {
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        &ndash;{" "}
                        {formatDisplayDate(snapshot.estimate.windowEnd, {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </p>
                    <button
                      type="button"
                      aria-expanded={showEstimateDetails}
                      onClick={() => setShowEstimateDetails((v) => !v)}
                      className="inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-lavender-strong underline cursor-pointer"
                    >
                      <Info className="h-3.5 w-3.5" />
                      {showEstimateDetails ? "Hide details" : "How this is derived"}
                    </button>
                  </div>
                ) : (
                  <p className="text-xs leading-relaxed text-muted">
                    {snapshot.estimate.explanation}
                  </p>
                )}

                {showEstimateDetails && snapshot.estimate.status === "available" ? (
                  <div className="mt-2.5 space-y-1 border-t border-border-soft pt-2.5 text-xs leading-relaxed text-muted">
                    <p>{snapshot.estimate.explanation}</p>
                    <p>{CLINICAL_COPY.cycleEstimateRule}</p>
                  </div>
                ) : null}
              </div>
            </CardContent>
          </Card>

          {/* 1-Tap Quick Log Strip (Mood + Water right on Home) */}
          {(enabled.moodStress || enabled.nutrition) ? (
            <Card>
              <CardContent className="divide-y divide-border-soft p-4 sm:p-5">
                {enabled.moodStress ? (
                  <div className="pb-4 first:pt-0 last:pb-0">
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="text-xs font-semibold text-ink">
                        How are you feeling right now?
                      </span>
                      {data.todayCheckIn?.mood ? (
                        <span
                          role="status"
                          aria-live="polite"
                          className="text-[11px] font-medium text-sage-strong"
                        >
                          Saved
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {QUICK_MOODS.map((m) => {
                        const active = data.todayCheckIn?.mood === m.value;
                        return (
                          <button
                            key={m.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() => handleQuickMood(m.value)}
                            className={`min-h-10 rounded-full border px-3.5 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                              active
                                ? "border-lavender-strong bg-lavender-strong text-on-accent"
                                : "border-border-soft bg-canvas text-ink hover:border-lavender/70 hover:bg-subtle/60"
                            }`}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {enabled.nutrition ? (
                  <div className="flex items-center justify-between gap-3 pt-4 first:pt-0">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-soft text-sage-strong">
                        <GlassWater className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-ink">Water today</p>
                        <p className="text-xs tabular-nums text-muted">
                          {currentWater}{" "}
                          {waterUnit === "ml"
                            ? "ml"
                            : currentWater === 1
                              ? "glass"
                              : "glasses"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Decrease water by ${waterStep} ${waterUnit}`}
                        disabled={currentWater === 0}
                        onClick={() => handleWaterDelta(-waterStep)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border-soft bg-canvas text-ink transition-colors hover:bg-subtle disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Add ${waterStep} ${waterUnit} of water`}
                        onClick={() => handleWaterDelta(waterStep)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-lavender-strong text-on-accent transition-colors hover:bg-lavender-hover cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {/* Quick Category Grid */}
          <section aria-label="Quick tracking links">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Track by area</h2>
              {activeTotal > 0 ? (
                <span className="text-xs tabular-nums text-muted">
                  {loggedCount}/{activeTotal} logged today
                </span>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-3 lg:gap-3.5">
              {quickCards.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className="group flex flex-col justify-between rounded-2xl border border-border-soft bg-surface p-4 transition-colors duration-150 hover:border-lavender/70 hover:bg-subtle/40"
                  >
                    <div className="flex items-start justify-between">
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.tint}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      {item.logged ? (
                        <span
                          className="mt-1 h-2.5 w-2.5 rounded-full bg-sage-strong"
                          title="Logged today"
                        />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5" />
                      )}
                    </div>
                    <div className="mt-3.5">
                      <p className="text-sm font-semibold text-ink">{item.label}</p>
                      <p className="mt-0.5 text-xs text-muted">{item.subtitle}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Companion Rail — softer tonal surfaces so focus stays on Cycle + Quick Log */}
        <div className="space-y-5 lg:col-span-5 xl:col-span-4">
          {/* Upcoming Appointments / Gentle Reminder */}
          {(data.settings?.reminders.dailyCheckInReminder && !data.todayCheckIn) ||
          computed.upcomingAppointments.length > 0 ? (
            <div className="rounded-2xl bg-subtle/60 p-4">
              <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-muted">
                <Clock className="h-3.5 w-3.5 text-lavender-strong" />
                Upcoming &amp; reminders
              </p>
              <div className="divide-y divide-border-soft/80">
                {data.settings?.reminders.dailyCheckInReminder && !data.todayCheckIn ? (
                  <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div>
                      <p className="text-sm font-medium text-ink">Daily check-in</p>
                      <p className="text-xs text-muted">
                        Optional note on mood, pain, or stress.
                      </p>
                    </div>
                    <Button asChild size="sm" variant="secondary">
                      <Link href="/log">Open</Link>
                    </Button>
                  </div>
                ) : null}

                {computed.upcomingAppointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink">
                        {appt.clinicianName}
                      </p>
                      <p className="text-xs text-muted">
                        {formatDisplayDate(appt.date)}
                        {appt.specialty ? ` · ${appt.specialty}` : ""}
                      </p>
                    </div>
                    <Button asChild size="sm" variant="outline">
                      <Link href="/insights/report">Prep PDF</Link>
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Recent Logs — tonal surface without competing borders */}
          <section aria-label="Recent logs" className="cv-auto">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Recent activity</h2>
              <Link
                href="/insights"
                className="text-xs font-semibold text-lavender-strong hover:underline"
              >
                Patterns &rarr;
              </Link>
            </div>

            {computed.recentItems.length === 0 ? (
              <EmptyState
                icon={<HeartPulse className="h-5 w-5" />}
                title="Your journal starts here"
                description="Log a period, mood, or symptom whenever you feel ready. Everything stays private on this device."
                action={
                  <Button asChild size="sm">
                    <Link href="/cycle">
                      <CalendarDays className="h-4 w-4" />
                      Log a period
                    </Link>
                  </Button>
                }
                className="border-transparent bg-subtle/50 py-7"
              />
            ) : (
              <div className="divide-y divide-border-soft/70 rounded-2xl bg-subtle/55">
                {computed.recentItems.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-150 first:rounded-t-2xl last:rounded-b-2xl hover:bg-subtle"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        {item.label}
                      </p>
                      <p className="text-xs text-muted">
                        {formatDisplayDate(item.date)}
                      </p>
                    </div>
                    <Badge variant="muted">{item.category}</Badge>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Compact Shortcuts: Doctor Visit PDF & PCOS Guides */}
          <div className="space-y-2.5">
            <Link
              href="/insights/report"
              className="flex items-center justify-between gap-3 rounded-2xl border border-lavender/30 bg-lavender-soft/45 px-4 py-3.5 transition-colors hover:bg-lavender-soft/70"
            >
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 shrink-0 text-lavender-strong" />
                <div>
                  <p className="text-sm font-semibold text-ink">Doctor Visit PDF</p>
                  <p className="text-xs text-muted">
                    Export a clean summary for your clinician
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-lavender-strong" />
            </Link>

            <Link
              href="/learn"
              className="flex items-center justify-between gap-3 rounded-2xl border border-border-soft bg-surface px-4 py-3.5 transition-colors hover:border-lavender/60 hover:bg-subtle/40"
            >
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-4 w-4 shrink-0 text-sage-strong" />
                <div>
                  <p className="text-sm font-semibold text-ink">PCOS Guides &amp; Videos</p>
                  <p className="text-xs text-muted">
                    Trusted nutrition, lifestyle &amp; recovery library
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
