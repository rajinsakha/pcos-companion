"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Download,
  ExternalLink,
  HardDrive,
  Lock,
  Monitor,
  Moon,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { getTodayIsoDate } from "@/lib/calculations/dates";
import { CLINICAL_COPY, CLINICAL_REFERENCES } from "@/constants/clinical-copy";
import { TRACKER_MODULES } from "@/constants/tracking-options";
import {
  exportBackup,
  parseAndValidateBackup,
  permanentlyDeleteAllData,
  restoreBackupAtomically,
} from "@/lib/db/backup";
import { saveSettings } from "@/lib/db/repositories";
import {
  DEFAULT_SETTINGS_ID,
  db,
  ensureBaseRecords,
  getStorageStatus,
  requestPersistentStorage,
  type StorageStatus,
} from "@/lib/db/schema";
import {
  isIOSDevice,
  isStandaloneMode,
  type BeforeInstallPromptEvent,
} from "@/lib/pwa/service-worker";
import { cn, formatBytes } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldLabel, Input, Select } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ErrorBanner, LoadingState, SuccessBanner } from "@/components/ui/states";
import type { BackupEnvelope, ThemePreference } from "@/types/domain";

const BACKUP_COUNT_LABELS: Record<string, string> = {
  periods: "Periods",
  bleedingLogs: "Daily bleeding logs",
  symptomEntries: "Symptoms",
  clinicalConcerns: "Clinician concerns",
  dailyCheckIns: "Daily check-ins",
  mealEntries: "Meals",
  hydrationLogs: "Hydration logs",
  activityEntries: "Movement logs",
  sleepEntries: "Sleep logs",
  healthRecords: "Labs & ultrasounds",
  medications: "Medications",
  appointments: "Appointments",
  clinicianQuestions: "Clinician questions",
  attachments: "File attachments",
};

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

