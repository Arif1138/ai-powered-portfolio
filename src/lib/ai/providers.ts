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
}): AsyncGenerator<string, void, unknown> {
  const status = getAiConfigurationStatus();
  if (!status.activeChatProvider || !status.chatModel) {
    throw new Error("AI_NOT_CONFIGURED");
  }

  const groundedPrompt = `${ASK_ARIF_SYSTEM_INSTRUCTION}

Interface locale hint: ${params.locale === "tr" ? "Turkish (tr)" : "English (en)"}. Reply in the language of the visitor's latest message.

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
        maxOutputTokens: 600,
        temperature: 0.2,
        abortSignal: params.signal,
      },
    });

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        yield text;
      }
    }
    return;
  }

  const openAiKey = process.env.OPENAI_API_KEY?.trim();
  if (!openAiKey) throw new Error("AI_NOT_CONFIGURED");

  const openai = new OpenAI({ apiKey: openAiKey });
  const stream = await openai.chat.completions.create(
    {
      model: status.chatModel,
      stream: true,
      max_tokens: 600,
      temperature: 0.2,
      messages: [
        { role: "system", content: groundedPrompt },
        ...params.messages.map((m) => ({ role: m.role, content: m.content })),
      ],
    },
    { signal: params.signal }
  );

  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content;
    if (delta) {
      yield delta;
    }
  }
}
