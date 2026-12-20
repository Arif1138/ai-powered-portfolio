import {
  ATLAS_CATEGORY_LABELS,
  ATLAS_CONCEPT_MAP,
  type AtlasProjectRecord,
} from "./atlas-shared";

export interface RelatedProjectRecommendation {
  project: AtlasProjectRecord;
  score: number;
  sharedLanguages: string[];
  sharedTools: string[];
  sharedConcepts: string[];
  sharedCategories: string[];
  reasons: {
    en: string[];
    tr: string[];
  };
}

/**
 * Computes deterministic related-project recommendations based strictly on
 * verified shared languages, technologies, algorithms/data structures/concepts,
 * and categories. Zero Gemini calls; automatically includes future repos.
 */
export function getRelatedProjects(
  targetSlug: string,
  records: readonly AtlasProjectRecord[],
  limit = 3
): RelatedProjectRecommendation[] {
  const target = records.find((r) => r.slug === targetSlug);
  if (!target) return [];

  const targetLangs = new Set(target.languages.map((l) => l.toLowerCase()));
  const targetTools = new Set(target.tools.map((t) => t.toLowerCase()));
  const targetConcepts = new Set(target.concepts);
  const targetCategories = new Set(target.categories);
  const targetAlgos = new Set(
    target.algorithmsAndStructures.map((a) => a.toLowerCase())
  );

  const scored: RelatedProjectRecommendation[] = [];

  for (const candidate of records) {
    if (candidate.slug === target.slug) continue;

    const sharedLanguages = candidate.languages.filter((l) =>
      targetLangs.has(l.toLowerCase())
    );
    const sharedTools = candidate.tools.filter((t) =>
      targetTools.has(t.toLowerCase())
    );
    const sharedConcepts = candidate.concepts.filter((c) =>
      targetConcepts.has(c)
    );
    const sharedCategories = candidate.categories.filter((c) =>
      targetCategories.has(c)
    );
    const sharedAlgos = candidate.algorithmsAndStructures.filter((a) =>
      targetAlgos.has(a.toLowerCase())
    );

    const score =
      sharedLanguages.length * 4 +
      sharedConcepts.length * 3.5 +
      sharedAlgos.length * 4 +
      sharedTools.length * 2.5 +
      sharedCategories.length * 1.5;

    if (score <= 0) continue;

    const reasonsEn: string[] = [];
    const reasonsTr: string[] = [];

    if (sharedLanguages.length > 0) {
      reasonsEn.push(`Shared language: ${sharedLanguages.slice(0, 2).join(", ")}`);
      reasonsTr.push(`Ortak dil: ${sharedLanguages.slice(0, 2).join(", ")}`);
    }
    if (sharedConcepts.length > 0) {
      const enNames = sharedConcepts
        .slice(0, 2)
        .map((c) => ATLAS_CONCEPT_MAP[c]?.label.en ?? c);
      const trNames = sharedConcepts
        .slice(0, 2)
        .map((c) => ATLAS_CONCEPT_MAP[c]?.label.tr ?? c);
      reasonsEn.push(`Shared concept: ${enNames.join(", ")}`);
      reasonsTr.push(`Ortak kavram: ${trNames.join(", ")}`);
    }
    if (sharedTools.length > 0) {
      reasonsEn.push(`Shared tool: ${sharedTools.slice(0, 2).join(", ")}`);
      reasonsTr.push(`Ortak teknoloji: ${sharedTools.slice(0, 2).join(", ")}`);
    }
    if (reasonsEn.length < 2 && sharedCategories.length > 0) {
      const enCats = sharedCategories
        .slice(0, 2)
        .map((c) => ATLAS_CATEGORY_LABELS[c]?.en ?? c);
      const trCats = sharedCategories
        .slice(0, 2)
        .map((c) => ATLAS_CATEGORY_LABELS[c]?.tr ?? c);
      reasonsEn.push(`Same domain: ${enCats.join(", ")}`);
      reasonsTr.push(`Aynı kategori: ${trCats.join(", ")}`);
    }

    scored.push({
      project: candidate,
      score: Math.round(score * 10) / 10,
      sharedLanguages,
      sharedTools,
      sharedConcepts,
      sharedCategories,
      reasons: {
        en: reasonsEn.slice(0, 3),
        tr: reasonsTr.slice(0, 3),
      },
    });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.project.pushedAt.localeCompare(a.project.pushedAt);
  });

  return scored.slice(0, limit);
}
