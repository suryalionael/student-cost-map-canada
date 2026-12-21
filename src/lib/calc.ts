import { readCsv } from "./data";
import { CitySchema, FigureSchema, type City, type Figure } from "./schema";

export * from "./calc-core";

export function loadValidated(): { cities: City[]; figures: Figure[] } {
  const cities = readCsv("cities.csv").map((row) => CitySchema.parse(row));
  const figures = readCsv("figures.csv").map((row) => FigureSchema.parse(row));
  return { cities, figures };
}
