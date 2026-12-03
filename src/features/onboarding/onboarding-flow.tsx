"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { BrandLogo } from "@/components/brand/brand-logo";
import { CLINICAL_COPY } from "@/constants/clinical-copy";
import { TRACKER_MODULES } from "@/constants/tracking-options";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldLabel, Input, Select } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ErrorBanner } from "@/components/ui/states";
import { saveProfile, saveSettings } from "@/lib/db/repositories";
import { requestPersistentStorage } from "@/lib/db/schema";
import type { DiagnosisStatus, EnabledTrackers, Profile, Settings } from "@/types/domain";

export function OnboardingFlow({
  profile,
  settings,
}: {
  profile: Profile;
  settings: Settings;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [displayName, setDisplayName] = useState(profile.displayName ?? "");
  const [diagnosisStatus, setDiagnosisStatus] = useState<DiagnosisStatus>(
    profile.diagnosisStatus
  );
  const [enabledTrackers, setEnabledTrackers] = useState<EnabledTrackers>(
    settings.enabledTrackers
  );
  const [showCyclePredictions, setShowCyclePredictions] = useState(
    settings.showCyclePredictions
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleComplete() {
    setSaving(true);
    setError(null);
    try {
      await saveSettings({
        enabledTrackers,
        showCyclePredictions,
        privacyAcknowledgedAt: new Date().toISOString(),
      });
      await saveProfile({
        displayName: displayName.trim() || undefined,
        diagnosisStatus,
        onboardingCompleted: true,
      });
      // Request durable local storage silently where supported
      await requestPersistentStorage();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save your preferences."
      );
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BrandLogo size={40} />
          <div>
            <p className="text-base font-bold tracking-[-0.02em] text-ink">{BRAND.name}</p>
            <p className="text-xs text-muted">{BRAND.subtitle}</p>
          </div>
        </div>
        <span className="text-xs font-medium text-muted">Step {step} of 3</span>
      </div>

      {/* Step progress bar (accessible) */}
      <div
        className="mb-6 flex gap-2"
        role="progressbar"
        aria-label="Onboarding progress"
        aria-valuenow={step}
        aria-valuemin={1}
        aria-valuemax={3}
      >
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              idx <= step ? "bg-lavender-strong" : "bg-border-soft"
            }`}
          />
        ))}
      </div>

      {error ? (
        <div className="mb-4">
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        </div>
      ) : null}

      <Card>
        <CardContent className="p-6">
          {step === 1 ? (
            <div className="space-y-5">
              <div className="space-y-2">
                <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">
                  A calm space to understand your patterns
                </h1>
                <p className="max-w-[60ch] text-sm leading-relaxed text-muted">
                  Track menstrual cycles, symptoms, daily habits, and clinical records
                  at your own pace—then turn them into clear summaries for your
                  healthcare appointments.
                </p>
              </div>

              <div className="space-y-3 rounded-xl bg-subtle/80 p-4 text-sm">
                <p className="font-semibold text-ink">What this app does &amp; does not do</p>
                <ul className="space-y-2 text-muted">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sage-strong" />
                    <span>
                      Records cycles, symptoms, habits, lab values, and doctor questions
                      with no streaks, calorie rules, or body scoring.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-lavender-strong" />
                    <span>{CLINICAL_COPY.positioning}</span>
                  </li>
                </ul>
              </div>

              <Button className="w-full" size="lg" onClick={() => setStep(2)}>
                Continue
              </Button>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-5">
              <div className="space-y-2">
                <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">
                  Your records stay on your device
                </h1>
                <p className="max-w-[60ch] text-sm leading-relaxed text-muted">
                  {CLINICAL_COPY.privacyNoticeShort}
                </p>
              </div>

              <div className="space-y-2.5 rounded-xl bg-subtle/70 p-4 text-sm text-ink">
                <p className="font-semibold">You remain in control:</p>
                <ul className="list-disc space-y-1.5 pl-5 text-muted">
                  <li>Works offline after your first visit and saves directly on this device.</li>
                  <li>Export a full backup file or a clinician-ready PDF anytime.</li>
                  <li>Restore from backup or permanently delete all local data in Settings.</li>
                  <li>
                    On iPhone Safari, use <strong>Share &rarr; Add to Home Screen</strong>{" "}
                    for the most reliable offline persistence.
                  </li>
                </ul>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button className="flex-1" onClick={() => setStep(3)}>
                  I understand
                </Button>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">
                  Choose what you want to track
                </h1>
                <p className="text-sm text-muted">
                  Every field is optional and can be changed anytime in Settings.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <FieldLabel htmlFor="onboard-name">
                    What should we call you? (optional)
                  </FieldLabel>
                  <Input
                    id="onboard-name"
                    placeholder="e.g. Maya"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={80}
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="onboard-status">
                    Where are you in your PCOS journey? (optional)
                  </FieldLabel>
                  <Select
                    id="onboard-status"
                    value={diagnosisStatus}
                    onChange={(e) =>
                      setDiagnosisStatus(e.target.value as DiagnosisStatus)
                    }
                  >
                    <option value="diagnosed">Diagnosed with PCOS</option>
                    <option value="investigating">
                      Investigating symptoms with a clinician
                    </option>
                    <option value="learning">Learning about PCOS and my cycle</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </Select>
                </div>

                <div className="space-y-2.5 pt-1">
                  <p className="text-sm font-medium text-ink">Daily tracking modules</p>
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
                          aria-label={`Enable ${mod.label}`}
                          checked={enabledTrackers[mod.key]}
                          onCheckedChange={(checked) =>
                            setEnabledTrackers((prev) => ({
                              ...prev,
                              [mod.key]: checked,
                            }))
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
                          Only displayed when enough history exists; never predicts ovulation.
                        </p>
                      </div>
                      <Switch
                        aria-label="Show cycle estimate ranges"
                        checked={showCyclePredictions}
                        onCheckedChange={setShowCyclePredictions}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Button variant="outline" className="flex-1" onClick={() => setStep(2)}>
                  Back
                </Button>
                <Button
                  className="flex-1"
                  disabled={saving}
                  onClick={handleComplete}
                >
                  {saving ? "Saving..." : "Start tracking"}
                </Button>
              </div>
              <div className="text-center">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleComplete}
                  className="min-h-10 px-2 text-xs font-medium text-muted underline hover:text-ink cursor-pointer"
                >
                  Skip optional setup and open app
                </button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
