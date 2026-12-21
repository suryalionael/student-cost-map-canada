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

### What changed
- `azure/source-watcher/` — its own package (`type: module`, Node ≥ 22, build via `tsc -p tsconfig.build.json` → `dist/`):
  - `src/lib/figures.ts`: small RFC 4180 CSV parser (quotes, doubled quotes, CRLF/LF, BOM) and `extractSourceUrls(csvText)` → distinct `source_url` with the ids of the figures that cite it, sorted by URL/id.
  - `src/lib/normalize.ts`: `normalizeBody` (strip BOM, unify line endings, drop trailing whitespace per line, trim ends), `sha256Hex`, `hashBody`.
  - `src/lib/diff.ts`: `CheckRecord` (`url, checkedAt, httpStatus, sha256`), `diffChecks(previous, current)` → `Change[]` with kinds `http-error`, `content-changed`, `recovered`, `baseline` (unchanged omitted), plus `isProblem`.
  - `src/lib/report.ts`: `ISSUE_TITLE`, `ISSUE_LABEL = "source-changed"`, `renderIssueBody(problems, checkedAt)` — one markdown body with "Fetch failures" then "Changed pages", each URL with its figure ids and the refresh-checklist instruction.
  - `src/lib/watcher.ts`: `runWatcher(csvText, { fetcher, store, tracker, now, timeoutMs })` — extracts URLs, loads previous checks, fetches each URL sequentially (catch → status 0, empty hash), hashes 200 bodies, saves the run, diffs, and if there are problems updates the open `source-changed` issue or creates one; returns `{ checked, changes, problems, issue }`.
  - `src/storage.ts`: `TableCheckStore` (`CheckStore` over `@azure/data-tables`): one row per URL in `sourceChecks`, partition `source`, row key = first 32 hex chars of sha256(url); `connect(env)` uses `STORAGE_CONNECTION_STRING` (Azurite/local or `UseDevelopmentStorage=true`) or, on Azure, `STORAGE_ACCOUNT_NAME` + `DefaultAzureCredential`; creates the table if missing.
  - `src/github.ts`: `GitHubIssueTracker` (`findOpenIssue` — first open issue with the label, skipping PRs; `createIssue`; `updateIssue`) against the GitHub REST API.
  - `src/http.ts`: `fetchSource` (20 s `AbortSignal.timeout`, redirect follow, `User-Agent: student-cost-map-source-watcher`).
  - `src/functions/sourceWatcher.ts`: `app.timer("sourceWatcher", { schedule: "0 0 9 * * 1" })`; fetches `FIGURES_CSV_URL`, wires store/tracker/fetcher, logs a one-line summary.
  - `package.json`, `package-lock.json`, `tsconfig.json` (typecheck incl. tests), `tsconfig.build.json`, `host.json`, `local.settings.json.example`, `.funcignore`.
  - `test/`: `figures`, `normalize`, `diff`, `report`, `watcher`, `github` (6 files, 33 tests).
