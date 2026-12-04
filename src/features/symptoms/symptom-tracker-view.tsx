"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  AlertTriangle,
  ArrowLeft,
  Pencil,
  Plus,
  Stethoscope,
  Trash2,
} from "lucide-react";
import {
  BUILT_IN_SYMPTOMS,
  SYMPTOM_CATEGORIES,
} from "@/constants/tracking-options";
import { addDays, formatDisplayDate, getTodayIsoDate } from "@/lib/calculations/dates";
import {
  addCustomCatalogItem,
  deleteClinicalConcern,
  deleteSymptomEntry,
  saveClinicalConcern,
  saveSymptomEntry,
} from "@/lib/db/repositories";
import { db } from "@/lib/db/schema";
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
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  SuccessBanner,
} from "@/components/ui/states";
import type {
  ClinicalConcernType,
  CycleContext,
  ISODate,
  SymptomCategory,
  SymptomEntry,
} from "@/types/domain";

const SEVERITY_LABELS: Record<number, string> = {
  1: "1 · Mild",
  2: "2 · Light",
  3: "3 · Moderate",
  4: "4 · Strong",
  5: "5 · Severe",
};

const CONTEXT_LABELS: Record<CycleContext, string> = {
  before_period: "Before period",
  during_period: "During period",
  after_period: "After period",
  not_sure: "Not sure",
};

