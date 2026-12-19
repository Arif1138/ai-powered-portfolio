import type { SourceCitation } from "./types";

export interface StoredChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceCitation[];
  isStatusNotice?: boolean;
}

export interface SanitizedSessionState {
  valid: boolean;
  messages: StoredChatMessage[];
  followUps: string[];
  contextProjects: string[];
}

const VALID_SOURCE_TYPES = new Set<SourceCitation["sourceType"]>([
  "profile",
  "cv",
  "repo_metadata",
  "readme",
  "source_code",
]);

const MAX_STORED_MESSAGES = 16;
const MAX_STORED_MESSAGE_CHARS = 4000;
const MAX_STORED_FOLLOWUPS = 3;
const MAX_STORED_CONTEXT_PROJECTS = 6;
const MAX_STORED_SOURCES = 10;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sanitizeSourceCitation(raw: unknown): SourceCitation | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.sourceTitle !== "string" || !raw.sourceTitle.trim()) return null;
  if (typeof raw.publicUrl !== "string" || !raw.publicUrl.trim()) return null;
  const url = raw.publicUrl.trim();
  if (
    !url.startsWith("/") &&
    !url.startsWith("https://") &&
    !url.startsWith("http://")
  ) {
    return null;
  }
  const sourceType = raw.sourceType as SourceCitation["sourceType"];
  if (!VALID_SOURCE_TYPES.has(sourceType)) return null;

  return {
    sourceTitle: raw.sourceTitle.trim().slice(0, 200),
    sourceType,
    repository:
      typeof raw.repository === "string" && raw.repository.trim()
        ? raw.repository.trim().slice(0, 140)
        : null,
    filePath:
      typeof raw.filePath === "string" && raw.filePath.trim()
        ? raw.filePath.trim().slice(0, 220)
        : null,
    publicUrl: url.slice(0, 500),
  };
}

/**
 * Strictly validates and sanitizes sessionStorage payloads for Ask Arif AI 3.0.
 * Drops corrupted JSON, forged "system"/unknown roles, and empty interrupted
 * assistant placeholders left behind by mid-stream page refreshes.
 */
export function sanitizeStoredSession(raw: string | null): SanitizedSessionState {
  if (!raw || typeof raw !== "string") {
    return { valid: false, messages: [], followUps: [], contextProjects: [] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { valid: false, messages: [], followUps: [], contextProjects: [] };
  }

  if (!isPlainObject(parsed)) {
    return { valid: false, messages: [], followUps: [], contextProjects: [] };
  }

  const messages: StoredChatMessage[] = [];
  if (Array.isArray(parsed.messages)) {
    for (let i = 0; i < parsed.messages.length; i += 1) {
      const entry = parsed.messages[i];
      if (!isPlainObject(entry)) continue;
      if (entry.role !== "user" && entry.role !== "assistant") continue;
      if (typeof entry.content !== "string") continue;
      const content = entry.content.trim().slice(0, MAX_STORED_MESSAGE_CHARS);
      if (!content) continue;

      const id =
        typeof entry.id === "string" && entry.id.trim()
          ? entry.id.trim().slice(0, 80)
          : `${entry.role === "user" ? "u" : "a"}-restored-${i}`;

      const sanitizedSources = Array.isArray(entry.sources)
        ? entry.sources
            .map(sanitizeSourceCitation)
            .filter((s): s is SourceCitation => s !== null)
            .slice(0, MAX_STORED_SOURCES)
        : undefined;

      messages.push({
        id,
        role: entry.role,
        content,
        ...(sanitizedSources && sanitizedSources.length > 0
          ? { sources: sanitizedSources }
          : {}),
        ...(entry.isStatusNotice === true ? { isStatusNotice: true } : {}),
      });
    }
  }

  const boundedMessages = messages.slice(-MAX_STORED_MESSAGES);
  const followUps = Array.isArray(parsed.followUps)
    ? parsed.followUps
        .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        .map((item) => item.trim().slice(0, 220))
        .slice(0, MAX_STORED_FOLLOWUPS)
    : [];
  const contextProjects = Array.isArray(parsed.contextProjects)
    ? parsed.contextProjects
        .filter(
          (item): item is string =>
            typeof item === "string" && /^[a-z0-9-]+$/i.test(item.trim())
        )
        .map((item) => item.trim().slice(0, 80))
        .slice(0, MAX_STORED_CONTEXT_PROJECTS)
    : [];

  const valid =
    boundedMessages.length > 0 || followUps.length > 0 || contextProjects.length > 0;

  return {
    valid,
    messages: boundedMessages,
    followUps,
    contextProjects,
  };
}
