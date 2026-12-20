import { getResumePdfUrl } from "@/config/profile";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import { LAB_DEMOS } from "@/lib/lab/registry";
import {
  atlasRecordToSearchFields,
  buildAtlasProjects,
  type AtlasProjectRecord,
} from "./atlas-model";
import { normalizeSearchText, searchProjects } from "./search";

export type CommandItemGroup = "projects" | "lab" | "navigation" | "actions";

export interface CommandPaletteItem {
  id: string;
  group: CommandItemGroup;
  title: string;
  subtitle: string;
  href: string;
  external?: boolean;
  meta?: string;
  searchKeywords: string;
  projectRecord?: AtlasProjectRecord;
  matchReasonLabel?: string;
}

/**
 * Builds the localized Command Palette catalog directly from the single
 * verified Atlas project builder, Engineering Lab registry, and public routes.
 * Future auto-discovered GitHub repositories appear automatically.
 */
export function buildCommandPaletteItems(
  locale: Locale,
  dict: Dictionary,
  currentNormalizedPath = "/"
): CommandPaletteItem[] {
  const cDict = dict.commandPalette;
  const projects = buildAtlasProjects();
  const targetLocale: Locale = locale === "en" ? "tr" : "en";
  const cvPath = getResumePdfUrl(locale);

  const navItems: CommandPaletteItem[] = [
    {
      id: "nav:home",
      group: "navigation",
      title: cDict.navItems.home,
      subtitle: localePath(locale, "/"),
      href: localePath(locale, "/"),
      searchKeywords: "home anasayfa hero beyond the code phase portrait",
    },
    {
      id: "nav:projects",
      group: "navigation",
      title: cDict.navItems.projects,
      subtitle: localePath(locale, "/projects"),
      href: localePath(locale, "/projects"),
      searchKeywords: "projects projeler atlas explorer compare filter",
    },
    {
      id: "nav:lab",
      group: "navigation",
      title: cDict.navItems.lab,
      subtitle: localePath(locale, "/lab"),
      href: localePath(locale, "/lab"),
      searchKeywords: "lab laboratuvar interactive demo simulation",
    },
    {
      id: "nav:activity",
      group: "navigation",
      title: cDict.navItems.activity,
      subtitle: localePath(locale, "/activity"),
      href: localePath(locale, "/activity"),
      searchKeywords: "activity aktivite github heatmap contribution stats dashboard",
    },
    {
      id: "nav:dna",
      group: "navigation",
      title: cDict.navItems.dna,
      subtitle: `${localePath(locale, "/")}#technical-dna`,
      href: `${localePath(locale, "/")}#technical-dna`,
      searchKeywords: "technical dna skills beceriler graph grafik",
    },
    {
      id: "nav:assistant",
      group: "navigation",
      title: cDict.navItems.assistant,
      subtitle: localePath(locale, "/assistant"),
      href: localePath(locale, "/assistant"),
      searchKeywords: "ask arif ai assistant asistan rag gemini chat",
    },
    {
      id: "nav:recruiter",
      group: "navigation",
      title: cDict.navItems.recruiter,
      subtitle: localePath(locale, "/recruiter"),
      href: localePath(locale, "/recruiter"),
      searchKeywords: "recruiter ise alim summary internship staj",
    },
    {
      id: "nav:resume",
      group: "navigation",
      title: cDict.navItems.resume,
      subtitle: localePath(locale, "/resume"),
      href: localePath(locale, "/resume"),
      searchKeywords: "resume cv ozgecmis pdf",
    },
    {
      id: "nav:about",
      group: "navigation",
      title: cDict.navItems.about,
      subtitle: localePath(locale, "/about"),
      href: localePath(locale, "/about"),
      searchKeywords: "about hakkimda marmara university egitim",
    },
    {
      id: "nav:contact",
      group: "navigation",
      title: cDict.navItems.contact,
      subtitle: localePath(locale, "/contact"),
      href: localePath(locale, "/contact"),
      searchKeywords: "contact iletisim email mail message mesaj",
    },
    {
      id: "nav:privacy",
      group: "navigation",
      title: cDict.navItems.privacy,
      subtitle: localePath(locale, "/privacy"),
      href: localePath(locale, "/privacy"),
      searchKeywords: "privacy gizlilik analytics policy",
    },
  ];

  const labItems: CommandPaletteItem[] = LAB_DEMOS.map((demo) => ({
    id: `lab:${demo.id}`,
    group: "lab",
    title: demo.title[locale],
    subtitle: demo.tagline[locale],
    href: `${localePath(locale, "/lab")}?demo=${demo.id}`,
    meta: "Lab",
    searchKeywords: `${demo.title.en} ${demo.title.tr} ${demo.tagline.en} ${demo.tagline.tr} demo lab laboratuvar ${demo.projectSlug}`,
  }));

  const projectItems: CommandPaletteItem[] = projects.map((proj) => ({
    id: `project:${proj.slug}`,
    group: "projects",
    title: proj.title[locale],
    subtitle: proj.subtitle[locale],
    href: localePath(locale, `/projects/${proj.slug}`),
    meta:
      proj.ownership === "team"
        ? `${dict.projectsPage.filterTeam} · ${proj.primaryLanguage}`
        : proj.primaryLanguage,
    searchKeywords: "",
    projectRecord: proj,
  }));

  const actionItems: CommandPaletteItem[] = [
    {
      id: "action:switch-locale",
      group: "actions",
      title: cDict.actions.switchLocaleLabel,
      subtitle: localePath(targetLocale, currentNormalizedPath),
      href: localePath(targetLocale, currentNormalizedPath),
      meta: cDict.actions.switchLocaleMeta,
      searchKeywords: "language dil switch english turkce tr en",
    },
    {
      id: "action:download-cv",
      group: "actions",
      title: cDict.actions.downloadCvLabel,
      subtitle: cvPath,
      href: cvPath,
      external: true,
      meta: cDict.actions.downloadCvMeta,
      searchKeywords: "download indir cv resume ozgecmis pdf",
    },
  ];

  return [...projectItems, ...labItems, ...navItems, ...actionItems];
}

