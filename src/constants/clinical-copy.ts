export interface ClinicalReference {
  id: string;
  citationNumber: number;
  title: string;
  organization: string;
  url: string;
  summary: string;
  reviewedDate: string;
}

export const CLINICAL_REFERENCES: ClinicalReference[] = [
  {
    id: "pcos-guideline-2023",
    citationNumber: 1,
    title: "2023 International Evidence-based Guideline for PCOS — Recommendations",
    organization: "International PCOS Network / PMC",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10477934/",
    summary:
      "Supports healthy lifestyle behaviours, multidisciplinary assessment, and patient-centred care without mandating one diet or exercise regimen for everyone.",
    reviewedDate: "2026-01-01",
  },
  {
    id: "eshre-pcos-2023",
    citationNumber: 2,
    title: "ESHRE: International Evidence-based Guideline for PCOS",
    organization: "ESHRE",
    url: "https://www.eshre.eu/Guidelines-and-Legal/Guidelines/Polycystic-ovary-syndrome",
    summary:
      "Official guideline landing page and access to the 2023 international evidence-based guideline for PCOS.",
    reviewedDate: "2026-01-01",
  },
  {
    id: "owh-period-problems",
    citationNumber: 3,
    title: "Period Problems",
    organization: "US Office on Women's Health",
    url: "https://womenshealth.gov/menstrual-cycle/period-problems",
    summary:
      "Guidance on when to contact a clinician about absent periods (around 90 days), heavy bleeding, and symptoms that may indicate anaemia.",
    reviewedDate: "2026-01-01",
  },
  {
    id: "nhs-heavy-periods",
    citationNumber: 4,
    title: "Heavy Periods",
    organization: "NHS",
    url: "https://www.nhs.uk/conditions/heavy-periods/",
    summary:
      "Explains common signs of heavy menstrual bleeding and when medical review is appropriate.",
    reviewedDate: "2026-01-01",
  },
  {
    id: "nhs-period-pain",
    citationNumber: 5,
    title: "Period Pain",
    organization: "NHS",
    url: "https://www.nhs.uk/symptoms/period-pain/",
    summary:
      "Explains that severe or worsening pelvic or period pain can have causes beyond ordinary cramps and may warrant clinical assessment.",
    reviewedDate: "2026-01-01",
  },
];

export const CLINICAL_COPY = {
  positioning:
    "PCOS Companion is a personal tracking and health-records companion. It is not a medical device, cure, diagnostic tool, treatment plan, or replacement for a qualified clinician.",
  cycleEstimateRule:
    "A cycle estimate is based solely on your recorded dates. It is not confirmation of ovulation, fertility, pregnancy status, or a clinical diagnosis.",
  labIntegrityNotice:
    "Original lab values, units, reference ranges, dates, and sources are stored exactly as entered. This app does not interpret lab values or generate diagnoses.",
  medicationNotice:
    "This list is a personal record of clinician-prescribed medications. Never start, stop, or change a medication based on app logs alone—always discuss changes with your prescriber.",
  lifestyleGuidelineNote:
    "The 2023 international PCOS guideline supports sustainable, enjoyable lifestyle habits for everyone with PCOS, without requiring one specific diet, calorie target, or intense workout plan. [1][2]",
  privacyNoticeShort:
    "Your logs are stored locally on this device in IndexedDB. No health data is sent to external servers, advertisers, or AI services. IndexedDB is local browser storage, not app-level encryption—protect your device with a passcode or biometrics and export backups regularly.",
  reportDisclaimer:
    "This summary was compiled directly from user-entered logs. Calculated summaries reflect recorded dates only and do not represent a clinical diagnosis or treatment recommendation.",
} as const;

export const SAFETY_PROMPTS = {
  urgentBleedingWithSystemic: {
    id: "urgent-bleeding-systemic",
    severity: "urgent" as const,
    title: "Seek urgent medical assessment",
    body: "Dizziness, fainting, marked weakness, breathlessness, or chest symptoms alongside bleeding can be a sign of significant blood loss or another urgent concern. Please seek prompt medical care and do not rely on app tracking alone.",
    citations: [3, 4],
  },
  urgentSuddenSeverePain: {
    id: "urgent-sudden-severe-pain",
    severity: "urgent" as const,
    title: "Seek urgent medical assessment for sudden severe pain",
    body: "Sudden, severe pelvic or abdominal pain requires prompt medical evaluation. PCOS does not automatically explain sudden severe pain—please contact urgent care or a clinician right away.",
    citations: [5],
  },
  heavyBleedingReview: {
    id: "heavy-bleeding-review",
    severity: "review" as const,
    title: "Heavy bleeding may warrant medical review",
    body: "Changing a pad or tampon every 1–2 hours, bleeding for more than 7 days, or flow that disrupts daily life meets common heavy-period warning criteria. Consider discussing these logs with your clinician.",
    citations: [4],
  },
  persistentPainOrIntermenstrual: {
    id: "persistent-pain-or-intermenstrual",
    severity: "review" as const,
    title: "Consider booking a gynaecology or clinician appointment",
    body: "Persistent severe cramps, worsening pain, or bleeding between periods can have several causes beyond PCOS. Bringing your dated symptom and bleeding logs to a clinician can help guide assessment.",
    citations: [5],
  },
  prolongedCycleGap90Days: {
    id: "prolonged-cycle-gap-90",
    severity: "info" as const,
    title: "90+ days since your last recorded period",
    body: "A gap of around 90 days or more without a period is worth reviewing with a healthcare professional. This reminder is based only on your logged dates and is not a diagnosis.",
    citations: [3],
  },
  abdominalConcernReminder: {
    id: "abdominal-concern-reminder",
    severity: "review" as const,
    title: "Abdominal lump or persistent swelling logged",
    body: "A visible or palpable abdominal lump, persistent swelling, or new abdominal enlargement is saved as a separate concern to discuss with your clinician—not as a PCOS symptom.",
    citations: [5],
  },
} as const;
