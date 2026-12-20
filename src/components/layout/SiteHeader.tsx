"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CommandPaletteHost } from "@/components/navigation/CommandPaletteHost";
import { localePath, LOCALE_COOKIE_NAME, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import { announceModalOpen, subscribeModalOpen } from "@/lib/ui/modal-bus";

interface SiteHeaderProps {
  locale: Locale;
  dict: Dictionary;
}

function stripLocalePrefix(pathname: string): string {
  if (pathname === "/tr") return "/";
  if (pathname.startsWith("/tr/")) return pathname.slice(3);
  if (pathname === "/en") return "/";
  if (pathname.startsWith("/en/")) return pathname.slice(3);
  return pathname || "/";
}

export function SiteHeader({ locale, dict }: SiteHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const normalizedPath = stripLocalePrefix(pathname);
  const enHref = localePath("en", normalizedPath);
  const trHref = localePath("tr", normalizedPath);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    return subscribeModalOpen("mobile-nav", () => setMenuOpen(false));
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    announceModalOpen("mobile-nav");
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const handleLocaleSwitch = (
    event: React.MouseEvent<HTMLAnchorElement>,
    targetLocale: Locale
  ) => {
    document.cookie = `${LOCALE_COOKIE_NAME}=${targetLocale}; path=/; max-age=31536000; SameSite=Lax`;
    if (
      typeof window !== "undefined" &&
      (normalizedPath === "/projects" || normalizedPath === "/activity") &&
      window.location.search
    ) {
      event.preventDefault();
      router.push(`${localePath(targetLocale, normalizedPath)}${window.location.search}`);
    }
  };

  const navItems = [
    { href: localePath(locale, "/projects"), label: dict.nav.projects, match: "/projects" },
    { href: localePath(locale, "/lab"), label: dict.nav.lab, match: "/lab" },
    { href: localePath(locale, "/activity"), label: dict.nav.activity, match: "/activity" },
    { href: localePath(locale, "/about"), label: dict.nav.about, match: "/about" },
    { href: localePath(locale, "/assistant"), label: dict.nav.assistant, match: "/assistant" },
    { href: localePath(locale, "/recruiter"), label: dict.nav.recruiter, match: "/recruiter" },
    { href: localePath(locale, "/contact"), label: dict.nav.contact, match: "/contact" },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--hairline-dark)] bg-obsidian/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <Link
            href={localePath(locale, "/")}
            className="inline-flex items-center gap-3 text-sm font-medium tracking-tight text-paper transition-colors hover:text-periwinkle"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-7 w-7 items-center justify-center border border-periwinkle/60 font-mono text-xs text-periwinkle"
            >
              AET
            </span>
            <span className="font-display text-base font-semibold tracking-tight">
              {dict.nav.brandLabel}
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 lg:flex"
          >
            {navItems.map((item) => {
              const isActive =
                normalizedPath === item.match ||
                normalizedPath.startsWith(`${item.match}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`text-sm transition-colors ${
                    isActive
                      ? "text-periwinkle font-medium"
                      : "text-silver hover:text-paper"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <CommandPaletteHost
              locale={locale}
              dict={dict}
              currentNormalizedPath={normalizedPath}
            />
            <div
              role="group"
              aria-label={dict.nav.languageLabel}
              className="inline-flex items-center border border-[var(--hairline-dark)] bg-graphite/80 p-0.5 text-xs"
            >
              <Link
                href={enHref}
                onClick={(e) => handleLocaleSwitch(e, "en")}
                aria-current={locale === "en" ? "true" : undefined}
                className={`px-2.5 py-1 transition-colors ${
                  locale === "en"
                    ? "bg-paper text-ink font-semibold"
                    : "text-silver hover:text-paper"
                }`}
              >
                EN
              </Link>
              <Link
                href={trHref}
                onClick={(e) => handleLocaleSwitch(e, "tr")}
                aria-current={locale === "tr" ? "true" : undefined}
                className={`px-2.5 py-1 transition-colors ${
                  locale === "tr"
                    ? "bg-paper text-ink font-semibold"
                    : "text-silver hover:text-paper"
                }`}
              >
                TR
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={dict.nav.menuOpen}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              className="inline-flex h-9 w-9 items-center justify-center border border-[var(--hairline-dark)] text-paper transition-colors hover:border-periwinkle hover:text-periwinkle lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {menuOpen ? (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 flex flex-col justify-between bg-obsidian p-6 overscroll-contain lg:hidden"
        >
          <div className="flex items-center justify-between border-b border-[var(--hairline-dark)] pb-4">
            <span className="font-display text-lg font-semibold text-paper">
              {dict.nav.brandLabel}
            </span>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label={dict.nav.menuClose}
              className="inline-flex h-10 w-10 items-center justify-center border border-[var(--hairline-dark)] text-paper hover:border-periwinkle hover:text-periwinkle"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Mobile primary links" className="my-auto flex flex-col gap-5 py-8">
            <Link
              href={localePath(locale, "/")}
              onClick={() => setMenuOpen(false)}
              className="font-display text-3xl font-semibold text-paper hover:text-periwinkle"
            >
              BEYOND THE CODE
            </Link>
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="font-display text-2xl font-medium text-silver transition-colors hover:text-periwinkle"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href={localePath(locale, "/resume")}
              onClick={() => setMenuOpen(false)}
              className="font-display text-2xl font-medium text-silver transition-colors hover:text-periwinkle"
            >
              {dict.nav.resume}
            </Link>
          </nav>

          <div className="border-t border-[var(--hairline-dark)] pt-4 text-xs text-silver">
            {dict.footer.verifiedNote}
          </div>
        </div>
      ) : null}
    </>
  );
}
