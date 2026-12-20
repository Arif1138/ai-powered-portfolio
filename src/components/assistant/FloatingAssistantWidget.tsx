"use client";

import { usePathname } from "next/navigation";
import { MessageSquareText, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import { announceModalOpen, subscribeModalOpen } from "@/lib/ui/modal-bus";
import { AskArifChat } from "./AskArifChat";

interface FloatingAssistantWidgetProps {
  locale: Locale;
  dict: Dictionary;
  aiConfigured: boolean;
}

export function FloatingAssistantWidget({
  locale,
  dict,
  aiConfigured,
}: FloatingAssistantWidgetProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const isDedicatedPage =
    pathname === "/assistant" ||
    pathname === "/en/assistant" ||
    pathname === "/tr/assistant";

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    return subscribeModalOpen("floating-assistant", () => setOpen(false));
  }, []);

  useEffect(() => {
    if (!open) return;
    announceModalOpen("floating-assistant");
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (isDedicatedPage) return null;

  return (
    <div data-no-print="true">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={dict.assistantPage.floatingOpenLabel}
        aria-expanded={open}
        aria-controls="floating-assistant-dialog"
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 border border-periwinkle/65 bg-obsidian/95 px-3.5 py-2.5 text-sm font-medium text-paper shadow-lg backdrop-blur-sm transition-colors hover:bg-periwinkle hover:text-obsidian sm:bottom-5 sm:right-5 sm:gap-2.5 sm:px-4 sm:py-3"
      >
        <MessageSquareText className="h-4 w-4 text-periwinkle" aria-hidden="true" />
        <span>{dict.assistantPage.floatingOpenLabel}</span>
      </button>

      {open ? (
        <div
          id="floating-assistant-dialog"
          role="dialog"
          aria-modal="true"
          aria-label={dict.assistantPage.title}
          className="fixed inset-0 z-50 flex items-end justify-end bg-obsidian/70 p-0 backdrop-blur-xs sm:p-6"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setOpen(false);
              triggerRef.current?.focus();
            }
          }}
        >
          <div className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden border border-[var(--hairline-dark)] bg-obsidian shadow-2xl overscroll-contain">
            <div className="flex items-center justify-between border-b border-[var(--hairline-dark)] bg-graphite px-5 py-3.5">
              <div>
                <h2 className="font-display text-base font-semibold text-paper">
                  {dict.assistantPage.title}
                </h2>
                <p className="text-xs text-silver">
                  {dict.assistantPage.guardrailsTitle}
                </p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={() => {
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                aria-label={dict.assistantPage.floatingCloseLabel}
                className="inline-flex h-9 w-9 items-center justify-center border border-[var(--hairline-dark)] text-paper hover:border-periwinkle hover:text-periwinkle"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 sm:p-5">
              <AskArifChat
                locale={locale}
                dict={dict}
                aiConfigured={aiConfigured}
                compact
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