export function SettingsView() {
  const router = useRouter();
  const [storage, setStorage] = useState<StorageStatus | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [ios, setIos] = useState(false);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  const [includeAttachments, setIncludeAttachments] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Restore preview modal
  const [pendingRestore, setPendingRestore] = useState<BackupEnvelope | null>(null);
  const [restoring, setRestoring] = useState(false);

  // Permanent delete modal
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const data = useLiveQuery(async () => {
    const [settings, attachmentCount] = await Promise.all([
      db.settings.get(DEFAULT_SETTINGS_ID),
      db.attachments.count(),
    ]);
    return { settings, attachmentCount };
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setStandalone(isStandaloneMode());
      setIos(isIOSDevice());
    });
    getStorageStatus().then(setStorage);

    const handleInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
    };
  }, []);

  if (!data || !data.settings) {
    return <LoadingState label="Loading settings..." />;
  }

  const { settings } = data;

  async function handleExportBackup() {
    setExporting(true);
    setError(null);
    setFeedback(null);
    try {
      const envelope = await exportBackup({ includeAttachments });
      const blob = new Blob([JSON.stringify(envelope, null, 2)], {
        type: "application/json",
      });
      const dateStamp = getTodayIsoDate();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${BRAND.filePrefix}-backup-${dateStamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setFeedback(
        `Backup exported (${formatBytes(blob.size)}). Store this file somewhere private.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not export backup.");
    } finally {
      setExporting(false);
    }
  }

  async function handleSelectRestoreFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setFeedback(null);
    try {
      const text = await file.text();
      const validated = parseAndValidateBackup(text);
      setPendingRestore(validated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid backup file.");
    }
  }

  async function handleConfirmRestore() {
    if (!pendingRestore) return;
    setRestoring(true);
    setError(null);
    try {
      await restoreBackupAtomically(pendingRestore);
      setPendingRestore(null);
      setFeedback("Backup restored. All local records have been updated.");
      getStorageStatus().then(setStorage);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Restore failed. Your existing records were kept intact."
      );
    } finally {
      setRestoring(false);
    }
  }

  async function handlePermanentDelete() {
    setDeleting(true);
    setError(null);
    try {
      await permanentlyDeleteAllData();
      await ensureBaseRecords();
      setDeleteOpen(false);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete local data.");
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/profile"
          className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-lavender-strong hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Profile
        </Link>
        <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
          Settings, privacy &amp; data control
        </h1>
        <p className="mt-1 text-sm text-muted">
          Customize tracking fields, manage local backups, or permanently erase all
          device data.
        </p>
      </div>

      {feedback ? <SuccessBanner message={feedback} onDismiss={() => setFeedback(null)} /> : null}
      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      {/* 2-Column Desktop Settings Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <div className="space-y-6">
          {/* Appearance / Dark Mode */}
          <Card>
        <CardHeader>
          <CardTitle>Appearance &amp; eye comfort</CardTitle>
          <CardDescription>
            Choose a soft warm light theme, low-glare dark mode for evening logging, or
            match your device automatically.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className="grid grid-cols-3 gap-2"
            role="radiogroup"
            aria-label="Color theme"
            onKeyDown={(e) => {
              const currentIdx = THEME_OPTIONS.findIndex(
                (o) => o.value === (settings.theme ?? "system")
              );
              if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                e.preventDefault();
                const next = THEME_OPTIONS[(currentIdx + 1) % THEME_OPTIONS.length];
                saveSettings({ theme: next.value });
              } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                e.preventDefault();
                const prev =
                  THEME_OPTIONS[
                    (currentIdx - 1 + THEME_OPTIONS.length) % THEME_OPTIONS.length
                  ];
                saveSettings({ theme: prev.value });
              }
            }}
          >
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const selected = (settings.theme ?? "system") === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => {
                    saveSettings({ theme: opt.value });
                    setFeedback(`Theme set to ${opt.label.toLowerCase()}.`);
                  }}
                  className={cn(
                    "flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer",
                    selected
                      ? "border-lavender-strong bg-lavender-strong text-on-accent"
                      : "border-border-soft bg-canvas text-ink hover:bg-subtle"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Tracking & Cycle Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Tracking preferences</CardTitle>
          <CardDescription>
            Turn off any tracker you prefer not to see on your Dashboard or Daily Log.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="divide-y divide-border-soft rounded-2xl border border-border-soft bg-canvas">
            {TRACKER_MODULES.map((mod) => (
              <div
                key={mod.key}
                className="flex items-center justify-between gap-4 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{mod.label}</p>
                  <p className="text-xs text-muted">{mod.description}</p>
                </div>
                <Switch
                  aria-label={`Toggle ${mod.label}`}
                  checked={settings.enabledTrackers[mod.key]}
                  onCheckedChange={(checked) =>
                    saveSettings({
                      enabledTrackers: {
                        ...settings.enabledTrackers,
                        [mod.key]: checked,
                      },
                    })
                  }
                />
              </div>
            ))}

            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-ink">
                  Show cycle estimate ranges
                </p>
                <p className="text-xs text-muted">
                  Only shown when 3+ completed cycles exist; hide anytime if you prefer
                  history only.
                </p>
              </div>
              <Switch
                aria-label="Show cycle estimate ranges"
                checked={settings.showCyclePredictions}
                onCheckedChange={(checked) =>
                  saveSettings({ showCyclePredictions: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-ink">
                  In-app daily check-in reminder
                </p>
                <p className="text-xs text-muted">
                  Shown calmly on your Dashboard. Reminders do not depend on browser push
                  notifications, which vary by iOS/browser version.
                </p>
              </div>
              <Switch
                aria-label="In-app daily check-in reminder"
                checked={settings.reminders.dailyCheckInReminder}
                onCheckedChange={(checked) =>
                  saveSettings({
                    reminders: {
                      ...settings.reminders,
                      dailyCheckInReminder: checked,
                    },
                  })
                }
              />
            </div>
          </div>

          <div className="sm:w-56">
            <FieldLabel htmlFor="water-unit">Hydration unit (display only)</FieldLabel>
            <Select
              id="water-unit"
              value={settings.waterUnit}
              onChange={(e) =>
                saveSettings({ waterUnit: e.target.value as "glasses" | "ml" })
              }
            >
              <option value="glasses">Glasses</option>
              <option value="ml">Millilitres (ml)</option>
            </Select>
          </div>
        </CardContent>
      </Card>
        </div>

        <div className="space-y-6">
          {/* Export, Backup & Restore */}
          <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-lavender-strong" />
            Export, backup &amp; restore
          </CardTitle>
          <CardDescription>
            Keep a personal copy of your logs. Restoring validates the file before making
            any changes.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {storage ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-soft bg-canvas px-3.5 py-2.5 text-xs">
              <div className="space-y-0.5">
                <p className="font-medium text-ink">
                  Local storage status:{" "}
                  {storage.persisted === true
                    ? "Persistent"
                    : storage.persisted === false
                      ? "Standard browser storage"
                      : "Local IndexedDB"}
                </p>
                {storage.usageBytes !== null ? (
                  <p className="text-muted">
                    Using {formatBytes(storage.usageBytes)}
                    {storage.quotaBytes ? ` of ${formatBytes(storage.quotaBytes)}` : ""}
                  </p>
                ) : null}
              </div>
              {storage.persisted === false ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    await requestPersistentStorage();
                    getStorageStatus().then(setStorage);
                  }}
                >
                  Request durable storage
                </Button>
              ) : null}
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border-soft bg-canvas px-3.5 py-3">
            <div>
              <p className="text-sm font-medium text-ink">
                Include document attachments in backup
              </p>
              <p className="text-xs text-muted">
                {data.attachmentCount} local attachment
                {data.attachmentCount === 1 ? "" : "s"} stored. Including files makes the
                JSON backup larger.
              </p>
            </div>
            <Switch
              aria-label="Include document attachments in backup"
              checked={includeAttachments}
              onCheckedChange={setIncludeAttachments}
            />
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button disabled={exporting} onClick={handleExportBackup}>
              <Download className="h-4 w-4" />
              {exporting ? "Exporting..." : "Export JSON backup"}
            </Button>

            <label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-subtle">
              <Upload className="h-4 w-4" />
              Restore from backup
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={handleSelectRestoreFile}
              />
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Install on iPhone & Android Guidance (collapsed when already installed) */}
      {!standalone ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-lavender-strong" />
              Install {BRAND.name} on your phone
            </CardTitle>
            <CardDescription>
              Install directly from your browser—no App Store required.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {installEvent ? (
              <Button
                onClick={async () => {
                  await installEvent.prompt();
                  setInstallEvent(null);
                }}
              >
                Install app now
              </Button>
            ) : null}

            <details open={ios} className="rounded-xl border border-border-soft bg-canvas p-3.5 text-xs">
              <summary className="cursor-pointer font-semibold text-ink">
                iPhone (Safari){ios ? " · Your device" : ""} — step-by-step
              </summary>
              <ol className="mt-2 list-decimal space-y-1 pl-4 text-muted">
                <li>Open this HTTPS website in Safari on your iPhone.</li>
                <li>Tap the Share button at the bottom of Safari.</li>
                <li>Choose &ldquo;Add to Home Screen&rdquo;.</li>
                <li>Confirm the name and tap Add.</li>
                <li>Launch {BRAND.name} from your Home Screen icon.</li>
              </ol>
            </details>

            <details className="rounded-xl border border-border-soft bg-canvas p-3.5 text-xs">
              <summary className="cursor-pointer font-semibold text-ink">
                Android (Chrome / Edge) — step-by-step
              </summary>
              <ol className="mt-2 list-decimal space-y-1 pl-4 text-muted">
                <li>Open this HTTPS website in Chrome.</li>
                <li>Tap the browser menu (&vellip;) or the install banner.</li>
                <li>Select &ldquo;Install app&rdquo; or &ldquo;Add to Home screen&rdquo;.</li>
                <li>Launch from your app drawer for full offline access.</li>
              </ol>
            </details>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-2.5 text-sm font-medium text-ink">
              <Smartphone className="h-4 w-4 text-lavender-strong" />
              <span>Installed on your Home Screen</span>
            </div>
            <Badge variant="sage">Offline ready</Badge>
          </CardContent>
        </Card>
      )}

      {/* Privacy & Security Disclosure */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-lavender-strong" />
            Privacy &amp; medical boundaries
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs leading-relaxed text-muted">
          <p>{CLINICAL_COPY.privacyNoticeShort}</p>
          <p>{CLINICAL_COPY.positioning}</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Zero advertising trackers, analytics pixels, or external AI transmission.</li>
            <li>
              The service worker caches only the public app shell and static assets—never
              your private health records.
            </li>
            <li>
              Backup files are plain JSON unless encrypted separately by your device or
              password manager; store exported files carefully.
            </li>
          </ul>
        </CardContent>
      </Card>

      {/* Clinical References (Page 20 — progressive disclosure) */}
      <Card id="clinical-references">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-lavender-strong" />
            Clinical references ({CLINICAL_REFERENCES.length})
          </CardTitle>
          <CardDescription>
            Sources behind our lifestyle notes and escalation prompts. Guidelines evolve;
            always consult local clinical advice.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <details className="text-xs">
            <summary className="cursor-pointer font-semibold text-lavender-strong">
              View all {CLINICAL_REFERENCES.length} clinical sources &amp; review dates
            </summary>
            <div className="mt-3 space-y-3">
              {CLINICAL_REFERENCES.map((ref) => (
                <div
                  key={ref.id}
                  className="rounded-xl border border-border-soft bg-canvas p-3.5 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-ink">
                      [{ref.citationNumber}] {ref.title}
                    </p>
                    <span className="text-[11px] text-muted">
                      Reviewed: {ref.reviewedDate}
                    </span>
                  </div>
                  <p className="text-muted">{ref.summary}</p>
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-lavender-strong underline"
                  >
                    {ref.organization}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))}
            </div>
          </details>
        </CardContent>
      </Card>

      {/* Permanent Deletion */}
      <Card className="border-urgent-border/70">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-urgent-text">
            <Trash2 className="h-4 w-4" />
            Permanently delete all local data
          </CardTitle>
          <CardDescription>
            Erases every cycle, symptom, lifestyle log, health record, attachment, and
            setting from this browser permanently.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="destructive"
            onClick={() => {
              setDeleteConfirmText("");
              setDeleteOpen(true);
            }}
          >
            Delete all local data
          </Button>
        </CardContent>
      </Card>
        </div>
      </div>

      {/* Restore Preview Modal */}
      <Dialog
        open={Boolean(pendingRestore)}
        onOpenChange={(open) => {
          if (!open) setPendingRestore(null);
        }}
      >
        <DialogContent
          title="Preview backup before restoring"
          description="Restoring replaces all current local data on this device safely in one step."
        >
          {pendingRestore ? (
            <div className="space-y-4 text-sm">
              <div className="rounded-xl border border-border-soft bg-canvas p-3.5 text-xs space-y-1">
                <p>
                  <strong>App:</strong> {pendingRestore.app} (schema v
                  {pendingRestore.schemaVersion})
                </p>
                <p>
                  <strong>Exported:</strong> {pendingRestore.exportedAt.slice(0, 10)}
                </p>
                <p>
                  <strong>Attachments included:</strong>{" "}
                  {pendingRestore.includesAttachments ? "Yes" : "No"}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {Object.entries(pendingRestore.counts).map(([key, count]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between rounded-lg bg-subtle px-3 py-1.5"
                  >
                    <span className="text-muted">
                      {BACKUP_COUNT_LABELS[key] ?? key}
                    </span>
                    <strong className="tabular-nums text-ink">{count}</strong>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setPendingRestore(null)}>
                  Cancel
                </Button>
                <Button disabled={restoring} onClick={handleConfirmRestore}>
                  {restoring ? "Restoring..." : "Replace local data"}
                </Button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Permanent Delete Confirmation Modal */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent
          title="Permanently delete all local records?"
          description="This cannot be undone. Consider exporting a JSON backup first."
        >
          <div className="space-y-4 text-sm">
            <div className="flex items-start gap-2.5 rounded-xl bg-urgent-bg p-3 text-xs text-urgent-text">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                All periods, symptoms, meals, activity, sleep, labs, attachments, and
                questions on this device will be permanently removed.
              </span>
            </div>
            <div>
              <FieldLabel htmlFor="delete-confirm">
                Type <strong>DELETE</strong> to confirm
              </FieldLabel>
              <Input
                id="delete-confirm"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="DELETE"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={exporting}
                onClick={handleExportBackup}
              >
                <Download className="h-4 w-4" />
                {exporting ? "Exporting..." : "Export backup first"}
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setDeleteOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  disabled={deleteConfirmText !== "DELETE" || deleting}
                  onClick={handlePermanentDelete}
                >
                  {deleting ? "Deleting..." : "Permanently delete everything"}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
