import type { ProjectConfig } from "../../config/projects-allowlist";
import type { ChatTurnMessage } from "../ai/providers";
import { getLabDemoByProjectSlug } from "../lab/registry";
import { detectMentionedProjectSlugs, matchesActivityQuery } from "./retrieval";

export const MAX_CONTEXT_TURNS = 7; // Up to 6 prior turns + latest user turn
export const MAX_PRIOR_HISTORY_CHARS = 2400;
export const MAX_SINGLE_PRIOR_TURN_CHARS = 650;

export interface ResolvedConversationContext {
  boundedMessages: ChatTurnMessage[];
  resolvedProjectSlugs: string[];
  retrievalQuery: string;
  ambiguous: boolean;
  ambiguousCandidates: ProjectConfig[];
  clarificationMessage: string | null;
  followUpSuggestions: string[];
}

function truncateText(text: string, maxChars: number): string {
  const clean = text.trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, maxChars - 1).trimEnd()}…`;
}

/**
 * Keeps only the most recent relevant turns within strict character budgets.
 * Latest user message is preserved verbatim (already capped <= 500 chars by Zod).
 */
export function boundConversationHistory(
  messages: readonly ChatTurnMessage[]
): ChatTurnMessage[] {
  if (messages.length === 0) return [];
  const latest = messages[messages.length - 1]!;
  const priorSlice = messages
    .slice(Math.max(0, messages.length - MAX_CONTEXT_TURNS), -1)
    .map((m) => ({
      role: m.role,
      content: truncateText(m.content, MAX_SINGLE_PRIOR_TURN_CHARS),
    }));

  const keptPrior: ChatTurnMessage[] = [];
  let charBudgetUsed = 0;

  for (let i = priorSlice.length - 1; i >= 0; i -= 1) {
    const turn = priorSlice[i]!;
    if (charBudgetUsed + turn.content.length > MAX_PRIOR_HISTORY_CHARS) {
      break;
    }
    charBudgetUsed += turn.content.length;
    keptPrior.unshift(turn);
  }

  return [...keptPrior, latest];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildProjectMentionPatterns(project: ProjectConfig): RegExp[] {
  const candidates = new Set<string>([
    project.title.en,
    project.title.tr,
    project.repo,
    project.slug.replace(/-/g, " "),
  ]);

  if (project.slug === "ghost-hunter") {
    candidates.add("GhostHunter");
  } else if (project.slug === "snake-game-c") {
    candidates.add("SnakeGameOnC");
    candidates.add("Snake Game");
  } else if (project.slug === "binary-search-tree-c") {
    candidates.add("BinarySearchTree");
    candidates.add("Binary Search Tree");
  } else if (project.slug === "warrior-battle-arena-java") {
    candidates.add("Warrior Battle Arena");
  } else if (project.slug === "smart-shopping-system") {
    candidates.add("ShoppingMallSimulator");
    candidates.add("Smart Shopping System");
  } else if (project.slug === "java-rent-a-car-simulation") {
    candidates.add("Java Rent A Car");
  } else if (project.slug === "course-registration-system") {
    candidates.add("Course Registration System");
  } else if (project.slug === "conway-s-game-of-life") {
    candidates.add("Conway's Game of Life");
    candidates.add("Game of Life");
  } else if (project.slug === "lotka-volterra-ode") {
    candidates.add("Lotka-Volterra");
  } else if (project.slug === "weather-conditions-ww2") {
    candidates.add("WeatherConditionsInWW2");
  } else if (project.slug === "hanoitower") {
    candidates.add("HanoiTower");
    candidates.add("Tower of Hanoi");
  } else if (project.slug === "n-queens") {
    candidates.add("N-Queens");
  } else if (project.slug === "titanic-survival-model") {
    candidates.add("Titanic_Model");
    candidates.add("Titanic");
  }

  return [...candidates]
    .filter((c) => c.trim().length >= 3)
    .map((phrase) => new RegExp(escapeRegExp(phrase.trim()), "i"));
}

/**
 * Deterministically extracts verified project slugs mentioned inside a text
 * snippet in the EXACT left-to-right order they appear (for ordinal follow-ups
 * such as "Tell me more about the first project" / "İlk proje hakkında bilgi ver").
 */
export function extractOrderedProjectsFromText(
  text: string,
  projects: readonly ProjectConfig[]
): string[] {
  const hits: { slug: string; index: number }[] = [];

  for (const project of projects) {
    let earliest = Number.POSITIVE_INFINITY;
    for (const pattern of buildProjectMentionPatterns(project)) {
      const m = pattern.exec(text);
      if (m && typeof m.index === "number" && m.index < earliest) {
        earliest = m.index;
      }
    }
    if (Number.isFinite(earliest)) {
      hits.push({ slug: project.slug, index: earliest });
    }
  }

  hits.sort((a, b) => a.index - b.index);
  return hits.map((h) => h.slug);
}

const ORDINAL_RULES: { index: number | "last" | "latter"; pattern: RegExp }[] = [
  {
    index: 0,
    pattern:
      /(?<![\p{L}\p{N}])(the\s+first|first\s+(?:one|project|repo)|1st|the\s+former|former\s+(?:one|project|repo)|ilk\s*(?:proje\p{L}*|depo\p{L}*|olan\p{L}*)?|birinci\s*(?:proje\p{L}*|depo\p{L}*|olan\p{L}*)?|1\.\s*proje\p{L}*)(?![\p{L}\p{N}])/iu,
  },
  {
    index: 1,
    pattern:
      /(?<![\p{L}\p{N}])(the\s+second|second\s+(?:one|project|repo)|2nd|ikinci\s*(?:proje\p{L}*|depo\p{L}*|olan\p{L}*)?|2\.\s*proje\p{L}*)(?![\p{L}\p{N}])/iu,
  },
  {
    index: 2,
    pattern:
      /(?<![\p{L}\p{N}])(the\s+third|third\s+(?:one|project|repo)|3rd|üçüncü\s*(?:proje\p{L}*|depo\p{L}*|olan\p{L}*)?|3\.\s*proje\p{L}*)(?![\p{L}\p{N}])/iu,
  },
  {
    index: 3,
    pattern:
      /(?<![\p{L}\p{N}])(the\s+fourth|fourth\s+(?:one|project|repo)|4th|dördüncü\s*(?:proje\p{L}*|depo\p{L}*|olan\p{L}*)?|4\.\s*proje\p{L}*)(?![\p{L}\p{N}])/iu,
  },
  {
    index: 4,
    pattern:
      /(?<![\p{L}\p{N}])(the\s+fifth|fifth\s+(?:one|project|repo)|5th|beşinci\s*(?:proje\p{L}*|depo\p{L}*|olan\p{L}*)?|5\.\s*proje\p{L}*)(?![\p{L}\p{N}])/iu,
  },
  {
    index: "latter",
    pattern:
      /(?<![\p{L}\p{N}])(the\s+latter|latter\s+(?:one|project|repo))(?![\p{L}\p{N}])/iu,
  },
  {
    index: "last",
    pattern:
      /(?<![\p{L}\p{N}])(the\s+last|last\s+(?:one|project|repo)|sonuncu\s*(?:proje\p{L}*)?|son\s+(?:proje\p{L}*|depo\p{L}*))(?![\p{L}\p{N}])/iu,
  },
];

const COMPARISON_FOLLOWUP_PATTERN =
  /(?<![\p{L}\p{N}])(compare\s+(?:them|both|these|those)|both\s+projects?|these\s+two|ikisini\s+karşılaştır\p{L}*|bunları\s+karşılaştır\p{L}*|her\s+ikisini|aralarındaki\s+fark\p{L}*)(?![\p{L}\p{N}])/iu;

const SINGULAR_FOLLOWUP_PATTERN =
  /(?<![\p{L}\p{N}])(it|its|that\s+(?:project|one|repo|demo)|this\s+(?:project|one|repo|demo)|the\s+demo|his\s+contribution|my\s+contribution|source\s+code|tell\s+me\s+more|more\s+about|more\s+details|how\s+does\s+it\s+work|where\s+can\s+i\s+see|where\s+can\s+i\s+find|where\s+can\s+i\s+try|where\s+to\s+try|original\s+(?:[\p{L}\p{N}]+\s+)?code|differ\p{L}*|interactive\s+demo|o\s+proje\p{L}*|bu\s+proje\p{L}*|bu\s+demo\p{L}*|o\s+demo\p{L}*|onun|bunun|bireysel\s+katkı\p{L}*|katkısı|kaynak\s+kod\p{L}*|orijinal\s+(?:[\p{L}\p{N}]+\s+)?kod\p{L}*|fark\p{L}*|daha\s+fazla|detay\p{L}*|nasıl\s+çalışır|nerede\s+görebilirim|nerede\s+deneyebilirim|nereden\s+ulaşabilirim|nerede\s+ulaşabilirim|canlı\s+demo|tarayıcı\s+demo)(?![\p{L}\p{N}])/iu;

export function buildFollowUpSuggestions(params: {
  locale: "en" | "tr";
  resolvedSlugs: readonly string[];
  projects: readonly ProjectConfig[];
}): string[] {
  const { locale, resolvedSlugs, projects } = params;
  const resolved = resolvedSlugs
    .map((slug) => projects.find((p) => p.slug === slug))
    .filter((p): p is ProjectConfig => Boolean(p));

  if (resolved.length === 1) {
    const proj = resolved[0]!;
    const title = proj.title[locale];
    const demo = getLabDemoByProjectSlug(proj.slug);
    if (locale === "tr") {
      return [
        `${title} projesinde Arif'in bireysel katkısı neydi?`,
        `${title} kaynak kodunu nerede inceleyebilirim?`,
        demo
          ? `${title} tarayıcı uyarlamasının orijinal koddan farkları neler?`
          : `${title} projesinde hangi teknolojiler ve algoritmalar kullanıldı?`,
      ];
    }
    return [
      `What was Arif's individual contribution to ${title}?`,
      `Where can I inspect the source code for ${title}?`,
      demo
        ? `How does the ${title} browser demo differ from the original repo?`
        : `Which technologies and algorithms are used in ${title}?`,
    ];
  }

  if (resolved.length >= 2) {
    const first = resolved[0]!.title[locale];
    const second = resolved[1]!.title[locale];
    if (locale === "tr") {
      return [
        `İlk proje olan ${first} hakkında daha fazla bilgi ver.`,
        `${first} ve ${second} projelerini karşılaştır.`,
        "Hangi projelerin interaktif tarayıcı demosu bulunuyor?",
      ];
    }
    return [
      `Tell me more about the first project (${first}).`,
      `Compare ${first} and ${second}.`,
      "Which projects have interactive browser demonstrations?",
    ];
  }

  if (locale === "tr") {
    return [
      "Java ile geliştirdiği projeler hangileri?",
      "Hangi projelerin interaktif tarayıcı demosu var?",
      "Arif'in güncel PDF özgeçmişini nereden indirebilirim?",
    ];
  }
  return [
    "Which projects did he develop using Java?",
    "Which projects have interactive demonstrations?",
    "Where can I download his CV?",
  ];
}

