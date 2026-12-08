import { useState } from "react"
import { Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ChangeText } from "@/components/common/ChangeValue"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { describeConfigChanges, type IcpConfig } from "@/lib/scoring/icpEngine"
import { api, ApiError } from "@/services/api"
import type { IcpConfigVersion } from "@/types/research"
import { Input } from "@/components/ui/input"

interface Props {
  active: IcpConfigVersion
  nextVersion: number
  draft: IcpConfig
  errors: string[]
  dirty: boolean
  onPublished: (version: IcpConfigVersion) => void
  /** Reload published versions after a conflict. */
  onReload: () => void
  /** The saved draft being published, removed once it becomes a version. */
  draftId?: number | null
  /** Button label, e.g. "Publish new version". */
  label?: string
  /** The server found identical settings in an existing version: activate it instead. */
  onActivateExisting: (versionId: number) => void
}

/** Review the change, add a note and publish a new immutable version. */
const NAME_KEY = "psycray-publisher-name"

function rememberedName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? ""
  } catch {
    return ""
  }
}

export function PublishDialog({ active, nextVersion, draft, errors, dirty, onPublished, onReload, draftId, label = "Publish", onActivateExisting }: Props) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState("")
  // Attribution only (shown in version history); remembered on this browser for convenience
  const [name, setName] = useState(rememberedName)
  const [state, setState] = useState<{ pending: boolean; error: string | null; details: string[]; conflict: boolean; existing: number | null }>({
    pending: false,
    error: null,
    details: [],
    conflict: false,
    existing: null,
  })
  const changes = describeConfigChanges(active.config, draft)
  const blocked = !dirty || errors.length > 0

  async function publish() {
    if (blocked || state.pending) return
    setState({ pending: true, error: null, details: [], conflict: false, existing: null })
    try {
      try {
        localStorage.setItem(NAME_KEY, name.trim())
      } catch {
        // Storage unavailable: the name just isn't remembered
      }
      const version = await api.publishIcpConfig({ config: draft, baseVersionId: active.id, note, publishedBy: name, draftId })
      setState({ pending: false, error: null, details: [], conflict: false, existing: null })
      setNote("")
      setOpen(false)
      onPublished(version)
    } catch (err) {
      const e = err instanceof ApiError ? err : null
      setState({
        pending: false,
        error: err instanceof Error ? err.message : "Publishing didn't finish. Nothing was published; try again.",
        details: e?.details ?? [],
        conflict: e?.status === 409 && !e.existingVersionId,
        existing: e?.existingVersionId ?? null,
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" disabled={!dirty}>
          <Upload />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Publish version {nextVersion}</DialogTitle>
          <DialogDescription>
            Version {nextVersion} becomes the active ICP: new research is scored with it. Saved scores keep the version they
            were calculated with until you recalculate saved companies.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-sm">
          <div>
            <p className="font-medium">Changes from the active version (version {active.version})</p>
            {changes.length ? (
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-muted-foreground">
                {changes.map((c) => (
                  <li key={c.text}>
                    <ChangeText text={c.text} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-muted-foreground">No changes.</p>
            )}
          </div>

          {errors.length > 0 && (
            <div role="alert" className="rounded-md border border-danger-border bg-danger-soft px-3 py-2 text-danger-foreground">
              <p className="font-medium">Fix these before publishing (your edits are kept)</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs">
                {errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="icp-note">Note</Label>
            <Textarea
              id="icp-note"
              value={note}
              maxLength={500}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Why this change? e.g. Weight hiring more for Q1 outbound. Shown in version history."
              className="min-h-20 md:text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="icp-publisher">Your name</Label>
            <Input
              id="icp-publisher"
              value={name}
              maxLength={60}
              autoComplete="name"
              onChange={(e) => setName(e.target.value)}
              placeholder="Optional, shown in version history"
              className="md:text-sm"
            />
          </div>

          {state.error && (
            <div role="alert" className="rounded-md border border-danger-border bg-danger-soft px-3 py-2 text-xs text-danger-foreground">
              <p>{state.error}</p>
              {state.details.length > 0 && (
                <ul className="mt-1 list-disc pl-4">
                  {state.details.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              )}
              {state.conflict && (
                <Button variant="outline" size="xs" className="mt-2" onClick={onReload}>
                  Load the newer version
                </Button>
              )}
              {state.existing !== null && (
                <Button
                  variant="outline"
                  size="xs"
                  className="mt-2"
                  onClick={() => {
                    setOpen(false)
                    onActivateExisting(state.existing!)
                  }}
                >
                  Activate that version instead
                </Button>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={publish} disabled={blocked || state.pending}>
            {state.pending ? "Publishing…" : `Publish version ${nextVersion}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
