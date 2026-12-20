"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  FileCode2,
  FileText,
  FolderGit2,
  RefreshCw,
  RotateCcw,
  Send,
  Square,
  UserCheck,
} from "lucide-react";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import type {
  AssistantStage,
  RetrievalMeta,
} from "@/components/visuals/KnowledgeNetworkSvg";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import { getLabDemoByProjectSlug } from "@/lib/lab/registry";
import {
  buildOutgoingChatHistory,
  sanitizeStoredSession,
  type StoredChatMessage,
} from "@/lib/rag/session-storage";
import type { SourceCitation } from "@/lib/rag/types";

type ChatMessageItem = StoredChatMessage;

interface AskArifChatProps {
  locale: Locale;
  dict: Dictionary;
  aiConfigured: boolean;
  compact?: boolean;
  projectContext?: {
    slug: string;
    title: string;
    suggestedQuestions: string[];
  };
  onStageChange?: (stage: AssistantStage) => void;
  onSourcesChange?: (sources: SourceCitation[]) => void;
  onContextProjectsChange?: (slugs: string[]) => void;
  onRetrievalMetaChange?: (meta: RetrievalMeta | null) => void;
  onHoverSourceChange?: (publicUrl: string | null) => void;
}

function getSourceIcon(sourceType: SourceCitation["sourceType"]) {
  switch (sourceType) {
    case "profile":
      return UserCheck;
    case "cv":
      return FileText;
    case "repo_metadata":
      return FolderGit2;
    case "readme":
      return BookOpen;
    case "source_code":
      return FileCode2;
    default:
      return FileText;
  }
}

