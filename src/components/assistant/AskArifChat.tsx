"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowUpRight, RotateCcw, Send, Square } from "lucide-react";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import type { SourceCitation } from "@/lib/rag/types";

interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceCitation[];
  isStatusNotice?: boolean;
}

interface AskArifChatProps {
  locale: Locale;
  dict: Dictionary;
  aiConfigured: boolean;
  compact?: boolean;
}

export function AskArifChat({
  locale,
  dict,
  aiConfigured,
  compact = false,
}: AskArifChatProps) {
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const sendQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || isLoading) return;

    setErrorMsg(null);
    const userMsg: ChatMessageItem = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };
    const assistantId = `a-${Date.now() + 1}`;
    const nextHistory = [...messages, userMsg];

    setMessages([
      ...nextHistory,
      { id: assistantId, role: "assistant", content: "", sources: [] },
    ]);
    setInput("");
    setIsLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          locale,
          messages: nextHistory.slice(-10).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          code?: string;
          message?: string;
          retrievedSources?: SourceCitation[];
        };

        if (response.status === 503 && data.code === "AI_NOT_CONFIGURED") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: data.message ?? dict.assistantPage.configRequiredShort,
                    sources: data.retrievedSources ?? [],
                    isStatusNotice: true,
                  }
                : m
            )
          );
          return;
        }

        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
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

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const rawLine of lines) {
          const line = rawLine.trimEnd();
          if (line.startsWith("event:")) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;
            try {
              const payload = JSON.parse(jsonStr);
              if (currentEvent === "sources" && Array.isArray(payload)) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, sources: payload as SourceCitation[] }
                      : m
                  )
                );
              } else if (
                currentEvent === "delta" &&
                typeof payload?.text === "string"
              ) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: `${m.content}${payload.text}` }
                      : m
                  )
                );
              } else if (
                currentEvent === "error" &&
                typeof payload?.message === "string"
              ) {
                setErrorMsg(payload.message);
              }
            } catch {
              // Ignore malformed partial SSE line
            }
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        setErrorMsg(
          locale === "tr"
            ? "Bağlantı hatası oluştu. Lütfen tekrar deneyin."
            : "Network error while contacting Ask Arif AI."
        );
      }
    } finally {
      abortRef.current = null;
      setIsLoading(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void sendQuestion(input);
  };

  const renderCitationLink = (source: SourceCitation) => {
    const isExternal = source.publicUrl.startsWith("http");
    const href = isExternal
      ? source.publicUrl
      : localePath(locale, source.publicUrl);

    if (isExternal) {
      return (
        <a
          key={`${source.publicUrl}-${source.sourceTitle}`}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 border border-[var(--hairline-dark)] bg-obsidian px-2.5 py-1 text-xs text-periwinkle hover:border-periwinkle"
        >
          <span>{source.sourceTitle}</span>
          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
        </a>
      );
    }

    return (
      <Link
        key={`${source.publicUrl}-${source.sourceTitle}`}
        href={href}
        className="inline-flex items-center gap-1 border border-[var(--hairline-dark)] bg-obsidian px-2.5 py-1 text-xs text-periwinkle hover:border-periwinkle"
      >
        <span>{source.sourceTitle}</span>
        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
      </Link>
    );
  };

  return (
    <div className="flex flex-col border border-[var(--hairline-dark)] bg-obsidian p-5 sm:p-7">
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

      {/* Suggested questions */}
      <div className="mb-5 space-y-2 border-b border-[var(--hairline-dark)] pb-4">
        <p className="text-xs font-medium text-periwinkle">
          {dict.home.assistantSection.suggestedHeading}
        </p>
        <div className="flex flex-wrap gap-2">
          {dict.home.assistantSection.suggestedQuestions.map((question) => (
            <button
              key={question}
              type="button"
              disabled={isLoading}
              onClick={() => void sendQuestion(question)}
              className="border border-[var(--hairline-dark)] px-3 py-1.5 text-left text-xs text-silver transition-colors hover:border-periwinkle hover:text-paper disabled:opacity-50"
            >
              {question}
            </button>
          ))}
        </div>
      </div>

      {/* Session messages */}
      {messages.length > 0 ? (
        <div
          aria-live="polite"
          className={`mb-5 space-y-4 overflow-y-auto pr-1 ${
            compact ? "max-h-[300px]" : "max-h-[460px]"
          }`}
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`border p-4 text-sm ${
                msg.role === "user"
                  ? "border-periwinkle/45 bg-graphite/70 text-paper"
                  : "border-[var(--hairline-dark)] bg-graphite/35 text-paper"
              }`}
            >
              <p className="mb-1.5 font-mono text-[11px] text-periwinkle">
                {msg.role === "user" ? "Visitor" : "Ask Arif AI"}
              </p>
              {msg.content ? (
                <div className="prose prose-invert prose-sm max-w-none leading-relaxed text-paper/95">
                  <ReactMarkdown rehypePlugins={[rehypeSanitize]}>
                    {msg.content}
                  </ReactMarkdown>
                </div>
              ) : (
                <p className="text-xs text-silver">
                  {dict.assistantPage.thinkingLabel}
                </p>
              )}

              {msg.sources && msg.sources.length > 0 ? (
                <div className="mt-4 border-t border-[var(--hairline-dark)] pt-3">
                  <p className="mb-2 text-[11px] font-medium text-silver">
                    {dict.assistantPage.sourcesLabel}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {msg.sources.map(renderCitationLink)}
                  </div>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          className="mb-4 border border-red-400/50 bg-red-950/30 p-3 text-xs text-red-200"
        >
          {errorMsg}
        </div>
      ) : null}

      {/* Input form */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <label htmlFor={`assistant-input-${compact ? "compact" : "full"}`} className="sr-only">
          {dict.assistantPage.inputLabel}
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id={`assistant-input-${compact ? "compact" : "full"}`}
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={500}
            autoComplete="off"
            placeholder={dict.assistantPage.inputPlaceholder}
            className="min-w-0 flex-1 border border-[var(--hairline-dark)] bg-graphite px-4 py-3 text-sm text-paper placeholder:text-silver/60 focus:border-periwinkle focus:outline-none"
          />
          <div className="flex gap-2">
            {isLoading ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="inline-flex items-center justify-center gap-2 border border-periwinkle px-4 py-3 text-sm font-medium text-periwinkle"
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="inline-flex items-center justify-center gap-2 bg-periwinkle px-5 py-3 text-sm font-semibold text-obsidian transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>{dict.home.assistantSection.sendLabel}</span>
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
            {messages.length > 0 && !isLoading ? (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setErrorMsg(null);
                }}
                aria-label={dict.assistantPage.clearButton}
                className="inline-flex items-center justify-center border border-[var(--hairline-dark)] px-3 py-3 text-silver hover:border-paper hover:text-paper"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      </form>
    </div>
  );
}