export function SymptomTrackerView() {
  const today = getTodayIsoDate();
  const [activeCategory, setActiveCategory] = useState<SymptomCategory>("menstrual");
  const [filterCategory, setFilterCategory] = useState<SymptomCategory | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Symptom form modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<SymptomEntry | null>(null);
  const [date, setDate] = useState<ISODate>(today);
  const [category, setCategory] = useState<SymptomCategory>("menstrual");
  const [symptomKey, setSymptomKey] = useState("cramps");
  const [symptomLabel, setSymptomLabel] = useState("Cramps");
  const [severity, setSeverity] = useState(3);
  const [durationMinutes, setDurationMinutes] = useState("");
  const [cycleContext, setCycleContext] = useState<CycleContext | "">("");
  const [isSuddenSevere, setIsSuddenSevere] = useState(false);
  const [notes, setNotes] = useState("");

  // Custom symptom state
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customLabel, setCustomLabel] = useState("");

  // Separate non-PCOS Clinical Concern modal (Page 9 safeguard)
  const [concernModalOpen, setConcernModalOpen] = useState(false);
  const [concernDate, setConcernDate] = useState<ISODate>(today);
  const [concernType, setConcernType] = useState<ClinicalConcernType>(
    "abdominal_lump_or_swelling"
  );
  const [concernNotes, setConcernNotes] = useState("");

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
    const [periods, bleedingLogs, symptomEntries, clinicalConcerns, customItems] =
      await Promise.all([
        db.periods.toArray(),
        db.bleedingLogs.where("date").aboveOrEqual(safetyWindowStart).toArray(),
        db.symptomEntries.toArray(),
        db.clinicalConcerns.toArray(),
        db.customCatalog.where("kind").equals("symptom").toArray(),
      ]);
    return { periods, bleedingLogs, symptomEntries, clinicalConcerns, customItems };
  }, [today]);

  const computed = useMemo(() => {
    if (!data) return null;
    const alerts = evaluateSafetyAlerts({
      periods: data.periods,
      bleedingLogs: data.bleedingLogs,
      symptomEntries: data.symptomEntries,
      clinicalConcerns: data.clinicalConcerns,
      today,
    });
    const sortedSymptoms = data.symptomEntries
      .slice()
      .sort((a, b) =>
        b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
      );
    const byCategory =
      filterCategory === "all"
        ? sortedSymptoms
        : sortedSymptoms.filter((s) => s.category === filterCategory);
    const q = searchQuery.trim().toLowerCase();
    const filteredSymptoms = q
      ? byCategory.filter(
          (s) =>
            s.symptomLabel.toLowerCase().includes(q) ||
            (s.notes?.toLowerCase().includes(q) ?? false) ||
            s.date.includes(q)
        )
      : byCategory;

    return { alerts, filteredSymptoms };
  }, [data, filterCategory, searchQuery, today]);

  if (!data || !computed) {
    return <LoadingState label="Loading your symptom history..." />;
  }

  const chipsForCategory =
    activeCategory === "custom"
      ? data.customItems.map((c) => ({
          key: `custom_${c.id}`,
          label: c.label,
          category: "custom" as const,
        }))
      : BUILT_IN_SYMPTOMS.filter((s) => s.category === activeCategory);

  function openNewSymptomModal(
    selectedKey: string,
    selectedLabel: string,
    selectedCat: SymptomCategory
  ) {
    setEditingEntry(null);
    setDate(today);
    setCategory(selectedCat);
    setSymptomKey(selectedKey);
    setSymptomLabel(selectedLabel);
    setSeverity(3);
    setDurationMinutes("");
    setCycleContext("");
    setIsSuddenSevere(false);
    setNotes("");
    setModalError(null);
    setModalOpen(true);
  }

  function openEditModal(entry: SymptomEntry) {
    setEditingEntry(entry);
    setDate(entry.date);
    setCategory(entry.category);
    setSymptomKey(entry.symptomKey);
    setSymptomLabel(entry.symptomLabel);
    setSeverity(entry.severity);
    setDurationMinutes(entry.durationMinutes ? String(entry.durationMinutes) : "");
    setCycleContext(entry.cycleContext ?? "");
    setIsSuddenSevere(entry.isSuddenSevere ?? false);
    setNotes(entry.notes ?? "");
    setModalError(null);
    setModalOpen(true);
  }

  async function handleSaveSymptom(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    try {
      await saveSymptomEntry(
        {
          date,
          occurredAt: new Date().toISOString(),
          category,
          symptomKey,
          symptomLabel,
          severity,
          durationMinutes: durationMinutes ? Number(durationMinutes) : undefined,
          cycleContext: cycleContext || undefined,
          isSuddenSevere,
          notes: notes.trim() || undefined,
        },
        editingEntry?.id
      );
      setModalOpen(false);
      setFeedback(
        editingEntry
          ? `Updated "${symptomLabel}".`
          : `Logged "${symptomLabel}" for ${formatDisplayDate(date)}.`
      );
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not save symptom.");
    }
  }

  async function handleAddCustomSymptom(e: React.FormEvent) {
    e.preventDefault();
    if (!customLabel.trim()) return;
    setModalError(null);
    try {
      const created = await addCustomCatalogItem({
        kind: "symptom",
        category: "custom",
        label: customLabel.trim(),
      });
      setCustomLabel("");
      setCustomModalOpen(false);
      setActiveCategory("custom");
      openNewSymptomModal(`custom_${created.id}`, created.label, "custom");
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not add custom symptom.");
    }
  }

  async function handleSaveConcern(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    try {
      await saveClinicalConcern({
        date: concernDate,
        concernType,
        notes: concernNotes.trim(),
        discussedWithClinician: false,
      });
      setConcernNotes("");
      setConcernModalOpen(false);
      setFeedback("Saved as a separate concern to discuss with your clinician.");
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not save concern.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/log"
            className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-lavender-strong hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Daily Check-In
          </Link>
          <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">Symptom tracker</h1>
          <p className="mt-1 text-sm text-muted">
            Tap any symptom to record severity, duration, cycle context, and notes.
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => setCustomModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Add custom symptom
        </Button>
      </div>

      {feedback ? <SuccessBanner message={feedback} /> : null}
      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      <SafetyAlertsList alerts={computed.alerts} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-5 lg:sticky lg:top-8">
          {/* Category Picker & Quick-Select Chips */}
          <Card>
        <CardHeader>
          <CardTitle>Log a symptom</CardTitle>
          <CardDescription>
            Organized by category. You can add your own custom symptoms anytime.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs
            value={activeCategory}
            onValueChange={(v) => setActiveCategory(v as SymptomCategory)}
          >
            <TabsList aria-label="Symptom categories">
              {SYMPTOM_CATEGORIES.map((cat) => (
                <TabsTrigger key={cat.key} value={cat.key}>
                  {cat.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          {chipsForCategory.length === 0 ? (
            <p className="rounded-xl bg-canvas p-4 text-sm text-muted">
              No custom symptoms yet. Use &ldquo;Add custom symptom&rdquo; to create one.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {chipsForCategory
                  .filter((sym) => !("isSystemicRedFlag" in sym && sym.isSystemicRedFlag))
                  .map((sym) => (
                    <button
                      key={sym.key}
                      type="button"
                      onClick={() => openNewSymptomModal(sym.key, sym.label, sym.category)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-soft bg-canvas px-3.5 py-2 text-sm font-medium text-ink hover:border-lavender-strong hover:bg-lavender-soft/60 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5 text-lavender-strong" />
                      {sym.label}
                    </button>
                  ))}
              </div>

              {chipsForCategory.some(
                (sym) => "isSystemicRedFlag" in sym && sym.isSystemicRedFlag
              ) ? (
                <div className="space-y-2 rounded-xl border border-urgent-border/60 bg-urgent-bg/40 p-3">
                  <p className="text-xs font-semibold text-urgent-text">
                    Urgent warning symptoms (seek prompt care if experienced with bleeding)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {chipsForCategory
                      .filter(
                        (sym) => "isSystemicRedFlag" in sym && sym.isSystemicRedFlag
                      )
                      .map((sym) => (
                        <button
                          key={sym.key}
                          type="button"
                          onClick={() =>
                            openNewSymptomModal(sym.key, sym.label, sym.category)
                          }
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-urgent-border bg-surface px-3.5 py-2 text-sm font-medium text-urgent-text hover:bg-urgent-bg cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {sym.label}
                        </button>
                      ))}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Non-PCOS Concern Safeguard Card (Page 9) */}
      <Card className="border-review-border/70 bg-review-bg/50">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-review-text" />
            <div>
              <p className="text-sm font-semibold text-ink">
                Noticing an abdominal lump, persistent swelling, or new enlargement?
              </p>
              <p className="mt-0.5 text-xs text-muted leading-relaxed">
                Record this separately as a clinician discussion concern—never assume it is
                a PCOS symptom.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setConcernDate(today);
              setConcernNotes("");
              setConcernModalOpen(true);
            }}
          >
            Log clinician concern
          </Button>
        </CardContent>
      </Card>

      {/* Recorded Clinical Concerns (if any) */}
      {data.clinicalConcerns.length > 0 ? (
        <section aria-label="Clinician discussion concerns" className="space-y-2.5">
          <h2 className="text-base font-semibold text-ink">
            Concerns to discuss with a clinician
          </h2>
          {data.clinicalConcerns.map((c) => (
            <Card key={c.id} className="border-review-border">
              <CardContent className="flex items-start justify-between gap-3 p-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="review">Not labelled as PCOS</Badge>
                    <span className="text-xs text-muted">{formatDisplayDate(c.date)}</span>
                  </div>
                  <p className="text-sm text-ink">{c.notes}</p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Delete concern"
                  onClick={() =>
                    setConfirmDelete({
                      title: "Delete clinician concern?",
                      description: `Remove the concern logged on ${formatDisplayDate(c.date)}.`,
                      onConfirm: async () => {
                        await deleteClinicalConcern(c.id);
                        setFeedback("Clinician concern deleted.");
                      },
                    })
                  }
                >
                  <Trash2 className="h-4 w-4 text-urgent-text" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </section>
      ) : null}
        </div>

        {/* Symptom History */}
        <section aria-label="Symptom history" className="space-y-3 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-ink">Symptom history</h2>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <Input
              aria-label="Search symptom history"
              placeholder="Search symptoms or notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-48 min-h-11 sm:min-h-9 py-1.5 text-xs"
            />
            <Select
              aria-label="Filter symptom history by category"
              value={filterCategory}
              onChange={(e) =>
                setFilterCategory(e.target.value as SymptomCategory | "all")
              }
              className="w-full sm:w-44 min-h-11 sm:min-h-9 py-1.5 text-xs"
            >
              <option value="all">All categories ({data.symptomEntries.length})</option>
              {SYMPTOM_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {computed.filteredSymptoms.length === 0 ? (
          <EmptyState
            icon={<Stethoscope className="h-6 w-6" />}
            title="No symptoms recorded yet"
            description="Tap any symptom chip above to record date, severity, duration, cycle context, and notes."
          />
        ) : (
          <div className="space-y-2.5">
            {computed.filteredSymptoms.map((entry) => (
              <Card key={entry.id}>
                <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-ink">
                        {entry.symptomLabel}
                      </p>
                      <Badge variant={entry.severity >= 4 ? "rose" : "lavender"}>
                        {SEVERITY_LABELS[entry.severity] ?? `${entry.severity}/5`}
                      </Badge>
                      {entry.cycleContext ? (
                        <Badge variant="muted">{CONTEXT_LABELS[entry.cycleContext]}</Badge>
                      ) : null}
                      {entry.isSuddenSevere ? (
                        <Badge variant="urgent">Sudden severe</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted">
                      {formatDisplayDate(entry.date)}
                      {entry.durationMinutes ? ` · ${entry.durationMinutes} min` : ""}
                    </p>
                    {entry.notes ? (
                      <p className="text-xs text-ink/90 pt-0.5">{entry.notes}</p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(entry)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete ${entry.symptomLabel}`}
                      onClick={() =>
                        setConfirmDelete({
                          title: `Delete "${entry.symptomLabel}"?`,
                          description: `Remove this symptom entry from ${formatDisplayDate(entry.date)}.`,
                          onConfirm: async () => {
                            await deleteSymptomEntry(entry.id);
                            setFeedback("Symptom entry deleted.");
                          },
                        })
                      }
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

      {/* Log / Edit Symptom Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent
          title={editingEntry ? `Edit: ${symptomLabel}` : `Log: ${symptomLabel}`}
          description="Only date and severity are required; everything else is optional."
        >
          <form onSubmit={handleSaveSymptom} className="space-y-4">
            {modalError ? (
              <ErrorBanner message={modalError} onDismiss={() => setModalError(null)} />
            ) : null}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="sym-date">Date</FieldLabel>
                <Input
                  id="sym-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="sym-duration">Duration in minutes (optional)</FieldLabel>
                <Input
                  id="sym-duration"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={20160}
                  placeholder="e.g. 45"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-sm">
                <FieldLabel htmlFor="sym-severity" className="mb-0">
                  Severity (1–5)
                </FieldLabel>
                <span className="font-semibold tabular-nums text-lavender-strong">
                  {SEVERITY_LABELS[severity]}
                </span>
              </div>
              <Slider
                id="sym-severity"
                aria-label="Symptom severity from 1 to 5"
                min={1}
                max={5}
                step={1}
                value={severity}
                onValueChange={setSeverity}
              />
            </div>

            <div>
              <FieldLabel htmlFor="sym-context">Cycle context (optional)</FieldLabel>
              <Select
                id="sym-context"
                value={cycleContext}
                onChange={(e) => setCycleContext(e.target.value as CycleContext | "")}
              >
                <option value="">Not specified</option>
                <option value="before_period">Before period</option>
                <option value="during_period">During period</option>
                <option value="after_period">After period</option>
                <option value="not_sure">Not sure</option>
              </Select>
            </div>

            {(category === "menstrual" || category === "abdominal_digestive") ? (
              <div className="space-y-2">
                <label className="flex items-start gap-2.5 rounded-xl border border-urgent-border/60 bg-urgent-bg/40 p-3 text-xs text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 accent-urgent-text"
                    checked={isSuddenSevere}
                    onChange={(e) => setIsSuddenSevere(e.target.checked)}
                  />
                  <span>
                    This is <strong>sudden, severe</strong> pelvic or abdominal pain
                    (prompts urgent clinical guidance).
                  </span>
                </label>
                {isSuddenSevere ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-urgent-border bg-urgent-bg p-3 text-xs text-urgent-text leading-relaxed"
                  >
                    <strong>Please seek urgent medical assessment.</strong> Sudden,
                    severe pelvic or abdominal pain is not automatically explained by PCOS
                    and should be evaluated promptly—do not rely on app tracking alone.
                  </div>
                ) : null}
              </div>
            ) : null}

            <div>
              <FieldLabel htmlFor="sym-notes">Notes (optional)</FieldLabel>
              <Textarea
                id="sym-notes"
                placeholder="What seemed to help, timing, or context..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save symptom</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Custom Symptom Modal */}
      <Dialog open={customModalOpen} onOpenChange={setCustomModalOpen}>
        <DialogContent
          title="Add custom symptom"
          description="Your custom symptom will appear under the Custom tab for quick logging."
        >
          <form onSubmit={handleAddCustomSymptom} className="space-y-4">
            {modalError ? (
              <ErrorBanner message={modalError} onDismiss={() => setModalError(null)} />
            ) : null}
            <div>
              <FieldLabel htmlFor="custom-sym-name">Symptom name</FieldLabel>
              <Input
                id="custom-sym-name"
                required
                maxLength={80}
                placeholder="e.g. Sugar cravings, joint ache"
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCustomModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Add &amp; log</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Non-PCOS Concern Modal */}
      <Dialog open={concernModalOpen} onOpenChange={setConcernModalOpen}>
        <DialogContent
          title="Log clinician discussion concern"
          description="Saved separately from PCOS symptoms so you can bring clear dates and notes to your clinician."
        >
          <form onSubmit={handleSaveConcern} className="space-y-4">
            {modalError ? (
              <ErrorBanner message={modalError} onDismiss={() => setModalError(null)} />
            ) : null}
            <div>
              <FieldLabel htmlFor="concern-date">Date noticed</FieldLabel>
              <Input
                id="concern-date"
                type="date"
                required
                value={concernDate}
                onChange={(e) => setConcernDate(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="concern-type">Type of concern</FieldLabel>
              <Select
                id="concern-type"
                value={concernType}
                onChange={(e) =>
                  setConcernType(e.target.value as ClinicalConcernType)
                }
              >
                <option value="abdominal_lump_or_swelling">
                  Abdominal lump, persistent swelling, or new enlargement
                </option>
                <option value="bleeding_with_systemic_symptoms">
                  Bleeding with dizziness, fainting, weakness, or breathlessness
                </option>
                <option value="other">Other concern to discuss with a clinician</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="concern-notes">Description</FieldLabel>
              <Textarea
                id="concern-notes"
                required
                placeholder="Describe when it started, what you noticed, and questions for your doctor..."
                value={concernNotes}
                onChange={(e) => setConcernNotes(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConcernModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save concern</Button>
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
