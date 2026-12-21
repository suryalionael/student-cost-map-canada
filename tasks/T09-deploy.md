# T09 — Deploy to Vercel (owner-led)

## Steps
1. Owner: create the GitHub repo and push `main` (`gh repo create student-cost-map-canada --public --source . --push`).
2. Owner: `vercel link` then `vercel` (preview) in the repo root. Framework preset: Astro. Build `npm run build`, output `dist`.
3. Owner: connect the GitHub repo in the Vercel dashboard so every PR gets a preview URL.
4. OpenCode: put the production URL in README and the GitHub URL constant from T08.

## Acceptance
Production URL serves all three pages; a PR shows a Vercel preview check.

## Builder report
