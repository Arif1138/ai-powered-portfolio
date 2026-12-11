import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { PUBLIC_PROFILE } from "@/config/profile";
import { getDictionary, type Locale } from "@/lib/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const dict = getDictionary(locale);
  return { title: dict.meta.pageTitles.contact };
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);

  return (
    <div className="bg-obsidian text-paper">
      <div className="mx-auto max-w-[1120px] space-y-12 px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <header className="max-w-2xl space-y-4">
          <p className="text-sm font-medium text-periwinkle">
            {dict.home.contact.availability}
          </p>
          <h1 className="font-display text-4xl font-bold tracking-tight text-paper sm:text-6xl">
            {dict.contactPage.title}
          </h1>
          <p className="text-base leading-relaxed text-silver sm:text-lg">
            {dict.contactPage.subtitle}
          </p>
        </header>

        <div className="grid gap-10 lg:grid-cols-12">
          <section className="space-y-5 border border-[var(--hairline-dark)] bg-graphite/60 p-6 lg:col-span-5">
            <h2 className="font-display text-2xl font-semibold text-paper">
              {dict.contactPage.channelsHeading}
            </h2>
            <div className="space-y-3">
              <a
                href={PUBLIC_PROFILE.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between border border-[var(--hairline-dark)] bg-obsidian px-4 py-3 text-sm text-paper hover:border-periwinkle hover:text-periwinkle"
              >
                <span>{dict.home.contact.githubLabel}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={PUBLIC_PROFILE.linkedin.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between border border-[var(--hairline-dark)] bg-obsidian px-4 py-3 text-sm text-paper hover:border-periwinkle hover:text-periwinkle"
              >
                <span>{dict.home.contact.linkedinLabel}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
              {!PUBLIC_PROFILE.linkedin.verified ? (
                <p className="text-xs text-silver/80">
                  {dict.home.contact.linkedinUnverifiedNote}
                </p>
              ) : null}
              <p className="pt-2 text-xs text-silver">
                {PUBLIC_PROFILE.publicEmail ?? dict.contactPage.emailPendingLabel}
              </p>
            </div>
          </section>

          <section className="space-y-5 border border-[var(--hairline-dark)] bg-graphite/40 p-6 lg:col-span-7">
            <h2 className="font-display text-2xl font-semibold text-paper">
              {dict.contactPage.formHeading}
            </h2>

            <div className="border-l-2 border-periwinkle/60 bg-obsidian/70 p-4 text-sm">
              <p className="font-medium text-paper">
                {dict.contactPage.formDisabledTitle}
              </p>
              <p className="mt-1 text-silver">
                {dict.contactPage.formDisabledBody}
              </p>
            </div>

            <form className="space-y-4 opacity-60">
              <fieldset disabled className="space-y-4">
              <div>
                <label htmlFor="contact-name" className="block text-xs text-silver">
                  {dict.contactPage.nameLabel}
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  className="mt-1.5 w-full border border-[var(--hairline-dark)] bg-obsidian px-3.5 py-2.5 text-sm text-paper"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="block text-xs text-silver">
                  {dict.contactPage.emailLabel}
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  className="mt-1.5 w-full border border-[var(--hairline-dark)] bg-obsidian px-3.5 py-2.5 text-sm text-paper"
                />
              </div>
              <div>
                <label htmlFor="contact-message" className="block text-xs text-silver">
                  {dict.contactPage.messageLabel}
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={4}
                  className="mt-1.5 w-full border border-[var(--hairline-dark)] bg-obsidian px-3.5 py-2.5 text-sm text-paper"
                />
              </div>
              <button
                type="submit"
                className="cursor-not-allowed border border-[var(--hairline-dark)] bg-graphite px-5 py-3 text-sm font-medium text-silver"
              >
                {dict.contactPage.submitLabel}
              </button>
              </fieldset>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
