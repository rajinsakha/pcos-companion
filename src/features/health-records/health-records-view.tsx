"use client";

import { useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  Download,
  HelpCircle,
  Paperclip,
  Pencil,
  Pill,
  Plus,
  ShieldCheck,
  TestTube2,
  Trash2,
} from "lucide-react";
import { CLINICAL_COPY } from "@/constants/clinical-copy";
import { formatDisplayDate, getTodayIsoDate } from "@/lib/calculations/dates";
import {
  deleteAppointment,
  deleteAttachment,
  deleteClinicianQuestion,
  deleteHealthRecord,
  deleteMedication,
  saveAppointment,
  saveAttachment,
  saveClinicianQuestion,
  saveHealthRecord,
  saveMedication,
  saveProfile,
} from "@/lib/db/repositories";
import { DEFAULT_PROFILE_ID, db } from "@/lib/db/schema";
import { formatBytes, cn } from "@/lib/utils";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  SuccessBanner,
} from "@/components/ui/states";
import type {
  AppointmentEntry,
  AttachmentRecord,
  DiagnosisStatus,
  HealthRecord,
  HealthRecordType,
  MedicationEntry,
} from "@/types/domain";

type SectionTab = "labs" | "medications" | "appointments" | "questions";

export function HealthRecordsView() {
  const today = getTodayIsoDate();
  const [activeTab, setActiveTab] = useState<SectionTab>("labs");
  const [searchQuery, setSearchQuery] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    description: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Diagnosis modal
  const [diagModalOpen, setDiagModalOpen] = useState(false);
  const [diagStatus, setDiagStatus] = useState<DiagnosisStatus>("diagnosed");
  const [diagDate, setDiagDate] = useState("");
  const [diagNotes, setDiagNotes] = useState("");

  // Lab / Ultrasound modal
  const [recModalOpen, setRecModalOpen] = useState(false);
  const [editingRec, setEditingRec] = useState<HealthRecord | null>(null);
  const [recType, setRecType] = useState<HealthRecordType>("blood_test");
  const [recDate, setRecDate] = useState(today);
  const [recTitle, setRecTitle] = useState("");
  const [recValue, setRecValue] = useState("");
  const [recUnit, setRecUnit] = useState("");
  const [recRefRange, setRecRefRange] = useState("");
  const [recSource, setRecSource] = useState("");
  const [recNotes, setRecNotes] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);

  // Medication modal
  const [medModalOpen, setMedModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<MedicationEntry | null>(null);
  const [medName, setMedName] = useState("");
  const [medDosage, setMedDosage] = useState("");
  const [medFreq, setMedFreq] = useState("");
  const [medPrescriber, setMedPrescriber] = useState("");
  const [medStart, setMedStart] = useState("");
  const [medEnd, setMedEnd] = useState("");
  const [medActive, setMedActive] = useState(true);
  const [medNotes, setMedNotes] = useState("");

  // Appointment modal
  const [apptModalOpen, setApptModalOpen] = useState(false);
  const [editingAppt, setEditingAppt] = useState<AppointmentEntry | null>(null);
  const [apptDate, setApptDate] = useState(today);
  const [apptClinician, setApptClinician] = useState("");
  const [apptSpecialty, setApptSpecialty] = useState("");
  const [apptClinic, setApptClinic] = useState("");
  const [apptRecs, setApptRecs] = useState("");
  const [apptNotes, setApptNotes] = useState("");
  const [apptFollowUp, setApptFollowUp] = useState("");

  // Quick clinician question input
  const [newQuestion, setNewQuestion] = useState("");

  const data = useLiveQuery(async () => {
    const [profile, records, attachments, medications, appointments, questions] =
      await Promise.all([
        db.profile.get(DEFAULT_PROFILE_ID),
        db.healthRecords.orderBy("date").reverse().toArray(),
        db.attachments.toArray(),
        db.medications.toArray(),
        db.appointments.orderBy("date").reverse().toArray(),
        db.clinicianQuestions.toArray(),
      ]);
    return { profile, records, attachments, medications, appointments, questions };
  }, []);

  if (!data) {
    return <LoadingState label="Loading your health records..." />;
  }

  const attachmentsByRecord = new Map<string, AttachmentRecord[]>();
  for (const att of data.attachments) {
    const list = attachmentsByRecord.get(att.recordId) ?? [];
    list.push(att);
    attachmentsByRecord.set(att.recordId, list);
  }

  function downloadAttachment(att: AttachmentRecord) {
    const url = URL.createObjectURL(att.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = att.filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function openNewRecordModal(type: HealthRecordType) {
    setEditingRec(null);
    setRecType(type);
    setRecDate(today);
    setRecTitle("");
    setRecValue("");
    setRecUnit("");
    setRecRefRange("");
    setRecSource("");
    setRecNotes("");
    setPendingFile(null);
    setModalError(null);
    setRecModalOpen(true);
  }

  function openEditRecordModal(rec: HealthRecord) {
    setEditingRec(rec);
    setRecType(rec.recordType);
    setRecDate(rec.date);
    setRecTitle(rec.title);
    setRecValue(rec.value ?? "");
    setRecUnit(rec.unit ?? "");
    setRecRefRange(rec.referenceRange ?? "");
    setRecSource(rec.source ?? "");
    setRecNotes(rec.notes ?? "");
    setPendingFile(null);
    setModalError(null);
    setRecModalOpen(true);
  }

  async function handleSaveRecord(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    try {
      const saved = await saveHealthRecord(
        {
          recordType: recType,
          date: recDate,
          title: recTitle.trim(),
          value: recValue.trim() || undefined,
          unit: recUnit.trim() || undefined,
          referenceRange: recRefRange.trim() || undefined,
          source: recSource.trim() || undefined,
          notes: recNotes.trim() || undefined,
        },
        editingRec?.id
      );
      if (pendingFile) {
        await saveAttachment(saved.id, pendingFile);
      }
      setRecModalOpen(false);
      setFeedback("Health record saved.");
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not save record.");
    }
  }

  function openMedModal(med?: MedicationEntry) {
    setEditingMed(med ?? null);
    setMedName(med?.name ?? "");
    setMedDosage(med?.dosage ?? "");
    setMedFreq(med?.frequency ?? "");
    setMedPrescriber(med?.prescribedBy ?? "");
    setMedStart(med?.startDate ?? "");
    setMedEnd(med?.endDate ?? "");
    setMedActive(med?.isActive ?? true);
    setMedNotes(med?.notes ?? "");
    setModalError(null);
    setMedModalOpen(true);
  }

  async function handleSaveMed(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    try {
      await saveMedication(
        {
          name: medName.trim(),
          dosage: medDosage.trim() || undefined,
          frequency: medFreq.trim() || undefined,
          prescribedBy: medPrescriber.trim() || undefined,
          startDate: medStart || undefined,
          endDate: medEnd || undefined,
          isActive: medActive,
          notes: medNotes.trim() || undefined,
        },
        editingMed?.id
      );
      setMedModalOpen(false);
      setFeedback("Medication record saved.");
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not save medication.");
    }
  }

  function openApptModal(appt?: AppointmentEntry) {
    setEditingAppt(appt ?? null);
    setApptDate(appt?.date ?? today);
    setApptClinician(appt?.clinicianName ?? "");
    setApptSpecialty(appt?.specialty ?? "");
    setApptClinic(appt?.clinic ?? "");
    setApptRecs(appt?.clinicalRecommendations ?? "");
    setApptNotes(appt?.notes ?? "");
    setApptFollowUp(appt?.followUpDate ?? "");
    setModalError(null);
    setApptModalOpen(true);
  }

  async function handleSaveAppt(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    try {
      await saveAppointment(
        {
          date: apptDate,
          clinicianName: apptClinician.trim(),
          specialty: apptSpecialty.trim() || undefined,
          clinic: apptClinic.trim() || undefined,
          clinicalRecommendations: apptRecs.trim() || undefined,
          notes: apptNotes.trim() || undefined,
          followUpDate: apptFollowUp || undefined,
        },
        editingAppt?.id
      );
      setApptModalOpen(false);
      setFeedback("Appointment saved.");
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not save appointment.");
    }
  }

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    setError(null);
    try {
      await saveClinicianQuestion({
        question: newQuestion.trim(),
        isAnswered: false,
      });
      setNewQuestion("");
      setFeedback("Question added to your clinician prep list.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add question.");
    }
  }

  const q = searchQuery.trim().toLowerCase();
  const filteredRecords = q
    ? data.records.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          (r.source?.toLowerCase().includes(q) ?? false) ||
          (r.notes?.toLowerCase().includes(q) ?? false) ||
          r.date.includes(q)
      )
    : data.records;
  const filteredMedications = q
    ? data.medications.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          (m.prescribedBy?.toLowerCase().includes(q) ?? false) ||
          (m.notes?.toLowerCase().includes(q) ?? false)
      )
    : data.medications;
  const filteredAppointments = q
    ? data.appointments.filter(
        (a) =>
          a.clinicianName.toLowerCase().includes(q) ||
          (a.specialty?.toLowerCase().includes(q) ?? false) ||
          (a.clinic?.toLowerCase().includes(q) ?? false) ||
          (a.notes?.toLowerCase().includes(q) ?? false)
      )
    : data.appointments;

  const tabs: { key: SectionTab; label: string; count: number }[] = [
    { key: "labs", label: "Labs & Ultrasound", count: data.records.length },
    { key: "medications", label: "Medications", count: data.medications.length },
    { key: "appointments", label: "Appointments", count: data.appointments.length },
    { key: "questions", label: "Questions", count: data.questions.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/profile"
            className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-lavender-strong hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Profile
          </Link>
          <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">Health records</h1>
          <p className="mt-1 text-sm text-muted">
            Keep lab results, ultrasound notes, clinician-prescribed medications, and
            appointment questions organized in one local place.
          </p>
        </div>
        <Button asChild size="sm" variant="secondary">
          <Link href="/insights/report">Doctor visit PDF</Link>
        </Button>
      </div>

      {feedback ? <SuccessBanner message={feedback} /> : null}
      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      {/* Diagnosis summary card */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-ink">Diagnosis context</p>
              <Badge variant="lavender" className="capitalize">
                {(data.profile?.diagnosisStatus ?? "prefer_not_to_say").replaceAll("_", " ")}
              </Badge>
              {data.profile?.diagnosisDate ? (
                <span className="text-xs text-muted">
                  Since {formatDisplayDate(data.profile.diagnosisDate)}
                </span>
              ) : null}
            </div>
            {data.profile?.diagnosisNotes ? (
              <p className="text-xs text-muted">{data.profile.diagnosisNotes}</p>
            ) : null}
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setDiagStatus(data.profile?.diagnosisStatus ?? "diagnosed");
              setDiagDate(data.profile?.diagnosisDate ?? "");
              setDiagNotes(data.profile?.diagnosisNotes ?? "");
              setDiagModalOpen(true);
            }}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
        </CardContent>
      </Card>

      {/* Section Tabs (Radix Tabs) + Quick Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as SectionTab)}
        >
          <TabsList aria-label="Health records sections">
            {tabs.map((t) => (
              <TabsTrigger key={t.key} value={t.key}>
                {t.label} ({t.count})
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Input
          aria-label="Search health records"
          placeholder="Search labs, meds, or visits..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full sm:w-56 min-h-11 sm:min-h-9 py-1.5 text-xs"
        />
      </div>

      {/* LABS & ULTRASOUND */}
      {activeTab === "labs" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => openNewRecordModal("blood_test")}>
                <Plus className="h-4 w-4" />
                Add blood test
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => openNewRecordModal("ultrasound")}
              >
                <Plus className="h-4 w-4" />
                Add ultrasound / note
              </Button>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-border-soft bg-lavender-soft/60 p-3.5 text-xs text-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-lavender-strong" />
            <span>{CLINICAL_COPY.labIntegrityNotice}</span>
          </div>

          {filteredRecords.length === 0 ? (
            <EmptyState
              icon={<TestTube2 className="h-6 w-6" />}
              title={q ? "No matching records" : "No lab or ultrasound records yet"}
              description={
                q
                  ? "Try clearing your search filter to see all saved records."
                  : "Record exact lab values with units and reference intervals, or save ultrasound report notes and PDFs locally."
              }
              action={
                q ? (
                  <Button size="sm" variant="outline" onClick={() => setSearchQuery("")}>
                    Clear search
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => openNewRecordModal("blood_test")}>
                    <Plus className="h-4 w-4" />
                    Add first blood test
                  </Button>
                )
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredRecords.map((rec) => {
                const atts = attachmentsByRecord.get(rec.id) ?? [];
                return (
                  <Card key={rec.id}>
                    <CardContent className="space-y-2.5 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-ink">{rec.title}</p>
                            <Badge variant={rec.recordType === "blood_test" ? "lavender" : "sage"}>
                              {rec.recordType === "blood_test"
                                ? "Blood test"
                                : rec.recordType === "ultrasound"
                                  ? "Ultrasound"
                                  : "Clinical note"}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted">
                            {formatDisplayDate(rec.date)}
                            {rec.source ? ` · Source: ${rec.source}` : ""}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditRecordModal(rec)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={`Delete ${rec.title}`}
                            onClick={() =>
                              setConfirmDelete({
                                title: `Delete "${rec.title}"?`,
                                description:
                                  "This will also remove any attached files linked to this record.",
                                onConfirm: async () => {
                                  await deleteHealthRecord(rec.id);
                                  setFeedback("Health record deleted.");
                                },
                              })
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5 text-urgent-text" />
                          </Button>
                        </div>
                      </div>

                      {rec.value || rec.referenceRange ? (
                        <div className="flex flex-wrap gap-x-6 gap-y-1.5 rounded-xl bg-subtle/60 px-3.5 py-2.5 text-xs tabular-nums">
                          {rec.value ? (
                            <div>
                              <span className="text-muted">Recorded value: </span>
                              <span className="font-semibold text-ink">
                                {rec.value} {rec.unit ?? ""}
                              </span>
                            </div>
                          ) : null}
                          {rec.referenceRange ? (
                            <div>
                              <span className="text-muted">Reference range: </span>
                              <span className="font-medium text-ink">
                                {rec.referenceRange}
                              </span>
                            </div>
                          ) : null}
                        </div>
                      ) : null}

                      {rec.notes ? (
                        <p className="text-xs leading-relaxed text-ink/90">{rec.notes}</p>
                      ) : null}

                      {atts.length > 0 ? (
                        <div className="space-y-1.5 pt-1">
                          {atts.map((att) => (
                            <div
                              key={att.id}
                              className="flex items-center justify-between gap-2 rounded-xl border border-border-soft bg-subtle/60 px-3 py-2 text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Paperclip className="h-3.5 w-3.5 text-lavender-strong shrink-0" />
                                <span className="truncate font-medium text-ink">
                                  {att.filename}
                                </span>
                                <span className="text-muted shrink-0">
                                  ({formatBytes(att.sizeBytes)})
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  aria-label={`Download ${att.filename}`}
                                  onClick={() => downloadAttachment(att)}
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  aria-label={`Remove attachment ${att.filename}`}
                                  onClick={() =>
                                    setConfirmDelete({
                                      title: `Remove "${att.filename}"?`,
                                      description:
                                        "Delete this local attachment file from your device.",
                                      onConfirm: async () => {
                                        await deleteAttachment(att.id);
                                        setFeedback("Attachment removed.");
                                      },
                                    })
                                  }
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-urgent-text" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* MEDICATIONS */}
      {activeTab === "medications" ? (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <Button size="sm" onClick={() => openMedModal()}>
              <Plus className="h-4 w-4" />
              Add prescribed medication
            </Button>
          </div>

          <div className="rounded-2xl border border-review-border/70 bg-review-bg/60 p-3.5 text-xs text-review-text">
            {CLINICAL_COPY.medicationNotice}
          </div>

          {filteredMedications.length === 0 ? (
            <EmptyState
              icon={<Pill className="h-6 w-6" />}
              title={q ? "No matching medications" : "No medications recorded"}
              description={
                q
                  ? "Try clearing your search filter."
                  : "Keep a factual list of clinician-prescribed medications, dosages, and start dates for easy reference at appointments."
              }
              action={
                q ? (
                  <Button size="sm" variant="outline" onClick={() => setSearchQuery("")}>
                    Clear search
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => openMedModal()}>
                    <Plus className="h-4 w-4" />
                    Add medication
                  </Button>
                )
              }
            />
          ) : (
            <div className="space-y-2.5">
              {filteredMedications.map((med) => (
                <Card key={med.id}>
                  <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-ink">{med.name}</p>
                        <Badge variant={med.isActive ? "sage" : "muted"}>
                          {med.isActive ? "Current" : "Past"}
                        </Badge>
                        {med.dosage ? <Badge variant="lavender">{med.dosage}</Badge> : null}
                      </div>
                      <p className="text-xs text-muted">
                        {[
                          med.frequency,
                          med.prescribedBy ? `Prescribed by ${med.prescribedBy}` : null,
                          med.startDate ? `Started ${formatDisplayDate(med.startDate)}` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {med.notes ? <p className="text-xs text-ink/90">{med.notes}</p> : null}
                    </div>
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline" onClick={() => openMedModal(med)}>
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete ${med.name}`}
                        onClick={() =>
                          setConfirmDelete({
                            title: `Delete "${med.name}"?`,
                            description: "Remove this medication from your personal list.",
                            onConfirm: async () => {
                              await deleteMedication(med.id);
                              setFeedback("Medication deleted.");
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
        </div>
      ) : null}

      {/* APPOINTMENTS */}
      {activeTab === "appointments" ? (
        <div className="space-y-4">
          <Button size="sm" onClick={() => openApptModal()}>
            <Plus className="h-4 w-4" />
            Add appointment
          </Button>

          {filteredAppointments.length === 0 ? (
            <EmptyState
              icon={<Calendar className="h-6 w-6" />}
              title={q ? "No matching appointments" : "No appointments recorded yet"}
              description={
                q
                  ? "Try clearing your search filter."
                  : "Keep clinician names, visit notes, recommendations, and follow-up dates in one chronological log."
              }
              action={
                q ? (
                  <Button size="sm" variant="outline" onClick={() => setSearchQuery("")}>
                    Clear search
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => openApptModal()}>
                    <Plus className="h-4 w-4" />
                    Add appointment
                  </Button>
                )
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredAppointments.map((appt) => (
                <Card key={appt.id}>
                  <CardContent className="space-y-2 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {appt.clinicianName}
                          {appt.specialty ? ` · ${appt.specialty}` : ""}
                        </p>
                        <p className="text-xs text-muted">
                          {formatDisplayDate(appt.date)}
                          {appt.clinic ? ` · ${appt.clinic}` : ""}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openApptModal(appt)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete appointment with ${appt.clinicianName}`}
                          onClick={() =>
                            setConfirmDelete({
                              title: `Delete appointment with ${appt.clinicianName}?`,
                              description: `Remove visit notes from ${formatDisplayDate(appt.date)}.`,
                              onConfirm: async () => {
                                await deleteAppointment(appt.id);
                                setFeedback("Appointment deleted.");
                              },
                            })
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5 text-urgent-text" />
                        </Button>
                      </div>
                    </div>
                    {appt.clinicalRecommendations ? (
                      <div className="rounded-xl bg-canvas p-3 text-xs border border-border-soft">
                        <p className="font-semibold text-ink mb-0.5">
                          Clinical recommendations
                        </p>
                        <p className="text-muted whitespace-pre-wrap">
                          {appt.clinicalRecommendations}
                        </p>
                      </div>
                    ) : null}
                    {appt.notes ? <p className="text-xs text-ink/90">{appt.notes}</p> : null}
                    {appt.followUpDate ? (
                      <Badge variant="lavender">
                        Follow-up: {formatDisplayDate(appt.followUpDate)}
                      </Badge>
                    ) : null}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* QUESTIONS FOR CLINICIAN */}
      {activeTab === "questions" ? (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Questions for your next appointment</CardTitle>
              <CardDescription>
                Open questions are automatically available to include in your Doctor Visit PDF.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddQuestion} className="flex flex-col gap-2 sm:flex-row">
                <Input
                  aria-label="New question for clinician"
                  placeholder="e.g. Should we check iron/ferritin given recent heavy periods?"
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  maxLength={500}
                />
                <Button type="submit" className="shrink-0">
                  Add question
                </Button>
              </form>
            </CardContent>
          </Card>

          {data.questions.length === 0 ? (
            <EmptyState
              icon={<HelpCircle className="h-6 w-6" />}
              title="No questions listed yet"
              description="Jot down questions as they come up so you feel prepared at your next visit."
            />
          ) : (
            <div className="space-y-2">
              {data.questions.map((q) => (
                <Card key={q.id}>
                  <CardContent className="flex items-start justify-between gap-3 p-4">
                    <button
                      type="button"
                      aria-pressed={q.isAnswered}
                      onClick={() =>
                        saveClinicianQuestion(
                          {
                            question: q.question,
                            isAnswered: !q.isAnswered,
                            appointmentId: q.appointmentId,
                            answerNotes: q.answerNotes,
                          },
                          q.id
                        )
                      }
                      className="flex min-h-10 items-start gap-2.5 text-left cursor-pointer"
                    >
                      {q.isAnswered ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sage-strong" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-lavender-strong" />
                      )}
                      <span
                        className={cn(
                          "text-sm",
                          q.isAnswered ? "line-through text-muted" : "text-ink"
                        )}
                      >
                        {q.question}
                      </span>
                    </button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label="Delete question"
                      onClick={() =>
                        setConfirmDelete({
                          title: "Delete this question?",
                          description: "Remove this question from your clinician prep list.",
                          onConfirm: async () => {
                            await deleteClinicianQuestion(q.id);
                            setFeedback("Question deleted.");
                          },
                        })
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5 text-urgent-text" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Diagnosis Modal */}
      <Dialog open={diagModalOpen} onOpenChange={setDiagModalOpen}>
        <DialogContent title="Diagnosis information (optional)">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveProfile({
                diagnosisStatus: diagStatus,
                diagnosisDate: diagDate || undefined,
                diagnosisNotes: diagNotes.trim() || undefined,
              });
              setDiagModalOpen(false);
              setFeedback("Diagnosis information updated.");
            }}
            className="space-y-4"
          >
            <div>
              <FieldLabel htmlFor="diag-status">Status</FieldLabel>
              <Select
                id="diag-status"
                value={diagStatus}
                onChange={(e) => setDiagStatus(e.target.value as DiagnosisStatus)}
              >
                <option value="diagnosed">Diagnosed with PCOS</option>
                <option value="investigating">Investigating symptoms</option>
                <option value="learning">Learning about PCOS</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="diag-date">Diagnosis date (optional)</FieldLabel>
              <Input
                id="diag-date"
                type="date"
                value={diagDate}
                onChange={(e) => setDiagDate(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="diag-notes">Notes (optional)</FieldLabel>
              <Textarea
                id="diag-notes"
                value={diagNotes}
                onChange={(e) => setDiagNotes(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDiagModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Lab / Ultrasound Record Modal */}
      <Dialog open={recModalOpen} onOpenChange={setRecModalOpen}>
        <DialogContent
          title={editingRec ? "Edit health record" : "Add health record"}
          description="Values, units, reference ranges, dates, and sources are stored verbatim."
        >
          <form onSubmit={handleSaveRecord} className="space-y-4">
            {modalError ? (
              <ErrorBanner message={modalError} onDismiss={() => setModalError(null)} />
            ) : null}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="rec-type">Record type</FieldLabel>
                <Select
                  id="rec-type"
                  value={recType}
                  onChange={(e) => setRecType(e.target.value as HealthRecordType)}
                >
                  <option value="blood_test">Blood test</option>
                  <option value="ultrasound">Ultrasound report</option>
                  <option value="clinical_note">Clinical note</option>
                </Select>
              </div>
              <div>
                <FieldLabel htmlFor="rec-date">Date</FieldLabel>
                <Input
                  id="rec-date"
                  type="date"
                  required
                  value={recDate}
                  onChange={(e) => setRecDate(e.target.value)}
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="rec-title">Test or report name</FieldLabel>
              <Input
                id="rec-title"
                required
                placeholder={
                  recType === "blood_test"
                    ? "e.g. HbA1c, Free Testosterone, LH/FSH, Ferritin"
                    : "e.g. Pelvic ultrasound"
                }
                value={recTitle}
                onChange={(e) => setRecTitle(e.target.value)}
              />
            </div>

            {recType === "blood_test" ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <FieldLabel htmlFor="rec-value">Result (exact)</FieldLabel>
                  <Input
                    id="rec-value"
                    placeholder="e.g. 5.4 or <0.5"
                    value={recValue}
                    onChange={(e) => setRecValue(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="rec-unit">Unit</FieldLabel>
                  <Input
                    id="rec-unit"
                    placeholder="e.g. %, ng/dL"
                    value={recUnit}
                    onChange={(e) => setRecUnit(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="rec-ref">Reference range</FieldLabel>
                  <Input
                    id="rec-ref"
                    placeholder="e.g. 4.0 - 5.6%"
                    value={recRefRange}
                    onChange={(e) => setRecRefRange(e.target.value)}
                  />
                </div>
              </div>
            ) : null}

            <div>
              <FieldLabel htmlFor="rec-source">Lab, clinic, or source (optional)</FieldLabel>
              <Input
                id="rec-source"
                placeholder="e.g. Quest Diagnostics, Women's Clinic"
                value={recSource}
                onChange={(e) => setRecSource(e.target.value)}
              />
            </div>

            <div>
              <FieldLabel htmlFor="rec-notes">Report notes (optional)</FieldLabel>
              <Textarea
                id="rec-notes"
                placeholder="Key wording from report or clinician summary..."
                value={recNotes}
                onChange={(e) => setRecNotes(e.target.value)}
              />
            </div>

            <div>
              <FieldLabel htmlFor="rec-file">
                Optional local attachment (PDF, JPG, PNG, WebP · max 5 MB)
              </FieldLabel>
              <Input
                id="rec-file"
                type="file"
                accept=".pdf,image/jpeg,image/png,image/webp"
                onChange={(e) => setPendingFile(e.target.files?.[0] ?? null)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setRecModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save record</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Medication Modal */}
      <Dialog open={medModalOpen} onOpenChange={setMedModalOpen}>
        <DialogContent
          title={editingMed ? "Edit medication" : "Add prescribed medication"}
          description="Personal record of what a clinician prescribed."
        >
          <form onSubmit={handleSaveMed} className="space-y-4">
            {modalError ? (
              <ErrorBanner message={modalError} onDismiss={() => setModalError(null)} />
            ) : null}
            <div>
              <FieldLabel htmlFor="med-name">Medication name</FieldLabel>
              <Input
                id="med-name"
                required
                value={medName}
                onChange={(e) => setMedName(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="med-dosage">Dosage (optional)</FieldLabel>
                <Input
                  id="med-dosage"
                  placeholder="e.g. 500 mg"
                  value={medDosage}
                  onChange={(e) => setMedDosage(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="med-freq">Schedule (optional)</FieldLabel>
                <Input
                  id="med-freq"
                  placeholder="e.g. Once daily"
                  value={medFreq}
                  onChange={(e) => setMedFreq(e.target.value)}
                />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="med-prescriber">Prescribing clinician (optional)</FieldLabel>
              <Input
                id="med-prescriber"
                value={medPrescriber}
                onChange={(e) => setMedPrescriber(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="med-start">Start date</FieldLabel>
                <Input
                  id="med-start"
                  type="date"
                  value={medStart}
                  onChange={(e) => setMedStart(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="med-end">End date (if stopped)</FieldLabel>
                <Input
                  id="med-end"
                  type="date"
                  min={medStart || undefined}
                  value={medEnd}
                  onChange={(e) => setMedEnd(e.target.value)}
                />
              </div>
            </div>
            <label className="flex min-h-11 items-center gap-2.5 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-lavender-strong"
                checked={medActive}
                onChange={(e) => setMedActive(e.target.checked)}
              />
              Currently taking as prescribed
            </label>
            <div>
              <FieldLabel htmlFor="med-notes">Notes (optional)</FieldLabel>
              <Textarea
                id="med-notes"
                value={medNotes}
                onChange={(e) => setMedNotes(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setMedModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save medication</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Appointment Modal */}
      <Dialog open={apptModalOpen} onOpenChange={setApptModalOpen}>
        <DialogContent title={editingAppt ? "Edit appointment" : "Add appointment"}>
          <form onSubmit={handleSaveAppt} className="space-y-4">
            {modalError ? (
              <ErrorBanner message={modalError} onDismiss={() => setModalError(null)} />
            ) : null}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="appt-date">Visit date</FieldLabel>
                <Input
                  id="appt-date"
                  type="date"
                  required
                  value={apptDate}
                  onChange={(e) => setApptDate(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="appt-followup">Follow-up date (optional)</FieldLabel>
                <Input
                  id="appt-followup"
                  type="date"
                  value={apptFollowUp}
                  onChange={(e) => setApptFollowUp(e.target.value)}
                />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="appt-clinician">Clinician name</FieldLabel>
              <Input
                id="appt-clinician"
                required
                placeholder="e.g. Dr. Patel"
                value={apptClinician}
                onChange={(e) => setApptClinician(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="appt-spec">Specialty (optional)</FieldLabel>
                <Input
                  id="appt-spec"
                  placeholder="e.g. Gynaecology, Endocrinology"
                  value={apptSpecialty}
                  onChange={(e) => setApptSpecialty(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="appt-clinic">Clinic (optional)</FieldLabel>
                <Input
                  id="appt-clinic"
                  value={apptClinic}
                  onChange={(e) => setApptClinic(e.target.value)}
                />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="appt-recs">Clinical recommendations (optional)</FieldLabel>
              <Textarea
                id="appt-recs"
                placeholder="Summary of what your clinician advised..."
                value={apptRecs}
                onChange={(e) => setApptRecs(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="appt-notes">Visit notes (optional)</FieldLabel>
              <Textarea
                id="appt-notes"
                value={apptNotes}
                onChange={(e) => setApptNotes(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setApptModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save appointment</Button>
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
