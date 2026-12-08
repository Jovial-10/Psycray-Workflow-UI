import { useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

/**
 * Asks before an action that discards or removes something. The confirm
 * button stays disabled while the action runs, so a double click can't run it twice.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  destructive,
  onConfirm,
  children,
  confirmDisabled,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: ReactNode
  confirmLabel: string
  destructive?: boolean
  onConfirm: () => void | Promise<void>
  children?: ReactNode
  /** e.g. a required name is still empty */
  confirmDisabled?: boolean
}) {
  const [state, setState] = useState<{ pending: boolean; error: string | null }>({ pending: false, error: null })
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!state.pending) {
          setState({ pending: false, error: null })
          onOpenChange(o)
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        {state.error && (
          <p role="alert" className="rounded-md border border-danger-border bg-danger-soft px-3 py-2 text-xs text-danger-foreground">
            {state.error}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={state.pending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={state.pending || confirmDisabled}
            onClick={async () => {
              setState({ pending: true, error: null })
              try {
                await onConfirm()
                setState({ pending: false, error: null })
                onOpenChange(false)
              } catch (err) {
                setState({ pending: false, error: err instanceof Error ? err.message : "That didn't finish. Nothing was changed; try again." })
              }
            }}
          >
            {state.pending ? "Working…" : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
