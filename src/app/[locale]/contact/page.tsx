import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { getContactEmailConfig } from "@/lib/security/contact-guard";
import { ContactForm } from "@/components/contact/ContactForm";
import { PUBLIC_PROFILE, getResumePdfUrl } from "@/config/profile";
import { getDictionary, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);
  return buildPageMetadata({
    locale: typedLocale,
    routePath: "/contact",
    title: dict.meta.pageTitles.contact,
    description: dict.meta.pageDescriptions.contact,
  });
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);
  const contactConfig = getContactEmailConfig();
  const pdfUrl = getResumePdfUrl(typedLocale);
  const downloadFilename =
    typedLocale === "tr"
      ? "arif-erdem-tasgin-cv-tr.pdf"
      : "arif-erdem-tasgin-cv-en.pdf";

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
              {PUBLIC_PROFILE.publicEmail ? (
                <a
                  href={`mailto:${PUBLIC_PROFILE.publicEmail}`}
                  className="flex items-center justify-between border border-[var(--hairline-dark)] bg-obsidian px-4 py-3 text-sm text-paper hover:border-periwinkle hover:text-periwinkle"
                >
                  <span className="font-mono">{PUBLIC_PROFILE.publicEmail}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : null}
              <a
                href={pdfUrl}
                download={downloadFilename}
                className="flex items-center justify-between border border-[var(--hairline-dark)] bg-obsidian px-4 py-3 text-sm text-paper hover:border-periwinkle hover:text-periwinkle"
              >
                <span>{dict.contactPage.downloadCvLabel}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <p className="pt-2 text-xs text-silver">
                {dict.contactPage.emailPendingLabel}
              </p>
            </div>
          </section>

          <section className="space-y-5 border border-[var(--hairline-dark)] bg-graphite/40 p-6 lg:col-span-7">
            <h2 className="font-display text-2xl font-semibold text-paper">
              {dict.contactPage.formHeading}
            </h2>
            <ContactForm
              locale={typedLocale}
              dict={dict}
              isConfigured={Boolean(contactConfig)}
              isSandboxSender={Boolean(contactConfig?.usingResendSandbox)}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
