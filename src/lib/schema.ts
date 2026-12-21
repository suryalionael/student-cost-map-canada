// Data contract for data/cities.csv and data/figures.csv. Architect-owned: see SPEC.md §4.
import { z } from "zod";

export const PROVINCES = ["AB", "BC", "MB", "NB", "NL", "NS", "NT", "NU", "ON", "PE", "QC", "SK", "YT"] as const;

export const METRIC_UNITS = {
  rent_bachelor: ["CAD/month"],
  rent_one_bedroom: ["CAD/month"],
  rent_two_bedroom: ["CAD/month"],
  transit_student_pass: ["CAD/month", "CAD/term", "CAD/year"],
  min_wage_hourly: ["CAD/hour"],
  work_cap_hours_week: ["hours/week"],
} as const;

export type Metric = keyof typeof METRIC_UNITS;
export const METRICS = Object.keys(METRIC_UNITS) as Metric[];

/** Which kind of scope each metric uses. */
export const METRIC_SCOPE: Record<Metric, "city" | "province" | "country"> = {
  rent_bachelor: "city",
  rent_one_bedroom: "city",
  rent_two_bedroom: "city",
  transit_student_pass: "city",
  min_wage_hourly: "province",
  work_cap_hours_week: "country",
};

/** Hours/week → per month. Never use a literal elsewhere. */
export const WEEKS_PER_MONTH = 52 / 12;

/** Max age of retrieved_date before tests fail (forces the yearly refresh). */
export const MAX_RETRIEVED_AGE_DAYS = 400;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "must be YYYY-MM-DD").refine(
  (s) => !Number.isNaN(Date.parse(s + "T00:00:00Z")) && new Date(s + "T00:00:00Z").toISOString().startsWith(s),
  "not a real calendar date",
);

export const CitySchema = z.object({
  city_id: z.string().regex(/^[a-z]+$/),
  name: z.string().min(1),
  province: z.enum(PROVINCES),
  cma_name: z.string().min(1),
  reference_school: z.string().min(1),
  lat: z.coerce.number().min(41).max(84),
  lon: z.coerce.number().min(-142).max(-52),
});
export type City = z.infer<typeof CitySchema>;

export const FigureSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "kebab-case"),
    metric: z.enum(METRICS as [Metric, ...Metric[]]),
    scope: z.string().min(1),
    value: z.coerce.number().positive(),
    unit: z.string().min(1),
    period: z.string().regex(/^\d{4}-\d{2}(\/\d{4}-\d{2})?$/, "YYYY-MM or YYYY-MM/YYYY-MM"),
    effective_date: isoDate,
    source_name: z.string().min(3),
    source_url: z.string().url().startsWith("https://", "source_url must be https"),
    source_locator: z.string().min(5, "say where on the page the number is"),
    retrieved_date: isoDate,
    is_estimate: z.enum(["true", "false"]).transform((v) => v === "true"),
    term_months: z.string().transform((v, ctx) => {
      if (v === "") return null;
      const n = Number(v);
      if (!Number.isInteger(n) || n < 1 || n > 12) {
        ctx.addIssue({ code: "custom", message: "term_months must be an integer 1–12" });
        return z.NEVER;
      }
      return n;
    }),
    notes: z.string(),
  })
  .superRefine((f, ctx) => {
    const units: readonly string[] = METRIC_UNITS[f.metric];
    if (!units.includes(f.unit)) {
      ctx.addIssue({ code: "custom", path: ["unit"], message: `unit for ${f.metric} must be one of ${units.join(", ")}` });
    }
    if ((f.unit === "CAD/term") !== (f.term_months !== null)) {
      ctx.addIssue({ code: "custom", path: ["term_months"], message: "term_months is required for CAD/term and only for CAD/term" });
    }
    if (f.is_estimate && f.notes.trim() === "") {
      ctx.addIssue({ code: "custom", path: ["notes"], message: "estimates must explain themselves in notes" });
    }
  });
export type Figure = z.infer<typeof FigureSchema>;
