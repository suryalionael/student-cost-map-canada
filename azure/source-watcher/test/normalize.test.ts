import { describe, expect, it } from "vitest";
import { hashBody, normalizeBody, sha256Hex } from "../src/lib/normalize.js";

describe("normalizeBody", () => {
  it("ignores BOM, line-ending style, trailing spaces and outer blank lines", () => {
    const a = "\uFEFF<html>\r\n  <body>Hi</body>   \r\n</html>\r\n\r\n";
    const b = "<html>\n  <body>Hi</body>\n</html>";
    expect(normalizeBody(a)).toBe(b);
    expect(hashBody(a)).toBe(hashBody(b));
  });

  it("still changes when visible content changes", () => {
    expect(hashBody("<p>$1,472</p>")).not.toBe(hashBody("<p>$1,500</p>"));
  });

  it("keeps indentation inside the document and trims the outer ends", () => {
    expect(normalizeBody("  <a>\n  <b>  ")).toBe("<a>\n  <b>");
    expect(normalizeBody("<a>\n  <b>")).not.toBe(normalizeBody("<a>\n<b>"));
  });
});

describe("sha256Hex", () => {
  it("matches the known SHA-256 of 'abc'", () => {
    expect(sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});
