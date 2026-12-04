"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Activity,
  CalendarDays,
  ChevronRight,
  Clock,
  Droplets,
  HeartPulse,
  Info,
  Moon,
  PlusCircle,
  Sparkles,
  Stethoscope,
  Utensils,
} from "lucide-react";
import { CLINICAL_COPY } from "@/constants/clinical-copy";
import { computeCycleSnapshot } from "@/lib/calculations/cycle";
import { addDays, formatDisplayDate, getTodayIsoDate } from "@/lib/calculations/dates";
import { upsertPeriod } from "@/lib/db/repositories";
import { DEFAULT_PROFILE_ID, DEFAULT_SETTINGS_ID, db } from "@/lib/db/schema";
import { evaluateSafetyAlerts } from "@/lib/safety/rules";
import { SafetyAlertsList } from "@/components/safety/safety-alerts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, LoadingState, SuccessBanner } from "@/components/ui/states";
import type { TrackerModuleKey } from "@/types/domain";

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
        label: `Movement (${a.durationMinutes} min)`,
        category: "Movement",
        href: "/log/activity",
      })),
    ]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5);

    return {
      snapshot,
      alerts,
      enabled,
      completionByKey,
      activeTotal: activeKeys.length,
      loggedCount,
      upcomingAppointments,
      recentItems,
    };
  }, [data, today]);

  if (!data || !computed) {
    return <LoadingState label="Loading your daily overview..." />;
  }

  const { snapshot, alerts, enabled, completionByKey, activeTotal, loggedCount } =
    computed;
  const greetingName = data.profile?.displayName
    ? `, ${data.profile.displayName}`
    : "";

  const allQuickCards: {
    key: TrackerModuleKey;
    label: string;
    subtitle: string;
    href: string;
    icon: typeof Stethoscope;
    tint: string;
  }[] = [
    {
      key: "symptoms",
      label: "Symptoms",
      subtitle: completionByKey.symptoms ? "Logged today" : "Log how you feel",
      href: "/log/symptoms",
      icon: Stethoscope,
      tint: "bg-rose-soft text-rose-strong",
    },
    {
      key: "nutrition",
      label: "Nutrition & water",
      subtitle: completionByKey.nutrition ? "Logged today" : "Meals & hydration",
      href: "/log/nutrition",
      icon: Utensils,
      tint: "bg-sage-soft text-sage-strong",
    },
    {
      key: "activity",
      label: "Movement",
      subtitle: completionByKey.activity ? "Logged today" : "Gentle or active",
      href: "/log/activity",
      icon: Activity,
      tint: "bg-lavender-soft text-lavender-strong",
    },
    {
      key: "sleep",
      label: "Sleep",
      subtitle: completionByKey.sleep ? "Logged today" : "Rest & quality",
      href: "/log/sleep",
      icon: Moon,
      tint: "bg-subtle text-ink",
    },
  ];
  const quickCards = allQuickCards.filter((c) => enabled[c.key]);

  return (
    <div className="space-y-6">
      {/* Greeting Header (no eyebrow above heading) */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink sm:text-[28px]">
            {getGreeting()}
            {greetingName}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {formatDisplayDate(today, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}{" "}
            &middot; Record only what feels useful today.
          </p>
        </div>
        <Button asChild size="sm">
          <Link href="/log">
            <PlusCircle className="h-4 w-4" />
            Quick check-in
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
          {/* Cycle Snapshot Card */}
          <Card className="overflow-hidden border-lavender/35 bg-gradient-to-br from-lavender-soft/80 via-surface to-surface">
            <CardContent className="p-5 lg:p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-rose-soft text-rose-strong">
                      <Droplets className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-semibold text-ink">
                      Your cycle
                    </span>
                    {snapshot.isOnPeriodToday ? (
                      <Badge variant="rose">Period active</Badge>
                    ) : null}
                  </div>

                  {snapshot.hasRecordedPeriods && snapshot.currentCycleDay !== null ? (
                    <div className="pt-1">
                      <p className="text-2xl font-bold tracking-[-0.02em] tabular-nums text-ink lg:text-3xl">
                        Day {snapshot.currentCycleDay}
                      </p>
                      <p className="text-xs text-muted">
                        Since last recorded period start (
                        {formatDisplayDate(snapshot.latestPeriod!.startDate)})
                      </p>
                    </div>
                  ) : (
                    <div className="pt-1">
                      <p className="text-lg font-semibold text-ink">
                        No cycle dates recorded yet
                      </p>
                      <p className="text-xs text-muted">
                        Log a period start date to view your cycle day and history.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  {!snapshot.isOnPeriodToday ? (
                    <Button
                      size="sm"
                      variant="rose"
                      onClick={async () => {
                        await upsertPeriod({ startDate: today });
                        setFeedback("Period start logged for today.");
                      }}
                    >
                      Period started today
                    </Button>
                  ) : null}
                  <Link
                    href="/cycle"
                    className="inline-flex min-h-11 sm:min-h-9 items-center gap-1 rounded-xl bg-surface/90 px-3 py-1.5 text-xs font-semibold text-lavender-strong border border-border-soft hover:bg-subtle transition-colors duration-150"
                  >
                    Open cycle
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {/* Qualified Estimate Window — tonal footer strip, no nested double border */}
              <div className="mt-4 border-t border-border-soft pt-3.5">
                {snapshot.estimate.status === "available" &&
                snapshot.estimate.windowStart &&
                snapshot.estimate.windowEnd ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-muted">
                        Estimated next-period window
                      </p>
                      <p className="text-sm font-semibold text-ink">
                        {formatDisplayDate(snapshot.estimate.windowStart, {
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        &ndash;{" "}
                        {formatDisplayDate(snapshot.estimate.windowEnd, {
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-expanded={showEstimateDetails}
                      onClick={() => setShowEstimateDetails((v) => !v)}
                      className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-lavender-strong underline cursor-pointer"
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
                  <div className="mt-2.5 border-t border-border-soft pt-2.5 text-xs leading-relaxed text-muted space-y-1">
                    <p>{snapshot.estimate.explanation}</p>
                    <p>{CLINICAL_COPY.cycleEstimateRule}</p>
                  </div>
                ) : null}
              </div>
            </CardContent>
          </Card>

          {/* Quick Log Grid */}
          <section aria-label="Quick tracking links">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-ink">
                Track by category
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:gap-4">
              {quickCards.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className="group flex flex-col justify-between rounded-2xl border border-border-soft bg-surface p-4 lg:p-5 transition-colors duration-150 hover:border-lavender/70 hover:bg-subtle/40"
                  >
                    <div className="flex items-start justify-between">
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-2xl ${item.tint}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5" />
                    </div>
                    <div className="mt-4">
                      <p className="text-sm font-semibold text-ink">{item.label}</p>
                      <p className="mt-0.5 text-xs text-muted">{item.subtitle}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Companion Rail */}
        <div className="space-y-6 lg:col-span-5 xl:col-span-4">
          {/* Daily Logging Progress (Strictly neutral — never a score or streak) */}
          {activeTotal > 0 ? (
            <Card>
              <CardContent className="p-4 lg:p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-soft text-sage-strong">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">Today&apos;s logs</p>
                      <p className="text-xs text-muted">
                        {loggedCount} of {activeTotal} optional areas logged today
                      </p>
                    </div>
                  </div>
                  <Badge variant={loggedCount > 0 ? "sage" : "muted"} className="tabular-nums">
                    {loggedCount}/{activeTotal}
                  </Badge>
                </div>
                <div
                  className="mt-3 h-2 w-full overflow-hidden rounded-full bg-subtle"
                  role="progressbar"
                  aria-valuenow={loggedCount}
                  aria-valuemin={0}
                  aria-valuemax={activeTotal}
                  aria-label="Optional daily areas logged today"
                >
                  <div
                    className="h-full rounded-full bg-lavender-strong transition-[width] duration-200 ease-out"
                    style={{
                      width: `${Math.round((loggedCount / activeTotal) * 100)}%`,
                    }}
                  />
                </div>
              </CardContent>
            </Card>
          ) : null}

          {/* Reminders & Upcoming Appointments */}
          {(data.settings?.reminders.dailyCheckInReminder && !data.todayCheckIn) ||
          computed.upcomingAppointments.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-lavender-strong" />
                  Gentle reminders
                </CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border-soft pt-1">
                {data.settings?.reminders.dailyCheckInReminder && !data.todayCheckIn ? (
                  <div className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                    <div>
                      <p className="text-sm font-medium text-ink">Daily check-in</p>
                      <p className="text-xs text-muted">
                        Optional 1–2 minute note on mood, stress, and symptoms.
                      </p>
                    </div>
                    <Button asChild size="sm" variant="secondary">
                      <Link href="/log">Check in</Link>
                    </Button>
                  </div>
                ) : null}

                {computed.upcomingAppointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink">
                        Appointment: {appt.clinicianName}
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
              </CardContent>
            </Card>
          ) : null}

          {/* Recent Logs */}
          <section aria-label="Recent logs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-ink">Recent logs</h2>
              <Link
                href="/insights"
                className="text-xs font-semibold text-lavender-strong hover:underline"
              >
                View patterns &rarr;
              </Link>
            </div>

            {computed.recentItems.length === 0 ? (
              <EmptyState
                icon={<HeartPulse className="h-6 w-6" />}
                title="Your log history starts here"
                description="Record a period, symptom, or quick daily check-in whenever you feel ready. Everything stays private on your device."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button asChild size="sm">
                      <Link href="/cycle">
                        <CalendarDays className="h-4 w-4" />
                        Log a period
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="secondary">
                      <Link href="/log">Quick check-in</Link>
                    </Button>
                  </div>
                }
              />
            ) : (
              <Card>
                <CardContent className="divide-y divide-border-soft p-0">
                  {computed.recentItems.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-subtle/60 first:rounded-t-2xl last:rounded-b-2xl transition-colors duration-150"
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
                </CardContent>
              </Card>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
