# T09 — Deploy to Vercel (owner-led)

## Steps
1. Owner: create the GitHub repo and push `main` (`gh repo create student-cost-map-canada --public --source . --push`).
2. Owner: `vercel link` then `vercel` (preview) in the repo root. Framework preset: Astro. Build `npm run build`, output `dist`.
3. Owner: connect the GitHub repo in the Vercel dashboard so every PR gets a preview URL.
4. OpenCode: put the production URL in README and the GitHub URL constant from T08.

## Acceptance
Production URL serves all three pages; a PR shows a Vercel preview check.

## Builder report

Done by Claude at the owner's request, 2026-12-21.

- Repo made public after a pattern search of the full git history found no secrets.
- Vercel project `student-cost-map-canada` created and connected to the GitHub repo.
- Added `vercel.json`: Vercel detected the framework as "Other", so the Astro preset, build command
  and `dist` output are pinned in the repo.
- Production: https://student-cost-map-canada.vercel.app. `/`, `/compare` and `/methodology` return 200,
  as do their JS/CSS files; `/methodology` lists all 68 figures. The refresh-checklist link and raw
  `figures.csv` URL are publicly reachable. `REFRESH_CHECKLIST_URL` was already correct.
- T10 follow-up: `main.bicep` compiles with `az bicep build`. It warned that the storage account name
  could reach 25 characters (limit 24), so `baseName` is now capped at 11. Not deployed to Azure yet.
