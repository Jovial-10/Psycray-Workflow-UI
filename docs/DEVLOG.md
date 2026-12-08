# Development Log

Major changes and decisions, plus what comes next. Newest entries first.

**Contents:** [Current status](#current-status) · [Next steps](#next-steps) ·
[Open questions](#open-questions) · [Log](#log)

---

## Current status

| | |
| --- | --- |
| **Phase** | 2.1: frontend and research dashboard |
| **State** | ✅ **Phase 2.1a done.** All 5 cases pass end to end on real n8n |
| **Next** | Redeploy the ICP API workflow (mapping details), deploy the frontend to the VPS, restrict access (Cloudflare Access) |
| **Design** | Design system and app shell done (zinc + deep indigo, Geist, light/dark). See [DESIGN.md](../DESIGN.md) |
| **Data source** | Live n8n via `/api` (`VITE_API_MODE=mock` for mock data) |

---

## Next steps

### Phase 2.1a: live research flow (current)

- [x] Audit the frontend and analyze the workflow (`versionId 0148a98e`)
- [x] API contract and architecture: proxy plus asynchronous jobs ([INTEGRATION.md](INTEGRATION.md))
- [x] `research_jobs` migration and `icp_breakdown` column
- [x] n8n v2 agent and API workflows (generated, structure and code checked)
- [x] Frontend: HTTP client, zod validation, job polling, results view
- [x] Tested against a fake n8n: proxy, secret header, every job outcome, malformed LLM fields
- [x] n8n setup steps 1–7 and `.env.local`
- [x] Auth: requests without the key or with a wrong key get 403
- [x] API through proxy: 202 / 400 / 404, and failed jobs report the step that broke
- [x] **Real n8n, end to end in the UI:** unreachable domain ✅ · invalid name ✅
- [x] Re-imported Agent v2 → Bug 1 fixed: **valid domain ✅ · cached ✅**
- [x] Bug 2 diagnosed and fixed in the file (no `URL` global in n8n's Code sandbox)
- [x] Re-imported Agent v2 → **company name ✅** ("Zapier" → zapier.com, fresh with `refresh: true`)
- [x] Scoring inconsistency diagnosed and fixed in code: deterministic engine, 41 regression tests (see log 2026-11-21)
- [x] Growth signals from same-name companies are excluded (`about_target` + retrieved-URL check)
- [x] Deterministic scoring deployed; live check: two Basecamp refreshes gave identical scores (48)
- [ ] Refresh the 19 legacy rows once so they get scoring evidence (they can't be previewed or recalculated until then)
- [x] Real run times measured (23–25 s fresh); the 90 s "taking longer than usual" threshold stays

### Phase 2.1b: rest of the dashboard

- [x] Research history endpoints `GET /companies` and `GET /research/jobs` added to the live API workflow. **Overview now shows real data**
- [x] Saved Companies page: search, fit-tier filter, sort (in the URL), unreachable domains with Try again
- [x] Company page `/companies/:domain`: saved research without re-running (0 research calls, verified), plus Refresh
- [x] Industry: the workflow now extracts the company's own `industry`. The UI shows Industry and Serves separately
- [ ] Refresh older companies to fill in Industry (it shows "—" until then)
- [ ] `GET /companies/:domain`, only if the list grows past 200 rows (the company page finds its row in the list)
- [x] Account Briefs: open from each company's workspace (Account Brief tab) and from a Brief shortcut on every Saved Companies row; `/briefs` redirects (log 2026-12-07)
- [x] Brief readability: report layout, sections, copy and print; facts / inferences / unknowns kept apart under Research & Evidence
- [ ] Structured brief from the workflow (JSON sections with a source per claim) instead of parsing the model's text
- [x] Access control: **no logins or admin keys** (your decision, 2026-11-22). Restrict access at nginx/VPS instead (see INTEGRATION.md → Production)
- [x] Deployed to the Psycray VPS: https://jovial-demo.psycray.com (see [DEPLOYMENT.md](DEPLOYMENT.md))

### Later

- [x] Phase 2.2: ICP Studio (`/icp`): weights, baseline, criteria, hard requirements, versions, preview, recalculation (log 2026-11-22)
- [ ] Phase 2.3: historical win/loss analysis (optional)

---

## Open questions

| # | Question | Status |
| --- | --- | --- |
| 1 | Hosting | ✅ Psycray VPS → nginx reverse proxy |
| 2 | n8n | ✅ Self-hosted on Elestio |
| 3 | `research_jobs` table | ✅ Approved |
| 4 | Login | ✅ None: no logins or admin keys; access is limited at the server (VPS / nginx) |
| 5 | Test webhook secret in `.env.local` | ✅ Done |
| 6 | Exa output for "Zapier" | ✅ One item per result (`id`, `url`, `title`, `author`) |
| 7 | A working `N8N_API_KEY` | ✅ Works. Used to read executions and update Psycray workflows (with your go-ahead) |

---

## Log

### 2026-12-07 · Usability, reliability and wording pass

- **Mapping errors made unmissable:** when the assistant maps part of an instruction to something the ICP doesn't have (e.g. the industry "construction"), it used to be dropped with a muted grey note in internal terms (`set_industry: unknown category "construction"`). Now a red panel names the setting and the value, says why it matters, and offers **Map to…** (the supported options) or **Leave out** for each item. Applying the proposal and publishing are blocked until every item has a decision (a "Fix mapping" button jumps there); the instruction and choices are kept. Re-mapping rebuilds the proposal with the same deterministic code as the server (`resolveProposal`, 3 new tests). Ordinary warnings stay amber/neutral
- **Shared assistant module:** rejections now carry `mapping_issues` (plain-language setting, value, problem, re-mappable field). Conflicts are described in plain words ("two different values for the baseline"). **Needs the ICP API workflow redeployed** (already regenerated in `n8n/workflows/psycray-icp-api.json`); until then the app falls back to the old list, without the Map to option
- **Failure handling:** API requests time out after 95 s; each HTTP status has a plain message with a next step (403 access refused, 429, 502/503, 504); an HTML reply (an access sign-in page after a session expires) says to reload and sign in; unreadable replies say so. Research distinguishes "couldn't start" from "lost contact" (the run may still finish; *Check again* joins the same job instead of paying twice). The proxy's errors now end with "Try again in a minute"
- **Fewer accidents:** *Recalculate saved companies* now asks first (how many, may go up or down, history kept); a draft needs a name; confirmation dialogs say what is lost
- **Wording:** ICP versions are "Version 3" everywhere (the internal label is secondary); Active/Your draft in the preview; activation and publishing explain what happens to new research and saved scores; arriving from research with saved results says no new research was run (and that Refresh research is the way to update)
- **Checked:** 168 tests; the real-company benchmark re-scored from stored evidence (new `scripts/benchmark-rescore.ts`, read-only): 14 of 14 match; direct webhook calls without or with a wrong key → 403 on all routes; in the browser (sample mode and faked failures, all writes blocked): mapping flow in light and dark, publish blocked, re-map/leave out/undo, recalculation confirm, draft name, cached notice, 403 / expired session / 502 / offline / start failure / lost status, 390px with no overflow

### 2026-12-07 · Research experience: company workspace, briefs, research page

- **Root cause (briefs "missing"):** nothing was missing. All 36 validated companies have a stored brief (1.7–2.7k characters) and `GET /companies` returns it. The brief was rendered at the bottom of a 3,400px company page, below the profile, the scorecard and its change details, while the Account Briefs nav item led to a placeholder page. No data, API or parsing fix was needed
- **Navigation:** Account Briefs removed from the sidebar; its function now lives in each company's workspace and a Brief shortcut on every Saved Companies row. `/briefs` → `/companies`, `/briefs/:domain` → that company's brief tab. No stored brief was touched
- **Company workspace** (`/companies/:domain`, tab in the URL as `?tab=brief|scorecard|evidence`): header with name, website, industry, research date, score, fit and qualification, the ICP version it was scored with (and the active one if different, with recalculate). Tabs: *Overview* (worth pursuing: strengths, weaknesses, unknowns, verdict; what Psycray could offer from the classified opportunities; who to contact; recent signals with dates and sources; why the score changed, by cause), *Account Brief*, *ICP Scorecard* (plus score history), *Research & Evidence* (profile, confirmed facts with sources, inferences with their basis, unknowns, signals, sources)
- **Refresh runs in place:** the saved research stays on screen while it runs and is replaced only when the new one is saved; a failed or unreachable refresh shows a notice and leaves the saved research unchanged (the workflow never overwrites validated research). Opening a company never starts research: checked in the browser with all write requests blocked and recorded (0 attempted)
- **Brief reader:** report layout (15px / 28px body, 72-character lines, section headings and a contents bar), links and bare URLs made clickable, copy and print (print hides the app chrome and keeps the company header). The parser (`src/lib/brief.ts`, 4 tests) handles the model's heading variants and drops AI lead-ins. A missing brief shows its own state with an explicit, labelled-as-paid Refresh
- **Company Research page:** intro, input guidance, the ICP version new research is scored with, recently researched companies, recent research runs, what research produces; loading, error and empty states. A finished run opens the company's workspace; `?q=` handoffs now clear themselves so Back never re-runs (paid) research
- 165 tests pass; checked at 1440px and 390px (no overflow), light and dark, print, missing-brief state, refresh in sample mode. Not yet deployed to the VPS

### 2026-12-07 · ICP configuration lifecycle (open, activate, drafts)

- **The bug:** the editor's "draft" was in-browser state tied to the active version. Loading an older version showed as unsaved changes and the only way out was Publish, which created a duplicate (live: v5 had exactly v1's settings). Drafts were lost on refresh, and the server only rejected duplicates of the active version
- **Now:** *Open* loads a version's exact settings into the editor (nothing created); *Activate* switches the active version (no new record, `POST /icp/activate`); *Save draft* stores work in `icp_drafts` (updated in place, unique settings key, so clicks, refreshes or reopening can't duplicate); *Publish* creates a version only for new settings (identical to any version → 409 "activate that version instead"); publishing a draft removes it
- **Contextual actions:** clean version → Activate / Close; unsaved edits → Discard / Save as draft / Publish new version; draft → Save changes / Publish / Delete draft. Confirmation before discarding, switching with unsaved edits, deleting, archiving. "Compared with the active version" summary; activation explains that saved scores keep their version until recalculated
- **Deletion:** drafts freely; published versions only when unused (not v1, not active, no current or historical score), enforced by the API and a database trigger; otherwise archive. Live: all five versions are referenced, so archive-only
- **State:** what's open is in the URL (`?edit=v3` / `?edit=d2`), unsaved edits survive a refresh (sessionStorage), drafts live in Neon. Fixed a race found in testing (navigating to a new draft before the list reloaded)
- Migration 006, ICP API redeployed; `scripts/run-migration.ts` and `scripts/backup-n8n.mjs` now live in the repo. 161 tests pass; browser-tested in sample mode. Live checks were read-only (write endpoints are not used as production checks)

### 2026-12-07 · Scoring accuracy: growth signals, Digital Opportunity, explainability (engine v4)

- **Audit first:** compared each research run's raw classifier output with the stored evidence. Nothing was lost in normalization; zero Growth scores came from a too-narrow signal vocabulary, the classifier skipping results, and a name-only search. Digital Opportunity counted product capabilities as needs ("SquareStack integrates all your business apps" → 30/30) and had no notion of an opportunity, so traditional businesses got 0/30
- **Engine v4:** 11 growth types with significance and reported/inferred; Digital Opportunity levels confirmed 100% / supported 80% / exploratory 40%, with deterministic rules (what they sell never counts; general profile ≤ exploratory; website ideas from page text ≤ exploratory). Every criterion stores classification, rule, attributes and missing information; the scorecard shows them and per-criterion contributions on change
- **Research:** classifier prompt rewritten (evidence kind, all results reviewed); growth search anchored on the domain, 8 results. Deployed to n8n (backups 2026-12-07, 2026-12-07b)
- **Benchmark:** 10 stakeholder companies + 4 contrasts, two fresh research passes (the first exposed the website/own-product leaks, fixed before the second). Report: [BENCHMARK-2026-12-07.md](BENCHMARK-2026-12-07.md). Main open gaps: company size unknown for 12 of 14 (homepage-only research), industry-fit settings for healthcare/legal, no construction category
- 142 tests pass; frontend shows the new explanations (not yet deployed to the VPS)

### 2026-11-23 · Green/red for increases and decreases

- Any value shown against its previous one is now emerald with ↑ when it goes up and red with ↓ when it goes down (screen readers: "17% (down from 20)"). Shared `ChangeValue` / `ChangeText` components, so it's identical everywhere
- Applied to: the assistant's proposed weights and baseline, rebalance suggestions and other changes; the preview and simulation (draft score delta, criterion points, baseline, "why it differs" lines); the scorecard's updated tile and change reasons; score history; recalculation results; version history; the publish dialog
- DESIGN.md: new Change Direction Rule (direction, not good/bad; always with an arrow or sign)

### 2026-11-23 · Deployed to the Psycray VPS

- **Live:** https://jovial-demo.psycray.com. Psycray's proxy → `127.0.0.1:41040` → `server/server.mjs` (new, dependency-free): serves `dist/` with SPA fallback and forwards `/api/*` to n8n with the secret added server-side. Started by Psycray's existing service (`jovial-demo-ctl`); only `.psycray/web-start.sh` and `web.env` were changed (both backed up first)
- **Process:** read-only inspection → backup → copy (git-tracked files only) → `npm ci` + build on the server → rehearsal on a loopback port → deactivate / switch start script / activate. Downtime: seconds. `deploy/deploy.sh` and `deploy/rollback.sh` now do this in one command each (validated with a second deploy)
- **Found during testing:** refreshing `/companies/<domain>` would have returned 404 (the `.com` looked like a file); fixed before deploying. 14 server tests (123 total)
- **Verified on the hosted app:** every route + refresh, light/dark, live data, cached research (4 s), score history, ICP Studio, server-side validation, restart recovery, no secrets in the bundle, port 41040 closed to the internet
- **Mistake:** a check of mine sent `POST /api/icp/rescore`, which ran "Recalculate saved companies" with the active v3: abstracttechgroup.com 26 → 10, netflix.shop 10 → 0 (previous scores are in their history; the same as pressing the button in ICP Studio)
- **Webhook secret rotated** (same day): the old value was a 21-character phrase with spaces; now 64 random hex characters in n8n's *X-Psycray-Key* credential, `web.env` and `.env.local`. Verified: app → n8n 200; direct calls with the old secret or none → 403. Rotation ran with automatic rollback and changed nothing else
- **Open:** the site is public with no access control (recommended: Cloudflare Access, Psycray admin)

### 2026-11-22 · Colors for before/after comparisons

- New comparison pair in the design system: **sky = current / published / previous**, **indigo = proposed / draft / updated** (light and dark tokens in `src/index.css`, documented in DESIGN.md)
- Applied to the assistant's current-vs-proposed table, the Studio preview and simulation (tinted score tiles and criterion columns; changed values in bold indigo), and the company scorecard's previous → updated tiles
- Checked in light, dark and at 390px (no overflow); fit badges keep their own colors

### 2026-11-22 · ICP assistant ("Describe your ideal customer") + archiving versions

- **Panel in ICP Studio** (above Weights): type an instruction → *Propose changes* → review current vs proposed weights and baseline, other changes (industries, employee ranges before/after, requirements), notes to confirm, contradictions, unsupported parts, ignored invalid suggestions → optional simulation on a saved company → **Apply proposal** (updates the draft only), **Edit proposal** (change weights/baseline first), **Discard proposal**. Publishing stays the separate Publish step
- **The AI only interprets.** `POST /icp/interpret` (ICP API) → gpt-4o, temperature 0, returns changes in a closed vocabulary. `src/lib/scoring/icpAssistant.ts` (generated into n8n like the engine) validates every change strictly (unknown ops/fields/values are rejected and listed, never applied), applies them with plain code, keeps unmentioned settings, flags two values for one setting, and refuses interpreted numbers that move the wrong way ("less important" but higher). Weights not totalling 100 are never normalised: the proposal shows the exact total and an exact suggested rebalance you can choose
- **Limits:** 3–1,000 characters; 10 requests a minute and 150 a day across the app (`icp_assistant_log`, migration 005); model failures and malformed output → 502 with a plain message; no path from the assistant to any database write except the usage log
- **Archiving** (your choice "a"): Versions sheet → Archive / Show archived / Restore. Archived versions are hidden and can't be loaded, but stay in the database for the scores that used them (`icp_version_archive`, migration 005). Version 1 and the active version can't be archived (API + DB trigger for v1)
- **Live checks:** exact weights (115% → contradiction + rebalance), vague wording (direction guard caught "less important" proposed as 0% → 5%), requirements, prompt injection + unsupported (ignored / listed), too long (400), archive rules (400/400/404), full UI flow on live (2 AI calls; nothing published). 109 tests pass
- **Sample mode** uses a small rule-based stand-in for the model (labelled in the panel), feeding the same validation code

### 2026-11-22 · Removed admin keys and the placeholder account

- Your call: the app runs on Psycray's VPS, so no logins or admin keys. Publishing and "Recalculate saved companies" are open to anyone who can reach the app; the publish dialog asks for an optional name, shown in version history (remembered on that browser)
- Removed: admin sign-in UI, `useIcpAdmin`, `AdminSignIn`, the `X-Psycray-Admin` header, the `/icp/admin` endpoint and the authorize nodes in *Psycray ICP API*, the `icp_admins` table (migration 004; nothing else touched: 2 versions, 25 research rows, 7 history rows), `PSYCRAY_ADMIN_KEY` from `.env.local`, and the "Psycray Team · Placeholder account" sidebar footer
- Kept: the server-side `X-Psycray-Key` (stops direct calls to n8n), server-side validation, immutable versions and 409 on stale publishes
- **Do at deploy:** restrict the site at nginx (IP allowlist / VPN / basic auth). Without it, anyone with the URL can run research and publish ICP versions
- Live check without any key: invalid publish → 400 with the reason, recalculate all → 200, `/icp/admin` → 404. Your first real publish (v2, by Jovial) had already confirmed the publish path. 80 tests pass

### 2026-11-22 · Phase 2.2: ICP Studio (configurable scoring)

- **Engine v3** (`src/lib/scoring/icpEngine.ts`, still the only scoring code): `score = baseline + (100 − baseline) × weightedFit`, never above 100; unknown criteria give a supported score plus `max_possible`; hard requirements (location, B2B, min employees, min revenue) are pass / fail / unknown and separate from the score (`qualification`); `validateConfig`, `normalizeConfig`, `describeConfigChanges`. Score changes are tagged **configuration** vs **evidence** with points attributed to each (they always add up to the delta). With baseline 0 and the default config, v3 reproduces every v2 score (Basecamp stays 48 on live)
- **Neon** (migration 003, additive): `icp_profiles`, `icp_config_versions` (immutable via trigger; version 1 = the config existing scores used, same label), `icp_admins` (SHA-256 of named keys), `icp_score_history.config_version_id`. Existing 23 research rows and history untouched
- **n8n:** new *Psycray ICP API* workflow (`gGaWTj8LKazKErXE`): `GET/POST /icp/config`, `GET /icp/admin`, `POST /icp/rescore`, `GET /icp/history`. Publishing and bulk rescoring need `X-Psycray-Admin` (checked in SQL). The active version is applied to fresh research, cached research (rescored when its version is outdated), `/research/rescore`, and the account-brief prompt now states the hard-requirement outcome
- **ICP Studio** (`/icp`, own nav item): weight sliders + inputs + locks, total meter, rebalance that lists every change before you apply it, baseline with formula, criteria editors, hard requirements, versions sheet (load any version into the draft), publish dialog (change list, validation, note, admin sign-in, 409 conflict), live preview on a saved company (published vs draft, per-criterion cause), recalculate saved companies with before/after summary. Company page: requirements, grouped change reasons, score history
- **Admin key:** one named admin ("Jovial"). *Removed later the same day (no logins; see the entry above)*
- **Tests:** 79 passing (`npm test`). Browser-tested in mock mode (full flow incl. publish + recalculate) and read-only on live (preview, sign-in, publish dialog, no-op recalculation, history)
- **Not yet exercised on live:** an actual publish and a bulk rescore that writes rows. A test publish was blocked because versions are permanent; the first real publish is the live test

### 2026-11-21 · Deterministic ICP scoring

**Root cause of changing scores.** The *ICP Scoring Logic* code was
deterministic, but it scored **keyword regexes over gpt-4o's free-text
summary** (default temperature, over Exa results that change between runs).
Each criterion was all-or-nothing (35/25/20 points), so one word appearing or
not moved the score 20–35 points. Basecamp scored 20 on 11-10 and 55 on 11-22
with no real change, and the original node reproduces both from the two
wordings (`tests/scoring/legacyReproduction.test.ts`). Contributing defects:

- `software` matched Basecamp's **customers** ("targets software development"); `technology` matched almost anything
- `recent_signals` was never read: NVIDIA had 5 dated acquisition/hiring signals and scored 0 for growth
- `integrating` didn't match `/integration/`
- Same-name companies (Basecamp Research's $140m round, Basecamp Fitness's acquisition) could add +20 for growth
- The upsert overwrote the previous score (no history), a refresh that couldn't reach the site turned valid research into `error/unreachable`, and invalid synthesis JSON saved a null score over good data

Ruled out: the frontend (it shows the stored score as-is; polling already ignores stale runs), the cache path (returns the stored score, no rescoring) and randomness in the scoring code itself.

**Fix**

- **One engine** (`src/lib/scoring/icpEngine.ts`), a pure function of (evidence, config). It runs in n8n (code generated by `npm run sync:n8n`), in the tests and in the mocks. No clock, no randomness: growth recency is measured from the research date
- **The LLM classifies, the engine scores.** A new *Classify ICP Evidence* step (gpt-4o, temperature 0) returns enums plus a quote and a source for each item. `normalizeEvidence` validates, deduplicates and sorts them, and checks every source against the company domain or the URLs the research actually retrieved
- **Weights 20/15/30/25/10.** Unknown ≠ failed. The result also records coverage and the maximum possible score; conflicting headcounts are flagged and scored conservatively
- **Transparency.** The scorecard shows evidence per criterion, missing information, versions, snapshot and time. On refresh or recalculation it shows "Previous score / Updated score" and reasons built from the actual differences
- **Refresh behaviour.** View saved research = no calls. **Recalculate** = `POST /research/rescore` (saved evidence only). Refresh = new snapshot + score + comparison. A failed refresh leaves validated research untouched, and invalid model JSON fails the job instead of saving
- **History.** `icp_score_history` (migration 002) is append-only, recording every score with its evidence and versions

**Tests:** `npm test`, 41 passing: determinism (100 runs), reworded refresh = same score, verified hiring signal = explained +15, missing/conflicting evidence, contamination, cached vs fresh vs recalculated = same engine (run through the generated n8n code), failed-refresh SQL, Basecamp judged on its own category, and no company-specific rules.

**Not live yet:** live changes need your go-ahead. The deploy was blocked pending it.

### 2026-11-13 · Industry field + Saved Companies (Phase 2.1b)

**Industry (n8n change, with your go-ahead).** *Extract Core Company Facts*
in the live Agent v2 now also returns `industry`, the company's own sector,
kept separate from `target_industries` (who it sells to). Backup:
`n8n/workflows/backups/psycray-research-agent-v2.2026-11-13.json`. Repo copy
re-exported. Verified with a refresh of nvidia.com (23 s):
`industry: "Artificial Intelligence Computing"`. The table reads `industry`
(older rows show "—" until refreshed), and the company profile shows
**Industry** and **Serves** separately.

**Saved Companies** (your choices: own page per company · search, tier filter,
sort · unreachable listed with Try again):

- `/companies`: a count summary, a search box, tier chips with counts, and a
  sort select. Filters live in the URL (shareable; Back restores them). The
  table is shared with Overview: whole rows link to the company, with a
  chevron, and unreachable rows show "Try again". Columns respond to the
  table's width.
- `/companies/:domain`: the saved result, read from the database. Opening a
  company made **0 research calls** (verified). Refresh goes to
  `/research?q=…&refresh=1`. Not-found and unreachable companies get their own
  states.
- Fixes found on real data: a `<div>`-in-`<p>` nesting warning; unreachable
  domains wrapping mid-name; an AI lead-in ("Sure, here's the Account Brief
  for NVIDIA:") now dropped from briefs.
- `ResearchResult` takes a `saved` flag instead of a research job, so the
  company page reuses it.

**Review:** the independent finish review returned *fix* with three findings:
the table scrolled sideways inside its card at 1024–1440px once real industry
values arrived, the back link dropped the list's filters, and the tier chips
showed false "0" counts while loading. All three were fixed and verified (table
scroll 0px at seven widths from 390 to 1600px; the back link returns to the
exact filtered list or to Overview). Final verdict: *ship*.

### 2026-11-13 · Research history connected (Phase 2.1b, step 1)

- **n8n API key working.** It lists your workflows. Active: *Psycray Research
  Agent v2* (`w3vjp1…`), *Psycray Research API* (`oRmS31…`). An inactive
  duplicate of v2 (`6vn11B…`) can be deleted. *Nathan's Workflow* is not ours.
- **Live workflow changed, with your go-ahead.** Added `GET /companies`
  (up to 200 `company_research` rows) and `GET /research/jobs` (up to 50
  `research_jobs` rows) to *Psycray Research API*, behind the same Header Auth.
  The existing status endpoint and error handler are untouched (checked: 403
  without a key, 404 for an unknown job). The pre-change version is backed up
  at `n8n/workflows/backups/psycray-research-api.2026-11-13.json`, and
  `n8n/workflows/psycray-research-api.json` is now an export of the live
  version.
- **Frontend:** the live client calls the new endpoints. Lists validate row by
  row, skipping a malformed old row instead of failing. **Overview now shows
  real data:** 20 researched (+3 unreachable), 5 high-fit, average 62, 8 in
  the last 7 days. No rows skipped, no console errors.
- **Found on real data:** the Industry column reads `target_industries`, the
  industries a company *sells to*, so NVIDIA and Salesforce show "Automotive".
  The real fix is a company `industry` field in *Extract Core Company Facts*
  (an n8n change), or renaming the column.

### 2026-11-12 · Overview dashboard (Phase 3)

**Your decisions:** Overview shows labelled **sample data** even in live mode
until a history endpoint exists · "Research Company" **starts research
immediately** on the research page · "Recently researched" = **last 7 days** ·
table and activity **stacked** (six columns don't fit beside activity) ·
one more fix round after review.

**Built**

- **Research bar:** goes to `/research?q=…`, which starts the run at once.
  Submitting it empty focuses the input. `useResearchJob` was made safe for
  React StrictMode's double mount, which would otherwise have cancelled a run
  started on mount.
- **Metrics** (`src/lib/overview.ts`), all derived from the records:
  researched (+ unreachable), high-fit (with share), average ICP (with count
  scored), last 7 days. Checked against a hand calculation: 12 (+2) · 4 (33%)
  · 70 across 11 · 7.
- **Recent companies table:** columns respond to the table's own width, since
  the sidebar changes the space available. All six columns show from 1280px.
  On narrow widths the domain moves under the name and truncates to the cell.
  Overflow is 0px at 360 to 1440px.
- **Recent activity:** a log of research *requests* and outcomes (reopened
  saved research, no website found, unreachable, failed), from a new mock
  `research_jobs` log. It complements the table instead of repeating it.
- **States:** loading skeletons that mirror the layout (0px shift when data
  arrives), an error state with retry, and an empty state (no notice over an
  empty list).
- **Data:** 14 fictional companies (dates relative to today, scores built
  with the n8n scoring rules), a mock job log, and `listCompanies` /
  `listResearchJobs` on the API. The live client serves the sample set until
  the n8n endpoints exist. The header badge now says "Sample data".
- **Design system:** added the `table` component and a compact-metric type
  step in DESIGN.md.

**Review:** the independent finish review ran three rounds (8 fixes, then 3
small mobile and tablet follow-ups you approved). Final verdict: *ship*.
Detector clean. Typecheck, lint and build pass.

### 2026-11-12 · Design system and application shell

Built with the **impeccable** design plugin. Product facts went into
`PRODUCT.md`. The design direction was pinned by the brief (Linear / Vercel /
Untitled UI; zinc, deep indigo, Geist), so no direction exploration ran.

**Decisions** (your answers): Geist · zinc neutrals · theme follows the OS ·
plain "Psycray" wordmark, no invented logo · placeholder user in the footer ·
48px collapsed rail (accepted after review).

**Built**

- **Tokens** (`src/index.css`): light uses a zinc-50 background and white
  cards. Dark uses zinc-950 / 900 / 800. The accent is a deep indigo
  (`#3c45b1` light, `#5462ca` dark). Fit tiers have semantic
  success / warning / danger tokens. Selection, scrollbars and the text
  cursor are themed, and motion respects reduced-motion settings.
- **Shell:** shadcn `sidebar` (240px, collapsing to a 48px rail with ⌘B,
  state kept in a cookie, drawer below 768px with a close button), a sticky
  header (page title and description, a focusable "Mock data" indicator, the
  theme toggle), a skip link, and content capped at 1120px.
- **Theme:** a pre-paint script avoids a flash of the wrong theme. The choice
  is remembered, and Settings → Appearance offers Light / Dark / System.
- **Components:** cards use a border only. Badges gained
  success / warning / danger / neutral. New: `FitBadge`, `EmptyState`,
  `ResultSkeleton`.
- **Pages:** honest empty states with a next action. Company Research shows a
  skeleton while research runs, brief section headings, and sources in
  Geist Mono.
- **Removed:** the old `Sidebar`, `MobileNav`, `PageHeader` and
  `PlaceholderPanel`.

**Review:** an independent finish review returned *fix* (8 items). All were
applied and confirmed resolved over two rounds, including lowering an accent
that read as electric violet. The design detector found no issues. Typecheck,
lint and build pass, with no console errors.

**Lost:** the n8n workflow generator script lived in a temporary folder that
was cleared. Future workflow fixes edit
`n8n/workflows/psycray-research-agent-v2.json` directly.

### 2026-11-10 · All end-to-end cases pass

| Case | Input | Result | Time |
| --- | --- | --- | --- |
| Valid domain | `basecamp.com` | ✅ `completed` | ~25 s |
| Company name | `Zapier` (refresh) | ✅ `completed` → zapier.com, 100 High Fit | 23 s |
| Cached company | `basecamp.com` | ✅ `cached` | 4 s |
| Unreachable | `psycray-no-such-domain-8841.com` | ✅ `unreachable` | 4 s |
| Unidentifiable | `Qwxzv Plorptex Holdings` | ✅ `not_found` | 4 s |

- Refresh (`refresh: true`) skips the cache as intended.
- Fresh runs take 23–25 s, well under the 90 s "taking longer than
  usual" threshold.
- Rows saved by older workflow versions have no `icp_breakdown`. The UI
  shows a "refresh to generate" message for those.

### 2026-11-10 · Fresh and cached research work on real n8n

| Case | Result | Time |
| --- | --- | --- |
| `basecamp.com` (fresh) | `completed` ✅: facts, ICP breakdown, 6 sources, 1.8k-character brief | ~25 s |
| `basecamp.com` (again) | `cached` ✅ | 4 s |
| `Zapier` | `not_found` ❌ → fixed in file, waiting for re-import | 4 s |

- **Bug 2, cause:** *Rank Website Candidates* called `new URL()`. n8n's Code
  sandbox doesn't provide `URL`, so every result threw, the `catch` skipped
  it, and no candidates were left. The original workflow's `items[0].url`
  fallback hid this. Hostnames are now parsed with a regex, and the fix is
  tested with `URL` undefined.
- **UI, checked with real data:** profile, scorecard reasons, all 8 brief
  sections and sources render, with no console errors. Brief links
  `[text](url)` now render as real links.
- **Scoring quality (not a bug in the new code):** Basecamp scored 20, Low
  Fit. The keyword rules only read the synthesis summary and confirmed facts
  ("project management system"). They never read
  `company_facts.target_industries` ("software development").
- **Entity confusion:** Exa's growth-signal search for "Basecamp" also
  returned Basecamp Research (biotech) and Basecamp Fitness. The synthesis
  ignored them, but they still appear under Sources.

### 2026-11-10 · First tests against real n8n

| Case | Result | Time |
| --- | --- | --- |
| No key or wrong key | 403 ✅ | — |
| Invalid input / unknown job | 400 / 404 ✅ | — |
| `psycray-no-such-domain-8841.com` | `unreachable` ✅ (API + UI) | 4 s |
| `Qwxzv Plorptex Holdings` | `not_found` ✅ (API + UI) | 4 s |
| `basecamp.com` | `failed`: save step rejected `icp_breakdown` ❌ Bug 1 | 24 s |
| `Zapier` | `not_found` ❌ Bug 2 | 5 s |

- Fixed a setup issue: `N8N_WEBHOOK_BASE` ended in `/research`, which the
  proxy also adds. The first auth failure was a credential mismatch, fixed in n8n.
- **Bug 1, fixed:** the Postgres node rejects a bare array for a JSON
  column. `icp_breakdown` is now stored as `{ criteria: [...] }`, and the
  frontend reads that shape.
- **Bug 2, open:** the ranking code resolves "Zapier" → `zapier.com` when
  given normal Exa results (checked offline), so the live Exa node must be
  returning no results or a different shape. Needs the execution log.
- **Fixed while investigating:** the domain filter used `endsWith('x.com')`,
  which threw out legitimate sites like `dropbox.com` and `fedex.com`. It now
  only matches the exact domain or its subdomains.
- The error workflow works: the basecamp failure came back as `failed` with
  the name of the step that broke.
- The basecamp run got through every research step in about 24 s, faster
  than the 30–90 s estimate.

### 2026-11-09 · Phase 2.1a: live research flow

**Decisions**

- **No backend code.** A reverse proxy forwards `/api/*` to
  `<n8n>/webhook/psycray/*` and adds `X-Psycray-Key`: Vite in dev, nginx on
  the VPS. The secret stays out of the browser bundle (checked).
- **Asynchronous jobs** in a new `research_jobs` table. `POST` replies 202 with
  a `job_id`, and the app checks the status every 3 s. Jobs still running after
  10 min are reported as failed.
- **New workflow, original kept.** `n8n/workflows/*.json` are generated from
  the original export. Every node, prompt and credential reference is kept.
- **zod** validates responses. LLM-written fields are parsed leniently
  (bad values fall back to empty) so one odd field can't hide a whole result.

**n8n changes (v2)**

- Webhook entry with input validation, job creation, a 202 reply and
  duplicate-request detection (replaces the Form Trigger)
- New `not_found` outcome when no website is identified (before, the run
  stopped silently)
- 4xx/5xx websites now count as unreachable
- `refresh` option skips the 30-day cache
- Fixed `status` being saved with literal quote marks on the cached branch
- ICP scoring keeps the same points and also outputs a per-criterion
  `icp_breakdown`, with `unknown` when there is no evidence. Removed
  brief-cleanup code that never ran
- New **Psycray Research API** workflow: `GET /research/status` and an error
  handler that marks jobs as failed

**Frontend**

- `ResearchApi` is now `startResearch` + `getResearchJob`. The unused
  list and brief methods were removed and will come back with the history work
- New: `httpClient.ts`, `schemas.ts`, `useResearchJob`, `components/research/*`
- Company Research page: input, progress with elapsed time, a message for each
  outcome, then the result: profile, ICP scorecard, account brief and sources
- Submit is disabled while research runs, and the server also detects duplicates
- Added the shadcn `input` component and the `zod` dependency

**Verified**

- `tsc`, build and lint all pass
- Against a local fake n8n: 202/400/404 replies, path rewrite, secret header,
  the completed, unreachable, not found and failed views, refresh, and
  malformed LLM fields
- Mock mode still works
- **Not yet verified against real n8n**

### 2026-11-09 · Phase 2 kickoff: audit and integration design

> The proposal below has been partly superseded. The proxy is nginx/Vite
> rather than serverless functions, and the status route is
> `/research/status?id=`. The current contract is in [INTEGRATION.md](INTEGRATION.md).

**Frontend audit.** The Phase 1 code is kept as is.

| Area | Keep? | Notes |
| --- | --- | --- |
| Routes, layout, navigation | ✅ | No changes needed |
| shadcn/ui (`button`, `card`, `badge`, `separator`) | ✅ | Will add `input` |
| `types/research.ts` | ✅ | Will add job types and response schemas |
| `ResearchApi` interface | ✅, extend | Will add a method to check a running research job |
| `mockClient.ts` / mocks | ✅ | Stays as the offline and dev fallback |

**Workflow findings** (Nov 1 version)

- **Input:** an n8n **Form Trigger**. It answers the moment the form is
  submitted, so whoever submitted never receives the results. There is no
  webhook for the app to call.
- **Pipeline:** Normalize Input → (name: Exa search → Rank Website Candidates)
  → cache lookup → fetch website → company facts (gpt-4o-mini) → Exa growth
  signals → synthesis (gpt-4o) → ICP score → account brief (gpt-4o) → upsert
  into Neon.
- **Cached runs** end at *Return Cached Research*, which sends nothing back.
  Its status value is literally `"cached"` with the quote marks included.
- **Fresh runs** end at the upsert, which also sends nothing back.
- **Saved in `company_research`:** facts, signals, synthesis, sources, score,
  tier, brief. `scoring_rationale` is calculated but not saved.
- **Bugs found:**
  - *Check HTTP Error* uses `neverError`, so 404 and 403 pages are researched
    as if they were valid. Only connection errors reach the unreachable branch.
  - If Exa finds nothing for a company name, the run stops silently and never
    reports an error.
  - There is no way to skip the 30-day cache, so research can't be refreshed.
  - The brief cleanup in *ICP Scoring Logic* runs before the brief exists, so
    it never does anything.
- **Run time:** one website fetch, two Exa calls and three OpenAI calls
  (two on gpt-4o). Expected 30–90 s; to be measured. That is too long for a
  request that waits for the result, so runs should be asynchronous jobs.

**Decision (proposed):** a server proxy plus asynchronous jobs. See the
architecture below.

#### Proposed architecture

```text
React (browser)
   │  fetch /api/*            (no secrets in the browser)
   ▼
Server proxy (serverless functions)
   │  checks input, adds the X-Psycray-Key header
   ▼
n8n webhooks (header auth) ──► Neon Postgres
```

#### Proposed API contract (browser ↔ proxy)

| Method | Path | Returns |
| --- | --- | --- |
| `POST` | `/api/research` `{ input, refresh? }` | `202 { job_id }` |
| `GET` | `/api/research/jobs/:id` | `{ status, domain?, record?, error? }` |
| `GET` | `/api/companies` | Summary list (domain, name, tier, score, status, updated_at) |
| `GET` | `/api/companies/:domain` | Full record, including the account brief |

Job `status` is one of: `queued` · `running` · `completed` · `cached` ·
`unreachable` · `not_found` · `failed`.

#### Planned n8n changes

1. Add a **Webhook** trigger (POST, header auth) next to the form, feeding
   *Normalize Input*.
2. Create the job record, then reply `202 { job_id }` right away with
   **Respond to Webhook**.
3. Update the job status at every ending: cached, completed, unreachable,
   not found, and failed (through an error workflow).
4. Treat a non-2xx website response as unreachable.
5. Skip the cache when `refresh: true`.
6. Fix the quotes in the `"cached"` value, and save `scoring_rationale`.
7. Add a small read-only workflow behind `GET /companies` and
   `GET /companies/:domain`.

---

### 2026-11-01 · Phase 1: setup and architecture

- Set up React 19, TypeScript, Vite, Tailwind v4, shadcn/ui, React Router and Lucide
- Added routes: Overview, Company Research, Saved Companies, Account Briefs,
  Settings, plus a 404 page
- Defined domain types based on the workflow nodes and the `company_research` table
- Added the `ResearchApi` interface with a mock client and central mock data
- Replaced the shadcn CLI's third-party `cn` package with the standard
  `clsx` + `tailwind-merge` helper
