import { useRef, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"

export interface ConfirmDialogProps {
  open: boolean
  title: ReactNode
  message: ReactNode
  confirmLabel: ReactNode
  cancelLabel?: ReactNode
  tone?: "default" | "danger"
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}

/** A question before an action. What destroys keeps the focus on the way out; what is safe goes to the action. */
export const ConfirmDialog = ({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = "Annuler",
  tone = "default",
  busy = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) => {
  const go = useRef<HTMLButtonElement>(null)
  const destroy = tone === "danger"
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
      title={title}
      description={message}
      size="sm"
      initialFocus={destroy ? false : go}
      footer={
        <>
          <Button onClick={onClose}>{cancelLabel}</Button>
          <Button ref={go} variant={destroy ? "danger" : "primary"} loading={busy} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    />
  )
}
