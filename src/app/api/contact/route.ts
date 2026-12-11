import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractClientIp } from "@/lib/security/chat-guard";
import { checkDistributedRateLimit } from "@/lib/security/rate-limit";

const ContactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(150),
  message: z.string().trim().min(10).max(2000),
});

export function isContactServiceConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() &&
      process.env.CONTACT_TO_EMAIL?.trim() &&
      process.env.CONTACT_FROM_EMAIL?.trim()
  );
}

export async function POST(request: NextRequest) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json(
      { code: "INVALID_JSON", message: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const parsed = ContactSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid contact input.",
      },
      { status: 400 }
    );
  }

  const clientIp = extractClientIp(request.headers);
  const limit = await checkDistributedRateLimit({
    scope: "contact",
    clientKey: clientIp,
    perMinuteLimit: 3,
    dailyQuota: 100,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { code: "RATE_LIMITED", message: "Too many contact attempts. Try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds ?? 60) },
      }
    );
  }

  if (!isContactServiceConfigured()) {
    return NextResponse.json(
      {
        code: "CONTACT_NOT_CONFIGURED",
        message:
          "Email delivery is not configured yet. Please use GitHub or LinkedIn.",
      },
      { status: 503 }
    );
  }

  const resendResponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      from: process.env.CONTACT_FROM_EMAIL,
      to: [process.env.CONTACT_TO_EMAIL],
      reply_to: parsed.data.email,
      subject: `[BEYOND THE CODE] Portfolio inquiry from ${parsed.data.name}`,
      text: `From: ${parsed.data.name} <${parsed.data.email}>\n\n${parsed.data.message}`,
    }),
  });

  if (!resendResponse.ok) {
    return NextResponse.json(
      {
        code: "DELIVERY_FAILED",
        message: "Failed to deliver email via configured provider.",
      },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true });
}
