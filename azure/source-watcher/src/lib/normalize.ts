import { createHash } from "node:crypto";

/** Strip BOM, unify line endings, drop trailing spaces per line, trim the ends. */
export function normalizeBody(body: string): string {
  return body
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/, ""))
    .join("\n")
    .trim();
}

export function sha256Hex(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

export function hashBody(body: string): string {
  return sha256Hex(normalizeBody(body));
}
