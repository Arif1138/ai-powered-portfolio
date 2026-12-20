import type { ProjectConfig } from "../../config/projects-allowlist";
import { localePath, type Locale } from "../i18n/config";
import { buildAtlasProjects } from "../projects/atlas-model";
import { normalizeSearchText } from "../projects/search";
import { extractOrderedProjectsFromText } from "./conversation-context";
import { detectMentionedProjectSlugs } from "./retrieval";

export interface VerifiedAtlasLink {
  label: string;
  url: string;
}

export interface AtlasDiscoveryContext {
  extraProjectSlugs: string[];
  verifiedLinks: VerifiedAtlasLink[];
  completenessNote: string | null;
}

const COMPARE_INTENT_PATTERN =
  /(?<![\p{L}\p{N}])(compare|comparison|versus|vs|karşılaştır\p{L}*|fark\p{L}*|kıyasla\p{L}*)(?![\p{L}\p{N}])/iu;

const LANGUAGE_QUERY_RULES: readonly { lang: string; pattern: RegExp }[] = [
  { lang: "Java", pattern: /(?:^|\s)java(?:\s|$)/i },
  { lang: "JavaScript", pattern: /(?:^|\s)javascript(?:\s|$)/i },
  { lang: "TypeScript", pattern: /(?:^|\s)typescript(?:\s|$)/i },
  { lang: "Python", pattern: /(?:^|\s)python(?:\s|$)/i },
  { lang: "C", pattern: /(?:^|\s)c(?:\s|$)/i },
];

const DATA_STRUCTURES_PATTERN =
  /(data\s+structures?|veri\s+yapilar\p{L}*|veri\s+yapisi)/iu;
const MATH_MODELING_PATTERN =
  /(mathematical\s+model\p{L}*|matematiksel\s+model\p{L}*|differential\s+equations?|diferansiyel\s+denklem\p{L}*|lotka\s+volterra|cellular\s+automat\p{L}*|hucresel\s+otomat)/iu;
const MACHINE_LEARNING_PATTERN =
  /(machine\s+learning|makine\s+ogrenme\p{L}*|\bml\b)/iu;
const INTERACTIVE_DEMO_PATTERN =
  /(interactive\s+demo\p{L}*|interaktif\s+demo\p{L}*|etkilesimli\s+demo\p{L}*|browser\s+demo\p{L}*|tarayici\s+demo\p{L}*|hangi\s+projelerin.*demo|which\s+projects.*demo)/iu;
const TEAM_PROJECT_PATTERN =
  /(team\s+project\p{L}*|as\s+part\s+of\s+a\s+team|ekip\s+proje\p{L}*|ekip\s+olarak|takim\s+olarak|ekiple\s+gelistir\p{L}*|ortak\s+proje\p{L}*|takim\s+proje\p{L}*)/iu;

/**
 * Deterministically detects verified project discovery and comparison queries
 * and constructs ONLY grounded /projects?... and /projects?compare=... links
 * using real approved slugs — zero LLM calls and zero invented URLs.
 */
