"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";

interface ContactFormProps {
  locale: Locale;
  dict: Dictionary;
  isConfigured: boolean;
}

export function ContactForm({ locale, dict, isConfigured }: ContactFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isConfigured || status === "sending") return;

    setStatus("sending");
    setFeedback(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        message?: string;
      };

      if (!response.ok) {
        setStatus("error");
        setFeedback(
          data.message ??
            (locale === "tr"
              ? "Mesaj gönderilemedi."
              : "Could not deliver message.")
        );
        return;
      }

      setStatus("sent");
      setName("");
      setEmail("");
      setMessage("");
      setFeedback(
        locale === "tr"
          ? "Mesajınız iletildi."
          : "Your message has been delivered."
      );
    } catch {
      setStatus("error");
      setFeedback(
        locale === "tr"
          ? "Ağ hatası nedeniyle gönderilemedi."
          : "Network error while sending message."
      );
    }
  };

  return (
    <div className="space-y-5">
      {!isConfigured ? (
        <div className="border-l-2 border-periwinkle/60 bg-obsidian/70 p-4 text-sm">
          <p className="font-medium text-paper">
            {dict.contactPage.formDisabledTitle}
          </p>
          <p className="mt-1 text-silver">
            {dict.contactPage.formDisabledBody}
          </p>
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit}
        className={`space-y-4 ${isConfigured ? "" : "opacity-60"}`}
      >
        <fieldset disabled={!isConfigured || status === "sending"} className="space-y-4">
          <div>
            <label htmlFor="contact-name" className="block text-xs text-silver">
              {dict.contactPage.nameLabel}
            </label>
            <input
              id="contact-name"
              name="name"
              type="text"
              required
              minLength={2}
              maxLength={100}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full border border-[var(--hairline-dark)] bg-obsidian px-3.5 py-2.5 text-sm text-paper focus:border-periwinkle focus:outline-none"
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
              required
              maxLength={150}
              autoComplete="email"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full border border-[var(--hairline-dark)] bg-obsidian px-3.5 py-2.5 text-sm text-paper focus:border-periwinkle focus:outline-none"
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
              required
              minLength={10}
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-1.5 w-full border border-[var(--hairline-dark)] bg-obsidian px-3.5 py-2.5 text-sm text-paper focus:border-periwinkle focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className={`border px-5 py-3 text-sm font-medium ${
              isConfigured
                ? "border-periwinkle bg-periwinkle font-semibold text-obsidian hover:opacity-90"
                : "cursor-not-allowed border-[var(--hairline-dark)] bg-graphite text-silver"
            }`}
          >
            {isConfigured
              ? status === "sending"
                ? locale === "tr"
                  ? "Gönderiliyor…"
                  : "Sending…"
                : locale === "tr"
                  ? "Mesaj gönder"
                  : "Send message"
              : dict.contactPage.submitLabel}
          </button>
        </fieldset>

        {feedback ? (
          <p
            aria-live="polite"
            className={`text-xs ${
              status === "error" ? "text-red-300" : "text-periwinkle"
            }`}
          >
            {feedback}
          </p>
        ) : null}
      </form>
    </div>
  );
}
