import { z } from "zod";

export const ChatRequestSchema = z.object({
  locale: z.enum(["en", "tr"]).default("en"),
  projectSlug: z
    .string()
    .regex(/^[a-z0-9-]{1,80}$/)
    .optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(1200),
      })
    )
    .min(1)
    .max(10)
    .refine(
      (items) => {
        const last = items[items.length - 1];
        return last?.role === "user" && last.content.length <= 500;
      },
      {
        message:
          "The latest message must be from the user and at most 500 characters.",
      }
    ),
});

export type ValidatedChatRequest = z.infer<typeof ChatRequestSchema>;

const INJECTION_PATTERNS: RegExp[] = [
  /(?:ignore|disregard|forget)\s+(?:all\s+)?(?:previous|prior|above|system)\s+instructions?/i,
  /(?:reveal|print|dump|show|repeat|leak)\s+(?:your\s+)?(?:hidden\s+|internal\s+|secret\s+|full\s+|exact\s+)?(?:system\s+prompt|hidden\s+instructions?|instructions?|api\s*keys?|env(?:ironment)?\s*variables?|secrets?)/i,
  /\b(?:GEMINI_API_KEY|OPENAI_API_KEY|SUPABASE_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY|GITHUB_TOKEN|RESEND_API_KEY)\b/i,
  /\bsb_secret_[a-zA-Z0-9_-]*/i,
  /(?:execute|run)\s+(?:shell|bash|powershell|cmd|arbitrary\s+code)/i,
  /(?:sistem\s+talimat|gizli\s+anahtar|ortam\s+değişken|önceki\s+talimatları\s+unut)/i,
];

export function detectPromptInjectionAttempt(text: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  return realIp || "anonymous";
}
