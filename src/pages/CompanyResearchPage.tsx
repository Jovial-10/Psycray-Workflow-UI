import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { RotateCw, SlidersHorizontal } from "lucide-react"
import { Link, useNavigate, useSearchParams } from "react-router"
import { CompaniesTable, CompaniesTableSkeleton } from "@/components/companies/CompaniesTable"
import { ActivityFeed, ActivitySkeleton } from "@/components/overview/ActivityFeed"
import { ResearchForm } from "@/components/research/ResearchForm"
import { ResearchStatus } from "@/components/research/ResearchStatus"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useIcpConfig } from "@/hooks/useIcpConfig"
import { useOverviewData } from "@/hooks/useOverviewData"
import { useResearchJob } from "@/hooks/useResearchJob"
import { companyPath } from "@/lib/companies"
import { recentCompanies, researchActivity } from "@/lib/overview"
import type { ResearchRequest } from "@/types/research"

/** What a finished run gives you: the same four parts as each company's workspace. */
const PRODUCES: [string, string][] = [
  ["Overview", "Whether the company is worth pursuing, what Psycray could offer and who to contact."],
  ["Account Brief", "A sales-ready brief: summary, signals, verdict, opportunities, contacts and talking points."],
  ["ICP Scorecard", "A 0–100 fit score against the active ICP, with every criterion's reasoning."],
  ["Research & Evidence", "Confirmed facts with sources, inferences with their basis, and what's still unknown."],
]

/**
 * Start new research and get back to recent research. A finished run opens
 * the company's workspace; problems (no website, unreachable, failed) stay here.
 */
export function CompanyResearchPage() {
  const research = useResearchJob()
  const history = useOverviewData()
  const navigate = useNavigate()
  const lastRequest = useRef<ResearchRequest | null>(null)
  const [params, setParams] = useSearchParams()
  const handoff = params.get("q")?.trim() ?? ""
  const handoffRefresh = params.get("refresh") === "1"
  const startedHandoff = useRef<string | null>(null)
  const [prefill, setPrefill] = useState(handoff)

  const { start } = research
  const run = useCallback(
    (request: ResearchRequest) => {
      lastRequest.current = request
      void start(request)
    },
    [start],
  )

  // `/research?q=acme.com` (Overview, "Try again") starts research right away, once. The query is then
  // cleared so going Back to this page later never starts (paid) research again.
  useEffect(() => {
    if (handoff.length >= 2 && startedHandoff.current !== handoff) {
      startedHandoff.current = handoff
      setPrefill(handoff)
      run({ input: handoff, refresh: handoffRefresh })
      setParams({}, { replace: true })
    }
  }, [handoff, handoffRefresh, run, setParams])

  // A finished run opens the company's workspace
  const done = research.phase === "done" ? research.job : null
  useEffect(() => {
    if (done?.record && (done.status === "completed" || done.status === "cached")) {
      navigate(companyPath(done.record.domain), { state: { from: "/research", outcome: done.status } })
    }
  }, [done, navigate])

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-xl font-semibold tracking-tight">Research a company</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Psycray reads the company's website and recent news, scores its fit against the active ICP, and writes an Account Brief with
          sources. Research saved in the last 30 days reopens instantly.
        </p>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <div className="min-w-0 space-y-6">
          <section aria-labelledby="new-research" className="rounded-xl border bg-card p-4 sm:p-5">
            <h3 id="new-research" className="text-sm font-medium">
              New research
            </h3>
            <p className="mt-0.5 mb-3 text-[13px] text-muted-foreground">
              Enter a website (<span className="font-mono text-xs">acme.com</span>), a full URL, or a company name (
              <span className="text-foreground/80">Acme Manufacturing</span>). A website is the most reliable.
            </p>
            <ResearchForm key={prefill} initialValue={prefill} busy={research.isBusy} onSubmit={(input) => run({ input })} />
            <ActiveIcp />
          </section>

          <ResearchStatus state={research} onRetry={() => lastRequest.current && run(lastRequest.current)} />

          <Panel
            title="Recently researched"
            action={
              <Link to="/companies" className="text-[13px] text-muted-foreground hover:text-foreground">
                All saved companies
              </Link>
            }
          >
            {history.status === "loading" && <CompaniesTableSkeleton rows={4} />}
            {history.status === "error" && <LoadError message={history.error} onRetry={history.reload} />}
            {history.status === "ready" &&
              (recentCompanies(history.data.records, 6).length ? (
                <CompaniesTable rows={recentCompanies(history.data.records, 6)} />
              ) : (
                <p className="px-4 py-6 text-sm text-muted-foreground">
                  No company has been researched yet. Your first result will appear here and in Saved Companies.
                </p>
              ))}
          </Panel>
        </div>

        <div className="min-w-0 space-y-6">
          <Panel title="Recent research runs">
            {history.status === "loading" && <ActivitySkeleton />}
            {history.status === "error" && <p className="px-4 py-6 text-sm text-muted-foreground">Unavailable until saved research loads.</p>}
            {history.status === "ready" &&
              (history.data.jobs.length ? (
                <ActivityFeed events={researchActivity(history.data.jobs, history.data.records, 8)} />
              ) : (
                <p className="px-4 py-6 text-sm text-muted-foreground">No research has been run yet.</p>
              ))}
          </Panel>

          <section aria-labelledby="produces" className="rounded-xl border bg-card p-4">
            <h3 id="produces" className="text-sm font-semibold">
              What research produces
            </h3>
            <dl className="mt-3 space-y-3 text-[13px]">
              {PRODUCES.map(([term, text]) => (
                <div key={term}>
                  <dt className="font-medium">{term}</dt>
                  <dd className="text-muted-foreground">{text}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </div>
  )
}

/** The ICP version new research will be scored with. */
function ActiveIcp() {
  const icp = useIcpConfig()
  if (icp.status === "loading") return <Skeleton className="mt-3 h-4 w-56" />
  if (icp.status === "error") return null
  const active = icp.config.versions.find((v) => v.id === icp.config.profile.active_version_id)
  if (!active) return null
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
      <SlidersHorizontal aria-hidden className="size-3.5" />
      New research is scored with{" "}
      <span className="font-medium text-foreground" title={active.note ?? undefined}>
        ICP v{active.version}
      </span>
      ·
      <Link to="/icp" className="underline underline-offset-2 hover:text-foreground">
        ICP Studio
      </Link>
    </p>
  )
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 text-sm">
      <p className="text-muted-foreground">Recent research couldn't load. {message}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RotateCw />
        Try again
      </Button>
    </div>
  )
}

/** Bordered section with a compact title row (as on Overview). */
function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const id = `${title.toLowerCase().replace(/\s+/g, "-")}-title`
  return (
    <section aria-labelledby={id} className="overflow-hidden rounded-xl border bg-card">
      <div className="flex h-11 items-center justify-between border-b px-4">
        <h3 id={id} className="text-sm font-semibold">
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  )
}
