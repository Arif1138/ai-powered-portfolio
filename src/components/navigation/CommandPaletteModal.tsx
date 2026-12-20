"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Compass,
  FileDown,
  FlaskConical,
  FolderGit2,
  Search,
  X,
} from "lucide-react";
import { HighlightText } from "@/components/projects/HighlightText";
import {
  buildCommandPaletteItems,
  filterCommandPaletteItems,
  type CommandItemGroup,
  type CommandPaletteItem,
} from "@/lib/projects/command-index";
import { LOCALE_COOKIE_NAME, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import { announceModalOpen, subscribeModalOpen } from "@/lib/ui/modal-bus";

interface CommandPaletteModalProps {
  locale: Locale;
  dict: Dictionary;
  currentNormalizedPath: string;
  onClose: () => void;
}

const GROUP_ORDER: readonly CommandItemGroup[] = [
  "projects",
  "lab",
  "navigation",
  "actions",
];

function GroupIcon({ group }: { group: CommandItemGroup }) {
  switch (group) {
    case "projects":
      return <FolderGit2 className="h-4 w-4 shrink-0 text-periwinkle" aria-hidden="true" />;
    case "lab":
      return <FlaskConical className="h-4 w-4 shrink-0 text-periwinkle" aria-hidden="true" />;
    case "actions":
      return <FileDown className="h-4 w-4 shrink-0 text-silver" aria-hidden="true" />;
    default:
      return <Compass className="h-4 w-4 shrink-0 text-silver" aria-hidden="true" />;
  }
}

export default function CommandPaletteModal({
  locale,
  dict,
  currentNormalizedPath,
  onClose,
}: CommandPaletteModalProps) {
  const router = useRouter();
  const cDict = dict.commandPalette;
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const allItems = useMemo(
    () => buildCommandPaletteItems(locale, dict, currentNormalizedPath),
    [locale, dict, currentNormalizedPath]
  );

  const flatResults = useMemo(
    () => filterCommandPaletteItems(allItems, query, dict),
    [allItems, query, dict]
  );

  const grouped = useMemo(() => {
    const map = new Map<CommandItemGroup, { item: CommandPaletteItem; flatIdx: number }[]>();
    flatResults.forEach((item, flatIdx) => {
      const bucket = map.get(item.group) ?? [];
      bucket.push({ item, flatIdx });
      map.set(item.group, bucket);
    });
    return GROUP_ORDER.filter((g) => (map.get(g)?.length ?? 0) > 0).map((g) => ({
      group: g,
      entries: map.get(g)!,
    }));
  }, [flatResults]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    announceModalOpen("command-palette");
    inputRef.current?.focus();
    const unsub = subscribeModalOpen("command-palette", () => onClose());
    return () => unsub();
  }, [onClose]);

  const selectItem = (item: CommandPaletteItem) => {
    if (item.id === "action:switch-locale") {
      const nextLocale = locale === "en" ? "tr" : "en";
      document.cookie = `${LOCALE_COOKIE_NAME}=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
    }
    onClose();
    if (item.external) {
      window.open(item.href, "_blank", "noopener,noreferrer");
      return;
    }
    router.push(item.href);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (flatResults.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatResults.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatResults.length) % flatResults.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = flatResults[activeIndex];
      if (target) selectItem(target);
    }
  };

  const activeItem = flatResults[activeIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={cDict.dialogLabel}
      data-testid="command-palette-dialog"
      className="fixed inset-0 z-50 flex items-start justify-center bg-obsidian/80 p-3 pt-[10vh] backdrop-blur-xs sm:p-6 sm:pt-[12vh]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="flex max-h-[76dvh] w-full max-w-2xl flex-col overflow-hidden border border-periwinkle/55 bg-obsidian shadow-2xl">
        {/* Search Input Header */}
        <div className="flex items-center gap-3 border-b border-[var(--hairline-dark)] bg-graphite px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-periwinkle" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-listbox"
            aria-activedescendant={
              activeItem ? `cmd-opt-${activeItem.id}` : undefined
            }
            data-testid="command-palette-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={cDict.placeholder}
            className="min-h-[36px] flex-1 bg-transparent text-sm text-paper placeholder:text-silver/65 focus:outline-none sm:text-base"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={cDict.closeLabel}
            className="inline-flex h-8 w-8 items-center justify-center border border-[var(--hairline-dark)] text-silver hover:border-periwinkle hover:text-paper"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Grouped Listbox */}
        <div
          id="command-palette-listbox"
          role="listbox"
          aria-label={cDict.dialogLabel}
          className="flex-1 overflow-y-auto p-2"
        >
          {grouped.length === 0 ? (
            <div className="space-y-1 p-8 text-center">
              <p className="font-display text-base font-semibold text-paper">
                {cDict.emptyTitle}
              </p>
              <p className="text-xs text-silver">{cDict.emptyBody}</p>
            </div>
          ) : (
            grouped.map(({ group, entries }) => (
              <div key={group} className="mb-3 last:mb-0">
                <div className="px-3 py-1.5 text-[11px] font-medium text-silver">
                  {cDict.groups[group]}
                </div>
                {entries.map(({ item, flatIdx }) => {
                  const isActive = flatIdx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      id={`cmd-opt-${item.id}`}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(flatIdx)}
                      onClick={() => selectItem(item)}
                      className={`flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors ${
                        isActive
                          ? "bg-periwinkle/15 text-paper outline outline-1 outline-periwinkle/60"
                          : "text-silver hover:bg-graphite/60"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <GroupIcon group={item.group} />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-paper">
                            <HighlightText text={item.title} query={query} />
                          </div>
                          <div className="truncate text-xs text-silver">
                            {item.subtitle}
                          </div>
                          {item.matchReasonLabel ? (
                            <div className="truncate text-[11px] text-periwinkle">
                              {cDict.matchPrefix}: {item.matchReasonLabel}
                            </div>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {item.meta ? (
                          <span className="hidden border border-[var(--hairline-dark)] px-1.5 py-0.5 font-mono text-[10px] text-silver sm:inline">
                            {item.meta}
                          </span>
                        ) : null}
                        <ArrowRight className="h-3.5 w-3.5 text-silver/70" aria-hidden="true" />
                      </div>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer keyboard hints */}
        <div className="flex items-center justify-between border-t border-[var(--hairline-dark)] bg-graphite/70 px-4 py-2 text-[11px] text-silver">
          <span>{cDict.keyboardHint}</span>
          <span className="font-mono tabular-nums">{flatResults.length}</span>
        </div>
      </div>
    </div>
  );
}
