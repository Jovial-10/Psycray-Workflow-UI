import { useEffect, useRef, useState } from "react"
import { AlertTriangle, CircleCheck, RotateCcw, RotateCw, Save, Trash2, Undo2, X } from "lucide-react"
import { useSearchParams } from "react-router"
import { ChangeText } from "@/components/common/ChangeValue"
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { EmptyState } from "@/components/common/EmptyState"
import { ActivateDialog } from "@/components/icp/ActivateDialog"
import { AssistantPanel } from "@/components/icp/AssistantPanel"
import { CriteriaCard } from "@/components/icp/CriteriaCard"
import { PreviewCard } from "@/components/icp/PreviewCard"
import { PublishDialog } from "@/components/icp/PublishDialog"
import { RecalculateCard } from "@/components/icp/RecalculateCard"
import { RequirementsCard } from "@/components/icp/RequirementsCard"
import { VersionsSheet } from "@/components/icp/VersionsSheet"
import { WeightsCard } from "@/components/icp/WeightsCard"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useCompanies } from "@/hooks/useCompanies"
import { useIcpConfig } from "@/hooks/useIcpConfig"
import { hasEvidence, parseSourceParam, previewCompany, sameConfig, sourceParam, type EditorSource } from "@/lib/icpStudio"
import { DEFAULT_ICP_CONFIG, ICP_ALGORITHM_VERSION, describeConfigChanges, normalizeConfig, validateConfig, type IcpConfig } from "@/lib/scoring/icpEngine"
import { cn } from "@/lib/utils"
import { api, ApiError, apiMode } from "@/services/api"
import type { IcpConfigVersion } from "@/types/research"

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })

/**
 * ICP Studio. The editor has one source open at a time: a published version
 * (immutable) or a saved draft (editable in place). Unsaved edits are
 * compared with that source, survive a refresh (sessionStorage), and are
 * never published or saved without an explicit action.
 */