export function buildVerifiedAtlasDiscoveryContext(params: {
  query: string;
  locale: Locale;
  resolvedProjectSlugs: readonly string[];
  projects: readonly ProjectConfig[];
}): AtlasDiscoveryContext {
  const { query, locale, resolvedProjectSlugs } = params;
  const normalized = normalizeSearchText(query);
  const atlasProjects = buildAtlasProjects();
  const validSlugs = new Set(atlasProjects.map((p) => p.slug));
  const extraSlugs = new Set<string>();
  const linkMap = new Map<string, VerifiedAtlasLink>();
  const notes: string[] = [];

  const addLink = (label: string, path: string) => {
    const url = localePath(locale, path);
    if (!linkMap.has(url)) linkMap.set(url, { label, url });
  };

  // 1. Multi-project comparison detection (2–3 verified slugs, left-to-right order preserved)
  const orderedMentions = extractOrderedProjectsFromText(query, params.projects).filter(
    (s) => validSlugs.has(s)
  );
  const aliasMentions = detectMentionedProjectSlugs(query, params.projects).filter(
    (s) => validSlugs.has(s) && !orderedMentions.includes(s)
  );
  const explicitlyMentioned = [...orderedMentions, ...aliasMentions];
  const comparePool =
    explicitlyMentioned.length >= 2
      ? explicitlyMentioned.slice(0, 3)
      : COMPARE_INTENT_PATTERN.test(query)
        ? resolvedProjectSlugs.filter((s) => validSlugs.has(s)).slice(0, 3)
        : [];

  if (comparePool.length >= 2 && COMPARE_INTENT_PATTERN.test(query)) {
    for (const s of comparePool) extraSlugs.add(s);
    const comparePath = `/projects?compare=${comparePool.map(encodeURIComponent).join(",")}`;
    addLink(
      locale === "tr"
        ? "Projeleri Atlas'ta yan yana karşılaştır"
        : "Compare these projects side by side in Atlas",
      comparePath
    );
  }

  // 2. Language-scoped discovery (strict token boundaries: Java != JavaScript, C != CSS)
  for (const rule of LANGUAGE_QUERY_RULES) {
    if (!rule.pattern.test(normalized)) continue;
    // Skip ambiguous bare "c" inside generic phrases unless paired with project/language cue
    if (
      rule.lang === "C" &&
      !/\b(which|what|hangi|projeler|projects|dil|language|repos|using|kullanan|yazilan|developed)\b/i.test(
        normalized
      )
    ) {
      continue;
    }
    const matching = atlasProjects.filter((p) =>
      p.languages.some((l) => l.toLowerCase() === rule.lang.toLowerCase())
    );
    if (matching.length === 0) continue;
    for (const p of matching) extraSlugs.add(p.slug);
    addLink(
      locale === "tr"
        ? `${rule.lang} projelerini Atlas'ta filtrele (${matching.length})`
        : `Filter ${rule.lang} projects in Atlas (${matching.length})`,
      `/projects?lang=${encodeURIComponent(rule.lang)}`
    );
    if (matching.length > 4) {
      notes.push(
        `Verified ${rule.lang} projects total: ${matching.length}. Complete list: ${matching
          .map((p) => `${p.title[locale]} (${p.slug})`)
          .join(", ")}. Do NOT claim a smaller subset is the complete list.`
      );
    }
  }

  // 3. Data structures discovery
  if (DATA_STRUCTURES_PATTERN.test(normalized)) {
    const matching = atlasProjects.filter((p) =>
      p.concepts.includes("data-structures")
    );
    if (matching.length > 0) {
      for (const p of matching) extraSlugs.add(p.slug);
      addLink(
        locale === "tr"
          ? `Veri yapıları projelerini Atlas'ta aç (${matching.length})`
          : `Filter data structures projects in Atlas (${matching.length})`,
        "/projects?concept=data-structures"
      );
      if (matching.length > 4) {
        notes.push(
          `Verified data structures projects total: ${matching.length}. Complete list: ${matching
            .map((p) => `${p.title[locale]} (${p.slug})`)
            .join(", ")}.`
        );
      }
    }
  }

  // 4. Mathematical modeling discovery
  if (MATH_MODELING_PATTERN.test(normalized)) {
    const matching = atlasProjects.filter((p) =>
      p.categories.includes("math-modeling")
    );
    if (matching.length > 0) {
      for (const p of matching) extraSlugs.add(p.slug);
      addLink(
        locale === "tr"
          ? `Matematiksel modelleme projelerini Atlas'ta aç (${matching.length})`
          : `Filter mathematical modeling projects in Atlas (${matching.length})`,
        "/projects?cat=math-modeling"
      );
    }
  }

  // 5. Machine Learning discovery
  if (MACHINE_LEARNING_PATTERN.test(normalized)) {
    const matching = atlasProjects.filter((p) =>
      p.concepts.includes("machine-learning")
    );
    if (matching.length > 0) {
      for (const p of matching) extraSlugs.add(p.slug);
      addLink(
        locale === "tr"
          ? `Makine öğrenmesi projelerini Atlas'ta aç (${matching.length})`
          : `Filter machine learning projects in Atlas (${matching.length})`,
        "/projects?concept=machine-learning"
      );
    }
  }

  // 6. Interactive demos discovery
  if (INTERACTIVE_DEMO_PATTERN.test(normalized)) {
    const matching = atlasProjects.filter((p) => Boolean(p.demoId));
    if (matching.length > 0) {
      for (const p of matching) extraSlugs.add(p.slug);
      addLink(
        locale === "tr"
          ? `İnteraktif demosu olan projeleri filtrele (${matching.length})`
          : `Filter projects with interactive demos (${matching.length})`,
        "/projects?demo=1"
      );
      addLink(
        locale === "tr" ? "Mühendislik Lab'ı aç" : "Open Engineering Lab",
        "/lab"
      );
    }
  }

  // 7. Team projects discovery
  if (TEAM_PROJECT_PATTERN.test(normalized)) {
    const matching = atlasProjects.filter((p) => p.ownership === "team");
    if (matching.length > 0) {
      for (const p of matching) extraSlugs.add(p.slug);
      addLink(
        locale === "tr"
          ? `Ekip projelerini Atlas'ta filtrele (${matching.length})`
          : `Filter team projects in Atlas (${matching.length})`,
        "/projects?own=team"
      );
    }
  }

  return {
    extraProjectSlugs: [...extraSlugs],
    verifiedLinks: [...linkMap.values()],
    completenessNote: notes.length > 0 ? notes.join("\n") : null,
  };
}

/**
 * Strips markdown hyperlinks pointing to unverified/invented `/projects/<slug>`
 * URLs while preserving the plain anchor text so fabricated slugs never become
 * clickable links.
 */
export function sanitizeUnverifiedProjectUrls(
  markdown: string,
  validSlugs: ReadonlySet<string>
): string {
  return markdown.replace(
    /\[([^\]]+)\]\((?:\/tr)?\/projects\/([a-z0-9-]+)(?:[?#][^)]*)?\)/gi,
    (fullMatch, label: string, slug: string) => {
      if (validSlugs.has(slug.toLowerCase())) {
        return fullMatch;
      }
      return label;
    }
  );
}
