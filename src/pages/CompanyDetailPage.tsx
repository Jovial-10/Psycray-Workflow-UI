import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { AlertTriangle, ArrowLeft, ExternalLink, FileText, Globe, Loader2, RefreshCw, RotateCw, SearchX } from "lucide-react"
import { Link, useLocation, useParams, useSearchParams } from "react-router"
import { EmptyState } from "@/components/common/EmptyState"
import { CompanyOverview, type WorkspaceTab } from "@/components/company/CompanyOverview"
import { ResearchEvidence } from "@/components/company/ResearchEvidence"
import { BriefReport } from "@/components/research/BriefReport"
import { IcpScorecard } from "@/components/research/CompanyPanels"
import { FitBadge } from "@/components/research/FitBadge"
import { QualificationBadge } from "@/components/research/QualificationBadge"
import { ResultSkeleton } from "@/components/research/ResultSkeleton"
import { ScoreHistory } from "@/components/research/ScoreHistory"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useCompanies } from "@/hooks/useCompanies"
import { useIcpConfig } from "@/hooks/useIcpConfig"
import { useResearchJob } from "@/hooks/useResearchJob"
import { retryPath } from "@/lib/companies"
import { companyName, formatDate, formatDay, isParsedFacts } from "@/lib/research"
import { cn } from "@/lib/utils"
import { api } from "@/services/api"
import type { CompanyResearchRecord } from "@/types/research"

const TABS: { key: WorkspaceTab; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "brief", label: "Account Brief" },
  { key: "scorecard", label: "ICP Scorecard" },
  { key: "evidence", label: "Research & Evidence" },
]
const isTab = (v: string | null): v is WorkspaceTab => TABS.some((t) => t.key === v)

/**
 * One company's workspace, read from saved research. Opening it never runs
 * research: Refresh and Recalculate only happen when clicked.
 * - Recalculate: re-scores the saved evidence (no research, no AI).
 * - Refresh: runs new research here; the saved research stays on screen until the new one is ready.
 */
