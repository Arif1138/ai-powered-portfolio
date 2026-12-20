"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";

const CommandPaletteModal = dynamic(() => import("./CommandPaletteModal"), {
  ssr: false,
});

interface CommandPaletteHostProps {
  locale: Locale;
  dict: Dictionary;
  currentNormalizedPath: string;
}

/**
 * Ultra-lightweight global Ctrl+K / Cmd+K listener and visible trigger button.
 * The CommandPaletteModal and search index are lazy-loaded strictly when opened,
 * keeping homepage initial JS and hydration cost minimal.
 */
export function CommandPaletteHost({
  locale,
  dict,
  currentNormalizedPath,
}: CommandPaletteHostProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const handleClose = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        data-testid="command-palette-trigger"
        onClick={() => setOpen(true)}
        aria-label={dict.commandPalette.dialogLabel}
        aria-keyshortcuts="Control+K Meta+K"
        aria-expanded={open}
        className="inline-flex h-9 items-center gap-2 border border-[var(--hairline-dark)] bg-graphite/70 px-2.5 text-xs text-silver transition-colors hover:border-periwinkle hover:text-paper sm:px-3"
      >
        <Search className="h-3.5 w-3.5 text-periwinkle" aria-hidden="true" />
        <span className="hidden sm:inline">{dict.nav.searchTrigger}</span>
        <kbd className="hidden border border-[var(--hairline-dark)] bg-obsidian px-1.5 py-0.5 font-mono text-[10px] text-silver xl:inline">
          {dict.nav.searchShortcutHint}
        </kbd>
      </button>

      {open ? (
        <CommandPaletteModal
          locale={locale}
          dict={dict}
          currentNormalizedPath={currentNormalizedPath}
          onClose={handleClose}
        />
      ) : null}
    </>
  );
}
