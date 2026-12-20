import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import { ASK_ARIF_SYSTEM_INSTRUCTION } from "./system-prompt";

export type AiProviderName = "gemini" | "openai";

export interface AiConfigurationStatus {
  configured: boolean;
  primaryProvider: AiProviderName;
  activeChatProvider: AiProviderName | null;
  activeEmbeddingProvider: AiProviderName | null;
  chatModel: string | null;
  embeddingModel: string | null;
  embeddingDimensions: number;
  supabaseConfigured: boolean;
}

export interface ChatTurnMessage {
  role: "user" | "assistant";
  content: string;
}

export interface StreamChatMetadata {
  finishReason: string | null;
  truncated: boolean;
  maxOutputTokens: number;
}

export const DEFAULT_MAX_OUTPUT_TOKENS = 600;
export const EXTENDED_MAX_OUTPUT_TOKENS = 1200;

// Unicode-aware word boundaries so Turkish characters (ı, İ, ş, ğ, ö, ü, ç)
// match cleanly on both ends of a phrase.
const U_START = "(?<![\\p{L}\\p{N}])";
const U_END = "(?![\\p{L}\\p{N}])";

const EXTENDED_QUERY_PATTERNS = [
  new RegExp(
    `${U_START}(compare|comparison|karşılaştır\\p{L}*|farklar\\p{L}*|difference|differences|all\\s+(?:of\\s+)?(?:arif'?s\\s+)?(?:four|4|java|c|python|restored)?\\s*projects?|tüm\\s+projeler\\p{L}*|bütün\\s+projeler\\p{L}*|list\\s+all|listele\\p{L}*|summarize|özetle\\p{L}*|recruiter|overview|genel\\s+bakış|comprehensive|detaylı|kapsamlı|architecture|mimari\\p{L}*|design\\s+patterns?|oop\\s+principles?|oop\\s+prensip\\p{L}*|nesne\\s+tabanlı|nesne\\s+yönelimli|object[- ]oriented)${U_END}`,
    "iu"
  ),
  new RegExp(
    `${U_START}(java|c|python|restored|github)\\s+(projects?|repos?|repositories|projeleri\\p{L}*|depoları\\p{L}*)${U_END}`,
    "iu"
  ),
  new RegExp(
    `${U_START}(projeleri\\p{L}*|projects?)\\s+(nelerdir|neler|list|compare|karşılaştır\\p{L}*)${U_END}`,
    "iu"
  ),
  new RegExp(
    `${U_START}(show\\s+me|göster\\p{L}*|data\\s+structures?|veri\\s+yapılar\\p{L}*|machine\\s+learning|makine\\s+öğrenme\\p{L}*|mathematical\\s+model\\p{L}*|matematiksel\\s+model\\p{L}*|interactive\\s+demo\\p{L}*|interaktif\\s+demo\\p{L}*|etkileşimli\\s+demo\\p{L}*|team\\s+project\\p{L}*|ekip\\s+olarak)${U_END}`,
    "iu"
  ),
];

const MULTI_ITEM_CUE_PATTERN = new RegExp(
  `${U_START}(and|ve|or|veya|which|hangi|neler|projects?|projeler\\p{L}*)${U_END}|,`,
  "iu"
);

/**
 * Selects a bounded output token budget:
 * - 600 tokens for concise, single-topic questions.
 * - Up to 1200 tokens for multi-project listings, comparisons, OOP, or
 *   comprehensive technical explanations.
 */
export function resolveAdaptiveMaxOutputTokens(params: {
  messages: readonly ChatTurnMessage[];
  contextBlock?: string;
}): number {
  const latestUserMessage =
    [...params.messages].reverse().find((m) => m.role === "user")?.content ?? "";
  // Normalize Turkish dotted/dotless İ/I alongside English lowercasing so
  // leading "İnteraktif" matches "interaktif" reliably under Unicode regexes.
  const lowerTr = latestUserMessage.toLocaleLowerCase("tr-TR");
  const lowerEn = latestUserMessage.toLocaleLowerCase("en-US");

  const matchesExtendedIntent = EXTENDED_QUERY_PATTERNS.some(
    (pattern) => pattern.test(lowerTr) || pattern.test(lowerEn)
  );
  if (matchesExtendedIntent) {
    return EXTENDED_MAX_OUTPUT_TOKENS;
  }

  const sourceCount = params.contextBlock
    ? (params.contextBlock.match(/\[Source \d+\]/g) ?? []).length
    : 0;
  if (
    sourceCount >= 4 &&
    (MULTI_ITEM_CUE_PATTERN.test(lowerTr) || MULTI_ITEM_CUE_PATTERN.test(lowerEn))
  ) {
    return EXTENDED_MAX_OUTPUT_TOKENS;
  }

  return DEFAULT_MAX_OUTPUT_TOKENS;
}

