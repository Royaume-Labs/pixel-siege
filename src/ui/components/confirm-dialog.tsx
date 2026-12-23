import { Button } from './button.tsx'
import { Dialog } from './dialog.tsx'

/**
 * Asks before an action that loses something. The safe answer has the focus.
 *
 * @param {{
 *   title: string,
 *   message: string,
 *   confirmLabel: string,
 *   onConfirm: () => void,
 *   onCancel: () => void,
 * }} props
 */
export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
    title: string
    message: string
    confirmLabel: string
    onConfirm: () => void
    onCancel: () => void
  }) {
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
