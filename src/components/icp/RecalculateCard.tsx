import { useState } from "react"
import { Calculator } from "lucide-react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { ChangeValue } from "@/components/common/ChangeValue"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { companyPath } from "@/lib/companies"
import { api } from "@/services/api"
import type { RescoreAllSummary } from "@/types/research"

interface Props {
  publishedLabel: string
  /** Companies with evidence whose saved score uses another version. */
  outdated: number
  /** Companies without evidence (need one research refresh). */
  legacy: number
  /** Called after a successful run, so lists reload. */
  onDone: () => void
}

/** Rescore every saved company with the published version, from saved evidence. */
export function RecalculateCard({ publishedLabel, outdated, legacy, onDone }: Props) {
  const [state, setState] = useState<{ status: "idle" | "running" | "done" | "error"; summary?: RescoreAllSummary; error?: string }>({ status: "idle" })
  const [confirming, setConfirming] = useState(false)

  async function run() {
    if (state.status === "running") return
    setState({ status: "running" })
    try {
      const summary = await api.rescoreAll()
      setState({ status: "done", summary })
      onDone()
    } catch (err) {
      setState({ status: "error", error: err instanceof Error ? err.message : "Recalculation didn't finish. Saved scores that weren't reached are unchanged; try again." })
    }
  }

  const s = state.summary
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recalculate saved companies</CardTitle>
        <CardDescription>
          Re-scores saved companies with the active ICP ({publishedLabel}) from their saved research. Your unpublished draft
          isn't used, and no new research is run, so it costs nothing.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm tabular-nums">
          {outdated === 0 ? "Every saved score already uses the active version." : `${outdated} saved ${outdated === 1 ? "score was" : "scores were"} calculated with another version.`}
          {legacy > 0 && <span className="text-muted-foreground"> {legacy} older {legacy === 1 ? "company needs" : "companies need"} a research refresh before {legacy === 1 ? "it" : "they"} can be re-scored.</span>}
        </p>
        <Button variant="outline" size="sm" onClick={() => setConfirming(true)} disabled={state.status === "running"}>
          <Calculator className={state.status === "running" ? "animate-pulse" : undefined} />
          {state.status === "running" ? "Recalculating…" : "Recalculate saved companies"}
        </Button>

        {state.status === "error" && (
          <p role="alert" className="rounded-md border border-danger-border bg-danger-soft px-3 py-2 text-xs text-danger-foreground">
            {state.error}
          </p>
        )}
        {s && (
          <div role="status" className="space-y-2 rounded-md border bg-muted/40 px-3 py-2.5 text-xs">
            <p className="tabular-nums">
              Re-scored {s.rescored} {s.rescored === 1 ? "company" : "companies"}: {s.changes.length} changed, {s.unchanged} unchanged.
              {s.up_to_date > 0 && ` ${s.up_to_date} already used the active version.`}
            </p>
            {s.changes.length > 0 && (
              <ul className="space-y-0.5 tabular-nums">
                {s.changes.map((c) => (
                  <li key={c.domain} className="flex justify-between gap-3">
                    <Link to={companyPath(c.domain)} className="truncate font-mono underline decoration-border underline-offset-2 hover:decoration-foreground">
                      {c.domain}
                    </Link>
                    <span className="inline-flex items-center gap-1">
                      {c.previous ?? "—"} →{" "}
                      <ChangeValue before={c.previous} after={c.updated}>
                        {c.updated}
                      </ChangeValue>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {s.needs_refresh.length > 0 && (
              <p className="text-muted-foreground">
                Skipped {s.needs_refresh.length} without scoring evidence; refresh their research to include them.
              </p>
            )}
          </div>
        )}
      </CardContent>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={outdated > 0 ? `Re-score ${outdated} saved ${outdated === 1 ? "company" : "companies"}?` : "Recalculate saved companies?"}
        description={`Their scores are recalculated with the active ICP (${publishedLabel}) and may go up or down. Each company keeps its previous score in its score history. No new research is run.`}
        confirmLabel="Recalculate scores"
        onConfirm={() => {
          void run()
        }}
      />
    </Card>
  )
}
