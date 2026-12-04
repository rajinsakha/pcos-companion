export type LearnCategory =
  | "understanding"
  | "nutrition"
  | "lifestyle"
  | "videos";

export type LearnFormat = "article" | "video";

export interface LearnResource {
  id: string;
  title: string;
  source: string;
  category: LearnCategory;
  format: LearnFormat;
  durationLabel: string;
  summary: string;
  takeaway: string;
  url: string;
  isCustom?: boolean;
}

export const LEARN_CATEGORY_LABELS: Record<LearnCategory, string> = {
  understanding: "Understanding PCOS",
  nutrition: "Nutrition & Meals",
  lifestyle: "Movement & Sleep",
  videos: "YouTube Videos",
};

export const CURATED_LEARN_RESOURCES: LearnResource[] = [
  // Understanding PCOS
  {
    id: "nhs-pcos-overview",
    title: "Polycystic Ovary Syndrome (PCOS) — Plain-Language Overview",
    source: "NHS",
    category: "understanding",
    format: "article",
    durationLabel: "5 min read",
    summary:
      "Clear, calm medical overview of common PCOS symptoms, how it is diagnosed, and why irregular periods happen.",
    takeaway:
      "You don't need every symptom—or ovarian cysts—to have PCOS.",
    url: "https://www.nhs.uk/conditions/polycystic-ovary-syndrome-pcos/",
  },
  {
    id: "acog-pcos-faq",
    title: "Polycystic Ovary Syndrome (PCOS): Frequently Asked Questions",
    source: "ACOG (OB-GYNs)",
    category: "understanding",
    format: "article",
    durationLabel: "7 min read",
    summary:
      "Board-certified gynecologist answers on hormones, insulin resistance, long-term health, and questions to ask your doctor.",
    takeaway:
      "Bring your cycle dates and top 3 symptoms to help your clinician tailor care.",
    url: "https://www.acog.org/womens-health/faqs/polycystic-ovary-syndrome-pcos",
  },
  {
    id: "monash-2023-guideline",
    title: "2023 International Evidence-Based PCOS Guideline",
    source: "International PCOS Network / PMC",
    category: "understanding",
    format: "article",
    durationLabel: "Clinical reference",
    summary:
      "The global gold-standard clinical recommendations supporting compassionate, patient-centred PCOS care without shame.",
    takeaway:
      "Guidelines emphasize sustainable habits over any single rigid diet.",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10477934/",
  },

  // Nutrition & Meals
  {
    id: "hopkins-pcos-diet",
    title: "PCOS Diet: Practical Foods for Insulin & Inflammation",
    source: "Johns Hopkins Medicine",
    category: "nutrition",
    format: "article",
    durationLabel: "6 min read",
    summary:
      "Explains how high-fibre foods, lean proteins, and healthy fats steady blood sugar and support hormonal balance without extreme restriction.",
    takeaway:
      "Pair carbs with protein, fibre, or healthy fats to smooth blood-sugar spikes.",
    url: "https://www.hopkinsmedicine.org/health/wellness-and-prevention/pcos-diet",
  },
  {
    id: "cleveland-pcos-diet",
    title: "PCOS Diet: What to Eat and Sustainable Swaps",
    source: "Cleveland Clinic",
    category: "nutrition",
    format: "article",
    durationLabel: "6 min read",
    summary:
      "Dietitian-reviewed guide to Mediterranean-style meals, whole grains, omega-3s, and avoiding restrictive fad diets.",
    takeaway:
      "Focus on adding nourishing foods first rather than cutting entire food groups.",
    url: "https://health.clevelandclinic.org/pcos-diet",
  },
  {
    id: "bda-pcos-food-fact-sheet",
    title: "PCOS Food Fact Sheet (Registered Dietitians)",
    source: "British Dietetic Association",
    category: "nutrition",
    format: "article",
    durationLabel: "5 min read",
    summary:
      "Evidence-based summary on low-glycemic-index carbs, regular meal timing, vitamin D, and inositol evidence.",
    takeaway:
      "Regular, balanced meals help steady energy and reduce afternoon crashes.",
    url: "https://www.bda.uk.com/resource/polycystic-ovary-syndrome-pcos-diet.html",
  },

  // Movement, Sleep & Stress
  {
    id: "nhs-pcos-lifestyle-treatment",
    title: "Living Well With PCOS: Lifestyle & Medical Options",
    source: "NHS",
    category: "lifestyle",
    format: "article",
    durationLabel: "5 min read",
    summary:
      "Covers everyday movement, symptom-specific treatments, and how lifestyle and medical care work together.",
    takeaway:
      "Consistent enjoyable movement—even brisk walking—improves insulin sensitivity.",
    url: "https://www.nhs.uk/conditions/polycystic-ovary-syndrome-pcos/treatment/",
  },
  {
    id: "sleep-foundation-pcos",
    title: "PCOS and Sleep: Why Rest Affects Hormones & Energy",
    source: "Sleep Foundation",
    category: "lifestyle",
    format: "article",
    durationLabel: "6 min read",
    summary:
      "Explores the link between sleep quality, cortisol, insulin resistance, and practical wind-down habits for PCOS.",
    takeaway:
      "Protecting 7–9 hours of rest directly supports hormone and blood-sugar steadiness.",
    url: "https://www.sleepfoundation.org/women-sleep/pcos-and-sleep",
  },
  {
    id: "cleveland-pcos-comprehensive",
    title: "Managing PCOS Long-Term: Symptoms, Stress & Follow-Up",
    source: "Cleveland Clinic",
    category: "lifestyle",
    format: "article",
    durationLabel: "8 min read",
    summary:
      "Walks through managing skin, hair, mood, irregular periods, and stress with your healthcare team.",
    takeaway:
      "Small, steady habits compound over months—healing isn't overnight.",
    url: "https://my.clevelandclinic.org/health/diseases/8316-polycystic-ovary-syndrome-pcos",
  },

  // YouTube Videos (verified creator & specialist searches — zero fragile dead IDs)
  {
    id: "yt-mama-doctor-jones-pcos",
    title: "OB-GYN Explains PCOS Myths, Symptoms & Real Facts",
    source: "Mama Doctor Jones (Board-Certified OB-GYN)",
    category: "videos",
    format: "video",
    durationLabel: "YouTube series",
    summary:
      "Warm, myth-busting PCOS videos from board-certified OB-GYN Dr. Danielle Jones covering diagnosis, cysts vs. follicles, and real care.",
    takeaway:
      "Clear, shame-free medical explanations you can actually trust.",
    url: "https://www.youtube.com/@MamaDoctorJones/search?query=PCOS",
  },
  {
    id: "yt-rd-pcos-meals",
    title: "Registered Dietitian PCOS Meal Ideas & Balanced Plates",
    source: "YouTube · Registered Dietitians",
    category: "videos",
    format: "video",
    durationLabel: "YouTube playlist",
    summary:
      "Practical, non-restrictive PCOS breakfast, lunch, and snack ideas from licensed registered dietitians.",
    takeaway:
      "Look for creators with 'RD' or 'Registered Dietitian' credentials.",
    url: "https://www.youtube.com/results?search_query=registered+dietitian+PCOS+balanced+meal+ideas",
  },
  {
    id: "yt-gentle-pcos-movement",
    title: "Low-Impact Strength & Walking Workouts for PCOS",
    source: "YouTube · Gentle Movement",
    category: "videos",
    format: "video",
    durationLabel: "YouTube workouts",
    summary:
      "Follow-along low-impact strength training, Pilates, and indoor walking sessions designed to feel supportive rather than exhausting.",
    takeaway:
      "20–30 minutes of strength or walking 2–3× a week makes a real difference.",
    url: "https://www.youtube.com/results?search_query=low+impact+strength+pilates+workout+for+PCOS",
  },
];
