"use client";

import { useState, type FormEvent } from "react";
import { Lock, Stethoscope } from "lucide-react";
import { BRAND } from "@/config/brand";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldLabel, Input } from "@/components/ui/input";
import { ErrorBanner } from "@/components/ui/states";
import { saveProfile, saveSettings } from "@/lib/db/repositories";
import { requestPersistentStorage } from "@/lib/db/schema";
import type { Profile, Settings } from "@/types/domain";

export function OnboardingFlow({
  profile,
}: {
  profile: Profile;
  settings?: Settings;
}) {
  const [displayName, setDisplayName] = useState(profile.displayName ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleComplete(e?: FormEvent) {
    e?.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      await saveSettings({
        privacyAcknowledgedAt: new Date().toISOString(),
      });
      await saveProfile({
        displayName: displayName.trim() || undefined,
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
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-6 flex items-center gap-3">
        <BrandLogo size={42} />
        <div>
          <p className="text-lg font-bold tracking-[-0.02em] text-ink">
            {BRAND.name}
          </p>
          <p className="text-xs text-muted">{BRAND.subtitle}</p>
        </div>
      </div>

      {error ? (
        <div className="mb-4">
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        </div>
      ) : null}

      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleComplete} className="space-y-5">
            <div className="space-y-1.5">
              <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink">
                A calm space to understand your patterns
              </h1>
              <p className="text-sm leading-relaxed text-muted">
                Track cycles, symptoms, daily habits, and lab notes at your own
                pace—with zero streaks or scoring.
              </p>
            </div>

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
                autoComplete="given-name"
              />
            </div>

            <div className="space-y-2.5 rounded-xl bg-subtle/80 p-3.5 text-xs leading-relaxed text-muted">
              <p className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lavender-strong" />
                <span>
                  <strong className="font-semibold text-ink">
                    Private on this device.
                  </strong>{" "}
                  Saved locally in your browser with no accounts, cloud sync, or
                  tracking.
                </span>
              </p>
              <p className="flex items-start gap-2.5">
                <Stethoscope className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage-strong" />
                <span>
                  <strong className="font-semibold text-ink">
                    Personal companion, not medical advice.
                  </strong>{" "}
                  Helps you spot patterns and prepare summaries for your
                  clinician.
                </span>
              </p>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={saving}>
              {saving ? "Opening…" : `Start using ${BRAND.name}`}
            </Button>

            <p className="text-center text-xs text-muted">
              Customize tracking modules and backups anytime in Settings.
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
