import { createHash } from "node:crypto";

const looksLikeHtml = (body: string): boolean => /<(!doctype html|html|body|p|table|div)\b/i.test(body);

/**
 * The text a reader sees, on one line. Scripts, styles, comments and attributes are dropped: many
 * government and university pages put a fresh nonce, token or build id there on every request, so
 * hashing the raw HTML would report a change every week.
 * Anything that isn't HTML (the PDF source) is only trimmed and gets consistent line endings.
 */
export function normalizeBody(body: string): string {
  const text = body.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (text.startsWith("%PDF") || !looksLikeHtml(text)) return text.trim();
  return text
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;|&#xa0;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The ways a CSV value can be written on a page: 1472 → "1472", "1,472"; 159.76 → also "159,76". */
function spellings(value: string): string[] {
  const amount = Number(value);
  if (value === "" || !Number.isFinite(amount)) return [];
  const grouped = (text: string) => text.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const fixed = amount.toFixed(2);
  const forms = [fixed, fixed.replace(".", ",")];
  if (amount >= 1000) forms.push(`${grouped(fixed.slice(0, -3))}${fixed.slice(-3)}`);
  if (Number.isInteger(amount)) forms.push(String(amount), grouped(String(amount)));
  return forms;
}

/** True when the page text shows the value as a whole number, not as part of a longer one. */
export function showsValue(text: string, value: string): boolean {
  return spellings(value).some((form) =>
    new RegExp(`(?<![\\d.,])${form.replace(".", "\\.")}(?![\\d]|[.,]\\d)`).test(text),
  );
}

export function sha256Hex(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}
