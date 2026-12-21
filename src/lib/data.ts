// Reads the CSVs at build/test time. Raw rows are returned unvalidated so tests can report every problem.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "csv-parse/sync";

// Astro bundles this module into dist/.prerender before running it, so resolve from the project root
// (the cwd of astro build/dev and vitest), not from import.meta.url.
const DATA_DIR = resolve(process.cwd(), "data");

export type RawRow = Record<string, string>;

export function readCsv(name: "cities.csv" | "figures.csv"): RawRow[] {
  const text = readFileSync(resolve(DATA_DIR, name), "utf8");
  return parse(text, { columns: true, skip_empty_lines: true, trim: true }) as RawRow[];
}

export function readHeader(name: "cities.csv" | "figures.csv"): string[] {
  const first = readFileSync(resolve(DATA_DIR, name), "utf8").split(/\r?\n/, 1)[0] ?? "";
  return first.split(",").map((s) => s.trim());
}
