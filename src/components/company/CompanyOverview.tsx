import type { ReactNode } from "react"
import { ArrowRight } from "lucide-react"
import { ChangeText, ChangeValue } from "@/components/common/ChangeValue"
import { BriefInline } from "@/components/research/BriefInline"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { briefSection, listItem } from "@/lib/brief"
import { DIGITAL_NEEDS, GROWTH_SIGNALS, OPPORTUNITY_LEVELS, OWNER_TYPES } from "@/lib/scoring/icpEngine"
import { cn } from "@/lib/utils"
import type { CompanyResearchRecord } from "@/types/research"

const CAUSE: Record<string, string> = { evidence: "new research evidence", configuration: "ICP configuration", algorithm: "scoring update" }

export type WorkspaceTab = "overview" | "brief" | "scorecard" | "evidence"

const label = <K extends string>(list: { key: K; label: string }[], key: K) => list.find((x) => x.key === key)?.label ?? key

/**
 * The pursuit decision at a glance, from stored data only: score reasons,
 * what Psycray could offer, who to contact, recent signals, score changes.
 */
export function CompanyOverview({ record, onTab }: { record: CompanyResearchRecord; onTab: (tab: WorkspaceTab) => void }) {
  const evidence = record.synthesized_research?.icp_evidence ?? null
  const breakdown = record.icp_breakdown ?? []
  const scoring = record.icp_scoring
  const verdict = briefSection(record.account_brief, "verdict")
  const contactsFromBrief = (briefSection(record.account_brief, "contacts")?.lines ?? []).map((l) => listItem(l) ?? l).filter(Boolean)
  const talking = (briefSection(record.account_brief, "talking_points")?.lines ?? []).map((l) => listItem(l) ?? l).filter(Boolean)
  const briefOffers = (briefSection(record.account_brief, "opportunities")?.lines ?? []).map((l) => listItem(l) ?? l).filter(Boolean)

  const strengths = breakdown.filter((c) => c.max > 0 && c.status !== "unknown" && c.score / c.max >= 0.7)
  const weak = breakdown.filter((c) => c.status === "not_met" || (c.status === "partial" && c.max > 0 && c.score / c.max < 0.7))
  const unknown = breakdown.filter((c) => c.status === "unknown")

  const offers = (evidence?.digital_opportunities ?? []).filter((o) => o.about === "own_operations")
  const owners = (evidence?.owners ?? []).filter((o) => o.basis === "stated")
  const signals = (evidence?.growth_signals ?? [])
    .filter((s) => s.about_target)
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
    .slice(0, 5)
  const synthesisSignals = record.synthesized_research?.recent_signals ?? []
  const change = scoring?.change
  const showChange = change && change.previous_score !== null && change.details.some((d) => d.kind !== "unchanged")

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <div className="min-w-0 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Worth pursuing?</CardTitle>
            <CardDescription>The score's main reasons. Full workings are on the ICP Scorecard tab.</CardDescription>
            <CardAction>
              <Button variant="ghost" size="xs" onClick={() => onTab("scorecard")}>
                Scorecard <ArrowRight />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {verdict && (
              <blockquote className="border-l-2 pl-3 text-[15px] leading-7 text-foreground/85">
                <BriefInline text={verdict.lines.filter(Boolean).join(" ")} />
              </blockquote>
            )}
            <ReasonList title="Working in its favour" tone="up" items={strengths.map((c) => `${c.criterion} ${c.score}/${c.max}: ${c.reason}`)} />
            <ReasonList title="Working against it" tone="down" items={weak.map((c) => `${c.criterion} ${c.score}/${c.max}: ${c.reason}`)} />
            <ReasonList title="Not known yet (not counted against it)" items={unknown.map((c) => `${c.criterion}: ${c.missing ?? c.reason}`)} />
            {breakdown.length === 0 && <p className="text-muted-foreground">This research has no score breakdown yet. Refresh it to score it from evidence.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>What Psycray could offer</CardTitle>
            <CardDescription>
              {offers.length ? "Opportunities the scoring engine found in the research, by how well they're established." : "From the Account Brief."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {offers.length > 0 ? (
              <ul className="space-y-3 text-sm">
                {offers.map((o) => (
                  <li key={`${o.service}-${o.level}-${o.evidence.text}`}>
                    <p>
                      <span className="font-medium">{label(DIGITAL_NEEDS, o.service)}</span>{" "}
                      <span className={cn("text-xs", o.level === "confirmed" ? "text-success-foreground" : "text-muted-foreground")}>
                        · {label(OPPORTUNITY_LEVELS, o.level)}
                      </span>
                    </p>
                    {o.rationale && <p className="text-muted-foreground">{o.rationale}</p>}
                    <p className="text-xs text-muted-foreground">Evidence: “{o.evidence.text}”</p>
                  </li>
                ))}
              </ul>
            ) : briefOffers.length > 0 ? (
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-foreground/85">
                {briefOffers.map((t) => (
                  <li key={t}>
                    <BriefInline text={t} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No specific opportunity was identified in this research.</p>
            )}
          </CardContent>
        </Card>

        {talking.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Talking points</CardTitle>
              <CardDescription>From the Account Brief.</CardDescription>
              <CardAction>
                <Button variant="ghost" size="xs" onClick={() => onTab("brief")}>
                  Full brief <ArrowRight />
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-foreground/85">
                {talking.map((t) => (
                  <li key={t}>
                    <BriefInline text={t} />
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="min-w-0 space-y-6">
        <SideCard title="Who to contact" empty="No roles were suggested.">
          {owners.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground">Named in the research</p>
              <ul className="mt-1 space-y-1">
                {owners.map((o) => (
                  <li key={o.evidence.text}>
                    {o.evidence.text} <span className="text-xs text-muted-foreground">({label(OWNER_TYPES, o.type).toLowerCase()})</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {contactsFromBrief.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground">Suggested roles (brief)</p>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                {contactsFromBrief.map((t) => (
                  <li key={t}>
                    <BriefInline text={t} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </SideCard>

        <SideCard title="Recent signals" empty="No recent developments about this company were found.">
          {signals.length > 0 ? (
            <ul className="space-y-2">
              {signals.map((s) => (
                <li key={`${s.type}-${s.evidence.source}-${s.evidence.text}`}>
                  <p>{s.evidence.text}</p>
                  <p className="text-xs text-muted-foreground">
                    {label(GROWTH_SIGNALS, s.type)} · {s.date ?? "undated"}
                    {s.evidence.source.startsWith("http") && (
                      <>
                        {" · "}
                        <a href={s.evidence.source} target="_blank" rel="noreferrer" className="font-mono underline decoration-border underline-offset-2 hover:text-foreground">
                          {s.evidence.source.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]}
                        </a>
                      </>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          ) : synthesisSignals.length > 0 ? (
            <ul className="space-y-2">
              {synthesisSignals.slice(0, 5).map((s) => (
                <li key={s.signal}>
                  <p>{s.signal}</p>
                  <p className="text-xs text-muted-foreground">{s.date ? s.date.slice(0, 10) : "undated"}</p>
                </li>
              ))}
            </ul>
          ) : null}
        </SideCard>

        {showChange && (
          <Card>
            <CardHeader>
              <CardTitle>Why the score changed</CardTitle>
              <CardDescription className="tabular-nums">
                {change!.previous_score} →{" "}
                <ChangeValue before={change!.previous_score} after={change!.updated_score}>
                  {change!.updated_score}
                </ChangeValue>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-1 text-sm text-muted-foreground">
                {change!.details
                  .filter((d) => d.kind !== "unchanged")
                  .slice(0, 4)
                  .map((d) => (
                    <li key={d.text}>
                      {/* The criterion and its point change; the quoted evidence is on the Scorecard */}
                      <ChangeText text={d.text.split(/: /)[0]} /> <span className="text-xs">· {CAUSE[d.kind]}</span>
                    </li>
                  ))}
              </ul>
              <Button variant="ghost" size="xs" className="mt-2 -ml-2" onClick={() => onTab("scorecard")}>
                Full explanation <ArrowRight />
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

function ReasonList({ title, items, tone }: { title: string; items: string[]; tone?: "up" | "down" }) {
  if (items.length === 0) return null
  return (
    <div>
      <p className={cn("text-xs font-medium", tone === "up" ? "text-success-foreground" : tone === "down" ? "text-danger-foreground" : "text-muted-foreground")}>
        {title}
      </p>
      <ul className="mt-1 space-y-1 text-foreground/85">
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  )
}

function SideCard({ title, empty, children }: { title: string; empty: string; children: ReactNode }) {
  const has = Array.isArray(children) ? children.some(Boolean) : !!children
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">{has ? children : <p className="text-muted-foreground">{empty}</p>}</CardContent>
    </Card>
  )
}
