import { useState } from "react"
import { Archive, ArchiveRestore, FilePen, History, Trash2 } from "lucide-react"
import { ChangeText } from "@/components/common/ChangeValue"
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import type { EditorSource } from "@/lib/icpStudio"
import { api } from "@/services/api"
import type { IcpConfigVersion, IcpDraft } from "@/types/research"

interface Props {
  versions: IcpConfigVersion[]
  drafts: IcpDraft[]
  activeId: number
  /** What the editor has open, to mark it. */
  editing: EditorSource
  onOpen: (source: EditorSource) => void
  onActivate: (version: IcpConfigVersion) => void
  /** Reload after archive, restore or delete. */
  onChanged: () => void
}

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })

type Pending =
  | { kind: "archive" | "restore" | "delete-version"; version: IcpConfigVersion }
  | { kind: "delete-draft"; draft: IcpDraft }
  | null

/**
 * Drafts and published versions. Open loads exact settings into the editor
 * (nothing is created); Activate switches the active version (no new version).
 * Unused custom versions can be deleted; versions scores depend on can only
 * be archived; version 1 and the active version are protected.
 */
export function VersionsSheet({ versions, drafts, activeId, editing, onOpen, onActivate, onChanged }: Props) {
  const [open, setOpen] = useState(false)
  const [showArchived, setShowArchived] = useState(false)
  const [pending, setPending] = useState<Pending>(null)
  const archivedCount = versions.filter((v) => v.archived_at).length
  const shown = versions.filter((v) => showArchived || !v.archived_at)
  const isEditing = (s: EditorSource) => s.kind === editing.kind && s.id === editing.id

  async function confirm() {
    if (!pending) return
    if (pending.kind === "delete-draft") await api.deleteIcpDraft(pending.draft.id)
    else if (pending.kind === "delete-version") await api.deleteIcpVersion(pending.version.id)
    else await api.archiveIcpVersion(pending.version.id, pending.kind === "archive")
    onChanged()
  }

  const dialog = pending && {
    "delete-draft": {
      title: "Delete this draft?",
      description: `"${pending.kind === "delete-draft" ? pending.draft.name : ""}" will be removed. Drafts aren't used by any score, so nothing else changes.`,
      confirm: "Delete draft",
      destructive: true,
    },
    "delete-version": {
      title: "Delete this version permanently?",
      description: "No score has ever used it, so nothing becomes unexplainable. This can't be undone.",
      confirm: "Delete version",
      destructive: true,
    },
    archive: {
      title: "Archive this version?",
      description: "It disappears from this list and can't be opened or activated, but it's kept for the scores that used it. You can restore it later.",
      confirm: "Archive",
      destructive: false,
    },
    restore: {
      title: "Restore this version?",
      description: "It returns to the list and can be opened or activated again.",
      confirm: "Restore",
      destructive: false,
    },
  }[pending.kind]

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="sm">
            <History />
            Versions
            <span className="text-muted-foreground tabular-nums">{versions.length - archivedCount + drafts.length}</span>
          </Button>
        </SheetTrigger>
        <SheetContent className="w-full gap-0 sm:max-w-md">
          <SheetHeader className="border-b">
            <SheetTitle>Drafts and versions</SheetTitle>
            <SheetDescription>
              Open loads exact settings into the editor without creating anything. Activate switches the active version
              without publishing a copy. Published versions never change, so every score can be traced to its settings.
            </SheetDescription>
            {archivedCount > 0 && (
              <Button variant="ghost" size="xs" className="self-start" aria-pressed={showArchived} onClick={() => setShowArchived((s) => !s)}>
                {showArchived ? "Hide archived" : `Show archived (${archivedCount})`}
              </Button>
            )}
          </SheetHeader>
          <div className="flex-1 overflow-y-auto">
            {drafts.length > 0 && (
              <section aria-label="Drafts" className="border-b">
                <h3 className="px-4 pt-4 text-xs font-medium text-muted-foreground">Drafts (unpublished)</h3>
                <ol className="divide-y">
                  {drafts.map((d) => (
                    <li key={d.id} className="space-y-2 p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <FilePen aria-hidden className="size-3.5 text-muted-foreground" />
                        <span className="text-sm font-medium">{d.name}</span>
                        {isEditing({ kind: "draft", id: d.id }) && <Badge variant="neutral">Open in editor</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Saved {when(d.updated_at)}
                        {d.based_on_version_id && ` · based on version ${versions.find((v) => v.id === d.based_on_version_id)?.version ?? "?"}`}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="xs" disabled={isEditing({ kind: "draft", id: d.id })} onClick={() => { onOpen({ kind: "draft", id: d.id }); setOpen(false) }}>
                          Open
                        </Button>
                        <Button variant="ghost" size="xs" className="text-muted-foreground" onClick={() => setPending({ kind: "delete-draft", draft: d })}>
                          <Trash2 />
                          Delete
                        </Button>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            <section aria-label="Published versions">
              <h3 className="px-4 pt-4 text-xs font-medium text-muted-foreground">Published versions</h3>
              <ol className="divide-y">
                {shown.map((v) => {
                  const isActive = v.id === activeId
                  const deletable = v.version > 1 && !isActive && v.score_refs === 0
                  return (
                    <li key={v.id} className="space-y-2 p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium">Version {v.version}</span>
                        {isActive && <Badge variant="success">Active</Badge>}
                        {v.version === 1 && <Badge variant="neutral">Original default</Badge>}
                        {v.archived_at && <Badge variant="neutral">Archived</Badge>}
                        {isEditing({ kind: "version", id: v.id }) && <Badge variant="neutral">Open in editor</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        <span className="font-mono">{v.label}</span> · published by {v.published_by} · {when(v.published_at)}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {v.current_scores > 0
                          ? `Used by ${v.current_scores} saved score${v.current_scores === 1 ? "" : "s"}`
                          : "No saved company currently scored with it"}
                        {v.score_refs > v.current_scores && ` · ${v.score_refs} score records in history`}
                      </p>
                      {v.note && <p className="text-sm">{v.note}</p>}
                      {v.change_summary.length > 0 && (
                        <ul className="list-disc space-y-0.5 pl-4 text-xs text-muted-foreground">
                          {v.change_summary.map((c) => (
                            <li key={c.text}>
                              <ChangeText text={c.text} />
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {v.archived_at ? (
                          <Button variant="outline" size="xs" onClick={() => setPending({ kind: "restore", version: v })}>
                            <ArchiveRestore />
                            Restore
                          </Button>
                        ) : (
                          <>
                            <Button variant="outline" size="xs" disabled={isEditing({ kind: "version", id: v.id })} onClick={() => { onOpen({ kind: "version", id: v.id }); setOpen(false) }}>
                              Open
                            </Button>
                            {!isActive && (
                              <Button variant="outline" size="xs" onClick={() => { onActivate(v); setOpen(false) }}>
                                Activate
                              </Button>
                            )}
                            {v.version > 1 && !isActive && (
                              deletable ? (
                                <Button variant="ghost" size="xs" className="text-muted-foreground" onClick={() => setPending({ kind: "delete-version", version: v })}>
                                  <Trash2 />
                                  Delete
                                </Button>
                              ) : (
                                <Button variant="ghost" size="xs" className="text-muted-foreground" onClick={() => setPending({ kind: "archive", version: v })}>
                                  <Archive />
                                  Archive
                                </Button>
                              )
                            )}
                          </>
                        )}
                      </div>
                      {!v.archived_at && v.version > 1 && !isActive && !deletable && (
                        <p className="text-xs text-muted-foreground">Scores depend on it, so it can be archived but not deleted.</p>
                      )}
                    </li>
                  )
                })}
              </ol>
            </section>
          </div>
        </SheetContent>
      </Sheet>
      {pending && dialog && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setPending(null)}
          title={dialog.title}
          description={dialog.description}
          confirmLabel={dialog.confirm}
          destructive={dialog.destructive}
          onConfirm={confirm}
        />
      )}
    </>
  )
}
