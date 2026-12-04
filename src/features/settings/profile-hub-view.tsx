"use client";

import { useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  BookOpen,
  ChevronRight,
  FileHeart,
  FileText,
  Lock,
  Pencil,
  Settings as SettingsIcon,
  User,
} from "lucide-react";
import { formatDisplayDate } from "@/lib/calculations/dates";
import { saveProfile } from "@/lib/db/repositories";
import { DEFAULT_PROFILE_ID, db } from "@/lib/db/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldLabel, Input, Select } from "@/components/ui/input";
import { ErrorBanner, LoadingState, SuccessBanner } from "@/components/ui/states";
import type { DiagnosisStatus } from "@/types/domain";

export function ProfileHubView() {
  const [editOpen, setEditOpen] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [diagnosisStatus, setDiagnosisStatus] = useState<DiagnosisStatus>("diagnosed");
  const [diagnosisDate, setDiagnosisDate] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const data = useLiveQuery(async () => {
    const [
      profile,
      periodsCount,
      symptomsCount,
      recordsCount,
      medsCount,
      apptsCount,
      questionsCount,
    ] = await Promise.all([
      db.profile.get(DEFAULT_PROFILE_ID),
      db.periods.count(),
      db.symptomEntries.count(),
      db.healthRecords.count(),
      db.medications.count(),
      db.appointments.count(),
      db.clinicianQuestions.count(),
    ]);
    return {
      profile,
      periodsCount,
      symptomsCount,
      recordsCount,
      medsCount,
      apptsCount,
      questionsCount,
    };
  }, []);

  if (!data || !data.profile) {
    return <LoadingState label="Loading your profile..." />;
  }

  const { profile } = data;

  function openEdit() {
    setDisplayName(profile?.displayName ?? "");
    setDateOfBirth(profile?.dateOfBirth ?? "");
    setDiagnosisStatus(profile?.diagnosisStatus ?? "diagnosed");
    setDiagnosisDate(profile?.diagnosisDate ?? "");
    setModalError(null);
    setEditOpen(true);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    try {
      await saveProfile({
        displayName: displayName.trim() || undefined,
        dateOfBirth: dateOfBirth || undefined,
        diagnosisStatus,
        diagnosisDate: diagnosisDate || undefined,
      });
      setEditOpen(false);
      setFeedback("Profile updated.");
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not update profile.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
          Profile &amp; records
        </h1>
        <p className="mt-1 text-sm text-muted">
          Manage your optional personal profile, medical records, privacy, and backups.
        </p>
      </div>

      {feedback ? <SuccessBanner message={feedback} /> : null}
      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      {/* Profile Summary Card */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lavender-soft text-lavender-strong">
              <User className="h-6 w-6" />
            </div>
            <div>
              <p className="text-base font-bold text-ink">
                {profile.displayName || "Private local profile"}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <Badge variant="lavender" className="capitalize">
                  {profile.diagnosisStatus.replaceAll("_", " ")}
                </Badge>
                {profile.diagnosisDate ? (
                  <span className="text-xs text-muted">
                    Since {formatDisplayDate(profile.diagnosisDate)}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
          <Button size="sm" variant="outline" onClick={openEdit}>
            <Pencil className="h-3.5 w-3.5" />
            Edit profile
          </Button>
        </CardContent>
      </Card>

      {/* Primary Destinations */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-4">
        <Link
          href="/profile/records"
          className="flex flex-col justify-between gap-4 rounded-2xl border border-border-soft bg-surface p-5 transition-colors duration-150 hover:border-lavender/70 hover:bg-subtle/40"
        >
          <div className="flex items-start justify-between">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-soft text-rose-strong">
              <FileHeart className="h-5 w-5" />
            </span>
            <ChevronRight className="h-5 w-5 text-muted shrink-0" />
          </div>
          <div>
            <p className="text-base font-semibold text-ink">Health records</p>
            <p className="mt-1 text-xs text-muted">
              {data.recordsCount} labs/ultrasounds · {data.medsCount} medications ·{" "}
              {data.apptsCount} appointments · {data.questionsCount} questions
            </p>
          </div>
        </Link>

        <Link
          href="/insights/report"
          className="flex flex-col justify-between gap-4 rounded-2xl border border-border-soft bg-surface p-5 transition-colors duration-150 hover:border-lavender/70 hover:bg-subtle/40"
        >
          <div className="flex items-start justify-between">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-lavender-soft text-lavender-strong">
              <FileText className="h-5 w-5" />
            </span>
            <ChevronRight className="h-5 w-5 text-muted shrink-0" />
          </div>
          <div>
            <p className="text-base font-semibold text-ink">Doctor visit PDF report</p>
            <p className="mt-1 text-xs text-muted">
              Preview and export a date-range clinical summary offline
            </p>
          </div>
        </Link>

        <Link
          href="/learn"
          className="flex flex-col justify-between gap-4 rounded-2xl border border-border-soft bg-surface p-5 transition-colors duration-150 hover:border-lavender/70 hover:bg-subtle/40"
        >
          <div className="flex items-start justify-between">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-subtle text-ink">
              <BookOpen className="h-5 w-5" />
            </span>
            <ChevronRight className="h-5 w-5 text-muted shrink-0" />
          </div>
          <div>
            <p className="text-base font-semibold text-ink">Learn &amp; PCOS guides</p>
            <p className="mt-1 text-xs text-muted">
              Trusted diet guides, lifestyle articles, videos &amp; saved bookmarks
            </p>
          </div>
        </Link>

        <Link
          href="/profile/settings"
          className="flex flex-col justify-between gap-4 rounded-2xl border border-border-soft bg-surface p-5 transition-colors duration-150 hover:border-lavender/70 hover:bg-subtle/40"
        >
          <div className="flex items-start justify-between">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage-soft text-sage-strong">
              <SettingsIcon className="h-5 w-5" />
            </span>
            <ChevronRight className="h-5 w-5 text-muted shrink-0" />
          </div>
          <div>
            <p className="text-base font-semibold text-ink">
              Settings, privacy &amp; backup
            </p>
            <p className="mt-1 text-xs text-muted">
              Theme, tracking modules, JSON backup/restore, install guide &amp; delete data
            </p>
          </div>
        </Link>
      </div>

      {/* Local storage summary */}
      <Card className="bg-canvas">
        <CardContent className="flex items-start gap-3 p-4 text-xs text-muted">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-lavender-strong" />
          <div>
            <p className="font-semibold text-ink">Stored locally on this device</p>
            <p className="mt-0.5">
              You currently have {data.periodsCount} recorded period(s) and{" "}
              {data.symptomsCount} symptom log(s) saved in local browser storage. Export a
              backup periodically in Settings.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Edit Profile Modal */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent
          title="Edit personal profile"
          description="Every field here is optional and stays only on your device."
        >
          <form onSubmit={handleSaveProfile} className="space-y-4">
            {modalError ? (
              <ErrorBanner message={modalError} onDismiss={() => setModalError(null)} />
            ) : null}
            <div>
              <FieldLabel htmlFor="prof-name">Display name (optional)</FieldLabel>
              <Input
                id="prof-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={80}
              />
            </div>
            <div>
              <FieldLabel htmlFor="prof-dob">Date of birth (optional)</FieldLabel>
              <Input
                id="prof-dob"
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="prof-diag">PCOS status (optional)</FieldLabel>
              <Select
                id="prof-diag"
                value={diagnosisStatus}
                onChange={(e) => setDiagnosisStatus(e.target.value as DiagnosisStatus)}
              >
                <option value="diagnosed">Diagnosed with PCOS</option>
                <option value="investigating">Investigating symptoms</option>
                <option value="learning">Learning about PCOS</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="prof-diag-date">Diagnosis date (optional)</FieldLabel>
              <Input
                id="prof-diag-date"
                type="date"
                value={diagnosisDate}
                onChange={(e) => setDiagnosisDate(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save profile</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
