# Student Cost Map Canada

A free calculator for students picking a city: rent, student transit pass and minimum wage across
15 Canadian student cities, and the monthly gap for a given number of work hours. Every figure
shows its source and retrieval date.

- What we're building: [SPEC.md](SPEC.md)
- How agents work here: [AGENTS.md](AGENTS.md)
- Task queue: [tasks/](tasks/README.md)
- Decisions: [docs/DECISIONS.md](docs/DECISIONS.md)

```bash
npm install
npm test
```

Data: `data/figures.csv`. Each row carries `source_url`, `source_locator` and `retrieved_date`;
`npm test` fails if any is missing or stale.