export function resolveConversationContext(params: {
  messages: readonly ChatTurnMessage[];
  locale: "en" | "tr";
  activeProjectSlug?: string;
  structuredContextProjects?: readonly string[];
  projects: readonly ProjectConfig[];
}): ResolvedConversationContext {
  const {
    messages,
    locale,
    activeProjectSlug,
    structuredContextProjects,
    projects,
  } = params;
  const boundedMessages = boundConversationHistory(messages);
  const latestQuery = messages[messages.length - 1]?.content ?? "";
  // Extract ordered project lists from UNTRUNCATED prior turns so long
  // comparison replies never lose their 2nd or 3rd project before ordinal lookup.
  const priorMessages = messages.slice(0, -1);
  const validSlugsSet = new Set(projects.map((p) => p.slug));
  const sanitizedStructured = (structuredContextProjects ?? []).filter((s) =>
    validSlugsSet.has(s)
  );

  // Track ordered project lists from the immediately preceding user & assistant turns
  let lastListedProjects: string[] = [];
  let lastListedAssistantIdx = -1;
  let lastPriorUserProjects: string[] = [];
  const recentSet = new Set<string>();

  for (let i = priorMessages.length - 1; i >= 0; i -= 1) {
    const msg = priorMessages[i]!;
    const ordered = extractOrderedProjectsFromText(msg.content, projects);
    const aliases = detectMentionedProjectSlugs(msg.content, projects).filter(
      (s) => !ordered.includes(s)
    );
    const mentioned = [...ordered, ...aliases];
    for (const slug of mentioned) {
      recentSet.add(slug);
    }
    if (lastListedProjects.length === 0 && msg.role === "assistant" && mentioned.length > 0) {
      lastListedProjects = mentioned;
      lastListedAssistantIdx = i;
    }
    // Only record explicitly named multi-project lists (never category keyword
    // expansions like "Java") from the immediately active turn pair so an older
    // comparison never hijacks a newer numbered list.
    if (
      lastPriorUserProjects.length === 0 &&
      msg.role === "user" &&
      ordered.length >= 2 &&
      (lastListedAssistantIdx === -1 || i === lastListedAssistantIdx - 1)
    ) {
      lastPriorUserProjects = ordered;
    }
  }
  const recentProjects = [...recentSet];

  // 1. Direct explicit project mentions in the latest query (left-to-right order preserved)
  const explicitOrdered = extractOrderedProjectsFromText(latestQuery, projects);
  const explicitAliases = detectMentionedProjectSlugs(latestQuery, projects).filter(
    (s) => !explicitOrdered.includes(s)
  );
  const explicitSlugs = [...explicitOrdered, ...explicitAliases];
  if (explicitSlugs.length > 0) {
    const resolvedSlugs = explicitSlugs.slice(0, 6);
    const expandedNames = resolvedSlugs
      .map((s) => projects.find((p) => p.slug === s)?.repo)
      .filter(Boolean)
      .join(" ");
    return {
      boundedMessages,
      resolvedProjectSlugs: resolvedSlugs,
      retrievalQuery: `${latestQuery} ${expandedNames}`.trim(),
      ambiguous: false,
      ambiguousCandidates: [],
      clarificationMessage: null,
      followUpSuggestions: buildFollowUpSuggestions({
        locale,
        resolvedSlugs,
        projects,
      }),
    };
  }

  // Normalize Turkish dotted/dotless İ/I safely for regex matching
  const lowerTr = latestQuery.toLocaleLowerCase("tr-TR");
  const lowerEn = latestQuery.toLocaleLowerCase("en-US");

  // 2. Ordinal / former / latter references ("first project", "the former", "the latter", "ilk proje", etc.)
  const matchedOrdinal = ORDINAL_RULES.find(
    (rule) => rule.pattern.test(lowerTr) || rule.pattern.test(lowerEn)
  );
  if (matchedOrdinal) {
    // Prefer exact order from immediately preceding multi-project user query
    // (e.g. "Compare Titanic Model and Weather Conditions in WW2"), then
    // validated structured session context, then untruncated assistant list.
    const sourceList =
      lastPriorUserProjects.length >= 2
        ? lastPriorUserProjects
        : sanitizedStructured.length >= 2
          ? sanitizedStructured
          : lastListedProjects.length > 0
            ? lastListedProjects
            : recentProjects;
    if (sourceList.length > 0) {
      const targetIdx =
        matchedOrdinal.index === "latter"
          ? sourceList.length >= 2
            ? sourceList.length - 1
            : -1
          : matchedOrdinal.index === "last"
            ? sourceList.length - 1
            : matchedOrdinal.index;
      const targetSlug = targetIdx >= 0 ? sourceList[targetIdx] : undefined;
      if (targetSlug) {
        const proj = projects.find((p) => p.slug === targetSlug);
        return {
          boundedMessages,
          resolvedProjectSlugs: [targetSlug],
          retrievalQuery: `${latestQuery} ${proj?.title.en ?? ""} ${proj?.repo ?? ""}`.trim(),
          ambiguous: false,
          ambiguousCandidates: [],
          clarificationMessage: null,
          followUpSuggestions: buildFollowUpSuggestions({
            locale,
            resolvedSlugs: [targetSlug],
            projects,
          }),
        };
      }
    }

    // Ordinal requested without any clear prior list -> ask concise clarification
    const fallbackCandidates = projects
      .filter((p) => p.tier === "featured")
      .slice(0, 4);
    const names = fallbackCandidates.map((p) => p.title[locale]).join(", ");
    return {
      boundedMessages,
      resolvedProjectSlugs: [],
      retrievalQuery: latestQuery,
      ambiguous: true,
      ambiguousCandidates: fallbackCandidates,
      clarificationMessage:
        locale === "tr"
          ? `Hangi projeyi kastettiğinizden emin olamadım. Şunlardan birini belirtir misiniz: ${names}?`
          : `I want to make sure I answer about the right project. Which one did you mean: ${names}?`,
      followUpSuggestions: fallbackCandidates
        .slice(0, 3)
        .map((p) =>
          locale === "tr"
            ? `${p.title.tr} hakkında bilgi ver.`
            : `Tell me about ${p.title.en}.`
        ),
    };
  }

  // 3. Comparison follow-ups ("compare them", "ikisini karşılaştır")
  if (
    COMPARISON_FOLLOWUP_PATTERN.test(lowerTr) ||
    COMPARISON_FOLLOWUP_PATTERN.test(lowerEn)
  ) {
    const pool =
      lastListedProjects.length >= 2
        ? lastListedProjects.slice(0, 4)
        : recentProjects.slice(0, 4);
    if (pool.length >= 2) {
      const names = pool
        .map((s) => projects.find((p) => p.slug === s)?.repo)
        .filter(Boolean)
        .join(" ");
      return {
        boundedMessages,
        resolvedProjectSlugs: pool,
        retrievalQuery: `${latestQuery} ${names}`.trim(),
        ambiguous: false,
        ambiguousCandidates: [],
        clarificationMessage: null,
        followUpSuggestions: buildFollowUpSuggestions({
          locale,
          resolvedSlugs: pool,
          projects,
        }),
      };
    }
  }

  // 4. Pronoun / contextual follow-ups ("it", "its contribution", "kaynak kodu", "katkısı")
  // Skip when the query asks for account-wide GitHub activity/contributions/stats so it
  // routes straight to activity:github-summary instead of project-pronoun disambiguation.
  if (
    !matchesActivityQuery(latestQuery) &&
    (SINGULAR_FOLLOWUP_PATTERN.test(lowerTr) ||
      SINGULAR_FOLLOWUP_PATTERN.test(lowerEn))
  ) {
    if (activeProjectSlug) {
      const proj = projects.find((p) => p.slug === activeProjectSlug);
      if (proj) {
        return {
          boundedMessages,
          resolvedProjectSlugs: [proj.slug],
          retrievalQuery: `${latestQuery} ${proj.title.en} ${proj.repo}`.trim(),
          ambiguous: false,
          ambiguousCandidates: [],
          clarificationMessage: null,
          followUpSuggestions: buildFollowUpSuggestions({
            locale,
            resolvedSlugs: [proj.slug],
            projects,
          }),
        };
      }
    }

    // Check prior user turns backward to preserve 3- and 4-turn single-project focus chains
    for (let i = priorMessages.length - 1; i >= 0; i -= 1) {
      const msg = priorMessages[i]!;
      if (msg.role !== "user") continue;
      const userExplicit = detectMentionedProjectSlugs(msg.content, projects);
      if (userExplicit.length === 1) {
        const slug = userExplicit[0]!;
        const proj = projects.find((p) => p.slug === slug);
        return {
          boundedMessages,
          resolvedProjectSlugs: [slug],
          retrievalQuery: `${latestQuery} ${proj?.title.en ?? ""} ${proj?.repo ?? ""}`.trim(),
          ambiguous: false,
          ambiguousCandidates: [],
          clarificationMessage: null,
          followUpSuggestions: buildFollowUpSuggestions({
            locale,
            resolvedSlugs: [slug],
            projects,
          }),
        };
      }
      // If user explicitly asked about multiple projects without picking one, stop scanning
      if (userExplicit.length > 1) {
        break;
      }
      // If user selected a specific ordinal, resolve it against the assistant message immediately before it
      const msgLowerTr = msg.content.toLocaleLowerCase("tr-TR");
      const msgLowerEn = msg.content.toLocaleLowerCase("en-US");
      const userOrd = ORDINAL_RULES.find(
        (r) => r.pattern.test(msgLowerTr) || r.pattern.test(msgLowerEn)
      );
      if (userOrd) {
        const prevAssistant =
          i > 0 && priorMessages[i - 1]?.role === "assistant"
            ? extractOrderedProjectsFromText(priorMessages[i - 1]!.content, projects)
            : [];
        const ordinalPool =
          prevAssistant.length > 0 ? prevAssistant : lastListedProjects;
        if (ordinalPool.length > 0) {
          const idx =
            userOrd.index === "latter"
              ? ordinalPool.length >= 2
                ? ordinalPool.length - 1
                : -1
              : userOrd.index === "last"
                ? ordinalPool.length - 1
                : userOrd.index;
          const slug = idx >= 0 ? ordinalPool[idx] : undefined;
          if (slug) {
            const proj = projects.find((p) => p.slug === slug);
            return {
              boundedMessages,
              resolvedProjectSlugs: [slug],
              retrievalQuery: `${latestQuery} ${proj?.title.en ?? ""} ${proj?.repo ?? ""}`.trim(),
              ambiguous: false,
              ambiguousCandidates: [],
              clarificationMessage: null,
              followUpSuggestions: buildFollowUpSuggestions({
                locale,
                resolvedSlugs: [slug],
                projects,
              }),
            };
          }
        }
      }
    }

    if (lastListedProjects.length === 1) {
      const slug = lastListedProjects[0]!;
      const proj = projects.find((p) => p.slug === slug);
      return {
        boundedMessages,
        resolvedProjectSlugs: [slug],
        retrievalQuery: `${latestQuery} ${proj?.title.en ?? ""} ${proj?.repo ?? ""}`.trim(),
        ambiguous: false,
        ambiguousCandidates: [],
        clarificationMessage: null,
        followUpSuggestions: buildFollowUpSuggestions({
          locale,
          resolvedSlugs: [slug],
          projects,
        }),
      };
    }

    if (lastListedProjects.length > 1) {
      const candidates = lastListedProjects
        .slice(0, 4)
        .map((s) => projects.find((p) => p.slug === s))
        .filter((p): p is ProjectConfig => Boolean(p));
      const names = candidates.map((p) => p.title[locale]).join(", ");
      return {
        boundedMessages,
        resolvedProjectSlugs: [],
        retrievalQuery: latestQuery,
        ambiguous: true,
        ambiguousCandidates: candidates,
        clarificationMessage:
          locale === "tr"
            ? `Önceki yanıtta birden fazla proje listelendi (${names}). Hangisi hakkında bilgi vermemi istersiniz?`
            : `Several projects were mentioned earlier (${names}). Which specific project would you like me to focus on?`,
        followUpSuggestions: candidates
          .slice(0, 3)
          .map((p) =>
            locale === "tr"
              ? `${p.title.tr} hakkında bilgi ver.`
              : `Tell me about ${p.title.en}.`
          ),
      };
    }
  }

  // Default: general grounded retrieval with optional active page project context
  const fallbackSlugs = activeProjectSlug ? [activeProjectSlug] : [];
  return {
    boundedMessages,
    resolvedProjectSlugs: fallbackSlugs,
    retrievalQuery: latestQuery,
    ambiguous: false,
    ambiguousCandidates: [],
    clarificationMessage: null,
    followUpSuggestions: buildFollowUpSuggestions({
      locale,
      resolvedSlugs: fallbackSlugs,
      projects,
    }),
  };
}
