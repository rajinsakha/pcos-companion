"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Bookmark,
  BookOpen,
  ExternalLink,
  PlayCircle,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  CURATED_LEARN_RESOURCES,
  LEARN_CATEGORY_LABELS,
  type LearnCategory,
  type LearnFormat,
  type LearnResource,
} from "@/constants/learn-resources";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState, ErrorBanner, SuccessBanner } from "@/components/ui/states";
import { generateId } from "@/lib/utils";

const BOOKMARKS_KEY = "niko-learn-bookmarks-v1";
const CUSTOM_RESOURCES_KEY = "niko-learn-custom-v1";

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

  const allResources = useMemo(
    () => [...customResources, ...CURATED_LEARN_RESOURCES],
    [customResources]
  );

  const filtered = useMemo(() => {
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

    // Auto-bookmark newly added custom links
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
            Learn &amp; Guides
          </h1>
          <p className="mt-1 text-sm text-muted">
            Trusted, evidence-based PCOS articles, meal guides, and videos—no
            crash diets or clickbait.
          </p>
        </div>
        <Button size="sm" onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          Save your own link
        </Button>
      </div>

      {feedback ? (
        <SuccessBanner message={feedback} onDismiss={() => setFeedback(null)} />
      ) : null}

      {/* Search & Category Filter */}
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

      {/* Resource Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title={
            filter === "saved"
              ? "No saved guides yet"
              : "No matching guides found"
          }
          description={
            filter === "saved"
              ? "Tap the bookmark icon on any article or video—or save your own favorite links—to build your personal shelf."
              : "Try clearing your search or switching categories."
          }
          action={
            filter === "saved" ? (
              <Button size="sm" variant="outline" onClick={() => setFilter("all")}>
                Browse all guides
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const saved = bookmarks.includes(item.id);
            const isVideo = item.format === "video";
            return (
              <Card key={item.id} className="cv-auto flex flex-col justify-between">
                <CardContent className="flex flex-1 flex-col justify-between p-5">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={isVideo ? "rose" : "lavender"}>
                          {isVideo ? (
                            <span className="inline-flex items-center gap-1">
                              <PlayCircle className="h-3 w-3" />
                              Video
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1">
                              <BookOpen className="h-3 w-3" />
                              Guide
                            </span>
                          )}
                        </Badge>
                        <Badge variant="muted">
                          {LEARN_CATEGORY_LABELS[item.category]}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-1">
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
                              ? "bg-lavender-soft text-lavender-strong"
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
                      <p className="mt-1 text-xs font-medium text-muted">
                        {item.source} &middot; {item.durationLabel}
                      </p>
                    </div>

                    <p className="text-sm leading-relaxed text-muted">
                      {item.summary}
                    </p>

                    {item.takeaway ? (
                      <p className="rounded-xl bg-subtle/65 px-3 py-2 text-xs leading-relaxed text-ink">
                        <span className="font-semibold text-lavender-strong">
                          Key takeaway:{" "}
                        </span>
                        {item.takeaway}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-4 pt-3 border-t border-border-soft/80">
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

      {/* Calm Educational Disclaimer */}
      <p className="rounded-2xl bg-subtle/55 px-4 py-3 text-xs leading-relaxed text-muted">
        These guides are curated for general PCOS education and open directly in
        your browser with zero embedded trackers. They are not personal medical
        advice—always check with your doctor or registered dietitian before
        making treatment or major dietary changes.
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
