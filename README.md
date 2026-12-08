# Psycray Intelligence

A B2B sales intelligence dashboard for **Psycray Corp**, the frontend for the
**Psycray Research Agent** n8n workflow.

The workflow researches a company from its name or domain. It extracts verified
facts from the company's website, gathers growth signals with Exa, synthesizes
evidence with OpenAI, calculates an ICP score, writes an account brief, and
caches the result in Neon PostgreSQL. This app is the interface to all of that.

> **Status: Phase 2.1, live research flow + design system and app shell.**
> **Company Research** starts real n8n research and shows the results. The
> other routes are still placeholders. See [docs/DEVLOG.md](docs/DEVLOG.md)
> for progress and next steps.

---

## Quick start

Requires **Node.js 20.19+** (developed on Node 24).

```bash
npm install
cp .env.example .env.local   # then fill in the n8n values (see below)
npm run dev                  # → http://localhost:5173
```

| Mode | `.env.local` | Needs n8n? |
| ---- | ------------ | ---------- |
| **Live** | `N8N_WEBHOOK_BASE` + `N8N_WEBHOOK_SECRET` | Yes. See [docs/INTEGRATION.md](docs/INTEGRATION.md#n8n-setup) |
| **Mock** | `VITE_API_MODE=mock` | No. Uses fictional data from `src/mocks/` |

In mock mode, try `brightline-fabrication.example` or `LedgerLoop` (cached
result), `unreachable.example` (unreachable) or any other name (not found).
Add `VITE_MOCK_SCENARIO=empty` to preview the empty states.

In live mode, Overview reads real research history from n8n
(`GET /companies`, `GET /research/jobs`). In mock mode it shows the fictional
set, with a "Sample data" notice.

| Command           | What it does                                     |
| ----------------- | ------------------------------------------------ |
| `npm run dev`     | Start the Vite dev server with hot reload        |
| `npm run build`   | Type-check (`tsc -b`) and build to `dist/`       |
| `npm run preview` | Serve the production build locally               |
| `npm run lint`    | Lint with oxlint                                 |
| `npm test`        | ICP scoring regression tests (`node --test`)     |
| `npm run sync:n8n` | Regenerate n8n scoring nodes from the engine    |
| `npm start`       | Production server (serves `dist/`, proxies `/api`) |
| `deploy/deploy.sh` | Deploy to the VPS ([docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)) |

---

## Stack

| Concern    | Choice                                       |
| ---------- | -------------------------------------------- |
| Framework  | React 19 + TypeScript (strict)               |
| Build      | Vite                                         |
| Styling    | Tailwind CSS v4 (via `@tailwindcss/vite`)    |
| Components | shadcn/ui (Radix primitives, copied into repo) |
| Routing    | React Router (data router)                   |
| Icons      | Lucide React                                 |
| Type       | Geist + Geist Mono (self-hosted via fontsource) |
| Validation | zod (API responses)                          |

There is no state library, data-fetching library or form library yet. We will
add them only when a feature needs one.

> **shadcn note:** `npx shadcn add <component>` currently writes
> `import { cn } from "cn"` and installs a third-party `cn` package. Change the
> import to `@/lib/utils` and run `npm uninstall cn`.

---

## Project structure

```text
src/
├── app/
│   └── router.tsx            # Route table (createBrowserRouter)
├── components/
│   ├── common/               # Shared app components (EmptyState)
│   ├── companies/            # CompaniesTable (shared with Overview), toolbar
│   ├── layout/               # App shell: AppLayout, AppSidebar, AppHeader
│   ├── overview/             # Research bar, metric cards, companies table, activity log
│   ├── research/             # Research form, status, results, FitBadge, skeleton
│   ├── theme/                # ThemeProvider, ThemeToggle
│   └── ui/                   # shadcn/ui components (generated, editable)
├── config/
│   └── navigation.ts         # Sidebar links: one source of truth
├── hooks/
│   ├── useCompanies.ts       # Saved research list (Saved Companies, company page)
│   ├── useOverviewData.ts    # Companies + research-job log for Overview
│   ├── useResearchJob.ts     # Start a job, poll until it finishes
│   ├── useTheme.ts           # Read / set the theme preference
│   └── use-mobile.ts         # Below-md breakpoint (sidebar drawer)
├── lib/
│   ├── companies.ts          # Company rows, search/filter/sort, company paths
│   ├── overview.ts           # Overview metrics, table rows, activity (derived, never hardcoded)
│   ├── theme.ts              # Theme types, storage key, context
│   └── utils.ts              # cn() class-name helper
├── mocks/
│   ├── companies.ts          # 14 fictional research records (scores mirror n8n scoring)
│   ├── researchJobs.ts       # Fictional research-job log (mirrors research_jobs)
│   └── time.ts               # Dates relative to today
├── pages/                    # One component per route
├── services/
│   └── api/
│       ├── types.ts          # ResearchApi interface (the contract)
│       ├── httpClient.ts     # Live client → /api → n8n
│       ├── mockClient.ts     # Mock client backed by src/mocks
│       ├── schemas.ts        # zod validation of n8n responses
│       └── index.ts          # Picks the client from VITE_API_MODE
├── types/
│   └── research.ts           # Domain types mirroring the n8n workflow
├── index.css                 # Tailwind entry + shadcn theme tokens
└── main.tsx                  # App entry point
```

Outside `src/`:

```text
n8n/
├── workflows/                # Importable n8n workflows (v2 agent + API)
└── sql/                      # Neon migrations
docs/
├── DEVLOG.md                 # Changes, decisions, next steps
└── INTEGRATION.md            # API contract, n8n setup, deployment
PRODUCT.md                    # Product facts the design system builds on
DESIGN.md                     # Design system: tokens, components, rules
```

### Design system

All colors live as tokens in `src/index.css`, with light and dark versions:
zinc neutrals, deep indigo for primary actions only, and emerald / amber / red
for High / Moderate / Low Fit. Use the token classes (`bg-card`,
`text-muted-foreground`, `bg-success-soft`, …), never raw palette colors.
Cards use a 1px border and no shadow. The theme follows the OS until someone
picks one with the header toggle or in Settings. Full rules are in
[DESIGN.md](DESIGN.md).

Imports use the `@/` alias for `src/`, e.g. `import { api } from "@/services/api"`.

---

## Routes

| Path         | Page             | Purpose (future phases)                             |
| ------------ | ---------------- | --------------------------------------------------- |
| `/`          | Overview         | **Built:** research bar, metrics, recent companies, activity (live data) |
| `/research`  | Company Research | **Live:** research a name or domain; recent research and runs |
| `/companies` | Saved Companies  | **Built:** search, fit-tier filter, sort; unreachable domains with Try again |
| `/companies/:domain` | Company  | **Built:** workspace tabs Overview / Account Brief / ICP Scorecard / Research & Evidence (no re-run); Refresh in place |
| `/briefs`    | (redirect)       | Old links: → `/companies`; `/briefs/:domain` → the company's brief tab |
| `/icp`       | ICP Studio       | Weights, baseline, criteria, requirements, versions |
| `/settings`  | Settings         | Backend connection and scoring reference            |
| `*`          | Not Found        | Fallback for unknown URLs                           |

**To add a route:** create a page in `src/pages/`, register it in
`src/app/router.tsx`, and add a link in `src/config/navigation.ts`.

---

## Architecture

### Data flow

```text
pages ──► hooks ──► services/api (ResearchApi) ─┬─► httpClient ──► /api ──► proxy ──► n8n ──► Neon
                                                └─► mockClient ──► mocks/companies.ts
```

Pages depend only on the `ResearchApi` interface. Research runs as an
**asynchronous job**: `POST /api/research` returns a `job_id`, and the app
checks `/api/research/status` until the job finishes. The proxy (Vite in dev,
nginx in production) adds the n8n secret, so it never reaches the browser.
Full details are in [docs/INTEGRATION.md](docs/INTEGRATION.md).

### Domain types

`src/types/research.ts` follows the workflow node by node. Field names stay in
**snake_case** to match the `company_research` table, so we don't need a
mapping layer.

| Type                     | Source in the n8n workflow                         |
| ------------------------ | -------------------------------------------------- |
| `NormalizedInput`        | Normalize Input                                    |
| `CompanyFacts`           | Extract Core Company Facts (gpt-4o-mini)           |
| `ExaSignal`, `ResearchSignals` | Find Growth Signals (Exa)                    |
| `SynthesizedResearch`    | Synthesize Intelligence & Evidence (gpt-4o)        |
| `IcpCriterionScore`, `IcpTier` | ICP Scoring Logic (`icp_breakdown`)          |
| `AccountBrief`           | Generate Account Brief (gpt-4o)                    |
| `CompanyResearchRecord`  | `company_research` table (Neon Postgres)           |
| `ResearchJob`, `ResearchJobStatus` | `research_jobs` table / status endpoint  |

### ICP scoring

One deterministic engine, [`src/lib/scoring/icpEngine.ts`](src/lib/scoring/icpEngine.ts),
scores every company: in n8n (research and recalculation), in the tests and in
the mock data. The LLM only **classifies evidence** (industry category,
headcounts, stated or inferred needs, growth signals, project owners), each
with a quote and a source. The engine turns that into points. Same evidence +
same config + same algorithm version → same score.

| Criterion           | Weight | Full points when…                                         |
| ------------------- | -----: | --------------------------------------------------------- |
| Industry Fit        |    20% | the company's **own** industry is a core vertical         |
| Company Size        |    15% | 10–50 employees (51–250 scores 70%)                       |
| Digital Opportunity |    30% | a **confirmed need** (supported 80%, exploratory 40%); what a company sells never counts |
| Growth Signals      |    25% | verified developments about this company in the last 18 months (hiring, funding, expansion, new facility, investment, modernization, launches…; minor or inferred ones count less) |
| Project Ownership   |    10% | a named technical/product/ops owner or in-house team      |

These are the defaults (version 1). Weights, a baseline
(`score = baseline + (100 − baseline) × weightedFit`), criteria and hard
requirements are edited and versioned in **ICP Studio** (`/icp`).
No evidence → **unknown** (0 points, listed as missing, not a failure). Every
criterion also stores its classification, the rule applied, the attributes it was
judged on and what's missing (engine v4, 2026-12-07; see
[docs/BENCHMARK-2026-12-07.md](docs/BENCHMARK-2026-12-07.md)).
**High Fit** ≥ 80 · **Moderate Fit** ≥ 55 · **Low Fit** < 55 · **Needs Review**
when under 50% of the weight had evidence. After editing the engine, run
`npm run sync:n8n` to regenerate the n8n Code nodes (the tests fail until you do).

### Caching

The workflow reuses a `validated` record if it is less than **30 days** old.
Domains it cannot reach are stored with status `error/unreachable`, unless
validated research already exists: a failed refresh never overwrites it.

---

## Mock data

`src/mocks/companies.ts` holds three **fictional** companies on `.example`
domains. Together they cover a High Fit account, a Moderate Fit account and an
unreachable domain. The mock client simulates a job that runs for 4 s,
so loading states show up during development.

---

## Roadmap

- [x] **Phase 1:** Setup, routing, types, mock API, placeholders
- [x] **Phase 2.1a:** Live research flow (jobs, status, results view)
- [x] **Phase 2 shell:** Design system, collapsible sidebar, mobile drawer, light/dark theme
- [x] **Phase 3:** Overview dashboard (sample data)
- [ ] **Phase 2.1b:** Research history, saved briefs, access control, VPS deploy
- [ ] **Phase 2.2:** Configurable ICP
- [ ] **Phase 2.3:** Historical sales analysis (optional)
