"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Bookmark,
  BookOpen,
  Check,
  Dumbbell,
  ExternalLink,
  Heart,
  PlayCircle,
  Plus,
  Search,
  Trash2,
  Utensils,
} from "lucide-react";
import {
  CURATED_LEARN_RESOURCES,
  LEARN_CATEGORY_LABELS,
  type LearnCategory,
  type LearnFormat,
  type LearnResource,
} from "@/constants/learn-resources";
import {
  PCOS_PLATE_PILLARS,
  WEEKLY_MEAL_PLAN,
  WEEKLY_WORKOUT_PLAN,
  type MealStyle,
  type PlannedMeal,
} from "@/constants/pcos-plans";
import { getTodayIsoDate } from "@/lib/calculations/dates";
import {
  deleteActivityEntry,
  deleteMealEntry,
  saveActivityEntry,
  saveMealEntry,
} from "@/lib/db/repositories";
import { db } from "@/lib/db/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState, ErrorBanner, SuccessBanner } from "@/components/ui/states";
import { generateId } from "@/lib/utils";

const BOOKMARKS_KEY = "niko-learn-bookmarks-v1";
const CUSTOM_RESOURCES_KEY = "niko-learn-custom-v1";
const MEAL_STYLE_KEY = "niko-meal-style-v1";

type TopSection = "meals" | "workouts" | "guides";
type FilterKey = "all" | "saved" | LearnCategory;

const FILTER_TABS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "saved", label: "Saved" },
  { key: "understanding", label: "Understanding" },
  { key: "nutrition", label: "Nutrition" },
  { key: "lifestyle", label: "Movement & Sleep" },
  { key: "videos", label: "Videos" },
];

function readLocalJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function LearnView() {
  const todayIso = getTodayIsoDate();
  const todayDayIndex = new Date().getDay();

  const [section, setSection] = useState<TopSection>("meals");
  const [selectedDay, setSelectedDay] = useState<number>(todayDayIndex);
  const [mealStyle, setMealStyle] = useState<MealStyle>(() =>
    readLocalJson<MealStyle>(MEAL_STYLE_KEY, "nepali")
  );
  const [gentleMode, setGentleMode] = useState(false);

  const todayLogs = useLiveQuery(async () => {
    const [meals, activities] = await Promise.all([
      db.mealEntries.where("date").equals(todayIso).toArray(),
      db.activityEntries.where("date").equals(todayIso).toArray(),
    ]);
    return { meals, activities };
  }, [todayIso]);

  // Guides & bookmarks state
  const [filter, setFilter] = useState<FilterKey>("all");
  const [query, setQuery] = useState("");
  const [bookmarks, setBookmarks] = useState<string[]>(() =>
    readLocalJson<string[]>(BOOKMARKS_KEY, [])
  );
  const [customResources, setCustomResources] = useState<LearnResource[]>(() =>
    readLocalJson<LearnResource[]>(CUSTOM_RESOURCES_KEY, [])
  );

  // Add custom link modal state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [source, setSource] = useState("");
  const [category, setCategory] = useState<LearnCategory>("nutrition");
  const [format, setFormat] = useState<LearnFormat>("article");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeMealDay =
    WEEKLY_MEAL_PLAN.find((d) => d.dayIndex === selectedDay) ??
    WEEKLY_MEAL_PLAN[0];
  const activeWorkoutDay =
    WEEKLY_WORKOUT_PLAN.find((d) => d.dayIndex === selectedDay) ??
    WEEKLY_WORKOUT_PLAN[0];

  const allResources = useMemo(
    () => [...customResources, ...CURATED_LEARN_RESOURCES],
    [customResources]
  );

  const filteredGuides = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allResources.filter((item) => {
      if (filter === "saved" && !bookmarks.includes(item.id)) return false;
      if (
        filter !== "all" &&
        filter !== "saved" &&
        item.category !== filter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.takeaway.toLowerCase().includes(q)
      );
    });
  }, [allResources, bookmarks, filter, query]);

  function handleMealStyleChange(next: MealStyle) {
    setMealStyle(next);
    writeLocalJson(MEAL_STYLE_KEY, next);
  }

  async function handleTogglePlannedMeal(meal: PlannedMeal) {
    const existing = todayLogs?.meals.find(
      (m) => m.mealType === meal.mealType && m.foodNotes === meal.dish
    );
    if (existing) {
      await deleteMealEntry(existing.id);
      setFeedback(`Removed ${meal.label.toLowerCase()} from today's meals.`);
      return;
    }
    await saveMealEntry({
      date: todayIso,
      mealType: meal.mealType,
      foodNotes: meal.dish,
      tags: meal.tags,
    });
    setFeedback(`Logged ${meal.label.toLowerCase()} to today's meals.`);
  }

  async function handleTogglePlannedWorkout() {
    const chosen = gentleMode ? activeWorkoutDay.gentleSwap : activeWorkoutDay;
    const existing = todayLogs?.activities.find(
      (a) => a.customLabel === chosen.title
    );
    if (existing) {
      await deleteActivityEntry(existing.id);
      setFeedback(`Removed "${chosen.title}" from today's movement.`);
      return;
    }
    await saveActivityEntry({
      date: todayIso,
      activityType: chosen.activityType,
      customLabel: chosen.title,
      durationMinutes: chosen.durationMinutes,
      intensity: gentleMode ? "gentle" : activeWorkoutDay.intensity,
      notes: gentleMode
        ? "Completed gentle low-energy swap from Niko plan."
        : `Completed ${activeWorkoutDay.dayName} plan: ${activeWorkoutDay.title}.`,
    });
    setFeedback(`Logged "${chosen.title}" (${chosen.durationMinutes} min) to Movement.`);
  }

  function toggleBookmark(id: string) {
    setBookmarks((prev) => {
      const next = prev.includes(id)
        ? prev.filter((b) => b !== id)
        : [...prev, id];
      writeLocalJson(BOOKMARKS_KEY, next);
      return next;
    });
  }

  function handleAddCustom(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const trimmedTitle = title.trim();
    const trimmedUrl = url.trim();
    if (!trimmedTitle) {
      setFormError("Please enter a title.");
      return;
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(
        /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : `https://${trimmedUrl}`
      );
      if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
        throw new Error("Invalid protocol");
      }
    } catch {
      setFormError("Please enter a valid website or YouTube link.");
      return;
    }

    const detectedVideo =
      parsedUrl.hostname.includes("youtube.com") ||
      parsedUrl.hostname.includes("youtu.be");

    const item: LearnResource = {
      id: `custom-${generateId()}`,
      title: trimmedTitle,
      source: source.trim() || parsedUrl.hostname.replace(/^www\./, ""),
      category,
      format: detectedVideo ? "video" : format,
      durationLabel: detectedVideo ? "Saved video" : "Saved link",
      summary: note.trim() || "Saved to your personal PCOS library on this device.",
      takeaway: "",
      url: parsedUrl.toString(),
      isCustom: true,
    };

    const nextCustom = [item, ...customResources];
    setCustomResources(nextCustom);
    writeLocalJson(CUSTOM_RESOURCES_KEY, nextCustom);

    if (!bookmarks.includes(item.id)) {
      const nextBookmarks = [...bookmarks, item.id];
      setBookmarks(nextBookmarks);
      writeLocalJson(BOOKMARKS_KEY, nextBookmarks);
    }

    setTitle("");
    setUrl("");
    setSource("");
    setNote("");
    setDialogOpen(false);
    setFeedback("Saved to your personal library on this device.");
  }

  function handleDeleteCustom(id: string) {
    const nextCustom = customResources.filter((r) => r.id !== id);
    setCustomResources(nextCustom);
    writeLocalJson(CUSTOM_RESOURCES_KEY, nextCustom);
    const nextBookmarks = bookmarks.filter((b) => b !== id);
    setBookmarks(nextBookmarks);
    writeLocalJson(BOOKMARKS_KEY, nextBookmarks);
    setFeedback("Removed saved link.");
  }

  const displayedWorkout = gentleMode
    ? activeWorkoutDay.gentleSwap
    : activeWorkoutDay;
  const workoutDone = Boolean(
    todayLogs?.activities.some((a) => a.customLabel === displayedWorkout.title)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
            Your PCOS Plan &amp; Guides
          </h1>
          <p className="mt-1 text-sm text-muted">
            Simple daily meals, gentle home workouts, and trusted guides—no
            calorie counting or guesswork.
          </p>
        </div>
        {section === "guides" ? (
          <Button size="sm" onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4" />
            Save link
          </Button>
        ) : null}
      </div>

      {feedback ? (
        <SuccessBanner message={feedback} onDismiss={() => setFeedback(null)} />
      ) : null}

      {/* Top Segmented Switcher: Meal Plan | Workout Plan | Guides */}
      <div
        className="grid grid-cols-3 gap-1.5 rounded-2xl bg-subtle/80 p-1.5"
        role="tablist"
        aria-label="Plan and guide sections"
      >
        {(
          [
            { key: "meals", label: "Meal Plan", icon: Utensils },
            { key: "workouts", label: "Workouts", icon: Dumbbell },
            { key: "guides", label: "Guides", icon: BookOpen },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSection(tab.key)}
              className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                active
                  ? "bg-surface text-ink shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Day-of-Week Selector (shared by Meal Plan & Workout Plan) */}
      {section !== "guides" ? (
        <div
          className="flex gap-1.5 overflow-x-auto pb-1"
          role="group"
          aria-label="Choose day of the week"
        >
          {WEEKLY_MEAL_PLAN.map((day) => {
            const active = selectedDay === day.dayIndex;
            const isToday = day.dayIndex === todayDayIndex;
            return (
              <button
                key={day.dayIndex}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedDay(day.dayIndex)}
                className={`min-h-10 min-w-[3.4rem] flex-1 rounded-xl border px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "border-lavender-strong bg-lavender-strong text-on-accent"
                    : "border-border-soft bg-surface text-ink hover:bg-subtle/60"
                }`}
              >
                {day.shortDay}
                {isToday ? " ·" : ""}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* SECTION 1: 7-DAY MEAL PLAN */}
      {section === "meals" ? (
        <div className="space-y-5">
          {/* Style Toggle: Nepali / Home Food vs Everyday Global */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-xl font-medium text-ink">
              {activeMealDay.dayName}
              {selectedDay === todayDayIndex ? " (Today)" : ""}
            </h2>
            <div className="inline-flex rounded-xl border border-border-soft bg-surface p-1 text-xs font-semibold">
              <button
                type="button"
                aria-pressed={mealStyle === "nepali"}
                onClick={() => handleMealStyleChange("nepali")}
                className={`min-h-8 rounded-lg px-3 transition-colors cursor-pointer ${
                  mealStyle === "nepali"
                    ? "bg-lavender-soft text-lavender-strong"
                    : "text-muted hover:text-ink"
                }`}
              >
                Nepali / Home
              </button>
              <button
                type="button"
                aria-pressed={mealStyle === "everyday"}
                onClick={() => handleMealStyleChange("everyday")}
                className={`min-h-8 rounded-lg px-3 transition-colors cursor-pointer ${
                  mealStyle === "everyday"
                    ? "bg-lavender-soft text-lavender-strong"
                    : "text-muted hover:text-ink"
                }`}
              >
                Everyday Global
              </button>
            </div>
          </div>

          {/* Meals List */}
          <Card>
            <CardContent className="divide-y divide-border-soft p-0">
              {activeMealDay.meals[mealStyle].map((meal) => {
                const isLogged = Boolean(
                  todayLogs?.meals.some(
                    (m) =>
                      m.mealType === meal.mealType && m.foodNotes === meal.dish
                  )
                );
                return (
                  <div
                    key={meal.mealType}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-lavender-strong">
                        {meal.label}
                      </p>
                      <p className="text-[15px] font-semibold leading-snug text-ink">
                        {meal.dish}
                      </p>
                      <p className="text-xs text-muted">{meal.why}</p>
                    </div>
                    <Button
                      size="sm"
                      variant={isLogged ? "sage" : "outline"}
                      onClick={() => handleTogglePlannedMeal(meal)}
                      aria-pressed={isLogged}
                      className="shrink-0 self-start sm:self-center"
                    >
                      {isLogged ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Logged · Undo
                        </>
                      ) : (
                        "Log meal"
                      )}
                    </Button>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Simple PCOS Plate Rule (tonal, no nested card clutter) */}
          <div className="rounded-2xl bg-subtle/55 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
              Easy swap rule (no calorie counting)
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {PCOS_PLATE_PILLARS.map((p) => (
                <div key={p.label} className="space-y-0.5">
                  <p className="text-sm font-semibold text-ink">
                    <span className="text-lavender-strong">{p.portion}</span>{" "}
                    &middot; {p.label}
                  </p>
                  <p className="text-xs leading-relaxed text-muted">
                    {p.examples}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* SECTION 2: 7-DAY WORKOUT PLAN */}
      {section === "workouts" ? (
        <div className="space-y-5">
          {/* Gentle / Period Day Swap Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-medium text-ink">
                {activeWorkoutDay.dayName}
                {selectedDay === todayDayIndex ? " (Today)" : ""}
              </h2>
              <p className="text-xs text-muted">
                No gym needed · 150 min/week moderate movement + 2–3× strength
              </p>
            </div>
            <button
              type="button"
              aria-pressed={gentleMode}
              onClick={() => setGentleMode((v) => !v)}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                gentleMode
                  ? "border-rose-strong bg-rose-soft text-rose-strong"
                  : "border-border-soft bg-surface text-ink hover:bg-subtle/60"
              }`}
            >
              <Heart className="h-3.5 w-3.5" />
              {gentleMode ? "Period / low-energy swap ON" : "Tired or on period?"}
            </button>
          </div>

          {/* Active Workout Card */}
          <Card>
            <CardContent className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-lavender-strong">
                    {displayedWorkout.durationMinutes} min &middot;{" "}
                    {gentleMode ? "Gentle swap" : activeWorkoutDay.intensity}
                  </p>
                  <h3 className="font-serif text-2xl font-medium text-ink">
                    {displayedWorkout.title}
                  </h3>
                  {!gentleMode ? (
                    <p className="text-sm text-muted">
                      {activeWorkoutDay.focus}
                    </p>
                  ) : (
                    <p className="text-sm text-muted">
                      Listen to your body—gentle movement still supports
                      circulation and cramps.
                    </p>
                  )}
                </div>

                <Button
                  size="sm"
                  variant={workoutDone ? "sage" : "primary"}
                  aria-pressed={workoutDone}
                  onClick={handleTogglePlannedWorkout}
                >
                  {workoutDone ? (
                    <>
                      <Check className="h-4 w-4" />
                      Logged · Undo
                    </>
                  ) : (
                    "Mark done & log"
                  )}
                </Button>
              </div>

              <ol className="space-y-2.5 border-t border-border-soft pt-4">
                {displayedWorkout.moves.map((move, idx) => (
                  <li
                    key={move}
                    className="flex items-start gap-3 text-sm leading-relaxed text-ink"
                  >
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-subtle text-[11px] font-semibold tabular-nums text-muted">
                      {idx + 1}
                    </span>
                    <span>{move}</span>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>

          {/* Compact Weekly Rhythm Overview */}
          <div className="rounded-2xl bg-subtle/55 p-4">
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
              Full week rhythm
            </p>
            <div className="divide-y divide-border-soft/70">
              {WEEKLY_WORKOUT_PLAN.map((w) => (
                <button
                  key={w.dayIndex}
                  type="button"
                  onClick={() => setSelectedDay(w.dayIndex)}
                  className="flex w-full items-center justify-between gap-3 py-2.5 text-left text-xs transition-colors hover:text-lavender-strong cursor-pointer"
                >
                  <span className="font-semibold text-ink">
                    {w.shortDay} &middot; {w.title}
                  </span>
                  <span className="shrink-0 tabular-nums text-muted">
                    {w.durationMinutes} min
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* SECTION 3: EDITORIAL GUIDES & YOUTUBE VIDEOS (no badge/callout bloat) */}
      {section === "guides" ? (
        <div className="space-y-4">
          <div className="space-y-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search guides, diet tips, sleep, or videos…"
                aria-label="Search PCOS guides and videos"
                className="pl-10"
              />
            </div>

            <div
              className="flex gap-2 overflow-x-auto pb-1"
              role="tablist"
              aria-label="Resource categories"
            >
              {FILTER_TABS.map((tab) => {
                const active = filter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(tab.key)}
                    className={`min-h-10 shrink-0 rounded-full border px-3.5 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                      active
                        ? "border-lavender-strong bg-lavender-strong text-on-accent"
                        : "border-border-soft bg-surface text-ink hover:bg-subtle/60"
                    }`}
                  >
                    {tab.label}
                    {tab.key === "saved" && bookmarks.length > 0
                      ? ` (${bookmarks.length})`
                      : ""}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredGuides.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-5 w-5" />}
              title={
                filter === "saved"
                  ? "No saved guides yet"
                  : "No matching guides found"
              }
              description={
                filter === "saved"
                  ? "Tap the bookmark icon on any article or video—or save your own favorite links."
                  : "Try clearing your search or switching categories."
              }
              action={
                filter === "saved" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setFilter("all")}
                  >
                    Browse all guides
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredGuides.map((item) => {
                const saved = bookmarks.includes(item.id);
                const isVideo = item.format === "video";
                return (
                  <Card
                    key={item.id}
                    className="cv-auto flex flex-col justify-between"
                  >
                    <CardContent className="flex flex-1 flex-col justify-between p-5">
                      <div className="space-y-2.5">
                        {/* Clean editorial kicker line instead of stacked pill badges */}
                        <div className="flex items-center justify-between gap-2">
                          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.07em] text-muted">
                            {isVideo ? (
                              <PlayCircle className="h-3.5 w-3.5 text-rose-strong" />
                            ) : (
                              <BookOpen className="h-3.5 w-3.5 text-lavender-strong" />
                            )}
                            <span>
                              {LEARN_CATEGORY_LABELS[item.category]} &middot;{" "}
                              {item.durationLabel}
                            </span>
                          </p>

                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              aria-label={
                                saved
                                  ? `Remove ${item.title} from saved`
                                  : `Save ${item.title}`
                              }
                              aria-pressed={saved}
                              onClick={() => toggleBookmark(item.id)}
                              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                                saved
                                  ? "text-lavender-strong"
                                  : "text-muted hover:bg-subtle hover:text-ink"
                              }`}
                            >
                              <Bookmark
                                className="h-4 w-4"
                                fill={saved ? "currentColor" : "none"}
                              />
                            </button>
                            {item.isCustom ? (
                              <button
                                type="button"
                                aria-label={`Delete ${item.title}`}
                                onClick={() => handleDeleteCustom(item.id)}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-muted hover:bg-urgent-bg hover:text-urgent-text cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            ) : null}
                          </div>
                        </div>

                        <div>
                          <h2 className="text-[15px] font-semibold leading-snug text-ink">
                            {item.title}
                          </h2>
                          <p className="mt-0.5 text-xs text-muted">
                            {item.source}
                          </p>
                        </div>

                        <p className="text-sm leading-relaxed text-muted">
                          {item.summary}
                        </p>

                        {item.takeaway ? (
                          <p className="border-l-2 border-lavender/60 pl-3 text-xs italic leading-relaxed text-ink">
                            {item.takeaway}
                          </p>
                        ) : null}
                      </div>

                      <div className="mt-4 pt-3 border-t border-border-soft/70">
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-lavender-strong hover:underline"
                        >
                          {isVideo ? "Watch on YouTube" : "Read guide"}
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* Calm Educational Disclaimer */}
      <p className="text-xs leading-relaxed text-muted">
        Practical starting routines grounded in the 2023 International PCOS
        Guideline—not a rigid prescription. Adapt portions, ingredients, and
        movement to your body and clinician&apos;s advice.
      </p>

      {/* Add Custom Resource Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          title="Save a helpful blog or video"
          description="Keep your own favorite PCOS recipes, articles, or YouTube videos privately on this device."
        >
          {formError ? (
            <ErrorBanner
              message={formError}
              onDismiss={() => setFormError(null)}
            />
          ) : null}

          <form onSubmit={handleAddCustom} className="space-y-4">
            <div>
              <FieldLabel htmlFor="learn-title">Title</FieldLabel>
              <Input
                id="learn-title"
                required
                maxLength={120}
                placeholder="e.g. High-protein breakfast ideas for PCOS"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div>
              <FieldLabel htmlFor="learn-url">Link (URL)</FieldLabel>
              <Input
                id="learn-url"
                type="url"
                required
                placeholder="https://youtube.com/watch?v=..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="learn-category">Category</FieldLabel>
                <Select
                  id="learn-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as LearnCategory)}
                >
                  <option value="nutrition">Nutrition &amp; Meals</option>
                  <option value="understanding">Understanding PCOS</option>
                  <option value="lifestyle">Movement &amp; Sleep</option>
                  <option value="videos">YouTube Videos</option>
                </Select>
              </div>
              <div>
                <FieldLabel htmlFor="learn-format">Type</FieldLabel>
                <Select
                  id="learn-format"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as LearnFormat)}
                >
                  <option value="article">Article / Blog</option>
                  <option value="video">YouTube Video</option>
                </Select>
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="learn-source">
                Author or channel (optional)
              </FieldLabel>
              <Input
                id="learn-source"
                maxLength={80}
                placeholder="e.g. Registered Dietitian blog"
                value={source}
                onChange={(e) => setSource(e.target.value)}
              />
            </div>

            <div>
              <FieldLabel htmlFor="learn-note">
                Short note (optional)
              </FieldLabel>
              <Textarea
                id="learn-note"
                rows={2}
                maxLength={280}
                placeholder="Why you want to revisit this..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save link</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
