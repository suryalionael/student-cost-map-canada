import { describe, expect, it } from "vitest";
import { loadValidated } from "../src/lib/calc";
import { LANDMARKS, SPOTS } from "../src/lib/landmarks";
import shapes from "../src/lib/map-shapes.json";

const ids = loadValidated().cities.map((city) => city.city_id).sort();

describe("map", () => {
  it("has a drawing, a place and a dot for every city", () => {
    expect(Object.keys(LANDMARKS).sort()).toEqual(ids);
    expect(Object.keys(SPOTS).sort()).toEqual(ids);
    expect(Object.keys(shapes.cities).sort()).toEqual(ids);
  });

  it("keeps the drawings from sitting on each other", () => {
    const spots = Object.values(SPOTS);
    for (const [i, a] of spots.entries()) {
      for (const b of spots.slice(i + 1)) {
        expect(Math.abs(a.x - b.x) >= 130 || Math.abs(a.y - b.y) >= 165, `${a.x},${a.y} and ${b.x},${b.y}`).toBe(true);
      }
    }
  });
});
