export type MatchFieldKey =
  | "title"
  | "repo"
  | "language"
  | "tool"
  | "algorithm"
  | "concept"
  | "category"
  | "topic"
  | "summary"
  | "architecture"
  | "demo"
  | "ownership";

export interface MatchReason {
  field: MatchFieldKey;
  value: string;
  exact: boolean;
}

export interface SearchableProjectFields {
  slug: string;
  titleEn: string;
  titleTr: string;
  repo: string;
  fullName: string;
  summaryEn: string;
  summaryTr: string;
  architectureEn?: string;
  architectureTr?: string;
  languages: readonly string[];
  tools: readonly string[];
  algorithms: readonly string[];
  concepts: readonly string[];
  conceptLabelsEn?: readonly string[];
  conceptLabelsTr?: readonly string[];
  categories: readonly string[];
  categoryLabelsEn?: readonly string[];
  categoryLabelsTr?: readonly string[];
  topics: readonly string[];
  ownership: "owned" | "team";
  hasDemo: boolean;
  demoLabelEn?: string | null;
  demoLabelTr?: string | null;
}

export interface ProjectSearchResult<T> {
  item: T;
  score: number;
  matchedFields: MatchFieldKey[];
  matchReasons: MatchReason[];
  usedFuzzyMatch: boolean;
}

export interface HighlightSegment {
  text: string;
  matched: boolean;
}

/**
 * Tokens that must match strictly by exact token equality (never substring,
 * prefix, or fuzzy) so short technical terms like C, C++, C#, AI, ML, Java,
 * and JavaScript never cross-match unrelated strings.
 */
const EXACT_ONLY_TOKENS = new Set([
  "c",
  "c++",
  "c#",
  "r",
  "go",
  "ai",
  "ml",
  "oo",
  "io",
  "db",
  "ui",
  "ux",
  "js",
  "ts",
  "py",
  "rk",
  "rk4",
  "bst",
  "ode",
  "sql",
  "css",
  "oop",
  "rag",
  "api",
  "cli",
  "pdf",
  "svg",
  "seo",
  "java",
]);

/**
 * Cross-term exclusions so distinct technologies never fuzzy/partial match each other.
 */
const INCOMPATIBLE_TOKEN_PAIRS: readonly [string, string][] = [
  ["java", "javascript"],
  ["c", "c++"],
  ["c", "c#"],
  ["c++", "c#"],
  ["c", "css"],
  ["ai", "api"],
  ["ml", "xml"],
];

function isIncompatiblePair(a: string, b: string): boolean {
  for (const [x, y] of INCOMPATIBLE_TOKEN_PAIRS) {
    if ((a === x && b === y) || (a === y && b === x)) return true;
  }
  return false;
}

/**
 * Verified EN <-> TR technical synonym groups restricted strictly to concepts
 * present in this portfolio (plus exact canonical abbreviations).
 */
const CONCEPT_SYNONYM_GROUPS: readonly (readonly string[])[] = [
  ["data structures", "veri yapilari", "veri yapisi", "structures"],
  ["algorithms", "algorithm", "algoritma", "algoritmalar"],
  ["binary search tree", "ikili arama agaci", "ikili arama", "bst", "agac"],
  ["circular queue", "dairesel kuyruk"],
  ["queue", "queues", "kuyruk", "kuyruklar", "fifo"],
  ["stack", "stacks", "yigin", "yiginlar", "lifo"],
  ["linked list", "linked lists", "bagli liste", "bagli listeler"],
  ["recursion", "recursive", "ozyineleme", "ozyinelemeli", "rekursif"],
  ["backtracking", "geri izleme"],
  ["object oriented", "object-oriented", "oop", "nesne tabanli", "nesne yonelimli"],
  ["inheritance", "kalitim", "miras"],
  ["polymorphism", "cok bicimlilik"],
  ["interfaces", "interface", "arayuz", "arayuzler"],
  ["machine learning", "makine ogrenmesi", "ml"],
  ["artificial intelligence", "yapay zeka", "ai"],
  ["mathematical modeling", "matematiksel modelleme"],
  ["differential equations", "diferansiyel denklem", "diferansiyel denklemler", "ode"],
  ["numerical methods", "sayisal yontemler", "rk4", "euler", "runge kutta"],
  ["cellular automata", "hucresel otomat", "conway", "game of life"],
  ["regression", "regresyon", "random forest"],
  ["classification", "siniflandirma", "logistic regression", "lojistik regresyon"],
  ["asymptotic analysis", "time complexity", "zaman karmasikligi", "asimptotik"],
  ["snake", "yilan"],
  ["tower of hanoi", "hanoi kuleleri", "hanoi"],
  ["team", "takim", "ekip", "ortak", "collaborative"],
  ["solo", "personal", "kisisel", "bireysel", "owned"],
  ["interactive demo", "interaktif demo", "etkilesimli demo", "canli demo", "lab", "laboratuvar"],
  ["backend", "sunucu", "api", "sql", "sqlite", "postgresql", "supabase"],
];

