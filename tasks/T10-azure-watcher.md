# T10 — Azure source watcher (phase 2)

## Goal
Implement `docs/azure.md`: weekly Azure Function that checks every `source_url` and opens GitHub issues on change/breakage.

## Do
- `azure/source-watcher/`: TypeScript, Azure Functions v4 programming model, timer trigger.
  Pure logic (`diffChecks(prev, current) → changes[]`, URL extraction from figures.csv) in separate files with vitest tests.
  Network and Table Storage calls behind small interfaces so tests don't hit the network.
- Reads `data/figures.csv` from the repo's raw GitHub URL at runtime (config `FIGURES_CSV_URL`).
- One issue per run at most; update the open `source-changed` issue instead of creating duplicates.
- `azure/infra/main.bicep`: Function App (Flex Consumption), Storage account, app settings. No secrets in Bicep.
- `.github/workflows/azure-watcher.yml`: deploy on changes under `azure/**`, using OIDC (`azure/login` with federated credential).
- README section: local run with Functions Core Tools + Azurite.

## Acceptance
Watcher tests green in CI; owner deploys once and a manual run creates a sensible issue.

## Owner prerequisites
Azure subscription, a $5 budget alert, `az` CLI, Functions Core Tools, a fine-grained GitHub token (issues: write, this repo only).

## Questions for architect

## Builder report
