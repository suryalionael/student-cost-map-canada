# Methodology

> Rendered at /methodology. The per-figure source table is generated from `data/figures.csv`
> and appended below this text automatically (T08). Builder: keep the headings; fill the TODOs
> only with facts you can cite.

## What this tool answers
If you work a given number of hours a week at the provincial minimum wage, how does your monthly
gross income compare with rent and a student transit pass in each of 15 Canadian student cities?

## Formulas
- Monthly gross income = hourly minimum wage × hours per week × 52 ÷ 12
- Monthly costs = rent + transit pass (monthly equivalent) + any other costs you enter
- Monthly gap = income − costs
- Hours to break even = costs ÷ (wage × 52 ÷ 12)

## Where the numbers come from
- **Rent:** CMHC Rental Market Survey, average rent by bedroom type, for each census metropolitan
  area (CMA). Survey month: TODO.
- **Minimum wage:** each province's official minimum wage page. The rate in force on the build
  date is used.
- **Transit:** the student pass at the reference school listed for each city.
- **Work cap:** IRCC guidance on off-campus work for study-permit holders.

## Limits you should know
1. CMHC averages include tenants who moved in years ago and cover purpose-built rentals only.
   A new lease usually costs more, especially in Toronto and Vancouver. Treat rent as a floor.
2. "Share of a 2-bedroom" is half the CMHC 2-bedroom average: an estimate, not a measured room rent.
3. Income is before tax, CPP and EI.
4. Minimum wage is the general adult rate. TODO: list provinces with different student rates, with sources.
5. Not included: food, phone, utilities, tuition, insurance.

## Updates
Figures are refreshed once a year (see the refresh checklist). Every figure shows the date it was retrieved.