export function IcpStudioPage() {
  const icp = useIcpConfig()
  const companies = useCompanies()
  const [params, setParams] = useSearchParams()
  const [edit, setEdit] = useState<{ key: string; config: IcpConfig } | null>(readStoredEdit)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [confirm, setConfirm] = useState<PendingConfirm | null>(null)
  const [activating, setActivating] = useState<IcpConfigVersion | null>(null)
  const [draftName, setDraftName] = useState("")
  const [savingDraft, setSavingDraft] = useState(false)
  // Unmapped parts of an assistant proposal; publishing waits until each is mapped or left out
  const [unmapped, setUnmapped] = useState(0)
  // Synchronous guard: a fast double click can arrive before the re-render that disables the button
  const saving = useRef(false)

  const ready = icp.status === "ready" ? icp.config : null
  const active = ready?.versions.find((v) => v.id === ready.profile.active_version_id) ?? null

  // What the editor has open: ?edit=v3 / ?edit=d2, else the active version
  const requested = parseSourceParam(params.get("edit"))
  const source: EditorSource | null = !ready || !active
    ? null
    : requested?.kind === "version" && ready.versions.some((v) => v.id === requested.id && !v.archived_at)
      ? requested
      : requested?.kind === "draft" && ready.drafts.some((d) => d.id === requested.id)
        ? requested
        : { kind: "version", id: active.id }
  const sourceVersion = source?.kind === "version" ? ready!.versions.find((v) => v.id === source.id)! : null
  const sourceDraft = source?.kind === "draft" ? ready!.drafts.find((d) => d.id === source.id)! : null
  const sourceConfig = sourceVersion?.config ?? sourceDraft?.config ?? null
  const key = source ? sourceParam(source) : ""
  const editorConfig = edit && edit.key === key ? edit.config : sourceConfig
  const dirty = !!editorConfig && !!sourceConfig && !sameConfig(editorConfig, sourceConfig)
  const configErrors = editorConfig ? validateConfig(editorConfig) : []
  const errors =
    unmapped > 0
      ? [...configErrors, `The assistant couldn't match ${unmapped} part${unmapped === 1 ? "" : "s"} of your instruction to an ICP setting. Map ${unmapped === 1 ? "it" : "each one"} or leave ${unmapped === 1 ? "it" : "them"} out under “Describe your ideal customer”.`]
      : configErrors
  const isActiveSource = source?.kind === "version" && source.id === active?.id

  const setEditor = (config: IcpConfig) => {
    if (!sourceConfig) return
    const next = { key, config: { ...config, version: sourceConfig.version } }
    setEdit(next)
    storeEdit(next)
  }
  const clearEdit = () => {
    setEdit(null)
    storeEdit(null)
  }
  const go = (next: EditorSource | null) => {
    clearEdit()
    setParams(
      (p) => {
        const out = new URLSearchParams(p)
        if (next) out.set("edit", sourceParam(next))
        else out.delete("edit")
        return out
      },
      { replace: true },
    )
  }
  // Opening something else would drop unsaved edits: ask first
  const openSource = (next: EditorSource | null) => {
    if (dirty) setConfirm({ kind: "switch", next })
    else go(next)
  }

  // Keep unsaved work from vanishing on tab close
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const records = companies.status === "ready" ? companies.list.records : []
  const withEvidence = records.filter(hasEvidence)
  const legacy = records.filter((r) => r.status === "validated" && !hasEvidence(r)).length
  const selectedDomain = params.get("company")
  const previewRecord = withEvidence.find((r) => r.domain === selectedDomain) ?? withEvidence[0] ?? null
  // Cheap (one engine run per side), so it is recomputed on every edit
  const preview = previewRecord && active && editorConfig ? previewCompany(previewRecord, active.config, active.id, editorConfig) : null
  const selectCompany = (domain: string) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p)
        next.set("company", domain)
        return next
      },
      { replace: true },
    )
  const outdated = active
    ? withEvidence.filter((r) => r.icp_scoring?.config_version !== active.label || r.icp_scoring?.algorithm_version !== ICP_ALGORITHM_VERSION).length
    : 0

  async function saveDraft(name: string) {
    if (!editorConfig || saving.current) return
    saving.current = true
    setSavingDraft(true)
    try {
      const { draft, action } = await api.saveIcpDraft({
        draftId: sourceDraft?.id ?? null,
        name: sourceDraft ? sourceDraft.name : name,
        config: editorConfig,
        basedOnVersionId: sourceDraft ? sourceDraft.based_on_version_id : (sourceVersion?.id ?? null),
      })
      await icp.reload()
      go({ kind: "draft", id: draft.id })
      setNotice(
        action === "reuse"
          ? { tone: "info", text: `The draft "${draft.name}" already has exactly these settings, so it was opened instead of saving a copy.` }
          : { tone: "success", text: action === "update" ? `Saved changes to "${draft.name}".` : `Saved as draft "${draft.name}". It isn't published or active.` },
      )
    } catch (err) {
      const e = err instanceof ApiError ? err : null
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "The draft couldn't be saved.",
        openVersionId: e?.existingVersionId ?? undefined,
      })
    } finally {
      saving.current = false
      setSavingDraft(false)
    }
  }

  if (icp.status === "error") {
    return (
      <EmptyState
        icon={RotateCw}
        title="The ICP configuration couldn't load"
        description={icp.error}
        action={
          <Button variant="outline" onClick={icp.reload}>
            <RotateCw />
            Try again
          </Button>
        }
      />
    )
  }

  if (!ready || !active || !source || !editorConfig || !sourceConfig) return <StudioSkeleton />

  const nextVersion = Math.max(...ready.versions.map((v) => v.version)) + 1
  const previewName = previewRecord?.synthesized_research?.company_name || previewRecord?.domain || null
  const vsActive = sameConfig(editorConfig, active.config) ? [] : describeConfigChanges(active.config, editorConfig)
  const basedOn = sourceDraft?.based_on_version_id ? ready.versions.find((v) => v.id === sourceDraft.based_on_version_id) : null

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 space-y-1">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">Editing</span>
            {sourceVersion ? (
              <span className="font-medium">Version {sourceVersion.version}</span>
            ) : (
              <span className="font-medium">{sourceDraft!.name}</span>
            )}
            {isActiveSource && <Badge variant="success">Active</Badge>}
            {sourceVersion && !isActiveSource && <Badge variant="neutral">Published, not active</Badge>}
            {sourceDraft && <Badge variant="neutral">Draft</Badge>}
            {dirty && <Badge variant="warning">Unsaved changes</Badge>}
          </p>
          <p className="text-xs text-muted-foreground">
            {sourceVersion
              ? `${sourceVersion.label} · published by ${sourceVersion.published_by} · ${when(sourceVersion.published_at)}`
              : `Draft · saved ${when(sourceDraft!.updated_at)}${basedOn ? ` · started from version ${basedOn.version}` : ""}`}
            {!isActiveSource && (
              <>
                {" · "}the active version is {active.version}
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <VersionsSheet
            versions={ready.versions}
            drafts={ready.drafts}
            activeId={active.id}
            editing={source}
            onOpen={openSource}
            onActivate={(v) => setActivating(v)}
            onChanged={() => {
              icp.reload()
              companies.reload()
            }}
          />
          {!isActiveSource && !dirty && (
            <Button variant="outline" size="sm" onClick={() => go(null)}>
              <X />
              Close
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditor({ ...DEFAULT_ICP_CONFIG })}
            disabled={sameConfig(editorConfig, DEFAULT_ICP_CONFIG)}
            title="Puts the original default settings in the editor. Nothing is saved or published."
          >
            <RotateCcw />
            Start from default
          </Button>
          {dirty && (
            <Button variant="outline" size="sm" onClick={() => setConfirm({ kind: "discard" })}>
              <Undo2 />
              Discard changes
            </Button>
          )}
          {sourceDraft && !dirty && (
            <Button variant="outline" size="sm" onClick={() => setConfirm({ kind: "delete-draft" })}>
              <Trash2 />
              Delete draft
            </Button>
          )}
          {(dirty || sourceDraft) && (
            <Button
              variant="outline"
              size="sm"
              disabled={savingDraft || (!!sourceDraft && !dirty)}
              onClick={() => {
                if (sourceDraft) void saveDraft(sourceDraft.name)
                else {
                  setDraftName(`Draft from version ${sourceVersion!.version}`)
                  setConfirm({ kind: "name-draft" })
                }
              }}
            >
              <Save />
              {savingDraft ? "Saving…" : sourceDraft ? "Save changes" : "Save as draft"}
            </Button>
          )}
          {sourceVersion && !dirty && !isActiveSource && (
            <Button size="sm" onClick={() => setActivating(sourceVersion)}>
              <CircleCheck />
              Activate version {sourceVersion.version}
            </Button>
          )}
          {(dirty || sourceDraft) && (
            <PublishDialog
              active={active}
              nextVersion={nextVersion}
              draft={editorConfig}
              errors={errors}
              dirty={dirty || !!sourceDraft}
              draftId={sourceDraft?.id ?? null}
              label={sourceDraft ? "Publish" : "Publish new version"}
              onReload={icp.reload}
              onActivateExisting={(id) => {
                const v = ready.versions.find((x) => x.id === id)
                if (v) setActivating(v)
              }}
              onPublished={async (v) => {
                await icp.reload()
                go(null)
                setNotice({ tone: "success", text: `Published version ${v.version} and made it active. New research uses it now; saved scores keep their old version until you recalculate saved companies.` })
              }}
            />
          )}
        </div>
      </div>

      {notice && (
        <div
          role={notice.tone === "error" ? "alert" : "status"}
          className={cn(
            "flex flex-wrap items-start gap-3 rounded-xl border px-4 py-3 text-sm",
            notice.tone === "success" && "border-success-border bg-success-soft text-success-foreground",
            notice.tone === "info" && "bg-muted/40",
            notice.tone === "error" && "border-danger-border bg-danger-soft text-danger-foreground",
          )}
        >
          <p className="min-w-0 flex-1">{notice.text}</p>
          {notice.openVersionId !== undefined && (
            <Button variant="outline" size="xs" onClick={() => { setNotice(null); go({ kind: "version", id: notice.openVersionId! }) }}>
              Open that version
            </Button>
          )}
          <Button variant="ghost" size="icon-xs" aria-label="Dismiss" onClick={() => setNotice(null)}>
            <X />
          </Button>
        </div>
      )}

      {vsActive.length > 0 && (
        <div className="rounded-xl border bg-muted/30 px-4 py-3 text-sm">
          <p className="font-medium">
            Compared with the active version (version {active.version})
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-muted-foreground">
            {vsActive.map((c) => (
              <li key={c.text}>
                <ChangeText text={c.text} />
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-xs text-muted-foreground">The preview on the right shows what this does to a saved company's score.</p>
        </div>
      )}

      {(dirty || sourceDraft) && errors.length > 0 && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-danger-border bg-danger-soft px-4 py-3 text-sm text-danger-foreground">
          <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />
          <div className="min-w-0 flex-1">
            <p className="font-medium">Publishing is paused: {errors.length === 1 ? "1 issue needs" : `${errors.length} issues need`} your attention</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px]">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
            <p className="mt-1.5 text-xs text-danger-foreground/85">Your edits are kept while you fix these.</p>
          </div>
          {unmapped > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="shrink-0 border-danger-border bg-card text-danger-foreground hover:bg-card hover:text-danger-foreground"
              onClick={() => document.getElementById("mapping-title")?.scrollIntoView({ behavior: "smooth", block: "center" })}
            >
              Fix mapping
            </Button>
          )}
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <AssistantPanel
            draft={editorConfig}
            onApply={setEditor}
            companies={withEvidence}
            selectedDomain={previewRecord?.domain ?? null}
            onSelectCompany={selectCompany}
            sampleMode={apiMode === "mock"}
            onUnmappedChange={setUnmapped}
          />
          <WeightsCard draft={editorConfig} onChange={setEditor} previewCriteria={preview?.draft?.criteria ?? null} previewName={previewName} />
          <CriteriaCard draft={editorConfig} onChange={setEditor} />
          <RequirementsCard draft={editorConfig} onChange={setEditor} />
        </div>
        <div className="space-y-6 lg:sticky lg:top-20 lg:max-h-[calc(100svh-6rem)] lg:overflow-y-auto lg:pb-1">
          {companies.status === "loading" ? (
            <Skeleton className="h-72 rounded-xl" />
          ) : (
            <PreviewCard
              companies={withEvidence}
              legacyCount={legacy}
              record={previewRecord}
              onSelect={selectCompany}
              preview={preview}
              dirty={vsActive.length > 0}
              publishedLabel={`Version ${active.version}`}
            />
          )}
          <RecalculateCard publishedLabel={`version ${active.version}`} outdated={outdated} legacy={legacy} onDone={companies.reload} />
        </div>
      </div>

      {activating && (
        <ActivateDialog
          target={activating}
          active={active}
          onClose={() => setActivating(null)}
          onActivated={async (v) => {
            setActivating(null)
            await icp.reload()
            go(null)
            setNotice({
              tone: "success",
              text: `Version ${v.version} is now active. No new version was created. Saved scores keep their old version until you recalculate saved companies.`,
            })
          }}
        />
      )}
      {confirm?.kind === "discard" && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setConfirm(null)}
          title="Discard unsaved changes?"
          description={`Your edits are removed and the editor goes back to ${sourceVersion ? `version ${sourceVersion.version}` : `the saved draft "${sourceDraft!.name}"`}. This can't be undone.`}
          confirmLabel="Discard changes"
          destructive
          onConfirm={clearEdit}
        />
      )}
      {confirm?.kind === "switch" && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setConfirm(null)}
          title="Discard unsaved changes?"
          description="Opening another configuration drops your unsaved edits. Save them as a draft first if you want to keep them."
          confirmLabel="Discard and open"
          destructive
          onConfirm={() => go(confirm.next)}
        />
      )}
      {confirm?.kind === "delete-draft" && sourceDraft && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setConfirm(null)}
          title="Delete this draft?"
          description={`"${sourceDraft.name}" will be removed. Drafts aren't used by any score.`}
          confirmLabel="Delete draft"
          destructive
          onConfirm={async () => {
            await api.deleteIcpDraft(sourceDraft.id)
            await icp.reload()
            go(null)
          }}
        />
      )}
      {confirm?.kind === "name-draft" && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setConfirm(null)}
          title="Save as draft"
          description="Drafts aren't active or published. You can keep editing, then publish when ready."
          confirmLabel="Save draft"
          confirmDisabled={!draftName.trim()}
          onConfirm={() => saveDraft(draftName.trim())}
        >
          <div className="space-y-1.5">
            <Label htmlFor="draft-name">Name</Label>
            <Input id="draft-name" value={draftName} maxLength={80} required aria-invalid={!draftName.trim() || undefined} onChange={(e) => setDraftName(e.target.value)} className="md:text-sm" />
            {!draftName.trim() && <p className="text-xs text-muted-foreground">Give the draft a name so you can find it later.</p>}
          </div>
        </ConfirmDialog>
      )}
    </div>
  )
}

