import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { extractSourceUrls, parseCsv } from "../src/lib/figures.js";

describe("parseCsv", () => {
  it("handles quoted fields, commas, doubled quotes and CRLF", () => {
    const text = '\uFEFFid,source_url,note\r\n1,https://a.test,"Table \'Rates\', row 2"\r\n2,https://b.test,"said ""hi"""\r\n';
    expect(parseCsv(text)).toEqual([
      ["id", "source_url", "note"],
      ["1", "https://a.test", "Table 'Rates', row 2"],
      ["2", "https://b.test", 'said "hi"'],
    ]);
  });

  it("ignores blank lines and keeps empty trailing fields", () => {
    expect(parseCsv("a,b,c\n1,,\n\n2,x,\n")).toEqual([
      ["a", "b", "c"],
      ["1", "", ""],
      ["2", "x", ""],
    ]);
  });
});

describe("extractSourceUrls", () => {
  const csv = [
    "id,value,source_url,retrieved_date",
    "fig-b,1472,https://example.com/shared,2026-12-21",
    "fig-a,1748,https://example.com/shared,2026-12-22",
    "fig-c,17.95,https://example.com/wage,2026-12-21",
  ].join("\n");

  it("groups figure ids by URL, sorted by URL and id", () => {
    expect(extractSourceUrls(csv)).toEqual([
      {
        url: "https://example.com/shared",
        figureIds: ["fig-a", "fig-b"],
        values: { "fig-a": "1748", "fig-b": "1472" },
        lastRetrieved: "2026-12-22",
      },
      { url: "https://example.com/wage", figureIds: ["fig-c"], values: { "fig-c": "17.95" }, lastRetrieved: "2026-12-21" },
    ]);
  });

  it("rejects a CSV missing the id or source_url column", () => {
    expect(() => extractSourceUrls("id,metric\nx,rent\n")).toThrow(/source_url/);
  });

  it("rejects a row without an id or URL", () => {
    expect(() => extractSourceUrls("id,source_url\nfig-a,\n")).toThrow(/missing id or source_url/);
  });

  it("reads every source in the real data/figures.csv", () => {
    const real = readFileSync(new URL("../../../data/figures.csv", import.meta.url), "utf8");
    const targets = extractSourceUrls(real);
    expect(targets).toHaveLength(30);
    const total = targets.reduce((sum, t) => sum + t.figureIds.length, 0);
    expect(total).toBe(69);
    const cmhcOntario = targets.find((t) => t.url.includes("geographyId=35"));
    expect(cmhcOntario?.figureIds).toHaveLength(18);
    expect(cmhcOntario?.figureIds.every((id) => id.startsWith("rent-"))).toBe(true);
    for (const target of targets) {
      expect(target.url.startsWith("https://")).toBe(true);
      expect(target.figureIds.length).toBeGreaterThan(0);
    }
  });
});
