import Link from "next/link";
import { enDictionary } from "@/lib/i18n/dictionaries/en";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-obsidian px-6 text-center text-paper">
      <div className="max-w-lg space-y-6 border border-[var(--hairline-dark)] bg-graphite/60 p-8 sm:p-12">
        <p className="font-mono text-sm text-periwinkle">404</p>
        <h1 className="font-display text-3xl font-bold text-paper sm:text-4xl">
          {enDictionary.notFound.title}
        </h1>
        <p className="text-sm leading-relaxed text-silver sm:text-base">
          {enDictionary.notFound.body}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/"
            className="bg-paper px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-periwinkle"
          >
            {enDictionary.notFound.backHome}
          </Link>
          <Link
            href="/projects"
            className="border border-[var(--hairline-dark)] px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:border-periwinkle hover:text-periwinkle"
          >
            {enDictionary.notFound.browseProjects}
          </Link>
        </div>
      </div>
    </main>
  );
}
