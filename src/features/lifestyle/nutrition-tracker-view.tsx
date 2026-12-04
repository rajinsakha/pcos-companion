"use client";

import { useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowLeft,
  Check,
  Droplets,
  Minus,
  Pencil,
  Plus,
  Trash2,
  Utensils,
} from "lucide-react";
import { CLINICAL_COPY } from "@/constants/clinical-copy";
import { MEAL_TYPES, NUTRITION_TAGS } from "@/constants/tracking-options";
import { formatDisplayDate, getTodayIsoDate } from "@/lib/calculations/dates";
import {
  deleteMealEntry,
  saveMealEntry,
  upsertHydrationLog,
} from "@/lib/db/repositories";
import { DEFAULT_SETTINGS_ID, db } from "@/lib/db/schema";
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
import type { ISODate, MealEntry, MealType, NutritionTag } from "@/types/domain";

export function NutritionTrackerView() {
  const [date, setDate] = useState<ISODate>(getTodayIsoDate());
  const [editingMeal, setEditingMeal] = useState<MealEntry | null>(null);
  const [mealType, setMealType] = useState<MealType>("breakfast");
  const [foodNotes, setFoodNotes] = useState("");
  const [tags, setTags] = useState<NutritionTag[]>([]);

  const [waterCount, setWaterCount] = useState(0);
  const [sugaryDrinks, setSugaryDrinks] = useState(0);
  const [hydrationNotes, setHydrationNotes] = useState("");

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const data = useLiveQuery(async () => {
    const [settings, dayMeals, hydration, recentMeals] = await Promise.all([
      db.settings.get(DEFAULT_SETTINGS_ID),
      db.mealEntries.where("date").equals(date).toArray(),
      db.hydrationLogs.where("date").equals(date).first(),
      db.mealEntries.orderBy("date").reverse().limit(15).toArray(),
    ]);
    return { settings, dayMeals, hydration, recentMeals };
  }, [date]);

  const [syncedData, setSyncedData] = useState<typeof data>(undefined);
  if (data && data !== syncedData) {
    setSyncedData(data);
    setWaterCount(data.hydration?.waterCount ?? 0);
    setSugaryDrinks(data.hydration?.sugaryDrinks ?? 0);
    setHydrationNotes(data.hydration?.notes ?? "");
  }

  if (!data) {
    return <LoadingState label="Loading nutrition & hydration logs..." />;
  }

  const waterUnit = data.settings?.waterUnit ?? "glasses";
  const waterStep = waterUnit === "ml" ? 250 : 1;

  function toggleTag(tag: NutritionTag) {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  async function handleSaveMeal(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await saveMealEntry(
        {
          date,
          mealType,
          foodNotes: foodNotes.trim(),
          tags,
        },
        editingMeal?.id
      );
      setEditingMeal(null);
      setFoodNotes("");
      setTags([]);
      setFeedback("Meal note saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save meal entry.");
    }
  }

  async function handleSaveHydration(nextWater: number, nextSugary: number, notesStr = hydrationNotes) {
    setError(null);
    try {
      await upsertHydrationLog({
        date,
        waterCount: Math.max(0, nextWater),
        waterUnit,
        sugaryDrinks: Math.max(0, nextSugary),
        notes: notesStr.trim() || undefined,
      });
      setFeedback("Hydration updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update hydration.");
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
          <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
            Nutrition &amp; hydration
          </h1>
          <p className="mt-1 text-sm text-muted">
            Supportive food and water notes—no calorie counting or restrictive rules.
          </p>
        </div>
        <div className="w-full sm:w-44">
          <FieldLabel htmlFor="nutrition-date" className="sr-only">
            Date
          </FieldLabel>
          <Input
            id="nutrition-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      {feedback ? <SuccessBanner message={feedback} /> : null}
      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-7">
          {/* Hydration Card */}
          <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Droplets className="h-4 w-4 text-lavender-strong" />
            Hydration ({formatDisplayDate(date)})
          </CardTitle>
          <CardDescription>Optional daily water and sugary-drink habit log.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-2xl border border-border-soft bg-canvas p-3.5">
              <div>
                <p className="text-xs font-medium text-muted">Water</p>
                <p className="text-lg font-bold text-ink">
                  {waterCount} {waterUnit}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Decrease water"
                  onClick={() => {
                    const next = Math.max(0, waterCount - waterStep);
                    setWaterCount(next);
                    handleSaveHydration(next, sugaryDrinks);
                  }}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  aria-label="Increase water"
                  onClick={() => {
                    const next = waterCount + waterStep;
                    setWaterCount(next);
                    handleSaveHydration(next, sugaryDrinks);
                  }}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-border-soft bg-canvas p-3.5">
              <div>
                <p className="text-xs font-medium text-muted">Sugary drinks (optional)</p>
                <p className="text-lg font-bold text-ink">{sugaryDrinks}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Decrease sugary drinks"
                  onClick={() => {
                    const next = Math.max(0, sugaryDrinks - 1);
                    setSugaryDrinks(next);
                    handleSaveHydration(waterCount, next);
                  }}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label="Increase sugary drinks"
                  onClick={() => {
                    const next = sugaryDrinks + 1;
                    setSugaryDrinks(next);
                    handleSaveHydration(waterCount, next);
                  }}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Meal Entry Form */}
      <Card>
        <CardHeader>
          <CardTitle>{editingMeal ? "Edit meal note" : "Log a meal or snack"}</CardTitle>
          <CardDescription>
            Record what you ate and any helpful nutrient-group tags—completely optional.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveMeal} className="space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {MEAL_TYPES.map((mt) => (
                <button
                  key={mt.value}
                  type="button"
                  aria-pressed={mealType === mt.value}
                  onClick={() => setMealType(mt.value)}
                  className={cn(
                    "min-h-10 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer",
                    mealType === mt.value
                      ? "border-lavender-strong bg-lavender-strong text-on-accent"
                      : "border-border-soft bg-canvas text-ink hover:bg-subtle"
                  )}
                >
                  {mt.label}
                </button>
              ))}
            </div>

            <div>
              <FieldLabel htmlFor="meal-notes">Food note</FieldLabel>
              <Textarea
                id="meal-notes"
                required
                placeholder="e.g. Oats with berries, chia seeds, and Greek yogurt"
                value={foodNotes}
                onChange={(e) => setFoodNotes(e.target.value)}
                maxLength={500}
              />
            </div>

            <div>
              <FieldGroupLabel id="meal-tags-label">Optional tags</FieldGroupLabel>
              <div
                role="group"
                aria-labelledby="meal-tags-label"
                className="flex flex-wrap gap-2"
              >
                {NUTRITION_TAGS.map((t) => {
                  const selected = tags.includes(t.value);
                  return (
                    <button
                      key={t.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleTag(t.value)}
                      className={cn(
                        "inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold cursor-pointer",
                        selected
                          ? "border-sage-strong bg-sage-soft text-sage-strong"
                          : "border-border-soft bg-canvas text-ink hover:bg-subtle"
                      )}
                    >
                      {selected ? <Check className="h-3 w-3" /> : null}
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="submit">
                {editingMeal ? "Update meal" : "Save meal"}
              </Button>
              {editingMeal ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditingMeal(null);
                    setFoodNotes("");
                    setTags([]);
                  }}
                >
                  Cancel edit
                </Button>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Guideline Note (Page 7) */}
      <div className="rounded-2xl border border-border-soft bg-lavender-soft/60 p-4 text-xs leading-relaxed text-ink">
        <p className="font-semibold text-lavender-strong mb-1">Evidence note</p>
        <p className="text-muted">{CLINICAL_COPY.lifestyleGuidelineNote}</p>
      </div>
        </div>

        {/* Recent Meal History */}
        <section aria-label="Meal history" className="space-y-3 lg:col-span-5">
        <h2 className="text-base font-semibold text-ink">Recent meals</h2>
        {data.recentMeals.length === 0 ? (
          <EmptyState
            icon={<Utensils className="h-6 w-6" />}
            title="No meals logged yet"
            description="Add a simple meal or snack note whenever you want to look back on nutrition patterns."
          />
        ) : (
          <div className="space-y-2.5">
            {data.recentMeals.map((m) => (
              <Card key={m.id}>
                <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="lavender">
                        {MEAL_TYPES.find((t) => t.value === m.mealType)?.label ?? m.mealType}
                      </Badge>
                      <span className="text-xs text-muted">{formatDisplayDate(m.date)}</span>
                    </div>
                    <p className="text-sm text-ink">{m.foodNotes}</p>
                    {m.tags.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {m.tags.map((tg) => (
                          <Badge key={tg} variant="sage">
                            {NUTRITION_TAGS.find((nt) => nt.value === tg)?.label ?? tg}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingMeal(m);
                        setDate(m.date);
                        setMealType(m.mealType);
                        setFoodNotes(m.foodNotes);
                        setTags(m.tags);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label="Delete meal entry"
                      onClick={() => setPendingDeleteId(m.id)}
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
        title="Delete this meal note?"
        description="Remove this meal entry from your nutrition history."
        onConfirm={async () => {
          if (!pendingDeleteId) return;
          await deleteMealEntry(pendingDeleteId);
          setFeedback("Meal deleted.");
        }}
      />
    </div>
  );
}
