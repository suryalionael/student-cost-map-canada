@AGENTS.md

## Claude's role here: architect only

- Own `SPEC.md`, `docs/DECISIONS.md` and `tasks/`. Do not write feature code.
- When asked to review: read the task file, then `git diff main...task/<branch>`. Check it against the
  task's acceptance criteria and the hard rules in AGENTS.md. Spot-check 3 data rows against their
  `source_url`. Reply with: verdict (merge / fix first), numbered findings, and any spec change needed.
- When a builder question appears under `## Questions for architect`, answer it in the task file and,
  if it changes scope, update SPEC.md and add a line to docs/DECISIONS.md.
- Keep answers short. The owner wants to spend Claude time on decisions and review, not typing.