- `azure/infra/main.bicep`: Standard LRS storage account (`allowSharedKeyAccess: false`, TLS 1.2), `deployments` container, `sourceChecks` table, Flex Consumption server farm (`FC1`), Node 22 function app with system-assigned identity, identity-based deployment storage and `AzureWebJobsStorage`, app settings via the `appsettings` config resource (storage account name, `FIGURES_CSV_URL`, `GITHUB_REPOSITORY`, `GITHUB_TOKEN` as a `@secure()` parameter), and three role assignments (Storage Blob/Queue/Table Data Contributor) for the app identity. Outputs `functionAppName`, `storageAccountName`, `checksTableName`.
- `.github/workflows/azure-watcher.yml`: `test` job on push/PR touching `azure/**` or the workflow (npm ci, typecheck, test, build); `deploy` job on push to `main` only (build + `npm prune --omit=dev`, `azure/login@v3` OIDC with `vars.AZURE_CLIENT_ID/TENANT_ID/SUBSCRIPTION_ID`, `az deployment group create` with `vars.AZURE_RESOURCE_GROUP` and secret `SOURCE_WATCHER_GH_TOKEN`, then `Azure/functions-action@v1` with `respect-funcignore: true`).
- `vitest.config.ts` at the root: excludes `azure/**` so `npm test` stays the site's suite; the watcher suite runs in its own package / CI job.
- `README.md`: "Source watcher (Azure, phase 2)" section covering local run (Core Tools + Azurite), tests, and the repository variables/secret and permissions the owner sets.
- Dependencies added in `azure/source-watcher`: `@azure/functions` (Functions v4 programming model for the timer function), `@azure/data-tables` (Table Storage client for check records), `@azure/identity` (`DefaultAzureCredential` so Azure uses the function app's managed identity instead of a storage key), dev `@types/node`, `typescript`, `vitest` (same versions as the root). `npx azurite` in the README is a docs-only local tool, not a dependency.

### Behaviour and decisions
- First run is a silent baseline: URLs with no stored record and HTTP 200 produce `baseline` changes and no issue; the run still saves every record.
- A non-200 or failed/timed-out request is reported on every run it occurs (so a source that stays broken keeps the open issue updated). Content change = HTTP 200 with a different normalized-body hash from the previous 200. Recovery (failed → 200) is informational and never opens an issue on its own.
- At most one issue per run: the tracker looks for an open issue with label `source-changed`; if found, its body is replaced with the current run's problems; otherwise one issue is created with that label. Unchanged sources are not listed.
- The source URL list always comes from the live `figures.csv` at `FIGURES_CSV_URL`; stored rows are never deleted if a URL disappears (harmless; can be pruned manually).
- On Azure the function uses its managed identity for Table Storage (no storage key in app settings); locally `STORAGE_CONNECTION_STRING=UseDevelopmentStorage=true` uses the Azurite key.
- The `local.settings.json.example` token is a placeholder; `local.settings.json` itself is gitignored.

### How verified
- `cd azure/source-watcher && npm test`: 6 files, 33 passed (CSV parsing incl. the real `data/figures.csv` → 30 URLs / 68 figure links, normalization + known sha256 vector, diff kinds, issue body, watcher orchestration with fake fetcher/store/tracker, GitHub REST client with a fake fetch).
- `cd azure/source-watcher && npm run typecheck`: 0 errors. `npm run build`: `dist/` emitted; `node -e "import('./dist/functions/sourceWatcher.js')"` imports cleanly (Azure Functions package prints its expected "test mode" warning outside the host).
- Root: `npm test` 6 files / 280 passed (Azure suite excluded), `npm run typecheck` 0 errors with the pre-existing schema hint, `npm run build` 3 pages.
- `.github/workflows/azure-watcher.yml` parses as YAML.
- NOT verified locally: `az`, `bicep`, `func` and `actionlint` are not installed on this machine, so `main.bicep` has not been compiled and the workflow has not run. Run `az bicep build --file azure/infra/main.bicep` before the first deployment.

### Notes for owner / architect
- Owner prerequisites from `docs/azure.md` still apply: Azure subscription + $5 budget alert, `az` CLI, Functions Core Tools (for local runs only), Azurite for local runs, and a fine-grained GitHub token (`issues: write`, this repo only) exposed to the workflow as the `SOURCE_WATCHER_GH_TOKEN` secret.
- First deployment: the function app must exist before `AZURE_FUNCTION_APP_NAME` resolves; do the first `az deployment group create` locally (or let the workflow do it with `AZURE_FUNCTION_APP_NAME` unset — the default `stcostmap-watcher` matches the Bicep default `baseName`), then a manual run of `sourceWatcher` in the portal or `func azure functionapp ...` to confirm a sensible issue.
- OIDC identity role needs: Contributor on the resource group (Bicep deployment + code deploy) and User Access Administrator (or Owner) because the template creates the three role assignments.
- The watcher reads `data/figures.csv` from its raw GitHub URL; this only works once the repository is public (T09) or if `FIGURES_CSV_URL` is pointed at another reachable copy.
- No new runtime dependency on the website itself; site bundle and pages unchanged.

### First deployment (Claude, at the owner's request, 2026-12-21)
- Budget `monthly-5` (5 per month in the billing currency, alerts at 50% and 100% to subscription owners) created before any resource.
- Resource group `rg-studentcostmap` in `eastus2`: the Azure for Students policy only allows `eastus`, `eastus2`,
  `westus2`, `northcentralus` and `southcentralus`, so no Canadian region.
- The first deploy failed: Flex Consumption rejects the `FUNCTIONS_WORKER_RUNTIME` app setting. Removed it, and
  `FUNCTIONS_EXTENSION_VERSION` with it; the runtime is set in `functionAppConfig`. The second deploy succeeded.
- Code deployed by zip. A manual run of `sourceWatcher` opened issue #2, listing two sources that returned HTTP 403
  to the function (CNESST minimum wage, UAlberta fees).
- Not set up: the GitHub Actions deploy job. It stays skipped until the `AZURE_*` repository variables and an OIDC
  identity exist. The `SOURCE_WATCHER_GH_TOKEN` secret is already set.
