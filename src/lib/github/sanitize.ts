/**
 * Sanitizes untrusted repository text (READMEs, descriptions, code snippets)
 * before storing in snapshots, rendering in UI, or indexing into RAG.
 */

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const SCRIPT_TAG_RE = /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi;
const STYLE_TAG_RE = /<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi;
const IFRAME_TAG_RE = /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi;
const OBJECT_TAG_RE = /<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi;
const EMBED_TAG_RE = /<embed\b[^>]*>/gi;
const HTML_COMMENT_RE = /<!--[\s\S]*?-->/g;
const EVENT_HANDLER_RE = /\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;

export function sanitizeRepoText(raw: string, maxLength = 8000): string {
  if (!raw) return "";
  const cleaned = raw
    .replace(CONTROL_CHARS_RE, "")
    .replace(SCRIPT_TAG_RE, "")
    .replace(STYLE_TAG_RE, "")
    .replace(IFRAME_TAG_RE, "")
    .replace(OBJECT_TAG_RE, "")
    .replace(EMBED_TAG_RE, "")
    .replace(HTML_COMMENT_RE, "")
    .replace(EVENT_HANDLER_RE, "")
    .trim();

  if (cleaned.length <= maxLength) {
    return cleaned;
  }
  return `${cleaned.slice(0, maxLength).trimEnd()}\n…`;
}

export function sanitizeCodeExcerpt(
  raw: string,
  maxLines = 42,
  maxChars = 2400
): { excerpt: string; linesCount: number } {
  if (!raw) return { excerpt: "", linesCount: 0 };
  const cleaned = raw.replace(CONTROL_CHARS_RE, "");
  const allLines = cleaned.replace(/\r\n/g, "\n").split("\n");
  const slicedLines = allLines.slice(0, maxLines);
  let excerpt = slicedLines.join("\n").trimEnd();
  if (excerpt.length > maxChars) {
    excerpt = `${excerpt.slice(0, maxChars).trimEnd()}\n// …`;
  }
  return {
    excerpt,
    linesCount: allLines.length,
  };
}

/**
 * Extracts readable Python code cells from a Jupyter .ipynb JSON string
 * safely without executing anything.
 */
export function extractNotebookCodePreview(rawIpynb: string): string {
  try {
    const parsed = JSON.parse(rawIpynb) as {
      cells?: { cell_type?: string; source?: string[] | string }[];
    };
    if (!Array.isArray(parsed.cells)) return "";
    const codeBlocks = parsed.cells
      .filter((cell) => cell.cell_type === "code")
      .slice(0, 6)
      .map((cell) =>
        Array.isArray(cell.source) ? cell.source.join("") : cell.source ?? ""
      )
      .filter((block) => block.trim().length > 0);
    return codeBlocks.join("\n\n# ---\n\n");
  } catch {
    return "";
  }
}
