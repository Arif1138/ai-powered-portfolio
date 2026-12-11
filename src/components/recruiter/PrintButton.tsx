"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      data-no-print="true"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 border border-[var(--hairline-light)] bg-ink px-4 py-2 text-sm font-medium text-paper transition-opacity hover:opacity-90"
    >
      <Printer className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