function isStaticAssetPath(href: string): boolean {
  return /\.(?:pdf|png|jpg|jpeg|webp|svg)$/i.test(href.split(/[?#]/)[0] ?? "");
}

function toSafeInternalHref(locale: Locale, rawHref: string): string {
  if (rawHref === "/tr" || rawHref.startsWith("/tr/")) {
    return rawHref;
  }
  const withoutLocale = rawHref.replace(/^\/(?:en|tr)(?=\/|$)/, "") || "/";
  return localePath(locale, withoutLocale);
}

function createMarkdownComponents(
  locale: Locale,
  getValidSlugs: () => ReadonlySet<string> | null
): Components {
  return {
    p: ({ children }) => (
      <p className="mb-2.5 leading-relaxed text-paper/95 last:mb-0">
        {children}
      </p>
    ),
    ul: ({ children }) => (
      <ul className="mb-3 list-disc space-y-1.5 pl-5 text-paper/95 marker:text-periwinkle last:mb-0">
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className="mb-3 list-decimal space-y-1.5 pl-5 text-paper/95 marker:font-mono marker:text-xs marker:text-periwinkle last:mb-0">
        {children}
      </ol>
    ),
    li: ({ children }) => <li className="leading-relaxed pl-0.5">{children}</li>,
    h1: ({ children }) => (
      <h3 className="mb-2 mt-3 font-display text-base font-semibold text-paper first:mt-0">
        {children}
      </h3>
    ),
    h2: ({ children }) => (
      <h4 className="mb-2 mt-3 font-display text-sm font-semibold text-paper first:mt-0">
        {children}
      </h4>
    ),
    h3: ({ children }) => (
      <h5 className="mb-1.5 mt-2.5 font-display text-sm font-semibold text-periwinkle first:mt-0">
        {children}
      </h5>
    ),
    strong: ({ children }) => (
      <strong className="font-semibold text-paper">{children}</strong>
    ),
    blockquote: ({ children }) => (
      <blockquote className="my-2.5 border-l-2 border-periwinkle/60 pl-3 text-silver italic">
        {children}
      </blockquote>
    ),
    pre: ({ children }) => (
      <pre className="ai-chat-scroll my-2.5 overflow-x-auto border border-[var(--hairline-dark)] bg-obsidian p-3 font-mono text-xs text-paper">
        {children}
      </pre>
    ),
    code: ({ className, children }) => {
      const isBlock = Boolean(className);
      if (isBlock) {
        return <code className="font-mono text-xs text-paper">{children}</code>;
      }
      return (
        <code className="border border-[var(--hairline-dark)] bg-obsidian px-1.5 py-0.5 font-mono text-[12px] text-periwinkle">
          {children}
        </code>
      );
    },
    a: ({ href, children }) => {
      const safeHref = typeof href === "string" ? href.trim() : "";
      if (
        !safeHref ||
        (!safeHref.startsWith("/") &&
          !safeHref.startsWith("https://") &&
          !safeHref.startsWith("http://"))
      ) {
        return <span className="text-silver">{children}</span>;
      }

      if (safeHref.startsWith("http") || isStaticAssetPath(safeHref)) {
        return (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-medium text-periwinkle underline decoration-periwinkle/45 underline-offset-4 transition-colors hover:text-paper hover:decoration-paper"
          >
            <span>{children}</span>
            <ArrowUpRight className="inline h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
        );
      }

      const normalizedInternal = toSafeInternalHref(locale, safeHref);
      const projectPathMatch = /^(?:\/tr)?\/projects\/([a-z0-9-]+)(?:[?#]|$)/i.exec(
        normalizedInternal
      );
      if (projectPathMatch) {
        const slug = projectPathMatch[1]!.toLowerCase();
        const validSlugs = getValidSlugs();
        if (validSlugs && !validSlugs.has(slug)) {
          return <span className="text-silver">{children}</span>;
        }
      }

      return (
        <Link
          href={normalizedInternal}
          className="font-medium text-periwinkle underline decoration-periwinkle/45 underline-offset-4 transition-colors hover:text-paper hover:decoration-paper"
        >
          {children}
        </Link>
      );
    },
  };
}

export function AskArifChat({
  locale,
  dict,
  aiConfigured,
  compact = false,
  projectContext,
  onStageChange,
  onSourcesChange,
  onContextProjectsChange,
  onRetrievalMetaChange,
  onHoverSourceChange,
}: AskArifChatProps) {
  const storageKey = `ask-arif-v3:${locale}:${projectContext?.slug ?? "global"}`;
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [promptMode, setPromptMode] = useState<"general" | "recruiter">("general");
  const [followUpSuggestions, setFollowUpSuggestions] = useState<string[]>([]);
  const [contextProjects, setContextProjects] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [stage, setStage] = useState<AssistantStage>("idle");
  const [activeAssistantId, setActiveAssistantId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const lastFailedQueryRef = useRef<string | null>(null);
  const failedTurnRef = useRef<{ userId: string; assistantId: string } | null>(null);
  const inFlightRef = useRef(false);
  const sessionIdRef = useRef(0);
  const requestIdRef = useRef(0);
  const hydratedRef = useRef(false);
  const inputId = useId();
  const abortRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const stickToBottomRef = useRef(true);
  const validProjectSlugsRef = useRef<Set<string> | null>(null);
  const markdownComponents = useMemo(
    () => createMarkdownComponents(locale, () => validProjectSlugsRef.current),
    [locale]
  );

  // Restore active-tab session memory (never persisted beyond tab session)
  useEffect(() => {
    sessionIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    hydratedRef.current = false;

    setMessages([]);
    setFollowUpSuggestions([]);
    setContextProjects([]);
    setErrorMsg(null);
    setIsLoading(false);
    setActiveAssistantId(null);
    lastFailedQueryRef.current = null;

    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (raw !== null) {
        const sanitized = sanitizeStoredSession(raw);
        if (sanitized.valid) {
          setMessages(sanitized.messages);
          setFollowUpSuggestions(sanitized.followUps);
          setContextProjects(sanitized.contextProjects);
          onContextProjectsChange?.(sanitized.contextProjects);
          const lastWithSources = [...sanitized.messages]
            .reverse()
            .find((m) => m.role === "assistant" && m.sources && m.sources.length > 0);
          onSourcesChange?.(lastWithSources?.sources ?? []);
        } else {
          window.sessionStorage.removeItem(storageKey);
          onContextProjectsChange?.([]);
          onSourcesChange?.([]);
        }
      } else {
        onContextProjectsChange?.([]);
        onSourcesChange?.([]);
      }
    } catch {
      // sessionStorage may be unavailable in restricted contexts
    } finally {
      hydratedRef.current = true;
    }

    return () => {
      sessionIdRef.current += 1;
      abortRef.current?.abort();
      abortRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  // Persist active-tab conversation state (cleared immediately on New Conversation)
  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      const nonEmptyMessages = messages
        .filter((m) => m.content.trim().length > 0)
        .slice(-16);
      if (nonEmptyMessages.length === 0) {
        window.sessionStorage.removeItem(storageKey);
      } else {
        window.sessionStorage.setItem(
          storageKey,
          JSON.stringify({
            version: 1,
            messages: nonEmptyMessages,
            followUps: followUpSuggestions.slice(0, 3),
            contextProjects: contextProjects.slice(0, 6),
          })
        );
      }
    } catch {
      // Ignore quota / privacy mode errors
    }
  }, [messages, followUpSuggestions, contextProjects, storageKey]);

  const updateStage = (next: AssistantStage) => {
    setStage(next);
    onStageChange?.(next);
  };

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !stickToBottomRef.current) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "auto" });
  }, [messages, isLoading]);

  const sendQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || isLoading || inFlightRef.current) return;
    inFlightRef.current = true;

    setErrorMsg(null);
    lastFailedQueryRef.current = null;
    const priorFailed = failedTurnRef.current;
    failedTurnRef.current = null;
    setFollowUpSuggestions([]);
    onRetrievalMetaChange?.(null);
    onSourcesChange?.([]);
    stickToBottomRef.current = true;

    const baseMessages = priorFailed
      ? messages.filter(
          (m) => m.id !== priorFailed.userId && m.id !== priorFailed.assistantId
        )
      : messages;

    const userMsg: ChatMessageItem = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };
    const assistantId = `a-${Date.now() + 1}`;
    const nextHistory = [...baseMessages, userMsg];

    setMessages([
      ...nextHistory,
      { id: assistantId, role: "assistant", content: "", sources: [] },
    ]);
    setActiveAssistantId(assistantId);
    setInput("");
    setIsLoading(true);
    updateStage("retrieving");

    const controller = new AbortController();
    abortRef.current = controller;
    const reqSession = sessionIdRef.current;
    const reqId = ++requestIdRef.current;
    const isStaleRequest = () => sessionIdRef.current !== reqSession;
    let sawFirstToken = false;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          locale,
          ...(projectContext?.slug ? { projectSlug: projectContext.slug } : {}),
          ...(contextProjects.length > 0
            ? { contextProjects: contextProjects.slice(0, 6) }
            : {}),
          messages: buildOutgoingChatHistory(nextHistory),
        }),
      });

      if (isStaleRequest()) return;

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          code?: string;
          message?: string;
          retrievedSources?: SourceCitation[];
        };

        if (isStaleRequest()) return;

        if (response.status === 503 && data.code === "AI_NOT_CONFIGURED") {
          const sources = data.retrievedSources ?? [];
          onSourcesChange?.(sources);
          updateStage("complete");
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: data.message ?? dict.assistantPage.configRequiredShort,
                    sources,
                    isStatusNotice: true,
                  }
                : m
            )
          );
          return;
        }

        // Remove both the empty assistant slot and the paired failed user prompt so Retry won't duplicate it
        setMessages((prev) =>
          prev.filter((m) => m.id !== assistantId && m.id !== userMsg.id)
        );
        lastFailedQueryRef.current = trimmed;
        updateStage("error");
        setErrorMsg(
          data.message ??
            (locale === "tr"
              ? "İstek tamamlanamadı. Lütfen tekrar deneyin."
              : "Could not complete request. Please try again.")
        );
        return;
      }

      if (!response.body) {
        throw new Error("Missing response stream");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let currentEvent = "";
      let didCompleteAsBlocked = false;
      let hadErrorEvent = false;

      while (true) {
        const { done, value } = await reader.read();
        if (isStaleRequest()) {
          void reader.cancel().catch(() => undefined);
          return;
        }
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const rawLine of lines) {
          if (isStaleRequest()) return;
          const line = rawLine.trimEnd();
          if (line.startsWith("event:")) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;
            try {
              const payload = JSON.parse(jsonStr);
              if (
                currentEvent === "atlas_meta" &&
                payload &&
                typeof payload === "object"
              ) {
                const atlasPayload = payload as {
                  validSlugs?: unknown;
                  verifiedLinks?: unknown;
                };
                if (Array.isArray(atlasPayload.validSlugs)) {
                  validProjectSlugsRef.current = new Set(
                    atlasPayload.validSlugs
                      .filter((s): s is string => typeof s === "string")
                      .map((s) => s.toLowerCase())
                  );
                }
                if (Array.isArray(atlasPayload.verifiedLinks)) {
                  const safeLinks = atlasPayload.verifiedLinks
                    .filter(
                      (l): l is { label: string; url: string } =>
                        Boolean(l) &&
                        typeof l === "object" &&
                        typeof (l as { label?: unknown }).label === "string" &&
                        typeof (l as { url?: unknown }).url === "string" &&
                        (l as { url: string }).url.startsWith("/") &&
                        !(l as { url: string }).url.startsWith("//")
                    )
                    .slice(0, 6);
                  if (safeLinks.length > 0) {
                    setMessages((prev) =>
                      prev.map((m) =>
                        m.id === assistantId
                          ? { ...m, verifiedLinks: safeLinks }
                          : m
                      )
                    );
                  }
                }
              } else if (currentEvent === "sources" && Array.isArray(payload)) {
                const sources = payload as SourceCitation[];
                onSourcesChange?.(sources);
                if (sources.length > 0 && !sawFirstToken) {
                  updateStage("grounding");
                }
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, sources } : m
                  )
                );
              } else if (
                currentEvent === "delta" &&
                typeof payload?.text === "string"
              ) {
                if (!sawFirstToken) {
                  sawFirstToken = true;
                  updateStage("streaming");
                }
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: `${m.content}${payload.text}` }
                      : m
                  )
                );
              } else if (currentEvent === "done" && payload && typeof payload === "object") {
                failedTurnRef.current = null;
                const meta = payload as RetrievalMeta & {
                  blocked?: boolean;
                  truncated?: boolean;
                  resolvedProjects?: string[];
                  followUpSuggestions?: string[];
                };
                if (meta.truncated === true) {
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === assistantId ? { ...m, truncated: true } : m
                    )
                  );
                }
                if (Array.isArray(meta.resolvedProjects)) {
                  const nextProjects = meta.resolvedProjects.slice(0, 6);
                  setContextProjects(nextProjects);
                  onContextProjectsChange?.(nextProjects);
                }
                if (Array.isArray(meta.followUpSuggestions)) {
                  setFollowUpSuggestions(meta.followUpSuggestions.slice(0, 3));
                }
                if (meta.blocked) {
                  didCompleteAsBlocked = true;
                  updateStage("blocked");
                } else {
                  onRetrievalMetaChange?.({
                    provider: meta.provider,
                    model: meta.model,
                    retrievalMode: meta.retrievalMode,
                  });
                }
              } else if (
                currentEvent === "error" &&
                typeof payload?.message === "string"
              ) {
                hadErrorEvent = true;
                lastFailedQueryRef.current = trimmed;
                if (!sawFirstToken) {
                  setMessages((prev) =>
                    prev.filter((m) => m.id !== assistantId && m.id !== userMsg.id)
                  );
                  failedTurnRef.current = null;
                } else {
                  failedTurnRef.current = { userId: userMsg.id, assistantId };
                }
                updateStage("error");
                setErrorMsg(payload.message);
              }
            } catch {
              // Ignore malformed partial SSE line
            }
          }
        }
      }

      if (isStaleRequest()) return;

      if (!didCompleteAsBlocked && !hadErrorEvent) {
        updateStage("complete");
      }
    } catch (err) {
      if (isStaleRequest()) return;

      if ((err as Error).name === "AbortError") {
        setMessages((prev) =>
          prev.filter((m) => !(m.id === assistantId && !m.content.trim()))
        );
        updateStage("complete");
      } else {
        if (!sawFirstToken) {
          setMessages((prev) =>
            prev.filter((m) => m.id !== assistantId && m.id !== userMsg.id)
          );
          failedTurnRef.current = null;
        } else {
          failedTurnRef.current = { userId: userMsg.id, assistantId };
        }
        lastFailedQueryRef.current = trimmed;
        updateStage("error");
        setErrorMsg(
          locale === "tr"
            ? "Bağlantı hatası oluştu. Lütfen tekrar deneyin."
            : "Network error while contacting Ask Arif AI."
        );
      }
    } finally {
      inFlightRef.current = false;
      if (requestIdRef.current === reqId) {
        abortRef.current = null;
        setActiveAssistantId(null);
        setIsLoading(false);
      }
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void sendQuestion(input);
  };

  const renderSourceCard = (source: SourceCitation) => {
    const Icon = getSourceIcon(source.sourceType);
    const typeLabel =
      dict.assistantPage.sourceTypes[source.sourceType] ?? source.sourceType;
    const isExternal = source.publicUrl.startsWith("http");
    const href = isExternal
      ? source.publicUrl
      : toSafeInternalHref(locale, source.publicUrl);
    const metaSubline =
      source.repository && source.filePath
        ? `${source.repository} · ${source.filePath}`
        : source.repository || source.filePath || source.publicUrl;

    const cardClass =
      "group flex min-w-0 flex-col justify-between gap-2 border border-[var(--hairline-dark)] bg-obsidian/90 p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-periwinkle/80 hover:bg-obsidian focus-visible:border-periwinkle";

    const cardInner = (
      <>
        <div className="flex items-start justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-periwinkle">
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{typeLabel}</span>
          </span>
          <ArrowUpRight
            className="h-3.5 w-3.5 shrink-0 text-silver/70 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-periwinkle"
            aria-hidden="true"
          />
        </div>
        <div className="min-w-0 space-y-1">
          <p className="break-words text-xs font-semibold leading-snug text-paper group-hover:text-periwinkle">
            {source.sourceTitle}
          </p>
          <p className="truncate font-mono text-[10.5px] text-silver/75">
            {metaSubline}
          </p>
        </div>
      </>
    );

    const matchProjectSlug = source.publicUrl.match(/\/projects\/([a-z0-9-]+)$/i)?.[1];
    const matchingLabDemo = matchProjectSlug
      ? getLabDemoByProjectSlug(matchProjectSlug)
      : undefined;

    const cardWithLab = (cardNode: React.ReactNode) =>
      matchingLabDemo ? (
        <div
          key={`${source.publicUrl}-${source.sourceTitle}`}
          className="flex flex-col gap-1"
        >
          {cardNode}
          <Link
            href={`${localePath(locale, "/lab")}?demo=${matchingLabDemo.id}`}
            className="inline-flex w-fit items-center gap-1 border border-periwinkle/35 bg-obsidian px-2 py-0.5 text-[10.5px] font-medium text-periwinkle hover:border-periwinkle hover:bg-periwinkle/15"
          >
            <span>{dict.labPage.openInLabLabel}</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        cardNode
      );

    if (isExternal) {
      return cardWithLab(
        <a
          key={`${source.publicUrl}-${source.sourceTitle}`}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          onMouseEnter={() => onHoverSourceChange?.(source.publicUrl)}
          onMouseLeave={() => onHoverSourceChange?.(null)}
          onFocus={() => onHoverSourceChange?.(source.publicUrl)}
          onBlur={() => onHoverSourceChange?.(null)}
          className={cardClass}
        >
          {cardInner}
        </a>
      );
    }

    return cardWithLab(
      <Link
        key={`${source.publicUrl}-${source.sourceTitle}`}
        href={href}
        onMouseEnter={() => onHoverSourceChange?.(source.publicUrl)}
        onMouseLeave={() => onHoverSourceChange?.(null)}
        onFocus={() => onHoverSourceChange?.(source.publicUrl)}
        onBlur={() => onHoverSourceChange?.(null)}
        className={cardClass}
      >
        {cardInner}
      </Link>
    );
  };

  const handleNewConversation = () => {
    sessionIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
    setActiveAssistantId(null);
    setMessages([]);
    setInput("");
    setErrorMsg(null);
    setFollowUpSuggestions([]);
    setContextProjects([]);
    lastFailedQueryRef.current = null;
    failedTurnRef.current = null;
    inFlightRef.current = false;
    try {
      window.sessionStorage.removeItem(storageKey);
    } catch {
      // Ignore
    }
    onSourcesChange?.([]);
    onContextProjectsChange?.([]);
    onRetrievalMetaChange?.(null);
    updateStage("idle");
  };

  const handleCopyAnswer = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Ignore clipboard denial in restricted browsers
    }
  };

  const suggestedQuestions = projectContext?.suggestedQuestions
    ? projectContext.suggestedQuestions
    : promptMode === "recruiter"
      ? dict.assistantPage.recruiterQuestions
      : dict.home.assistantSection.suggestedQuestions;

  const hasMessages = messages.length > 0;

  return (
    <div
      data-rag-console="true"
      className="flex w-full min-w-0 flex-col overflow-hidden border border-[var(--hairline-dark)] bg-obsidian p-5 shadow-[0_24px_80px_-40px_rgba(0,0,0,0.85)] sm:p-7"
    >
      {!aiConfigured ? (
        <div
          role="status"
          className="mb-5 border-l-2 border-periwinkle bg-graphite/80 p-3.5 text-xs leading-relaxed text-silver"
        >
          <span className="font-semibold text-paper">
            {dict.assistantPage.statusNoticeTitle}:{" "}
          </span>
          {dict.assistantPage.configRequiredShort}
        </div>
      ) : null}

      {/* Suggested questions (General vs Recruiter mode tabs + rich 2-column grid before conversation starts) */}
      <div className="mb-5 border-b border-[var(--hairline-dark)] pb-5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-medium text-periwinkle">
              {dict.home.assistantSection.suggestedHeading}
            </p>
            {!projectContext ? (
              <div
                role="tablist"
                aria-label="Prompt category"
                className="inline-flex border border-[var(--hairline-dark)] bg-graphite/60 p-0.5 text-[11px]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={promptMode === "general"}
                  onClick={() => setPromptMode("general")}
                  className={`px-2 py-0.5 transition-colors ${
                    promptMode === "general"
                      ? "bg-paper font-semibold text-ink"
                      : "text-silver hover:text-paper"
                  }`}
                >
                  {dict.assistantPage.generalModeTab}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={promptMode === "recruiter"}
                  onClick={() => setPromptMode("recruiter")}
                  className={`px-2 py-0.5 transition-colors ${
                    promptMode === "recruiter"
                      ? "bg-paper font-semibold text-ink"
                      : "text-silver hover:text-paper"
                  }`}
                >
                  {dict.assistantPage.recruiterModeTab}
                </button>
              </div>
            ) : null}
          </div>
          {!hasMessages ? (
            <span className="hidden font-mono text-[11px] text-silver/70 sm:inline">
              RAG · {locale.toUpperCase()}
            </span>
          ) : (
            <button
              type="button"
              data-testid="new-conversation-button"
              onClick={handleNewConversation}
              className="inline-flex items-center gap-1.5 border border-[var(--hairline-dark)] px-2.5 py-1 text-[11px] font-medium text-silver transition-colors hover:border-periwinkle hover:text-periwinkle"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{dict.assistantPage.newConversationButton}</span>
            </button>
          )}
        </div>

        {!hasMessages ? (
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-silver">
              {dict.assistantPage.emptyPromptHint}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {suggestedQuestions.map((question) => (
                <button
                  key={question}
                  type="button"
                  disabled={isLoading}
                  onClick={() => void sendQuestion(question)}
                  className="group flex items-center justify-between gap-3 border border-[var(--hairline-dark)] bg-graphite/45 px-3.5 py-2.5 text-left text-xs leading-snug text-silver transition-all duration-200 hover:border-periwinkle/70 hover:bg-graphite hover:text-paper disabled:opacity-50"
                >
                  <span>{question}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 text-silver/50 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-periwinkle"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="ai-chat-scroll flex w-full min-w-0 gap-2 overflow-x-auto pb-1.5">
            {suggestedQuestions.map((question) => (
              <button
                key={question}
                type="button"
                disabled={isLoading}
                onClick={() => void sendQuestion(question)}
                className="shrink-0 border border-[var(--hairline-dark)] bg-graphite/35 px-3 py-1.5 text-left text-xs text-silver transition-colors hover:border-periwinkle/75 hover:text-paper disabled:opacity-50"
              >
                {question}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Session messages with custom refined scrollbar */}
      {hasMessages ? (
        <div
          ref={scrollContainerRef}
          onScroll={(event) => {
            const el = event.currentTarget;
            const distanceFromBottom =
              el.scrollHeight - el.scrollTop - el.clientHeight;
            stickToBottomRef.current = distanceFromBottom < 48;
          }}
          aria-live="polite"
          className={`ai-chat-scroll mb-5 space-y-4 overflow-y-auto pr-2 ${
            compact ? "max-h-[340px]" : "max-h-[480px]"
          }`}
        >
          {messages.map((msg) => {
            const isStreamingThisMessage =
              isLoading && msg.id === activeAssistantId;

            return (
              <div
                key={msg.id}
                className={`ai-stream-fade min-w-0 border p-4 sm:p-5 ${
                  msg.role === "user"
                    ? "ml-auto max-w-[92%] border-periwinkle/45 bg-graphite/80 text-paper"
                    : "border-[var(--hairline-dark)] bg-graphite/40 text-paper"
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-periwinkle">
                    {msg.role === "user"
                      ? dict.assistantPage.visitorLabel
                      : "Ask Arif AI"}
                  </span>
                  <div className="flex items-center gap-2">
                    {isStreamingThisMessage ? (
                      <span className="font-mono text-[11px] text-silver/80">
                        {msg.content
                          ? dict.assistantPage.stageStreaming
                          : dict.assistantPage.stageRetrieving}
                      </span>
                    ) : null}
                    {msg.role === "assistant" &&
                    msg.content &&
                    !isStreamingThisMessage ? (
                      <button
                        type="button"
                        onClick={() => void handleCopyAnswer(msg.id, msg.content)}
                        aria-label={
                          copiedId === msg.id
                            ? dict.assistantPage.copiedLabel
                            : dict.assistantPage.copyAnswerLabel
                        }
                        className="inline-flex items-center gap-1 border border-[var(--hairline-dark)] px-2 py-0.5 text-[11px] text-silver transition-colors hover:border-periwinkle hover:text-periwinkle"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="h-3 w-3 text-periwinkle" aria-hidden="true" />
                            <span className="text-periwinkle">{dict.assistantPage.copiedLabel}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            <span>{dict.assistantPage.copyAnswerLabel}</span>
                          </>
                        )}
                      </button>
                    ) : null}
                  </div>
                </div>

                {msg.content ? (
                  <div className="min-w-0 max-w-[68ch] break-words text-[15px] leading-relaxed text-paper/95">
                    <ReactMarkdown
                      rehypePlugins={[rehypeSanitize]}
                      components={markdownComponents}
                    >
                      {msg.content}
                    </ReactMarkdown>
                    {isStreamingThisMessage ? (
                      <span className="ai-cursor" aria-hidden="true">
                        ▍
                      </span>
                    ) : null}
                  </div>
                ) : (
                  <div className="space-y-2.5 py-1">
                    <div className="relative h-[2px] w-40 overflow-hidden bg-[var(--hairline-dark)]">
                      <div className="ai-rag-sweep h-full w-1/2 bg-periwinkle" />
                    </div>
                    <p className="text-xs text-silver">
                      {stage === "grounding"
                        ? dict.assistantPage.stageGrounding
                        : dict.assistantPage.thinkingLabel}
                    </p>
                  </div>
                )}

                {msg.truncated ? (
                  <p
                    data-testid="chat-truncated-badge"
                    className="mt-2 inline-flex border border-amber-300/50 bg-amber-950/25 px-2.5 py-1 text-[11px] text-amber-200"
                  >
                    {locale === "tr"
                      ? "Kısmi yanıt (uzunluk sınırına ulaşıldı)"
                      : "Partial answer (reached length limit)"}
                  </p>
                ) : null}

                {msg.verifiedLinks && msg.verifiedLinks.length > 0 ? (
                  <div
                    data-testid="chat-verified-links"
                    className="mt-3 flex flex-wrap gap-2"
                  >
                    {msg.verifiedLinks.map((link) => (
                      <Link
                        key={link.url}
                        href={link.url}
                        className="inline-flex items-center gap-1.5 border border-periwinkle/55 bg-periwinkle/10 px-3 py-1.5 text-xs font-medium text-periwinkle transition-colors hover:bg-periwinkle hover:text-obsidian"
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                ) : null}

                {msg.sources && msg.sources.length > 0 ? (
                  <div className="mt-4 border-t border-[var(--hairline-dark)] pt-3.5">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-silver">
                        {dict.assistantPage.sourcesLabel}
                      </p>
                      <span className="font-mono text-[11px] text-periwinkle/80 tabular-nums">
                        {msg.sources.length}
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {msg.sources.map(renderSourceCard)}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}

      {!isLoading && followUpSuggestions.length > 0 && hasMessages ? (
        <div className="mb-4 space-y-2 border-t border-[var(--hairline-dark)] pt-3">
          <p className="text-[11px] font-medium text-periwinkle">
            {dict.assistantPage.followUpHeading}
          </p>
          <div className="flex flex-wrap gap-2">
            {followUpSuggestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void sendQuestion(q)}
                className="border border-periwinkle/35 bg-graphite/45 px-3 py-1.5 text-left text-xs text-silver transition-colors hover:border-periwinkle hover:text-paper"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 border border-red-400/50 bg-red-950/30 p-3 text-xs leading-relaxed text-red-200"
        >
          <span>{errorMsg}</span>
          {lastFailedQueryRef.current ? (
            <button
              type="button"
              onClick={() => {
                const retryText = lastFailedQueryRef.current;
                if (retryText) void sendQuestion(retryText);
              }}
              className="inline-flex shrink-0 items-center gap-1.5 border border-red-300/60 px-2.5 py-1 font-medium text-red-100 hover:bg-red-900/50"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              <span>{dict.assistantPage.retryButton}</span>
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Input form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
        <label htmlFor={inputId} className="sr-only">
          {dict.assistantPage.inputLabel}
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex flex-1">
            <input
              id={inputId}
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={500}
              autoComplete="off"
              placeholder={dict.assistantPage.inputPlaceholder}
              className="min-w-0 flex-1 border border-[var(--hairline-dark)] bg-graphite px-4 py-3 pr-14 text-sm text-paper placeholder:text-silver/60 focus:border-periwinkle focus:outline-none"
            />
            {input.length > 320 ? (
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[11px] text-silver/70 tabular-nums">
                {input.length}/500
              </span>
            ) : null}
          </div>
          <div className="flex shrink-0 gap-2">
            {isLoading ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 border border-periwinkle px-4 py-3 text-sm font-medium text-periwinkle transition-colors hover:bg-periwinkle/15 sm:flex-none"
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dict.assistantPage.stopButton}</span>
              </button>
            ) : (
              <button
                type="submit"
                data-testid="ask-submit-button"
                disabled={!input.trim() || isLoading}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 bg-periwinkle px-5 py-3 text-sm font-semibold text-obsidian transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
              >
                <span>{dict.home.assistantSection.sendLabel}</span>
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
            {hasMessages && !isLoading ? (
              <button
                type="button"
                onClick={handleNewConversation}
                aria-label={dict.assistantPage.newConversationButton}
                title={dict.assistantPage.newConversationButton}
                className="inline-flex items-center justify-center border border-[var(--hairline-dark)] px-3 py-3 text-silver transition-colors hover:border-paper hover:text-paper"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
        <p className="text-[11px] text-silver/70">
          {dict.assistantPage.sessionOnlyHint}
        </p>
      </form>
    </div>
  );
}