/**
 * Maps a single character to its ASCII-folded lowercase Turkish/Latin equivalent.
 * Used both for full-string normalization and index-preserving highlight mapping.
 */
function foldChar(ch: string): string {
  switch (ch) {
    case "İ":
    case "I":
    case "ı":
    case "i":
    case "î":
    case "Î":
      return "i";
    case "Ğ":
    case "ğ":
      return "g";
    case "Ş":
    case "ş":
      return "s";
    case "Ö":
    case "ö":
      return "o";
    case "Ü":
    case "ü":
    case "û":
    case "Û":
      return "u";
    case "Ç":
    case "ç":
      return "c";
    case "â":
    case "Â":
      return "a";
    default: {
      const lower = ch.toLowerCase();
      return lower.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
  }
}

/**
 * Normalizes Turkish & English text while preserving `+` and `#` inside
 * programming language tokens (`C++`, `C#`).
 */
export function normalizeSearchText(input: string): string {
  let out = "";
  for (let i = 0; i < input.length; i += 1) {
    out += foldChar(input[i]!);
  }
  return out
    .replace(/([a-z0-9])\+\+/g, "$1++")
    .replace(/([a-z0-9])#/g, "$1#")
    .replace(/[^\p{L}\p{N}+#]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Splits normalized text into search tokens while keeping `c++` / `c#` intact
 * and treating standalone `+`/`#` as separators.
 */
export function tokenizeSearchText(input: string): string[] {
  const normalized = normalizeSearchText(input);
  if (!normalized) return [];
  return normalized
    .split(" ")
    .map((tok) => tok.replace(/^[+#]+/, ""))
    .filter((tok) => tok.length > 0);
}

/**
 * Builds normalized token equivalence lookup from CONCEPT_SYNONYM_GROUPS.
 */
function expandNormalizedQueryPhrases(normalizedQuery: string): string[] {
  const expansions = new Set<string>();
  expansions.add(normalizedQuery);
  for (const group of CONCEPT_SYNONYM_GROUPS) {
    const foldedGroup = group.map((g) => normalizeSearchText(g));
    if (foldedGroup.some((phrase) => normalizedQuery === phrase || (phrase.length >= 4 && normalizedQuery.includes(phrase)))) {
      for (const phrase of foldedGroup) {
        if (phrase) expansions.add(phrase);
      }
    }
  }
  return [...expansions];
}

function isExactOnlyToken(token: string): boolean {
  return token.length <= 2 || EXACT_ONLY_TOKENS.has(token);
}

/**
 * Optimal string alignment (Damerau-Levenshtein) bounded for short typo checks.
 */
export function damerauLevenshtein(a: string, b: string): number {
  const alen = a.length;
  const blen = b.length;
  if (alen === 0) return blen;
  if (blen === 0) return alen;
  if (Math.abs(alen - blen) > 2) return 3;

  const dp: number[][] = Array.from({ length: alen + 1 }, () =>
    new Array<number>(blen + 1).fill(0)
  );
  for (let i = 0; i <= alen; i += 1) dp[i]![0] = i;
  for (let j = 0; j <= blen; j += 1) dp[0]![j] = j;

  for (let i = 1; i <= alen; i += 1) {
    for (let j = 1; j <= blen; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
        dp[i - 1]![j - 1]! + cost
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        best = Math.min(best, dp[i - 2]![j - 2]! + cost);
      }
      dp[i]![j] = best;
    }
  }
  return dp[alen]![blen]!;
}

function maxTypoDistance(token: string): number {
  if (isExactOnlyToken(token)) return 0;
  if (token.length >= 7) return 2;
  if (token.length >= 4) return 1;
  return 0;
}

interface FieldDescriptor {
  field: MatchFieldKey;
  values: readonly string[];
  exactWeight: number;
  phraseWeight: number;
  prefixWeight: number;
  fuzzyWeight: number;
  strictExactOnly?: boolean;
}

function buildFieldDescriptors(fields: SearchableProjectFields): FieldDescriptor[] {
  return [
    {
      field: "language",
      values: fields.languages,
      exactWeight: 100,
      phraseWeight: 95,
      prefixWeight: 0,
      fuzzyWeight: 0, // Languages never fuzzy cross-match (Java vs JavaScript, C vs C++)
      strictExactOnly: true,
    },
    {
      field: "title",
      values: [fields.titleEn, fields.titleTr],
      exactWeight: 95,
      phraseWeight: 110,
      prefixWeight: 58,
      fuzzyWeight: 26,
    },
    {
      field: "repo",
      values: [fields.repo, fields.fullName],
      exactWeight: 90,
      phraseWeight: 102,
      prefixWeight: 52,
      fuzzyWeight: 22,
    },
    {
      field: "tool",
      values: fields.tools,
      exactWeight: 82,
      phraseWeight: 88,
      prefixWeight: 42,
      fuzzyWeight: 20,
    },
    {
      field: "algorithm",
      values: fields.algorithms,
      exactWeight: 80,
      phraseWeight: 88,
      prefixWeight: 40,
      fuzzyWeight: 22,
    },
    {
      field: "concept",
      values: [
        ...fields.concepts,
        ...(fields.conceptLabelsEn ?? []),
        ...(fields.conceptLabelsTr ?? []),
      ],
      exactWeight: 78,
      phraseWeight: 86,
      prefixWeight: 38,
      fuzzyWeight: 20,
    },
    {
      field: "category",
      values: [
        ...fields.categories,
        ...(fields.categoryLabelsEn ?? []),
        ...(fields.categoryLabelsTr ?? []),
      ],
      exactWeight: 70,
      phraseWeight: 80,
      prefixWeight: 32,
      fuzzyWeight: 16,
    },
    {
      field: "topic",
      values: fields.topics,
      exactWeight: 68,
      phraseWeight: 76,
      prefixWeight: 34,
      fuzzyWeight: 18,
    },
    {
      field: "demo",
      values: fields.hasDemo
        ? [
            "interactive demo",
            "interaktif demo",
            "engineering lab",
            "lab",
            ...(fields.demoLabelEn ? [fields.demoLabelEn] : []),
            ...(fields.demoLabelTr ? [fields.demoLabelTr] : []),
          ]
        : [],
      exactWeight: 60,
      phraseWeight: 72,
      prefixWeight: 30,
      fuzzyWeight: 0,
    },
    {
      field: "ownership",
      values:
        fields.ownership === "team"
          ? ["team", "takim", "ekip", "collaborative", "ortak"]
          : ["solo", "personal", "kisisel", "bireysel", "owned"],
      exactWeight: 54,
      phraseWeight: 60,
      prefixWeight: 0,
      fuzzyWeight: 0,
    },
    {
      field: "summary",
      values: [fields.summaryEn, fields.summaryTr],
      exactWeight: 34,
      phraseWeight: 48,
      prefixWeight: 16,
      fuzzyWeight: 9,
    },
    {
      field: "architecture",
      values: [
        ...(fields.architectureEn ? [fields.architectureEn] : []),
        ...(fields.architectureTr ? [fields.architectureTr] : []),
      ],
      exactWeight: 28,
      phraseWeight: 40,
      prefixWeight: 12,
      fuzzyWeight: 8,
    },
  ];
}

function tokenMatchesValue(
  queryToken: string,
  valueTokens: readonly string[],
  desc: FieldDescriptor
): { points: number; exact: boolean; fuzzy: boolean } | null {
  const exactOnly = Boolean(desc.strictExactOnly || isExactOnlyToken(queryToken));

  // 1. Exact token match (strictly prevents Java <-> JavaScript and C <-> CSS/C++/C#)
  for (const vt of valueTokens) {
    if (vt === queryToken) {
      return { points: desc.exactWeight, exact: true, fuzzy: false };
    }
  }

  if (exactOnly) {
    return null;
  }

  // 2. Prefix match (min query length >= 3, not incompatible)
  if (queryToken.length >= 3 && desc.prefixWeight > 0) {
    for (const vt of valueTokens) {
      if (isIncompatiblePair(queryToken, vt)) continue;
      if (vt.startsWith(queryToken)) {
        return { points: desc.prefixWeight, exact: false, fuzzy: false };
      }
    }
  }

  // 3. Bounded typo tolerance (min length >= 4, never on incompatible pairs or exact-only fields)
  const maxDist = maxTypoDistance(queryToken);
  if (maxDist > 0 && desc.fuzzyWeight > 0) {
    let bestDist = maxDist + 1;
    for (const vt of valueTokens) {
      if (vt.length < 4 || isIncompatiblePair(queryToken, vt)) continue;
      const dist = damerauLevenshtein(queryToken, vt);
      if (dist <= maxDist && dist < bestDist) {
        bestDist = dist;
      }
    }
    if (bestDist <= maxDist) {
      const scaled = bestDist === 1 ? desc.fuzzyWeight : Math.max(4, desc.fuzzyWeight * 0.65);
      return { points: scaled, exact: false, fuzzy: true };
    }
  }

  return null;
}

function containsWholeTokenPhrase(normalizedHaystack: string, phrase: string): boolean {
  if (!phrase) return false;
  const padded = ` ${normalizedHaystack} `;
  return padded.includes(` ${phrase} `);
}

/**
 * Shared lightweight local search engine for Engineering Atlas, Activity Dashboard
 * RepositoryExplorer, and Global Command Palette.
 * Zero external dependencies, zero API/LLM calls, deterministic ranking.
 */
export function searchProjects<T>(
  items: readonly T[],
  rawQuery: string,
  getFields: (item: T) => SearchableProjectFields
): ProjectSearchResult<T>[] {
  const normalizedQuery = normalizeSearchText(rawQuery);
  const queryTokens = tokenizeSearchText(rawQuery);

  if (!normalizedQuery || queryTokens.length === 0) {
    return items.map((item) => ({
      item,
      score: 0,
      matchedFields: [],
      matchReasons: [],
      usedFuzzyMatch: false,
    }));
  }

  // Expand verified bilingual concept synonyms only as secondary bonus signals
  const expandedPhrases = expandNormalizedQueryPhrases(normalizedQuery).filter(
    (p) => p !== normalizedQuery
  );

  // Detect whether query is strictly a single short/exact-only tech term (e.g. "c", "c++", "c#", "ai", "ml", "java")
  const singleExactTechQuery =
    queryTokens.length === 1 && isExactOnlyToken(queryTokens[0]!);

  const results: ProjectSearchResult<T>[] = [];

  for (const item of items) {
    const fields = getFields(item);
    const descriptors = buildFieldDescriptors(fields);
    const matchedFieldsSet = new Set<MatchFieldKey>();
    const reasonMap = new Map<string, MatchReason>();
    let totalScore = 0;
    let allTokensMatched = true;
    let usedFuzzyMatch = false;

    const addReason = (field: MatchFieldKey, value: string, exact: boolean) => {
      const key = `${field}:${value.toLowerCase()}`;
      if (!reasonMap.has(key) && reasonMap.size < 4) {
        reasonMap.set(key, { field, value, exact });
      }
      matchedFieldsSet.add(field);
    };

    // Per-token evaluation: every query token must match somewhere (AND semantics)
    // unless a verified EN<->TR synonym phrase matches cleanly.
    for (const qToken of queryTokens) {
      let bestTokenScore = 0;
      let bestTokenReason: { field: MatchFieldKey; value: string; exact: boolean } | null = null;
      let tokenMatchedExact = false;
      let tokenMatchedFuzzy = false;

      for (const desc of descriptors) {
        if (desc.values.length === 0) continue;

        for (const rawVal of desc.values) {
          const vTokens = tokenizeSearchText(rawVal);
          if (vTokens.length === 0) continue;

          // For single exact tech queries like "java", "c", "c++", "c#", "ai", "ml",
          // require exact whole-token match in every field (no fuzzy or substring tricks).
          const effectiveDesc = singleExactTechQuery
            ? { ...desc, strictExactOnly: true, prefixWeight: 0, fuzzyWeight: 0 }
            : desc;

          const hit = tokenMatchesValue(qToken, vTokens, effectiveDesc);
          if (!hit) continue;

          if (hit.points > bestTokenScore) {
            bestTokenScore = hit.points;
            bestTokenReason = {
              field: desc.field,
              value: rawVal,
              exact: hit.exact,
            };
            tokenMatchedExact = hit.exact;
            tokenMatchedFuzzy = hit.fuzzy;
          }
        }
      }

      if (bestTokenScore <= 0) {
        // Check verified bilingual synonym expansion for this token
        let synMatched = false;
        const tokenSyns = expandNormalizedQueryPhrases(qToken).filter((p) => p !== qToken);
        if (tokenSyns.length > 0 && !["c", "c++", "c#"].includes(qToken)) {
          for (const desc of descriptors) {
            if (desc.field === "language" || desc.values.length === 0) continue;
            for (const rawVal of desc.values) {
              const normVal = normalizeSearchText(rawVal);
              if (tokenSyns.some((syn) => containsWholeTokenPhrase(normVal, syn))) {
                const pts = Math.round(desc.phraseWeight * 0.72);
                if (pts > bestTokenScore) {
                  bestTokenScore = pts;
                  bestTokenReason = {
                    field: desc.field,
                    value: rawVal,
                    exact: false,
                  };
                  synMatched = true;
                }
              }
            }
          }
        }

        if (!synMatched) {
          allTokensMatched = false;
          break;
        }
      }

      if (tokenMatchedFuzzy && !tokenMatchedExact) {
        usedFuzzyMatch = true;
      }
      totalScore += bestTokenScore;
      if (bestTokenReason) {
        addReason(bestTokenReason.field, bestTokenReason.value, bestTokenReason.exact);
      }
    }

    // Whole-phrase match check (also supports multi-word EN<->TR concept synonyms!)
    let phraseSynonymMatched = false;
    if (!allTokensMatched && expandedPhrases.length > 0) {
      for (const desc of descriptors) {
        if (desc.field === "language" || desc.values.length === 0) continue;
        for (const rawVal of desc.values) {
          const normVal = normalizeSearchText(rawVal);
          if (expandedPhrases.some((syn) => containsWholeTokenPhrase(normVal, syn))) {
            totalScore += Math.round(desc.phraseWeight * 0.85);
            addReason(desc.field, rawVal, false);
            phraseSynonymMatched = true;
            break;
          }
        }
        if (phraseSynonymMatched) break;
      }
    }

    if (!allTokensMatched && !phraseSynonymMatched) {
      continue;
    }

    // Whole-phrase bonus when multi-word or exact full title/repo matches
    if (queryTokens.length >= 2 || !singleExactTechQuery) {
      for (const desc of descriptors) {
        for (const rawVal of desc.values) {
          const normVal = normalizeSearchText(rawVal);
          if (!normVal) continue;
          if (normVal === normalizedQuery) {
            totalScore += desc.phraseWeight * 0.9;
            addReason(desc.field, rawVal, true);
            break;
          }
          if (
            queryTokens.length >= 2 &&
            containsWholeTokenPhrase(normVal, normalizedQuery)
          ) {
            totalScore += desc.phraseWeight * 0.55;
            addReason(desc.field, rawVal, true);
            break;
          }
        }
      }
    }

    // Demote fuzzy-only results strictly below exact matches
    if (usedFuzzyMatch && totalScore > 0) {
      totalScore = Math.max(1, Math.round(totalScore * 0.55));
    }

    results.push({
      item,
      score: Math.round(totalScore * 10) / 10,
      matchedFields: [...matchedFieldsSet],
      matchReasons: [...reasonMap.values()],
      usedFuzzyMatch,
    });
  }

  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.item && b.item ? 0 : 0;
  });

  return results;
}

/**
 * Safely splits `text` into matched / unmatched segments using Turkish-folded
 * normalization without using dangerouslySetInnerHTML.
 */
export function getHighlightSegments(
  text: string,
  rawQuery: string
): HighlightSegment[] {
  if (!text) return [];
  const tokens = [...new Set(tokenizeSearchText(rawQuery))]
    .filter((t) => t.length >= 1)
    .sort((a, b) => b.length - a.length);
  if (tokens.length === 0) return [{ text, matched: false }];

  // Build folded string preserving 1:1 char index mapping where possible
  const foldedChars: string[] = [];
  const origStarts: number[] = [];
  const origEnds: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const f = foldChar(text[i]!);
    for (let k = 0; k < f.length; k += 1) {
      foldedChars.push(f[k]!);
      origStarts.push(i);
      origEnds.push(i + 1);
    }
  }
  const folded = foldedChars.join("");
  const mask = new Uint8Array(text.length);

  for (const tok of tokens) {
    const exactOnly = isExactOnlyToken(tok);
    let from = 0;
    while (from < folded.length) {
      const idx = folded.indexOf(tok, from);
      if (idx === -1) break;
      const end = idx + tok.length;

      const prevChar = idx > 0 ? folded[idx - 1]! : " ";
      const nextChar = end < folded.length ? folded[end]! : " ";
      const isWordStart = !/[a-z0-9]/.test(prevChar);
      const isWordEnd = !/[a-z0-9+#]/.test(nextChar);

      const valid = exactOnly ? isWordStart && isWordEnd : isWordStart;
      if (valid) {
        const s = origStarts[idx]!;
        const e = origEnds[end - 1]!;
        for (let p = s; p < e; p += 1) mask[p] = 1;
      }
      from = idx + Math.max(1, tok.length);
    }
  }

  const segments: HighlightSegment[] = [];
  let cursor = 0;
  while (cursor < text.length) {
    const matched = mask[cursor] === 1;
    let end = cursor + 1;
    while (end < text.length && (mask[end] === 1) === matched) {
      end += 1;
    }
    segments.push({ text: text.slice(cursor, end), matched });
    cursor = end;
  }

  return segments;
}