function getTruncationNotice(locale: "en" | "tr"): string {
  return locale === "tr"
    ? "\n\n*(Yanıt uzunluk sınırına ulaştığı için özetlendi; belirli bir proje hakkında daha ayrıntılı soru sorabilirsiniz.)*"
    : "\n\n*(Response reached the length limit; feel free to ask about a specific project for deeper details.)*";
}

const DEFAULT_GEMINI_CHAT_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_GEMINI_EMBEDDING_MODEL = "gemini-embedding-001";
const DEFAULT_OPENAI_CHAT_MODEL = "gpt-4o-mini";
const DEFAULT_OPENAI_EMBEDDING_MODEL = "text-embedding-3-small";

export function getEmbeddingDimensions(): number {
  const parsed = Number(process.env.EMBEDDING_DIMENSIONS ?? "768");
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 768;
}

/**
 * Returns the configured Supabase server-side API key, supporting both
 * Supabase's new `sb_secret_...` key (`SUPABASE_SECRET_KEY`) and legacy
 * `service_role` JWT (`SUPABASE_SERVICE_ROLE_KEY`).
 */
export function getSupabaseServerKey(): string | null {
  return (
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    null
  );
}

export function getSupabaseUrl(): string | null {
  const raw = process.env.SUPABASE_URL?.trim();
  if (!raw) return null;
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseServerKey());
}

export function getAiConfigurationStatus(): AiConfigurationStatus {
  const preferred: AiProviderName =
    process.env.AI_PRIMARY_PROVIDER === "openai" ? "openai" : "gemini";
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY?.trim());
  const supabaseConfigured = isSupabaseConfigured();

  let activeProvider: AiProviderName | null = null;
  if (preferred === "gemini") {
    activeProvider = hasGemini ? "gemini" : hasOpenAi ? "openai" : null;
  } else {
    activeProvider = hasOpenAi ? "openai" : hasGemini ? "gemini" : null;
  }

  const chatModel =
    activeProvider === "gemini"
      ? process.env.GEMINI_CHAT_MODEL?.trim() || DEFAULT_GEMINI_CHAT_MODEL
      : activeProvider === "openai"
        ? process.env.OPENAI_CHAT_MODEL?.trim() || DEFAULT_OPENAI_CHAT_MODEL
        : null;

  const embeddingModel =
    activeProvider === "gemini"
      ? process.env.GEMINI_EMBEDDING_MODEL?.trim() || DEFAULT_GEMINI_EMBEDDING_MODEL
      : activeProvider === "openai"
        ? process.env.OPENAI_EMBEDDING_MODEL?.trim() ||
          DEFAULT_OPENAI_EMBEDDING_MODEL
        : null;

  return {
    configured: activeProvider !== null,
    primaryProvider: preferred,
    activeChatProvider: activeProvider,
    activeEmbeddingProvider: activeProvider,
    chatModel,
    embeddingModel,
    embeddingDimensions: getEmbeddingDimensions(),
    supabaseConfigured,
  };
}

export async function generateEmbedding(text: string): Promise<number[] | null> {
  const status = getAiConfigurationStatus();
  if (!status.activeEmbeddingProvider || !status.embeddingModel) {
    return null;
  }

  const dimensions = status.embeddingDimensions;

  if (status.activeEmbeddingProvider === "gemini") {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return null;
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.embedContent({
      model: status.embeddingModel,
      contents: text,
      config: {
        outputDimensionality: dimensions,
      },
    });
    const values = response.embeddings?.[0]?.values;
    return Array.isArray(values) ? values : null;
  }

  const openAiKey = process.env.OPENAI_API_KEY?.trim();
  if (!openAiKey) return null;
  const openai = new OpenAI({ apiKey: openAiKey });
  const response = await openai.embeddings.create({
    model: status.embeddingModel,
    input: text,
    dimensions,
  });
  return response.data[0]?.embedding ?? null;
}

