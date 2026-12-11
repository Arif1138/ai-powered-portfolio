"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Send } from "lucide-react";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";

interface AssistantPreviewShellProps {
  locale: Locale;
  dict: Dictionary;
}

export function AssistantPreviewShell({ locale, dict }: AssistantPreviewShellProps) {
  const [query, setQuery] = useState(
    dict.home.assistantSection.suggestedQuestions[0] ?? ""
  );
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!query.trim()) return;
    setSubmittedNotice(true);
  };

  return (
    <div className="border border-[var(--hairline-dark)] bg-obsidian p-6 sm:p-8">
      <div className="mb-6 space-y-2 border-b border-[var(--hairline-dark)] pb-5">
        <p className="text-xs font-medium text-periwinkle">
          {dict.home.assistantSection.suggestedHeading}
        </p>
        <div className="flex flex-wrap gap-2">
          {dict.home.assistantSection.suggestedQuestions.map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => {
                setQuery(question);
                setSubmittedNotice(false);
              }}
              className={`border px-3 py-1.5 text-left text-xs transition-colors ${
                query === question
                  ? "border-periwinkle bg-periwinkle/15 text-paper"
                  : "border-[var(--hairline-dark)] text-silver hover:border-paper/40 hover:text-paper"
              }`}
            >
              {question}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <label htmlFor="home-assistant-input" className="sr-only">
          {dict.assistantPage.inputLabel}
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="home-assistant-input"
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            maxLength={500}
            autoComplete="off"
            placeholder={dict.home.assistantSection.inputPlaceholder}
            className="min-w-0 flex-1 border border-[var(--hairline-dark)] bg-graphite px-4 py-3 text-sm text-paper placeholder:text-silver/60 focus:border-periwinkle focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 bg-periwinkle px-5 py-3 text-sm font-semibold text-obsidian transition-opacity hover:opacity-90"
          >
            <span>{dict.home.assistantSection.sendLabel}</span>
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </form>

      <div
        aria-live="polite"
        className="mt-5 border-l-2 border-periwinkle/60 bg-graphite/70 p-4 text-sm"
      >
        <p className="font-medium text-paper">
          {dict.home.assistantSection.phase2NoticeTitle}
        </p>
        <p className="mt-1 text-silver">
          {submittedNotice
            ? dict.home.assistantSection.phase2NoticeBody
            : dict.home.assistantSection.phase2NoticeBody}
        </p>
        <div className="mt-3">
          <Link
            href={localePath(locale, "/assistant")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-periwinkle hover:underline"
          >
            <span>{dict.home.assistantSection.openFullAssistant}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