export function CompanyDetailPage() {
  const { domain = "" } = useParams()
  const companies = useCompanies()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const tab: WorkspaceTab = isTab(params.get("tab")) ? (params.get("tab") as WorkspaceTab) : "overview"

  // Newest record produced on this page (recalculation or refresh), shown over the saved one
  const [latest, setLatest] = useState<CompanyResearchRecord | null>(null)
  const own = latest?.domain === domain ? latest : null
  const recalc = useRecalculate(domain, setLatest)
  const refresh = useRefresh(domain, setLatest)

  // Return to the exact list view the company was opened from (filters included)
  const state: unknown = location.state
  const from =
    state && typeof state === "object" && "from" in state && typeof state.from === "string" && state.from.startsWith("/")
      ? state.from
      : "/companies"
  // Arrived from Company Research with saved results instead of a new run
  const [cachedNotice, setCachedNotice] = useState(
    () => !!state && typeof state === "object" && "outcome" in state && state.outcome === "cached",
  )
  const back = (
    <Link to={from} className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground" data-print-hide>
      <ArrowLeft className="size-3.5" />
      {from === "/" ? "Overview" : from.startsWith("/research") ? "Company Research" : "Saved companies"}
    </Link>
  )

  function openTab(next: WorkspaceTab) {
    setParams(next === "overview" ? {} : { tab: next }, { replace: true, state: location.state, preventScrollReset: true })
  }

  if (companies.status === "loading" && !own) {
    return (
      <div className="space-y-6">
        {back}
        <ResultSkeleton />
      </div>
    )
  }

  if (companies.status === "error" && !own) {
    return (
      <div className="space-y-6">
        {back}
        <EmptyState
          icon={RotateCw}
          title="Saved research couldn't load"
          description={companies.error}
          action={
            <Button variant="outline" onClick={companies.reload}>
              <RotateCw />
              Try again
            </Button>
          }
        />
      </div>
    )
  }

  const saved = companies.status === "ready" ? companies.list.records.find((r) => r.domain === domain) : undefined
  const record = own ?? saved

  if (!record) {
    return (
      <div className="space-y-6">
        {back}
        <EmptyState
          icon={SearchX}
          title="No saved research for this company"
          description={
            <>
              <span className="font-mono text-[13px]">{domain}</span> hasn't been researched yet, or its research was removed.
            </>
          }
          action={
            <Button asChild>
              <Link to={retryPath(domain)}>Research it now</Link>
            </Button>
          }
        />
      </div>
    )
  }

  if (record.status !== "validated") {
    return (
      <div className="space-y-6">
        {back}
        <EmptyState
          icon={Globe}
          title="This website couldn't be reached"
          description={
            <>
              The last attempt to research <span className="font-mono text-[13px]">{domain}</span> failed because the site didn't load or returned an
              error.
            </>
          }
          action={
            <Button asChild variant="outline">
              <Link to={retryPath(domain)}>
                <RotateCw />
                Try again
              </Link>
            </Button>
          }
        />
      </div>
    )
  }

  const synthesis = record.synthesized_research
  const name = companyName(record)

  return (
    <div className="space-y-6">
      {back}
      <WorkspaceHeader record={record} name={name} refreshing={refresh.busy} onRefresh={refresh.run} onRecalculate={recalc.run} recalculating={recalc.pending} />
      <RefreshNotice refresh={refresh} researchedAt={record.updated_at} />
      {cachedNotice && !own && !refresh.busy && (
        <p role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border bg-muted/40 px-3 py-2 text-[13px] text-muted-foreground" data-print-hide>
          <span className="min-w-0 flex-1">
            <span className="font-medium text-foreground">Opened saved research.</span> This company was researched on {formatDay(record.updated_at)}, within the
            last 30 days, so no new research was run. Use Refresh research if you need newer information.
          </span>
          <Button variant="ghost" size="xs" onClick={() => setCachedNotice(false)}>
            Dismiss
          </Button>
        </p>
      )}

      <div role="tablist" aria-label="Company workspace" className="flex gap-1 overflow-x-auto border-b" data-print-hide onKeyDown={(e) => moveTab(e, tab, openTab)}>
        {TABS.map((t) => (
          <button
            key={t.key}
            id={`tab-${t.key}`}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            aria-controls={`panel-${t.key}`}
            tabIndex={tab === t.key ? 0 : -1}
            onClick={() => openTab(t.key)}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-3 py-2 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              tab === t.key ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
            {t.key === "brief" && !record.account_brief && <span className="ml-1.5 text-xs text-warning">missing</span>}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "overview" && <CompanyOverview record={record} onTab={openTab} />}

        {tab === "brief" &&
          (record.account_brief?.trim() ? (
            <BriefReport
              text={record.account_brief}
              domain={record.domain}
              companyName={name}
              researchedAt={record.updated_at}
              evidence={synthesis?.icp_evidence}
              counts={{
                facts: synthesis?.confirmed_facts.length ?? 0,
                inferences: synthesis?.reasonable_inferences.length ?? 0,
                unknowns: synthesis?.unknowns.length ?? 0,
              }}
              onShowEvidence={() => openTab("evidence")}
            />
          ) : (
            <EmptyState
              icon={FileText}
              title="No Account Brief was saved for this company"
              description={
                <>
                  The research from {formatDay(record.updated_at)} finished without a brief. The facts and score are still available under the other tabs.
                  Refreshing runs new research (web search and AI, which are paid) and writes a brief.
                </>
              }
              action={
                <Button variant="outline" onClick={refresh.run} disabled={refresh.busy}>
                  <RefreshCw className={cn(refresh.busy && "animate-spin")} />
                  Refresh research
                </Button>
              }
            />
          ))}

        {tab === "scorecard" && (
          <div className="space-y-6">
            <IcpScorecard
              score={record.icp_score}
              tier={record.icp_tier}
              breakdown={record.icp_breakdown}
              scoring={record.icp_scoring}
              onRecalculate={recalc.run}
              recalculating={recalc.pending}
              recalcError={recalc.error}
            />
            <ScoreHistory domain={domain} refreshKey={own} />
          </div>
        )}

        {tab === "evidence" && <ResearchEvidence record={record} />}
      </div>
    </div>
  )
}

function moveTab(e: KeyboardEvent, tab: WorkspaceTab, open: (t: WorkspaceTab) => void) {
  const i = TABS.findIndex((t) => t.key === tab)
  const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : null
  if (next === null) return
  e.preventDefault()
  const key = TABS[(next + TABS.length) % TABS.length].key
  open(key)
  document.getElementById(`tab-${key}`)?.focus()
}

/* ------------------------------------------------------------------ */

function WorkspaceHeader({
  record,
  name,
  refreshing,
  onRefresh,
  onRecalculate,
  recalculating,
}: {
  record: CompanyResearchRecord
  name: string
  refreshing: boolean
  onRefresh: () => void
  onRecalculate: () => void
  recalculating: boolean
}) {
  const icp = useIcpConfig()
  const facts = isParsedFacts(record.company_facts) ? record.company_facts : null
  const scoring = record.icp_scoring
  const active = icp.status === "ready" ? icp.config.versions.find((v) => v.id === icp.config.profile.active_version_id) : undefined
  // Older scores carry only the version label, not its id
  const used =
    icp.status === "ready" && scoring
      ? icp.config.versions.find((v) => (scoring.config_version_id !== null ? v.id === scoring.config_version_id : v.label === scoring.config_version))
      : undefined
  const scoredWith = used ? `v${used.version}` : (scoring?.config_version ?? null)
  const outdated = !!active && !!scoring && (used ? used.id !== active.id : scoring.config_version !== active.label)

  return (
    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h2 className="text-xl font-semibold tracking-tight">{name}</h2>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-muted-foreground">
          <a href={`https://${record.domain}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono hover:text-foreground hover:underline">
            {record.domain} <ExternalLink className="size-3" />
          </a>
          {facts?.industry && <span>· {facts.industry}</span>}
          <span title={formatDate(record.updated_at)}>· Researched {formatDay(record.updated_at)}</span>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="text-right">
          <div className="flex items-center justify-end gap-2">
            <QualificationBadge qualification={scoring?.qualification ?? null} />
            {record.icp_tier && <FitBadge tier={record.icp_tier} />}
            <span className="text-2xl font-semibold tabular-nums">
              {record.icp_score ?? "—"}
              <span className="text-sm font-normal text-muted-foreground">/100</span>
            </span>
          </div>
          <p className={cn("mt-0.5 text-xs text-muted-foreground", icp.status === "loading" && "invisible")}>
            {scoredWith ? `Scored with ICP ${scoredWith}` : "Scored with the original keyword rules"}
            {outdated && (
              <>
                {" · "}
                <span className="text-warning">active is v{active.version}</span>{" "}
                <button type="button" onClick={onRecalculate} disabled={recalculating} className="underline underline-offset-2 hover:text-foreground disabled:opacity-50" data-print-hide>
                  {recalculating ? "recalculating…" : "recalculate"}
                </button>
              </>
            )}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={onRefresh} disabled={refreshing} title="Runs new research (web search and AI, which are paid)" data-print-hide>
          <RefreshCw className={cn(refreshing && "animate-spin")} />
          {refreshing ? "Refreshing…" : "Refresh research"}
        </Button>
      </div>
    </header>
  )
}

function RefreshNotice({ refresh, researchedAt }: { refresh: ReturnType<typeof useRefresh>; researchedAt: string }) {
  if (refresh.busy) {
    return (
      <Card className="py-3" data-print-hide>
        <CardContent className="flex items-center gap-3 text-sm">
          <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" />
          <p>
            <span className="font-medium">Refreshing research.</span>{" "}
            <span className="text-muted-foreground">You're looking at the saved research from {formatDay(researchedAt)} until the new one is ready (usually under a minute).</span>
          </p>
        </CardContent>
      </Card>
    )
  }
  if (!refresh.problem) return null
  return (
    <Card className="border-danger-border py-3" data-print-hide>
      <CardContent className="flex items-start gap-3 text-sm">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" />
        <p className="flex-1">
          <span className="font-medium">The refresh didn't finish.</span> <span className="text-muted-foreground">{refresh.problem} The saved research below is unchanged.</span>
        </p>
        <Button variant="ghost" size="sm" onClick={refresh.dismiss}>
          Dismiss
        </Button>
      </CardContent>
    </Card>
  )
}

/* ------------------------------------------------------------------ */

/** Runs new research for this domain in place and hands back the new record when it's saved. */
function useRefresh(domain: string, onRecord: (r: CompanyResearchRecord) => void) {
  const job = useResearchJob()
  const { reset } = job
  const [dismissed, setDismissed] = useState<string | null>(null)
  const delivered = useRef<string | null>(null)

  // Leaving for another company abandons the run's result on this page
  useEffect(() => reset, [domain, reset])

  const done = job.phase === "done" ? job.job : null
  useEffect(() => {
    if (done?.record && done.record.domain === domain && delivered.current !== done.job_id) {
      delivered.current = done.job_id
      onRecord(done.record)
    }
  }, [done, domain, onRecord])

  let problem: string | null = null
  if (job.phase === "error") problem = job.error
  else if (done && !done.record) {
    problem =
      done.status === "unreachable"
        ? "The website couldn't be reached."
        : done.status === "not_found"
          ? "The company website couldn't be identified."
          : (done.error ?? "A research step failed, usually a temporary problem with an external service.")
  }
  const key = done?.job_id ?? job.error
  return {
    busy: job.isBusy,
    problem: key && dismissed === key ? null : problem,
    dismiss: () => setDismissed(key ?? null),
    run: () => {
      if (!job.isBusy) void job.start({ input: domain, refresh: true })
    },
  }
}

/**
 * Recalculates the score for one domain. Ignores repeat clicks while a
 * request is running, and drops responses that arrive after the user has
 * moved to another company (no stale updates).
 */
function useRecalculate(domain: string, onRecord: (r: CompanyResearchRecord) => void) {
  const [state, setState] = useState<{ domain: string; pending: boolean; error: string | null }>({ domain, pending: false, error: null })
  const latest = useRef(0)
  const current = useRef(domain)

  useEffect(() => {
    current.current = domain
    latest.current++ // invalidate anything in flight for the previous company
  }, [domain])

  const own = state.domain === domain ? state : { domain, pending: false, error: null }

  function run() {
    if (own.pending) return
    const id = ++latest.current
    setState({ domain, pending: true, error: null })
    api.recalculateScore(domain).then(
      ({ record }) => {
        if (id !== latest.current || current.current !== domain) return
        setState({ domain, pending: false, error: null })
        onRecord(record)
      },
      (err: unknown) => {
        if (id !== latest.current || current.current !== domain) return
        setState({ domain, pending: false, error: err instanceof Error ? err.message : "Recalculation failed." })
      },
    )
  }

  return { pending: own.pending, error: own.error, run }
}
