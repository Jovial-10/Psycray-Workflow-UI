import { AlertTriangle, Check, Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { mappingChoices, type MappingIssue } from "@/lib/scoring/icpAssistant"
import { cn } from "@/lib/utils"
import { mappingSelectId, type Resolution } from "./mapping"


interface Props {
  issues: MappingIssue[]
  resolutions: Record<number, Resolution>
  onMap: (index: number, key: string) => void
  onOmit: (index: number) => void
  onUndo: (index: number) => void
}

/**
 * Parts of the instruction that didn't map onto a valid setting. Each needs a
 * decision (map it to a supported option, or leave it out) before the proposal
 * can be applied, so nothing the user asked for disappears unnoticed.
 */
export function MappingIssues({ issues, resolutions, onMap, onOmit, onUndo }: Props) {
  if (issues.length === 0) return null
  const open = issues.filter((_, i) => !resolutions[i]).length

  return (
    <section
      aria-labelledby="mapping-title"
      role={open > 0 ? "alert" : undefined}
      className={cn("rounded-lg border px-4 py-3.5", open > 0 ? "border-danger-border bg-danger-soft" : "bg-card")}
    >
      <div className="flex items-start gap-3">
        {open > 0 ? (
          <AlertTriangle aria-hidden className="mt-0.5 size-5 shrink-0 text-danger" />
        ) : (
          <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-success" />
        )}
        <div className="min-w-0 flex-1">
          <h3 id="mapping-title" className={cn("text-sm font-semibold", open > 0 && "text-danger-foreground")}>
            {open > 0
              ? `${open} part${open === 1 ? "" : "s"} of your instruction couldn't be matched to an ICP setting`
              : "Every part of your instruction is accounted for"}
          </h3>
          <p className={cn("mt-0.5 text-[13px]", open > 0 ? "text-danger-foreground/90" : "text-muted-foreground")}>
            {open > 0
              ? "They aren't in the proposal yet. Map each one to a supported option, or leave it out. Applying and publishing are paused until you decide."
              : "Your choices are included in the proposal below."}
          </p>
        </div>
      </div>

      <ul className="mt-3 space-y-2">
        {issues.map((issue, i) => {
          const r = resolutions[i]
          const choices = issue.field && issue.change ? mappingChoices(issue.field) : []
          return (
            <li key={i} className="rounded-md border bg-card px-3 py-2.5 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <div className="min-w-0">
                  <p>
                    <span className="text-muted-foreground">{issue.setting}:</span> <span className="font-medium break-words">{issue.subject}</span>
                  </p>
                  {!r && <p className="text-[13px] text-muted-foreground">{issue.problem}</p>}
                  {r?.kind === "mapped" && <p className="text-[13px] text-success-foreground">Mapped to {r.label}. Included in the proposal.</p>}
                  {r?.kind === "omitted" && <p className="text-[13px] text-muted-foreground">Left out. The proposal doesn't change this.</p>}
                </div>
                {r ? (
                  <Button variant="ghost" size="xs" onClick={() => onUndo(i)}>
                    <Undo2 />
                    Undo
                  </Button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {choices.length > 0 && (
                      <Select onValueChange={(key) => onMap(i, key)}>
                        <SelectTrigger id={mappingSelectId(i)} size="sm" aria-label={`Map “${issue.subject}” to a supported ${issue.setting.toLowerCase()}`} className="w-52 bg-card">
                          <SelectValue placeholder="Map to…" />
                        </SelectTrigger>
                        <SelectContent align="end">
                          {choices.map((c) => (
                            <SelectItem key={c.key} value={c.key}>
                              {c.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    <Button id={`${mappingSelectId(i)}-omit`} variant="outline" size="sm" onClick={() => onOmit(i)}>
                      Leave out
                    </Button>
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      {open > 0 && issues.some((iss, i) => !resolutions[i] && !(iss.field && iss.change)) && (
        <p className="mt-2 text-xs text-danger-foreground/90">
          Items without a “Map to” option can't be matched automatically. Leave them out, then set them yourself in the editor below if you need them.
        </p>
      )}
    </section>
  )
}
