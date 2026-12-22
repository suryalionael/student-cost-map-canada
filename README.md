# Student Cost Map Canada

**Live: https://student-cost-map-canada.vercel.app**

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

## Source watcher (Azure, phase 2)

The built site never calls Azure. A weekly timer-triggered Azure Function checks every distinct
`source_url` in `data/figures.csv`, stores the status and a hash of the visible text in Azure Table
Storage, and opens or comments on a single GitHub issue labelled `source-changed` when a page fails to
load or its text changes. It is a prompt for a human check, not an automatic data update. Design:
[docs/azure.md](docs/azure.md).

The function has its own package and tests in `azure/source-watcher`:

```bash
cd azure/source-watcher
npm install
npm test
npm run typecheck
```

Local run with [Functions Core Tools](https://learn.microsoft.com/azure/azure-functions/functions-run-local)
(`func`) and Azurite (neither is needed for the site):

```bash
cd azure/source-watcher
cp local.settings.json.example local.settings.json   # fill in a fine-grained token (issues: write)
npx azurite --silent --location /tmp/azurite &        # storage emulator on the default ports
npm start                                             # builds, then runs `func start`
```

Then trigger `sourceWatcher` from the Functions Core Tools output or wait for the schedule
(Mondays 09:00 UTC).

Deploy: infrastructure is `azure/infra/main.bicep` (storage account, `sourceChecks` table, Flex
Consumption plan, Node 22 function app with a system-assigned identity). The
`.github/workflows/azure-watcher.yml` workflow runs the watcher tests on pull requests, and on pushes
to `main` under `azure/**` it logs in with OIDC and deploys the Bicep file and the function code.
The owner does the first deployment from a machine with `az` (the function app must exist before the
workflow's `AZURE_FUNCTION_APP_NAME` resolves), then sets these repository values:

- Variables: `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`,
  `AZURE_RESOURCE_GROUP`, optionally `AZURE_FUNCTION_APP_NAME` (default `stcostmap-watcher`).
- Secret: `SOURCE_WATCHER_GH_TOKEN` (fine-grained GitHub token with `issues: write` on this repo
  only). It is passed to Bicep as a `@secure()` parameter and stored only as an app setting.
- The OIDC identity needs to deploy the Bicep file and the code from the resource group:
  Contributor on the resource group, plus User Access Administrator (or Owner) because the template
  creates three role assignments for the function app's managed identity.
