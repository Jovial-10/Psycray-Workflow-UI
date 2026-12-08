import type { ReactNode } from "react"
import { CompanyProfile, Sources } from "@/components/research/CompanyPanels"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { isParsedFacts } from "@/lib/research"
import type { CompanyResearchRecord } from "@/types/research"

const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]

function SourceLink({ url }: { url: string }) {
  if (!/^https?:\/\//.test(url)) return <span className="text-xs text-muted-foreground">{url}</span>
  return (
    <a href={url} target="_blank" rel="noreferrer" className="font-mono text-xs text-muted-foreground underline decoration-border underline-offset-2 hover:text-foreground">
      {host(url)}
    </a>
  )
}

/**
 * Everything the research found, separated by how certain it is:
 * confirmed facts (with sources), inferences (with their basis), unknowns.
 */
export function ResearchEvidence({ record }: { record: CompanyResearchRecord }) {
  const s = record.synthesized_research
  const facts = isParsedFacts(record.company_facts) ? record.company_facts : null
  const signals = [...(s?.recent_signals ?? [])].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))

  return (
    <div className="space-y-6">
      <CompanyProfile facts={facts} summary={s?.summary} unknowns={[]} />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-2">
        <Section title="Confirmed facts" description="Stated in a source. Each links to where it was found." count={s?.confirmed_facts.length ?? 0} empty="No confirmed facts were recorded.">
          <ul className="space-y-3">
            {s?.confirmed_facts.map((f) => (
              <li key={`${f.fact}-${f.source}`}>
                <p>{f.fact}</p>
                <SourceLink url={f.source} />
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Reasonable inferences" description="Not stated directly. Each shows what it was inferred from." count={s?.reasonable_inferences.length ?? 0} empty="No inferences were recorded.">
          <ul className="space-y-3">
            {s?.reasonable_inferences.map((i) => (
              <li key={i.inference}>
                <p>{i.inference}</p>
                <p className="text-xs text-muted-foreground">Based on: {i.basis}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Unknown" description="Couldn't be established from public sources. Ask about these on a call." count={s?.unknowns.length ?? 0} empty="Nothing was recorded as unknown.">
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            {s?.unknowns.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        </Section>

        <Section title="Recent signals" description="News and announcements found during research, newest first." count={signals.length} empty="No recent signals were found.">
          <ul className="space-y-3">
            {signals.map((sig) => (
              <li key={`${sig.signal}-${sig.source_url}`}>
                <p>{sig.signal}</p>
                <p className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                  <span className="tabular-nums">{sig.date ? sig.date.slice(0, 10) : "undated"}</span>
                  {sig.source_url && <SourceLink url={sig.source_url} />}
                </p>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <Sources urls={record.sources?.urls ?? []} />
    </div>
  )
}

function Section({ title, description, count, empty, children }: { title: string; description: string; count: number; empty: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {title} <span className="ml-1 font-normal text-muted-foreground tabular-nums">{count}</span>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm">{count > 0 ? children : <p className="text-muted-foreground">{empty}</p>}</CardContent>
    </Card>
  )
}
