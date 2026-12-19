import Link from "next/link";
import { PUBLIC_PROFILE } from "@/config/profile";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";

interface SiteFooterProps {
  locale: Locale;
  dict: Dictionary;
}

export function SiteFooter({ locale, dict }: SiteFooterProps) {
  return (
    <footer className="border-t border-[var(--hairline-dark)] bg-obsidian text-silver">
      <div className="mx-auto grid max-w-[1440px] gap-8 px-5 pt-12 pb-28 sm:px-8 sm:pb-24 lg:grid-cols-12 lg:px-12 lg:py-14">
        <div className="space-y-3 lg:col-span-6">
          <p className="font-display text-lg font-semibold text-paper">
            {dict.footer.tagline}
          </p>
          <p className="max-w-xl text-sm leading-relaxed text-silver">
            {dict.footer.verifiedNote}
          </p>
          <p className="font-mono text-xs text-silver/80 tabular-nums">
            {dict.footer.copyright}
          </p>
        </div>

        <div className="flex flex-wrap items-start gap-x-8 gap-y-3 text-sm lg:col-span-6 lg:justify-end">
          <Link
            href={localePath(locale, "/lab")}
            className="text-paper transition-colors hover:text-periwinkle"
          >
            {dict.nav.lab}
          </Link>
          <Link
            href={localePath(locale, "/activity")}
            className="text-paper transition-colors hover:text-periwinkle"
          >
            {dict.footer.activityLink}
          </Link>
          <Link
            href={localePath(locale, "/recruiter")}
            className="text-paper transition-colors hover:text-periwinkle"
          >
            {dict.footer.recruiterLink}
          </Link>
          <Link
            href={localePath(locale, "/assistant")}
            className="text-paper transition-colors hover:text-periwinkle"
          >
            {dict.footer.assistantLink}
          </Link>
          <Link
            href={localePath(locale, "/privacy")}
            className="text-paper transition-colors hover:text-periwinkle"
          >
            {dict.footer.privacyLink}
          </Link>
          <a
            href={PUBLIC_PROFILE.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-paper transition-colors hover:text-periwinkle"
          >
            GitHub
          </a>
          <a
            href={PUBLIC_PROFILE.linkedin.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-paper transition-colors hover:text-periwinkle"
          >
            LinkedIn
          </a>
        </div>
      </div>
    </footer>
  );
}
