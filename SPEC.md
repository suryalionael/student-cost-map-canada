# Student Cost Map Canada — Spec v0.1

Status: draft, 2026-12-21. Owner of this file: architect (Claude). Builder reads only.

## 1. Problem

A student choosing a city for school or a co-op term can't easily answer: *"If I work N hours a
week at minimum wage, how far short of rent and transit am I each month, here versus there?"*
The numbers exist (CMHC, provinces, transit agencies) but are scattered and undated.

## 2. Users

- **Primary:** international students choosing between offers (limited by the off-campus work cap
  during academic sessions).
- **Secondary:** domestic students picking a co-op placement city.

## 3. Product (v1 scope)

### 3.1 Calculator (`/`)
Inputs:
| Input | Type | Default |
|---|---|---|
| City | select, 15 cities | Toronto |
| Student type | `international` \| `domestic` | international |
| Term type | `in_session` \| `scheduled_break` \| `coop` | in_session |
| Hours per week | number 0–60, step 0.5 | 20 (37.5 when term = coop) |
| Housing | `bachelor` \| `one_bedroom` \| `share_of_two_bedroom` | bachelor |
| Other monthly costs | number ≥ 0, CAD | 0 |

Outputs (all monthly, CAD):
- **Gross income** = `min_wage_hourly(province) × hours × WEEKS_PER_MONTH` (52/12).
- **Rent** per housing choice:
  - `bachelor`, `one_bedroom`: CMHC average rent for the city.
  - `share_of_two_bedroom`: CMHC 2-bedroom average ÷ 2. **Estimate**, computed, never stored.
- **Transit** = student pass, converted to a monthly amount (see §4.3).
- **Total costs** = rent + transit + other.
- **Monthly gap** = income − total costs. Negative is a shortfall, shown in words:
  "You'd be $X short each month" / "You'd have $X left".
- **Hours to break even** = total costs ÷ (wage × WEEKS_PER_MONTH), to 1 decimal.

Warnings (shown inline, not as modals):
- `international` + `in_session` + hours > `work_cap_hours_week` → "Off-campus work during
  academic sessions is capped at {cap} h/week for most study-permit holders. Source: {link, date}."
- Any output that uses an estimate → "estimate" badge with a tooltip saying how it was made.
- Gross-income note: "Before tax, CPP and EI."

Every number on screen has a footnote marker linking to its source row (source name, URL,
retrieved date, effective date).

### 3.2 Map + all cities (on `/`)
- The calculator page also shows all 15 cities for the same inputs. `/compare` redirects here.
- An illustrated map with one landmark per city, coloured in from the ground up by the share of costs
  the income covers. Choosing a landmark selects that city. It is inline SVG, with no map tiles.
- A sortable table of all cities, best gap first: gap, hours to break even, rent, transit, wage,
  income. It is the accessible equivalent of the map and is always visible.
- Cities missing any required figure are listed below the table as "Not enough data yet", not
  ranked with zeros.

### 3.3 Methodology (`/methodology`)
A short page: a worked example computed at build, the notes in `docs/methodology.md`, and
**every row in `data/figures.csv`** (place, value, source link, effective, retrieved, estimate),
grouped by metric in collapsed sections.

### 3.4 Out of scope for v1
Food, phone, tuition, taxes/net pay, utilities, part-time wages above minimum, French UI
(planned v2), user accounts, any backend.

## 4. Data

### 4.1 Cities — `data/cities.csv`
15 cities, one row each. `cma_name` is the name CMHC uses for the census metropolitan area.
`reference_school` is the school whose student transit pass we price. Columns:
`city_id, name, province, cma_name, reference_school, lat, lon`.

### 4.2 Figures — `data/figures.csv`
One row per sourced number. Validated by `src/lib/schema.ts`; tested by
`tests/provenance.test.ts`.

| Column | Rule |
|---|---|
| `id` | unique, kebab-case: `{metric}-{scope}-{period}` e.g. `rent-bachelor-toronto-2025-10` |
| `metric` | one of §4.4 |
| `scope` | a `city_id`, a province code (`ON`), or `CA` |
| `value` | number > 0 |
| `unit` | must match the metric (§4.4) |
| `period` | what the number describes: `2025-10` (survey month) or `2026-09/2026-12` (term) |
| `effective_date` | ISO date the value takes effect (wage: date in force; rent: survey month start) |
| `source_name` | publisher + document, e.g. `CMHC Rental Market Survey 2025` |
| `source_url` | `https://`, the page the value was copied from |
| `source_locator` | how to find the number on that page (table/row/column) |
| `retrieved_date` | ISO date copied; not in the future; not older than 400 days (forces yearly refresh) |
| `is_estimate` | `true`/`false` |
| `term_months` | required when unit is `CAD/term`, blank otherwise |
| `notes` | required when `is_estimate=true` |

### 4.3 Transit conversion
- `CAD/month` → as is.
- `CAD/term` → value ÷ `term_months`.
- `CAD/year` → value ÷ 12.
- Passes bundled into tuition (U-Pass) are still recorded at their fee and labelled
  "included in student fees at {reference_school}" in the UI (`notes` holds that fact).

### 4.4 Metrics
| metric | scope | unit | source family |
|---|---|---|---|
| `rent_bachelor` | city | `CAD/month` | CMHC Rental Market Survey (HMIP) |
| `rent_one_bedroom` | city | `CAD/month` | CMHC Rental Market Survey |
| `rent_two_bedroom` | city | `CAD/month` | CMHC Rental Market Survey |
| `transit_student_pass` | city | `CAD/month` \| `CAD/term` \| `CAD/year` | transit agency or student union |
| `min_wage_hourly` | province | `CAD/hour` | provincial government page |
| `work_cap_hours_week` | `CA` | `hours/week` | IRCC (canada.ca) |

Rule for minimum wage: store **both** the current rate and any announced future rate as separate
rows. The app uses the row with the latest `effective_date` ≤ today (build date).

### 4.5 Known data caveats (must appear on /methodology)
1. CMHC averages cover purpose-built rentals and include long-term tenants. New leases,
   especially in Toronto and Vancouver, usually cost more. We show CMHC as the floor.
2. "Share of a 2-bedroom" is an estimate; real room rents vary.
3. Minimum wage is the general adult rate; some provinces have different student rates.
4. Gross income only.

## 5. Architecture

- **Site:** Astro (static output) + TypeScript, deployed on **Vercel** (free Hobby tier). All data
  is read from CSV at build time; the output is plain HTML/JS.
- **Map:** inline SVG. Outlines come from Natural Earth via `scripts/build-map-shapes.py`; the
  landmarks are drawn in `src/lib/landmarks.ts`.
- **Tests:** Vitest. CI on GitHub Actions: `npm ci && npm test && npm run build`.
- **Azure (phase 2, not on the site's critical path):** a weekly timer-triggered Azure Function
  ("source watcher") that fetches every `source_url`, stores status + content hash in Azure Table
  Storage, and opens a GitHub issue when a source changes or breaks. See `docs/azure.md`.
  The site must work if Azure is off.

## 6. Done = v1

- [ ] All 15 cities have every required metric, or are explicitly listed as missing.
- [ ] `npm test` green, including provenance checks, in CI.
- [ ] Calculator and methodology pages live on Vercel.
- [ ] Lighthouse accessibility ≥ 95 on every page.
- [ ] `docs/refresh-checklist.md` walked through once end to end.
