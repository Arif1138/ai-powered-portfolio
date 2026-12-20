import type { SourceCitation } from "./types";

export interface StoredVerifiedLink {
  label: string;
  url: string;
}

export interface StoredChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceCitation[];
  verifiedLinks?: StoredVerifiedLink[];
  truncated?: boolean;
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

      const sanitizedLinks = Array.isArray(entry.verifiedLinks)
        ? entry.verifiedLinks
            .map((link): StoredVerifiedLink | null => {
              if (!isPlainObject(link)) return null;
              if (typeof link.label !== "string" || !link.label.trim()) return null;
              if (typeof link.url !== "string" || !link.url.trim()) return null;
              const url = link.url.trim();
              // Allow strictly relative portfolio paths (block javascript:, data:, external hosts)
              if (!url.startsWith("/") || url.startsWith("//")) return null;
              return {
                label: link.label.trim().slice(0, 120),
                url: url.slice(0, 300),
              };
            })
            .filter((l): l is StoredVerifiedLink => l !== null)
            .slice(0, 6)
        : undefined;

      messages.push({
        id,
        role: entry.role,
        content,
        ...(sanitizedSources && sanitizedSources.length > 0
          ? { sources: sanitizedSources }
          : {}),
        ...(sanitizedLinks && sanitizedLinks.length > 0
          ? { verifiedLinks: sanitizedLinks }
          : {}),
        ...(entry.truncated === true ? { truncated: true } : {}),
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

const MAX_OUTGOING_PRIOR_TURNS = 6;
const MAX_OUTGOING_PRIOR_TURN_CHARS = 1100;
const MAX_OUTGOING_PRIOR_TOTAL_CHARS = 5200;
const MAX_OUTGOING_LATEST_USER_CHARS = 500;
const MAX_OUTGOING_LATEST_ASSISTANT_CHARS = 1150;

function compactMarkdownForHistory(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\((?:https?:\/\/|\/)[^)]+\)/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function truncateHistoryTurn(text: string, maxChars: number): string {
  const clean = text.trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, maxChars - 1).trimEnd()}…`;
}

/**
 * Prepares client conversation history for POST /api/chat without weakening
 * server-side ChatRequestSchema limits (<= 1200 chars/turn, <= 6000 total, <= 10 turns).
 * Full Markdown answers remain untouched in browser UI and sessionStorage.
 */
export function buildOutgoingChatHistory(
  messages: readonly StoredChatMessage[]
): { role: "user" | "assistant"; content: string }[] {
  const nonEmpty = messages.filter((m) => m.content.trim().length > 0);
  if (nonEmpty.length === 0) return [];

  const latestRaw = nonEmpty[nonEmpty.length - 1]!;
  const latest = {
    role: latestRaw.role,
    content: truncateHistoryTurn(
      latestRaw.content,
      latestRaw.role === "user"
        ? MAX_OUTGOING_LATEST_USER_CHARS
        : MAX_OUTGOING_LATEST_ASSISTANT_CHARS
    ),
  };

  const priorSlice = nonEmpty
    .slice(Math.max(0, nonEmpty.length - (MAX_OUTGOING_PRIOR_TURNS + 1)), -1)
    .map((m) => {
      const prepared =
        m.role === "assistant" ? compactMarkdownForHistory(m.content) : m.content;
      return {
        role: m.role,
        content: truncateHistoryTurn(prepared, MAX_OUTGOING_PRIOR_TURN_CHARS),
      };
    });

  const keptPrior: { role: "user" | "assistant"; content: string }[] = [];
  let priorBudgetUsed = 0;

  for (let i = priorSlice.length - 1; i >= 0; i -= 1) {
    const turn = priorSlice[i]!;
    if (priorBudgetUsed + turn.content.length > MAX_OUTGOING_PRIOR_TOTAL_CHARS) {
      break;
    }
    priorBudgetUsed += turn.content.length;
    keptPrior.unshift(turn);
  }

  return [...keptPrior, latest];
}
