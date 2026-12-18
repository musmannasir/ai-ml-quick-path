# DEV-AI-REL-01A: MCP Foundations release plan

Prepared 2026-12-17 on branch `curriculum-applied-ai-v2` (worktree `ai-ml-quick-path-v2`). Local preparation only: nothing in this
plan has been committed, pushed, merged or deployed. Every step marked **(owner)** needs the owner's explicit approval first.
This file is repository documentation; the website never serves it.

## Scope
- Global UI/UX corrections (sidebar, facts panel, author line removed from page bodies) and the reusable hardware panel (`src/lib/hardware.mjs`).
- DEV-AI-01.1: lesson `lessons/app-mcp` (MCP architecture and fundamentals), its drawing, animation and simulation scenarios.
- DEV-AI-01.2: tutorial `tutorials/mcp-server-csharp` and `examples/mcp-server-csharp`.
- DEV-AI-01.3: tutorial `tutorials/mcp-server-python` and `examples/mcp-server-python` (pinned venv, not committed).
- DEV-AI-REL-01A fixes: Intercom source replaced, Streamable HTTP marked as not run, the C# lesson MCP server driven by the SDK client,
  the new lesson put under the publication-date gate, `.gitignore` for C# build output and `.env` files.
- Permanent responsive layout test `npm run test:layout` (`tests/layout-audit.mjs`).
- Marketing: `docs/MARKETING_RELEASES.md` and three briefs in `docs/marketing/` (in Git, never in `dist/`).

## 1. Proposed commit grouping (on a new branch from `main`)
1. `UI: sidebar and facts panel fixes, hardware panel, layout audit test`: `public/assets/app.css`, `scripts/build.mjs` (facts panel part),
   `src/lib/hardware.mjs`, `src/lib/markdown.mjs`, `tests/layout-audit.mjs`, `tests/static-checks.mjs`, `package.json`, `CLAUDE.md`.
2. `Add MCP lesson (DEV-AI-01.1)`: `src/content/lessons/apps/app-mcp.md`, `app-frameworks.md`, `src/data/curriculum.mjs`, `reference.mjs`,
   `src/visuals/mcp-roles.svg`, `public/assets/sims/mcp.js`, `examples/mcp-basics/`, `examples/lesson-code/*/apps-app-mcp/`.
3. `Add C# MCP server tutorial (DEV-AI-01.2)`: `src/content/tutorials/mcp-server-csharp.md`, `examples/mcp-server-csharp/`, the matching
   parts of `src/data/tutorials.mjs`, `seo.mjs`, `sources.mjs`, `src/pages/pages.mjs`, `tests/e2e.mjs`.
4. `Add Python MCP server tutorial (DEV-AI-01.3)`: `src/content/tutorials/mcp-server-python.md`, `examples/mcp-server-python/` (no `.venv`),
   `scripts/verify-code.mjs`, `run-examples.mjs`, `private-files.mjs`, `migration-sync.mjs`, `example-runs.mjs`, `tests/package.test.mjs`, `.gitignore`.
5. `Release readiness (DEV-AI-REL-01A)`: Intercom source fix (`cases.mjs`, `intercom-fin.md`, `CONTENT_SOURCES.md`), `page-dates.mjs`,
   `tests/dates.test.mjs`, evidence files (`qa/code-status.json`, `qa/e2e-results.json`, `qa/layout-audit.json`, `qa/zoom-results.json`,
   `src/data/source-status.json`), `QA_REPORT.md`, `IMPLEMENTATION_PROGRESS.md`, docs and marketing files.
6. `Set publication dates for the MCP pages` (go-live day only, see section 4).
Files shared by several groups (`tutorials.mjs`, `pages.mjs`, `e2e.mjs`) may be committed once in the earliest group that needs them.
Regenerated files `qa/roadmaps-print.pdf` and `qa/progress-export.json` changed only because the tests rewrote them: commit them with
group 5 or leave them out; they do not affect the site.

## 2. Branch and pull request strategy
- New branch `release/mcp-foundations` from `main` (PR 28 is merged; do not reuse `seo-07a-simulation-pages`). Bring the worktree changes over
  with `git stash`/`git checkout` or by committing on `curriculum-applied-ai-v2` and opening the PR from it. **(owner: commit and push)**
