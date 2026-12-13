"use client";

import { useId, useRef, useState } from "react";
import { CheckCircle2, AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { PUBLIC_PROFILE } from "@/config/profile";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import {
  CONTACT_SUBJECT_KEYS,
  type ContactSubjectKey,
} from "@/lib/security/contact-subjects";

interface ContactFormProps {
  locale: Locale;
  dict: Dictionary;
  isConfigured: boolean;
  isSandboxSender?: boolean;
}

const BASIC_EMAIL_RE = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

export function ContactForm({
  locale,
  dict,
  isConfigured,
  isSandboxSender = false,
}: ContactFormProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [subject, setSubject] = useState<ContactSubjectKey>("internship");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // Honeypot trap
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [feedback, setFeedback] = useState<string | null>(null);
  const inFlightRef = useRef(false);
  const formId = useId();

  const nameId = `${formId}-name`;
  const emailId = `${formId}-email`;
  const companyId = `${formId}-company`;
  const subjectId = `${formId}-subject`;
  const messageId = `${formId}-message`;
  const honeypotId = `${formId}-website`;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isConfigured || inFlightRef.current || status === "sending") return;

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanCompany = company.trim();
    const cleanMessage = message.trim();

    if (
      cleanName.length < 2 ||
      cleanName.length > 100 ||
      !BASIC_EMAIL_RE.test(cleanEmail) ||
      cleanEmail.length > 150 ||
      cleanCompany.length > 100 ||
      cleanMessage.length < 15 ||
      cleanMessage.length > 2000
    ) {
      setStatus("error");
      setFeedback(dict.contactPage.validationErrorMessage);
      return;
    }

    inFlightRef.current = true;
    setStatus("sending");
    setFeedback(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          fullName: cleanName,
          email: cleanEmail,
          company: cleanCompany,
          subject,
          message: cleanMessage,
          website,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        message?: string;
      };

      if (!response.ok) {
        setStatus("error");
        setFeedback(data.message ?? dict.contactPage.networkErrorMessage);
        return;
      }

      setStatus("sent");
      setFullName("");
      setEmail("");
      setCompany("");
      setSubject("internship");
      setMessage("");
      setWebsite("");
      setFeedback(dict.contactPage.successMessage);
    } catch {
      setStatus("error");
      setFeedback(dict.contactPage.networkErrorMessage);
    } finally {
      inFlightRef.current = false;
    }
  };

  return (
    <div className="space-y-5">
      {!isConfigured ? (
        <div
          role="status"
          className="border-l-2 border-periwinkle/60 bg-obsidian/70 p-4 text-sm"
        >
          <p className="font-medium text-paper">
            {dict.contactPage.formDisabledTitle}
          </p>
          <p className="mt-1 text-silver">
            {dict.contactPage.formDisabledBody}
          </p>
        </div>
      ) : isSandboxSender ? (
        <div
          role="note"
          className="border-l-2 border-periwinkle/45 bg-obsidian/60 p-3.5 text-xs leading-relaxed text-silver"
        >
          {dict.contactPage.sandboxNotice}
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit}
        noValidate
        className={`space-y-4 ${isConfigured ? "" : "opacity-65"}`}
      >
        <fieldset
          disabled={!isConfigured || status === "sending"}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={nameId} className="block text-xs text-silver">
                {dict.contactPage.nameLabel}
              </label>
              <input
                id={nameId}
                name="fullName"
                type="text"
                required
                minLength={2}
                maxLength={100}
                autoComplete="name"
                placeholder={dict.contactPage.namePlaceholder}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full border border-[var(--hairline-dark)] bg-obsidian px-3.5 py-2.5 text-sm text-paper placeholder:text-silver/45 focus:border-periwinkle focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor={emailId} className="block text-xs text-silver">
                {dict.contactPage.emailLabel}
              </label>
              <input
                id={emailId}
                name="email"
                type="email"
                required
                maxLength={150}
                autoComplete="email"
                spellCheck={false}
                placeholder={dict.contactPage.emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full border border-[var(--hairline-dark)] bg-obsidian px-3.5 py-2.5 text-sm text-paper placeholder:text-silver/45 focus:border-periwinkle focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={companyId} className="block text-xs text-silver">
                {dict.contactPage.companyLabel}
              </label>
              <input
                id={companyId}
                name="company"
                type="text"
                maxLength={100}
                autoComplete="organization"
                placeholder={dict.contactPage.companyPlaceholder}
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full border border-[var(--hairline-dark)] bg-obsidian px-3.5 py-2.5 text-sm text-paper placeholder:text-silver/45 focus:border-periwinkle focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor={subjectId} className="block text-xs text-silver">
                {dict.contactPage.subjectLabel}
              </label>
              <select
                id={subjectId}
                name="subject"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value as ContactSubjectKey)}
                className="mt-1.5 min-h-[44px] w-full border border-[var(--hairline-dark)] bg-obsidian px-3.5 py-2.5 text-sm text-paper focus:border-periwinkle focus:outline-none"
              >
                {CONTACT_SUBJECT_KEYS.map((key) => (
                  <option key={key} value={key} className="bg-obsidian text-paper">
                    {dict.contactPage.subjectOptions[key]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Honeypot field hidden via sr-only for automated bot traps (zero scrollWidth impact) */}
          <div aria-hidden="true" className="sr-only">
            <label htmlFor={honeypotId}>Website</label>
            <input
              id={honeypotId}
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={messageId} className="block text-xs text-silver">
                {dict.contactPage.messageLabel}
              </label>
              <span className="font-mono text-[11px] text-silver/70 tabular-nums">
                {message.trim().length}/2000
              </span>
            </div>
            <textarea
              id={messageId}
              name="message"
              rows={5}
              required
              minLength={15}
              maxLength={2000}
              placeholder={dict.contactPage.messagePlaceholder}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-1.5 w-full border border-[var(--hairline-dark)] bg-obsidian px-3.5 py-2.5 text-sm leading-relaxed text-paper placeholder:text-silver/45 focus:border-periwinkle focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-silver/75">
              {dict.contactPage.messageHint}
            </p>
          </div>

          <button
            type="submit"
            data-testid="contact-submit-button"
            className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 border px-5 py-3 text-sm font-medium transition-opacity sm:w-auto ${
              isConfigured
                ? "border-periwinkle bg-periwinkle font-semibold text-obsidian hover:opacity-90 disabled:opacity-60"
                : "cursor-not-allowed border-[var(--hairline-dark)] bg-graphite text-silver"
            }`}
          >
            {status === "sending" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{dict.contactPage.sendingLabel}</span>
              </>
            ) : (
              <span>
                {isConfigured
                  ? dict.contactPage.activeSubmitLabel
                  : dict.contactPage.submitLabel}
              </span>
            )}
          </button>
        </fieldset>

        {feedback ? (
          <div
            role={status === "error" ? "alert" : "status"}
            aria-live={status === "error" ? "assertive" : "polite"}
            className={`flex items-start gap-2.5 border p-3.5 text-xs leading-relaxed ${
              status === "error"
                ? "border-red-400/50 bg-red-950/30 text-red-200"
                : "border-periwinkle/50 bg-obsidian/90 text-periwinkle"
            }`}
          >
            {status === "error" ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <div className="space-y-1">
              <p>{feedback}</p>
              {status === "error" && PUBLIC_PROFILE.publicEmail ? (
                <p>
                  <a
                    href={`mailto:${PUBLIC_PROFILE.publicEmail}`}
                    className="font-mono underline underline-offset-4 hover:text-paper"
                  >
                    {PUBLIC_PROFILE.publicEmail}
                  </a>
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </form>

      {/* Concise Privacy Notice & Direct Email Fallback */}
      <div className="space-y-2 border-t border-[var(--hairline-dark)] pt-4 text-xs leading-relaxed text-silver">
        <div className="flex items-start gap-2">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-periwinkle"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold text-paper">
              {dict.contactPage.privacyNoticeTitle}
            </p>
            <p className="mt-0.5 text-silver/90">
              {dict.contactPage.privacyNoticeBody}
            </p>
          </div>
        </div>
        {PUBLIC_PROFILE.publicEmail ? (
          <p className="pl-6">
            <span className="text-silver/80">
              {dict.contactPage.directEmailFallbackLabel}:{" "}
            </span>
            <a
              href={`mailto:${PUBLIC_PROFILE.publicEmail}`}
              className="font-mono text-periwinkle underline-offset-4 hover:underline"
            >
              {PUBLIC_PROFILE.publicEmail}
            </a>
          </p>
        ) : null}
      </div>
    </div>
  );
}
