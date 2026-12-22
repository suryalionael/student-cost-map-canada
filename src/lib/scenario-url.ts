import type { Housing, Scenario, StudentType, TermType } from "./calc-core";

export const MAX_HOURS = 60;

export const DEFAULT_SCENARIO: Scenario = {
  cityId: "toronto",
  studentType: "international",
  termType: "in_session",
  hoursPerWeek: 20,
  housing: "bachelor",
  otherMonthly: 0,
};

const STUDENT_TYPES: StudentType[] = ["international", "domestic"];
const TERM_TYPES: TermType[] = ["in_session", "scheduled_break", "coop"];
const HOUSING: Housing[] = ["bachelor", "one_bedroom", "share_of_two_bedroom"];

export function defaultHours(term: TermType): number {
  return term === "coop" ? 37.5 : DEFAULT_SCENARIO.hoursPerWeek;
}

/** Query string for a scenario, "" when every field is at its default. The city is written only if given. */
export function scenarioQuery(scenario: Omit<Scenario, "cityId">, cityId?: string): string {
  const params = new URLSearchParams();
  if (cityId) params.set("city", cityId);
  if (scenario.studentType !== DEFAULT_SCENARIO.studentType) params.set("student", scenario.studentType);
  if (scenario.termType !== DEFAULT_SCENARIO.termType) params.set("term", scenario.termType);
  if (scenario.hoursPerWeek !== defaultHours(scenario.termType)) params.set("hours", String(scenario.hoursPerWeek));
  if (scenario.housing !== DEFAULT_SCENARIO.housing) params.set("housing", scenario.housing);
  if (scenario.otherMonthly !== 0) params.set("other", String(scenario.otherMonthly));
  const query = params.toString();
  return query === "" ? "" : `?${query}`;
}

/** Reads a shared link. Anything missing or invalid falls back to its default. */
export function parseScenario(search: string, cityIds: string[]): Scenario {
  const params = new URLSearchParams(search);
  const oneOf = <T extends string>(name: string, allowed: T[], fallback: T): T =>
    allowed.find((value) => value === params.get(name)) ?? fallback;
  const amount = (name: string, max: number, fallback: number): number => {
    const raw = params.get(name)?.trim();
    const value = Number(raw);
    return raw && Number.isFinite(value) && value >= 0 && value <= max ? value : fallback;
  };

  const termType = oneOf("term", TERM_TYPES, DEFAULT_SCENARIO.termType);
  return {
    cityId: oneOf("city", cityIds, DEFAULT_SCENARIO.cityId),
    studentType: oneOf("student", STUDENT_TYPES, DEFAULT_SCENARIO.studentType),
    termType,
    hoursPerWeek: amount("hours", MAX_HOURS, defaultHours(termType)),
    housing: oneOf("housing", HOUSING, DEFAULT_SCENARIO.housing),
    otherMonthly: amount("other", 1_000_000, DEFAULT_SCENARIO.otherMonthly),
  };
}
