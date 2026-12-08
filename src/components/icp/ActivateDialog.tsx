import { ChangeText } from "@/components/common/ChangeValue"
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { describeConfigChanges } from "@/lib/scoring/icpEngine"
import { api } from "@/services/api"
import type { IcpConfigVersion } from "@/types/research"

/**
 * Makes an existing published version active, with no new record. Explains
 * what changes and that saved scores keep the version they were calculated
 * with until they're recalculated.
 */
export function ActivateDialog({
  target,
  active,
  onClose,
  onActivated,
}: {
  target: IcpConfigVersion
  active: IcpConfigVersion
  onClose: () => void
  onActivated: (version: IcpConfigVersion) => void
}) {
  const changes = describeConfigChanges(active.config, target.config)
  return (
    <ConfirmDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={`Activate ${target.label}?`}
      description={
        <>
          New research and lookups will use version {target.version}. No new version is published. Saved scores keep the
          version they were calculated with ({active.current_scores} currently use {active.label}) until you recalculate
          saved companies.
        </>
      }
      confirmLabel={`Activate version ${target.version}`}
      onConfirm={async () => {
        await api.activateIcpVersion(target.id, active.id)
        onActivated(target)
      }}
    >
      <div className="text-sm">
        <p className="font-medium">Compared with the active version ({active.label})</p>
        {changes.length ? (
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-muted-foreground">
            {changes.map((c) => (
              <li key={c.text}>
                <ChangeText text={c.text} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-xs text-muted-foreground">Same settings as the active version.</p>
        )}
      </div>
    </ConfirmDialog>
  )
}