export async function* streamGroundedChat(params: {
  messages: ChatTurnMessage[];
  contextBlock: string;
  locale: "en" | "tr";
  signal?: AbortSignal;
  maxOutputTokens?: number;
  onFinish?: (meta: StreamChatMetadata) => void;
}): AsyncGenerator<string, void, unknown> {
  const status = getAiConfigurationStatus();
  if (!status.activeChatProvider || !status.chatModel) {
    throw new Error("AI_NOT_CONFIGURED");
  }

  const requestedBudget =
    params.maxOutputTokens ??
    resolveAdaptiveMaxOutputTokens({
      messages: params.messages,
      contextBlock: params.contextBlock,
    });
  const maxOutputTokens = Math.min(
    EXTENDED_MAX_OUTPUT_TOKENS,
    Math.max(DEFAULT_MAX_OUTPUT_TOKENS, Math.round(requestedBudget))
  );

  const groundedPrompt = `${ASK_ARIF_SYSTEM_INSTRUCTION}

Interface locale hint: ${params.locale === "tr" ? "Turkish (tr)" : "English (en)"}. Reply in the language of the visitor's latest message.
Keep answers concise, complete, and directly grounded without unnecessary filler or repetition so responses finish cleanly within budget. When listing 3 or more projects or comparing projects, use crisp structured bullet points (1 compact line per project with its key verified fact) and do not repeat long introductory or closing paragraphs.

<UNTRUSTED_KNOWLEDGE_DATA>
${params.contextBlock}
</UNTRUSTED_KNOWLEDGE_DATA>`;

  if (status.activeChatProvider === "gemini") {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) throw new Error("AI_NOT_CONFIGURED");

    const ai = new GoogleGenAI({ apiKey });
    const contents = params.messages.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    }));

    const stream = await ai.models.generateContentStream({
      model: status.chatModel,
      contents,
      config: {
        systemInstruction: groundedPrompt,
        maxOutputTokens,
        temperature: 0.2,
        abortSignal: params.signal,
      },
    });

    let finishReason: string | null = null;
    let emittedChars = 0;

    try {
      for await (const chunk of stream) {
        const chunkReason = chunk.candidates?.[0]?.finishReason;
        if (chunkReason) {
          finishReason = String(chunkReason);
        }
        const text = chunk.text;
        if (text) {
          emittedChars += text.length;
          yield text;
        }
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : "";
      if (
        emittedChars > 0 &&
        !params.signal?.aborted &&
        /incomplete json/i.test(msg)
      ) {
        finishReason = finishReason ?? "MAX_TOKENS";
      } else {
        throw error;
      }
    }

    const truncated = finishReason === "MAX_TOKENS" || finishReason === "LENGTH";
    if (truncated) {
      yield getTruncationNotice(params.locale);
    }
    params.onFinish?.({ finishReason, truncated, maxOutputTokens });
    return;
  }

  const openAiKey = process.env.OPENAI_API_KEY?.trim();
  if (!openAiKey) throw new Error("AI_NOT_CONFIGURED");

  const openai = new OpenAI({ apiKey: openAiKey });
  const stream = await openai.chat.completions.create(
    {
      model: status.chatModel,
      stream: true,
      max_tokens: maxOutputTokens,
      temperature: 0.2,
      messages: [
        { role: "system", content: groundedPrompt },
        ...params.messages.map((m) => ({ role: m.role, content: m.content })),
      ],
    },
    { signal: params.signal }
  );

  let finishReason: string | null = null;
  for await (const chunk of stream) {
    const choiceReason = chunk.choices[0]?.finish_reason;
    if (choiceReason) {
      finishReason = String(choiceReason);
    }
    const delta = chunk.choices[0]?.delta?.content;
    if (delta) {
      yield delta;
    }
  }

  const truncated = finishReason === "length";
  if (truncated) {
    yield getTruncationNotice(params.locale);
  }
  params.onFinish?.({ finishReason, truncated, maxOutputTokens });
}
