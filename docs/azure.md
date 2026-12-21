# Azure plan (phase 2): source watcher

The site never depends on Azure at runtime. Azure watches the **sources**.

## What it does
Weekly, for every distinct `source_url` in `data/figures.csv`:
1. Fetch it (GET, 20 s timeout, honest User-Agent `student-cost-map-source-watcher`, no personal info).
2. Record `url, checked_at, http_status, sha256(normalized body)` in Azure Table Storage.
3. If the status isn't 200, or the hash differs from last week's, open (or update) one GitHub issue
   labelled `source-changed`, listing the affected figure ids.

Hash changes are noisy (page chrome changes), so the issue is a prompt for a human check, not an auto-update.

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
