# Azure plan (phase 2): source watcher

The site never depends on Azure at runtime. Azure watches the **sources**.

## What it does
Weekly, for every distinct `source_url` in `data/figures.csv`:
1. Fetch it (GET, 20 s timeout, honest User-Agent `student-cost-map-source-watcher`, no personal info).
2. Hash the page's visible text. Scripts, styles, comments and attributes are left out because many
   sites change them on every request.
3. If the fetch failed or the text changed, open one GitHub issue labelled `source-changed` with the
   affected figure ids, or comment on it if one is already open. For a changed page it also says which
   figures' values are no longer on the page.
4. Save `url, checked_at, http_status, sha256` in Azure Table Storage. This comes last, so a report
   that fails is tried again the next week.

The issue is a prompt for a human check, not an auto-update.

## Sites that block the watcher
CNESST and UAlberta answer the function with HTTP 403 but open normally in a browser. They are listed in
`azure/source-watcher/src/lib/manual.ts`. A 403 from them is ignored until the figure's `retrieved_date`
is 90 days old, then the issue asks for a check by hand. Updating `retrieved_date` resets the clock.
Other failures, such as a 404, are reported as usual.

## Renew the GitHub token
From 30 days before the token expires, each weekly run says so in the issue. To renew it:
1. On GitHub, open Settings → Developer settings → Fine-grained tokens and regenerate the token
   (Issues: read and write, this repository only).
2. In the Azure portal, open `stcostmap-watcher` → Environment variables and replace `GITHUB_TOKEN`.
3. Update the `SOURCE_WATCHER_GH_TOKEN` repository secret, which the deploy workflow uses.

## Resources (one resource group: `rg-studentcostmap`)
Deployed 2026-12-21 in `eastus2` (the Azure for Students policy allows only five US regions).

| Resource | SKU | Why |
|---|---|---|
| Function App (TypeScript, Node 22) | Flex Consumption | timer trigger `0 0 9 * * 1` (Mon 09:00 UTC) |
| Storage account | Standard LRS | required by Functions; also hosts the Table |
| Key Vault, *or* Function App setting | — | GitHub fine-grained token (issues:write on this repo only) |

Expected cost: about $0–1/month (weekly runs fit in the free monthly execution grant; storage is a few KB).
Set a **budget alert at $5** on the subscription before deploying anything.

## Repo layout (T10)
```
azure/source-watcher/   Function code + its own package.json and tests
azure/infra/main.bicep  the resources above
```
Deploy with GitHub Actions + OIDC (federated credential), no stored Azure secrets.

## Prerequisites (owner)
- Azure subscription (Azure for Students if eligible).
- `az` CLI installed (not installed on this machine yet: `brew install azure-cli`).
- Azure Functions Core Tools for local runs: `brew tap azure/functions && brew install azure-functions-core-tools@4`.
