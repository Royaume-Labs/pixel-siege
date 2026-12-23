import { Toast } from '@base-ui/react/toast'

function ToastButton({ trigger, title, description }) {
  const manager = Toast.useToastManager()

  return (
    <>
      <button
        type="button"
        className="ui-button ui-button--secondary"
        onClick={() => manager.add({ title, description })}
      >
        {trigger}
      </button>
      <Toast.Portal>
        <Toast.Viewport className="bui-floating bui-toasts">
          {manager.toasts.map((toast) => (
            <Toast.Root
              key={toast.id}
              toast={toast}
              className="bui-toast ui-panel"
            >
              <Toast.Title className="bui-subtitle" />
              <Toast.Description />
            </Toast.Root>
          ))}
        </Toast.Viewport>
      </Toast.Portal>
    </>
  )
}

/** @param {{ trigger: string, title: string, description: string }} props */
export function BaseToast(props: { trigger: string; title: string; description: string }) {
  return (
    <Toast.Provider>
      <ToastButton {...props} />
    </Toast.Provider>
  )
}
