export interface SourceTarget {
  url: string;
  figureIds: string[];
  /** Value of each figure as written in the CSV, by figure id. */
  values: Record<string, string>;
  /** Most recent retrieved_date among the figures, or "" when the column is absent. */
  lastRetrieved: string;
}

/**
 * Minimal RFC 4180 CSV parser: quoted fields, doubled quotes, CRLF or LF, optional UTF-8 BOM.
 * data/figures.csv is small and machine-generated, so no dependency is needed.
 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const input = text.replace(/^\uFEFF/, "");

  const endRow = () => {
    row.push(field);
    field = "";
    if (row.length > 1 || row[0] !== "") rows.push(row);
    row = [];
  };

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"' && field === "") {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      endRow();
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) endRow();
  return rows;
}

/**
 * Every distinct `source_url` in figures.csv, with the ids of the figures that cite it.
 * Sorted by URL so runs and stored rows are deterministic.
 */
export function extractSourceUrls(csvText: string): SourceTarget[] {
  const rows = parseCsv(csvText);
  const header = rows[0];
  if (!header) throw new Error("figures.csv is empty");
  const idCol = header.indexOf("id");
  const urlCol = header.indexOf("source_url");
  if (idCol === -1 || urlCol === -1) {
    throw new Error("figures.csv is missing the id or source_url column");
  }

  const valueCol = header.indexOf("value");
  const retrievedCol = header.indexOf("retrieved_date");

  const byUrl = new Map<string, SourceTarget>();
  for (const row of rows.slice(1)) {
    const id = (row[idCol] ?? "").trim();
    const url = (row[urlCol] ?? "").trim();
    if (id === "" || url === "") {
      throw new Error(`figures.csv row is missing id or source_url: ${row.join(",")}`);
    }
    const target = byUrl.get(url) ?? { url, figureIds: [], values: {}, lastRetrieved: "" };
    if (!target.figureIds.includes(id)) target.figureIds.push(id);
    target.values[id] = (row[valueCol] ?? "").trim();
    const retrieved = (row[retrievedCol] ?? "").trim();
    if (retrieved > target.lastRetrieved) target.lastRetrieved = retrieved;
    byUrl.set(url, target);
  }

  return [...byUrl.values()]
    .map((target) => ({ ...target, figureIds: [...target.figureIds].sort() }))
    .sort((a, b) => (a.url < b.url ? -1 : a.url > b.url ? 1 : 0));
}