- One pull request into `main` with the six commits. Review the diff on GitHub; do not merge before section 4 is done. **(owner: PR, merge)**
- The owner's main working folder is not used for the release; the work comes from the isolated worktree.

## 3. Production deployment sequence
1. Locally on the release branch: `npm run build`, `npm test`, `npm run test:e2e:edge`, `npm run test:layout`, `npm run verify:code`.
2. Set the publication dates (section 4) in the last commit, with the day the merge will happen.
3. Locally: `RELEASE=1 npm run test:dates` must pass, and `WORKERS_CI=1 SITE_URL=https://www.aimlquickpath.com node scripts/build.mjs`
   must build (no `ALLOW_PENDING_DATES`).
4. Push and open the PR; merge into `main` **(owner)**. Cloudflare Workers Builds runs `npm run build` and `npx wrangler deploy`.
5. Run the Cloudflare checks (section 5) and the smoke test (section 6).
6. Request indexing of the three new addresses in Search Console **(owner)**; resubmitting the sitemap is optional.
7. Change the three marketing rows to LIVE_VERIFIED with the date and evidence (section 8).

## 4. Publication-date activation (exact registry change)
In `src/data/page-dates.mjs`, on the go-live day (written here as `<DAY>`, for example `2026-12-18`), replace `pending: true` with
`published: '<DAY>'` in exactly these three entries, and add "published with the <DAY> release" to each `evidence`:
- `'lessons/app-mcp.html': { created: '2026-12-17', modified: '2026-12-17', published: '<DAY>', ... }`
- `'tutorials/mcp-server-csharp.html': { created: '2026-12-17', modified: '2026-12-17', published: '<DAY>', ... }`
- `'tutorials/mcp-server-python.html': { created: '2026-12-17', modified: '2026-12-17', published: '<DAY>', ... }`
Leave `created` and `modified` unchanged unless the content changes again. The lesson entry only holds the release gate: lesson pages
take their lastmod from the front matter `updated:` and never show or emit `datePublished`. The two tutorials will then show
"Published on this site <DAY>" and emit `datePublished`. If the merge slips to a later day, change `<DAY>` before merging. Never use
`ALLOW_PENDING_DATES` on Cloudflare and never weaken `RELEASE=1 npm run test:dates`.

## 5. Cloudflare verification
- Workers & Pages, `ai-ml-quick-path`, Deployments: the new build succeeded and is the active version; note its version id.
- Build log: "Built 154 pages ... with sitemap for https://www.aimlquickpath.com"; no "Release gate" line.
- Build variables unchanged (`SITE_URL` only; no `ADSENSE_CLIENT`, no `ALLOW_PENDING_DATES`).
- No change to DNS, cache rules, redirects, security settings or Web Analytics.

## 6. Production smoke test
For `https://www.aimlquickpath.com`:
- `/lessons/app-mcp`, `/tutorials/mcp-server-csharp`, `/tutorials/mcp-server-python`: HTTP 200; the `.html` form redirects to the clean address;
  canonical equals the clean address; no `noindex`; title and description as in `src/data/seo.mjs`; tutorials show "Published on this site"
  with the go-live day; JSON-LD has author (Person) and publisher; code pills read "Python run with the MCP SDK client" and "C# compiled and run".
- `/sitemap.xml` lists 153 addresses, including the three new ones with lastmod 2026-12-17; `/robots.txt` unchanged; `/llms.txt` lists the three pages.
- `/tutorials`, `/lessons`, `/part-6-ai-apps`, `/lessons/app-frameworks`, `/projects/c05-agent`, `/cases/intercom-fin` link correctly; the Intercom
  case shows the two new sources and no 70–84% figure.
- Spot checks of older pages: `/`, `/start`, `/lessons/app-rag`, `/calculators/llm-vram-calculator`, `/simulations/attention`, an unknown address (404 page).
- In Edge: theme switch, sidebar drawer at 390 px, the MCP simulation runs, the animation plays, no console errors, no horizontal scroll.
- `/docs/MARKETING_RELEASES.md` and `/docs/marketing/...` return 404.
- Response headers: the same Content-Security-Policy as before the release.