/**
 * Filters and ranks Command Palette items using the shared `searchProjects()`
 * engine for all portfolio projects (exact Turkish normalization, Java vs
 * JavaScript boundary, short-term safety, typo tolerance).
 */
export function filterCommandPaletteItems(
  items: readonly CommandPaletteItem[],
  rawQuery: string,
  dict: Dictionary
): CommandPaletteItem[] {
  const q = normalizeSearchText(rawQuery);
  if (!q) {
    // Show concise initial overview: top navigation + 6 demos + featured/recent projects + actions
    const projects = items.filter((i) => i.group === "projects").slice(0, 6);
    const nav = items.filter((i) => i.group === "navigation").slice(0, 6);
    const lab = items.filter((i) => i.group === "lab").slice(0, 4);
    const actions = items.filter((i) => i.group === "actions");
    return [...nav, ...projects, ...lab, ...actions];
  }

  const projectItems = items.filter(
    (i): i is CommandPaletteItem & { projectRecord: AtlasProjectRecord } =>
      i.group === "projects" && Boolean(i.projectRecord)
  );
  const nonProjectItems = items.filter((i) => i.group !== "projects");

  const matchedProjects = searchProjects(projectItems, rawQuery, (item) =>
    atlasRecordToSearchFields(item.projectRecord)
  ).map((hit) => {
    const firstReason = hit.matchReasons[0];
    return {
      ...hit.item,
      matchReasonLabel: firstReason
        ? `${dict.projectsPage.atlas.matchFields[firstReason.field]}: ${firstReason.value}`
        : undefined,
    };
  });

  const tokens = q.split(" ").filter(Boolean);
  const matchedNonProjects = nonProjectItems.filter((item) => {
    const hay = normalizeSearchText(
      `${item.title} ${item.subtitle} ${item.searchKeywords}`
    );
    return tokens.every((tok) =>
      tok.length <= 2
        ? ` ${hay} `.includes(` ${tok} `)
        : hay.includes(tok)
    );
  });

  return [...matchedProjects, ...matchedNonProjects];
}
