// Reads the CSVs at build/test time. Raw rows are returned unvalidated so tests can report every problem.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "csv-parse/sync";

const DATA_DIR = fileURLToPath(new URL("../../data/", import.meta.url));

export type RawRow = Record<string, string>;

export function readCsv(name: "cities.csv" | "figures.csv"): RawRow[] {
  const text = readFileSync(DATA_DIR + name, "utf8");
  return parse(text, { columns: true, skip_empty_lines: true, trim: true }) as RawRow[];
}

export function readHeader(name: "cities.csv" | "figures.csv"): string[] {
  const first = readFileSync(DATA_DIR + name, "utf8").split(/\r?\n/, 1)[0] ?? "";
  return first.split(",").map((s) => s.trim());
}
