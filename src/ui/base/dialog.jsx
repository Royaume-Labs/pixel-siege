import { Dialog } from '@base-ui/react/dialog'

/** @param {{ trigger: string, title: string, description: string, confirm: string }} props */
export function BaseDialog({ trigger, title, description, confirm }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger className="ui-button ui-button--secondary">
        {trigger}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="bui-backdrop" />
        <Dialog.Popup className="bui-floating bui-modal ui-panel">
          <Dialog.Title className="bui-title ui-title">{title}</Dialog.Title>
          <Dialog.Description>{description}</Dialog.Description>
          <div className="bui-actions">
            <Dialog.Close className="ui-button ui-button--secondary">
              ANNULER
            </Dialog.Close>
            <Dialog.Close className="ui-button ui-button--primary">
              {confirm}
            </Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
