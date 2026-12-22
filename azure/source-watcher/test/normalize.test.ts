import { describe, expect, it } from "vitest";
import { normalizeBody, sha256Hex, showsValue } from "../src/lib/normalize.js";

describe("normalizeBody", () => {
  it("keeps only the visible text of an HTML page", () => {
    const page = "\uFEFF<html>\r\n<head><style>p{}</style></head><body><!-- build 1 --><p class='x'>Rent&nbsp;is</p> <b>$1,472</b></body></html>";
    expect(normalizeBody(page)).toBe("Rent is $1,472");
  });

  it("ignores a nonce, token or script that changes on every request", () => {
    const page = (id: string) =>
      `<html><script nonce="${id}">var t="${id}"</script><input value="${id}"><!-- ${id} --><p>$16.60</p></html>`;
    expect(normalizeBody(page("a1"))).toBe(normalizeBody(page("b2")));
  });

  it("still changes when visible content changes", () => {
    expect(normalizeBody("<p>$1,472</p>")).not.toBe(normalizeBody("<p>$1,500</p>"));
  });

  it("leaves a PDF alone, even when its bytes look like a tag", () => {
    expect(normalizeBody("%PDF-1.7\r\n<p >stream\r\n")).toBe("%PDF-1.7\n<p >stream");
  });
});

describe("showsValue", () => {
  it.each([
    ["Toronto 1,472 a", "1472"],
    ["costs $191.40 per term", "191.40"],
    ["Son coût de 159,76$ par session", "159.76"],
    ["at least $17 per hour.", "17.00"],
    ["the fee is $66.", "66"],
    ["total $1,472.00", "1472"],
  ])("finds the value in %j", (text, value) => expect(showsValue(text, value)).toBe(true));

  it.each([
    ["rent 11,472", "1472"],
    ["$17.95 per hour", "17"],
    ["$115.00", "15.00"],
    ["$66.50", "66"],
    ["no number here", "66"],
  ])("does not find it inside another number: %j", (text, value) => expect(showsValue(text, value)).toBe(false));
});

describe("sha256Hex", () => {
  it("matches the known SHA-256 of 'abc'", () => {
    expect(sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});
