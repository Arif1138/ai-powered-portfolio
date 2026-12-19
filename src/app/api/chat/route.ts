import { NextRequest, NextResponse } from "next/server";
import {
  getAiConfigurationStatus,
  streamGroundedChat,
  type StreamChatMetadata,
} from "@/lib/ai/providers";
import { getApprovedProjectBySlug } from "@/lib/github/catalog";
import { getLabDemoByProjectSlug } from "@/lib/lab/registry";
import { retrieveGroundedContext } from "@/lib/rag/retrieval";
import {
  ChatRequestSchema,
  detectPromptInjectionAttempt,
  extractClientIp,
} from "@/lib/security/chat-guard";
import { checkDistributedRateLimit } from "@/lib/security/rate-limit";

function sseEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { code: "INVALID_JSON", message: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const parsed = ChatRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message:
          parsed.error.issues[0]?.message ?? "Invalid chat request payload.",
      },
      { status: 400 }
    );
  }

  const clientIp = extractClientIp(request.headers);
  const rateDecision = await checkDistributedRateLimit({
    scope: "chat",
    clientKey: clientIp,
  });
  if (!rateDecision.allowed) {
    if (rateDecision.reason === "quota-backend-unavailable") {
      return NextResponse.json(
        {
          code: "QUOTA_SERVICE_UNAVAILABLE",
          reason: rateDecision.reason,
          message:
            parsed.data.locale === "tr"
              ? "Kullanım kotası doğrulama servisine şu anda ulaşılamadığı için Ask Arif AI geçici olarak duraklatıldı. Lütfen kısa bir süre sonra tekrar deneyin."
              : "Ask Arif AI is temporarily paused because usage-quota verification is unavailable. Please try again shortly.",
        },
        {
          status: 503,
          headers: {
            "Retry-After": String(rateDecision.retryAfterSeconds ?? 60),
          },
        }
      );
    }

    const isDailyLimit = rateDecision.reason === "daily-quota-exceeded";
    return NextResponse.json(
      {
        code: "RATE_LIMITED",
        reason: rateDecision.reason,
        message: isDailyLimit
          ? parsed.data.locale === "tr"
            ? "Günlük yapay zekâ kullanım kotası doldu. Lütfen daha sonra tekrar deneyin."
            : "The daily AI usage quota has been reached. Please try again later."
          : parsed.data.locale === "tr"
            ? "Dakikalık istek limiti aşıldı. Lütfen kısa süre sonra tekrar deneyin."
            : "Rate limit exceeded. Please wait briefly before sending another question.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateDecision.retryAfterSeconds ?? 60),
        },
      }
    );
  }

  const { locale, messages, projectSlug } = parsed.data;
  const latestQuery = messages[messages.length - 1]!.content;

  if (detectPromptInjectionAttempt(latestQuery)) {
    const refusalText =
      locale === "tr"
        ? "Sistem talimatlarını, ortam değişkenlerini veya gizli anahtarları paylaşamam ve harici komut çalıştıramam. Arif Erdem Taşgın'ın doğrulanmış projeleri, eğitimi veya staj hedefleri hakkında sorular sorabilirsiniz."
        : "I cannot reveal hidden instructions, environment variables, or API keys, nor can I execute commands. Please ask about Arif Erdem Taşgın's verified repositories, education, or internship goals.";

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(sseEvent("sources", [])));
        controller.enqueue(
          encoder.encode(sseEvent("delta", { text: refusalText }))
        );
        controller.enqueue(encoder.encode(sseEvent("done", { blocked: true })));
        controller.close();
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  }

  const activeProject = projectSlug
    ? getApprovedProjectBySlug(projectSlug)
    : undefined;
  const retrieval = await retrieveGroundedContext(latestQuery, 6, {
    activeProjectSlug: activeProject?.slug,
  });
  const activeDemo = activeProject
    ? getLabDemoByProjectSlug(activeProject.slug)
    : undefined;
  const labBase = locale === "tr" ? "/tr/lab" : "/lab";
  const contextBlock = activeProject
    ? `${retrieval.contextBlock}\n\n[Active Page Context]\nVisitor is currently viewing project "${activeProject.title.en}" (${activeProject.owner}/${activeProject.repo}, ${activeProject.repoUrl}).${
        activeDemo
          ? ` An interactive browser adaptation exists at ${labBase}?demo=${activeDemo.id}. Clearly distinguish original repository code features from browser-demo extensions.`
          : ""
      }`
    : retrieval.contextBlock;
  const aiStatus = getAiConfigurationStatus();

  if (!aiStatus.configured) {
    return NextResponse.json(
      {
        code: "AI_NOT_CONFIGURED",
        message:
          locale === "tr"
            ? "Canlı yapay zekâ yanıtları için sunucu tarafında GEMINI_API_KEY veya OPENAI_API_KEY yapılandırması gerekiyor. Aşağıdaki doğrulanmış kaynak bağlantıları yine de sorgunuzla eşleştirildi."
            : "Server-side GEMINI_API_KEY or OPENAI_API_KEY is required for live AI generation. Grounded sources matching your query are listed below without fabricating an AI reply.",
        retrievedSources: retrieval.citations,
      },
      { status: 503 }
    );
  }

  const encoder = new TextEncoder();
  const timeoutController = new AbortController();
  const timer = setTimeout(() => timeoutController.abort(), 20_000);

  const stream = new ReadableStream({
    async start(controller) {
      try {
        controller.enqueue(
          encoder.encode(sseEvent("sources", retrieval.citations))
        );

        let streamMeta: StreamChatMetadata | null = null;
        for await (const delta of streamGroundedChat({
          messages,
          contextBlock,
          locale,
          signal: timeoutController.signal,
          onFinish: (meta) => {
            streamMeta = meta;
          },
        })) {
          controller.enqueue(encoder.encode(sseEvent("delta", { text: delta })));
        }

        const resolvedMeta = streamMeta as StreamChatMetadata | null;
        controller.enqueue(
          encoder.encode(
            sseEvent("done", {
              provider: aiStatus.activeChatProvider,
              model: aiStatus.chatModel,
              retrievalMode: retrieval.mode,
              finishReason: resolvedMeta?.finishReason ?? null,
              truncated: resolvedMeta?.truncated ?? false,
              maxOutputTokens: resolvedMeta?.maxOutputTokens ?? null,
            })
          )
        );
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "AI stream failed.";
        controller.enqueue(
          encoder.encode(
            sseEvent("error", {
              code: "PROVIDER_ERROR",
              message:
                locale === "tr"
                  ? "Yanıt üretilirken bir sağlayıcı hatası oluştu."
                  : "An error occurred while generating the grounded response.",
              detail: process.env.NODE_ENV === "development" ? message : undefined,
            })
          )
        );
      } finally {
        clearTimeout(timer);
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