## 7. Rollback
- Fastest: Cloudflare dashboard, Deployments, choose the previous version, "Rollback" (or `npx wrangler rollback <version-id>`) **(owner)**.
  This restores the last good site within a minute and does not touch Git.
- Then in Git: open a PR that reverts the merge commit (`git revert -m 1 <merge>`), never a force push or history rewrite **(owner)**.
- If only the dates are wrong: a follow-up PR that corrects `page-dates.mjs`; no rollback needed.
- After a rollback, set the marketing rows back to LOCAL_ONLY and do not post.

## 8. GitHub marketing synchronisation
- The marketing files are part of commit 5 and go to GitHub with the PR. They are not in `dist/` and are not served (checked: 404 on port 8092).
- After the smoke test, in a small follow-up commit **(owner)**: set the three rows in `docs/MARKETING_RELEASES.md` to LIVE_VERIFIED with the
  date and evidence ("HTTP 200, canonical and publication date checked"), and set the release-candidate row to its final state. Update the
  "Release status" line of each brief. Never mark LIVE_VERIFIED before the live check.

## 9. Owner approval checkpoints
1. Approve this release candidate (scope and test evidence).
2. Approve creating the branch, the commits and the push.
3. Approve opening the pull request.
4. Confirm the go-live day; approve the publication-date commit.
5. Approve the merge into `main` (this deploys to production).
6. After the smoke test: approve requesting indexing in Search Console (owner's own step) and the LIVE_VERIFIED marketing update.

## Status of the plan (DEV-AI-REL-01B, 2026-12-17)
- Approved: release candidate (DEV-AI-REL-01A), the branch `release/mcp-foundations`, the six commits, pushing that branch and a draft pull request. Not approved yet: the publication-date commit, the merge, the production deployment.
- Cloudflare (read on 2026-12-17, no change): the only build trigger is for branch `main` (`branch_includes: ["main"]`, build `npm run build`, deploy `npx wrangler deploy`, build variables `SITE_URL` and `CONTACT_EMAIL`). Branch previews are on: any other branch gets a preview build (`npx wrangler preview`, no build variables), which cannot change production. The preview build of this branch (90b4b473-bf55-4508-8f7d-55af9b188af1) stopped at the release-date gate during `npm run build`, as intended; the GitHub check "Workers Builds: ai-ml-quick-path" stays red until the go-live date commit. Production was unchanged afterwards. The GitHub workflow `deploy.yml` runs only by hand (`workflow_dispatch`).
- Production before the release: commit a7136db (PR 28), Worker version a308b1f1-9708-4a04-8e4c-b1a81417c7ce (number 30), deployment ff8d3fcc-f9d6-4931-a879-302f65728c30, build 8d856a6e-ac68-4052-aa4e-384c0ba30750 (2026-12-16); sitemap 150 addresses; home, sitemap, robots, a lesson and the tutorials index answered 200.
- Rollback target after the release: version a308b1f1-9708-4a04-8e4c-b1a81417c7ce (the current production version). The version before it is 732d40cd-e985-46e8-b8a9-1548bb042d7b (commit 67f0c22).

## Status of the plan (DEV-AI-REL-01C, 2026-12-18)
- Approved: the intended release date, 18 December 2026, and the publication-date commit on `release/mcp-foundations` (pull request 29). Not approved yet: marking the pull request ready, the merge and the production deployment.
- `src/data/page-dates.mjs`: `pending: true` replaced with `published: '2026-12-18'` for `lessons/app-mcp.html`, `tutorials/mcp-server-csharp.html` and `tutorials/mcp-server-python.html`; `created` and `modified` stay 2026-12-17, the real day the content was written and last changed. Sitemap `lastmod` stays 2026-12-17. The tutorials show a visible publication date of 18 December 2026 and `datePublished` 2026-12-18; the lesson shows only its content date (lessons never carry a publication date).
- If the deployment does not happen on 2026-12-18, change the three `published` dates to the real deployment day before merging, and rerun `RELEASE=1 npm run test:dates` and the `WORKERS_CI` build.

## Status of the plan (DEV-AI-REL-01C.1, 2026-12-18)
- The preview build of commit 58f4cb9 (4d6a55c4-f500-47e9-8b26-8a949348b629) passed the release-date gate and `npm run build`, then failed in the branch-preview deploy command `npx wrangler preview` ("missing a `previews` block"). The owner chose to turn off Cloudflare builds for non-production branches instead of changing `wrangler.jsonc`, and did so in the dashboard on 2026-12-18.
- Read back on 2026-12-18 (read-only): the one build trigger is unchanged for production: `branch_includes: ["main"]`, path `*`, build `npm run build`, deploy `npx wrangler deploy`, root `/`, last modified 2026-12-18 06:43 UTC (the owner's change). The Worker's `workers.dev` address and preview URLs are off (`enabled: false`, `previews_enabled: false`). `wrangler.jsonc` is unchanged (`workers_dev: false`, `preview_urls: false`).
- GitHub: `main` has no branch protection, no required checks and no rulesets, so the old red preview check on 58f4cb9 does not block the merge; pushes to the branch no longer start a Cloudflare build. The merge still needs the owner's approval.
- Production unchanged: deployment ff8d3fcc-f9d6-4931-a879-302f65728c30, version a308b1f1-9708-4a04-8e4c-b1a81417c7ce at 100%, commit a7136db. Rollback target after the release: a308b1f1-9708-4a04-8e4c-b1a81417c7ce.
- After the merge, the first and only Cloudflare build of this content is the production build on `main`. Watch it in the Builds tab and run the smoke test in section 6; if it fails, production stays on a308b1f1.

## Status of the plan (DEV-AI-REL-01D and 01F, 2026-12-18): released
- Released: pull request 29 merged with a merge commit (48f09b6) at 06:51 UTC; Cloudflare build 05e31b30-b4ad-4c72-b1e2-83fc945f3e0a; Worker version 3f302cde-97cf-45a9-ac7c-83be16ade5b9 at 100%, deployment a8bfb8bc-eaad-41d9-a298-b5604c71c541. The smoke test in section 6 and the wider checks in QA_REPORT.md (DEV-AI-REL-01D) passed; no rollback.
- Rollback target, if needed later: version a308b1f1-9708-4a04-8e4c-b1a81417c7ce (Deployments, roll back), then a revert pull request.
- Marketing: the three pages are LIVE_VERIFIED and the campaign is ready for marketing (docs/MARKETING_RELEASES.md).
- Documentation-only commits to `main` still start a production build until the owner adds the build watch path exclusions: docs/*, migration-src/*, QA_REPORT.md, IMPLEMENTATION_PROGRESS.md, PROJECT_PLAN.md, CONTENT_SOURCES.md, DEPLOYMENT.md, README.md, CLAUDE.md, qa/e2e-results.json, qa/layout-audit.json, qa/zoom-results.json, qa/progress-export.json, qa/roadmaps-print.pdf, qa/print-lesson.pdf, qa/print-assessment.pdf, qa/bad.json. Cloudflare evaluates exclusions first, a `*` also matches nested folders, and a push that changes any other file (or has 20 or more commits) still builds. Do not exclude `*.md` (lessons are Markdown), `qa/code-status.json` (it feeds the code-status pills), `src/*`, `public/*`, `scripts/*`, `examples/*`, `package*.json` or `wrangler.jsonc`.

## Known risks
- The first `npm run verify:code` on a new machine needs internet to create the Python venv and restore NuGet packages.
- Lesson C# samples are compiled against the newest NuGet versions (`*`), so a future package release can change their result. Since DEV-AI-REL-01B the MCP samples are pinned (ModelContextProtocol 2.4.1, Microsoft.Extensions.Hosting and Logging.Console 11.0.1), and the tutorials pin their versions.
- Real browser zoom was tested only in Edge; there was no manual screen-reader session, and Firefox and Safari were not available.
- Four sources are blocked to automated checks (403/429); they need a manual look.
- Vendor figures in the Intercom case change over time; they were re-read on 2026-12-17.
