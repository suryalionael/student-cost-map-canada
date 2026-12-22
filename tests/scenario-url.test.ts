import { describe, expect, it } from "vitest";
import { DEFAULT_SCENARIO, parseScenario, scenarioQuery } from "../src/lib/scenario-url";
import type { Scenario } from "../src/lib/calc-core";

const cityIds = ["toronto", "halifax"];

describe("scenarioQuery", () => {
  it("leaves defaults out", () => {
    expect(scenarioQuery(DEFAULT_SCENARIO)).toBe("");
    expect(scenarioQuery(DEFAULT_SCENARIO, "halifax")).toBe("?city=halifax");
    expect(scenarioQuery({ ...DEFAULT_SCENARIO, termType: "coop", hoursPerWeek: 37.5 })).toBe("?term=coop");
  });

  it("round-trips every field", () => {
    const scenario: Scenario = {
      cityId: "halifax",
      studentType: "domestic",
      termType: "coop",
      hoursPerWeek: 0,
      housing: "share_of_two_bedroom",
      otherMonthly: 450.5,
    };
    expect(parseScenario(scenarioQuery(scenario, scenario.cityId), cityIds)).toEqual(scenario);
  });
});

describe("parseScenario", () => {
  it("falls back to defaults for missing or invalid values", () => {
    expect(parseScenario("", cityIds)).toEqual(DEFAULT_SCENARIO);
    expect(parseScenario("?city=atlantis&student=x&term=y&hours=-3&housing=tent&other=abc", cityIds)).toEqual(DEFAULT_SCENARIO);
    expect(parseScenario("?hours=61", cityIds).hoursPerWeek).toBe(20);
    expect(parseScenario("?hours=", cityIds).hoursPerWeek).toBe(20);
  });

  it("uses the co-op default hours when only the term is given", () => {
    expect(parseScenario("?term=coop", cityIds).hoursPerWeek).toBe(37.5);
  });
});
