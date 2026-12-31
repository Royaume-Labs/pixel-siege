import type { ReactNode } from "react"
import { Button } from "@/ui/components/button"
import { Dialog } from "@/ui/components/dialog"

export interface ConfirmDialogProps {
  title: string
  message: ReactNode
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Asks before an action that loses something. The safe answer has the focus.
 */
export const ConfirmDialog = ({ title, message, confirmLabel, onConfirm, onCancel }: ConfirmDialogProps) => {
  return (
    <Dialog title={title} subtitle={message} onClose={onCancel}>
      <div className="ui-actions">
        <Button data-autofocus onClick={onCancel}>
          ANNULER
        </Button>
        <Button variant="primary" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  )
}
