"use client";

import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Info,
  List,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { CLINICAL_COPY } from "@/constants/clinical-copy";
import { FLOW_LEVELS } from "@/constants/tracking-options";
import {
  computeCycleHistory,
  computeCycleSnapshot,
  isDateInAnyPeriod,
} from "@/lib/calculations/cycle";
import { addDays, formatDisplayDate, getTodayIsoDate } from "@/lib/calculations/dates";
import {
  deleteBleedingLog,
  deletePeriod,
  upsertBleedingLog,
  upsertPeriod,
} from "@/lib/db/repositories";
import { DEFAULT_SETTINGS_ID, db } from "@/lib/db/schema";
import { evaluateSafetyAlerts } from "@/lib/safety/rules";
import { SafetyAlertsList } from "@/components/safety/safety-alerts";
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
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldGroupLabel, FieldLabel, Input, Textarea } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  SuccessBanner,
} from "@/components/ui/states";
import { cn } from "@/lib/utils";
import type { BleedingLog, FlowLevel, ISODate, PeriodEntry } from "@/types/domain";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getMonthGrid(year: number, monthIndex: number): (ISODate | null)[] {
  const firstDayOfWeek = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: (ISODate | null)[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(monthIndex + 1).padStart(2, "0");
    const dd = String(d).padStart(2, "0");
    cells.push(`${year}-${mm}-${dd}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function CycleTrackerView() {
  const today = getTodayIsoDate();
  const [todayY, todayM] = today.split("-").map(Number);

  const [viewMode, setViewMode] = useState<"calendar" | "list">("calendar");
  const [calYear, setCalYear] = useState(todayY);
  const [calMonth, setCalMonth] = useState(todayM - 1);

  // Period modal state
  const [periodModalOpen, setPeriodModalOpen] = useState(false);
  const [editingPeriod, setEditingPeriod] = useState<PeriodEntry | null>(null);
  const [periodStart, setPeriodStart] = useState(today);
  const [periodEnd, setPeriodEnd] = useState("");
  const [periodNotes, setPeriodNotes] = useState("");

  // Daily bleeding/cramps modal state
  const [dayModalOpen, setDayModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<ISODate>(today);
  const [flowLevel, setFlowLevel] = useState<FlowLevel>("medium");
  const [isSpotting, setIsSpotting] = useState(false);
  const [padChangeUnder2Hours, setPadChangeUnder2Hours] = useState(false);
  const [disruptsDailyLife, setDisruptsDailyLife] = useState(false);
  const [hasCramps, setHasCramps] = useState(false);
  const [painScore, setPainScore] = useState<number>(0);
  const [dayNotes, setDayNotes] = useState("");
  const [linkToPeriod, setLinkToPeriod] = useState(true);
  const [modalError, setModalError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    description: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const data = useLiveQuery(async () => {
    const safetyWindowStart = addDays(today, -30);
    const [settings, periods, bleedingLogs, symptomEntries, clinicalConcerns] =
      await Promise.all([
        db.settings.get(DEFAULT_SETTINGS_ID),
        db.periods.toArray(),
        db.bleedingLogs.toArray(),
        db.symptomEntries.where("date").aboveOrEqual(safetyWindowStart).toArray(),
        db.clinicalConcerns.toArray(),
      ]);
    return { settings, periods, bleedingLogs, symptomEntries, clinicalConcerns };
  }, [today]);

  const computed = useMemo(() => {
    if (!data) return null;
    const history = computeCycleHistory(data.periods);
    const snapshot = computeCycleSnapshot(
      data.periods,
      today,
      data.settings?.showCyclePredictions ?? true
    );
    const bleedingByDate = new Map<ISODate, BleedingLog>();
    for (const log of data.bleedingLogs) {
      bleedingByDate.set(log.date, log);
    }
    const alerts = evaluateSafetyAlerts({
      periods: data.periods,
      bleedingLogs: data.bleedingLogs,
      symptomEntries: data.symptomEntries,
      clinicalConcerns: data.clinicalConcerns,
      today,
    });
    return { history, snapshot, bleedingByDate, alerts };
  }, [data, today]);

  if (!data || !computed) {
    return <LoadingState label="Loading your cycle calendar..." />;
  }

  const { history, snapshot, bleedingByDate, alerts } = computed;
  const cells = getMonthGrid(calYear, calMonth);
  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(calYear, calMonth, 1)));

  function prevMonth() {
    if (calMonth === 0) {
      setCalYear((y) => y - 1);
      setCalMonth(11);
    } else {
      setCalMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (calMonth === 11) {
      setCalYear((y) => y + 1);
      setCalMonth(0);
    } else {
      setCalMonth((m) => m + 1);
    }
  }

  function openNewPeriodModal(defaultStart = today) {
    setEditingPeriod(null);
    setPeriodStart(defaultStart);
    setPeriodEnd("");
    setPeriodNotes("");
    setModalError(null);
    setPeriodModalOpen(true);
  }

  function openEditPeriodModal(p: PeriodEntry) {
    setEditingPeriod(p);
    setPeriodStart(p.startDate);
    setPeriodEnd(p.endDate ?? "");
    setPeriodNotes(p.notes ?? "");
    setModalError(null);
    setPeriodModalOpen(true);
  }

  function openDayLogModal(date: ISODate) {
    const existing = bleedingByDate.get(date);
    setSelectedDate(date);
    setFlowLevel(existing?.flowLevel ?? "none");
    setIsSpotting(existing?.isSpotting ?? false);
    setPadChangeUnder2Hours(existing?.padChangeUnder2Hours ?? false);
    setDisruptsDailyLife(existing?.disruptsDailyLife ?? false);
    setHasCramps(existing?.hasCramps ?? false);
    setPainScore(existing?.painScore ?? 0);
    setDayNotes(existing?.notes ?? "");
    setLinkToPeriod(true);
    setModalError(null);
    setDayModalOpen(true);
  }

  async function handleSavePeriod(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    try {
      await upsertPeriod(
        {
          startDate: periodStart,
          endDate: periodEnd || undefined,
          notes: periodNotes.trim() || undefined,
        },
        editingPeriod?.id
      );
      setPeriodModalOpen(false);
      setFeedback(editingPeriod ? "Period entry updated." : "Period entry saved.");
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not save period entry.");
    }
  }

  function requestDeletePeriod(p: PeriodEntry) {
    setConfirmDelete({
      title: "Delete this period entry?",
      description: `Remove the period starting ${formatDisplayDate(p.startDate)} from your cycle history.`,
      onConfirm: async () => {
        await deletePeriod(p.id);
        setFeedback("Period entry deleted.");
      },
    });
  }

  async function handleSaveDayLog(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    try {
      await upsertBleedingLog({
        date: selectedDate,
        flowLevel,
        isSpotting: flowLevel === "spotting" ? true : isSpotting,
        padChangeUnder2Hours,
        disruptsDailyLife,
        hasCramps,
        painScore,
        notes: dayNotes.trim() || undefined,
      });

      const isMenstrualFlow =
        flowLevel === "light" ||
        flowLevel === "medium" ||
        flowLevel === "heavy" ||
        flowLevel === "very_heavy";
      const alreadyInPeriod = isDateInAnyPeriod(selectedDate, data?.periods ?? []);

      if (isMenstrualFlow && linkToPeriod && !alreadyInPeriod) {
        await upsertPeriod({ startDate: selectedDate });
      }

      setDayModalOpen(false);
      setFeedback(
        isMenstrualFlow && linkToPeriod && !alreadyInPeriod
          ? `Flow & period start saved for ${formatDisplayDate(selectedDate)}.`
          : `Daily bleeding & pain log saved for ${formatDisplayDate(selectedDate)}.`
      );
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not save daily log.");
    }
  }

  function requestDeleteDayLog(date: ISODate) {
    const existing = bleedingByDate.get(date);
    if (!existing) return;
    setConfirmDelete({
      title: "Remove daily bleeding log?",
      description: `Delete the flow and pain log for ${formatDisplayDate(date)}.`,
      onConfirm: async () => {
        await deleteBleedingLog(existing.id);
        setDayModalOpen(false);
        setFeedback(`Removed daily bleeding log for ${formatDisplayDate(date)}.`);
      },
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">Menstrual Cycle</h1>
          <p className="mt-1 text-sm text-muted">
            Record period dates, daily flow, spotting, cramps, and pain intensity.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => openNewPeriodModal(today)}>
            <Plus className="h-4 w-4" />
            Log period
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => openDayLogModal(today)}
          >
            <Droplets className="h-4 w-4" />
            Log today&apos;s flow
          </Button>
        </div>
      </div>

      {feedback ? <SuccessBanner message={feedback} onDismiss={() => setFeedback(null)} /> : null}
      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      <SafetyAlertsList alerts={alerts} />

      {/* View Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={viewMode}
          onValueChange={(v) => setViewMode(v as "calendar" | "list")}
        >
          <TabsList aria-label="Cycle view mode">
            <TabsTrigger value="calendar">
              <CalendarDays className="h-3.5 w-3.5" />
              Calendar
            </TabsTrigger>
            <TabsTrigger value="list">
              <List className="h-3.5 w-3.5" />
              History list
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <span className="text-xs text-muted">Tap any day to log flow or pain</span>
      </div>

      <div
        className={cn(
          "grid grid-cols-1 gap-6 lg:items-start",
          viewMode === "calendar" && "lg:grid-cols-12"
        )}
      >
        {viewMode === "calendar" ? (
          <Card className="lg:col-span-7">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Previous month"
                  onClick={prevMonth}
                >
                  <ChevronLeft className="h-5 w-5" />
                </Button>
                <h2 className="text-base font-semibold text-ink">{monthLabel}</h2>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Next month"
                  onClick={nextMonth}
                >
                  <ChevronRight className="h-5 w-5" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted mb-2">
                {WEEKDAYS.map((day) => (
                  <div key={day} className="py-1">
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5 lg:gap-2">
                {cells.map((dateStr, idx) => {
                  if (!dateStr) {
                    return <div key={`empty-${idx}`} className="h-11 md:h-13" />;
                  }
                  const dayNum = Number(dateStr.slice(8, 10));
                  const inPeriod = isDateInAnyPeriod(dateStr, data.periods);
                  const bleedLog = bleedingByDate.get(dateStr);
                  const hasSpotting =
                    bleedLog?.isSpotting || bleedLog?.flowLevel === "spotting";
                  const hasBleeding =
                    bleedLog &&
                    bleedLog.flowLevel !== "none" &&
                    bleedLog.flowLevel !== "spotting";
                  const inEstimateWindow =
                    snapshot.estimate.status === "available" &&
                    snapshot.estimate.windowStart &&
                    snapshot.estimate.windowEnd &&
                    dateStr >= snapshot.estimate.windowStart &&
                    dateStr <= snapshot.estimate.windowEnd;
                  const isToday = dateStr === today;

                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={() => openDayLogModal(dateStr)}
                      aria-label={`${formatDisplayDate(dateStr)}${
                        inPeriod ? ", recorded period" : ""
                      }${
                        bleedLog && bleedLog.flowLevel !== "none"
                          ? `, ${bleedLog.flowLevel.replace("_", " ")} flow`
                          : ""
                      }${
                        bleedLog?.painScore !== undefined && bleedLog.painScore > 0
                          ? `, pain ${bleedLog.painScore} of 10`
                          : ""
                      }${inEstimateWindow ? ", estimated period window" : ""}`}
                      className={cn(
                        "relative flex h-11 md:h-13 flex-col items-center justify-center rounded-xl text-sm font-medium tabular-nums transition-colors duration-150 cursor-pointer",
                        inPeriod || hasBleeding
                          ? "bg-rose-soft text-rose-strong font-bold border border-rose/60"
                          : inEstimateWindow
                            ? "border border-dashed border-lavender-strong/60 bg-lavender-soft/60 text-ink"
                            : "hover:bg-subtle text-ink",
                        isToday && "ring-2 ring-lavender-strong ring-offset-1"
                      )}
                    >
                      <span>{dayNum}</span>
                      <span className="mt-0.5 flex items-center gap-0.5">
                        {hasSpotting ? (
                          <span
                            className="h-1.5 w-1.5 rounded-full bg-rose-strong"
                            title="Spotting"
                          />
                        ) : null}
                        {bleedLog && (bleedLog.painScore ?? 0) >= 4 ? (
                          <span
                            className="h-1.5 w-1.5 rounded-full bg-lavender-strong"
                            title={`Pain ${bleedLog.painScore}/10`}
                          />
                        ) : null}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Honest Legend — NO ovulation or fertility indicators */}
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border-soft pt-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-rose-soft border border-rose/60" />
                  Recorded period / bleeding
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose-strong" />
                  Spotting
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border border-dashed border-lavender-strong bg-lavender-soft" />
                  Estimated window (range only)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-lavender-strong" />
                  Pain &ge; 4/10
                </span>
              </div>
            </CardContent>
          </Card>
        ) : null}

        <div className={cn("space-y-6", viewMode === "calendar" && "lg:col-span-5")}>
          {/* Cycle Summary & Qualified Estimate Card */}
          <Card>
            <CardHeader>
              <CardTitle>Cycle summary</CardTitle>
              <CardDescription>
                Calculated strictly from recorded period start dates (Day 1 to Day 1).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 rounded-xl bg-subtle/60 p-4 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 tabular-nums">
                <div>
                  <p className="text-xs text-muted">Avg. period length</p>
                  <p className="mt-0.5 text-lg font-bold text-ink">
                    {snapshot.averagePeriodDurationDays !== null
                      ? `${snapshot.averagePeriodDurationDays} days`
                      : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted">Cycle range</p>
                  <p className="mt-0.5 text-lg font-bold text-ink">
                    {snapshot.typicalCycleLengthRange
                      ? `${snapshot.typicalCycleLengthRange.min}–${snapshot.typicalCycleLengthRange.max}d`
                      : "—"}
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1 lg:col-span-2 xl:col-span-1">
                  <p className="text-xs text-muted">Completed cycles</p>
                  <p className="mt-0.5 text-lg font-bold text-ink">
                    {snapshot.completedCyclesCount}
                  </p>
                </div>
              </div>

              <div className="border-t border-border-soft pt-3.5 text-xs leading-relaxed text-ink space-y-1.5">
                <p className="flex items-center gap-1.5 font-semibold text-lavender-strong">
                  <Info className="h-3.5 w-3.5" />
                  About cycle estimates
                </p>
                <p>{snapshot.estimate.explanation}</p>
                <p className="text-muted">{CLINICAL_COPY.cycleEstimateRule}</p>
              </div>
            </CardContent>
          </Card>

          {/* Accessible Period History List */}
          <section aria-label="Recorded period history" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-ink">Recorded periods</h2>
              <span className="text-xs text-muted">{history.length} total</span>
            </div>

            {history.length === 0 ? (
              <EmptyState
                icon={<CalendarDays className="h-6 w-6" />}
                title="No periods logged yet"
                description="Add your most recent period start date (and end date if finished) to begin tracking your personal cycle timeline."
                action={
                  <Button size="sm" onClick={() => openNewPeriodModal(today)}>
                    <Plus className="h-4 w-4" />
                    Log first period
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {history
                  .slice()
                  .reverse()
                  .map(({ period, periodDurationDays, cycleLengthDays }) => (
                    <Card key={period.id}>
                      <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-ink">
                              {formatDisplayDate(period.startDate)}
                              {period.endDate
                                ? ` – ${formatDisplayDate(period.endDate)}`
                                : " (ongoing)"}
                            </p>
                            {periodDurationDays ? (
                              <Badge variant="rose">{periodDurationDays}d period</Badge>
                            ) : null}
                            {cycleLengthDays ? (
                              <Badge variant="lavender">
                                {cycleLengthDays}d cycle length
                              </Badge>
                            ) : null}
                          </div>
                          {period.notes ? (
                            <p className="text-xs text-muted">{period.notes}</p>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            aria-label={`Edit period starting ${period.startDate}`}
                            onClick={() => openEditPeriodModal(period)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Delete period starting ${period.startDate}`}
                            onClick={() => requestDeletePeriod(period)}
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
      </div>

      {/* Period Start/End Modal */}
      <Dialog open={periodModalOpen} onOpenChange={setPeriodModalOpen}>
        <DialogContent
          title={editingPeriod ? "Edit period entry" : "Log a period"}
          description="Leave the end date blank if your period is still ongoing."
        >
          <form onSubmit={handleSavePeriod} className="space-y-4">
            {modalError ? (
              <ErrorBanner message={modalError} onDismiss={() => setModalError(null)} />
            ) : null}
            <div>
              <FieldLabel htmlFor="period-start">Period start date</FieldLabel>
              <Input
                id="period-start"
                type="date"
                required
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="period-end">Period end date (optional)</FieldLabel>
              <Input
                id="period-end"
                type="date"
                value={periodEnd}
                min={periodStart}
                onChange={(e) => setPeriodEnd(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="period-notes">Notes (optional)</FieldLabel>
              <Textarea
                id="period-notes"
                placeholder="Any notes about this cycle or bleeding..."
                value={periodNotes}
                onChange={(e) => setPeriodNotes(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setPeriodModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save period</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Daily Bleeding, Cramps & Pain Modal */}
      <Dialog open={dayModalOpen} onOpenChange={setDayModalOpen}>
        <DialogContent
          title={`Daily flow & pain — ${formatDisplayDate(selectedDate)}`}
          description="Record bleeding intensity, spotting, cramps, and pain (0–10)."
        >
          <form onSubmit={handleSaveDayLog} className="space-y-4">
            {modalError ? (
              <ErrorBanner message={modalError} onDismiss={() => setModalError(null)} />
            ) : null}
            <div>
              <FieldGroupLabel id="bleed-intensity-label">Bleeding intensity</FieldGroupLabel>
              <div
                role="group"
                aria-labelledby="bleed-intensity-label"
                className="grid grid-cols-3 gap-2"
              >
                {FLOW_LEVELS.map((lvl) => (
                  <button
                    key={lvl.value}
                    type="button"
                    onClick={() => {
                      setFlowLevel(lvl.value);
                      if (lvl.value === "spotting") setIsSpotting(true);
                    }}
                    className={cn(
                      "min-h-11 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                      flowLevel === lvl.value
                        ? "border-lavender-strong bg-lavender-strong text-on-accent"
                        : "border-border-soft bg-canvas text-ink hover:bg-subtle"
                    )}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>

            {flowLevel !== "none" ? (
              <div className="space-y-2.5 rounded-2xl border border-border-soft bg-canvas p-3.5 text-sm">
                {(flowLevel === "light" ||
                  flowLevel === "medium" ||
                  flowLevel === "heavy" ||
                  flowLevel === "very_heavy") &&
                !isDateInAnyPeriod(selectedDate, data.periods) ? (
                  <label className="flex min-h-10 items-start gap-2.5 border-b border-border-soft pb-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 accent-lavender-strong"
                      checked={linkToPeriod}
                      onChange={(e) => setLinkToPeriod(e.target.checked)}
                    />
                    <span>
                      <strong>Also record as a period start date</strong> so it updates
                      your cycle summary
                    </span>
                  </label>
                ) : null}
                <p className="text-xs font-semibold text-ink">
                  Heavy bleeding check (optional)
                </p>
                <label className="flex min-h-11 items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 shrink-0 accent-lavender-strong"
                    checked={padChangeUnder2Hours}
                    onChange={(e) => setPadChangeUnder2Hours(e.target.checked)}
                  />
                  <span>Changing a pad or tampon every 1–2 hours</span>
                </label>
                <label className="flex min-h-11 items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 shrink-0 accent-lavender-strong"
                    checked={disruptsDailyLife}
                    onChange={(e) => setDisruptsDailyLife(e.target.checked)}
                  />
                  <span>Bleeding is disrupting daily activities</span>
                </label>
              </div>
            ) : null}

            <div className="space-y-3">
              <label className="flex min-h-11 items-center gap-2.5 text-sm font-medium text-ink cursor-pointer">
                <input
                  type="checkbox"
                  className="h-4 w-4 shrink-0 accent-lavender-strong"
                  checked={hasCramps}
                  onChange={(e) => setHasCramps(e.target.checked)}
                />
                Experienced cramps today
              </label>

              <div>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <FieldLabel htmlFor="day-pain-slider" className="mb-0">
                    Pain intensity (0–10)
                  </FieldLabel>
                  <span className="font-semibold tabular-nums text-lavender-strong">
                    {painScore} / 10
                  </span>
                </div>
                <Slider
                  id="day-pain-slider"
                  aria-label="Pain intensity from 0 to 10"
                  min={0}
                  max={10}
                  step={1}
                  value={painScore}
                  onValueChange={setPainScore}
                />
                <div className="flex justify-between text-[11px] text-muted">
                  <span>0 (None)</span>
                  <span>5 (Moderate)</span>
                  <span>10 (Severe)</span>
                </div>
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="day-bleed-notes">Notes (optional)</FieldLabel>
              <Textarea
                id="day-bleed-notes"
                placeholder="Timing, clots, triggers, or anything you want to remember..."
                value={dayNotes}
                onChange={(e) => setDayNotes(e.target.value)}
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              {bleedingByDate.has(selectedDate) ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-urgent-text"
                  onClick={() => requestDeleteDayLog(selectedDate)}
                >
                  <Trash2 className="h-4 w-4" />
                  Remove
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setDayModalOpen(false);
                    openNewPeriodModal(selectedDate);
                  }}
                >
                  Mark period start
                </Button>
              )}
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setDayModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save day</Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onOpenChange={(open) => {
          if (!open) setConfirmDelete(null);
        }}
        title={confirmDelete?.title ?? "Confirm delete"}
        description={confirmDelete?.description ?? ""}
        onConfirm={() => confirmDelete?.onConfirm()}
      />
    </div>
  );
}
