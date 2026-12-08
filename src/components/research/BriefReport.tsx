import { useState } from "react"
import { Check, Copy, Printer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { BRIEF_SECTIONS, listItem, parseBrief, type BriefSection } from "@/lib/brief"
import { DIGITAL_NEEDS, OPPORTUNITY_LEVELS, type IcpEvidence } from "@/lib/scoring/icpEngine"
import { cn } from "@/lib/utils"
import { BriefInline } from "./BriefInline"

interface Props {
  text: string
  domain: string
  companyName: string
  researchedAt: string
  /** Saved scoring evidence: shows how the scoring engine classified each opportunity. */
  evidence: IcpEvidence | null | undefined
  /** Counts for the "how to read this" line. */
  counts: { facts: number; inferences: number; unknowns: number }
  onShowEvidence: () => void
}

/**
 * The Account Brief as a readable report: standard sections with a
 * contents bar, report-size type, linked sources, copy and print.
 */
export function BriefReport({ text, domain, companyName, researchedAt, evidence, counts, onShowEvidence }: Props) {
  const sections = parseBrief(text)
  const [copied, setCopied] = useState(false)
  const order = (s: BriefSection) => {
    const i = BRIEF_SECTIONS.findIndex((x) => x.key === s.key)
    return i === -1 ? 99 : i
  }
  const known = sections.filter((s) => s.key !== "other").sort((a, b) => order(a) - order(b))
  const other = sections.filter((s) => s.key === "other")
  const ordered = [...known, ...other]

  async function copy() {
    try {
      await navigator.clipboard.writeText(`Account Brief: ${companyName} (${domain})\n\n${text.trim()}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <article aria-label={`Account Brief for ${companyName}`} className="rounded-xl border bg-card">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4 sm:px-8">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold tracking-tight">Account Brief</h2>
          <p className="text-sm text-muted-foreground">
            {companyName} · written from the research of {new Date(researchedAt).toLocaleDateString(undefined, { dateStyle: "medium" })}. AI-written:
            check key claims against the evidence.
          </p>
        </div>
        <div className="flex gap-2" data-print-hide>
          <Button variant="outline" size="sm" onClick={copy} aria-live="polite">
            {copied ? <Check /> : <Copy />}
            {copied ? "Copied" : "Copy"}
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer />
            Print
          </Button>
        </div>
      </header>

      {known.length > 2 && (
        <nav aria-label="Brief sections" className="flex flex-wrap gap-1.5 border-b px-5 py-3 sm:px-8" data-print-hide>
          {ordered.map((s, i) => (
            <a
              key={`${s.key}-${i}`}
              href={`#brief-${i}`}
              className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {s.title}
            </a>
          ))}
        </nav>
      )}

      <p className="border-b px-5 py-3 text-sm text-muted-foreground sm:px-8" data-print-hide>
        The brief is a narrative. The research behind it, kept apart as{" "}
        <button type="button" onClick={onShowEvidence} className="text-foreground underline decoration-foreground/30 underline-offset-[3px] hover:decoration-foreground">
          {counts.facts} confirmed facts, {counts.inferences} inferences and {counts.unknowns} unknowns
        </button>
        , is under Research &amp; Evidence.
      </p>

      <div className="space-y-8 px-5 py-6 sm:px-8 sm:py-8">
        {ordered.map((s, i) => (
          <section key={`${s.key}-${i}`} id={`brief-${i}`} className="max-w-[72ch] scroll-mt-24">
            <h3 className="mb-2.5 text-base font-semibold tracking-tight text-foreground">{s.title}</h3>
            <SectionBody lines={s.lines} />
            {s.key === "opportunities" && evidence?.digital_opportunities && evidence.digital_opportunities.some((o) => o.about === "own_operations") && (
              <div className="mt-3 rounded-lg border bg-muted/40 px-4 py-3 text-sm">
                <p className="font-medium">How the scoring engine classified these</p>
                <ul className="mt-1.5 space-y-1 text-muted-foreground">
                  {evidence.digital_opportunities
                    .filter((o) => o.about === "own_operations")
                    .map((o) => (
                      <li key={`${o.service}-${o.level}-${o.evidence.text}`}>
                        <span className={cn("font-medium", o.level === "confirmed" ? "text-success-foreground" : "text-foreground")}>
                          {OPPORTUNITY_LEVELS.find((l) => l.key === o.level)?.label}
                        </span>{" "}
                        · {DIGITAL_NEEDS.find((d) => d.key === o.service)?.label}: “{o.evidence.text}”
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </section>
        ))}
      </div>
    </article>
  )
}

/** Paragraphs and lists, at reading size. */
function SectionBody({ lines }: { lines: string[] }) {
  const blocks: { kind: "p" | "ul"; items: string[] }[] = []
  for (const line of lines) {
    if (!line) {
      blocks.push({ kind: "p", items: [] })
      continue
    }
    const item = listItem(line)
    const last = blocks.at(-1)
    if (item !== null) {
      if (last?.kind === "ul") last.items.push(item)
      else blocks.push({ kind: "ul", items: [item] })
    } else if (last?.kind === "p" && last.items.length) last.items.push(line)
    else blocks.push({ kind: "p", items: [line] })
  }
  return (
    <div className="space-y-3 text-[15px] leading-7 text-foreground/85">
      {blocks
        .filter((b) => b.items.length)
        .map((b, i) =>
          b.kind === "ul" ? (
            <ul key={i} className="list-disc space-y-1.5 pl-5 marker:text-muted-foreground">
              {b.items.map((t, j) => (
                <li key={j}>
                  <BriefInline text={t} />
                </li>
              ))}
            </ul>
          ) : (
            <p key={i}>
              {b.items.map((t, j) => (
                <span key={j}>
                  {j > 0 && " "}
                  <BriefInline text={t} />
                </span>
              ))}
            </p>
          ),
        )}
    </div>
  )
}
