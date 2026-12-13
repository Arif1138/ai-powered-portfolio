export const CONTACT_SUBJECT_KEYS = [
  "internship",
  "job",
  "collaboration",
  "general",
] as const;

export type ContactSubjectKey = (typeof CONTACT_SUBJECT_KEYS)[number];

export const CONTACT_SUBJECT_LABELS: Record<
  ContactSubjectKey,
  { en: string; tr: string }
> = {
  internship: {
    en: "Internship Opportunity",
    tr: "Staj Fırsatı",
  },
  job: {
    en: "Job Opportunity",
    tr: "İş Fırsatı",
  },
  collaboration: {
    en: "Project Collaboration",
    tr: "Proje İş Birliği",
  },
  general: {
    en: "General Inquiry",
    tr: "Genel İletişim",
  },
};