interface Notice {
  tone: "success" | "info" | "error"
  text: string
  /** Offer to open an existing version (e.g. the settings match it). */
  openVersionId?: number
}

type PendingConfirm =
  | { kind: "discard" }
  | { kind: "switch"; next: EditorSource | null }
  | { kind: "delete-draft" }
  | { kind: "name-draft" }

const EDIT_KEY = "psycray-icp-editor"

/** Unsaved edits survive a refresh of this tab (sessionStorage). Saved drafts live in the database. */
function readStoredEdit(): { key: string; config: IcpConfig } | null {
  try {
    const raw = sessionStorage.getItem(EDIT_KEY)
    const v: unknown = raw ? JSON.parse(raw) : null
    return v && typeof v === "object" && "key" in v && "config" in v
      ? { key: String((v as { key: unknown }).key), config: normalizeConfig((v as { config: unknown }).config) }
      : null
  } catch {
    return null
  }
}

function storeEdit(value: { key: string; config: IcpConfig } | null) {
  try {
    if (value) sessionStorage.setItem(EDIT_KEY, JSON.stringify(value))
    else sessionStorage.removeItem(EDIT_KEY)
  } catch {
    // Storage unavailable: edits just won't survive a refresh
  }
}

function StudioSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading the ICP configuration">
      <div className="flex justify-between gap-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-8 w-80" />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Skeleton className="h-[32rem] rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  )
}
