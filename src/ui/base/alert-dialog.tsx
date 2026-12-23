import { AlertDialog } from '@base-ui/react/alert-dialog'

/** @param {{ trigger: string, title: string, description: string, confirm: string }} props */
export function BaseAlertDialog({ trigger, title, description, confirm }: { trigger: string; title: string; description: string; confirm: string }) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger className="ui-button ui-button--secondary">
        {trigger}
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="bui-backdrop" />
        <AlertDialog.Popup className="bui-floating bui-modal ui-panel">
          <AlertDialog.Title className="bui-title ui-title">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description>{description}</AlertDialog.Description>
          <div className="bui-actions">
            <AlertDialog.Close className="ui-button ui-button--secondary">
              ANNULER
            </AlertDialog.Close>
            <AlertDialog.Close className="ui-button ui-button--primary">
              {confirm}
            </AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
